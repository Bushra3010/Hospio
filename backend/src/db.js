const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

// New file name: the locum-only app does not share tables with the old jobs/marketplace database.
const db = new Database(path.join(DATA_DIR, 'locum.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  city TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  specialty TEXT,
  place_name TEXT,
  city TEXT NOT NULL,
  area TEXT,
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  hours REAL NOT NULL,
  pay REAL NOT NULL,
  pay_type TEXT NOT NULL CHECK (pay_type IN ('hour','total')),
  contact_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','filled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS posts_open ON posts (status, date, start_time);
CREATE INDEX IF NOT EXISTS posts_user ON posts (user_id);
`);

module.exports = db;
