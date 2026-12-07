/**
 * CarsView — the public /cars browse page.
 *
 * Server component. Parses `searchParams` into a `SearchOpts`, runs the
 * catalog query, and renders: a facet rail, a filter form (plain HTML GET so
 * it works before hydration), the result grid, and pagination.
 *
 * Route wrappers:
 *   /(ar)/cars/page.tsx  → <CarsView locale="ar" .../>
 *   /en/cars/page.tsx    → <CarsView locale="en" .../>
 *
 * Every filter is additive and every unset filter is invisible in the WHERE
 * clause. The `q` free-text goes across title / title_ar / seller name.
 */
import Link from 'next/link';
import { cachePublicRead } from '@/lib/db';
import { searchUnits, searchCatalogModels, searchCatalogBrands, catalogFacets, type CatalogCard, type SearchOpts } from '@/lib/units';
import { localePath, localeDir, type SiteLocale } from '@/lib/site-locale';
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
import AnalyticsTracker from '@/components/AnalyticsTracker';
import BrandMiniCarouselCard, { type BrandCardData } from '@/components/BrandMiniCarouselCard';
import CatalogFilterShell from '@/components/CatalogFilterShell';

export interface CarsSearchParams {
  tab?: string;
  view?: string; // 'models' | 'brands'
  brand?: string;
  model?: string;
  kind?: string;
  category?: string;
  body_type?: string;
  segment?: string;
  market_status?: string;
  origin_region?: string;
  local_assembly?: string;
  powertrain?: string;
  ev_type?: string;
  seller_type?: string;
  year_from?: string;
  year_to?: string;
  price_from?: string;
  price_to?: string;
  q?: string;
  sort?: string;
  page?: string;
}

const PAGE_SIZE = 24;

const SELLER_TYPE_LABEL: Record<SiteLocale, Record<string, string>> = {
  ar: {
    showroom: 'معرض',
    used_car_dealer: 'تاجر مستعمل',
    agent_broker: 'وسيط',
    distributor: 'موزّع',
    main_agency: 'وكالة رئيسية',
  },
  en: {
    showroom: 'Showroom',
    used_car_dealer: 'Used-car dealer',
    agent_broker: 'Broker',
    distributor: 'Distributor',
    main_agency: 'Main agency',
  },
};
const KIND_LABEL: Record<SiteLocale, Record<string, string>> = {
  ar: { new: 'جديد', used: 'مستعمل', demo: 'تجريبي', lease_return: 'إرجاع تأجير' },
  en: { new: 'New', used: 'Used', demo: 'Demo', lease_return: 'Lease return' },
};
const POWERTRAIN_LABEL: Record<SiteLocale, Record<string, string>> = {
  ar: {
    electric: 'كهربائي بالكامل (BEV)',
    erev: 'كهربائي بمدى ممتد (EREV)',
    plug_in_hybrid: 'هجين قابل للشحن (PHEV)',
    hybrid: 'هجين (HEV)',
    mild_hybrid: 'هجين خفيف (MHEV)',
    diesel: 'ديزل',
    petrol: 'بنزين',
    lpg_cng: 'غاز طبيعي / غاز مسال',
  },
  en: {
    electric: 'Battery Electric (BEV)',
    erev: 'Range Extender (EREV)',
    plug_in_hybrid: 'Plug-in Hybrid (PHEV)',
    hybrid: 'Full Hybrid (HEV)',
    mild_hybrid: 'Mild Hybrid (MHEV)',
    diesel: 'Diesel',
    petrol: 'Petrol / Gasoline',
    lpg_cng: 'CNG / LPG',
  },
};
const POWERTRAIN_FILTERS = ['electric', 'erev', 'plug_in_hybrid', 'hybrid', 'mild_hybrid', 'diesel', 'petrol', 'lpg_cng'] as const;

function num(v: string | undefined): number | undefined {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}
function str(v: string | undefined): string | undefined {
  return v && v.trim() ? v.trim() : undefined;
}

function brandMonogram(name: string | null | undefined): string {
  return Array.from(name?.trim() || 'AF').slice(0, 2).join('');
}

