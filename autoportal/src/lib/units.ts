/**
 * Units — the read path (D1 / SQLite).
 *
 * Ported from siwa-oasis `src/lib/developments.ts` (its reading half), with the
 * domain swapped the way this project's contract defines it: a developer becomes
 * a showroom, a project becomes a vehicle model, and a unit becomes one car — a
 * row with a price, a status and its own photographs, but no typology of its own.
 *
 * Three rules the reference earned the hard way and this file keeps:
 *  - a comparison the data cannot support is not printed (a spread needs asks);
 *  - a price is never shown without saying who said it and when;
 *  - a missing fact reads as missing. Inventing a plausible number is how a
 *    marketplace teaches buyers to distrust it.
 */
import { cachePublicRead, query, queryOne, parseJson } from '@/lib/db';
import {
  loadAuthoredShelves, contactFor,
  type AuthoredReading,
} from '@/lib/minisite';
import { SPEC_TYPE } from '@/lib/typology';
import { localePath, type SiteLocale } from '@/lib/site-locale';
import { loadSiteProfile, type SiteProfile } from '@/lib/site-builder';
import { loadSocialLinks } from '@/lib/social-links';
import type { SocialLink } from '@/lib/social-link-types';
import {
  DEFAULT_UNIT_PAGE_COMPONENTS,
  validateUnitPageComponents,
  type UnitPageComponent,
} from '@/lib/site-pages';
import {
  priceSourceLabel, priceSourceRank, isPriceSource,
  type UnitKind, type UnitStatus, type StockSource,
} from '@/lib/unit-terms';
import type { BrandCardData, BrandModelSlide } from '@/components/BrandMiniCarouselCard';

// ── shapes ────────────────────────────────────────────────────────────────────
export interface UnitRecord {
  id: string;
  slug: string;
  title: string;
  title_ar: string | null;
  unit_kind: UnitKind;
  vehicle_category: string;
  status: UnitStatus;
  stock_source: StockSource;
  year: number | null;
  mileage_km: number | null;
  vin: string | null;
  color: string | null;
  color_ar: string | null;
  price_egp: number | null;
  price_currency: string;
  negotiable: number;
  seller_business_id: string;
  owner_business_id: string | null;
  model_business_id: string | null;
  trim_business_id: string | null;
  overrides: Record<string, Record<string, unknown>>;
  published: number;
  created_at: string;
  updated_at: string;
}

type RawUnit = Omit<UnitRecord, 'overrides' | 'unit_kind' | 'status' | 'stock_source'> & {
  overrides: string | null;
  unit_kind: string;
  status: string;
  stock_source: string;
};

interface VendorUnitOffer {
  id: string;
  price_egp: number | null;
  price_currency: string;
  negotiable: number;
  status: UnitRecord['status'];
  availability_note: string | null;
  availability_note_ar: string | null;
}

/** A business a unit touches: its seller, its model, its trim. */
export interface UnitParty {
  id: string; slug: string; name: string; name_ar: string | null; type_id: string;
}

/** One recorded price. Append-only in the database; read here as history. */
export interface PricePoint {
  priceEgp: number;
  currency: string;
  sourceType: string;
  sourceUrl: string | null;
  capturedAt: string;
}

export interface PricePlate {
  priceEgp: number | null;
  currency: string;
  negotiable: boolean;
  /**
   * The record that states THIS number. A price with no matching snapshot is a
   * price nobody said, so `said` stays null and the view prints the figure
   * without a badge rather than crediting some older row for it.
   */
  said: { sourceType: string; label: string; labelAr: string; rank: number; capturedAt: string } | null;
  /** True when history exists but no entry states the current price. */
  unattributed: boolean;
  /** Oldest to newest, so a fall reads as a fall. */
  movement: { fromEgp: number; toEgp: number; deltaEgp: number; fromCapturedAt: string } | null;
}

/**
 * What this model is going for, beside what it is officially listed at.
 *
 * `official` is null when no agency published a list — which is the normal state
 * of a young market and must be visible as such. `asks` is computed from rows
 * that exist; `basis` says which table they came from, because "three dealers are
 * asking" and "the market price is" are different claims.
 */
export interface MarketSpread {
  modelBusinessId: string;
  official: {
    sellerName: string; sellerNameAr: string | null; priceFromEgp: number | null;
    priceToEgp: number | null; authority: string; updatedAt: string;
  } | null;
  asks: { min: number; median: number; max: number; count: number } | null;
  basis: 'offers' | 'live_units' | 'none';
}

export interface ContractTerms {
  subjectType: 'model' | 'unit';
  maintenanceNote: string | null;
  maintenanceDueTiming: string | null;
  transferFeeEgp: number | null;
  brokerCommissionPct: number | null;
  adminFeeEgp: number | null;
  lateDeliveryTerms: string | null;
  latePaymentTerms: string | null;
  vatPct: number | null;
  updatedAt: string;
}

/** A card in a strip: the shelf's unit, with the two facts a buyer scans for. */
export interface UnitCard {
  id: string;
  sellerBusinessId: string;
  slug: string;
  title: string;
  unitKind: string;
  status: string;
  year: number | null;
  mileageKm: number | null;
  priceEgp: number | null;
  currency: string;
  negotiable: boolean;
  sellerSlug: string;
  sellerName: string;
  isShared: boolean;
  modelSlug: string | null;
  /** The car's own approved photograph, or null when none exists yet. */
  imageUrl: string | null;
  href: string;
}

export interface UnitPage {
  locale: SiteLocale;
  siteProfile: SiteProfile;
  unit: UnitRecord;
  seller: UnitParty;
  /** The model node when one is registered; null is honest, not a gap to fill. */
  model: UnitParty | null;
  trim: UnitParty | null;
  /** Model answers with this car's overrides merged over them. */
  values: Record<string, Record<string, unknown>>;
  reading: AuthoredReading;
  price: PricePlate;
  history: PricePoint[];
  availabilityNote: string | null;
  availabilityNoteAr: string | null;
  spread: MarketSpread | null;
  terms: ContractTerms | null;
  /** The seller's reachable details, resolved by the minisite's own rule. */
  contact: Record<string, unknown>;
  socialLinks: SocialLink[];
  /** The same seller's other units, preferring the same model. */
  siblings: UnitCard[];
  pageComponents: UnitPageComponent[];
  canonicalPath: string;
}

// ── urls ──────────────────────────────────────────────────────────────────────
/**
 * The canonical home of a car: under the showroom that sells it. A unit is not a
 * business, so it gets a path beneath one rather than a slot in the slug namespace.
 */
export function unitPath(locale: SiteLocale, sellerSlug: string, unitSlug: string): string {
  return localePath(locale, [sellerSlug, 'u', unitSlug]);
}

/** The short link worth typing into WhatsApp; it redirects to the canonical path. */
export function unitShortPath(locale: SiteLocale, unitSlug: string): string {
  return localePath(locale, ['u', unitSlug]);
}

// ── the merge that makes a unit page a unit page ──────────────────────────────
/**
 * Model answers, with this car's overrides laid over them.
 *
 * Section by section and key by key, so a car that disagrees about paint colour
 * still inherits everything the model authored. A `null` override means *this
 * chassis has no answer*, not *copy the model's* — silently inheriting would
 * advertise a specification the seller never claimed for this car.
 */
export function specWithOverrides(
  host: Record<string, Record<string, unknown>> | null,
  overrides: Record<string, Record<string, unknown>>,
): Record<string, Record<string, unknown>> {
  const out: Record<string, Record<string, unknown>> = {};
  for (const [sectionId, bag] of Object.entries(host ?? {})) {
    if (bag && typeof bag === 'object' && !Array.isArray(bag)) out[sectionId] = { ...bag };
  }
  for (const [sectionId, bag] of Object.entries(overrides ?? {})) {
    if (!bag || typeof bag !== 'object' || Array.isArray(bag)) continue;
    const target = out[sectionId] ?? {};
    for (const [key, value] of Object.entries(bag)) {
      if (value === undefined) continue;
      target[key] = value;
    }
    out[sectionId] = target;
  }
  return out;
}

function toUnit(row: RawUnit): UnitRecord {
  return {
    ...row,
    overrides: parseJson<Record<string, Record<string, unknown>>>(row.overrides, {}),
    unit_kind: row.unit_kind as UnitKind,
    status: row.status as UnitStatus,
    stock_source: row.stock_source as StockSource,
  };
}

const UNIT_COLUMNS = `u.id, u.slug, u.title, u.title_ar, u.unit_kind, u.status, u.stock_source,
  u.vehicle_category,
  u.year, u.mileage_km, u.vin, u.color, u.color_ar, u.price_egp, u.price_currency, u.negotiable,
  u.seller_business_id, u.owner_business_id, u.model_business_id, u.trim_business_id,
  u.overrides, u.published, u.created_at, u.updated_at`;

// ── price provenance ──────────────────────────────────────────────────────────
/** Newest first. The table is append-only, so this is a record, not a guess. */
export async function priceHistory(
  subjectType: 'unit' | 'offer',
  subjectId: string,
): Promise<PricePoint[]> {
  const rows = await query<{
    price_egp: number; currency: string; source_type: string;
    source_url: string | null; captured_at: string;
  }>(
    `SELECT price_egp, currency, source_type, source_url, captured_at
       FROM price_snapshots
      WHERE subject_type = ? AND subject_id = ?
      ORDER BY captured_at DESC, id DESC`,
    [subjectType, subjectId],
  );
  return rows.map((r) => ({
    priceEgp: r.price_egp,
    currency: r.currency,
    sourceType: r.source_type,
    sourceUrl: r.source_url,
    capturedAt: r.captured_at,
  }));
}

/**
 * The current number and the record that states it.
 *
 * Matching on the value rather than taking the newest row is deliberate: a
 * showroom that edited `units.price_egp` without writing a snapshot has a price
 * with no provenance, and attributing yesterday's number to it would be a
 * fabrication dressed as a citation.
 */
