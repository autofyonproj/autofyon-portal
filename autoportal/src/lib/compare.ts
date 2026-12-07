import { cachePublicRead, parseJson, query } from '@/lib/db';
import type { SiteLocale } from '@/lib/site-locale';

export interface ComparePickerOption {
  slug: string;
  name: string;
  name_ar: string | null;
  type_id: 'vehicle_model' | 'vehicle_trim';
  brandName: string;
  brandSlug: string;
  bodyType: string | null;
  marketStatus: string | null;
  originRegion: string | null;
}

export interface ComparedVehicle {
  id: string;
  slug: string;
  title: string;
  typeId: 'vehicle_model' | 'vehicle_trim';
  brandName: string;
  brandSlug: string;
  imageUrl: string | null;
  priceEgp: number | null;
  vehicleCategory: string;
  bodyType: string | null;
  segment: string | null;
  originRegion: string | null;
  marketStatus: string | null;
  localAssembly: boolean;
  qualityTier: string | null;
  warrantyYears: number | null;
  warrantyKm: number | null;
  batteryWarrantyYears: number | null;
  safetyProgram: string | null;
  engineType: string | null;
  powerHp: string | null;
  torqueNm: string | null;
  transmission: string | null;
  acceleration: string | null;
  topSpeed: string | null;
  dealerCount: number;
  rivalSlugs: string[];
}

function pickStr(obj: Record<string, unknown>, ...keys: string[]): string | null {
  for (const k of keys) {
    const val = obj[k];
    if (typeof val === 'string' && val.trim()) return val.trim();
    if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  }
  return null;
}

function pickNum(obj: Record<string, unknown>, ...keys: string[]): number | null {
  for (const k of keys) {
    const val = obj[k];
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) return val;
    if (typeof val === 'string') {
      const n = Number(val);
      if (Number.isFinite(n) && n > 0) return n;
    }
  }
  return null;
}

export async function loadComparePickerOptions(): Promise<ComparePickerOption[]> {
  return cachePublicRead('compare:picker:v1', 300, loadComparePickerOptionsUncached);
}

async function loadComparePickerOptionsUncached(): Promise<ComparePickerOption[]> {
  const rows = await query<{
    slug: string;
    name: string;
    name_ar: string | null;
    type_id: string;
    model_custom_data: string | null;
    brand_name: string | null;
    brand_name_ar: string | null;
    brand_slug: string | null;
    brand_custom_data: string | null;
  }>(
    `SELECT b.slug, b.name, b.name_ar, b.type_id,
            CASE WHEN b.type_id = 'vehicle_trim' THEN pm.custom_data ELSE b.custom_data END AS model_custom_data,
            COALESCE(br_m.name, br_t.name) AS brand_name,
            COALESCE(br_m.name_ar, br_t.name_ar) AS brand_name_ar,
            COALESCE(br_m.slug, br_t.slug) AS brand_slug,
            COALESCE(br_m.custom_data, br_t.custom_data) AS brand_custom_data
       FROM businesses b
       LEFT JOIN businesses br_m ON b.type_id = 'vehicle_model' AND br_m.id = b.parent_business_id
       LEFT JOIN businesses pm ON b.type_id = 'vehicle_trim' AND pm.id = b.parent_business_id
       LEFT JOIN businesses br_t ON pm.id IS NOT NULL AND br_t.id = pm.parent_business_id
      WHERE b.type_id IN ('vehicle_model', 'vehicle_trim')
        AND b.published = 1 AND b.status = 'active'
        AND b.slug NOT LIKE 'demo-%'
      ORDER BY CASE b.type_id WHEN 'vehicle_model' THEN 0 ELSE 1 END,
               COALESCE(br_m.name, br_t.name), b.name
      LIMIT 300`,
  );

  return rows.map((row) => {
    const modCd = parseJson<Record<string, Record<string, unknown>>>(row.model_custom_data, {});
    const brCd = parseJson<Record<string, Record<string, unknown>>>(row.brand_custom_data, {});
    const mId = modCd.sec_1_identity ?? {};
    const bId = brCd.sec_1_identity ?? {};
    return {
      slug: row.slug,
      name: row.name,
      name_ar: row.name_ar,
      type_id: row.type_id === 'vehicle_trim' ? 'vehicle_trim' : 'vehicle_model',
      brandName: row.brand_name || '',
      brandSlug: row.brand_slug || '',
      bodyType: typeof mId.body_type === 'string'
        ? mId.body_type
        : typeof mId.category === 'string' ? mId.category : null,
      marketStatus: typeof bId.egypt_market_status === 'string' ? bId.egypt_market_status : null,
      originRegion: typeof bId.origin_region === 'string' ? bId.origin_region : null,
    };
  });
}