function toOpts(p: CarsSearchParams, locale: SiteLocale, page: number): SearchOpts {
  return {
    locale,
    brand: str(p.brand),
    model: str(p.model),
    kind: str(p.kind),
    category: str(p.category),
    bodyType: str(p.body_type),
    segment: str(p.segment),
    marketStatus: str(p.market_status),
    originRegion: str(p.origin_region),
    localAssembly: p.local_assembly === '1',
    powertrain: POWERTRAIN_FILTERS.includes(p.powertrain as (typeof POWERTRAIN_FILTERS)[number])
      ? p.powertrain as NonNullable<SearchOpts['powertrain']>
      : undefined,
    sellerType: str(p.seller_type),
    yearFrom: num(p.year_from),
    yearTo: num(p.year_to),
    priceFrom: num(p.price_from),
    priceTo: num(p.price_to),
    q: str(p.q),
    sort: (p.sort as SearchOpts['sort']) ?? 'recent',
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  };
}

const T = (locale: SiteLocale) => ({
  title: locale === 'ar' ? 'تصفّح المركبات' : 'Browse vehicles',
  resultsCount: (n: number) => (locale === 'ar' ? `${n.toLocaleString('ar-EG')} نتيجة` : `${n.toLocaleString()} results`),
  empty: locale === 'ar' ? 'لا توجد مركبات مطابقة للفلاتر.' : 'No vehicles match these filters.',
  clearAll: locale === 'ar' ? 'مسح الكل' : 'Clear all',
  apply: locale === 'ar' ? 'تطبيق' : 'Apply',
  brand: locale === 'ar' ? 'العلامة' : 'Brand',
  allBrands: locale === 'ar' ? 'كل العلامات' : 'All brands',
  kind: locale === 'ar' ? 'الحالة' : 'Condition',
  allKinds: locale === 'ar' ? 'الكل' : 'All',
  category: locale === 'ar' ? 'نوع المركبة' : 'Vehicle type',
  allCategories: locale === 'ar' ? 'كل المركبات' : 'All vehicles',
  powertrain: locale === 'ar' ? 'نوع المحرك / الوقود' : 'Powertrain / fuel',
  allPowertrains: locale === 'ar' ? 'كل أنواع المحركات' : 'All powertrains',
  sellerType: locale === 'ar' ? 'نوع البائع' : 'Seller type',
  allSellers: locale === 'ar' ? 'كل الأنواع' : 'All types',
  yearRange: locale === 'ar' ? 'سنة الصنع' : 'Model year',
  priceRange: locale === 'ar' ? 'السعر (ج.م)' : 'Price (EGP)',
  search: locale === 'ar' ? 'كلمة بحث' : 'Search',
  searchPlaceholder: locale === 'ar' ? 'مثال: مركبة 2022' : 'e.g. BMW X5 2022',
  sort: locale === 'ar' ? 'الترتيب' : 'Sort',
  sortRecent: locale === 'ar' ? 'الأحدث' : 'Most recent',
  sortPriceAsc: locale === 'ar' ? 'السعر ↑' : 'Price ↑',
  sortPriceDesc: locale === 'ar' ? 'السعر ↓' : 'Price ↓',
  sortYearDesc: locale === 'ar' ? 'السنة ↓' : 'Year ↓',
  sortMileageAsc: locale === 'ar' ? 'أقل كيلومترات' : 'Lowest mileage',
  prev: locale === 'ar' ? 'السابق' : 'Previous',
  next: locale === 'ar' ? 'التالي' : 'Next',
  page: (n: number) => (locale === 'ar' ? `صفحة ${n}` : `Page ${n}`),
  callPrice: locale === 'ar' ? 'السعر عند الاتصال' : 'Price on request',
  from: locale === 'ar' ? 'من' : 'From',
  to: locale === 'ar' ? 'إلى' : 'To',
  home: locale === 'ar' ? 'الرئيسية' : 'Home',
  brands: locale === 'ar' ? 'العلامات' : 'Brands',
  km: locale === 'ar' ? 'كم' : 'km',
  viewAllBrands: locale === 'ar' ? 'دليل العلامات ←' : 'Brand directory →',
});

function qs(p: CarsSearchParams, over: Record<string, string | undefined>): string {
  const merged: Record<string, string> = {};
  for (const [k, v] of Object.entries(p)) if (v) merged[k] = String(v);
  for (const [k, v] of Object.entries(over)) {
    if (v === undefined || v === '') delete merged[k];
    else merged[k] = v;
  }
  const q = new URLSearchParams(merged).toString();
  return q ? `?${q}` : '';
}

