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
import { searchUnits, searchCatalogModels, searchCatalogBrands, catalogFacets, type CatalogCard, type SearchOpts } from '@/lib/units';
import { localePath, localeDir, type SiteLocale } from '@/lib/site-locale';
import { getRequestPortalBrand } from '@/lib/request-brand';
import {
  bodyTypeLabel,
  egyptMarketStatusLabel,
  originRegionLabel,
  vehicleCategoryLabel,
} from '@/lib/unit-terms';
import AnalyticsTracker from '@/components/AnalyticsTracker';
import BrandMiniCarouselCard, { type BrandCardData } from '@/components/BrandMiniCarouselCard';
import CatalogSearchEngine from '@/components/CatalogSearchEngine';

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
const POWERTRAIN_BADGE: Record<
  NonNullable<CatalogCard['powertrainType']>,
  { icon: string; ar: string; en: string; cls: string }
> = {
  electric: {
    icon: '⚡',
    ar: 'كهربائي BEV',
    en: 'Electric BEV',
    cls: 'border-emerald-400/50 bg-emerald-950/85 text-emerald-200',
  },
  erev: {
    icon: '🔋',
    ar: 'مدى ممتد EREV',
    en: 'EREV Range Ext.',
    cls: 'border-cyan-400/50 bg-cyan-950/85 text-cyan-200',
  },
  plug_in_hybrid: {
    icon: '🔌',
    ar: 'هجين PHEV',
    en: 'Plug-in PHEV',
    cls: 'border-teal-400/50 bg-teal-950/85 text-teal-200',
  },
  hybrid: {
    icon: '♻️',
    ar: 'هجين HEV',
    en: 'Hybrid HEV',
    cls: 'border-lime-400/50 bg-lime-950/85 text-lime-200',
  },
  mild_hybrid: {
    icon: '⚙️',
    ar: 'هجين خفيف',
    en: 'Mild Hybrid',
    cls: 'border-sky-400/50 bg-sky-950/85 text-sky-200',
  },
  petrol: {
    icon: '⛽',
    ar: 'بنزين',
    en: 'Petrol',
    cls: 'border-amber-400/45 bg-[#12100a]/85 text-[#f3d69b]',
  },
  diesel: {
    icon: '🛢️',
    ar: 'ديزل',
    en: 'Diesel',
    cls: 'border-orange-400/45 bg-orange-950/85 text-orange-200',
  },
  lpg_cng: {
    icon: '🌿',
    ar: 'غاز طبيعي',
    en: 'CNG / LPG',
    cls: 'border-green-400/45 bg-green-950/85 text-green-200',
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
      opts.brand || opts.model || opts.q || opts.category || opts.bodyType || opts.segment ||
      opts.marketStatus || opts.originRegion || opts.localAssembly ||
      opts.powertrain || opts.priceFrom || opts.priceTo
    ) ||
    searchParams.view !== 'brands'
  );

  const facetsPromise = catalogFacets(locale, opts.powertrain);
  const dataPromise: Promise<{ cards?: CatalogCard[]; brands?: BrandCardData[]; total: number }> =
    tab === 'units'
      ? searchUnits(opts)
      : isModelsView
        ? searchCatalogModels(opts)
        : searchCatalogBrands(opts);
  const [dataResult, facets, brandProfile] = await Promise.all([dataPromise, facetsPromise, getRequestPortalBrand()]);

  const brands: BrandCardData[] = (!isModelsView && tab === 'models') ? (dataResult.brands ?? []) : [];
  const cards = (isModelsView || tab === 'units') ? (dataResult.cards ?? []) : [];
  const total = dataResult.total;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const activeBrandFacet = opts.brand ? facets.brands.find((b) => b.slug.toLowerCase() === opts.brand?.toLowerCase()) : null;

  const canonicalUrl = `${brandProfile.baseUrl}${listingPath}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: pageTitle,
        description: pageDescription,
        url: canonicalUrl,
        inLanguage: isAr ? 'ar-EG' : 'en-US',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.home, item: `${brandProfile.baseUrl}${localePath(locale, [])}` },
          { '@type': 'ListItem', position: 2, name: pageTitle, item: canonicalUrl },
        ],
      },
      ...(cards.length > 0
        ? [
            {
              '@type': 'ItemList',
              numberOfItems: total,
              itemListElement: cards.slice(0, 24).map((c, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                item: {
                  '@type': 'Product',
                  name: c.title,
                  url: `${brandProfile.baseUrl}${c.href}`,
                  ...(c.imageUrl ? { image: c.imageUrl.startsWith('http') ? c.imageUrl : `${brandProfile.baseUrl}${c.imageUrl}` } : {}),
                  ...(c.brandName ? { brand: { '@type': 'Brand', name: c.brandName } } : {}),
                  ...(c.priceEgp
                    ? {
                        offers: {
                          '@type': 'Offer',
                          priceCurrency: c.currency || 'EGP',
                          price: c.priceEgp,
                          availability: 'https://schema.org/InStock',
                        },
                      }
                    : {}),
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <main dir={dir} className="catalog-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <AnalyticsTracker />
      {/* Header */}
      <header className="catalog-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav className="catalog-breadcrumb">
            <Link href={localePath(locale, [])} className="hover:underline">{t.home}</Link>
            <span>/</span>
            <span className="font-bold">{pageTitle}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href={localePath(locale, ['compare'])}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gold-border)] bg-[var(--gold-glass)] px-3 py-1.5 font-bold text-[var(--gold-deep)] hover:border-[var(--gold)] transition"
            >
              <span>⚖️</span>
              <span>{isAr ? 'مقارنة السيارات' : 'Compare Vehicles'}</span>
            </Link>
            <Link
              href={localePath(locale, ['brands'])}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 font-bold text-[var(--ink-soft)] hover:text-[var(--ink)] transition"
            >
              <span>🛡️</span>
              <span>{isAr ? `${facets.brands.length} علامة معتمدة` : `${facets.brands.length} Official Brands`}</span>
            </Link>
          </div>
        </div>
        <div className="catalog-heading-kicker">
          <span>{isElectrified
            ? (isAr ? 'سوق السيارات الكهربائية في مصر' : 'ELECTRIFIED CARS IN EGYPT')
            : (isAr ? 'سوق السيارات في مصر · محرك التصنيف الذكي' : 'EGYPT AUTO MARKETPLACE · SMART SEARCH')}</span>
          <span>{isElectrified
            ? (isAr ? 'كهربائية بالكامل وهجينة قابلة للشحن' : 'Battery electric and plug-in hybrid')
            : (isAr ? 'تصنيف حسب نوع الوقود والماركة والموديل والميزانية' : 'Filter by Fuel Architecture, Brand, Model & Budget')}</span>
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
              ? 'border-[#c4a265] text-[var(--gold-deep)]'
              : 'border-transparent text-[var(--ink-soft)] hover:text-[var(--ink)]'
          }`}
        >
          <span>🚗</span>
          <span>{isAr ? 'دليل وكتالوج موديلات السيارات' : 'Car Models Catalog'}</span>
          {tab === 'models' && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#c4a265]/15 text-[var(--gold-deep)] font-mono">
              {total} {isModelsView ? (isAr ? 'طراز' : 'models') : (isAr ? 'علامة' : 'brands')}
            </span>
          )}
        </Link>
        <Link
          href={`${listingPath}${qs(searchParams, { tab: 'units', page: '1' })}`}
          className={`px-5 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 ${
            tab === 'units'
              ? 'border-[#c4a265] text-[var(--gold-deep)]'
              : 'border-transparent text-[var(--ink-soft)] hover:text-[var(--ink)]'
          }`}
        >
          <span>🏢</span>
          <span>{isAr ? 'عروض وسيارات المعارض' : 'Showroom Inventory'}</span>
          {tab === 'units' && <span className="text-xs px-2 py-0.5 rounded-full bg-[#c4a265]/15 text-[var(--gold-deep)] font-mono">{total}</span>}
        </Link>
      </nav>

      {/* Interactive Classification & Search Engine (Keyword + Brand->Model Cascade + Fuel Architecture + Budget + Pro Facets) */}
      <CatalogSearchEngine
        locale={locale}
        listingPath={listingPath}
        isElectrified={isElectrified}
        evType={evType}
        initial={{
          tab,
          brand: searchParams.brand ?? '',
          model: searchParams.model ?? '',
          powertrain: isElectrified ? selectedPowertrain : (opts.powertrain ?? ''),
          body_type: searchParams.body_type ?? '',
          category: searchParams.category ?? '',
          segment: searchParams.segment ?? '',
          market_status: searchParams.market_status ?? '',
          origin_region: searchParams.origin_region ?? '',
          local_assembly: searchParams.local_assembly ?? '',
          kind: searchParams.kind ?? '',
          seller_type: searchParams.seller_type ?? '',
          price_from: searchParams.price_from ?? '',
          price_to: searchParams.price_to ?? '',
          year_from: searchParams.year_from ?? '',
          year_to: searchParams.year_to ?? '',
          q: searchParams.q ?? '',
          sort: searchParams.sort ?? 'recent',
        }}
        brands={facets.brands}
        models={facets.models}
        kinds={facets.kinds.map((k) => KIND_LABEL[locale][k] ?? k)}
        sellerTypes={facets.sellerTypes.map((st) => SELLER_TYPE_LABEL[locale][st] ?? st)}
      />

      {/* Active Brand Spotlight Banner */}
      {opts.brand && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-[#c4a265]/15 via-[#c4a265]/5 to-transparent border border-[#c4a265]/30">
          <div className="flex items-center gap-3">
            <div className="catalog-brand-monogram catalog-brand-monogram-large" aria-hidden="true">
              {brandMonogram(activeBrandFacet?.name || opts.brand)}
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--ink)] flex items-center gap-2">
                <span>{isAr ? `طرازات وموديلات ${activeBrandFacet?.name || opts.brand.toUpperCase()}` : `${activeBrandFacet?.name || opts.brand.toUpperCase()} Models in Egypt`}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#c4a265]/20 text-[var(--gold-deep)] font-mono">
                  {total} {isAr ? 'موديل' : 'models'}
                </span>
              </h2>
              <p className="text-xs text-[var(--ink-soft)]">
                {isAr ? 'الأسعار الرسمية المعتمدة والمواصفات الكاملة من الوكيل وشبكة التوزيع في مصر' : 'Official MSRP and verified specifications from authorized distributor network in Egypt'}
              </p>
            </div>
          </div>
          <Link
            href={`${listingPath}${qs(searchParams, { brand: undefined, model: undefined, page: '1' })}`}
            className="text-xs px-3 py-1.5 rounded-lg border border-[var(--line)] hover:border-[var(--gold)] text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors font-medium self-end sm:self-center"
          >
            {isAr ? 'عرض جميع العلامات ✕' : 'Clear Brand ✕'}
          </Link>
        </div>
      )}

      {/* Result Count Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-soft)]">
        <span className="font-bold text-[var(--ink)]">{t.resultsCount(total)}</span>
        <span className="text-[11px]">
          {isAr
            ? 'جميع الأسعار والمواصفات قابلة للمقارنة المباشرة عبر الصفحات المصغرة للوكلاء.'
            : 'Click any model card for full trims, official brochure, and dealer network.'}
        </span>
      </div>

      {/* Result grid */}
      {tab === 'models' && !isModelsView ? (
        brands.length === 0 ? (
          <div className="public-empty-state">
            <div className="text-4xl mb-2">🔍</div>
            <div className="font-bold">{t.empty}</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 mt-2">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 mt-2">
            {cards.map((c) => {
              const ptBadge = c.powertrainType ? POWERTRAIN_BADGE[c.powertrainType] : null;
              const compareSlug = c.modelSlug || c.slug;
              return (
                <article
                  key={c.id}
                  className="car-card group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--gold)] transition-all duration-300 shadow-sm hover:shadow-xl"
                >
                  <Link
                    href={c.href}
                    className="block no-underline flex-1"
                    data-analytics-business-id={c.sellerBusinessId}
                    data-analytics-unit-id={c.id}
                  >
                    <div className="car-card-media relative overflow-hidden">
                      {c.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={c.imageUrl}
                          alt={c.title}
                          loading="lazy"
                          decoding="async"
                          className="car-card-image aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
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

                      {/* Floating Fuel/Powertrain & Status Badges */}
                      <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-1.5">
                        {ptBadge ? (
                          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-black backdrop-blur-md shadow ${ptBadge.cls}`}>
                            <span>{ptBadge.icon}</span>
                            <span>{isAr ? ptBadge.ar : ptBadge.en}</span>
                          </span>
                        ) : <span />}

                        {c.localAssembly ? (
                          <span className="inline-flex items-center rounded-full border border-sky-400/40 bg-sky-950/85 px-2 py-0.5 text-[10px] font-bold text-sky-200 backdrop-blur-md">
                            {isAr ? 'تجميع CKD' : 'CKD'}
                          </span>
                        ) : c.marketStatus === 'new_entrant' || c.marketStatus === 'competing_challenger' ? (
                          <span className="inline-flex items-center rounded-full border border-[#c4a265]/50 bg-[#0d1016]/85 px-2 py-0.5 text-[10px] font-bold text-[#dfbe7e] backdrop-blur-md">
                            {egyptMarketStatusLabel(c.marketStatus, isAr)}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="car-card-body p-4 flex flex-col gap-2.5">
                      <div className="car-card-meta flex items-center justify-between gap-2 text-xs text-[var(--ink-soft)] font-medium">
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          {c.brandLogoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={c.brandLogoUrl} alt="" className="h-4 w-4 rounded-full object-contain bg-white/10 p-0.5" loading="lazy" />
                          ) : null}
                          {c.brandName && <span className="font-bold text-[var(--gold-deep)] truncate">{c.brandName}</span>}
                        </span>
                        <span className="text-[11px] shrink-0">
                          {c.bodyType ? bodyTypeLabel(c.bodyType, isAr) : vehicleCategoryLabel(c.vehicleCategory, isAr)}
                        </span>
                      </div>

                      <div className="car-card-title text-base font-black text-[var(--ink)] line-clamp-1 group-hover:text-[var(--gold-deep)] transition-colors">
                        {c.title}
                      </div>

                      <div className="car-card-details text-[11px] text-[var(--ink-soft)] flex flex-wrap items-center justify-between gap-2">
                        <span>{c.sellerName}</span>
                        {c.originRegion && (
                          <span className="opacity-80">{originRegionLabel(c.originRegion, isAr)}</span>
                        )}
                      </div>

                      {(typeof c.trimCount === 'number' && c.trimCount > 0) || c.warrantyYears ? (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {typeof c.trimCount === 'number' && c.trimCount > 0 && (
                            <span className="rounded-md border border-[var(--line)] bg-[var(--page-sunk)] px-2 py-0.5 text-[10px] font-bold text-[var(--ink-soft)]">
                              {c.trimCount} {isAr ? 'فئات' : 'trims'}
                            </span>
                          )}
                          {c.warrantyYears ? (
                            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                              {isAr ? `ضمان ${c.warrantyYears} س` : `${c.warrantyYears}y warranty`}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </Link>

                  <div className="px-4 pb-3.5 pt-2.5 border-t border-[var(--line)] flex items-center justify-between gap-2">
                    <div className="font-bold text-sm text-[var(--ink)]">
                      {c.priceEgp ? (
                        <div className="flex items-baseline gap-1">
                          <span className="text-[11px] text-[var(--ink-soft)] font-normal">{isAr ? 'يبدأ من' : 'From'}</span>
                          <span className="text-[var(--gold-deep)] font-mono text-base font-black">
                            {c.priceEgp.toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                          </span>
                          <span className="text-[10px] font-normal text-[var(--ink-soft)]">{c.currency}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--ink-soft)] font-normal">
                          {isAr ? 'عرض المواصفات ←' : 'Specs & Trims →'}
                        </span>
                      )}
                    </div>

                    <Link
                      href={`${localePath(locale, ['compare'])}?models=${encodeURIComponent(compareSlug)}`}
                      className="rounded-lg border border-[var(--line)] bg-[var(--page-sunk)] px-2.5 py-1 text-[10px] font-bold text-[var(--ink-soft)] hover:border-[var(--gold)] hover:text-[var(--gold-deep)] transition no-underline shrink-0"
                      title={isAr ? 'أضف للمقارنة' : 'Compare'}
                    >
                      ⚖️ {isAr ? 'قارن' : 'Compare'}
                    </Link>
                  </div>
                </article>
              );
            })}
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