export function buildPricePlate(unit: UnitRecord, history: PricePoint[]): PricePlate {
  const stated = history.find((p) => p.priceEgp === unit.price_egp) ?? null;
  const oldest = history.length ? history[history.length - 1] : null;
  const newest = history.length ? history[0] : null;
  const movement = stated && oldest && newest && oldest.priceEgp !== newest.priceEgp
    ? {
        fromEgp: oldest.priceEgp,
        toEgp: newest.priceEgp,
        deltaEgp: newest.priceEgp - oldest.priceEgp,
        fromCapturedAt: oldest.capturedAt,
      }
    : null;
  return {
    priceEgp: unit.price_egp,
    currency: unit.price_currency,
    negotiable: unit.negotiable === 1,
    said: stated && isPriceSource(stated.sourceType)
      ? {
          sourceType: stated.sourceType,
          label: priceSourceLabel(stated.sourceType, false) ?? stated.sourceType,
          labelAr: priceSourceLabel(stated.sourceType, true) ?? stated.sourceType,
          rank: priceSourceRank(stated.sourceType),
          capturedAt: stated.capturedAt,
        }
      : null,
    unattributed: history.length > 0 && !stated,
    movement,
  };
}

// ── comparable asks ───────────────────────────────────────────────────────────
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  // The midpoint of two asks is not an ask anybody made, so it is rounded back to
  // a rial: a fraction of a pound is a display artefact, not a fact.
  const raw = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return Math.round(raw);
}

function spreadOf(numbers: number[]): MarketSpread['asks'] {
  const clean = numbers.filter((n) => Number.isFinite(n) && n > 0);
  if (!clean.length) return null;
  return {
    min: Math.min(...clean),
    median: median(clean),
    max: Math.max(...clean),
    count: clean.length,
  };
}

/**
 * The model's official list beside the range actually being asked.
 *
 * Offers first, because an offer is a seller standing behind a range for a trim
 * and a condition. Only when nobody has published an offer does the reading fall
 * back to live units — and it says so in `basis`, so the page can call it what it
 * is instead of calling it the market.
 */
export async function marketSpread(modelBusinessId: string): Promise<MarketSpread> {
  const official = await queryOne<{
    seller_name: string; seller_name_ar: string | null; authority: string;
    price_from_egp: number | null; price_to_egp: number | null; updated_at: string;
  }>(
    `SELECT o.authority, o.price_from_egp, o.price_to_egp, o.updated_at,
            b.name AS seller_name, b.name_ar AS seller_name_ar
       FROM unit_offers o
       JOIN businesses b ON b.id = o.seller_business_id
      WHERE o.model_business_id = ? AND o.authority = 'agency_official' AND o.published = 1
      ORDER BY o.updated_at DESC
      LIMIT 1`,
    [modelBusinessId],
  );

  const offerRows = await query<{ price_from_egp: number | null; price_to_egp: number | null }>(
    `SELECT price_from_egp, price_to_egp
       FROM unit_offers
      WHERE model_business_id = ? AND published = 1
        AND (price_from_egp IS NOT NULL OR price_to_egp IS NOT NULL)`,
    [modelBusinessId],
  );

  const numbers: number[] = [];
  for (const r of offerRows) {
    if (r.price_from_egp != null) numbers.push(r.price_from_egp);
    if (r.price_to_egp != null) numbers.push(r.price_to_egp);
  }

  let basis: MarketSpread['basis'] = 'offers';
  if (!numbers.length) {
    const units = await query<{ price_egp: number | null }>(
      `SELECT price_egp FROM units
        WHERE model_business_id = ? AND published = 1 AND status = 'available'
          AND price_egp IS NOT NULL`,
      [modelBusinessId],
    );
    for (const u of units) if (u.price_egp != null) numbers.push(u.price_egp);
    basis = numbers.length ? 'live_units' : 'none';
  }

  return {
    modelBusinessId,
    official: official
      ? {
          sellerName: official.seller_name,
          sellerNameAr: official.seller_name_ar,
          priceFromEgp: official.price_from_egp,
          priceToEgp: official.price_to_egp,
          authority: official.authority,
          updatedAt: official.updated_at,
        }
      : null,
    asks: spreadOf(numbers),
    basis,
  };
}

// ── contract terms ────────────────────────────────────────────────────────────
/**
 * The deciding numbers, and the reason `contract_terms` exists.
 *
 * A unit row replaces the model's row wholesale rather than merging field by
 * field: a half-inherited contract is a contract nobody signed, and a seller who
 * takes the trouble to state transfer fees for one chassis should not have the
 * rest of its terms quietly copied from a model page.
 */
export async function contractTerms(
  unitId: string,
  modelBusinessId: string | null,
): Promise<ContractTerms | null> {
  const subjects = [
    { type: 'unit', id: unitId },
    ...(modelBusinessId ? [{ type: 'model', id: modelBusinessId }] : []),
  ];
  for (const s of subjects) {
    const r = await queryOne<Record<string, unknown>>(
      `SELECT * FROM contract_terms WHERE subject_type = ? AND subject_id = ? LIMIT 1`,
      [s.type, s.id],
    );
    if (!r) continue;
    return {
      subjectType: s.type as ContractTerms['subjectType'],
      maintenanceNote: (r.maintenance_note as string | null) ?? null,
      maintenanceDueTiming: (r.maintenance_due_timing as string | null) ?? null,
      transferFeeEgp: (r.transfer_fee_egp as number | null) ?? null,
      brokerCommissionPct: (r.broker_commission_pct as number | null) ?? null,
      adminFeeEgp: (r.admin_fee_egp as number | null) ?? null,
      lateDeliveryTerms: (r.late_delivery_terms as string | null) ?? null,
      latePaymentTerms: (r.late_payment_terms as string | null) ?? null,
      vatPct: (r.vat_pct as number | null) ?? null,
      updatedAt: String(r.updated_at ?? ''),
    };
  }
  return null;
}

// ── the page ──────────────────────────────────────────────────────────────────
/**
 * One car, ready to render: its columns, the model's authored answers with its
 * overrides merged over them, its own photographs, its price with its provenance,
 * the market beside it, and the number to call.
 */
export async function loadUnit(
  slug: string,
  locale: SiteLocale,
  opts: { drafts?: boolean; sellerSlug?: string } = {},
): Promise<UnitPage | null> {
  if (opts.drafts) return loadUnitUncached(slug, locale, opts);
  return cachePublicRead(
    `unit:v1:${slug}:${locale}:${opts.sellerSlug ?? ''}`,
    300,
    () => loadUnitUncached(slug, locale, opts),
  );
}

async function loadUnitUncached(
  slug: string,
  locale: SiteLocale,
  opts: { drafts?: boolean; sellerSlug?: string } = {},
): Promise<UnitPage | null> {
  const row = await queryOne<RawUnit>(
    `SELECT ${UNIT_COLUMNS} FROM units u
      WHERE u.slug = ?${opts.drafts ? '' : ' AND u.published = 1'}`,
    [slug],
  );
  if (!row) return null;
  const unit = toUnit(row);
  const ownerSeller = await queryOne<UnitParty & { custom_data: string | null }>(
    'SELECT id, slug, name, name_ar, type_id, custom_data FROM businesses WHERE id = ?',
    [unit.seller_business_id],
  );
  if (!ownerSeller) return null;

  let sellerId = ownerSeller.id;
  let vendorOffer: VendorUnitOffer | null = null;
  if (opts.sellerSlug) {
    const routeSeller = await queryOne<UnitParty>(
      `SELECT id, slug, name, name_ar, type_id FROM businesses
        WHERE slug = ? AND status = 'active' AND published = 1`,
      [opts.sellerSlug],
    );
    if (!routeSeller) return null;
    sellerId = routeSeller.id;
    vendorOffer = await queryOne<VendorUnitOffer>(
      `SELECT id, price_egp, price_currency, negotiable, status,
              availability_note, availability_note_ar
         FROM unit_vendor_offers
        WHERE unit_id = ? AND vendor_business_id = ?
          AND published = 1 AND status <> 'inactive'`,
      [unit.id, sellerId],
    );
    if (!vendorOffer) return null;
  }

  const partyIds = [unit.seller_business_id, sellerId, unit.model_business_id, unit.trim_business_id]
    .filter((v): v is string => Boolean(v));
  const ph = partyIds.map(() => '?').join(',');
  const parties = await query<UnitParty & { custom_data: string | null }>(
    `SELECT id, slug, name, name_ar, type_id, custom_data FROM businesses WHERE id IN (${ph})`,
    partyIds,
  );
  const byId = new Map(parties.map((p) => [p.id, p]));

  const seller = byId.get(sellerId);
  // A unit whose seller is gone has nobody to call and nobody accountable for the
  // price. It is not a page, and 404 is the honest answer.
  if (!seller) return null;
  const model = unit.model_business_id ? byId.get(unit.model_business_id) ?? null : null;
  const trim = unit.trim_business_id ? byId.get(unit.trim_business_id) ?? null : null;

  const values = specWithOverrides(
    model ? parseJson<Record<string, Record<string, unknown>>>(model.custom_data, {}) : {},
    unit.overrides,
  );
  const savedLayout = unit.overrides._site_layout;
  const layout = savedLayout && typeof savedLayout === 'object' && !Array.isArray(savedLayout)
    ? savedLayout as Record<string, unknown>
    : {};
  let pageComponents = DEFAULT_UNIT_PAGE_COMPONENTS;
  const savedComponents = opts.drafts ? layout.draft : layout.published;
  if (Array.isArray(savedComponents)) {
    try {
      pageComponents = validateUnitPageComponents(savedComponents);
    } catch (error) {
      console.warn(`Ignoring invalid published vehicle layout for ${unit.id}:`, error);
    }
  }

  const reading = await loadAuthoredShelves({
    hostBusinessId: model?.id ?? ownerSeller.id,
    hostTypeId: SPEC_TYPE,
    values,
    locale,
    // Media is billed to the account that photographed the car, which is the
    // seller even when the definitions came from a model another party owns.
    mediaBusinessId: ownerSeller.id,
    mediaUnitId: unit.id,
  });

  const pageUnit = vendorOffer
    ? {
        ...unit,
        price_egp: vendorOffer.price_egp,
        price_currency: vendorOffer.price_currency,
        negotiable: vendorOffer.negotiable,
        status: vendorOffer.status,
      }
    : unit;
  const history = vendorOffer
    ? await priceHistory('offer', vendorOffer.id)
    : await priceHistory('unit', unit.id);
  const siblings = model
    ? await unitsByModel(model.id, { locale, excludeId: unit.id, limit: 4 })
    : await unitsBySeller(seller.id, { locale, excludeId: unit.id, limit: 4 });

  return {
    locale,
    siteProfile: await loadSiteProfile('unit', unit.id),
    unit: pageUnit,
    seller,
    model,
    trim,
    values,
    reading,
    price: buildPricePlate(pageUnit, history),
    history,
    availabilityNote: vendorOffer?.availability_note ?? null,
    availabilityNoteAr: vendorOffer?.availability_note_ar ?? null,
    spread: model ? await marketSpread(model.id) : null,
    terms: await contractTerms(unit.id, model?.id ?? null),
    contact: await contactFor(seller.id),
    socialLinks: await loadSocialLinks(seller.id, unit.id, true),
    siblings,
    pageComponents,
    canonicalPath: unitPath(locale, seller.slug, unit.slug),
  };
}

