-- ========================================================
-- Brand Ingestion: Kia (كيا)
-- Generated: 2026-11-24 08:57:54
-- ========================================================

-- 1. Register / Update Brand Node
INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_brand_kia',
  'Kia',
  'كيا',
  'kia',
  'vehicle_brand',
  'automotive',
  NULL,
  '/kia',
  'standalone',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_1_identity":{"brand_origin":"South Korea","official_website":"https://kia.com.eg"},"_data_provenance":{"sources":[{"id":"kia_src_1","title":"Kia Egypt official homepage / model lineup","publisher":"Kia / authorized distributor","url":"https://www.kia.com/eg/","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_2","title":"Kia Egypt Sportage","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/models/The_Sportage","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_3","title":"Kia Egypt Carnival","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/models/The_Carnival","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_4","title":"Kia Egypt Sorento","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/models/The_Sorento","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_5","title":"Kia Egypt Seltos","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/models/The_Seltos","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_6","title":"Kia Egypt K4","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/models/The_K4","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_7","title":"Kia Egypt EV3","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/kia-ev3","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_8","title":"Kia Egypt EV5","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/kia-ev5","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_9","title":"Kia Egypt EV6","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/kia-ev6","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_10","title":"Kia Egypt EV9","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/kia-ev9","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_11","title":"Kia Saudi Arabia Aljabr homepage","publisher":"Kia / authorized distributor","url":"https://www.kia.com/aljabr/en/main.html","market":"Saudi Arabia","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_12","title":"Kia Saudi Arabia Carens","publisher":"Kia / authorized distributor","url":"https://www.kia.com/aljabr/en/showroom/carens/features.html","market":"Saudi Arabia","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_13","title":"Kia Saudi Arabia Tasman","publisher":"Kia / authorized distributor","url":"https://www.kia.com/aljabr/en/showroom/tasman/features.html","market":"Saudi Arabia","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_14","title":"Kia Saudi Arabia K4","publisher":"Kia / authorized distributor","url":"https://www.kia.com/aljabr/en/showroom/k4/features.html","market":"Saudi Arabia","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_15","title":"Kia Saudi Arabia K8","publisher":"Kia / authorized distributor","url":"https://www.kia.com/aljabr/en/showroom/k8/features.html","market":"Saudi Arabia","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_16","title":"Kia Saudi Arabia EV5","publisher":"Kia / authorized distributor","url":"https://www.kia.com/aljabr/en/showroom/ev5/features.html","market":"Saudi Arabia","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_17","title":"Kia Saudi Arabia Sportage L","publisher":"Kia / authorized distributor","url":"https://www.kia.com/aljabr/en/showroom/sportage-L/features.html","market":"Saudi Arabia","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_18","title":"Kia UAE homepage","publisher":"Kia / authorized distributor","url":"https://www.kia.com/ae/","market":"UAE","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_19","title":"Kia UAE Tasman campaign","publisher":"Kia / authorized distributor","url":"https://www.kia-uae.com/promotion/tasman/","market":"UAE","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_20","title":"Kia UAE EV5","publisher":"Kia / authorized distributor","url":"https://www.kia-uae.com/showroom/ev5/features/","market":"UAE","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_21","title":"Kia UAE SUV range campaign","publisher":"Kia / authorized distributor","url":"https://www.kia-uae.com/promotion/kia-suv-range-campaign/","market":"UAE","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_22","title":"Kia UAE family cars campaign","publisher":"Kia / authorized distributor","url":"https://www.kia-uae.com/promotion/kia-family-cars-campaign/","market":"UAE","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_23","title":"Kia UAE sedan range campaign","publisher":"Kia / authorized distributor","url":"https://www.kia-uae.com/promotion/kia-sedan-range-campaign/","market":"UAE","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_24","title":"Kia UAE EV range campaign","publisher":"Kia / authorized distributor","url":"https://www.kia-uae.com/promotion/ev-range-campaign/","market":"UAE","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_25","title":"Central Bank of Egypt exchange rates","publisher":"Kia / authorized distributor","url":"https://www.cbe.org.eg/en/economic-research/statistics/exchange-rates","market":"All","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_26","title":"Kia Egypt EV3 specifications","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/kia-ev3-specifications","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_27","title":"Kia Egypt EV9 specifications","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/kia-ev9-specifications","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_28","title":"Kia Saudi EV5 specifications","publisher":"Kia / authorized distributor","url":"https://www.kia.com/aljabr/en/showroom/ev5/specification.html","market":"Saudi Arabia","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_29","title":"Kia UAE EV5 features/specifications","publisher":"Kia / authorized distributor","url":"https://www.kia-uae.com/showroom/ev5/features/","market":"UAE","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_30","title":"Kia UAE EV5 dimensions","publisher":"Kia / authorized distributor","url":"https://www.kia-uae.com/showroom/ev5/specification/","market":"UAE","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_31","title":"Kia Egypt locations page 1","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/dealers","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_32","title":"Kia Egypt locations page 2","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/dealers?page=2","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_33","title":"Kia Egypt locations page 3","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/dealers?page=3","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_34","title":"Kia Egypt locations page 4","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/dealers?page=4","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_35","title":"Kia Egypt locations page 5","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/dealers?page=5","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_36","title":"Kia Saudi Aljabr live dealer directory extraction","publisher":"Kia / authorized distributor","url":"https://www.kia.com/aljabr/en/shopping-tools/find-a-dealer.html","market":"Saudi Arabia","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_37","title":"Kia UAE location directory","publisher":"Kia / authorized distributor","url":"https://www.kia-uae.com/location/","market":"UAE","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_38","title":"Kia Egypt contact page","publisher":"Kia / authorized distributor","url":"https://kia.com.eg/contact_us","market":"Egypt","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"},{"id":"kia_src_39","title":"Kia UAE contact page","publisher":"Kia / authorized distributor","url":"https://www.kia-uae.com/contact-us/","market":"UAE","model_year":"","trim":"","locator":"","excerpt":"","access_date":"2026-11-24","confidence":"Official"}]}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

