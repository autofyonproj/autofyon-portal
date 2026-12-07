CREATE TABLE IF NOT EXISTS market_briefings (
  id TEXT PRIMARY KEY,
  published_at TEXT NOT NULL,
  source_data_json TEXT NOT NULL,
  faq_en_json TEXT NOT NULL,
  faq_ar_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_market_briefings_published
  ON market_briefings(published_at DESC);

CREATE TABLE IF NOT EXISTS market_briefing_refresh_lock (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  token TEXT,
  locked_until TEXT NOT NULL
);
INSERT OR IGNORE INTO market_briefing_refresh_lock (id, token, locked_until)
VALUES (1, NULL, '1970-01-01 00:00:00');
