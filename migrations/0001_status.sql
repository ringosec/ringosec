-- Status history, written by the Worker's Cron Trigger (worker.mjs `scheduled`), read by /api/status.
CREATE TABLE IF NOT EXISTS components (name TEXT PRIMARY KEY, ok INTEGER NOT NULL, since TEXT NOT NULL, checked TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS incidents (id INTEGER PRIMARY KEY, component TEXT NOT NULL, started TEXT NOT NULL, resolved TEXT, detail TEXT);
CREATE INDEX IF NOT EXISTS incidents_open ON incidents (component) WHERE resolved IS NULL;