/** Look up only what a redirect needs: whose car this is, so its path can be built. */
export async function unitOwner(slug: string): Promise<{ sellerSlug: string; unitSlug: string } | null> {
  const row = await queryOne<{ seller_slug: string; unit_slug: string }>(
    `SELECT s.slug AS seller_slug, u.slug AS unit_slug
       FROM units u JOIN businesses s ON s.id = u.seller_business_id
      WHERE u.slug = ?`,
    [slug],
  );
  return row ? { sellerSlug: row.seller_slug, unitSlug: row.unit_slug } : null;
}

// ── strips and shelves ────────────────────────────────────────────────────────
interface CardRow {
  id: string; slug: string; title: string; title_ar: string | null;
  unit_kind: string; status: string; year: number | null; mileage_km: number | null;
  price_egp: number | null; price_currency: string; negotiable: number;
  seller_business_id: string;
  seller_slug: string; seller_name: string; seller_name_ar: string | null;
  model_slug: string | null;
  is_shared?: number;
}

const CARD_SELECT = `SELECT u.id, u.slug, u.title, u.title_ar, u.unit_kind, u.status,
    u.year, u.mileage_km, u.price_egp, u.price_currency, u.negotiable,
    u.seller_business_id,
    s.slug AS seller_slug, s.name AS seller_name, s.name_ar AS seller_name_ar,
    m.slug AS model_slug
  FROM units u
  JOIN businesses s ON s.id = u.seller_business_id
  LEFT JOIN businesses m ON m.id = u.model_business_id`;

/**
 * The card's photograph.
 *
 * Only this unit's approved rows, ordered so a declared hero wins. A video is
 * allowed as a thumbnail because its poster IS a photograph of this chassis; a
 * typographic slide is not, and printing one as a card image would be a lie about
 * what was shot.
 */
async function heroPhotos(unitIds: string[]): Promise<Map<string, string>> {
  if (!unitIds.length) return new Map();
  const ph = unitIds.map(() => '?').join(',');
  const rows = await query<{ unit_id: string; url: string }>(
    `SELECT unit_id, url FROM vendor_gallery
      WHERE unit_id IN (${ph}) AND show_on_minisite = 1 AND approval_status = 'approved'
        AND (media_type IS NULL OR media_type = 'image' OR media_type = 'youtube')
        AND url IS NOT NULL AND url <> ''
      ORDER BY is_hero DESC, display_order`,
    unitIds,
  );
  const first = new Map<string, string>();
  for (const r of rows) if (!first.has(r.unit_id)) first.set(r.unit_id, r.url);
  return first;
}

async function toCards(rows: CardRow[], locale: SiteLocale): Promise<UnitCard[]> {
  const photos = await heroPhotos(rows.map((r) => r.id));
  const ar = locale === 'ar';
  return rows.map((r) => ({
    id: r.id,
    sellerBusinessId: r.seller_business_id,
    slug: r.slug,
    title: ar ? (r.title_ar?.trim() || 'مركبة') : r.title,
    unitKind: r.unit_kind,
    status: r.status,
    year: r.year,
    mileageKm: r.mileage_km,
    priceEgp: r.price_egp,
    currency: r.price_currency,
    negotiable: r.negotiable === 1,
    sellerSlug: r.seller_slug,
    sellerName: locale === 'ar' ? (r.seller_name_ar?.trim() || 'المعرض') : r.seller_name,
    isShared: r.is_shared === 1,
    modelSlug: r.model_slug,
    imageUrl: photos.get(r.id) ?? null,
    href: unitPath(locale, r.seller_slug, r.slug),
  }));
}

interface StripOpts {
  locale: SiteLocale;
  /** Drafts are for the vendor's own dashboard; a public strip must not show them. */
  drafts?: boolean;
  /** Also show reserved and sold cars, marked as such rather than hidden. */
  includeTaken?: boolean;
  excludeId?: string;
  limit?: number;
  sort?: 'recent' | 'price_asc' | 'price_desc' | 'mileage_asc';
}

function stripFilter(opts: StripOpts): { where: string[]; params: unknown[]; order: string } {
  const where: string[] = [];
  const params: unknown[] = [];
  if (!opts.drafts) where.push('u.published = 1');
  // A sold car still belongs on a model page: it is proof the seller moves stock.
  // It is the ones nobody is asking for that stay off a public strip.
  if (!opts.includeTaken) where.push("u.status <> 'inactive'");
  if (opts.excludeId) { where.push('u.id <> ?'); params.push(opts.excludeId); }
  const order =
    opts.sort === 'price_asc' ? '(u.price_egp IS NULL), u.price_egp ASC'
    : opts.sort === 'price_desc' ? 'u.price_egp DESC'
    : opts.sort === 'mileage_asc' ? '(u.mileage_km IS NULL), u.mileage_km ASC'
    : 'u.updated_at DESC';
  return { where, params, order };
}

/** `AND a AND b`, or nothing at all when the caller asked for every row. */
const andAll = (where: string[]): string => (where.length ? `AND ${where.join(' AND ')}` : '');

/**
 * Everything one seller currently has, newest first.
 *
 * Every row whose `seller_business_id` is this account is included, whatever
 * `stock_source` says: a car listed by a showroom is on the showroom's page even
 * if the row is inconsistent about whose stock it is. Inconsistency is corrected
 * at write time by the typology guards, never by hiding inventory from the public.
 */
export async function unitsBySeller(
  sellerBusinessId: string,
  opts: StripOpts,
): Promise<UnitCard[]> {
  const rows = await sellerUnitRows(sellerBusinessId, opts);
  return toCards(rows, opts.locale);
}

async function sellerUnitRows(sellerBusinessId: string, opts: StripOpts): Promise<CardRow[]> {
  const f = stripFilter(opts);
  const where = f.where.map((condition) =>
    condition === "u.status <> 'inactive'" ? "COALESCE(o.status, u.status) <> 'inactive'" : condition,
  );
  const order = f.order
    .replaceAll('u.price_egp', 'COALESCE(o.price_egp, u.price_egp)')
    .replaceAll('u.status', 'COALESCE(o.status, u.status)');
  return query<CardRow>(
    `SELECT u.id, u.slug, u.title, u.title_ar, u.unit_kind,
            COALESCE(o.status, u.status) AS status, u.year, u.mileage_km,
            COALESCE(o.price_egp, u.price_egp) AS price_egp,
            COALESCE(o.price_currency, u.price_currency) AS price_currency,
            COALESCE(o.negotiable, u.negotiable) AS negotiable,
            s.slug AS seller_slug, s.name AS seller_name, s.name_ar AS seller_name_ar,
            m.slug AS model_slug,
            CASE WHEN u.seller_business_id = s.id THEN 0 ELSE 1 END AS is_shared
       FROM units u
       JOIN businesses s ON s.id = ?
       LEFT JOIN unit_vendor_offers o
         ON o.unit_id = u.id AND o.vendor_business_id = s.id
       LEFT JOIN businesses m ON m.id = u.model_business_id
      WHERE (u.seller_business_id = s.id OR o.id IS NOT NULL)
        ${andAll(where)}
        ${opts.drafts ? '' : 'AND (o.id IS NULL OR o.published = 1)'}
      ORDER BY ${order}, u.title
      ${opts.limit ? `LIMIT ${Math.trunc(opts.limit)}` : ''}`,
    [sellerBusinessId, ...f.params],
  );
}

/** Every ask on one model, across every seller — the model page's unit strip. */
export async function unitsByModel(modelBusinessId: string, opts: StripOpts): Promise<UnitCard[]> {
  const f = stripFilter(opts);
  const rows = await query<CardRow>(
    `${CARD_SELECT}
      WHERE u.model_business_id = ? ${andAll(f.where)}
      ORDER BY ${f.order}, u.title
      ${opts.limit ? `LIMIT ${Math.trunc(opts.limit)}` : ''}`,
    [modelBusinessId, ...f.params],
  );
  return toCards(rows, opts.locale);
}

/**
 * A showroom's stock, grouped under the models it sells.
 *
 * This is the shelf the reference would call "available units" and a visitor calls
 * "what can I actually buy here today". Units with no registered model group under
 * a null name: the page labels them, and inventing a model node to avoid an
 * untidy group would be the portal writing fiction into the typology.
 */
