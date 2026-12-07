/**
 * AutoFyon — Automotive Graph & Image Integrity Auditor
 *
 * Runs health checks on remote Cloudflare D1:
 *  1. Image Isolation: Detects cross-model duplicated images in vendor_gallery.
 *  2. Hero Image Coverage: Identifies models with missing hero images.
 *  3. Brochure Availability: Identifies models missing official PDF brochure links.
 *  4. Relationship Integrity: Verifies models have 'sold_by' edges to distributors.
 *  5. Trim Hierarchy: Flags models without active trims or official prices.
 *
 * Usage:
 *   node scripts/audit_brand_integrity.js [--brand <slug>] [--local]
 */

const { execSync } = require('child_process');
const path = require('path');

function runD1Query(sql, isLocal) {
  const command = sql.replace(/\s+/g, ' ').trim().replace(/"/g, '\\"');
  const targetFlag = isLocal ? '--local' : '--remote';
  const cmd = `npx.cmd wrangler d1 execute autoportal-d1 ${targetFlag} --json --command="${command}"`;
  const out = execSync(cmd, { cwd: path.resolve(__dirname, '..'), encoding: 'utf8' });
  const start = out.indexOf('[');
  const end = out.lastIndexOf(']');
  if (start === -1 || end === -1) {
    throw new Error(`Wrangler returned no JSON result for query: ${command}`);
  }
  const parsed = JSON.parse(out.substring(start, end + 1));
  if (!parsed[0]?.success) {
    throw new Error(`Wrangler query failed: ${command}`);
  }
  return parsed[0].results || [];
}

function main() {
  const args = process.argv.slice(2);
  const isLocal = args.includes('--local');
  const brandIdx = args.indexOf('--brand');
  const targetBrand = brandIdx !== -1 ? args[brandIdx + 1] : null;
  if (targetBrand && !/^[a-z0-9-]+$/.test(targetBrand)) {
    throw new Error('Brand slug must contain only lowercase letters, digits, and hyphens.');
  }

  console.log(`\n======================================================`);
  console.log(`AutoFyon Database & Image Integrity Audit (${isLocal ? 'LOCAL' : 'REMOTE'})`);
  console.log(`Target Brand: ${targetBrand || 'ALL BRANDS'}`);
  console.log(`======================================================\n`);

  // 1. Cross-Model Image Conflicts
  console.log(`🔍 1. Checking Cross-Model Image Conflicts...`);
  const imageConflictSql = `
    SELECT vg.url, count(DISTINCT vg.business_id) as model_count, group_concat(vg.business_id) as models
    FROM vendor_gallery vg
    WHERE (vg.media_type IS NULL OR vg.media_type = 'image') AND vg.url IS NOT NULL AND vg.url <> ''
      ${targetBrand ? `AND vg.url IN (
        SELECT target_gallery.url
        FROM vendor_gallery target_gallery
        JOIN businesses target_model ON target_model.id = target_gallery.business_id
        JOIN businesses target_brand ON target_brand.id = target_model.parent_business_id
        WHERE target_model.type_id = 'vehicle_model' AND target_brand.slug = '${targetBrand}'
      )` : ''}
    GROUP BY vg.url
    HAVING model_count > 1;
  `;
  const conflicts = runD1Query(imageConflictSql, isLocal);
  if (conflicts.length > 0) {
    console.error(`❌ CRITICAL: Found ${conflicts.length} image URLs duplicated across multiple models:`);
    conflicts.forEach((c) => {
      console.error(`   - URL: ${c.url}`);
      console.error(`     Shared across: ${c.models}\n`);
    });
  } else {
    console.log(`✅ Zero image conflicts! Every gallery image belongs strictly to its own model.\n`);
  }

  // 2. Models Missing Hero Image
  console.log(`🔍 2. Checking Hero Images on Published Models...`);
  const brandFilter = targetBrand ? `AND br.slug = '${targetBrand}'` : '';
  const missingHeroSql = `
    SELECT m.id, m.name, br.name as brand_name
    FROM businesses m
    JOIN businesses br ON br.id = m.parent_business_id
    WHERE m.type_id = 'vehicle_model' AND m.published = 1 ${brandFilter}
      AND NOT EXISTS (
        SELECT 1 FROM vendor_gallery vg
        WHERE vg.business_id = m.id AND vg.is_hero = 1 AND vg.approval_status = 'approved'
      );
  `;
  const missingHeroes = runD1Query(missingHeroSql, isLocal);
  if (missingHeroes.length > 0) {
    console.warn(`⚠️ WARNING: ${missingHeroes.length} models lack an approved hero image:`);
    missingHeroes.slice(0, 10).forEach((m) => console.warn(`   - [${m.brand_name}] ${m.name} (${m.id})`));
    if (missingHeroes.length > 10) console.warn(`   ... and ${missingHeroes.length - 10} more.\n`);
  } else {
    console.log(`✅ All audited models have an approved hero image.\n`);
  }

  // 3. Brochure Link Coverage
  console.log(`🔍 3. Checking Official Brochure PDF Links...`);
  const brochureSql = `
    SELECT m.id, m.name, br.name as brand_name,
           json_extract(m.custom_data, '$.sec_1_identity.brochure_url') as brochure_url
    FROM businesses m
    JOIN businesses br ON br.id = m.parent_business_id
    WHERE m.type_id = 'vehicle_model' AND m.published = 1 ${brandFilter};
  `;
  const modelsWithBrochures = runD1Query(brochureSql, isLocal);
  const withPdf = modelsWithBrochures.filter((m) => m.brochure_url && m.brochure_url.startsWith('http'));
  const missingPdf = modelsWithBrochures.filter((m) => !m.brochure_url || !m.brochure_url.startsWith('http'));

  console.log(`   - Total models checked: ${modelsWithBrochures.length}`);
  console.log(`   - With official brochure link: ${withPdf.length}`);
  console.log(`   - Missing brochure link: ${missingPdf.length}`);
  if (missingPdf.length > 0 && targetBrand) {
    console.warn(`   Missing brochure on: ${missingPdf.map((m) => m.name).join(', ')}`);
  }
  console.log('');

  // 4. Sold By Relationship
  console.log(`🔍 4. Checking Distributor / Agency 'sold_by' Relationship Edges...`);
  const edgeSql = `
    SELECT m.id, m.name, br.name as brand_name
    FROM businesses m
    JOIN businesses br ON br.id = m.parent_business_id
    WHERE m.type_id = 'vehicle_model' AND m.published = 1 ${brandFilter}
      AND NOT EXISTS (
        SELECT 1 FROM business_relationships rel
        WHERE rel.from_business_id = m.id AND rel.relation_type = 'sold_by'
      );
  `;
  const missingEdges = runD1Query(edgeSql, isLocal);
  if (missingEdges.length > 0) {
    console.warn(`⚠️ WARNING: ${missingEdges.length} models have no 'sold_by' distributor link:`);
    missingEdges.slice(0, 5).forEach((m) => console.warn(`   - [${m.brand_name}] ${m.name}`));
  } else {
    console.log(`✅ All audited models are linked to their distributor/agency via 'sold_by'.\n`);
  }

  // 5. Agency and branch identity/contact coverage
  console.log(`🔍 5. Checking Agency and Branch Contact / Location Records...`);
  const vendorCoverageSql = `
    SELECT b.id, b.name, b.type_id,
           COALESCE(
             json_extract(b.custom_data, '$.sec_vendor_identity.phone'),
             json_extract(b.custom_data, '$.sec_1_identity.phone')
           ) AS phone,
           COALESCE(
             json_extract(b.custom_data, '$.sec_vendor_identity.website'),
             json_extract(b.custom_data, '$.sec_1_identity.official_website')
           ) AS website,
           COALESCE(
             json_extract(b.custom_data, '$.sec_vendor_identity.address'),
             json_extract(b.custom_data, '$.sec_1_identity.address')
           ) AS address,
           COALESCE(
             json_extract(b.custom_data, '$.sec_vendor_identity.city'),
             json_extract(b.custom_data, '$.sec_1_identity.city')
           ) AS city
    FROM businesses b
    LEFT JOIN business_types bt ON bt.id = b.type_id
    WHERE (bt.vendor_claimable = 1 OR b.type_id IN (
      'main_agency', 'distributor', 'authorized_agent', 'showroom', 'service_center'
    ))
      AND b.status = 'active';
  `;
  const vendorRecords = runD1Query(vendorCoverageSql, isLocal);
  const agencyTypes = new Set(['main_agency', 'distributor', 'authorized_agent']);
  const incompleteAgencies = vendorRecords.filter((record) =>
    agencyTypes.has(record.type_id) && !record.phone && !record.website);
  const incompleteBranches = vendorRecords.filter((record) =>
    !agencyTypes.has(record.type_id) &&
    (!record.phone || !record.address || !record.city));
  if (incompleteAgencies.length || incompleteBranches.length) {
    console.warn(
      `⚠️ WARNING: ${incompleteAgencies.length} agencies lack both phone and website; ` +
      `${incompleteBranches.length} other vendor records lack phone, address, or city.`,
    );
    [...incompleteAgencies, ...incompleteBranches].slice(0, 10)
      .forEach((record) => console.warn(`   - ${record.name} (${record.type_id}, ${record.id})`));
  } else {
    console.log(`✅ Active agency and branch records have contact and location details.\n`);
  }

  const invalidSoldBySql = `
    SELECT rel.id, model.name AS model_name, provider.name AS provider_name, provider.type_id
    FROM business_relationships rel
    JOIN businesses model ON model.id = rel.from_business_id
    JOIN businesses provider ON provider.id = rel.to_business_id
    WHERE rel.relation_type = 'sold_by'
      AND model.type_id IN ('vehicle_brand', 'vehicle_model', 'vehicle_trim')
      AND provider.type_id NOT IN ('main_agency', 'showroom', 'distributor', 'agent_broker', 'used_car_dealer', 'authorized_agent');
  `;
  const invalidSoldBy = runD1Query(invalidSoldBySql, isLocal);
  if (invalidSoldBy.length) {
    console.warn(`⚠️ WARNING: ${invalidSoldBy.length} 'sold_by' edges target non-dealer businesses:`);
    invalidSoldBy.slice(0, 10).forEach((edge) =>
      console.warn(`   - ${edge.model_name} -> ${edge.provider_name} (${edge.type_id})`));
  }

  // 6. Classification & Standalone Trim Coverage
  console.log(`🔍 6. Checking Brand Market Status, Model Body Types & Standalone Trims...`);
  const classificationSql = `
    SELECT
      (SELECT count(*) FROM businesses WHERE type_id='vehicle_brand' AND published=1 AND (json_extract(custom_data,'$.sec_1_identity.egypt_market_status') IS NULL OR json_extract(custom_data,'$.sec_1_identity.origin_region') IS NULL)) AS unclassified_brands,
      (SELECT count(*) FROM businesses WHERE type_id='vehicle_model' AND published=1 AND json_extract(custom_data,'$.sec_1_identity.vehicle_category') IS NULL) AS unclassified_models,
      (SELECT count(*) FROM businesses WHERE type_id='vehicle_trim' AND published=1 AND minisite_mode <> 'standalone') AS embedded_trims;
  `;
  const [cls] = runD1Query(classificationSql, isLocal);
  if (cls && (cls.unclassified_brands > 0 || cls.unclassified_models > 0 || cls.embedded_trims > 0)) {
    console.warn(
      `⚠️ WARNING: ${cls.unclassified_brands} unclassified brands, ${cls.unclassified_models} models without vehicle_category, ${cls.embedded_trims} trims not standalone.`,
    );
  } else {
    console.log(`✅ All published brands, models, and trims have classification metadata and standalone trim mode.\n`);
  }

  console.log(`======================================================`);
  console.log(`Audit Complete.`);
  console.log(`======================================================\n`);
}

if (require.main === module) {
  main();
}
