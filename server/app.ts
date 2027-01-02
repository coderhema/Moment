import { createHash, randomBytes } from 'node:crypto';
import { readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { zipSync } from 'fflate';
import { db, UPLOADS } from './db.ts';
import { isSnowflakeConfigured, publishArchive, readPublishedArchive, type PublishedMoment } from './snowflake.ts';
import { draftStory, isAiConfigured } from './ai.ts';

const MAX_UPLOAD = 20 * 1024 * 1024;
const id = (bytes = 16) => randomBytes(bytes).toString('base64url');
const TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' } as const;
type Ext = keyof typeof TYPES;

function sniff(b: Buffer): Ext | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

/** The studio key lives on the photographer's device; only its hash is stored. */
function studioOf(c: Context): string | null {
  const key = c.req.header('x-studio-key');
  return key && key.length >= 20 ? createHash('sha256').update(key).digest('hex') : null;
}

const one = <T>(sql: string, ...args: (string | number)[]) => db.prepare(sql).get(...args) as T | undefined;
const all = <T>(sql: string, ...args: (string | number)[]) => db.prepare(sql).all(...args) as T[];
const run = (sql: string, ...args: (string | number)[]) => db.prepare(sql).run(...args);

const PHOTO_COLS = 'p.id, p.width, p.height, p.guest_id AS guestId, p.story, p.moment_date AS momentDate, p.views, p.location';
const fileOf = (photoId: string, ext: string) => join(UPLOADS, `${photoId}.${ext}`);
const thumbOf = (photoId: string) => join(UPLOADS, `${photoId}.thumb`);

async function removeFiles(where: string, arg: string) {
  const rows = all<{ id: string; ext: string }>(
    `SELECT p.id, p.ext FROM photos p JOIN guests g ON g.id = p.guest_id WHERE ${where} = ?`, arg);
  await Promise.all(rows.flatMap(r => [unlink(fileOf(r.id, r.ext)), unlink(thumbOf(r.id))].map(p => p.catch(() => {}))));
}

const ownedEvent = (eventId: string, studio: string) =>
  one<{ id: string; name: string; date: string }>(
    'SELECT id, name, date FROM events WHERE id = ? AND studio = ?', eventId, studio);

const ownedGuest = (guestId: string, studio: string) =>
  one<{ id: string; isEveryone: number }>(
    `SELECT g.id, g.is_everyone AS isEveryone FROM guests g JOIN events e ON e.id = g.event_id
     WHERE g.id = ? AND e.studio = ?`, guestId, studio);

export const app = new Hono();

const allowedOrigins = (process.env.APP_ORIGINS ?? 'http://localhost:5173,http://localhost:3000')
  .split(',').map(origin => origin.trim()).filter(Boolean);
const corsOptions = {
  origin: (origin: string) => allowedOrigins.includes(origin) ? origin : '',
  allowHeaders: ['Content-Type', 'X-Studio-Key'],
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
};
app.use('/api/*', cors(corsOptions));
app.use('/media/*', cors(corsOptions));

function summarize(moments: PublishedMoment[]) {
  const months = new Map<string, number>();
  for (const moment of moments) {
    const month = moment.date.slice(0, 7);
    months.set(month, (months.get(month) ?? 0) + 1);
  }
  return {
    moments: moments.length,
    events: new Set(moments.map(moment => moment.eventId)).size,
    months: [...months.entries()].sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({ month, moments: count })),
  };
}

const api = new Hono<{ Variables: { studio: string } }>();
api.use('*', async (c, next) => {
  const studio = studioOf(c);
  if (!studio) return c.json({ error: 'Missing studio key' }, 401);
  c.set('studio', studio);
  await next();
});

api.get('/events', c => c.json(all(
  `SELECT e.id, e.name, e.date,
     (SELECT COUNT(*) FROM guests g WHERE g.event_id = e.id AND g.is_everyone = 0) AS guests,
     (SELECT COUNT(*) FROM photos p JOIN guests g ON g.id = p.guest_id WHERE g.event_id = e.id) AS photos
   FROM events e WHERE e.studio = ? ORDER BY e.date DESC, e.created_at DESC`, c.var.studio)));

api.post('/events', async c => {
  const body = await c.req.json<{ name?: string; date?: string; passcode?: string }>().catch(() => ({}) as never);
  if (process.env.STUDIO_PASSCODE && body.passcode !== process.env.STUDIO_PASSCODE)
    return c.json({ error: 'Wrong studio passcode' }, 403);
  const name = String(body.name ?? '').trim().slice(0, 80);
  const date = String(body.date ?? '');
  if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return c.json({ error: 'Name and date are required' }, 400);
  const eventId = id(9);
  run('INSERT INTO events VALUES (?, ?, ?, ?, ?)', eventId, c.var.studio, name, date, Date.now());
  run('INSERT INTO guests VALUES (?, ?, ?, ?, 1, ?)', id(9), eventId, 'Everyone', id(), Date.now());
  return c.json({ id: eventId }, 201);
});

