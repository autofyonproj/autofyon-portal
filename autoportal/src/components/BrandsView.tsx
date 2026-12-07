/**
 * BrandsView — the public A→Z brand directory.
 *
 * Lists automotive makes with their official marks and logos.
 * Optimized for mobile touch, high contrast, and luxury dark presentation.
 */
import Link from 'next/link';
import { listBrands } from '@/lib/units';
import { localePath, localeDir, type SiteLocale } from '@/lib/site-locale';
import { getRequestPortalBrand } from '@/lib/request-brand';
import BrandsDirectoryClient from '@/components/BrandsDirectoryClient';

export default async function BrandsView({ locale }: { locale: SiteLocale }) {
  const [brands, portalBrand] = await Promise.all([listBrands(locale), getRequestPortalBrand()]);
  const dir = localeDir(locale);
  const isAr = locale === 'ar';

  const title = isAr ? 'دليل وكالات وعلامات السيارات' : 'Automotive Brands Directory';
  const subtitle = isAr
    ? 'تصفح العلامات التجارية العالمية والعلامات الجديدة والمنافسة في مصر وموديلاتها المتوفرة لدى الوكلاء والمعارض'
    : 'Explore established global manufacturers alongside new and competing brands entering the Egyptian market';
  const browse = isAr ? 'تصفّح كل السيارات المعروضة ←' : 'Browse all vehicles in market →';
  const home = isAr ? 'الرئيسية' : 'Home';

  const canonicalUrl = `${portalBrand.baseUrl}${localePath(locale, ['brands'])}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: title,
        description: subtitle,
        url: canonicalUrl,
        inLanguage: isAr ? 'ar-EG' : 'en-US',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: home, item: `${portalBrand.baseUrl}${localePath(locale, [])}` },
          { '@type': 'ListItem', position: 2, name: title, item: canonicalUrl },
        ],
      },
      {
        '@type': 'ItemList',
        numberOfItems: brands.length,
        itemListElement: brands.slice(0, 40).map((b, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'Brand',
            name: b.name,
            url: `${portalBrand.baseUrl}${localePath(locale, [b.slug])}`,
            ...(b.logoUrl ? { logo: b.logoUrl.startsWith('http') ? b.logoUrl : `${portalBrand.baseUrl}${b.logoUrl}` } : {}),
          },
        })),
      },
    ],
  };

  return (
    <main dir={dir} className="min-h-screen bg-[var(--page)] text-[var(--ink)] selection:bg-[#c4a265] selection:text-[#07090c] px-4 py-8 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Ambient lighting */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-20 z-0">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-red-600/20 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 left-10 w-96 h-96 bg-amber-500/10 rounded-full blur-[140px]" />
      </div>

      <div className="relative z-10 space-y-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-[var(--ink-soft)]">
          <Link href={localePath(locale, [])} className="hover:text-[var(--gold-deep)] transition">
            {home}
          </Link>
          <span className="opacity-40">/</span>
          <span className="text-[var(--ink)] font-medium">{title}</span>
        </nav>

        {/* Heading */}
        <header className="border-b border-[var(--line)] pb-6 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--gold-glass)] border border-[var(--gold-border)] text-[var(--gold-deep)] text-xs font-bold">
            <span>🛡️</span>
            <span>{isAr ? 'العلامات المعتمدة في مصر' : 'Official Automotive Registry'}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[var(--ink)]">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-[var(--ink-soft)] max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        </header>

        {/* Brands Directory Filter & Grid */}
        {brands.length === 0 ? (
          <div className="text-center py-20 text-[var(--ink-soft)]">
            <p className="text-lg">{isAr ? 'جاري تحديث دليل العلامات...' : 'Updating brand registry...'}</p>
          </div>
        ) : (
          <BrandsDirectoryClient brands={brands} locale={locale} />
        )}

        {/* Footer Navigation */}
        <div className="pt-8 border-t border-[var(--line)] flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link
            href={localePath(locale, ['cars'])}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#c4a265] to-[#9d773b] hover:from-[#d4b06a] hover:to-[#b28a45] font-bold text-xs text-[#17140e] shadow-lg transition-all hover:scale-[1.02]"
          >
            <span>{browse}</span>
          </Link>
          <span className="text-xs text-[var(--ink-soft)]">
            {isAr
              ? `إجمالي ${brands.length} علامة تجارية معتمدة`
              : `Total ${brands.length} registered manufacturers`}
          </span>
        </div>
      </div>
    </main>
  );
}