-- 2. Register Official Agency / Distributor
INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_dist_kia_egypt',
  'Kia Egypt',
  'كيا مصر',
  'kia-egypt',
  'distributor',
  'automotive',
  NULL,
  '/kia-egypt',
  'standalone',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_vendor_identity":{"company_name":"Kia Egypt","company_name_ar":"كيا مصر","phone":null,"website":"https://kia.com.eg","official_brands":["Kia"]}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

-- ── Model: Kia Sportage ─────────────────────────────
INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_model_kia_sportage',
  'Sportage',
  'Sportage',
  'sportage',
  'vehicle_model',
  'automotive',
  'biz_brand_kia',
  '/kia/sportage',
  'standalone',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_1_identity":{"category":"SUV","model_name":"Sportage","model_name_ar":"Sportage","official_specs":{},"year":2027},"sec_auto_specs":{},"_data_provenance":{"field_sources":{"sec_auto_specs.egypt_starting_price":"kia_src_2"}}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  slug = excluded.slug,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO business_relationships (
        id, from_business_id, to_business_id, relation_type, is_primary
) VALUES (
  'edge_biz_model_kia_sportage_sold_by_biz_dist_kia_egypt',
  'biz_model_kia_sportage',
  'biz_dist_kia_egypt',
  'sold_by',
  1
) ON CONFLICT(from_business_id, to_business_id, relation_type) DO UPDATE SET is_primary = 1;

-- ── Model: Kia Carnival ─────────────────────────────
INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_model_kia_carnival',
  'Carnival',
  'Carnival',
  'carnival',
  'vehicle_model',
  'automotive',
  'biz_brand_kia',
  '/kia/carnival',
  'standalone',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_1_identity":{"category":"MPV","model_name":"Carnival","model_name_ar":"Carnival","official_specs":{},"year":2026},"sec_auto_specs":{},"_data_provenance":{"field_sources":{"sec_auto_specs.egypt_starting_price":"kia_src_3"}}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  slug = excluded.slug,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO business_relationships (
        id, from_business_id, to_business_id, relation_type, is_primary
) VALUES (
  'edge_biz_model_kia_carnival_sold_by_biz_dist_kia_egypt',
  'biz_model_kia_carnival',
  'biz_dist_kia_egypt',
  'sold_by',
  1
) ON CONFLICT(from_business_id, to_business_id, relation_type) DO UPDATE SET is_primary = 1;