api.get('/events/:id', c => {
  const event = ownedEvent(c.req.param('id'), c.var.studio);
  if (!event) return c.json({ error: 'Event not found' }, 404);
  const guests = all<{ id: string }>(
    `SELECT id, name, code, is_everyone AS isEveryone FROM guests WHERE event_id = ?
     ORDER BY is_everyone DESC, created_at DESC`, event.id);
  const photos = all<{ guestId: string }>(
    `SELECT ${PHOTO_COLS}, COALESCE(NULLIF(p.moment_date, ''), e.date) AS date
     FROM photos p JOIN guests g ON g.id = p.guest_id JOIN events e ON e.id = g.event_id
     WHERE g.event_id = ? ORDER BY p.created_at DESC`, event.id);
  return c.json({ ...event, guests: guests.map(g => ({ ...g, photos: photos.filter(p => p.guestId === g.id) })) });
});

api.delete('/events/:id', async c => {
  const event = ownedEvent(c.req.param('id'), c.var.studio);
  if (!event) return c.json({ error: 'Event not found' }, 404);
  await removeFiles('g.event_id', event.id);
  run('DELETE FROM events WHERE id = ?', event.id);
  return c.body(null, 204);
});

api.post('/events/:id/guests', async c => {
  const event = ownedEvent(c.req.param('id'), c.var.studio);
  if (!event) return c.json({ error: 'Event not found' }, 404);
  const body = await c.req.json<{ name?: string }>().catch(() => ({}) as never);
  const name = String(body.name ?? '').trim().slice(0, 60);
  if (!name) return c.json({ error: 'Name is required' }, 400);
  const guestId = id(9);
  run('INSERT INTO guests VALUES (?, ?, ?, ?, 0, ?)', guestId, event.id, name, id(), Date.now());
  return c.json({ id: guestId }, 201);
});

api.delete('/guests/:id', async c => {
  const guest = ownedGuest(c.req.param('id'), c.var.studio);
  if (!guest || guest.isEveryone) return c.json({ error: 'Guest not found' }, 404);
  await removeFiles('g.id', guest.id);
  run('DELETE FROM guests WHERE id = ?', guest.id);
  return c.body(null, 204);
});

api.post('/guests/:id/photos', bodyLimit({ maxSize: MAX_UPLOAD }), async c => {
  const guest = ownedGuest(c.req.param('id'), c.var.studio);
  if (!guest) return c.json({ error: 'Guest not found' }, 404);
  const form = await c.req.parseBody();
  const { photo, thumb } = form;
  if (!(photo instanceof File) || !(thumb instanceof File)) return c.json({ error: 'Photo is required' }, 400);
  const full = Buffer.from(await photo.arrayBuffer());
  const small = Buffer.from(await thumb.arrayBuffer());
  const ext = sniff(full);
  if (!ext || sniff(small) !== 'jpg') return c.json({ error: 'Only JPEG, PNG or WebP images' }, 415);
  const photoId = id();
  await Promise.all([writeFile(fileOf(photoId, ext), full), writeFile(thumbOf(photoId), small)]);
  run('INSERT INTO photos (id, guest_id, ext, width, height, created_at, location) VALUES (?, ?, ?, ?, ?, ?, ?)',
    photoId, guest.id, ext, Math.max(1, Number(form.width) || 1),
    Math.max(1, Number(form.height) || 1), Date.now(), String(form.location ?? '').trim().slice(0, 120));
  return c.json({ id: photoId }, 201);
});

api.delete('/photos/:id', async c => {
  const row = one<{ id: string; ext: string }>(
    `SELECT p.id, p.ext FROM photos p JOIN guests g ON g.id = p.guest_id JOIN events e ON e.id = g.event_id
     WHERE p.id = ? AND e.studio = ?`, c.req.param('id'), c.var.studio);
  if (!row) return c.json({ error: 'Photo not found' }, 404);
  await Promise.all([unlink(fileOf(row.id, row.ext)), unlink(thumbOf(row.id))].map(p => p.catch(() => {})));
  run('DELETE FROM photos WHERE id = ?', row.id);
  return c.body(null, 204);
});

