import test from 'node:test';
import assert from 'node:assert/strict';
import ingestion from './ingest_brand.js';

const {
  normalizePhone,
  mergeVendorCustomData,
  reconcileVendorIdentities,
  generateSql,
} = ingestion;

const agencyPayload = {
  brand: { slug: 'kia', name: 'Kia' },
  agency: {
    slug: 'kia-egypt',
    name: 'Kia Egypt',
    type_id: 'distributor',
    website: 'https://kia.com.eg',
  },
  models: [{ slug: 'sportage', name: 'Sportage' }],
};

test('phone normalization handles Egyptian country and trunk prefixes', () => {
  assert.equal(normalizePhone('+20 10 1234 5678'), '1012345678');
  assert.equal(normalizePhone('01012345678'), '1012345678');
  assert.equal(normalizePhone('٠١٠١٢٣٤٥٦٧٨'), '1012345678');
});

test('unique existing agency match reuses its ID and preserves existing contact and brands', () => {
  const businesses = [{
    id: 'existing_kia_agency',
    name: 'Kia Egypt',
    slug: 'kia-egypt',
    type_id: 'distributor',
    parent_business_id: null,
    custom_data: JSON.stringify({
      sec_vendor_identity: {
        phone: '19944',
        website: 'https://kia.com.eg',
        official_brands: ['Kia', 'Genesis'],
      },
    }),
  }];
  const result = reconcileVendorIdentities(agencyPayload, businesses, []);

  assert.equal(result.agency.id, 'existing_kia_agency');
  assert.equal(result.agency.existing, true);
  assert.deepEqual(result.agency.customData.sec_vendor_identity.official_brands, ['Kia', 'Genesis']);
  assert.equal(result.agency.customData.sec_vendor_identity.phone, '19944');
  const generatedSql = generateSql(agencyPayload, result);
  const agencyStart = generatedSql.indexOf('-- 2. Register Official Agency');
  const agencyEnd = generatedSql.indexOf('-- ── Model:', agencyStart);
  const agencySql = generatedSql.slice(agencyStart, agencyEnd);
  assert.match(agencySql, /'existing_kia_agency'/);
  assert.match(agencySql, /json_patch\(businesses\.custom_data, excluded\.custom_data\)/);
  assert.doesNotMatch(agencySql, /published = 1/);
});

test('legacy agency contact fields are considered during reconciliation', () => {
  const payload = {
    ...agencyPayload,
    agency: { ...agencyPayload.agency, phone: '19944' },
  };
  const businesses = [{
    id: 'legacy_agency',
    name: 'Kia Egypt',
    slug: 'kia-egypt-legacy',
    type_id: 'distributor',
    parent_business_id: null,
    custom_data: JSON.stringify({
      sec_1_identity: {
        phone: '19944',
        address: 'Cairo',
      },
    }),
  }];
  const result = reconcileVendorIdentities(payload, businesses, []);

  assert.equal(result.agency.id, 'legacy_agency');
  assert.equal(result.agency.existing, true);
  assert.equal(result.agency.customData.sec_vendor_identity.phone, '19944');
  assert.equal(result.agency.customData.sec_vendor_identity.address, 'Cairo');
});

test('no existing business match creates a deterministic agency ID', () => {
  const result = reconcileVendorIdentities(agencyPayload, [], []);

  assert.equal(result.agency.id, 'biz_dist_kia_egypt');
  assert.equal(result.agency.existing, false);
});

test('ambiguous business matches stop reconciliation', () => {
  const businesses = ['agency_one', 'agency_two'].map((id) => ({
    id,
    name: `Kia Egypt ${id}`,
    slug: id,
    type_id: 'distributor',
    parent_business_id: null,
    custom_data: JSON.stringify({
      sec_vendor_identity: { website: 'https://kia.com.eg' },
    }),
  }));

  assert.throws(
    () => reconcileVendorIdentities(agencyPayload, businesses, []),
    /Ambiguous agency identity/,
  );
});

test('prospect-only matches stop import instead of creating a duplicate vendor', () => {
  const prospects = [{
    id: 'prospect_kia',
    name: 'Kia Egypt',
    address: '',
    city: '',
    phones: JSON.stringify({ main: '+20 10 1234 5678' }),
  }];
  const payload = {
    ...agencyPayload,
    agency: { ...agencyPayload.agency, phone: '01012345678' },
  };

  assert.throws(
    () => reconcileVendorIdentities(payload, [], prospects),
    /matches vendor prospect/,
  );
});