-- ── Model: Kia Sorento ─────────────────────────────
INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_model_kia_sorento',
  'Sorento',
  'Sorento',
  'sorento',
  'vehicle_model',
  'automotive',
  'biz_brand_kia',
  '/kia/sorento',
  'standalone',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_1_identity":{"category":"SUV","model_name":"Sorento","model_name_ar":"Sorento","official_specs":{},"year":2026},"sec_auto_specs":{},"_data_provenance":{"field_sources":{"sec_auto_specs.egypt_starting_price":"kia_src_4"}}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  slug = excluded.slug,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO business_relationships (
        id, from_business_id, to_business_id, relation_type, is_primary
) VALUES (
  'edge_biz_model_kia_sorento_sold_by_biz_dist_kia_egypt',
  'biz_model_kia_sorento',
  'biz_dist_kia_egypt',
  'sold_by',
  1
) ON CONFLICT(from_business_id, to_business_id, relation_type) DO UPDATE SET is_primary = 1;

-- ── Model: Kia Seltos ─────────────────────────────
INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_model_kia_seltos',
  'Seltos',
  'Seltos',
  'seltos',
  'vehicle_model',
  'automotive',
  'biz_brand_kia',
  '/kia/seltos',
  'standalone',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_1_identity":{"category":"SUV","model_name":"Seltos","model_name_ar":"Seltos","official_specs":{},"year":2027},"sec_auto_specs":{},"_data_provenance":{"field_sources":{"sec_auto_specs.egypt_starting_price":"kia_src_5"}}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  slug = excluded.slug,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO business_relationships (
        id, from_business_id, to_business_id, relation_type, is_primary
) VALUES (
  'edge_biz_model_kia_seltos_sold_by_biz_dist_kia_egypt',
  'biz_model_kia_seltos',
  'biz_dist_kia_egypt',
  'sold_by',
  1
) ON CONFLICT(from_business_id, to_business_id, relation_type) DO UPDATE SET is_primary = 1;

-- ── Model: Kia K4 ─────────────────────────────
INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_model_kia_k4',
  'K4',
  'K4',
  'k4',
  'vehicle_model',
  'automotive',
  'biz_brand_kia',
  '/kia/k4',
  'standalone',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_1_identity":{"category":"Sedan","model_name":"K4","model_name_ar":"K4","official_specs":{},"year":2027},"sec_auto_specs":{},"_data_provenance":{"field_sources":{"sec_auto_specs.egypt_starting_price":"kia_src_6"}}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  slug = excluded.slug,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO business_relationships (
        id, from_business_id, to_business_id, relation_type, is_primary
) VALUES (
  'edge_biz_model_kia_k4_sold_by_biz_dist_kia_egypt',
  'biz_model_kia_k4',
  'biz_dist_kia_egypt',
  'sold_by',
  1
) ON CONFLICT(from_business_id, to_business_id, relation_type) DO UPDATE SET is_primary = 1;

-- ── Model: Kia EV3 ─────────────────────────────
INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_model_kia_ev3',
  'EV3',
  'EV3',
  'ev3',
  'vehicle_model',
  'automotive',
  'biz_brand_kia',
  '/kia/ev3',
  'standalone',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_1_identity":{"category":"SUV","model_name":"EV3","model_name_ar":"EV3","official_specs":{},"year":2027},"sec_auto_specs":{},"sec_listing_price":{"official_price_egp":1450000,"currency":"EGP","price_note":null,"price_note_ar":null,"trim_range":{"min":1450000,"max":2100000,"count":3}},"_data_provenance":{"field_sources":{"sec_auto_specs.egypt_starting_price":"kia_src_7"}}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  slug = excluded.slug,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO business_relationships (
        id, from_business_id, to_business_id, relation_type, is_primary
) VALUES (
  'edge_biz_model_kia_ev3_sold_by_biz_dist_kia_egypt',
  'biz_model_kia_ev3',
  'biz_dist_kia_egypt',
  'sold_by',
  1
) ON CONFLICT(from_business_id, to_business_id, relation_type) DO UPDATE SET is_primary = 1;

INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_trim_ev3_ev3_air',
  'Air',
  'Air',
  'ev3-air',
  'vehicle_trim',
  'automotive',
  'biz_model_kia_ev3',
  '/kia/ev3/ev3-air',
  'embedded',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_listing_price":{"official_price_egp":1450000,"currency":"EGP"},"sec_1_identity":{"trim_name":"Air","trim_name_ar":"Air"}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_trim_ev3_ev3_earth',
  'Earth',
  'Earth',
  'ev3-earth',
  'vehicle_trim',
  'automotive',
  'biz_model_kia_ev3',
  '/kia/ev3/ev3-earth',
  'embedded',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_listing_price":{"official_price_egp":1850000,"currency":"EGP"},"sec_1_identity":{"trim_name":"Earth","trim_name_ar":"Earth"}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_trim_ev3_ev3_gt_line',
  'GT-Line',
  'GT-Line',
  'ev3-gt-line',
  'vehicle_trim',
  'automotive',
  'biz_model_kia_ev3',
  '/kia/ev3/ev3-gt-line',
  'embedded',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_listing_price":{"official_price_egp":2100000,"currency":"EGP"},"sec_1_identity":{"trim_name":"GT-Line","trim_name_ar":"GT-Line"}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

-- ── Model: Kia EV5 ─────────────────────────────
INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_model_kia_ev5',
  'EV5',
  'EV5',
  'ev5',
  'vehicle_model',
  'automotive',
  'biz_brand_kia',
  '/kia/ev5',
  'standalone',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_1_identity":{"category":"SUV","model_name":"EV5","model_name_ar":"EV5","official_specs":{},"year":2026},"sec_auto_specs":{},"sec_listing_price":{"official_price_egp":2100000,"currency":"EGP","price_note":null,"price_note_ar":null,"trim_range":{"min":2100000,"max":2100000,"count":1}},"_data_provenance":{"field_sources":{"sec_auto_specs.egypt_starting_price":"kia_src_8"}}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  slug = excluded.slug,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO business_relationships (
        id, from_business_id, to_business_id, relation_type, is_primary
) VALUES (
  'edge_biz_model_kia_ev5_sold_by_biz_dist_kia_egypt',
  'biz_model_kia_ev5',
  'biz_dist_kia_egypt',
  'sold_by',
  1
) ON CONFLICT(from_business_id, to_business_id, relation_type) DO UPDATE SET is_primary = 1;

INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_trim_ev5_ev5_model_level_listing',
  'Model-level listing',
  'Model-level listing',
  'ev5-model-level-listing',
  'vehicle_trim',
  'automotive',
  'biz_model_kia_ev5',
  '/kia/ev5/ev5-model-level-listing',
  'embedded',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_listing_price":{"official_price_egp":2100000,"currency":"EGP"},"sec_1_identity":{"trim_name":"Model-level listing","trim_name_ar":"Model-level listing"}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

-- ── Model: Kia EV6 ─────────────────────────────
INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_model_kia_ev6',
  'EV6',
  'EV6',
  'ev6',
  'vehicle_model',
  'automotive',
  'biz_brand_kia',
  '/kia/ev6',
  'standalone',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_1_identity":{"category":"Crossover","model_name":"EV6","model_name_ar":"EV6","official_specs":{},"year":2027},"sec_auto_specs":{},"sec_listing_price":{"official_price_egp":2350000,"currency":"EGP","price_note":null,"price_note_ar":null,"trim_range":{"min":2350000,"max":3050000,"count":3}},"_data_provenance":{"field_sources":{"sec_auto_specs.egypt_starting_price":"kia_src_9"}}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  slug = excluded.slug,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO business_relationships (
        id, from_business_id, to_business_id, relation_type, is_primary
) VALUES (
  'edge_biz_model_kia_ev6_sold_by_biz_dist_kia_egypt',
  'biz_model_kia_ev6',
  'biz_dist_kia_egypt',
  'sold_by',
  1
) ON CONFLICT(from_business_id, to_business_id, relation_type) DO UPDATE SET is_primary = 1;

INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_trim_ev6_ev6_earth',
  'Earth',
  'Earth',
  'ev6-earth',
  'vehicle_trim',
  'automotive',
  'biz_model_kia_ev6',
  '/kia/ev6/ev6-earth',
  'embedded',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_listing_price":{"official_price_egp":2350000,"currency":"EGP"},"sec_1_identity":{"trim_name":"Earth","trim_name_ar":"Earth"}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_trim_ev6_ev6_gt_line',
  'GT-Line',
  'GT-Line',
  'ev6-gt-line',
  'vehicle_trim',
  'automotive',
  'biz_model_kia_ev6',
  '/kia/ev6/ev6-gt-line',
  'embedded',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_listing_price":{"official_price_egp":2600000,"currency":"EGP"},"sec_1_identity":{"trim_name":"GT-Line","trim_name_ar":"GT-Line"}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_trim_ev6_ev6_all_new_gt',
  'All New GT',
  'All New GT',
  'ev6-all-new-gt',
  'vehicle_trim',
  'automotive',
  'biz_model_kia_ev6',
  '/kia/ev6/ev6-all-new-gt',
  'embedded',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_listing_price":{"official_price_egp":3050000,"currency":"EGP"},"sec_1_identity":{"trim_name":"All New GT","trim_name_ar":"All New GT"}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

-- ── Model: Kia EV9 ─────────────────────────────
INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_model_kia_ev9',
  'EV9',
  'EV9',
  'ev9',
  'vehicle_model',
  'automotive',
  'biz_brand_kia',
  '/kia/ev9',
  'standalone',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_1_identity":{"category":"SUV","model_name":"EV9","model_name_ar":"EV9","official_specs":{},"year":2027},"sec_auto_specs":{},"sec_listing_price":{"official_price_egp":3750000,"currency":"EGP","price_note":null,"price_note_ar":null,"trim_range":{"min":3750000,"max":3850000,"count":3}},"_data_provenance":{"field_sources":{"sec_auto_specs.egypt_starting_price":"kia_src_10"}}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  slug = excluded.slug,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO business_relationships (
        id, from_business_id, to_business_id, relation_type, is_primary
) VALUES (
  'edge_biz_model_kia_ev9_sold_by_biz_dist_kia_egypt',
  'biz_model_kia_ev9',
  'biz_dist_kia_egypt',
  'sold_by',
  1
) ON CONFLICT(from_business_id, to_business_id, relation_type) DO UPDATE SET is_primary = 1;

INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_trim_ev9_ev9_gt_line_7_seats',
  'GT-Line 7 Seats',
  'GT-Line 7 Seats',
  'ev9-gt-line-7-seats',
  'vehicle_trim',
  'automotive',
  'biz_model_kia_ev9',
  '/kia/ev9/ev9-gt-line-7-seats',
  'embedded',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_listing_price":{"official_price_egp":3750000,"currency":"EGP"},"sec_1_identity":{"trim_name":"GT-Line 7 Seats","trim_name_ar":"GT-Line 7 Seats"}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_trim_ev9_ev9_gt_line_6_seats_swivelling',
  'GT-Line 6 Seats Swivelling',
  'GT-Line 6 Seats Swivelling',
  'ev9-gt-line-6-seats-swivelling',
  'vehicle_trim',
  'automotive',
  'biz_model_kia_ev9',
  '/kia/ev9/ev9-gt-line-6-seats-swivelling',
  'embedded',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_listing_price":{"official_price_egp":3800000,"currency":"EGP"},"sec_1_identity":{"trim_name":"GT-Line 6 Seats Swivelling","trim_name_ar":"GT-Line 6 Seats Swivelling"}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);

INSERT INTO businesses (
  id, name, name_ar, slug, type_id, market_id, parent_business_id, path,
  minisite_mode, url_style, subscription_tier, status, published, custom_data
) VALUES (
  'biz_trim_ev9_ev9_gt_line_6_seats_relaxing',
  'GT-Line 6 Seats Relaxing',
  'GT-Line 6 Seats Relaxing',
  'ev9-gt-line-6-seats-relaxing',
  'vehicle_trim',
  'automotive',
  'biz_model_kia_ev9',
  '/kia/ev9/ev9-gt-line-6-seats-relaxing',
  'embedded',
  'root',
  'enterprise',
  'active',
  1,
  '{"sec_listing_price":{"official_price_egp":3850000,"currency":"EGP"},"sec_1_identity":{"trim_name":"GT-Line 6 Seats Relaxing","trim_name_ar":"GT-Line 6 Seats Relaxing"}}'
) ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  name_ar = excluded.name_ar,
  parent_business_id = excluded.parent_business_id,
  published = 1,
  custom_data = json_patch(businesses.custom_data, excluded.custom_data);