export interface AvailabilityGroup {
  modelBusinessId: string | null;
  modelName: string | null;
  modelNameAr: string | null;
  modelSlug: string | null;
  total: number;
  available: number;
  byKind: Record<string, number>;
  priceFromEgp: number | null;
  priceToEgp: number | null;
  units: UnitCard[];
}

export async function availabilityForSeller(
  sellerBusinessId: string,
  locale: SiteLocale,
): Promise<AvailabilityGroup[]> {
  const rows = await sellerUnitRows(sellerBusinessId, {
    locale, includeTaken: false, sort: 'recent',
  });
  const cards = await toCards(rows, locale);
  const groups = new Map<string, AvailabilityGroup>();
  rows.forEach((r, i) => {
    const key = r.model_slug ? `m:${r.model_slug}` : 'm:none';
    let g = groups.get(key);
    if (!g) {
      g = {
        modelBusinessId: null, modelName: null, modelNameAr: null, modelSlug: r.model_slug,
        total: 0, available: 0, byKind: {}, priceFromEgp: null, priceToEgp: null, units: [],
      };
      groups.set(key, g);
    }
    g.total += 1;
    if (r.status === 'available') g.available += 1;
    g.byKind[r.unit_kind] = (g.byKind[r.unit_kind] ?? 0) + 1;
    g.units.push(cards[i]);
    if (r.price_egp != null) {
      g.priceFromEgp = g.priceFromEgp == null ? r.price_egp : Math.min(g.priceFromEgp, r.price_egp);
      g.priceToEgp = g.priceToEgp == null ? r.price_egp : Math.max(g.priceToEgp, r.price_egp);
    }
  });

  // Names arrive from the model nodes, in one query, for the groups that have one.
  const ids = [...groups.values()].map((g) => g.modelSlug).filter((v): v is string => Boolean(v));
  if (ids.length) {
    const ph = ids.map(() => '?').join(',');
    const named = await query<{ slug: string; name: string; name_ar: string | null; id: string }>(
      `SELECT id, slug, name, name_ar FROM businesses WHERE slug IN (${ph}) AND type_id = ?`,
      [...ids, SPEC_TYPE],
    );
    for (const n of named) {
      const g = groups.get(`m:${n.slug}`);
      if (g) { g.modelBusinessId = n.id; g.modelName = n.name; g.modelNameAr = n.name_ar; }
    }
  }
  return [...groups.values()];
}

// ── public catalog: search, facets, brand directory ───────────────────────────
/**
 * Filters a visitor can apply on the /cars browse.
 *
 * Everything is optional and everything is additive; an unset facet does not
 * appear in the WHERE clause at all. The catalog is intentionally read-only and
 * public-safe: `published = 1 AND status <> 'inactive'` is hard-coded so a
 * mis-set flag can never leak a draft to the market.
 */
export interface SearchOpts {
  locale: SiteLocale;
  /** vehicle_brand slug (via the unit's model → parent). */
  brand?: string;
  /** vehicle_model slug. */
  model?: string;
  /** seller business slug. */
  seller?: string;
  /** one of UNIT_KINDS. */
  kind?: string;
  /** car | motorcycle | scooter | commercial */
  category?: string;
  /** Body style: Sedan | SUV | Crossover | Hatchback | Coupe | MPV | Pickup | Commercial Van */
  bodyType?: string;
  /** Market segment: A - Mini | B - Subcompact | C - Compact | D - Mid-Size | E - Executive | F - Luxury | LCV / Commercial */
  segment?: string;
  /** Comma-separated egypt_market_status values (e.g. "new_entrant,competing_challenger") */
  marketStatus?: string;
  /** Brand origin region (China | Europe | Japan | South Korea | USA | Other) */
  originRegion?: string;
  /** Filter to locally assembled (CKD) brands */
  localAssembly?: boolean;
  /** Sourced engine/powertrain type on a model or its trim. */
  powertrain?: 'electric' | 'erev' | 'hybrid' | 'plug_in_hybrid' | 'mild_hybrid' | 'diesel' | 'petrol' | 'lpg_cng';
  /** a vehicle seller type_id: showroom | used_car_dealer | agent_broker | distributor | main_agency. */
  sellerType?: string;
  yearFrom?: number;
  yearTo?: number;
  priceFrom?: number;
  priceTo?: number;
  mileageMax?: number;
  /** Free-text across title / title_ar / seller name. */
  q?: string;
  sort?: 'recent' | 'price_asc' | 'price_desc' | 'year_desc' | 'mileage_asc';
  limit?: number;
  offset?: number;
}

interface SearchRow extends CardRow {
  brand_slug: string | null; brand_name: string | null; brand_name_ar: string | null;
  seller_type: string;
  vehicle_category: string;
  model_custom_data?: string | null;
  brand_custom_data?: string | null;
}

type PowertrainFilter = NonNullable<SearchOpts['powertrain']>;

const POWERTRAIN_PATTERNS: Record<PowertrainFilter, { include: string[]; exclude?: string[] }> = {
  electric: {
    include: ['%electric%', '%bev%', '%كهربائي%', '%كهربائية%'],
    exclude: ['%erev%', '%range extender%', '%phev%', '%hybrid%', '%هايبرد%', '%هجين%'],
  },
  erev: {
    include: ['%erev%', '%range extender%', '%range-extender%', '%extended range%', '%مدى ممتد%'],
  },
  hybrid: {
    include: ['%hybrid%', '%hev%', '%هايبرد%', '%هجين%'],
    exclude: ['%phev%', '%plug-in%', '%plug in%', '%قابل للشحن%', '%mhev%', '%mild%'],
  },
  plug_in_hybrid: {
    include: ['%phev%', '%plug-in hybrid%', '%plug in hybrid%', '%هايبرد قابل للشحن%', '%هجين قابل للشحن%'],
  },
  mild_hybrid: {
    include: ['%mhev%', '%mild hybrid%', '%mild-hybrid%', '%هجين خفيف%'],
  },
  diesel: { include: ['%diesel%', '%ديزل%'] },
  petrol: {
    include: ['%petrol%', '%gasoline%', '%بنزين%', '%tsi%', '%tfsi%', '%gdi%', '%vvt%', '%dohc%', '%mpi%'],
    exclude: ['%hybrid%', '%hev%', '%mhev%', '%phev%', '%erev%', '%هايبرد%', '%هجين%', '%electric%', '%كهرب%'],
  },
  lpg_cng: { include: ['%lpg%', '%cng%', '%dual-fuel%', '%غاز طبيعي%', '%غاز مسال%'] },
};

function detectPowertrainFromData(
  customData: Record<string, Record<string, unknown>>,
): PowertrainFilter | null {
  const specs = customData?.sec_auto_specs ?? {};
  const engine = customData?.sec_auto_engine ?? {};
  const idn = customData?.sec_1_identity ?? {};
  const combined = [
    specs.fuel_type,
    specs.fuel_type_ar,
    specs.fuel,
    specs.engine_type,
    specs.engine_type_ar,
    specs.engine,
    specs.engine_ar,
    specs.powertrain,
    specs.powertrain_type,
    engine.fuel_type,
    engine.fuel,
    engine.engine_type,
    engine.powertrain,
    idn.powertrain,
    idn.fuel_type,
  ]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .join(' ')
    .toLowerCase();

  if (!combined) return null;
  if (/erev|range[- ]?extender|extended range|مدى ممتد/.test(combined)) return 'erev';
  if (/phev|plug[- ]?in hybrid|قابل للشحن/.test(combined)) return 'plug_in_hybrid';
  if (/mhev|mild[- ]?hybrid|هجين خفيف/.test(combined)) return 'mild_hybrid';
  if (/hybrid|hev|هايبرد|هجين/.test(combined)) return 'hybrid';
  if (/electric|\bbev\b|كهربائ|كهربا/.test(combined)) return 'electric';
  if (/diesel|ديزل/.test(combined)) return 'diesel';
  if (/lpg|cng|dual-fuel|غاز طبيعي|غاز مسال/.test(combined)) return 'lpg_cng';
  if (/petrol|gasoline|بنزين|tsi|tfsi|gdi|vvt|dohc|mpi|turbo/.test(combined)) return 'petrol';
  return null;
}

function addBodyAndSegmentFilters(where: string[], params: unknown[], modelAlias: string, opts: SearchOpts): void {
  if (opts.bodyType) {
    where.push(
      `LOWER(COALESCE(json_extract(${modelAlias}.custom_data, '$.sec_1_identity.body_type'), json_extract(${modelAlias}.custom_data, '$.sec_1_identity.category'), '')) LIKE ?`,
    );
    params.push(`%${opts.bodyType.trim().toLowerCase()}%`);
  }
  if (opts.segment) {
    where.push(`LOWER(COALESCE(json_extract(${modelAlias}.custom_data, '$.sec_1_identity.segment'), '')) = ?`);
    params.push(opts.segment.trim().toLowerCase());
  }
}

function addBrandClassificationFilters(where: string[], params: unknown[], brandAlias: string, opts: SearchOpts): void {
  if (opts.marketStatus) {
    const statuses = opts.marketStatus.split(',').map((s) => s.trim()).filter(Boolean);
    if (statuses.length) {
      const ph = statuses.map(() => '?').join(',');
      where.push(`json_extract(${brandAlias}.custom_data, '$.sec_1_identity.egypt_market_status') IN (${ph})`);
      params.push(...statuses);
    }
  }
  if (opts.originRegion) {
    where.push(
      `LOWER(COALESCE(json_extract(${brandAlias}.custom_data, '$.sec_1_identity.origin_region'), json_extract(${brandAlias}.custom_data, '$.sec_1_identity.brand_origin'), json_extract(${brandAlias}.custom_data, '$.sec_1_identity.country_of_origin'), '')) LIKE ?`,
    );
    params.push(`%${opts.originRegion.trim().toLowerCase()}%`);
  }
  if (opts.localAssembly) {
    where.push(`CAST(COALESCE(json_extract(${brandAlias}.custom_data, '$.sec_1_identity.local_assembly'), 0) AS INTEGER) = 1`);
  }
}

