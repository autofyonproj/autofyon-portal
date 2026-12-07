'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { SiteLocale } from '@/lib/site-locale';
import type { FacetModelOption } from '@/lib/units';
import {
  BODY_TYPES,
  EGYPT_MARKET_STATUSES,
  ORIGIN_REGIONS,
  VEHICLE_CATEGORIES,
  VEHICLE_SEGMENTS,
  bodyTypeLabel,
  egyptMarketStatusLabel,
  originRegionLabel,
  vehicleCategoryLabel,
} from '@/lib/unit-terms';
import { IconSearch } from '@/components/icons';

export interface CatalogFilterState {
  tab: 'models' | 'units';
  brand: string;
  model: string;
  powertrain: string;
  body_type: string;
  category: string;
  segment: string;
  market_status: string;
  origin_region: string;
  local_assembly: string;
  kind: string;
  seller_type: string;
  price_from: string;
  price_to: string;
  year_from: string;
  year_to: string;
  q: string;
  sort: string;
}

interface Props {
  locale: SiteLocale;
  listingPath: string;
  isElectrified: boolean;
  evType: string;
  initial: CatalogFilterState;
  brands: { slug: string; name: string }[];
  models: FacetModelOption[];
  kinds: string[];
  sellerTypes: string[];
}

interface PowertrainChip {
  id: string;
  icon: string;
  labelAr: string;
  labelEn: string;
  subAr: string;
  subEn: string;
}

const POWERTRAIN_CHIPS: PowertrainChip[] = [
  { id: '', icon: '✦', labelAr: 'كل أنواع الوقود', labelEn: 'All Fuels', subAr: 'الجميع', subEn: 'All' },
  { id: 'petrol', icon: '⛽', labelAr: 'بنزين', labelEn: 'Petrol', subAr: 'Gasoline', subEn: 'Gasoline' },
  { id: 'electric', icon: '⚡', labelAr: 'كهربائي بالكامل', labelEn: 'Electric', subAr: 'BEV', subEn: 'BEV' },
  { id: 'erev', icon: '🔋', labelAr: 'مدى ممتد', labelEn: 'Range Extender', subAr: 'EREV', subEn: 'EREV' },
  { id: 'plug_in_hybrid', icon: '🔌', labelAr: 'هجين قابل للشحن', labelEn: 'Plug-in Hybrid', subAr: 'PHEV', subEn: 'PHEV' },
  { id: 'hybrid', icon: '♻️', labelAr: 'هجين', labelEn: 'Hybrid', subAr: 'HEV', subEn: 'HEV' },
  { id: 'mild_hybrid', icon: '⚙️', labelAr: 'هجين خفيف', labelEn: 'Mild Hybrid', subAr: 'MHEV', subEn: 'MHEV' },
  { id: 'diesel', icon: '🛢️', labelAr: 'ديزل', labelEn: 'Diesel', subAr: 'Diesel', subEn: 'Diesel' },
  { id: 'lpg_cng', icon: '🌿', labelAr: 'غاز طبيعي', labelEn: 'CNG / LPG', subAr: 'Dual-Fuel', subEn: 'CNG' },
];

const QUICK_BODY_TYPES = ['SUV', 'Crossover', 'Sedan', 'Hatchback', 'Coupe', 'MPV', 'Pickup'] as const;

const BUDGET_PRESETS = [
  { id: 'u1m', labelAr: 'أقل من 1 مليون', labelEn: 'Under 1M EGP', from: '', to: '1000000' },
  { id: '1to2', labelAr: '1 – 2 مليون', labelEn: '1M – 2M EGP', from: '1000000', to: '2000000' },
  { id: '2to35', labelAr: '2 – 3.5 مليون', labelEn: '2M – 3.5M EGP', from: '2000000', to: '3500000' },
  { id: '35p', labelAr: '+3.5 مليون', labelEn: '3.5M+ EGP', from: '3500000', to: '' },
] as const;

