-- ============================================================
-- autoportal D1 migration 0051 — vehicle classification,
-- new/competing Egypt brand taxonomy, and trim/dealer shelves
-- ============================================================
-- Pure data / vocabulary migration: preserves frozen tables
-- (businesses, units) and adds bilingual form_fields, field_groups,
-- and relational shelf specifications.

-- ── 1. Expand relational shelves so all car levels show dealers & network ────
UPDATE sections
   SET options = '{"markets":["automotive"],"component":"related_minisites","relationship":[{"relation":"children","direction":"out","as":"cards"},{"relation":"sold_by","direction":"out","as":"cards"}]}'
 WHERE id = 'sec_auto_inventory';

UPDATE sections
   SET options = '{"markets":["automotive"],"component":"network_tree","relationship":[{"relation":"children","direction":"out","as":"tree"},{"relation":"represented_by","direction":"out","as":"cards"},{"relation":"distributed_by","direction":"out","as":"cards"},{"relation":"serviced_by","direction":"out","as":"cards"},{"relation":"agent_of","direction":"out","as":"chips"}]}'
 WHERE id = 'sec_auto_network';

-- Peer competitor comparison shelf using existing legal relation `compatible_with`
INSERT OR REPLACE INTO sections (id, name, name_ar, icon, sort_order, enable_gallery, enable_blog, content_kind, options) VALUES
  ('sec_auto_competitors', 'Comparable Rivals', 'المنافسون المباشرون', 'fa-scale-balanced', 37, 0, 0, 'mixed',
   '{"markets":["automotive"],"component":"related_minisites","relationship":[{"relation":"compatible_with","direction":"both","as":"cards"}]}');

-- Attach sec_auto_inventory to vehicle_brand and sec_auto_competitors to vehicle_model
UPDATE business_types
   SET own_sections = '["sec_auto_specs","sec_auto_models","sec_auto_inventory","sec_auto_origin","sec_auto_network"]'
 WHERE id = 'vehicle_brand';

UPDATE business_types
   SET own_sections = '["sec_auto_specs","sec_auto_exterior","sec_auto_interior","sec_auto_engine","sec_auto_comfort","sec_auto_safety","sec_auto_technology","sec_auto_variants","sec_auto_inventory","sec_auto_protection","sec_auto_parts","sec_auto_origin","sec_auto_network","sec_auto_competitors"]'
 WHERE id = 'vehicle_model';

-- ── 2. Brand classification: origin, Egypt market entry, distribution, tier ──
INSERT OR REPLACE INTO field_groups (id, business_type_id, section_id, name, label, label_ar, sort_order, active) VALUES
  ('fg_vehicle_brand_identity_egypt_market', 'vehicle_brand', 'sec_1_identity', 'egypt_market', 'Egypt Market Presence', 'التواجد في السوق المصري', 4, 1);

INSERT OR REPLACE INTO form_fields
  (business_type_id, section_id, name, label, label_ar, field_type, group_key, sort_order, options, show_as_slide)
VALUES
  ('vehicle_brand', 'sec_1_identity', 'origin_region', 'Origin Region', 'منطقة المنشأ', 'select', 'heritage', 5,
   '{"enum":["China","Europe","Japan","South Korea","USA","Other"]}', 0),
  ('vehicle_brand', 'sec_1_identity', 'egypt_market_status', 'Egypt Market Status', 'حالة العلامة في مصر', 'select', 'egypt_market', 1,
   '{"enum":["established_leader","new_entrant","competing_challenger","upcoming_announced","parallel_import_only"]}', 0),
  ('vehicle_brand', 'sec_1_identity', 'egypt_entry_year', 'Egypt Launch Year', 'سنة الدخول لمصر', 'number', 'egypt_market', 2, NULL, 0),
  ('vehicle_brand', 'sec_1_identity', 'distribution_status', 'Distribution Model', 'نظام التوزيع', 'select', 'egypt_market', 3,
   '{"enum":["official_exclusive_agent","multi_distributor","direct_oem","independent_importers"]}', 0),
  ('vehicle_brand', 'sec_1_identity', 'local_assembly', 'Local Assembly (CKD)', 'تجميع محلي (CKD)', 'boolean', 'egypt_market', 4, NULL, 0),
  ('vehicle_brand', 'sec_1_identity', 'brand_tier', 'Market Tier', 'الفئة السوقية', 'select', 'egypt_market', 5,
   '{"enum":["budget","mainstream","near_premium","luxury","ev_specialist"]}', 0);