function powertrainText(alias: string): string {
  const fields = [
    '$.sec_auto_specs.fuel_type',
    '$.sec_auto_specs.fuel_type_ar',
    '$.sec_auto_specs.fuel',
    '$.sec_auto_specs.engine_type',
    '$.sec_auto_specs.engine_type_ar',
    '$.sec_auto_specs.engine',
    '$.sec_auto_specs.engine_ar',
    '$.sec_auto_specs.powertrain',
    '$.sec_auto_specs.powertrain_type',
    '$.sec_auto_engine.fuel_type',
    '$.sec_auto_engine.fuel',
    '$.sec_auto_engine.engine_type',
    '$.sec_auto_engine.powertrain',
    '$.sec_1_identity.powertrain',
    '$.sec_1_identity.fuel_type',
  ];
  return `LOWER(${fields.map((field) => `COALESCE(json_extract(${alias}.custom_data, '${field}'), '')`).join(" || ' ' || ")})`;
}

function powertrainMatch(alias: string, filter: PowertrainFilter): { sql: string; params: string[] } {
  const text = powertrainText(alias);
  const pattern = POWERTRAIN_PATTERNS[filter];
  const include = pattern.include.map(() => `${text} LIKE ?`).join(' OR ');
  const exclude = (pattern.exclude ?? []).map(() => `${text} NOT LIKE ?`).join(' AND ');
  return {
    sql: `(${include})${exclude ? ` AND (${exclude})` : ''}`,
    params: [...pattern.include, ...(pattern.exclude ?? [])],
  };
}

function addModelPowertrainFilter(where: string[], params: unknown[], modelAlias: string, filter?: PowertrainFilter): void {
  if (!filter) return;
  const modelMatch = powertrainMatch(modelAlias, filter);
  const trimMatch = powertrainMatch('pt', filter);
  where.push(`(${modelMatch.sql} OR EXISTS (
    SELECT 1 FROM businesses pt
    WHERE pt.parent_business_id = ${modelAlias}.id
      AND pt.type_id = 'vehicle_trim' AND pt.published = 1
      AND ${trimMatch.sql}
  ))`);
  params.push(...modelMatch.params, ...trimMatch.params);
}

function addUnitPowertrainFilter(where: string[], params: unknown[], filter?: PowertrainFilter): void {
  if (!filter) return;
  const modelMatch = powertrainMatch('pt_model', filter);
  const trimMatch = powertrainMatch('pt_trim', filter);
  where.push(`(
    EXISTS (SELECT 1 FROM businesses pt_model WHERE pt_model.id = u.model_business_id AND ${modelMatch.sql})
    OR EXISTS (SELECT 1 FROM businesses pt_trim WHERE pt_trim.id = u.trim_business_id AND ${trimMatch.sql})
  )`);
  params.push(...modelMatch.params, ...trimMatch.params);
}

const SEARCH_SELECT = `SELECT u.id, u.slug, u.title, u.title_ar, u.unit_kind, u.status, u.vehicle_category,
    u.year, u.mileage_km, u.price_egp, u.price_currency, u.negotiable,
    u.seller_business_id,
    s.slug AS seller_slug, s.name AS seller_name, s.name_ar AS seller_name_ar,
    s.type_id AS seller_type,
    m.slug AS model_slug, m.custom_data AS model_custom_data,
    br.slug AS brand_slug, br.name AS brand_name, br.name_ar AS brand_name_ar, br.custom_data AS brand_custom_data
  FROM units u
  JOIN businesses s ON s.id = u.seller_business_id
  LEFT JOIN businesses m ON m.id = u.model_business_id
  LEFT JOIN businesses br ON br.id = m.parent_business_id`;

function buildWhere(opts: SearchOpts): { sql: string; params: unknown[] } {
  const w: string[] = ['u.published = 1', "u.status <> 'inactive'"];
  const p: unknown[] = [];
  if (opts.brand)   { w.push('br.slug = ?'); p.push(opts.brand); }
  if (opts.model)   { w.push('m.slug = ?');  p.push(opts.model); }
  if (opts.seller)  { w.push('s.slug = ?');  p.push(opts.seller); }
  if (opts.kind)    { w.push('u.unit_kind = ?'); p.push(opts.kind); }
  if (opts.category) { w.push('u.vehicle_category = ?'); p.push(opts.category); }
  addBodyAndSegmentFilters(w, p, 'm', opts);
  addBrandClassificationFilters(w, p, 'br', opts);
  if (opts.sellerType) { w.push('s.type_id = ?'); p.push(opts.sellerType); }
  addUnitPowertrainFilter(w, p, opts.powertrain);
  if (opts.yearFrom)   { w.push('u.year >= ?'); p.push(opts.yearFrom); }
  if (opts.yearTo)     { w.push('u.year <= ?'); p.push(opts.yearTo); }
  if (opts.priceFrom)  { w.push('u.price_egp >= ?'); p.push(opts.priceFrom); }
  if (opts.priceTo)    { w.push('u.price_egp <= ?'); p.push(opts.priceTo); }
  if (opts.mileageMax) { w.push('(u.mileage_km IS NULL OR u.mileage_km <= ?)'); p.push(opts.mileageMax); }
  if (opts.q) {
    const like = `%${opts.q.trim().toLowerCase()}%`;
    w.push(`(LOWER(u.title) LIKE ? OR LOWER(COALESCE(u.title_ar,'')) LIKE ?
            OR LOWER(s.name) LIKE ? OR LOWER(COALESCE(s.name_ar,'')) LIKE ?)`);
    p.push(like, like, like, like);
  }
  return { sql: `WHERE ${w.join(' AND ')}`, params: p };
}

function buildOrder(sort: SearchOpts['sort']): string {
  switch (sort) {
    case 'price_asc':   return '(u.price_egp IS NULL), u.price_egp ASC';
    case 'price_desc':  return 'u.price_egp DESC';
    case 'year_desc':   return '(u.year IS NULL), u.year DESC';
    case 'mileage_asc': return '(u.mileage_km IS NULL), u.mileage_km ASC';
    default:            return 'u.updated_at DESC';
  }
}

/** A catalog card: the strip card plus the brand/seller-type context a browser needs. */
export interface CatalogCard extends UnitCard {
  brandSlug: string | null;
  brandName: string | null;
  brandLogoUrl?: string | null;
  sellerType: string;
  vehicleCategory: string;
  bodyType?: string | null;
  segment?: string | null;
  powertrainType?: PowertrainFilter | null;
  marketStatus?: string | null;
  originRegion?: string | null;
  localAssembly?: boolean;
  warrantyYears?: number | null;
  trimCount?: number;
}

async function toCatalogCards(rows: SearchRow[], locale: SiteLocale): Promise<CatalogCard[]> {
  const ar = locale === 'ar';
  const photos = await heroPhotos(rows.map((r) => r.id));
  return rows.map((r) => {
    const mCustom = parseJson<Record<string, Record<string, unknown>>>(r.model_custom_data, {});
    const mIdentity = mCustom.sec_1_identity ?? {};
    const bIdentity = parseJson<Record<string, Record<string, unknown>>>(r.brand_custom_data, {}).sec_1_identity ?? {};
    return {
      id: r.id,
      sellerBusinessId: r.seller_business_id,
      slug: r.slug,
      title: ar ? (r.title_ar?.trim() || 'مركبة') : r.title,
      unitKind: r.unit_kind,
      status: r.status,
      year: r.year,
      mileageKm: r.mileage_km,
      priceEgp: r.price_egp,
      currency: r.price_currency,
      negotiable: r.negotiable === 1,
      sellerSlug: r.seller_slug,
      sellerName: locale === 'ar' ? (r.seller_name_ar?.trim() || 'المعرض') : r.seller_name,
      isShared: false,
      modelSlug: r.model_slug,
      imageUrl: photos.get(r.id) ?? null,
      href: unitPath(locale, r.seller_slug, r.slug),
      brandSlug: r.brand_slug,
      brandName: locale === 'ar' ? r.brand_name_ar?.trim() || r.brand_name : r.brand_name,
      brandLogoUrl: typeof bIdentity.logo_url === 'string' ? bIdentity.logo_url : null,
      sellerType: r.seller_type,
      vehicleCategory: r.vehicle_category,
      bodyType: typeof mIdentity.body_type === 'string' ? mIdentity.body_type : typeof mIdentity.category === 'string' ? mIdentity.category : null,
      segment: typeof mIdentity.segment === 'string' ? mIdentity.segment : null,
      powertrainType: detectPowertrainFromData(mCustom),
      marketStatus: typeof bIdentity.egypt_market_status === 'string' ? bIdentity.egypt_market_status : null,
      originRegion: typeof bIdentity.origin_region === 'string' ? bIdentity.origin_region : null,
      localAssembly: Boolean(bIdentity.local_assembly),
      warrantyYears: typeof mIdentity.warranty_years === 'number' ? mIdentity.warranty_years : null,
    };
  });
}

function searchOptsCacheKey(prefix: string, opts: SearchOpts): string {
  const entries = Object.entries(opts)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .sort(([a], [b]) => a.localeCompare(b));
  return `${prefix}:${JSON.stringify(entries)}`;
}

/** Search the public catalog. Cards + total count so a page can paginate. */
export async function searchUnits(opts: SearchOpts): Promise<{ cards: CatalogCard[]; total: number }> {
  return cachePublicRead(
    searchOptsCacheKey('catalog:units:v1', opts),
    opts.q?.trim() ? 120 : 300,
    () => searchUnitsUncached(opts),
  );
}

