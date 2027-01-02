import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

export const DATA_DIR = process.env.DATA_DIR ?? 'data';
export const UPLOADS = join(DATA_DIR, 'uploads');
mkdirSync(UPLOADS, { recursive: true });

export const db = new DatabaseSync(join(DATA_DIR, 'moment.db'));
db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY, studio TEXT NOT NULL, name TEXT NOT NULL,
    date TEXT NOT NULL, created_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS guests (
    id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name TEXT NOT NULL, code TEXT NOT NULL UNIQUE,
    is_everyone INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS photos (
    id TEXT PRIMARY KEY, guest_id TEXT NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
    ext TEXT NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL, created_at INTEGER NOT NULL,
    story TEXT NOT NULL DEFAULT '', moment_date TEXT NOT NULL DEFAULT '', views INTEGER NOT NULL DEFAULT 0,
    location TEXT NOT NULL DEFAULT '');
  CREATE TABLE IF NOT EXISTS public_archive (
    id INTEGER PRIMARY KEY CHECK (id = 1), published_at INTEGER NOT NULL, moments TEXT NOT NULL,
    studio TEXT NOT NULL DEFAULT '');
`);

const archiveColumns = db.prepare('PRAGMA table_info(public_archive)').all() as { name: string }[];
if (!archiveColumns.some(column => column.name === 'studio'))
  db.exec("ALTER TABLE public_archive ADD COLUMN studio TEXT NOT NULL DEFAULT ''");

const photoColumns = db.prepare('PRAGMA table_info(photos)').all() as { name: string }[];
for (const [column, migration] of [
  ['story', "ALTER TABLE photos ADD COLUMN story TEXT NOT NULL DEFAULT ''"],
  ['moment_date', "ALTER TABLE photos ADD COLUMN moment_date TEXT NOT NULL DEFAULT ''"],
  ['views', "ALTER TABLE photos ADD COLUMN views INTEGER NOT NULL DEFAULT 0"],
  ['location', "ALTER TABLE photos ADD COLUMN location TEXT NOT NULL DEFAULT ''"],
] as const) {
  if (!photoColumns.some(existing => existing.name === column)) db.exec(migration);
}
