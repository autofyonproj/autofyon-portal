const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const query = `
  SELECT id, name, name_ar, slug, type_id, market_id, parent_business_id,
         path, minisite_mode, custom_data, published, status
    FROM businesses b
   WHERE (b.type_id = 'vehicle_brand' AND b.published = 1 AND b.status = 'active'
          AND b.slug NOT LIKE 'demo-%')
      OR (b.type_id = 'vehicle_model' AND b.published = 1 AND b.status = 'active'
          AND EXISTS (
            SELECT 1 FROM businesses br
             WHERE br.id = b.parent_business_id AND br.type_id = 'vehicle_brand'
               AND br.published = 1 AND br.status = 'active' AND br.slug NOT LIKE 'demo-%'
          ))
      OR (b.type_id = 'vehicle_trim' AND b.published = 1 AND b.status = 'active'
          AND EXISTS (
            SELECT 1 FROM businesses m
            JOIN businesses br ON br.id = m.parent_business_id
             WHERE m.id = b.parent_business_id AND m.type_id = 'vehicle_model'
               AND m.published = 1 AND m.status = 'active'
               AND br.type_id = 'vehicle_brand' AND br.published = 1
               AND br.status = 'active' AND br.slug NOT LIKE 'demo-%'
          ))
   ORDER BY CASE b.type_id WHEN 'vehicle_brand' THEN 0
                           WHEN 'vehicle_model' THEN 1 ELSE 2 END, b.slug
`;

function run(command) {
  return execSync(command, { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
}

function parseWranglerJson(output) {
  const start = output.indexOf('[');
  const end = output.lastIndexOf(']');
  if (start < 0 || end < start) throw new Error('Wrangler returned no JSON result.');
  const result = JSON.parse(output.slice(start, end + 1));
  if (!result[0]?.success) throw new Error('Remote catalog query failed.');
  return result[0].results || [];
}

function sqlValue(value) {
  return value === null || value === undefined ? 'NULL' : `'${String(value).replace(/'/g, "''")}'`;
}

function main() {
  const records = parseWranglerJson(run(
    `npx.cmd wrangler d1 execute autoportal-d1 --remote --json --command="${query.replace(/\s+/g, ' ').trim().replace(/"/g, '\\"')}"`,
  ));
  const counts = records.reduce((result, row) => {
    result[row.type_id] = (result[row.type_id] || 0) + 1;
    return result;
  }, {});
  console.log(`Published catalog snapshot: ${counts.vehicle_brand || 0} brands, ${counts.vehicle_model || 0} models, ${counts.vehicle_trim || 0} trims.`);
  console.log('Only public active brand/model/trim business records are selected; vendor credentials and inventory are excluded.');

  if (!process.argv.includes('--apply-local')) {
    console.log('Dry run only. Add --apply-local to insert missing records into local D1.');
    return;
  }

  const columns = [
    'id', 'name', 'name_ar', 'slug', 'type_id', 'market_id',
    'parent_business_id', 'path', 'minisite_mode', 'custom_data', 'published', 'status',
  ];
  const statements = records.map((row) =>
    `INSERT OR IGNORE INTO businesses (${columns.join(', ')}) VALUES (${columns.map((column) => sqlValue(row[column])).join(', ')});`,
  );
  const tempFile = path.join(os.tmpdir(), `autofyon-public-catalog-${Date.now()}.sql`);
  try {
    fs.writeFileSync(tempFile, statements.join('\n'), 'utf8');
    run(`npx.cmd wrangler d1 execute autoportal-d1 --local --file="${tempFile}"`);
    console.log('Inserted missing catalog records into local D1. Production was not modified.');
  } finally {
    if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