api.patch('/photos/:id', async c => {
  const row = one<{ id: string }>(
    `SELECT p.id FROM photos p JOIN guests g ON g.id = p.guest_id JOIN events e ON e.id = g.event_id
     WHERE p.id = ? AND e.studio = ?`, c.req.param('id'), c.var.studio);
  if (!row) return c.json({ error: 'Photo not found' }, 404);
  const body = await c.req.json<{ story?: string; date?: string }>().catch(() => ({}) as never);
  const updates: string[] = [];
  const values: (string | number)[] = [];
  if (body.story !== undefined) {
    updates.push('story = ?');
    values.push(String(body.story).trim().slice(0, 500));
  }
  if (body.date !== undefined) {
    const date = String(body.date);
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return c.json({ error: 'Use a valid date' }, 400);
    updates.push('moment_date = ?');
    values.push(date);
  }
  if (!updates.length) return c.json({ error: 'Nothing to update' }, 400);
  values.push(row.id);
  run(`UPDATE photos SET ${updates.join(', ')} WHERE id = ?`, ...values);
  const updated = one<{ story: string; date: string }>(
    `SELECT p.story, COALESCE(NULLIF(p.moment_date, ''), e.date) AS date
     FROM photos p JOIN guests g ON g.id = p.guest_id JOIN events e ON e.id = g.event_id
     WHERE p.id = ?`, row.id);
  return c.json({ id: row.id, story: updated?.story ?? '', date: updated?.date ?? '' });
});

api.post('/photos/:id/story-draft', async c => {
  const row = one<{ id: string; eventName: string; date: string }>(
    `SELECT p.id, e.name AS eventName, COALESCE(NULLIF(p.moment_date, ''), e.date) AS date
     FROM photos p JOIN guests g ON g.id = p.guest_id JOIN events e ON e.id = g.event_id
     WHERE p.id = ? AND e.studio = ?`, c.req.param('id'), c.var.studio);
  if (!row) return c.json({ error: 'Photo not found' }, 404);
  if (!isAiConfigured()) return c.json({ error: 'Google AI is not configured' }, 503);
  const body = await c.req.json<{ currentStory?: string }>().catch(() => ({}) as never);
  try {
    const image = await readFile(thumbOf(row.id));
    const story = await draftStory(image, {
      eventName: row.eventName,
      date: row.date,
      currentStory: String(body.currentStory ?? '').trim().slice(0, 500),
    });
    return c.json({ story });
  } catch (error) {
    return c.json({ error: `Could not draft story: ${(error as Error).message}` }, 502);
  }
});

api.post('/public-archive/2026/publish', async c => {
  const expected = process.env.ARCHIVE_PUBLISH_PASSCODE;
  if (!expected) return c.json({ error: 'Publishing is not configured' }, 503);
  const body = await c.req.json<{ passcode?: string }>().catch(() => ({}) as never);
  if (body.passcode !== expected) return c.json({ error: 'Wrong publishing passcode' }, 403);
  const existing = one<{ studio: string }>('SELECT studio FROM public_archive WHERE id = 1');
  if (existing?.studio && existing.studio !== c.var.studio)
    return c.json({ error: 'This public archive belongs to a different studio' }, 403);

  const moments = all<PublishedMoment>(
    `SELECT p.id, e.id AS eventId, e.name AS eventName,
       COALESCE(NULLIF(p.moment_date, ''), e.date) AS date, p.story,
       p.width, p.height, p.ext, p.created_at AS createdAt, p.location
     FROM photos p JOIN guests g ON g.id = p.guest_id JOIN events e ON e.id = g.event_id
     WHERE e.studio = ? AND substr(COALESCE(NULLIF(p.moment_date, ''), e.date), 1, 4) = '2026'
     ORDER BY date, p.created_at`, c.var.studio);
  if (!moments.length) return c.json({ error: 'There are no 2026 moments to publish' }, 400);

  let snowflake = false;
  let warning = '';
  let publishedAt = Date.now();
  if (isSnowflakeConfigured()) {
    try {
      publishedAt = (await publishArchive(moments)).publishedAt;
      snowflake = true;
    } catch (error) {
      warning = `Snowflake publish failed: ${(error as Error).message}`;
    }
  }
  run(`INSERT INTO public_archive (id, published_at, moments, studio) VALUES (1, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         published_at = excluded.published_at,
         moments = excluded.moments,
         studio = CASE WHEN public_archive.studio = '' THEN excluded.studio ELSE public_archive.studio END`,
    publishedAt, JSON.stringify(moments), c.var.studio);
  return c.json({ count: moments.length, publishedAt, snowflake, warning });
});

api.get('/archive/:year', c => c.json(all(
  `SELECT ${PHOTO_COLS}, e.name AS eventName,
     COALESCE(NULLIF(p.moment_date, ''), e.date) AS date FROM photos p
   JOIN guests g ON g.id = p.guest_id JOIN events e ON e.id = g.event_id
   WHERE e.studio = ? AND substr(COALESCE(NULLIF(p.moment_date, ''), e.date), 1, 4) = ?
   ORDER BY date, p.created_at`,
  c.var.studio, c.req.param('year'))));