test('stable branch ID permits a verified location update', () => {
  const payload = {
    ...agencyPayload,
    agency: { ...agencyPayload.agency, id: 'existing_agency' },
    showrooms: [{
      slug: 'central',
      name: 'Kia Central',
      type_id: 'showroom',
      address: 'New address',
      city: 'Cairo',
    }],
  };
  const businesses = [{
    id: 'existing_agency',
    name: 'Kia Egypt',
    slug: 'kia-egypt',
    type_id: 'distributor',
    parent_business_id: null,
    custom_data: '{}',
  }, {
    id: 'existing_branch',
    name: 'Kia Central',
    slug: 'central',
    type_id: 'showroom',
    parent_business_id: 'existing_agency',
    custom_data: JSON.stringify({
      sec_vendor_identity: { address: 'Old address', city: 'Cairo' },
    }),
  }];
  const result = reconcileVendorIdentities(payload, businesses, []);

  assert.equal(result.showrooms[0].id, 'existing_branch');
  assert.equal(result.showrooms[0].existing, true);
});

test('same branch name in a different location remains a new location', () => {
  const payload = {
    ...agencyPayload,
    agency: { ...agencyPayload.agency, id: 'existing_agency' },
    showrooms: [{
      slug: 'alexandria',
      name: 'Kia Main Showroom',
      type_id: 'showroom',
      phone: '22222',
      address: 'Alexandria address',
      city: 'Alexandria',
    }],
  };
  const businesses = [{
    id: 'existing_agency',
    name: 'Kia Egypt',
    slug: 'kia-egypt',
    type_id: 'distributor',
    parent_business_id: null,
    custom_data: '{}',
  }, {
    id: 'existing_cairo_branch',
    name: 'Kia Main Showroom',
    slug: 'cairo',
    type_id: 'showroom',
    parent_business_id: 'existing_agency',
    custom_data: JSON.stringify({
      sec_vendor_identity: {
        phone: '11111',
        address: 'Cairo address',
        city: 'Cairo',
      },
    }),
  }];
  const result = reconcileVendorIdentities(payload, businesses, []);

  assert.equal(result.showrooms[0].id, 'biz_showroom_kia_alexandria');
  assert.equal(result.showrooms[0].existing, false);
});

test('duplicate incoming branches are rejected before SQL generation', () => {
  const payload = {
    ...agencyPayload,
    showrooms: [
      { slug: 'central', name: 'Kia Central', city: 'Cairo' },
      { slug: 'central', name: 'Kia Central', city: 'Cairo' },
    ],
  };

  assert.throws(
    () => reconcileVendorIdentities(payload, [], []),
    /Duplicate incoming showroom identity/,
  );
});

test('missing incoming values do not erase existing vendor details', () => {
  const merged = mergeVendorCustomData(JSON.stringify({
    sec_vendor_identity: {
      phone: '19944',
      city: 'Cairo',
      official_brands: ['Kia'],
    },
  }), {
    id: 'kia-agency',
    name: 'Kia Egypt',
  }, 'Kia', true);

  assert.equal(merged.sec_vendor_identity.phone, '19944');
  assert.equal(merged.sec_vendor_identity.city, 'Cairo');
  assert.deepEqual(merged.sec_vendor_identity.official_brands, ['Kia']);
});

test('model body_type, brand classification, and trim standalone slug prefixing are preserved in SQL', () => {
  const payload = {
    brand: {
      slug: 'zeekr',
      name: 'Zeekr',
      name_ar: 'زيكر',
      origin_region: 'China',
      egypt_market_status: 'new_entrant',
      egypt_entry_year: 2025,
      brand_tier: 'luxury',
    },
    agency: {
      slug: 'eim-zeekr',
      name: 'EIM Zeekr Egypt',
      type_id: 'main_agency',
      website: 'https://zeekr.eg',
    },
    models: [{
      slug: 'zeekr-001',
      name: '001',
      name_ar: '001',
      vehicle_category: 'car',
      body_type: 'Crossover',
      segment: 'E - Executive',
      quality_tier: 'luxury',
      trims: [{
        slug: 'flagship',
        name: 'Flagship AWD',
        name_ar: 'فلاجشيب',
        price_egp: 3500000,
        sold_by_ids: ['biz_showroom_extra'],
      }],
    }],
  };
  const result = reconcileVendorIdentities(payload, [], []);
  const sql = generateSql(payload, result);

  assert.match(sql, /"body_type":"Crossover"/);
  assert.match(sql, /"egypt_market_status":"new_entrant"/);
  assert.match(sql, /'zeekr-001-flagship'/);
  assert.match(sql, /'standalone'/);
  assert.match(sql, /'represented_by'/);
  assert.match(sql, /'biz_showroom_extra'/);
});
