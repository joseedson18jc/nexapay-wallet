-- Audit trail of the closed site (Cloudflare D1 database "nexapay-audit", binding AUDIT). Used by audit.js.
CREATE TABLE IF NOT EXISTS people (
  uid TEXT PRIMARY KEY, name TEXT NOT NULL, full TEXT NOT NULL DEFAULT '', admin INTEGER NOT NULL DEFAULT 0
);
-- vis: 1 = the app is in front, 0 = open in the background, -1 = closed.
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY, tok TEXT NOT NULL UNIQUE, uid TEXT NOT NULL, tag TEXT NOT NULL, admin INTEGER NOT NULL,
  t0 INTEGER NOT NULL, exp INTEGER NOT NULL, seen INTEGER NOT NULL, vis INTEGER NOT NULL DEFAULT 1, ended INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS sessions_uid ON sessions (uid, t0);
-- One row each time a person comes in: pw 1 = typed the password, 0 = came back while still signed in.
CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY, uid TEXT NOT NULL, sid INTEGER NOT NULL, pw INTEGER NOT NULL, t0 INTEGER NOT NULL, seen INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 0, ip TEXT NOT NULL, place TEXT NOT NULL, device TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS visits_uid ON visits (uid, t0);
CREATE INDEX IF NOT EXISTS visits_sid ON visits (sid);
-- One row per thing a person did. n is a number the browser gives each event, so a resend is not counted twice.
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY, t INTEGER NOT NULL, uid TEXT NOT NULL, sid INTEGER NOT NULL, n TEXT NOT NULL,
  kind TEXT NOT NULL, page TEXT NOT NULL, label TEXT NOT NULL, detail TEXT NOT NULL, UNIQUE (sid, n)
);
CREATE INDEX IF NOT EXISTS events_t ON events (t);
CREATE INDEX IF NOT EXISTS events_uid ON events (uid, t);