export async function loadComparedVehicles(
  slugs: string[],
  locale: SiteLocale,
): Promise<ComparedVehicle[]> {
  const cleanSlugs = [...new Set(slugs.map((s) => s.trim().toLowerCase()).filter(Boolean))].slice(0, 3);
  if (!cleanSlugs.length) return [];

  const cacheKey = `compare:vehicles:v1:${locale}:${cleanSlugs.join(',')}`;
  return cachePublicRead(cacheKey, 300, () => loadComparedVehiclesUncached(cleanSlugs, locale));
}

async function loadComparedVehiclesUncached(
  cleanSlugs: string[],
  locale: SiteLocale,
): Promise<ComparedVehicle[]> {

  const isAr = locale === 'ar';
  const ph = cleanSlugs.map(() => '?').join(',');
  const rows = await query<{
    id: string;
    slug: string;
    name: string;
    name_ar: string | null;
    type_id: string;
    parent_business_id: string | null;
    custom_data: string | null;
    parent_custom_data: string | null;
    brand_name: string | null;
    brand_name_ar: string | null;
    brand_slug: string | null;
    brand_custom_data: string | null;
    hero_url: string | null;
    parent_hero_url: string | null;
    offer_price: number | null;
    dealer_count: number;
  }>(
    `SELECT b.id, b.slug, b.name, b.name_ar, b.type_id, b.parent_business_id, b.custom_data,
            pm.custom_data AS parent_custom_data,
            COALESCE(br_m.name, br_t.name) AS brand_name,
            COALESCE(br_m.name_ar, br_t.name_ar) AS brand_name_ar,
            COALESCE(br_m.slug, br_t.slug) AS brand_slug,
            COALESCE(br_m.custom_data, br_t.custom_data) AS brand_custom_data,
            (SELECT vg.url FROM vendor_gallery vg
              WHERE vg.business_id = b.id AND vg.approval_status = 'approved'
                AND (vg.media_type IS NULL OR vg.media_type = 'image')
              ORDER BY vg.is_hero DESC, vg.display_order ASC LIMIT 1) AS hero_url,
            (SELECT vg2.url FROM vendor_gallery vg2
              WHERE vg2.business_id = b.parent_business_id AND vg2.approval_status = 'approved'
                AND (vg2.media_type IS NULL OR vg2.media_type = 'image')
              ORDER BY vg2.is_hero DESC, vg2.display_order ASC LIMIT 1) AS parent_hero_url,
            (SELECT MIN(o.price_from_egp) FROM unit_offers o
              WHERE o.published = 1 AND o.price_from_egp > 0
                AND (o.trim_business_id = b.id OR o.model_business_id = b.id
                  OR (b.type_id = 'vehicle_trim' AND o.model_business_id = b.parent_business_id))) AS offer_price,
            (SELECT COUNT(DISTINCT rel.to_business_id) FROM business_relationships rel
              WHERE rel.from_business_id IN (b.id, COALESCE(b.parent_business_id, ''))
                AND rel.relation_type IN ('sold_by', 'distributed_by', 'represented_by')) AS dealer_count
       FROM businesses b
       LEFT JOIN businesses br_m ON b.type_id = 'vehicle_model' AND br_m.id = b.parent_business_id
       LEFT JOIN businesses pm ON b.type_id = 'vehicle_trim' AND pm.id = b.parent_business_id
       LEFT JOIN businesses br_t ON pm.id IS NOT NULL AND br_t.id = pm.parent_business_id
      WHERE b.slug IN (${ph})
        AND b.type_id IN ('vehicle_model', 'vehicle_trim')
        AND b.published = 1 AND b.status = 'active'`,
    cleanSlugs,
  );

  const bySlug = new Map<string, ComparedVehicle>();
  for (const r of rows) {
    const ownCd = parseJson<Record<string, Record<string, unknown>>>(r.custom_data, {});
    const parentCd = r.type_id === 'vehicle_trim'
      ? parseJson<Record<string, Record<string, unknown>>>(r.parent_custom_data, {})
      : {};
    const brandCd = parseJson<Record<string, Record<string, unknown>>>(r.brand_custom_data, {});

    const ownId = ownCd.sec_1_identity ?? {};
    const parentId = parentCd.sec_1_identity ?? {};
    const identity = { ...parentId, ...ownId };
    const brandId = brandCd.sec_1_identity ?? {};

    const ownSpecs = ownCd.sec_auto_specs ?? {};
    const parentSpecs = parentCd.sec_auto_specs ?? {};
    const specs = {
      ...(typeof identity.official_specs === 'object' && identity.official_specs !== null
        ? (identity.official_specs as Record<string, unknown>)
        : {}),
      ...parentSpecs,
      ...ownSpecs,
    };
    const engine = { ...(parentCd.sec_auto_engine ?? {}), ...(ownCd.sec_auto_engine ?? {}) };
    const safety = { ...(parentCd.sec_auto_safety ?? {}), ...(ownCd.sec_auto_safety ?? {}) };

    const trimPrice = pickNum(ownCd.sec_listing_price ?? {}, 'official_price_egp', 'price_egp');
    const summaryPriceObj = parentCd.sec_1_identity?.official_price_summary as Record<string, unknown> | undefined;
    const summaryMin = summaryPriceObj ? pickNum(summaryPriceObj, 'min') : null;

    bySlug.set(r.slug, {
      id: r.id,
      slug: r.slug,
      title: (isAr && r.name_ar ? r.name_ar : r.name) || r.slug,
      typeId: r.type_id === 'vehicle_trim' ? 'vehicle_trim' : 'vehicle_model',
      brandName: (isAr && r.brand_name_ar ? r.brand_name_ar : r.brand_name) || '',
      brandSlug: r.brand_slug || '',
      imageUrl: r.hero_url || r.parent_hero_url || null,
      priceEgp: trimPrice ?? r.offer_price ?? summaryMin,
      vehicleCategory: pickStr(identity, 'vehicle_category') || 'car',
      bodyType: pickStr(identity, 'body_type', 'category'),
      segment: pickStr(identity, 'segment'),
      originRegion: pickStr(brandId, 'origin_region', 'country_of_origin', 'country'),
      marketStatus: pickStr(brandId, 'egypt_market_status'),
      localAssembly: brandId.local_assembly === 1 || brandId.local_assembly === true,
      qualityTier: pickStr(identity, 'quality_tier') ?? pickStr(brandId, 'brand_tier'),
      warrantyYears: pickNum(identity, 'warranty_years'),
      warrantyKm: pickNum(identity, 'warranty_km'),
      batteryWarrantyYears: pickNum(identity, 'battery_warranty_years'),
      safetyProgram: pickStr(identity, 'safety_program') ?? pickStr(safety, 'airbags', 'ncap_rating'),
      engineType: isAr
        ? (pickStr(specs, 'engine_type_ar', 'engine_ar', 'engine_type', 'engine', 'fuel_type') ?? pickStr(engine, 'engine_type', 'fuel_type'))
        : (pickStr(specs, 'engine_type', 'engine', 'fuel_type') ?? pickStr(engine, 'engine_type', 'fuel_type')),
      powerHp: pickStr(specs, 'power_hp', 'horsepower') ?? pickStr(engine, 'power_hp'),
      torqueNm: pickStr(specs, 'torque_nm', 'torque') ?? pickStr(engine, 'torque_nm'),
      transmission: pickStr(specs, 'transmission_type', 'transmission') ?? pickStr(engine, 'transmission'),
      acceleration: pickStr(specs, 'acceleration_0_100', 'acceleration'),
      topSpeed: pickStr(specs, 'top_speed_kmh', 'top_speed'),
      dealerCount: r.dealer_count ?? 0,
      rivalSlugs: [],
    });
  }

  return cleanSlugs.flatMap((slug) => {
    const v = bySlug.get(slug);
    return v ? [v] : [];
  });
}
