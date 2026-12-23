CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT,
  phone TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS subscriptions (
  user_id TEXT PRIMARY KEY,
  plan TEXT DEFAULT 'free',
  status TEXT DEFAULT 'inactive',
  purchase_token_hash TEXT,
  expires_at TEXT,
  last_verified_at TEXT
);

CREATE TABLE IF NOT EXISTS live_configs (
  test_id TEXT PRIMARY KEY,
  enabled INTEGER DEFAULT 0,
  title TEXT,
  start_time_iso TEXT,
  end_time_iso TEXT,
  duration_minutes INTEGER DEFAULT 120,
  paper_json TEXT,
  answer_key_json TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS live_attempts (
  id TEXT PRIMARY KEY,
  test_id TEXT,
  user_id TEXT,
  score REAL,
  correct_count INTEGER,
  wrong_count INTEGER,
  submitted_at TEXT
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  question_id TEXT,
  reasons_json TEXT,
  detail TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS history_summary (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  attempt_title TEXT,
  score REAL,
  accuracy INTEGER,
  created_at TEXT
);
