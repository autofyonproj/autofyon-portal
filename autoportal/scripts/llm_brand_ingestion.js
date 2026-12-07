const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index !== -1 ? args[index + 1] : fallback;
};

const provider = opt('provider', 'local');
const brand = opt('brand', '');
const year = opt('year', '2026');
const countries = opt('countries', 'Egypt');
const input = opt('input', '');
const output = opt('output', path.join(__dirname, `data_${brand || 'brand'}.json`));

if (!brand) {
  console.error('Usage: node scripts/llm_brand_ingestion.js --provider local|production --brand <slug> [--year 2026] [--countries Egypt] [--input workbook-or-json] [--output scripts/data_brand.json]');
  process.exit(1);
}

const systemPrompt = fs.readFileSync(
  path.join(__dirname, 'auto_brand_ingestion_prompt.txt'),
  'utf8',
);

async function requestJson(url, headers, body) {
  const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  const text = await response.text();
  if (!response.ok) throw new Error(`LLM request failed (${response.status}): ${text.slice(0, 500)}`);
  return text;
}

async function generate() {
  const sourceText = input
    ? fs.existsSync(path.resolve(input))
      ? fs.readFileSync(path.resolve(input), 'utf8').slice(0, 180000)
      : `Source reference: ${input}`
    : 'Use only provided source URLs and official data supplied by the operator.';

  const prompt = `${systemPrompt}\n\nCONTEXT:\nBrand: ${brand}\nModel year: ${year}\nCountries: ${countries}\n\nSOURCE MATERIAL:\n${sourceText}\n\nReturn only the AutoFyon ingestion JSON object.`;

  let text;
  if (provider === 'local') {
    const baseUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
    const model = process.env.OLLAMA_MODEL || 'qwen2.5:7b';
    const raw = await requestJson(`${baseUrl.replace(/\/$/, '')}/api/chat`, { 'Content-Type': 'application/json' }, {
      model,
      stream: false,
      format: 'json',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
    });
    const parsed = JSON.parse(raw);
    text = parsed.message?.content || '';
  } else if (provider === 'production') {
    const apiUrl = process.env.LLM_API_URL;
    const apiKey = process.env.LLM_API_KEY;
    const model = process.env.LLM_MODEL;
    if (!apiUrl || !apiKey || !model) {
      throw new Error('Production mode requires LLM_API_URL, LLM_API_KEY, and LLM_MODEL environment variables.');
    }
    const raw = await requestJson(apiUrl, {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    }, {
      model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
    });
    const parsed = JSON.parse(raw);
    text = parsed.choices?.[0]?.message?.content || '';
  } else {
    throw new Error(`Unsupported provider "${provider}". Use local or production.`);
  }

  let payload;
  try {
    payload = JSON.parse(text);
  } catch (error) {
    throw new Error(`LLM did not return valid JSON: ${error.message}`);
  }

  fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
  fs.writeFileSync(path.resolve(output), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`Generated ${path.resolve(output)}. Review and validate it before database execution.`);
}

generate().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
