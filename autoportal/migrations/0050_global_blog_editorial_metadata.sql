ALTER TABLE global_blog_posts ADD COLUMN source_name TEXT;
ALTER TABLE global_blog_posts ADD COLUMN source_name_ar TEXT;
ALTER TABLE global_blog_posts ADD COLUMN source_url TEXT;
ALTER TABLE global_blog_posts ADD COLUMN source_published_at TEXT;
ALTER TABLE global_blog_posts ADD COLUMN verified_at TEXT;
ALTER TABLE global_blog_posts ADD COLUMN featured_image_alt TEXT;
ALTER TABLE global_blog_posts ADD COLUMN featured_image_alt_ar TEXT;
ALTER TABLE global_blog_posts ADD COLUMN image_credit TEXT;
ALTER TABLE global_blog_posts ADD COLUMN image_license TEXT;
ALTER TABLE global_blog_posts ADD COLUMN key_takeaways TEXT NOT NULL DEFAULT '';
ALTER TABLE global_blog_posts ADD COLUMN key_takeaways_ar TEXT NOT NULL DEFAULT '';
ALTER TABLE global_blog_posts ADD COLUMN carousel_order INTEGER NOT NULL DEFAULT 0
  CHECK (carousel_order >= 0);