-- ── 3. Model classification: vehicle category, body type, segment, quality ───
INSERT OR REPLACE INTO field_groups (id, business_type_id, section_id, name, label, label_ar, sort_order, active) VALUES
  ('fg_vehicle_model_identity_classification', 'vehicle_model', 'sec_1_identity', 'classification', 'Vehicle Classification', 'تصنيف المركبة', 4, 1),
  ('fg_vehicle_model_competitors_benchmark', 'vehicle_model', 'sec_auto_competitors', 'benchmark', 'Competitive Edge', 'الميزة التنافسية', 1, 1);

INSERT OR REPLACE INTO form_fields
  (business_type_id, section_id, name, label, label_ar, field_type, group_key, sort_order, options, show_as_slide)
VALUES
  ('vehicle_model', 'sec_1_identity', 'vehicle_category', 'Vehicle Category', 'فئة المركبة', 'select', 'classification', 1,
   '{"enum":["car","motorcycle","scooter","commercial"]}', 0),
  ('vehicle_model', 'sec_1_identity', 'body_type', 'Body Type', 'نمط الهيكل', 'select', 'classification', 2,
   '{"enum":["Sedan","SUV","Crossover","Hatchback","Coupe","MPV","Pickup","Commercial Van","Motorcycle","Scooter"]}', 0),
  ('vehicle_model', 'sec_1_identity', 'segment', 'Market Segment', 'الشريحة', 'select', 'classification', 3,
   '{"enum":["A - Mini","B - Subcompact","C - Compact","D - Mid-Size","E - Executive","F - Luxury","LCV / Commercial"]}', 0),
  ('vehicle_model', 'sec_1_identity', 'seating_capacity_band', 'Seating Band', 'سعة المقاعد', 'select', 'classification', 4,
   '{"enum":["2","4-5","7+"]}', 0),
  ('vehicle_model', 'sec_1_identity', 'quality_tier', 'Quality & Craft Tier', 'مستوى الجودة والتجهيز', 'select', 'classification', 5,
   '{"enum":["entry","mainstream","upper_mainstream","premium","luxury"]}', 0),
  ('vehicle_model', 'sec_1_identity', 'warranty_years', 'Warranty (Years)', 'سنوات الضمان', 'number', 'classification', 6, NULL, 0),
  ('vehicle_model', 'sec_1_identity', 'warranty_km', 'Warranty (km)', 'كيلومترات الضمان', 'number', 'classification', 7, NULL, 0),
  ('vehicle_model', 'sec_auto_engine', 'battery_warranty_years', 'Battery Warranty (Years)', 'ضمان البطارية (سنوات)', 'number', 'charging', 5, NULL, 0),
  ('vehicle_model', 'sec_auto_specs', 'safety_program', 'Safety Rating Program', 'جهة تقييم الأمان', 'select', 'safety', 20,
   '{"enum":["Euro NCAP","C-NCAP","ANCAP","IIHS","Not Rated"]}', 0),
  ('vehicle_model', 'sec_auto_competitors', 'benchmark_summary', 'Competitive Advantage Summary', 'ملخص التفوق والمقارنة بالمنافسين', 'textarea', 'benchmark', 1, NULL, 0);

-- ── 4. Expand powertrain enum on vehicle_model specs (adds MHEV, EREV, CNG) ──
UPDATE form_fields
   SET options = '{"enum":["Petrol","Diesel","MHEV","Hybrid","PHEV","EREV","Electric","CNG / Dual-Fuel"]}'
 WHERE business_type_id = 'vehicle_model'
   AND section_id = 'sec_auto_specs'
   AND name = 'engine_type';
