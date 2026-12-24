-- Feedback board (packages/feedback). New posts are `pending` and hidden until a person changes the status.
CREATE TABLE IF NOT EXISTS feedback_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('idea', 'finding', 'bug')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'open', 'planned', 'building', 'shipped', 'declined')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX IF NOT EXISTS feedback_posts_status ON feedback_posts (status);
-- The primary key is what makes it one vote per browser.
CREATE TABLE IF NOT EXISTS feedback_votes (
  post_id INTEGER NOT NULL REFERENCES feedback_posts (id) ON DELETE CASCADE,
  voter TEXT NOT NULL,
  PRIMARY KEY (post_id, voter)
);
