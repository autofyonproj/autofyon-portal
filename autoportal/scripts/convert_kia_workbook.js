const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

const args = process.argv.slice(2);
const fileIdx = args.indexOf('--file');
const outIdx = args.indexOf('--output');
if (fileIdx === -1 || !args[fileIdx + 1]) {
  console.error('Usage: node scripts/convert_kia_workbook.js --file <xlsx> [--output scripts/data_kia.json]');
  process.exit(1);
}

const input = path.resolve(args[fileIdx + 1]);
const output = path.resolve(outIdx !== -1 ? args[outIdx + 1] : path.join(__dirname, 'data_kia.json'));
if (!fs.existsSync(input)) {
  console.error(`Workbook not found: ${input}`);
  process.exit(1);
}
if (/\.zip$/i.test(input)) {
  console.error('ZIP archives are not Excel workbooks. Extract the archive and pass the .xlsx file with --file.');
  process.exit(1);
}

const workbook = XLSX.readFile(input, { cellDates: true });
const sheet = (name) => XLSX.utils.sheet_to_json(workbook.Sheets[name], { defval: '' });

const priceRows = sheet('Price Comparison');
const evRows = sheet('EV Specifications');
const sourceRows = sheet('Sources');

const sources = sourceRows
  .map((row, index) => ({
    id: `kia_src_${index + 1}`,
    title: row['Source title'] || row['Source name'] || `Kia source ${index + 1}`,
    publisher: row['Publisher'] || 'Kia / authorized distributor',
    url: row['URL'] || row['Source URL'] || '',
    market: row['Market'] || row['Country'] || '',
    model_year: String(row['Model year'] || ''),
    trim: row['Grade'] || row['Trim'] || '',
    locator: row['Page / locator'] || '',
    excerpt: row['Evidence / excerpt'] || row['Exact supporting excerpt'] || '',
    access_date: row['Checked date'] || row['Access date'] || '2026-11-24',
    confidence: row['Confidence'] || 'Official',
  }))
  .filter((source) => /^https?:\/\//i.test(source.url));

const makeSourceId = (url) => {
  const source = sources.find((item) => item.url === url);
  return source?.id;
};

const egyptRows = priceRows.filter((row) => row.Country === 'Egypt');
const evByModel = new Map();
evRows.filter((row) => row.Market === 'Egypt').forEach((row) => {
  const model = row.Model;
  if (!evByModel.has(model)) evByModel.set(model, []);
  evByModel.get(model).push(row);
});

const bodyTypes = {
  Sportage: 'SUV', Carnival: 'MPV', Sorento: 'SUV', Seltos: 'SUV',
  K4: 'Sedan', EV3: 'SUV', EV5: 'SUV', EV6: 'Crossover', EV9: 'SUV',
};

const models = [];
egyptRows.forEach((row) => {
  const sourceId = makeSourceId(row['Source URL']);
  const evTrims = evByModel.get(row.Model) || [];
  const modelId = row.Model;
  const trims = evTrims.map((trim) => ({
    slug: `${modelId.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${String(trim['Trim / variant'] || 'model')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
    name: trim['Trim / variant'] || `${modelId} Model`,
    name_ar: trim['Trim / variant'] || `${modelId} موديل`,
    ...(Number(trim['Local price']) > 0 ? { price_egp: Number(trim['Local price']) } : {}),
  }));

  models.push({
    slug: modelId.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name: modelId,
    name_ar: modelId,
    category: bodyTypes[modelId] || 'Vehicle',
    year: Number(row['Model year']) || 2026,
    brochure_url: undefined,
    specs: {
      engine: row.Engine || undefined,
      power_hp: row.Power && !String(row.Power).includes('details') ? undefined : undefined,
      transmission: row.Transmission || undefined,
    },
    source_refs: sourceId ? { 'sec_auto_specs.egypt_starting_price': sourceId } : {},
    images: [],
    trims,
  });
});

const payload = {
  brand: {
    slug: 'kia',
    name: 'Kia',
    name_ar: 'كيا',
    origin: 'South Korea',
  },
  agency: {
    slug: 'kia-egypt',
    name: 'Kia Egypt',
    name_ar: 'كيا مصر',
    type_id: 'distributor',
    website: 'https://kia.com.eg',
  },
  sources,
  models,
};

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, JSON.stringify(payload, null, 2), 'utf8');
console.log(`Wrote ${output}`);
console.log(`Models: ${models.length}; Sources: ${sources.length}; Images: 0 verified direct assets`);
