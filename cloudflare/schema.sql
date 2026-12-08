-- Sina Pure Foods: Cloudflare D1 schema
-- Run this in the existing D1 database named sina-pure-foods-db.
CREATE TABLE IF NOT EXISTS account_state (
  user_id TEXT PRIMARY KEY,
  state_json TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS viewer_access (
  viewer_email TEXT PRIMARY KEY,
  owner_uid TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_viewer_access_owner
ON viewer_access(owner_uid);