export default function CatalogSearchEngine({
  locale,
  listingPath,
  isElectrified,
  evType,
  initial,
  brands,
  models,
  kinds,
  sellerTypes,
}: Props) {
  const router = useRouter();
  const isAr = locale === 'ar';
  const [isPending, startTransition] = useTransition();
  const [filters, setFilters] = useState<CatalogFilterState>(initial);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(
    Boolean(
      initial.category ||
      initial.segment ||
      initial.origin_region ||
      initial.kind ||
      initial.seller_type ||
      initial.price_from ||
      initial.price_to ||
      initial.year_from ||
      initial.year_to ||
      (initial.sort && initial.sort !== 'recent'),
    ),
  );

  // Cascade model dropdown cleanly to the selected brand (or all models if no brand chosen)
  const visibleModels = useMemo(() => {
    if (!filters.brand) return models;
    return models.filter((m) => m.brandSlug === filters.brand);
  }, [models, filters.brand]);

  const navigateWith = (next: CatalogFilterState) => {
    setFilters(next);
    const params = new URLSearchParams();
    if (next.tab && next.tab !== 'models') params.set('tab', next.tab);
    if (isElectrified && evType) params.set('ev_type', evType);

    const keys: (keyof CatalogFilterState)[] = [
      'brand',
      'model',
      'powertrain',
      'body_type',
      'category',
      'segment',
      'market_status',
      'origin_region',
      'local_assembly',
      'kind',
      'seller_type',
      'price_from',
      'price_to',
      'year_from',
      'year_to',
      'q',
    ];
    for (const key of keys) {
      if (isElectrified && key === 'powertrain') continue;
      const val = next[key]?.trim();
      if (val) params.set(key, val);
    }
    if (next.sort && next.sort !== 'recent') params.set('sort', next.sort);
    const qStr = params.toString();
    const target = qStr ? `${listingPath}?${qStr}` : listingPath;
    startTransition(() => {
      router.push(target);
    });
  };

  const patchAndGo = (patch: Partial<CatalogFilterState>) => {
    const merged: CatalogFilterState = { ...filters, ...patch };
    if (patch.brand !== undefined && patch.brand !== filters.brand) {
      const stillValid = models.some((m) => m.brandSlug === patch.brand && m.slug === merged.model);
      if (!stillValid) merged.model = '';
    }
    navigateWith(merged);
  };

  const clearAll = () => {
    const empty: CatalogFilterState = {
      tab: filters.tab,
      brand: '',
      model: '',
      powertrain: isElectrified ? filters.powertrain : '',
      body_type: '',
      category: '',
      segment: '',
      market_status: '',
      origin_region: '',
      local_assembly: '',
      kind: '',
      seller_type: '',
      price_from: '',
      price_to: '',
      year_from: '',
      year_to: '',
      q: '',
      sort: 'recent',
    };
    navigateWith(empty);
  };

  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (filters.q) {
    activeChips.push({
      key: 'q',
      label: `${isAr ? 'بحث:' : 'Search:'} "${filters.q}"`,
      clear: () => patchAndGo({ q: '' }),
    });
  }
  if (filters.brand) {
    const bName = brands.find((b) => b.slug === filters.brand)?.name ?? filters.brand;
    activeChips.push({
      key: 'brand',
      label: `${isAr ? 'الماركة:' : 'Brand:'} ${bName}`,
      clear: () => patchAndGo({ brand: '', model: '' }),
    });
  }
  if (filters.model) {
    const mName = models.find((m) => m.slug === filters.model)?.name ?? filters.model;
    activeChips.push({
      key: 'model',
      label: `${isAr ? 'الموديل:' : 'Model:'} ${mName}`,
      clear: () => patchAndGo({ model: '' }),
    });
  }
  if (!isElectrified && filters.powertrain) {
    const pt = POWERTRAIN_CHIPS.find((c) => c.id === filters.powertrain);
    activeChips.push({
      key: 'powertrain',
      label: `${isAr ? 'الوقود:' : 'Fuel:'} ${pt ? (isAr ? pt.labelAr : pt.labelEn) : filters.powertrain}`,
      clear: () => patchAndGo({ powertrain: '' }),
    });
  }
  if (filters.body_type) {
    activeChips.push({
      key: 'body_type',
      label: bodyTypeLabel(filters.body_type, isAr),
      clear: () => patchAndGo({ body_type: '' }),
    });
  }
  if (filters.origin_region) {
    activeChips.push({
      key: 'origin_region',
      label: `${isAr ? 'المنشأ:' : 'Origin:'} ${originRegionLabel(filters.origin_region, isAr)}`,
      clear: () => patchAndGo({ origin_region: '' }),
    });
  }
  if (filters.market_status) {
    activeChips.push({
      key: 'market_status',
      label: filters.market_status.includes(',')
        ? (isAr ? 'علامات جديدة ومنافسة' : 'New & Competing Brands')
        : egyptMarketStatusLabel(filters.market_status, isAr),
      clear: () => patchAndGo({ market_status: '' }),
    });
  }
  if (filters.local_assembly === '1') {
    activeChips.push({
      key: 'local_assembly',
      label: isAr ? 'تجميع محلي CKD' : 'Local Assembly CKD',
      clear: () => patchAndGo({ local_assembly: '' }),
    });
  }
  if (filters.price_from || filters.price_to) {
    const fromTxt = filters.price_from ? Number(filters.price_from).toLocaleString() : '0';
    const toTxt = filters.price_to ? Number(filters.price_to).toLocaleString() : '∞';
    activeChips.push({
      key: 'price',
      label: `${isAr ? 'السعر:' : 'Price:'} ${fromTxt} – ${toTxt}`,
      clear: () => patchAndGo({ price_from: '', price_to: '' }),
    });
  }

  const advCount = [
    filters.category,
    filters.segment,
    filters.origin_region,
    filters.kind,
    filters.seller_type,
    filters.price_from || filters.price_to ? 'price' : '',
    filters.year_from || filters.year_to ? 'year' : '',
    filters.sort && filters.sort !== 'recent' ? filters.sort : '',
  ].filter(Boolean).length;

  return (
    <section
      aria-label={isAr ? 'محرك البحث والتصنيف المتقدم للسيارات' : 'Advanced Vehicle Search and Classification Engine'}
      className="relative rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] backdrop-blur-xl p-4 sm:p-5 shadow-xl space-y-4"
    >
      {/* Top Progress Pulse during navigation */}
      {isPending && (
        <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden rounded-t-2xl">
          <div className="h-full w-1/2 animate-pulse bg-gradient-to-r from-[#c4a265] via-[#dfbe7e] to-[#c4a265]" />
        </div>
      )}

      {/* Row 1: Primary Search + Brand -> Model Cascade */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigateWith(filters);
        }}
        className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-stretch"
      >
        {/* Free-text query */}
        <div className="md:col-span-5 relative flex items-center">
          <span className={`absolute pointer-events-none text-[var(--ink-soft)] ${isAr ? 'right-3.5' : 'left-3.5'}`}>
            <IconSearch size={16} />
          </span>
          <input
            type="search"
            value={filters.q}
            onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
            placeholder={
              isAr
                ? 'ابحث بالماركة أو الموديل أو نوع الوقود (مثال: BYD, Zeekr, Corolla)...'
                : 'Search brand, model, or fuel (e.g. BYD, Zeekr, Corolla, EREV)...'
            }
            className={`catalog-input !min-h-[46px] !rounded-xl ${isAr ? '!pr-10 !pl-3' : '!pl-10 !pr-3'}`}
          />
        </div>

        {/* Cascaded Brand Selector */}
        <div className="md:col-span-3">
          <select
            aria-label={isAr ? 'الماركة' : 'Brand'}
            value={filters.brand}
            onChange={(e) => patchAndGo({ brand: e.target.value, model: '' })}
            className="catalog-input !min-h-[46px] !rounded-xl font-semibold cursor-pointer"
          >
            <option value="">{isAr ? `كل الماركات (${brands.length})` : `All Brands (${brands.length})`}</option>
            {brands.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        {/* Cascaded Model Selector (Scoped cleanly to chosen Brand!) */}
        <div className="md:col-span-2">
          <select
            aria-label={isAr ? 'الموديل' : 'Model'}
            value={filters.model}
            onChange={(e) => patchAndGo({ model: e.target.value })}
            disabled={visibleModels.length === 0}
            className="catalog-input !min-h-[46px] !rounded-xl font-semibold cursor-pointer disabled:opacity-50"
          >
            <option value="">
              {filters.brand
                ? (isAr ? `كل موديلات الماركة (${visibleModels.length})` : `All Brand Models (${visibleModels.length})`)
                : (isAr ? `كل الموديلات (${visibleModels.length})` : `All Models (${visibleModels.length})`)}
            </option>
            {visibleModels.map((m) => (
              <option key={`${m.brandSlug}-${m.slug}`} value={m.slug}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {/* Primary Search CTA + Advanced Drawer Toggle */}
        <div className="md:col-span-2 flex gap-2">
          <button
            type="submit"
            className="flex-1 min-h-[46px] rounded-xl bg-gradient-to-r from-[#dfbe7e] to-[#c4a265] px-4 text-xs font-black text-[#120f08] shadow-md hover:brightness-110 transition cursor-pointer"
          >
            {isAr ? 'بحث' : 'Search'}
          </button>
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            aria-expanded={showAdvanced}
            className={`min-h-[46px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
              showAdvanced || advCount > 0
                ? 'border-[#c4a265] bg-[#c4a265]/15 text-[var(--gold-deep)]'
                : 'border-[var(--line)] bg-[var(--surface-input)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
            }`}
            title={isAr ? 'فلاتر متقدمة' : 'Advanced Filters'}
          >
            <span>⚙️</span>
            {advCount > 0 && (
              <span className="rounded-full bg-[#c4a265] px-1.5 py-0.5 text-[10px] font-black text-[#120f08]">
                {advCount}
              </span>
            )}
          </button>
        </div>
      </form>

      {/* Row 2: Dedicated Fuel & Powertrain Classification Bar (ALWAYS visible) */}
      {!isElectrified && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-[var(--ink-soft)]">
            <span>{isAr ? 'تصنيف منظومة الدفع ونوع الوقود:' : 'Classify by Fuel & Powertrain Architecture:'}</span>
            <Link
              href={isAr ? '/electric-cars' : '/en/electric-cars'}
              className="text-[var(--gold-deep)] hover:underline"
            >
              {isAr ? 'مركز السيارات الكهربائية ⚡ ←' : 'EV & Hybrid Hub ⚡ →'}
            </Link>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {POWERTRAIN_CHIPS.map((chip) => {
              const active = filters.powertrain === chip.id;
              return (
                <button
                  key={chip.id || 'all'}
                  type="button"
                  onClick={() => patchAndGo({ powertrain: chip.id })}
                  className={`flex-shrink-0 inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'border-[#c4a265] bg-gradient-to-r from-[#c4a265]/25 to-[#c4a265]/10 text-[var(--ink)] dark:text-white shadow-sm'
                      : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-soft)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]'
                  }`}
                >
                  <span aria-hidden="true">{chip.icon}</span>
                  <span>{isAr ? chip.labelAr : chip.labelEn}</span>
                  {chip.id && (
                    <span className="rounded bg-black/10 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider opacity-80">
                      {isAr ? chip.subAr : chip.subEn}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Row 3: Body Style & Egypt Market Presence Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => patchAndGo({ body_type: '', market_status: '', local_assembly: '' })}
          className={`flex-shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
            !filters.body_type && !filters.market_status && filters.local_assembly !== '1'
              ? 'border-[#c4a265] bg-[#c4a265] text-[#17140e]'
              : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
          }`}
        >
          {isAr ? 'كل الهياكل' : 'All Body Styles'}
        </button>
        {QUICK_BODY_TYPES.map((bt) => {
          const active = filters.body_type.toLowerCase() === bt.toLowerCase();
          return (
            <button
              key={bt}
              type="button"
              onClick={() => patchAndGo({ body_type: active ? '' : bt })}
              className={`flex-shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                active
                  ? 'border-[#c4a265] bg-[#c4a265] text-[#17140e]'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
              }`}
            >
              {bodyTypeLabel(bt, isAr)}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() =>
            patchAndGo({
              market_status:
                filters.market_status === 'new_entrant,competing_challenger'
                  ? ''
                  : 'new_entrant,competing_challenger',
            })
          }
          className={`flex-shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
            filters.market_status === 'new_entrant,competing_challenger'
              ? 'border-[#c4a265] bg-[#c4a265] text-[#17140e]'
              : 'border-[var(--line)] bg-[var(--surface)] text-[var(--gold-deep)] hover:border-[var(--gold)]'
          }`}
        >
          {isAr ? '✨ علامات جديدة ومنافسة' : '✨ New & Competing'}
        </button>
        <button
          type="button"
          onClick={() => patchAndGo({ local_assembly: filters.local_assembly === '1' ? '' : '1' })}
          className={`flex-shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
            filters.local_assembly === '1'
              ? 'border-[#c4a265] bg-[#c4a265] text-[#17140e]'
              : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
          }`}
        >
          {isAr ? '🏭 تجميع محلي CKD' : '🏭 Local CKD'}
        </button>
      </div>

      {/* Collapsible Pro Multi-Facet Filter Grid */}
      {showAdvanced && (
        <div className="pt-3 border-t border-[var(--line)] space-y-4">
          {/* Quick Budget Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-[var(--ink-soft)]">
              {isAr ? 'شريحة الميزانية:' : 'Budget Tier:'}
            </span>
            {BUDGET_PRESETS.map((b) => {
              const active = filters.price_from === b.from && filters.price_to === b.to;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() =>
                    patchAndGo({
                      price_from: active ? '' : b.from,
                      price_to: active ? '' : b.to,
                    })
                  }
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                    active
                      ? 'border-[#c4a265] bg-[#c4a265]/20 text-[var(--gold-deep)]'
                      : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
                  }`}
                >
                  {isAr ? b.labelAr : b.labelEn}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="catalog-label">{isAr ? 'نمط الهيكل الكامل' : 'Body Style'}</label>
              <select
                value={filters.body_type}
                onChange={(e) => patchAndGo({ body_type: e.target.value })}
                className="catalog-input"
              >
                <option value="">{isAr ? 'كل الأنماط' : 'All Styles'}</option>
                {BODY_TYPES.map((bt) => (
                  <option key={bt} value={bt}>
                    {bodyTypeLabel(bt, isAr)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="catalog-label">{isAr ? 'منطقة المنشأ' : 'Origin Region'}</label>
              <select
                value={filters.origin_region}
                onChange={(e) => patchAndGo({ origin_region: e.target.value })}
                className="catalog-input"
              >
                <option value="">{isAr ? 'كل المناشئ' : 'All Origins'}</option>
                {ORIGIN_REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {originRegionLabel(r, isAr)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="catalog-label">{isAr ? 'نوع المركبة' : 'Category'}</label>
              <select
                value={filters.category}
                onChange={(e) => patchAndGo({ category: e.target.value })}
                className="catalog-input"
              >
                <option value="">{isAr ? 'كل المركبات' : 'All Categories'}</option>
                {VEHICLE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {vehicleCategoryLabel(c, isAr)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="catalog-label">{isAr ? 'الشريحة' : 'Segment'}</label>
              <select
                value={filters.segment}
                onChange={(e) => patchAndGo({ segment: e.target.value })}
                className="catalog-input"
              >
                <option value="">{isAr ? 'كل الشرائح' : 'All Segments'}</option>
                {VEHICLE_SEGMENTS.map((seg) => (
                  <option key={seg} value={seg}>
                    {seg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="catalog-label">{isAr ? 'حالة العلامة' : 'Market Presence'}</label>
              <select
                value={filters.market_status}
                onChange={(e) => patchAndGo({ market_status: e.target.value })}
                className="catalog-input"
              >
                <option value="">{isAr ? 'الكل' : 'All'}</option>
                <option value="new_entrant,competing_challenger">
                  {isAr ? 'علامات جديدة ومنافسة' : 'New & Competing'}
                </option>
                {EGYPT_MARKET_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {egyptMarketStatusLabel(st, isAr)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="catalog-label">{isAr ? 'نطاق السعر (ج.م)' : 'Price Range (EGP)'}</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  placeholder={isAr ? 'من' : 'Min'}
                  value={filters.price_from}
                  onChange={(e) => setFilters((prev) => ({ ...prev, price_from: e.target.value }))}
                  className="catalog-input"
                />
                <input
                  type="number"
                  placeholder={isAr ? 'إلى' : 'Max'}
                  value={filters.price_to}
                  onChange={(e) => setFilters((prev) => ({ ...prev, price_to: e.target.value }))}
                  className="catalog-input"
                />
              </div>
            </div>

            <div>
              <label className="catalog-label">{isAr ? 'الترتيب' : 'Sort By'}</label>
              <select
                value={filters.sort}
                onChange={(e) => patchAndGo({ sort: e.target.value })}
                className="catalog-input"
              >
                <option value="recent">{isAr ? 'الأحدث والأكثر تداولاً' : 'Most Recent'}</option>
                <option value="price_asc">{isAr ? 'السعر: من الأقل للأعلى' : 'Price: Low to High'}</option>
                <option value="price_desc">{isAr ? 'السعر: من الأعلى للأقل' : 'Price: High to Low'}</option>
                <option value="year_desc">{isAr ? 'سنة الصنع الأحدث' : 'Newest Year'}</option>
              </select>
            </div>

            {filters.tab === 'units' && (
              <>
                <div>
                  <label className="catalog-label">{isAr ? 'الحالة' : 'Condition'}</label>
                  <select
                    value={filters.kind}
                    onChange={(e) => patchAndGo({ kind: e.target.value })}
                    className="catalog-input"
                  >
                    <option value="">{isAr ? 'الكل' : 'All'}</option>
                    {kinds.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="catalog-label">{isAr ? 'نوع البائع' : 'Seller Type'}</label>
                  <select
                    value={filters.seller_type}
                    onChange={(e) => patchAndGo({ seller_type: e.target.value })}
                    className="catalog-input"
                  >
                    <option value="">{isAr ? 'الكل' : 'All'}</option>
                    {sellerTypes.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => navigateWith(filters)}
              className="catalog-submit"
            >
              {isAr ? 'تطبيق الفلاتر المحددة' : 'Apply Custom Filters'}
            </button>
            <button type="button" onClick={clearAll} className="catalog-clear cursor-pointer">
              {isAr ? 'مسح الكل' : 'Reset All'}
            </button>
          </div>
        </div>
      )}

      {/* Active Filter Summary Chips */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--line)]">
          <span className="text-[11px] font-bold text-[var(--ink-soft)]">
            {isAr ? 'الفلاتر النشطة:' : 'Active:'}
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.clear}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#c4a265]/50 bg-[#c4a265]/15 px-3 py-1 text-[11px] font-bold text-[var(--gold-deep)] hover:bg-[#c4a265]/25 transition cursor-pointer"
            >
              <span>{chip.label}</span>
              <span aria-hidden="true">✕</span>
            </button>
          ))}
          <button
            type="button"
            onClick={clearAll}
            className="text-[11px] font-bold text-[var(--ink-soft)] hover:text-[var(--ink)] underline cursor-pointer"
          >
            {isAr ? 'مسح الكل' : 'Clear all'}
          </button>
        </div>
      )}

    </section>
  );
}
