ALTER TABLE global_blog_posts
  ADD COLUMN featured_in_home_carousel INTEGER NOT NULL DEFAULT 0
  CHECK (featured_in_home_carousel IN (0, 1));

CREATE TABLE IF NOT EXISTS global_blog_post_business_targets (
  post_id TEXT NOT NULL REFERENCES global_blog_posts(id) ON DELETE CASCADE,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (post_id, business_id)
);

CREATE INDEX IF NOT EXISTS idx_global_blog_post_business_targets_business
  ON global_blog_post_business_targets(business_id, post_id);