export default async function CarsView({
  locale,
  searchParams,
  marketMode = 'general',
}: {
  locale: SiteLocale;
  searchParams: CarsSearchParams;
  marketMode?: 'general' | 'electrified';
}) {
  const t = T(locale);
  const dir = localeDir(locale);
  const isAr = locale === 'ar';
  const isElectrified = marketMode === 'electrified';
  const evType: 'bev' | 'phev' | 'erev' | 'hev' =
    searchParams.ev_type === 'phev' || searchParams.ev_type === 'erev' || searchParams.ev_type === 'hev'
      ? searchParams.ev_type
      : 'bev';
  const selectedPowertrain: NonNullable<SearchOpts['powertrain']> =
    evType === 'phev'
      ? 'plug_in_hybrid'
      : evType === 'erev'
        ? 'erev'
        : evType === 'hev'
          ? 'hybrid'
          : 'electric';
  const listingPath = localePath(locale, [isElectrified ? 'electric-cars' : 'cars']);
  const electricTypeHref = (type: 'bev' | 'phev' | 'erev' | 'hev') =>
    `${listingPath}${qs(searchParams, {
      ev_type: type,
      brand: undefined,
      model: undefined,
      view: undefined,
      tab: 'models',
      page: '1',
    })}`;
  const pageTitle = isElectrified
    ? (isAr ? 'السيارات الكهربائية والهجينة في مصر' : 'Electric, EREV & Hybrid Cars in Egypt')
    : t.title;
  const pageDescription = isElectrified
    ? (isAr
      ? 'استكشف السيارات الكهربائية بالكامل (BEV) والمدى الممتد (EREV) والهجينة القابلة للشحن (PHEV) والهجينة القياسية (HEV) في مصر.'
      : 'Explore battery-electric (BEV), range-extender (EREV), plug-in hybrid (PHEV), and hybrid (HEV) models in AutoFyon’s Egypt catalog.')
    : (isAr
      ? 'استعرض كتالوج جميع موديلات السيارات والمركبات في مصر مصنفة حسب نمط الهيكل ونظام الدفع وحالة العلامة في السوق.'
      : 'Browse vehicles in Egypt classified by vehicle category, body style, powertrain, segment, and brand market presence.');
  const tab = searchParams.tab === 'units' ? 'units' : 'models';
  const page = Math.max(1, Number(searchParams.page ?? '1') || 1);
  const opts = toOpts(
    isElectrified ? { ...searchParams, powertrain: selectedPowertrain } : searchParams,
    locale,
    page,
  );

  const isModelsView = tab === 'models' && (
    Boolean(
      opts.brand || opts.q || opts.category || opts.bodyType || opts.segment ||
      opts.marketStatus || opts.originRegion || opts.localAssembly ||
      opts.powertrain || opts.priceFrom || opts.priceTo
    ) ||
    searchParams.view !== 'brands'
  );

  const facetsPromise = cachePublicRead(
    `cars:facets:${locale}:${opts.powertrain ?? 'all'}`,
    600,
    () => catalogFacets(locale, opts.powertrain),
  );
  const searchKey = `cars:${tab}:${isModelsView ? 'models' : 'brands'}:${JSON.stringify(opts)}`;
  const dataPromise = cachePublicRead<{ cards?: CatalogCard[]; brands?: BrandCardData[]; total: number }>(searchKey, 300, () => {
    if (tab === 'units') return searchUnits(opts);
    if (isModelsView) return searchCatalogModels(opts);
    return searchCatalogBrands(opts);
  });
  const [dataResult, facets] = await Promise.all([dataPromise, facetsPromise]);

  const brands: BrandCardData[] = (!isModelsView && tab === 'models') ? (dataResult.brands ?? []) : [];
  const cards = (isModelsView || tab === 'units') ? (dataResult.cards ?? []) : [];
  const total = dataResult.total;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const activeBrandFacet = opts.brand ? facets.brands.find((b) => b.slug.toLowerCase() === opts.brand?.toLowerCase()) : null;
  const quickBrands = facets.brands.slice(0, 12);
  if (activeBrandFacet && !quickBrands.some((brand) => brand.slug === activeBrandFacet.slug)) {
    quickBrands.push(activeBrandFacet);
  }

  const inputCls = 'catalog-input';
  const labelCls = 'catalog-label';

  return (
    <main dir={dir} className="catalog-page">
      <AnalyticsTracker />
      {/* Header */}
      <header className="catalog-heading">
        <nav className="catalog-breadcrumb">
          <Link href={localePath(locale, [])} className="hover:underline">{t.home}</Link>
          <span>/</span>
          <span className="font-bold">{pageTitle}</span>
        </nav>
        <div className="catalog-heading-kicker">
          <span>{isElectrified
            ? (isAr ? 'سوق السيارات الكهربائية في مصر' : 'ELECTRIFIED CARS IN EGYPT')
            : (isAr ? 'سوق السيارات في مصر' : 'EGYPT AUTO MARKETPLACE')}</span>
          <span>{isElectrified
            ? (isAr ? 'كهربائية بالكامل وهجينة قابلة للشحن' : 'Battery electric and plug-in hybrid')
            : (isAr ? 'موديلات ومخزون موثّق' : 'Models and verified inventory')}</span>
        </div>
        <h1>{pageTitle}</h1>
        <p>{pageDescription}</p>
      </header>

      {isElectrified && (
        <section className="electric-market-panel" aria-label={isAr ? 'اختر نوع منظومة الدفع' : 'Choose an electrified powertrain'}>
          <div className="electric-market-switch">
            <Link
              href={electricTypeHref('bev')}
              className={`electric-market-choice ${evType === 'bev' ? 'is-selected' : ''}`}
              aria-current={evType === 'bev' ? 'page' : undefined}
            >
              <span className="electric-market-choice-icon" aria-hidden="true">⚡</span>
              <span>
                <strong>{isAr ? 'كهربائية بالكامل' : 'Battery electric'}</strong>
                <small>{isAr ? 'BEV · تعمل بالبطارية' : 'BEV · battery only'}</small>
              </span>
            </Link>
            <Link
              href={electricTypeHref('erev')}
              className={`electric-market-choice ${evType === 'erev' ? 'is-selected' : ''}`}
              aria-current={evType === 'erev' ? 'page' : undefined}
            >
              <span className="electric-market-choice-icon" aria-hidden="true">🔋</span>
              <span>
                <strong>{isAr ? 'كهربائية بمدى ممتد' : 'Range extender'}</strong>
                <small>{isAr ? 'EREV · قيادة كهربائية بمولّد' : 'EREV · electric drive + generator'}</small>
              </span>
            </Link>
            <Link
              href={electricTypeHref('phev')}
              className={`electric-market-choice ${evType === 'phev' ? 'is-selected' : ''}`}
              aria-current={evType === 'phev' ? 'page' : undefined}
            >
              <span className="electric-market-choice-icon" aria-hidden="true">🔌</span>
              <span>
                <strong>{isAr ? 'هجينة قابلة للشحن' : 'Plug-in hybrid'}</strong>
                <small>{isAr ? 'PHEV · بطارية ومحرك وقود' : 'PHEV · battery and fuel engine'}</small>
              </span>
            </Link>
            <Link
              href={electricTypeHref('hev')}
              className={`electric-market-choice ${evType === 'hev' ? 'is-selected' : ''}`}
              aria-current={evType === 'hev' ? 'page' : undefined}
            >
              <span className="electric-market-choice-icon" aria-hidden="true">♻️</span>
              <span>
                <strong>{isAr ? 'هجينة ذاتية الشحن' : 'Full hybrid'}</strong>
                <small>{isAr ? 'HEV · بنزين + محرك كهربائي' : 'HEV · self-charging hybrid'}</small>
              </span>
            </Link>
          </div>
          <p>
            {isAr
              ? 'تُعرض الفئات وفق بيانات منظومة الدفع المتاحة لكل موديل أو فئة في السوق المصري، مع فصل واضح بين BEV و EREV و PHEV و HEV.'
              : 'Results use the powertrain data available for each model or trim in Egypt, distinguishing clearly between BEV, EREV, PHEV, and HEV.'}
          </p>
        </section>
      )}

      {/* Tabs: Models Catalog vs Showroom Units */}
      <nav className="catalog-view-switcher" aria-label={isAr ? 'نوع نتائج السيارات' : 'Vehicle result type'}>
        <Link
          href={`${listingPath}${qs(searchParams, { tab: 'models', page: '1' })}`}
          className={`px-5 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 ${
            tab === 'models'
              ? 'border-[#c4a265] text-[#8b7340] dark:text-[#e6cb97]'
              : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
          }`}
        >
          <span>🚗</span>
          <span>{isAr ? 'دليل وكتالوج موديلات السيارات' : 'Car Models Catalog'}</span>
          {tab === 'models' && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#c4a265]/15 text-[#8b7340] dark:text-[#e6cb97] font-mono">
              {total} {isModelsView ? (isAr ? 'طراز' : 'models') : (isAr ? 'علامة' : 'brands')}
            </span>
          )}
        </Link>
        <Link
          href={`${listingPath}${qs(searchParams, { tab: 'units', page: '1' })}`}
          className={`px-5 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 ${
            tab === 'units'
              ? 'border-[#c4a265] text-[#8b7340] dark:text-[#e6cb97]'
              : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
          }`}
        >
          <span>🏢</span>
          <span>{isAr ? 'عروض وسيارات المعارض' : 'Showroom Inventory'}</span>
          {tab === 'units' && <span className="text-xs px-2 py-0.5 rounded-full bg-[#c4a265]/15 text-[#8b7340] dark:text-[#e6cb97] font-mono">{total}</span>}
        </Link>
      </nav>

      <div className="catalog-result-count">{t.resultsCount(total)}</div>

      {/* Vehicle Body-Type & New-Brands Quick Filter Strip */}
      <div className="catalog-brand-strip" role="group" aria-label={isAr ? 'تصفية حسب نمط المركبة وحالة العلامة' : 'Quick filter by body type and market presence'}>
        <Link
          href={`${listingPath}${qs(searchParams, { body_type: undefined, market_status: undefined, page: '1' })}`}
          className={`catalog-brand-chip ${!opts.bodyType && !opts.marketStatus ? 'is-selected' : ''}`}
        >
          {isAr ? 'كل الأنواع' : 'All Types'}
        </Link>
        <Link
          href={`${listingPath}${qs(searchParams, { market_status: opts.marketStatus === 'new_entrant,competing_challenger' ? undefined : 'new_entrant,competing_challenger', page: '1' })}`}
          className={`catalog-brand-chip ${opts.marketStatus === 'new_entrant,competing_challenger' ? 'is-selected' : ''}`}
        >
          <span>✨</span>
          <span>{isAr ? 'علامات جديدة ومنافسة في مصر' : 'New & Competing in Egypt'}</span>
        </Link>
        {(['SUV', 'Crossover', 'Sedan', 'Hatchback', 'MPV', 'Pickup'] as const).map((bt) => {
          const isSelected = opts.bodyType?.toLowerCase() === bt.toLowerCase();
          return (
            <Link
              key={bt}
              href={`${listingPath}${qs(searchParams, { body_type: isSelected ? undefined : bt, page: '1' })}`}
              className={`catalog-brand-chip ${isSelected ? 'is-selected' : ''}`}
            >
              <span>{bodyTypeLabel(bt, isAr)}</span>
            </Link>
          );
        })}
      </div>

      {/* Brand Fast Selector Chips Bar */}
      <div className="catalog-brand-strip" role="group" aria-label={isAr ? 'تصفية سريعة حسب العلامة' : 'Quick filter by brand'}>
        <Link
          href={`${listingPath}${qs(searchParams, { brand: undefined, page: '1' })}`}
          className={`catalog-brand-chip ${
            !opts.brand
              ? 'is-selected'
              : ''
          }`}
        >
          {t.allBrands}
        </Link>
        {quickBrands.map((b) => {
          const isSelected = opts.brand?.toLowerCase() === b.slug.toLowerCase();
          return (
            <Link
              key={b.slug}
              href={`${listingPath}${qs(searchParams, { brand: b.slug, page: '1' })}`}
              className={`catalog-brand-chip ${isSelected ? 'is-selected' : ''}`}
            >
              <span className="catalog-brand-monogram" aria-hidden="true">{brandMonogram(b.name)}</span>
              <span>{b.name}</span>
            </Link>
          );
        })}
        <Link href={localePath(locale, ['brands'])} className="catalog-brand-directory-link">
          {t.viewAllBrands}
        </Link>
      </div>

      {/* Active Brand Banner */}
      {opts.brand && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-[#c4a265]/15 via-[#c4a265]/5 to-transparent border border-[#c4a265]/25 mb-6">
          <div className="flex items-center gap-3">
            <div className="catalog-brand-monogram catalog-brand-monogram-large" aria-hidden="true">
              {brandMonogram(activeBrandFacet?.name || opts.brand)}
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <span>{isAr ? `طرازات وموديلات ${activeBrandFacet?.name || opts.brand.toUpperCase()}` : `${activeBrandFacet?.name || opts.brand.toUpperCase()} Models in Egypt`}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#c4a265]/20 text-[#8b7340] dark:text-[#e6cb97] font-mono">
                  {total} {isAr ? 'موديل' : 'models'}
                </span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {isAr ? 'الأسعار الرسمية المعتمدة والمواصفات الكاملة من الوكيل وشبكة التوزيع في مصر' : 'Official MSRP and verified specifications from authorized distributor network in Egypt'}
              </p>
            </div>
          </div>
          <Link
            href={`${listingPath}${qs(searchParams, { brand: undefined, page: '1' })}`}
            className="text-xs px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors font-medium self-end sm:self-center"
          >
            {isAr ? 'عرض جميع العلامات ✕' : 'Clear Brand ✕'}
          </Link>
        </div>
      )}

      {/* Filter form (GET so it works without JS; collapsible on mobile) */}
      <CatalogFilterShell
        isAr={isAr}
        activeCount={[
          searchParams.brand, searchParams.kind, searchParams.category, searchParams.body_type,
          searchParams.segment, searchParams.market_status, searchParams.origin_region,
          searchParams.powertrain, searchParams.seller_type, searchParams.price_from,
          searchParams.price_to, searchParams.q,
        ].filter(Boolean).length}
      >
      <form method="GET" className="catalog-filter-panel">
        <input type="hidden" name="tab" value={tab} />
        {isElectrified && <input type="hidden" name="ev_type" value={evType} />}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <div>
            <label className={labelCls}>{t.brand}</label>
            <select name="brand" defaultValue={searchParams.brand ?? ''} className={inputCls}>
              <option value="">{t.allBrands}</option>
              {facets.brands.map((b) => (
                <option key={b.slug} value={b.slug}>{b.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>{t.kind}</label>
            <select name="kind" defaultValue={searchParams.kind ?? ''} className={inputCls}>
              <option value="">{t.allKinds}</option>
              {facets.kinds.map((k) => (
                <option key={k} value={k}>{KIND_LABEL[locale][k] ?? k}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>{t.category}</label>
            <select name="category" defaultValue={searchParams.category ?? ''} className={inputCls}>
              <option value="">{t.allCategories}</option>
              {VEHICLE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {vehicleCategoryLabel(category, locale === 'ar')}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>{isAr ? 'نمط الهيكل' : 'Body style'}</label>
            <select name="body_type" defaultValue={searchParams.body_type ?? ''} className={inputCls}>
              <option value="">{isAr ? 'كل الأنماط' : 'All body styles'}</option>
              {BODY_TYPES.map((bt) => (
                <option key={bt} value={bt}>{bodyTypeLabel(bt, isAr)}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>{isAr ? 'الشريحة' : 'Segment'}</label>
            <select name="segment" defaultValue={searchParams.segment ?? ''} className={inputCls}>
              <option value="">{isAr ? 'كل الشرائح' : 'All segments'}</option>
              {VEHICLE_SEGMENTS.map((seg) => (
                <option key={seg} value={seg}>{seg}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>{isAr ? 'حالة العلامة في مصر' : 'Market presence'}</label>
            <select name="market_status" defaultValue={searchParams.market_status ?? ''} className={inputCls}>
              <option value="">{isAr ? 'كل العلامات' : 'All market statuses'}</option>
              <option value="new_entrant,competing_challenger">
                {isAr ? 'علامات جديدة ومنافسة' : 'New & Competing Brands'}
              </option>
              {EGYPT_MARKET_STATUSES.map((st) => (
                <option key={st} value={st}>{egyptMarketStatusLabel(st, isAr)}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>{isAr ? 'منطقة المنشأ' : 'Origin region'}</label>
            <select name="origin_region" defaultValue={searchParams.origin_region ?? ''} className={inputCls}>
              <option value="">{isAr ? 'كل المناطق' : 'All regions'}</option>
              {ORIGIN_REGIONS.map((region) => (
                <option key={region} value={region}>{originRegionLabel(region, isAr)}</option>
              ))}
            </select>
          </div>

          {!isElectrified && (
            <div>
              <label className={labelCls}>{t.powertrain}</label>
              <select name="powertrain" defaultValue={opts.powertrain ?? ''} className={inputCls}>
                <option value="">{t.allPowertrains}</option>
                {POWERTRAIN_FILTERS.map((powertrain) => (
                  <option key={powertrain} value={powertrain}>{POWERTRAIN_LABEL[locale][powertrain]}</option>
                ))}
              </select>
            </div>
          )}

          {tab === 'units' && (
            <div>
              <label className={labelCls}>{t.sellerType}</label>
              <select name="seller_type" defaultValue={searchParams.seller_type ?? ''} className={inputCls}>
                <option value="">{t.allSellers}</option>
                {facets.sellerTypes.map((s) => (
                  <option key={s} value={s}>{SELLER_TYPE_LABEL[locale][s] ?? s}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className={labelCls}>{t.priceRange}</label>
            <div className="flex gap-1">
              <input type="number" name="price_from" placeholder={t.from} defaultValue={searchParams.price_from ?? ''} className={inputCls} />
              <input type="number" name="price_to" placeholder={t.to} defaultValue={searchParams.price_to ?? ''} className={inputCls} />
            </div>
          </div>

          <div>
            <label className={labelCls}>{t.search}</label>
            <input type="search" name="q" placeholder={isAr ? 'ابحث بالاسم أو الماركة...' : 'Search by model or brand...'} defaultValue={searchParams.q ?? ''} className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>{t.sort}</label>
            <select name="sort" defaultValue={searchParams.sort ?? 'recent'} className={inputCls}>
              <option value="recent">{t.sortRecent}</option>
              <option value="price_asc">{t.sortPriceAsc}</option>
              <option value="price_desc">{t.sortPriceDesc}</option>
              <option value="year_desc">{t.sortYearDesc}</option>
              <option value="mileage_asc">{t.sortMileageAsc}</option>
            </select>
          </div>

          <div className="col-span-2 sm:col-span-3 lg:col-span-6 flex items-end gap-2 pt-2">
            <button type="submit" className="catalog-submit">
              {t.apply}
            </button>
            <Link
              href={isElectrified
                ? `${listingPath}${qs(searchParams, {
                    tab,
                    page: '1',
                    brand: undefined,
                    model: undefined,
                    kind: undefined,
                    category: undefined,
                    body_type: undefined,
                    segment: undefined,
                    market_status: undefined,
                    origin_region: undefined,
                    local_assembly: undefined,
                    powertrain: undefined,
                    seller_type: undefined,
                    year_from: undefined,
                    year_to: undefined,
                    price_from: undefined,
                    price_to: undefined,
                    q: undefined,
                    sort: undefined,
                    view: undefined,
                  })}`
                : `${listingPath}?tab=${tab}`}
              className="catalog-clear"
            >
              {t.clearAll}
            </Link>
          </div>
        </div>
        {/* Preserve page=1 on new filter submit */}
        <input type="hidden" name="page" value="1" />
      </form>
      </CatalogFilterShell>

      {/* Result grid */}
      {tab === 'models' && !isModelsView ? (
        brands.length === 0 ? (
          <div className="public-empty-state">
            <div className="text-4xl mb-2">🔍</div>
            <div className="font-bold">{t.empty}</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 mt-6">
            {brands.map((b) => (
              <BrandMiniCarouselCard key={b.id} brand={b} locale={locale} />
            ))}
          </div>
        )
      ) : (
        cards.length === 0 ? (
          <div className="public-empty-state">
            <div className="text-4xl mb-2">🔍</div>
            <div className="font-bold">{t.empty}</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 mt-6">
            {cards.map((c) => (
              <Link
                key={c.id}
                href={c.href}
                className="car-card group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--line)] bg-white dark:bg-[#121518] hover:border-[#c4a265]/50 transition-all duration-300 shadow-sm hover:shadow-xl no-underline"
                data-analytics-business-id={c.sellerBusinessId}
                data-analytics-unit-id={c.id}
              >
                <div className="car-card-media relative overflow-hidden bg-gradient-to-b from-gray-50 to-gray-100 dark:from-[#181c22] dark:to-[#121518]">
                  {c.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.imageUrl} alt={c.title} loading="lazy" decoding="async" className="car-card-image aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <div className="car-card-placeholder">
                      <span className="car-card-placeholder-monogram" aria-hidden="true">
                        {brandMonogram(c.brandName || c.brandSlug)}
                      </span>
                      <span className="car-card-placeholder-category">
                        {vehicleCategoryLabel(c.vehicleCategory, isAr)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="car-card-body p-4 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <div className="car-card-meta flex flex-wrap items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 font-medium">
                      {c.brandName && <span className="font-bold text-[#8b7340] dark:text-[#e6cb97]">{c.brandName}</span>}
                      {c.brandName && <span>·</span>}
                      <span>{c.bodyType ? bodyTypeLabel(c.bodyType, isAr) : vehicleCategoryLabel(c.vehicleCategory, isAr)}</span>
                      {c.marketStatus && (c.marketStatus === 'new_entrant' || c.marketStatus === 'competing_challenger') && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          {egyptMarketStatusLabel(c.marketStatus, isAr)}
                        </span>
                      )}
                    </div>
                    <div className="car-card-title text-base font-bold text-gray-900 dark:text-gray-100 line-clamp-1 mt-1 group-hover:text-[#8b7340] dark:group-hover:text-[#e6cb97] transition-colors">
                      {c.title}
                    </div>
                    <div className="car-card-details text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center justify-between">
                      <span>{c.sellerName}</span>
                      <span className="text-[11px] font-semibold text-[#8b7340] dark:text-[#e6cb97]">
                        {isAr ? 'الموقع المصغر ←' : 'Minisite →'}
                      </span>
                    </div>
                  </div>

                  {(typeof c.trimCount === 'number' && c.trimCount > 0) || c.warrantyYears ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {typeof c.trimCount === 'number' && c.trimCount > 0 && (
                        <div className="car-card-trim-count">
                          {c.trimCount} {isAr ? 'فئات متاحة' : 'available trims'}
                        </div>
                      )}
                      {c.warrantyYears ? (
                        <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          {isAr ? `ضمان ${c.warrantyYears} سنوات` : `${c.warrantyYears}y warranty`}
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="car-card-price pt-2 border-t border-black/5 dark:border-white/5 font-bold text-sm text-gray-900 dark:text-gray-100">
                    {c.priceEgp ? (
                      <div className="flex items-baseline gap-1">
                        <span className="text-xs text-gray-500 font-normal">{isAr ? 'يبدأ من' : 'From'}</span>
                        <span className="text-[#8b7340] dark:text-[#e6cb97] font-mono text-base font-black">
                          {c.priceEgp.toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                        </span>
                        <span className="text-xs font-normal text-gray-500">{c.currency}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-500 font-normal">
                        {isAr ? 'تصفّح المواصفات والفئات' : 'View Specs & Trims'}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav className="catalog-pagination">
          {page > 1 && (
            <Link href={`${listingPath}${qs(searchParams, { page: String(page - 1) })}`}>
              ← {t.prev}
            </Link>
          )}
          <span className="text-sm opacity-70 mx-4">{t.page(page)} / {totalPages}</span>
          {page < totalPages && (
            <Link href={`${listingPath}${qs(searchParams, { page: String(page + 1) })}`}>
              {t.next} →
            </Link>
          )}
        </nav>
      )}

      <div className="catalog-breadcrumb">
        <Link href={localePath(locale, ['compare'])} className="hover:underline font-bold">
          {isAr ? '⚖️ مقارنة السيارات ←' : '⚖️ Compare Vehicles →'}
        </Link>
        <span>·</span>
        <Link href={localePath(locale, ['brands'])} className="hover:underline font-bold">{t.viewAllBrands}</Link>
        <span>·</span>
        <Link href={localePath(locale, [])} className="hover:underline">{t.home}</Link>
      </div>
    </main>
  );
}
