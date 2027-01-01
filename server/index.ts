import { readFile } from 'node:fs/promises';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { app } from './app.ts';

app.use('*', serveStatic({ root: './dist' }));
app.get('*', async c => c.html(await readFile('dist/studio.html', 'utf8')));

const port = Number(process.env.PORT ?? 3000);
serve({ fetch: app.fetch, port }, () => console.log(`Moment on http://localhost:${port}`));