async function searchUnitsUncached(opts: SearchOpts): Promise<{ cards: CatalogCard[]; total: number }> {
  const { sql, params } = buildWhere(opts);
  const order = buildOrder(opts.sort);
  const limit = opts.limit ?? 24;
  const offset = opts.offset ?? 0;
  const [rows, count] = await Promise.all([
    query<SearchRow>(
      `${SEARCH_SELECT} ${sql} ORDER BY ${order}, u.title LIMIT ${Math.trunc(limit)} OFFSET ${Math.trunc(offset)}`,
      params,
    ),
    queryOne<{ n: number }>(
      `SELECT COUNT(*) AS n
         FROM units u
         JOIN businesses s ON s.id = u.seller_business_id
         LEFT JOIN businesses m ON m.id = u.model_business_id
         LEFT JOIN businesses br ON br.id = m.parent_business_id
         ${sql}`,
      params,
    ),
  ]);
  return { cards: await toCatalogCards(rows, opts.locale), total: count?.n ?? 0 };
}

/**
 * Facet values for the /cars filter UI. Only facets that actually exist on
 * published units appear; a brand with zero live stock does not tempt the
 * visitor into an empty page.
 */
export interface FacetModelOption {
  slug: string;
  name: string;
  brandSlug: string;
}

export interface Facets {
  brands: { slug: string; name: string }[];
  models: FacetModelOption[];
  kinds: string[];
  categories: string[];
  sellerTypes: string[];
  yearMin: number | null;
  yearMax: number | null;
  priceMin: number | null;
  priceMax: number | null;
}

export async function catalogFacets(locale: SiteLocale, powertrain?: PowertrainFilter): Promise<Facets> {
  return cachePublicRead(
    `catalog:facets:v2:${locale}:${powertrain ?? 'all'}`,
    300,
    () => catalogFacetsUncached(locale, powertrain),
  );
}

async function catalogFacetsUncached(locale: SiteLocale, powertrain?: PowertrainFilter): Promise<Facets> {
  const ar = locale === 'ar';
  const brandsPromise = powertrain
    ? (() => {
        const where = [
          "br.type_id = 'vehicle_brand'",
          "br.published = 1",
          "br.status = 'active'",
          "m.type_id = 'vehicle_model'",
          "m.published = 1",
        ];
        const params: unknown[] = [];
        addModelPowertrainFilter(where, params, 'm', powertrain);
        return query<{ slug: string; name: string; name_ar: string | null }>(
          `SELECT DISTINCT br.slug, br.name, br.name_ar
             FROM businesses br
             JOIN businesses m ON m.parent_business_id = br.id
            WHERE ${where.join(' AND ')}
            ORDER BY COALESCE(br.name_ar, br.name)`,
          params,
        );
      })()
    : query<{ slug: string; name: string; name_ar: string | null }>(
        `SELECT slug, name, name_ar
           FROM businesses
          WHERE type_id = 'vehicle_brand' AND published = 1 AND status = 'active'
          ORDER BY COALESCE(name_ar, name)`,
      );

  const modelsWhere = [
    "m.type_id = 'vehicle_model'",
    "m.published = 1",
    "m.slug NOT LIKE 'demo-%'",
    "br.published = 1",
    "br.status = 'active'",
  ];
  const modelsParams: unknown[] = [];
  if (powertrain) {
    addModelPowertrainFilter(modelsWhere, modelsParams, 'm', powertrain);
  }
  const modelsPromise = query<{ slug: string; name: string; name_ar: string | null; brand_slug: string }>(
    `SELECT m.slug, m.name, m.name_ar, br.slug AS brand_slug
       FROM businesses m
       JOIN businesses br ON br.id = m.parent_business_id
      WHERE ${modelsWhere.join(' AND ')}
      ORDER BY COALESCE(m.name_ar, m.name)
      LIMIT 400`,
    modelsParams,
  );

  const [brands, models, kinds, categories, sellerTypes, bounds] = await Promise.all([
    brandsPromise,
    modelsPromise,
    query<{ v: string }>(`SELECT DISTINCT unit_kind AS v FROM units WHERE published = 1 AND status <> 'inactive'`),
    query<{ v: string }>(`SELECT DISTINCT vehicle_category AS v FROM units WHERE published = 1 AND status <> 'inactive'`),
    query<{ v: string }>(
      `SELECT DISTINCT s.type_id AS v FROM units u JOIN businesses s ON s.id = u.seller_business_id
        WHERE u.published = 1 AND u.status <> 'inactive'`,
    ),
    queryOne<{ ymin: number | null; ymax: number | null; pmin: number | null; pmax: number | null }>(
      `SELECT MIN(year) AS ymin, MAX(year) AS ymax, MIN(price_egp) AS pmin, MAX(price_egp) AS pmax
         FROM units WHERE published = 1 AND status <> 'inactive'`,
    ),
  ]);
  return {
    brands: brands.map((b) => ({ slug: b.slug, name: ar ? (b.name_ar?.trim() || b.name) : b.name })),
    models: models.map((m) => ({
      slug: m.slug,
      name: ar ? (m.name_ar?.trim() || m.name) : m.name,
      brandSlug: m.brand_slug,
    })),
    kinds: kinds.length ? kinds.map((k) => k.v).filter(Boolean) : ['new', 'used'],
    categories: categories.map((k) => k.v).filter(Boolean),
    sellerTypes: sellerTypes.map((k) => k.v).filter(Boolean),
    yearMin: bounds?.ymin ?? 2018,
    yearMax: bounds?.ymax ?? 2026,
    priceMin: bounds?.pmin ?? null,
    priceMax: bounds?.pmax ?? null,
  };
}

export interface ModelSearchRow {
  id: string;
  slug: string;
  name: string;
  name_ar: string | null;
  custom_data: string | null;
  brand_slug: string;
  brand_name: string;
  brand_name_ar: string | null;
  brand_custom_data: string | null;
  min_price: number | null;
  trim_count: number;
}

export async function searchCatalogModels(opts: SearchOpts): Promise<{ cards: CatalogCard[]; total: number }> {
  return cachePublicRead(
    searchOptsCacheKey('catalog:models:v1', opts),
    opts.q?.trim() ? 120 : 300,
    () => searchCatalogModelsUncached(opts),
  );
}

async function searchCatalogModelsUncached(opts: SearchOpts): Promise<{ cards: CatalogCard[]; total: number }> {
  const ar = opts.locale === 'ar';
  const w: string[] = ["m.type_id = 'vehicle_model'", "m.published = 1"];
  const p: unknown[] = [];
  addModelPowertrainFilter(w, p, 'm', opts.powertrain);

  if (opts.brand) {
    w.push("br.slug = ?");
    p.push(opts.brand);
  }
  if (opts.model) {
    w.push("m.slug = ?");
    p.push(opts.model);
  }
  if (opts.category) {
    w.push("COALESCE(json_extract(m.custom_data, '$.sec_1_identity.vehicle_category'), 'car') = ?");
    p.push(opts.category);
  }
  addBodyAndSegmentFilters(w, p, 'm', opts);
  addBrandClassificationFilters(w, p, 'br', opts);
  if (opts.priceFrom) {
    w.push(`EXISTS (
      SELECT 1 FROM businesses t 
      WHERE t.parent_business_id = m.id AND t.type_id = 'vehicle_trim' AND t.published = 1
        AND CAST(json_extract(t.custom_data, '$.sec_listing_price.official_price_egp') AS INTEGER) >= ?
    )`);
    p.push(opts.priceFrom);
  }
  if (opts.priceTo) {
    w.push(`EXISTS (
      SELECT 1 FROM businesses t 
      WHERE t.parent_business_id = m.id AND t.type_id = 'vehicle_trim' AND t.published = 1
        AND CAST(json_extract(t.custom_data, '$.sec_listing_price.official_price_egp') AS INTEGER) <= ?
    )`);
    p.push(opts.priceTo);
  }
  if (opts.q) {
    const like = `%${opts.q.trim().toLowerCase()}%`;
    w.push(`(LOWER(m.name) LIKE ? OR LOWER(COALESCE(m.name_ar, '')) LIKE ? OR LOWER(br.name) LIKE ? OR LOWER(COALESCE(br.name_ar, '')) LIKE ?)`);
    p.push(like, like, like, like);
  }

  const whereClause = w.length ? `WHERE ${w.join(' AND ')}` : '';
  const limit = opts.limit ?? 24;
  const offset = opts.offset ?? 0;

  const countRow = await queryOne<{ n: number }>(
    `SELECT COUNT(*) AS n
       FROM businesses m
       JOIN businesses br ON br.id = m.parent_business_id
       ${whereClause}`,
    p,
  );
  const total = countRow?.n ?? 0;

  let order = 'COALESCE(br.name_ar, br.name) ASC, m.name ASC';
  if (opts.sort === 'price_asc') order = '(min_price IS NULL), min_price ASC';
  else if (opts.sort === 'price_desc') order = 'min_price DESC';

  const rows = await query<ModelSearchRow>(
    `SELECT 
       m.id,
       m.slug,
       m.name,
       m.name_ar,
       m.custom_data,
       br.slug AS brand_slug,
       br.name AS brand_name,
       br.name_ar AS brand_name_ar,
       br.custom_data AS brand_custom_data,
       (
         SELECT MIN(CAST(json_extract(t.custom_data, '$.sec_listing_price.official_price_egp') AS INTEGER))
         FROM businesses t
         WHERE t.parent_business_id = m.id AND t.type_id = 'vehicle_trim' AND t.published = 1
       ) AS min_price,
       (
         SELECT COUNT(*)
         FROM businesses t
         WHERE t.parent_business_id = m.id AND t.type_id = 'vehicle_trim' AND t.published = 1
       ) AS trim_count
     FROM businesses m
     JOIN businesses br ON br.id = m.parent_business_id
     ${whereClause}
     ORDER BY ${order}
     LIMIT ${Math.trunc(limit)} OFFSET ${Math.trunc(offset)}`,
    p,
  );

  // Check gallery photos for model businesses
  const modelIds = rows.map((r) => r.id);
  const photoMap = new Map<string, string>();
  if (modelIds.length) {
    const ph = modelIds.map(() => '?').join(',');
    const gRows = await query<{ business_id: string; url: string }>(
      `SELECT business_id, url FROM vendor_gallery
        WHERE business_id IN (${ph}) AND show_on_minisite = 1 AND approval_status = 'approved'
          AND (media_type IS NULL OR media_type = 'image')
          AND url IS NOT NULL AND url <> ''
        ORDER BY is_hero DESC, display_order`,
      modelIds,
    );
    for (const g of gRows) {
      if (!photoMap.has(g.business_id)) photoMap.set(g.business_id, g.url);
    }
  }

  const cards: CatalogCard[] = rows.map((r) => {
    const customData = parseJson<Record<string, Record<string, unknown>>>(r.custom_data, {});
    const mId = customData?.sec_1_identity ?? {};
    const bId = parseJson<Record<string, Record<string, unknown>>>(r.brand_custom_data, {}).sec_1_identity ?? {};
    const vehicleCategory = (mId.vehicle_category as string) || 'car';
    const bodyType = (mId.body_type as string) || (mId.category as string) || null;
    const brandName = ar ? (r.brand_name_ar?.trim() || r.brand_name) : r.brand_name;
    const modelName = ar ? (r.name_ar?.trim() || r.name) : r.name;
    const hasBrandPrefix =
      modelName.toLocaleLowerCase().startsWith(brandName.toLocaleLowerCase()) &&
      (modelName.length === brandName.length || /\s/.test(modelName[brandName.length]));
    const displayModelName = hasBrandPrefix ? modelName.slice(brandName.length).trim() : modelName;
    const title = displayModelName ? `${brandName} ${displayModelName}` : brandName;
    const photoUrl = photoMap.get(r.id) ?? null;

    return {
      id: r.id,
      sellerBusinessId: r.id,
      slug: r.slug,
      title,
      unitKind: 'new',
      status: 'available',
      year: typeof mId.year === 'number' ? mId.year : 2026,
      mileageKm: null,
      priceEgp: r.min_price ?? null,
      currency: 'EGP',
      negotiable: false,
      sellerSlug: r.brand_slug,
      sellerName: ar ? 'الوكيل والموزعون المعتمدون' : 'Authorized Network',
      isShared: false,
      modelSlug: r.slug,
      imageUrl: photoUrl,
      href: localePath(opts.locale, [r.slug]),
      brandSlug: r.brand_slug,
      brandName,
      brandLogoUrl: typeof bId.logo_url === 'string' ? bId.logo_url : null,
      sellerType: 'main_agency',
      vehicleCategory,
      bodyType,
      segment: typeof mId.segment === 'string' ? mId.segment : null,
      powertrainType: opts.powertrain ?? detectPowertrainFromData(customData),
      marketStatus: typeof bId.egypt_market_status === 'string' ? bId.egypt_market_status : null,
      originRegion: typeof bId.origin_region === 'string' ? bId.origin_region : null,
      localAssembly: Boolean(bId.local_assembly),
      warrantyYears: typeof mId.warranty_years === 'number' ? mId.warranty_years : null,
      trimCount: r.trim_count,
    };
  });

  return { cards, total };
}

