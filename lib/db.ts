import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = process.env.DATABASE_PATH || './data/dara.db';

// Ensure the directory exists
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Auto-create tables on import
db.exec(`
  -- Assessment sessions
  CREATE TABLE IF NOT EXISTS sessions (
    id            TEXT PRIMARY KEY,
    created_at    TEXT DEFAULT (datetime('now')),
    status        TEXT DEFAULT 'interviewing',
    save_count    INTEGER DEFAULT 0,
    expires_at    TEXT,
    resume_token  TEXT UNIQUE
  );

  -- Chat messages
  CREATE TABLE IF NOT EXISTS messages (
    id            TEXT PRIMARY KEY,
    session_id    TEXT NOT NULL REFERENCES sessions(id),
    role          TEXT NOT NULL,
    content       TEXT NOT NULL,
    created_at    TEXT DEFAULT (datetime('now'))
  );

  -- Evaluation reports
  CREATE TABLE IF NOT EXISTS reports (
    id            TEXT PRIMARY KEY,
    session_id    TEXT NOT NULL UNIQUE REFERENCES sessions(id),
    content       TEXT NOT NULL,
    created_at    TEXT DEFAULT (datetime('now'))
  );
`);

export default db;
