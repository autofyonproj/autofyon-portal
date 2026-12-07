/**
 * Read-only report of duplicate automotive business identities and possible
 * overlaps with vendor prospects. Local D1 is scanned by default.
 *
 * Usage:
 *   node scripts/audit_vendor_identity_conflicts.mjs
 *   node scripts/audit_vendor_identity_conflicts.mjs --remote
 */

import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vendorIdentity from '../src/lib/vendor-identity.js';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const {
  findBusinessMatch,
  findProspectMatches,
  parseCustomData,
} = vendorIdentity;

function runD1Query(sql, target) {
  const command = sql.replace(/\s+/g, ' ').trim().replace(/"/g, '\\"');
  const output = execSync(
    `npx.cmd wrangler d1 execute autoportal-d1 ${target} --json --command="${command}"`,
    {
      cwd: path.resolve(scriptDirectory, '..'),
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    },
  );
  const start = output.indexOf('[');
  const end = output.lastIndexOf(']');
  if (start === -1 || end === -1) throw new Error('Wrangler returned no JSON result.');
  const result = JSON.parse(output.slice(start, end + 1))[0];
  if (!result?.success) throw new Error('D1 identity audit query failed.');
  return result.results || [];
}

function getIdentity(record) {
  const data = parseCustomData(record.custom_data, `business "${record.id}"`);
  const legacy = data.sec_1_identity || {};
  const vendor = data.sec_vendor_identity || {};
  const showroom = data.sec_auto_showroom || {};
  return {
    name: record.name,
    slug: record.slug,
    type_id: record.type_id,
    parent_business_id: record.parent_business_id,
    phone: vendor.phone || legacy.phone || showroom.phone || showroom.whatsapp || '',
    website: vendor.website || legacy.official_website || '',
    address: vendor.address || legacy.address || '',
    city: vendor.city || legacy.city || '',
    governorate: vendor.governorate || legacy.governorate || '',
  };
}

function makePair(first, second, reason) {
  const ids = [first.id, second.id].sort();
  return { ids, businesses: [first, second].sort((a, b) => a.id.localeCompare(b.id)), reason };
}

function main() {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== '--remote')) {
    throw new Error('Only the optional --remote flag is supported.');
  }
  const target = args.includes('--remote') ? '--remote' : '--local';
  const businesses = runD1Query(`
    SELECT b.id, b.name, b.name_ar, b.slug, b.type_id, b.parent_business_id, b.custom_data
    FROM businesses b
    LEFT JOIN business_types bt ON bt.id = b.type_id
    WHERE (bt.vendor_claimable = 1 OR b.type_id IN (
      'main_agency', 'distributor', 'authorized_agent', 'showroom', 'service_center'
    ))
      AND COALESCE(json_extract(b.custom_data, '$._trial.is_trial'), 0) <> 1
  `, target);
  const prospects = runD1Query(`
    SELECT id, name, address, city, phones
    FROM vendor_prospects
    WHERE COALESCE(campaign_status, '') <> 'do_not_contact'
  `, target);

  const pairs = new Map();
  const ambiguous = [];
  const prospectMatches = new Map();
  for (const record of businesses) {
    const incoming = getIdentity(record);
    const candidates = businesses.filter((candidate) => candidate.id !== record.id);
    const options = {
      isBranch: ['showroom', 'service_center'].includes(record.type_id),
      parentId: record.parent_business_id,
    };
    try {
      const match = findBusinessMatch(incoming, candidates, options);
      if (match) {
        const pair = makePair(record, match, 'canonical identity match');
        pairs.set(pair.ids.join('|'), pair);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const relatedIds = [...message.matchAll(/\(([^)]+)\)/g)].map((match) => match[1]);
      ambiguous.push({
        record: { id: record.id, name: record.name, type_id: record.type_id },
        relatedIds: [...new Set(relatedIds)],
        reason: message,
      });
    }

    const matches = findProspectMatches(incoming, prospects, options);
    if (matches.length) {
      prospectMatches.set(record.id, {
        business: { id: record.id, name: record.name, type_id: record.type_id },
        prospects: matches.map(({ id, name }) => ({ id, name })),
      });
    }
  }

  console.log(JSON.stringify({
    source: target === '--remote' ? 'remote D1 (read-only)' : 'local D1 (read-only)',
    scanned: { businesses: businesses.length, prospects: prospects.length },
    duplicateBusinessCandidates: [...pairs.values()],
    ambiguousBusinessMatches: ambiguous,
    businessProspectMatches: [...prospectMatches.values()],
  }, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
