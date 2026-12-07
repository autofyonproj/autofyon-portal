# AutoFyon Automotive Brand Integration Standard

This document is the canonical integration contract for all local, AI-assisted,
workbook-assisted, and production automotive brand imports.

## 1. Source of truth

Use the existing ingestion engine:

```powershell
node scripts/ingest_brand.js --file scripts/data_<brand>.json
```

Every import must pass the engine's D1 identity preflight. The default target is
remote D1; use `--local` to reconcile against local D1 and to generate SQL for
that same target:

```powershell
node scripts/ingest_brand.js --file scripts/data_<brand>.json --local
```

The preflight compares the agency and supplied showrooms/branches with existing
claimable businesses and vendor prospects using stable IDs/slugs, normalized
names, phone numbers, websites, and branch locations. A unique business match
is reused and updated. Existing contact fields are retained when the import has
no replacement value, and official brand associations are merged. A prospect
without a registered business, a type/parent/location conflict, or multiple
matches stops the import for manual reconciliation; it never creates or merges
an ambiguous vendor automatically.

Include the verified agency and every known official showroom/service location
in the input. The preflight compares only the data supplied: it does not verify
facts against external websites. Review the official sources and resolve
incomplete contact/location warnings before publishing.

Only run `--execute` after a human has reviewed the generated SQL and explicitly
approved the deployment. It executes against the same target used for
reconciliation (`--remote` by default, or `--local`). Do not execute hand-edited
or stale `ingest_*.sql` files; regenerate them through the preflight first.
Historical seed generators and hand-authored SQL files do not run this
preflight. Do not use them to add or refresh automotive businesses; migrate
their data through the JSON ingestion engine first.

## 2. Shared vendor identity reconciliation

The same identity matcher is used by brand ingestion, dealer registration, and
the admin business registry. A unique match reuses the canonical business ID;
branches remain separate businesses under their parent. Temporary trial
businesses are excluded from canonical candidates. Ambiguous matches and
type/parent/location conflicts stop for review instead of creating duplicates.

An approved registration for a matched business may merge the applicant's
consented profile/contact fields. It does not change the existing business's
status or publication, alter other memberships, or suspend/reactivate unrelated
licenses. Rejections and change requests leave the matched canonical business
and its existing access state unchanged.

Run the read-only identity report locally before reconciliation work:

```powershell
node scripts/audit_vendor_identity_conflicts.mjs
```

It reports possible business duplicates, ambiguous matches, and overlaps with
CRM prospects; it never merges records. Add `--remote` only when an explicitly
approved read-only production scan is intended. Review every candidate
manually before making any identity or branch changes.

## 3. Two-layer architecture

- Never add columns to `businesses` or `units`.
- Store vehicle specifications, provenance, brochure URLs, and media bindings in
  model `custom_data`.
- Store approved market comparisons in
  `custom_data.sec_auto_specs.market_comparisons`.
- Store approved model media in `vendor_gallery`.
- Store model/provider links as typed `business_relationships` edges.
- Preserve the hierarchy: brand -> official agency/distributor -> model -> trim.

## 4. Evidence rules

- Prefer official Egyptian agent/manufacturer sources.
- Use official GCC manufacturer/distributor sources only for GCC observations.
- Keep Egypt and GCC values separate.
- Keep local prices, taxes, warranties, service, availability, and dimensions
  in their local market context.
- Blank or unavailable values must remain blank or be recorded as
  `Not exposed` / `Not verified`; never infer a value from another market.
- Every publishable fact must identify a source record.
- Preserve conflicts rather than silently resolving them.

## 5. Workbook contract

Workbook data must use normalized sheets and retain these concepts:

- `Sources`: publisher, URL, date, locator, excerpt, confidence, and Source_ID.
- `Price Comparison`: country, grade, currency, local price, source, and status.
- `Specs by Grade`: exact market and trim-specific technical observations.
- `EV Specifications`: EV battery, range, charging, dimensions, warranty, and
  local trim pricing.
- `Global Specifications`: verified values shared across named markets.
- `Market Overrides`: local or trim-specific differences.
- `Resolved Specs by Market`: final reviewed user-facing market view.
- `Components Media`: reuse keys, direct image URLs, search queries, alt text,
  market treatment, and review status.
- `Change Log`: source URL, checked date, evidence, and change history.
- `Validation` and `Refresh Dashboard`: unresolved issues and refresh health.

Use stable reuse keys for identical official media components. Add a separate
market override only when an official local difference is verified.

## 6. LLM contract

Supported providers:

- `local`: Ollama at `OLLAMA_BASE_URL`, default `http://127.0.0.1:11434`, using
  `OLLAMA_MODEL`, default `qwen2.5:7b`.
- `production`: OpenAI-compatible API using `LLM_API_URL`, `LLM_API_KEY`, and
  `LLM_MODEL`.

The LLM may transform source/workbook content into the ingestion JSON. It may
not:

- invent prices, specifications, warranty, availability, providers, or media;
- write SQL or call `--execute`;
- replace Egypt records with GCC records;
- publish articles or reviews;
- create provider nodes or infer relationships.

Use:

```powershell
node scripts/llm_brand_ingestion.js --provider local --brand kia --year 2027 --countries Egypt,Saudi Arabia,UAE --output scripts/data_kia.json
node scripts/llm_brand_ingestion.js --provider production --brand kia --year 2027 --countries Egypt,Saudi Arabia,UAE --output scripts/data_kia.json
```

Production credentials are server/CLI secrets only. Never place API keys in
source code, `.dev.vars`, committed files, browser JavaScript, or public
environment variables.

## 7. Image and PDF rules

- Every direct image URL must belong to the exact model and be source-traceable.
- Approved field-bound images require `section_id`, `field_key`,
  `field_section_id`, `source_url`, `source_id`, `exact_feature_proof`,
  `review_status=APPROVED`, and `placement=carousel`.
- No placeholders, stock photos, generic exterior shots for trim-only facts,
  duplicate cross-model URLs, or invented assets.
- If an exact asset cannot be verified, leave it absent and mark it
  `NO_VERIFIED_ASSET` or `TEXT_ONLY_OK`.
- Register an official brochure in both
  `custom_data.sec_1_identity.brochure_url` and
  `custom_data.sec_overview.brochure_url` when verified.

## 8. Human review

Before SQL execution, the operator must review:

1. Brand and agency identity.
2. Preflight match decisions, prospect conflicts, and agency/branch contacts and locations.
3. Models and exact Egypt-market trims.
4. Source URLs and checked dates.
5. Price currency and grade type.
6. Conflicts and market comparisons.
7. Approved, field-bound media.
8. Relationships and provider IDs.
9. Generated SQL and integrity audit results.

Run the integrity audit after an approved import:

```powershell
node scripts/audit_brand_integrity.js --brand <brand-slug>
```

The audit reports missing agency contact channels, incomplete vendor
locations, and `sold_by` edges that target a non-agency. These warnings require
review; they do not silently modify CRM or vendor records.
