-- ============================================================
-- autoportal D1 migration 0045 - Auto One Egypt Luxury Gold Hero Slide
-- ============================================================
-- Adds the self-hosted animated hero embed slide
-- `/slides/autonegypt-gold-reveal.html` for the `auto-one-egypt` showroom.
-- Uses `overlayOpacity: 0` and `showCaption: false` so GalleryCarousel
-- presents the obsidian/gold kinetic reveal cleanly without scrim or duplicate text.

INSERT OR REPLACE INTO vendor_gallery
  (id, business_id, section_id, url, caption, caption_ar, media_data,
   media_type, video_id, display_order, placement, is_hero, show_on_minisite, approval_status)
SELECT
  'gal_auto_one_gold_reveal',
  id,
  'sec_1_identity',
  '/slides/autonegypt-gold-reveal.html',
  'Auto One Egypt — Autonegypt.com',
  'أوتو ون مصر — Autonegypt.com',
  '{"animation":"fade","overlayOpacity":0,"showCaption":false,"captionBg":"transparent"}',
  'embed',
  NULL,
  0,
  'carousel',
  1,
  1,
  'approved'
FROM businesses
WHERE slug = 'auto-one-egypt'
LIMIT 1;