export interface BrandSummary {
  slug: string;
  name: string;
  nameEn: string;
  nameAr: string | null;
  logoUrl: string | null;
  count: number;
  modelCount: number;
  origin: string | null;
  originRegion: string | null;
  marketStatus: string | null;
  entryYear: number | null;
  localAssembly: boolean;
  brandTier: string | null;
  hasElectrified: boolean;
}

/** The public brand directory. Lists all verified automotive makes with classification, origin, and stock. */
export async function listBrands(locale: SiteLocale): Promise<BrandSummary[]> {
  return cachePublicRead(`directory:brands:v2:${locale}`, 300, () => listBrandsUncached(locale));
}

async function listBrandsUncached(locale: SiteLocale): Promise<BrandSummary[]> {
  const ar = locale === 'ar';
  const rows = await query<{
    slug: string;
    name: string;
    name_ar: string | null;
    logo_url: string | null;
    custom_data: string | null;
    n: number;
    model_count: number;
    electrified_count: number;
  }>(
    `SELECT br.slug, br.name, br.name_ar, sp.logo_url, br.custom_data,
            COUNT(DISTINCT u.id) AS n,
            COUNT(DISTINCT m.id) AS model_count,
            COUNT(DISTINCT CASE
              WHEN LOWER(COALESCE(json_extract(m.custom_data, '$.sec_auto_specs.engine_type'), '') || ' ' || COALESCE(json_extract(m.custom_data, '$.sec_auto_specs.powertrain'), ''))
                   LIKE '%electric%'
                OR LOWER(COALESCE(json_extract(m.custom_data, '$.sec_auto_specs.engine_type'), '') || ' ' || COALESCE(json_extract(m.custom_data, '$.sec_auto_specs.powertrain'), ''))
                   LIKE '%phev%'
                OR LOWER(COALESCE(json_extract(m.custom_data, '$.sec_auto_specs.engine_type'), '') || ' ' || COALESCE(json_extract(m.custom_data, '$.sec_auto_specs.powertrain'), ''))
                   LIKE '%erev%'
                OR LOWER(COALESCE(json_extract(m.custom_data, '$.sec_auto_specs.engine_type'), '') || ' ' || COALESCE(json_extract(m.custom_data, '$.sec_auto_specs.powertrain'), ''))
                   LIKE '%hybrid%'
              THEN m.id END) AS electrified_count
       FROM businesses br
  LEFT JOIN site_profiles sp ON sp.target_type = 'business' AND sp.target_id = br.id
  LEFT JOIN businesses m ON m.parent_business_id = br.id AND m.type_id = ? AND m.published = 1
  LEFT JOIN units u ON u.model_business_id = m.id AND u.published = 1 AND u.status <> 'inactive'
      WHERE br.type_id = 'vehicle_brand' AND br.published = 1 AND br.status = 'active'
      GROUP BY br.id
      ORDER BY br.name ASC`,
    [SPEC_TYPE],
  );
  return rows.map((r) => {
    const parsed = parseJson<Record<string, Record<string, unknown>>>(r.custom_data, {});
    const idn = parsed.sec_1_identity ?? {};
    const fallbackLogo = r.logo_url || (typeof idn.logo_url === 'string' ? idn.logo_url : null);
    const origin = (idn.country_of_origin || idn.brand_origin || idn.origin || null) as string | null;
    return {
      slug: r.slug,
      name: ar ? (r.name_ar?.trim() || r.name) : r.name,
      nameEn: r.name,
      nameAr: r.name_ar,
      logoUrl: fallbackLogo,
      count: r.n,
      modelCount: r.model_count,
      origin,
      originRegion: typeof idn.origin_region === 'string' ? idn.origin_region : null,
      marketStatus: typeof idn.egypt_market_status === 'string' ? idn.egypt_market_status : null,
      entryYear: typeof idn.egypt_entry_year === 'number' ? idn.egypt_entry_year : null,
      localAssembly: Boolean(idn.local_assembly),
      brandTier: typeof idn.brand_tier === 'string' ? idn.brand_tier : null,
      hasElectrified: r.electrified_count > 0,
    };
  });
}

// ── offers: the model-level "starting from" ────────────────────────────────────
export interface PublicOffer {
  id: string;
  authority: string;
  sellerName: string;
  sellerNameAr: string | null;
  sellerSlug: string;
  trim: string;
  unitKind: string;
  priceFromEgp: number | null;
  priceToEgp: number | null;
  note: string | null;
  noteAr: string | null;
  updatedAt: string;
}

/**
 * Published offers for one model, ordered by authority rank so the agency list
 * reads first. This is what a model page and a unit page display side by side
 * with live asking prices.
 */
export async function listOffersForModel(modelBusinessId: string): Promise<PublicOffer[]> {
  const rows = await query<{
    id: string; authority: string; seller_name: string; seller_name_ar: string | null;
    seller_slug: string; trim: string; unit_kind: string;
    price_from_egp: number | null; price_to_egp: number | null;
    availability_note: string | null; availability_note_ar: string | null; updated_at: string;
  }>(
    `SELECT o.id, o.authority, o.trim, o.unit_kind, o.price_from_egp, o.price_to_egp,
            o.availability_note, o.availability_note_ar, o.updated_at,
            s.name AS seller_name, s.name_ar AS seller_name_ar, s.slug AS seller_slug
       FROM unit_offers o
       JOIN businesses s ON s.id = o.seller_business_id
      WHERE o.model_business_id = ? AND o.published = 1
      ORDER BY CASE o.authority
        WHEN 'agency_official' THEN 0
        WHEN 'distributor' THEN 1
        WHEN 'dealer' THEN 2
        ELSE 3 END, o.price_from_egp ASC NULLS LAST`,
    [modelBusinessId],
  );
  return rows.map((r) => ({
    id: r.id, authority: r.authority, sellerName: r.seller_name, sellerNameAr: r.seller_name_ar,
    sellerSlug: r.seller_slug, trim: r.trim, unitKind: r.unit_kind,
    priceFromEgp: r.price_from_egp, priceToEgp: r.price_to_egp,
    note: r.availability_note, noteAr: r.availability_note_ar, updatedAt: r.updated_at,
  }));
}

/** All offers a seller has published across every model. For the admin screen. */
export async function listOffersBySeller(sellerBusinessId: string): Promise<({
  id: string; model_name: string; model_name_ar: string | null; model_slug: string;
  authority: string; trim: string; unit_kind: string;
  price_from_egp: number | null; price_to_egp: number | null; published: number; updated_at: string;
})[]> {
  return query(
    `SELECT o.id, o.authority, o.trim, o.unit_kind, o.price_from_egp, o.price_to_egp,
            o.published, o.updated_at,
            m.name AS model_name, m.name_ar AS model_name_ar, m.slug AS model_slug
       FROM unit_offers o
       JOIN businesses m ON m.id = o.model_business_id
      WHERE o.seller_business_id = ?
      ORDER BY o.published DESC, o.updated_at DESC`,
    [sellerBusinessId],
  );
}

