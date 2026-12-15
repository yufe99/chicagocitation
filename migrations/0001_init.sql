-- Chicagocitation's Worker database. One binding (DB) serves every table;
-- migrations/ owns the schema. Tables per the backend contract:
-- sessions (QA writes its test buyer a row here and reads its cookie),
-- users, plans, orders, metadata usage and contact messages,
-- plus the site's own analytics/event table.

CREATE TABLE IF NOT EXISTS shipsite_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_sub TEXT,
  user_email TEXT NOT NULL,
  name TEXT,
  tier TEXT NOT NULL DEFAULT 'free',
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  google_sub TEXT,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  tier TEXT NOT NULL,
  interval TEXT NOT NULL,
  price_usd REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  external_id TEXT,
  tier TEXT NOT NULL,
  interval TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  amount_usd REAL NOT NULL DEFAULT 0,
  email TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS metadata_usage (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  period TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  UNIQUE (user_id, period)
);

CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  name TEXT,
  email TEXT,
  message TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL DEFAULT '{}',
  occurred_at TEXT NOT NULL,
  sid TEXT,
  aggregate INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_sessions_token ON shipsite_sessions (token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON shipsite_sessions (expires_at);
CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
CREATE INDEX IF NOT EXISTS idx_usage_user_period ON metadata_usage (user_id, period);
CREATE INDEX IF NOT EXISTS idx_contact_created ON shipsite_contact_messages (created_at);
