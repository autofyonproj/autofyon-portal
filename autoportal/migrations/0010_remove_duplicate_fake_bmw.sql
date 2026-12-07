-- ============================================================
-- AutoFyon migration 0010 - retire the duplicate demo BMW
-- ============================================================
--
-- biz_brand_bmw is the real BMW brand entity.
-- biz_bmw/demo-bmw is the legacy deterministic demo seed. It is neither
-- a separately verified agency nor the official BMW catalogue.
--
-- Retire the demo brand and descendants so they cannot appear in public
-- catalogue, direct minisite, or service-link surfaces. Do not delete rows:
-- history and idempotent 0003 re-seeding remain intact.

UPDATE businesses
SET published = 0,
    status = 'retired'
WHERE id = 'biz_bmw'
   OR parent_business_id = 'biz_bmw';

DELETE FROM business_relationships
WHERE from_business_id IN ('biz_bmw', 'biz_x5', 'biz_x5_xdrive40i')
   OR to_business_id IN ('biz_bmw', 'biz_x5', 'biz_x5_xdrive40i');
