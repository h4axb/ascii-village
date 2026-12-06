-- The Preview test database (asciia-feedback-preview), initialised with the
-- same schema the production database has today. Applied ONLY with the
-- Preview-only config, which cannot reach production:
--   npm run preview:db:migrate
--   (= wrangler d1 migrations apply asciia-feedback-preview --remote --config wrangler.preview-db.jsonc)
--
-- Every table in its current shape: worker/feedback.sql plus what the Worker
-- creates and later extends on first use (functions/api/session.ts SCHEMA +
-- its ALTERs, events.ts, feedback.ts addColumns, participant.ts, study.ts,
-- journal.ts). All IF NOT EXISTS, so the Worker's own ensure*() steps find
-- everything in place and change nothing. A schema change in those files
-- needs a new numbered file here too.

-- crafting feedback (worker/feedback.sql, functions/api/feedback.ts)
CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  at INTEGER NOT NULL,
  player TEXT NOT NULL,
  link TEXT,
  kind TEXT,
  vote TEXT NOT NULL,
  data TEXT NOT NULL,
  participant TEXT,
  run_order TEXT,
  condition INTEGER,
  design TEXT,
  fallback_used INTEGER,
  fallback_reason TEXT
);
CREATE INDEX IF NOT EXISTS feedback_at ON feedback (at);

-- the app's own one-off data fixes (functions/api/feedback.ts)
CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY, at INTEGER NOT NULL);

-- personal invite links and their budgets (functions/api/session.ts; CRAFTS = 6)
CREATE TABLE IF NOT EXISTS invites (
  key TEXT PRIMARY KEY,
  link TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL,
  started INTEGER,
  device TEXT,
  completed INTEGER,
  participant_id TEXT,
  crafts_allowed INTEGER NOT NULL DEFAULT 6,
  crafts_used INTEGER NOT NULL DEFAULT 0,
  bonus_tokens INTEGER NOT NULL DEFAULT 0,
  expires_extra INTEGER NOT NULL DEFAULT 0,
  talk_used INTEGER NOT NULL DEFAULT 0,
  consented INTEGER,
  run_order TEXT,
  reopened INTEGER,
  last_seen INTEGER
);
CREATE TABLE IF NOT EXISTS craft_ids (key TEXT NOT NULL, id TEXT NOT NULL, kind TEXT NOT NULL, item TEXT, calls INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (key, id));
CREATE TABLE IF NOT EXISTS item_extras (key TEXT NOT NULL, item TEXT NOT NULL, extra INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (key, item));
CREATE TABLE IF NOT EXISTS llm_open (day TEXT PRIMARY KEY, n INTEGER NOT NULL);

-- participant ids (functions/api/participant.ts, session.ts)
CREATE TABLE IF NOT EXISTS participants (n INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, link TEXT NOT NULL, run_order TEXT NOT NULL);

-- the run log (functions/api/events.ts)
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  at INTEGER NOT NULL,
  participant TEXT NOT NULL,
  link TEXT,
  type TEXT NOT NULL,
  data TEXT NOT NULL,
  run_order TEXT,
  condition INTEGER,
  design TEXT,
  fallback_used INTEGER
);
CREATE INDEX IF NOT EXISTS events_participant ON events (participant, at);

-- the study dashboard (functions/api/study.ts)
CREATE TABLE IF NOT EXISTS study (coll TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY (coll, id));
CREATE TABLE IF NOT EXISTS study_versions (id TEXT NOT NULL, part INTEGER NOT NULL, at INTEGER NOT NULL, reason TEXT NOT NULL, size INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (id, part));
CREATE TABLE IF NOT EXISTS study_game (id TEXT NOT NULL, part INTEGER NOT NULL, at INTEGER NOT NULL, reason TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (id, part));

-- the project journal (functions/api/journal.ts)
CREATE TABLE IF NOT EXISTS journal (coll TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY (coll, id));
CREATE TABLE IF NOT EXISTS journal_history (coll TEXT NOT NULL, id TEXT NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS journal_files (id TEXT NOT NULL, part INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (id, part));
