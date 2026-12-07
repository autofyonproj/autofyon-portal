/**
 * BrandsView — the public A→Z brand directory.
 *
 * Lists automotive makes with their official marks and logos.
 * Optimized for mobile touch, high contrast, and luxury dark presentation.
 */
import Link from 'next/link';
import { listBrands } from '@/lib/units';
import { localePath, localeDir, type SiteLocale } from '@/lib/site-locale';
import BrandsDirectoryClient from '@/components/BrandsDirectoryClient';

export default async function BrandsView({ locale }: { locale: SiteLocale }) {
  const brands = await listBrands(locale);
  const dir = localeDir(locale);
  const isAr = locale === 'ar';

  const title = isAr ? 'دليل وكالات وعلامات السيارات' : 'Automotive Brands Directory';
  const subtitle = isAr
    ? 'تصفح العلامات التجارية العالمية والعلامات الجديدة والمنافسة في مصر وموديلاتها المتوفرة لدى الوكلاء والمعارض'
    : 'Explore established global manufacturers alongside new and competing brands entering the Egyptian market';
  const browse = isAr ? 'تصفّح كل السيارات المعروضة ←' : 'Browse all vehicles in market →';
  const home = isAr ? 'الرئيسية' : 'Home';

  return (
    <main dir={dir} className="min-h-screen bg-[#07090c] text-white selection:bg-red-600 selection:text-white px-4 py-8 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Ambient lighting */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-20 z-0">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-red-600/20 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 left-10 w-96 h-96 bg-amber-500/10 rounded-full blur-[140px]" />
      </div>

      <div className="relative z-10 space-y-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-neutral-400">
          <Link href={localePath(locale, [])} className="hover:text-white transition">
            {home}
          </Link>
          <span className="opacity-40">/</span>
          <span className="text-white font-medium">{title}</span>
        </nav>

        {/* Heading */}
        <header className="border-b border-white/10 pb-6 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/10 border border-red-500/30 text-red-400 text-xs font-bold">
            <span>🛡️</span>
            <span>{isAr ? 'العلامات المعتمدة في مصر' : 'Official Automotive Registry'}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-neutral-400 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        </header>

        {/* Brands Directory Filter & Grid */}
        {brands.length === 0 ? (
          <div className="text-center py-20 text-neutral-400">
            <p className="text-lg">{isAr ? 'جاري تحديث دليل العلامات...' : 'Updating brand registry...'}</p>
          </div>
        ) : (
          <BrandsDirectoryClient brands={brands} locale={locale} />
        )}

        {/* Footer Navigation */}
        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link
            href={localePath(locale, ['cars'])}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 font-bold text-xs text-white shadow-lg shadow-red-600/20 transition-all hover:scale-[1.02]"
          >
            <span>{browse}</span>
          </Link>
          <span className="text-xs text-neutral-500">
            {isAr
              ? `إجمالي ${brands.length} علامة تجارية معتمدة`
              : `Total ${brands.length} registered manufacturers`}
          </span>
        </div>
      </div>
    </main>
  );
}
