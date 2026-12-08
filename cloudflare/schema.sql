-- Sina Pure Foods: Cloudflare D1 schema
-- One JSON account row per approved owner, preserving the existing Firestore data shape.
CREATE TABLE IF NOT EXISTS accounts (
  owner_uid TEXT PRIMARY KEY NOT NULL,
  owner_email TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Read-only viewer accounts. Owners can only manage their own viewer links.
CREATE TABLE IF NOT EXISTS viewers (
  viewer_email TEXT PRIMARY KEY NOT NULL COLLATE NOCASE,
  owner_uid TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_viewers_owner_uid ON viewers(owner_uid);