/**
 * Catalog Brands Search — groups vehicle models under their respective brand mark.
 * Returns each brand with its models (official photos, starting price, trims) to render as a Mini-Carousel.
 */
export async function searchCatalogBrands(opts: SearchOpts): Promise<{ brands: BrandCardData[]; total: number }> {
  return cachePublicRead(
    searchOptsCacheKey('catalog:brands:v1', opts),
    opts.q?.trim() ? 120 : 300,
    () => searchCatalogBrandsUncached(opts),
  );
}

async function searchCatalogBrandsUncached(opts: SearchOpts): Promise<{ brands: BrandCardData[]; total: number }> {
  const ar = opts.locale === 'ar';
  const brandW: string[] = [
    "br.type_id = 'vehicle_brand'",
    "br.published = 1",
    "br.slug NOT LIKE 'demo-%'",
  ];
  const brandP: unknown[] = [];

  const modelW: string[] = [
    "m.parent_business_id = br.id",
    "m.type_id = 'vehicle_model'",
    "m.published = 1",
  ];
  const modelP: unknown[] = [];
  addModelPowertrainFilter(modelW, modelP, 'm', opts.powertrain);

  if (opts.brand) {
    brandW.push("br.slug = ?");
    brandP.push(opts.brand);
  }
  addBrandClassificationFilters(brandW, brandP, 'br', opts);

  if (opts.category) {
    modelW.push("COALESCE(json_extract(m.custom_data, '$.sec_1_identity.vehicle_category'), 'car') = ?");
    modelP.push(opts.category);
  }
  addBodyAndSegmentFilters(modelW, modelP, 'm', opts);

  if (opts.priceFrom) {
    modelW.push(`EXISTS (
      SELECT 1 FROM businesses t 
      WHERE t.parent_business_id = m.id AND t.type_id = 'vehicle_trim' AND t.published = 1
        AND CAST(json_extract(t.custom_data, '$.sec_listing_price.official_price_egp') AS INTEGER) >= ?
    )`);
    modelP.push(opts.priceFrom);
  }

  if (opts.priceTo) {
    modelW.push(`EXISTS (
      SELECT 1 FROM businesses t 
      WHERE t.parent_business_id = m.id AND t.type_id = 'vehicle_trim' AND t.published = 1
        AND CAST(json_extract(t.custom_data, '$.sec_listing_price.official_price_egp') AS INTEGER) <= ?
    )`);
    modelP.push(opts.priceTo);
  }

  if (opts.q) {
    const like = `%${opts.q.trim().toLowerCase()}%`;
    brandW.push(`(
      LOWER(br.name) LIKE ? OR LOWER(COALESCE(br.name_ar, '')) LIKE ?
      OR EXISTS (
        SELECT 1 FROM businesses m
        WHERE m.parent_business_id = br.id AND m.type_id = 'vehicle_model' AND m.published = 1
          AND (LOWER(m.name) LIKE ? OR LOWER(COALESCE(m.name_ar, '')) LIKE ?)
      )
    )`);
    brandP.push(like, like, like, like);
  }

  // Brand must have at least one model meeting model criteria
  brandW.push(`EXISTS (
    SELECT 1 FROM businesses m
    WHERE ${modelW.join(' AND ')}
  )`);
  brandP.push(...modelP);

  const brandWhereClause = brandW.length ? `WHERE ${brandW.join(' AND ')}` : '';
  const limit = opts.limit ?? 24;
  const offset = opts.offset ?? 0;

  const countRow = await queryOne<{ n: number }>(
    `SELECT COUNT(*) AS n FROM businesses br ${brandWhereClause}`,
    brandP,
  );
  const total = countRow?.n ?? 0;

  let order = '(SELECT COUNT(*) FROM businesses m WHERE m.parent_business_id = br.id AND m.type_id = \'vehicle_model\' AND m.published = 1) DESC, br.name ASC';
  if (opts.sort === 'price_asc') {
    order = `(SELECT MIN(CAST(json_extract(t.custom_data, '$.sec_listing_price.official_price_egp') AS INTEGER)) FROM businesses m JOIN businesses t ON t.parent_business_id = m.id WHERE m.parent_business_id = br.id AND m.type_id = 'vehicle_model' AND m.published = 1 AND t.type_id = 'vehicle_trim' AND t.published = 1) ASC`;
  } else if (opts.sort === 'price_desc') {
    order = `(SELECT MAX(CAST(json_extract(t.custom_data, '$.sec_listing_price.official_price_egp') AS INTEGER)) FROM businesses m JOIN businesses t ON t.parent_business_id = m.id WHERE m.parent_business_id = br.id AND m.type_id = 'vehicle_model' AND m.published = 1 AND t.type_id = 'vehicle_trim' AND t.published = 1) DESC`;
  }

  const brandRows = await query<{
    id: string;
    slug: string;
    name: string;
    name_ar: string | null;
    custom_data: string | null;
  }>(
    `SELECT br.id, br.slug, br.name, br.name_ar, br.custom_data
     FROM businesses br
     ${brandWhereClause}
     ORDER BY ${order}
     LIMIT ${Math.trunc(limit)} OFFSET ${Math.trunc(offset)}`,
    brandP,
  );

  if (!brandRows.length) {
    return { brands: [], total };
  }

  const brandIds = brandRows.map((b) => b.id);
  const brandPh = brandIds.map(() => '?').join(',');

  const activeModelW = [
    `m.parent_business_id IN (${brandPh})`,
    "m.type_id = 'vehicle_model'",
    "m.published = 1",
  ];
  const activeModelP: unknown[] = [...brandIds];
  addModelPowertrainFilter(activeModelW, activeModelP, 'm', opts.powertrain);

  if (opts.category) {
    activeModelW.push("COALESCE(json_extract(m.custom_data, '$.sec_1_identity.vehicle_category'), 'car') = ?");
    activeModelP.push(opts.category);
  }
  addBodyAndSegmentFilters(activeModelW, activeModelP, 'm', opts);
  if (opts.priceFrom) {
    activeModelW.push(`EXISTS (
      SELECT 1 FROM businesses t 
      WHERE t.parent_business_id = m.id AND t.type_id = 'vehicle_trim' AND t.published = 1
        AND CAST(json_extract(t.custom_data, '$.sec_listing_price.official_price_egp') AS INTEGER) >= ?
    )`);
    activeModelP.push(opts.priceFrom);
  }
  if (opts.priceTo) {
    activeModelW.push(`EXISTS (
      SELECT 1 FROM businesses t 
      WHERE t.parent_business_id = m.id AND t.type_id = 'vehicle_trim' AND t.published = 1
        AND CAST(json_extract(t.custom_data, '$.sec_listing_price.official_price_egp') AS INTEGER) <= ?
    )`);
    activeModelP.push(opts.priceTo);
  }

  const modelRows = await query<{
    id: string;
    parent_business_id: string;
    slug: string;
    name: string;
    name_ar: string | null;
    min_price: number | null;
  }>(
    `SELECT 
       m.id,
       m.parent_business_id,
       m.slug,
       m.name,
       m.name_ar,
       (
         SELECT MIN(CAST(json_extract(t.custom_data, '$.sec_listing_price.official_price_egp') AS INTEGER))
         FROM businesses t
         WHERE t.parent_business_id = m.id AND t.type_id = 'vehicle_trim' AND t.published = 1
       ) AS min_price
     FROM businesses m
     WHERE ${activeModelW.join(' AND ')}
     ORDER BY m.name ASC`,
    activeModelP,
  );

  const allModelIds = modelRows.map((m) => m.id);
  const photoMap = new Map<string, string>();
  const CHUNK_SIZE = 50;
  for (let i = 0; i < allModelIds.length; i += CHUNK_SIZE) {
    const chunk = allModelIds.slice(i, i + CHUNK_SIZE);
    const ph = chunk.map(() => '?').join(',');
    const gRows = await query<{ business_id: string; url: string }>(
      `SELECT business_id, url FROM vendor_gallery
        WHERE business_id IN (${ph}) AND show_on_minisite = 1 AND approval_status = 'approved'
          AND (media_type IS NULL OR media_type = 'image')
          AND url IS NOT NULL AND url <> ''
        ORDER BY is_hero DESC, display_order ASC`,
      chunk,
    );
    for (const g of gRows) {
      if (!photoMap.has(g.business_id)) photoMap.set(g.business_id, g.url);
    }
  }

  const modelsByBrand = new Map<string, BrandModelSlide[]>();
  for (const m of modelRows) {
    const list = modelsByBrand.get(m.parent_business_id) || [];
    list.push({
      id: m.id,
      slug: m.slug,
      name: ar ? (m.name_ar?.trim() || m.name) : m.name,
      nameAr: m.name_ar,
      photoUrl: photoMap.get(m.id) || null,
      minPrice: m.min_price || null,
      href: localePath(opts.locale, [m.slug]),
    });
    modelsByBrand.set(m.parent_business_id, list);
  }

  const brands: BrandCardData[] = brandRows.map((b) => {
    const bId = parseJson<Record<string, Record<string, unknown>>>(b.custom_data, {}).sec_1_identity ?? {};
    return {
      id: b.id,
      slug: b.slug,
      name: b.name,
      nameAr: b.name_ar,
      logoUrl: typeof bId.logo_url === 'string' ? bId.logo_url : null,
      origin: (bId.country_of_origin || bId.brand_origin || bId.origin || null) as string | null,
      originRegion: typeof bId.origin_region === 'string' ? bId.origin_region : null,
      marketStatus: typeof bId.egypt_market_status === 'string' ? bId.egypt_market_status : null,
      entryYear: typeof bId.egypt_entry_year === 'number' ? bId.egypt_entry_year : null,
      localAssembly: Boolean(bId.local_assembly),
      brandTier: typeof bId.brand_tier === 'string' ? bId.brand_tier : null,
      models: modelsByBrand.get(b.id) || [],
      href: localePath(opts.locale, [b.slug]),
    };
  });

  return { brands, total };
}