app.get('/', c => c.json({
  name: 'Moment API',
  status: 'ok',
  health: '/api/config',
  publicArchive: '/api/public/2026',
}));

app.get('/api/config', c => c.json({
  needsPasscode: !!process.env.STUDIO_PASSCODE,
  snowflake: isSnowflakeConfigured(),
  ai: isAiConfigured(),
  publishing: !!process.env.ARCHIVE_PUBLISH_PASSCODE,
}));

function withLiveDetails<T extends { id: string; views?: number; location?: string }>(moments: T[]) {
  return moments.map(moment => {
    const live = one<{ views: number; location: string }>('SELECT views, location FROM photos WHERE id = ?', moment.id);
    return {
      ...moment,
      views: live?.views ?? moment.views ?? 0,
      location: live?.location || moment.location || '',
    };
  });
}

app.post('/api/public/photos/:id/view', c => {
  const row = one<{ id: string }>('SELECT id FROM photos WHERE id = ?', c.req.param('id'));
  if (!row) return c.json({ error: 'Photo not found' }, 404);
  run('UPDATE photos SET views = views + 1 WHERE id = ?', row.id);
  const updated = one<{ views: number }>('SELECT views FROM photos WHERE id = ?', row.id);
  return c.json({ views: updated?.views ?? 0 });
});

app.get('/api/public/2026', async c => {
  if (isSnowflakeConfigured()) {
    try {
      const archive = await readPublishedArchive();
      if (archive) return c.json({ ...archive, moments: withLiveDetails(archive.moments) });
    } catch {}
  }
  const row = one<{ published_at: number; moments: string }>(
    'SELECT published_at, moments FROM public_archive WHERE id = 1');
  if (!row) return c.json({ source: 'local', publishedAt: 0, moments: [], summary: summarize([]) });
  const moments = JSON.parse(row.moments) as PublishedMoment[];
  return c.json({
    source: 'local', publishedAt: row.published_at,
    moments: withLiveDetails(moments), summary: summarize(moments),
  });
});

/* Guest routes: the unguessable code from the QR is the only credential. */
type GuestRow = { id: string; name: string; isEveryone: number; eventId: string; eventName: string; date: string };
const byCode = (code: string) => one<GuestRow>(
  `SELECT g.id, g.name, g.is_everyone AS isEveryone, e.id AS eventId, e.name AS eventName, e.date
   FROM guests g JOIN events e ON e.id = g.event_id WHERE g.code = ?`, code);
const guestPhotos = (g: GuestRow) => all<{ id: string; ext: Ext }>(
  `SELECT ${PHOTO_COLS}, p.ext, COALESCE(NULLIF(p.moment_date, ''), e.date) AS date
   FROM photos p JOIN guests g ON g.id = p.guest_id JOIN events e ON e.id = g.event_id
   WHERE g.id = ? OR (g.event_id = ? AND g.is_everyone = 1)
   ORDER BY g.is_everyone, p.created_at`, g.id, g.eventId);

app.get('/api/g/:code', c => {
  const guest = byCode(c.req.param('code'));
  if (!guest) return c.json({ error: 'This code does not match any gallery' }, 404);
  const { name, isEveryone, eventName, date } = guest;
  return c.json({ name, isEveryone, eventName, date, photos: guestPhotos(guest) });
});

app.get('/api/g/:code/zip', async c => {
  const guest = byCode(c.req.param('code'));
  if (!guest) return c.json({ error: 'Not found' }, 404);
  const files: Record<string, Uint8Array> = {};
  let n = 0;
  for (const p of guestPhotos(guest)) files[`moment-${++n}.${p.ext}`] = await readFile(fileOf(p.id, p.ext));
  return c.body(zipSync(files, { level: 0 }), 200, {
    'content-type': 'application/zip', 'content-disposition': 'attachment; filename="moment-photos.zip"',
  });
});

app.route('/api', api);

app.get('/media/:id/:size', async c => {
  const row = one<{ id: string; ext: Ext }>('SELECT id, ext FROM photos WHERE id = ?', c.req.param('id'));
  if (!row) return c.notFound();
  const thumb = c.req.param('size') === 'thumb';
  const ext: Ext = thumb ? 'jpg' : row.ext;
  const headers: Record<string, string> = {
    'content-type': TYPES[ext], 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff',
  };
  if (c.req.query('download')) headers['content-disposition'] = `attachment; filename="moment-${row.id.slice(0, 8)}.${ext}"`;
  const bytes = await readFile(thumb ? thumbOf(row.id) : fileOf(row.id, row.ext));
  return c.body(new Uint8Array(bytes), 200, headers);
});
