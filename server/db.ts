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
    story TEXT NOT NULL DEFAULT '');
  CREATE TABLE IF NOT EXISTS public_archive (
    id INTEGER PRIMARY KEY CHECK (id = 1), published_at INTEGER NOT NULL, moments TEXT NOT NULL);
`);

const photoColumns = db.prepare('PRAGMA table_info(photos)').all() as { name: string }[];
if (!photoColumns.some(column => column.name === 'story'))
  db.exec("ALTER TABLE photos ADD COLUMN story TEXT NOT NULL DEFAULT ''");
