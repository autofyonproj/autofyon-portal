import Link from 'next/link';
import { localePath, type SiteLocale } from '@/lib/site-locale';
import { BODY_TYPES, bodyTypeLabel, vehicleCategoryLabel } from '@/lib/unit-terms';
import type { MarketInsightsData } from '@/lib/market-insights';

function formatPrice(value: number, locale: SiteLocale): string {
  return `${value.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-EG')} ${locale === 'ar' ? 'ج.م' : 'EGP'}`;
}

function formatDate(value: string | null, locale: SiteLocale): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-EG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export default function MarketInsights({
  locale,
  data,
}: {
  locale: SiteLocale;
  data: MarketInsightsData;
}) {
  const isAr = locale === 'ar';
  const number = (value: number) => value.toLocaleString(isAr ? 'ar-EG' : 'en-EG');
  const inputClass = 'w-full rounded-lg border border-white/10 bg-[#080b10] px-3 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#dfbe7e] focus:outline-none';

  return (
    <section className="border-b border-white/5 bg-[#090d13] py-16 md:py-20" aria-labelledby="market-insights-title">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1 text-[11px] font-bold text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              {isAr ? 'مؤشرات مباشرة من بيانات المنصة' : 'LIVE PLATFORM DATA'}
            </div>
            <h2 id="market-insights-title" className="text-3xl font-black text-white md:text-4xl">
              {isAr ? 'نبض سوق السيارات' : 'Automotive Market Pulse'}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#94a3b8]">
              {isAr
                ? 'مخزون وأسعار منشورة وأخبار حديثة، متصلة ببيانات أوتوفيون الحالية.'
                : 'Published inventory, pricing signals, and recent news from the AutoFyon platform.'}
            </p>
          </div>
          <Link
            href={localePath(locale, ['cars'])}
            className="text-sm font-bold text-[#dfbe7e] hover:text-white"
          >
            {isAr ? 'استعراض كل المركبات ←' : 'Browse all vehicles →'}
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              label: isAr ? 'إعلانات منشورة' : 'Published listings',
              value: number(data.inventoryCount),
              detail: isAr ? 'المخزون المتاح للبحث' : 'Searchable inventory',
            },
            {
              label: isAr ? 'إعلانات بأسعار' : 'Listings with prices',
              value: number(data.pricedListingCount),
              detail: isAr ? 'أسعار طلب من البائعين' : 'Seller-provided asking prices',
            },
            {
              label: isAr ? 'قوائم أسعار رسمية' : 'Official price lists',
              value: number(data.officialPriceListCount),
              detail: isAr ? 'موديلات لها سعر وكيل منشور' : 'Models with a published agency list',
            },
            {
              label: isAr ? 'تحديثات أسعار خلال ٧ أيام' : 'Price updates in 7 days',
              value: number(data.recentPriceUpdateCount),
              detail: isAr ? 'تغييرات موثقة في سجل الأسعار' : 'Recorded in price history',
            },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-white/10 bg-white/[0.025] p-4 md:p-5">
              <div className="text-xs font-semibold text-[#94a3b8]">{stat.label}</div>
              <div className="mt-2 text-2xl font-black tabular-nums text-white md:text-3xl">{stat.value}</div>
              <div className="mt-1 text-[11px] text-white/45">{stat.detail}</div>
            </div>
          ))}
        </div>

        {data.lowestAskingPrice !== null ? (
          <p className="mt-3 text-xs text-white/45">
            {isAr ? 'أقل سعر طلب منشور حالياً: ' : 'Lowest currently published asking price: '}
            <span className="font-bold text-[#dfbe7e]">{formatPrice(data.lowestAskingPrice, locale)}</span>
            {isAr ? ' — أسعار الطلب ليست بالضرورة أسعاراً رسمية.' : ' — asking prices are not necessarily official prices.'}
          </p>
        ) : null}

        <div className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 md:p-6" aria-labelledby="market-news-title">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h3 id="market-news-title" className="text-xl font-bold text-white">
                  {isAr ? 'أخبار وتحليلات السوق' : 'Market news & analysis'}
                </h3>
                <p className="mt-1 text-xs text-white/50">
                  {isAr ? 'أحدث المقالات المنشورة في غرفة الأخبار' : 'Latest published newsroom articles'}
                </p>
              </div>
              <Link href={localePath(locale, ['blog'])} className="text-xs font-bold text-[#dfbe7e] hover:text-white">
                {isAr ? 'كل الأخبار' : 'All news'}
              </Link>
            </div>
            {data.news.length ? (
              <div className="divide-y divide-white/10">
                {data.news.map((article) => (
                  <article key={article.slug} className="py-4 first:pt-0 last:pb-0">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[10px] text-white/45">
                      {article.category ? <span className="text-[#dfbe7e]">{article.category}</span> : null}
                      {formatDate(article.publishedAt, locale) ? <time>{formatDate(article.publishedAt, locale)}</time> : null}
                    </div>
                    <Link
                      href={localePath(locale, ['blog', article.slug])}
                      className="font-bold leading-6 text-white hover:text-[#dfbe7e]"
                    >
                      {article.title}
                    </Link>
                    {article.excerpt ? <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#94a3b8]">{article.excerpt}</p> : null}
                  </article>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-white/50">
                {isAr ? 'لا توجد أخبار منشورة حالياً.' : 'No market news has been published yet.'}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-[#c4a265]/20 bg-[#c4a265]/[0.035] p-5 md:p-6" aria-labelledby="market-search-title">
            <h3 id="market-search-title" className="text-xl font-bold text-white">
              {isAr ? 'بحث متقدم في المخزون' : 'Advanced inventory search'}
            </h3>
            <p className="mt-1 text-xs leading-5 text-white/50">
              {isAr ? 'تصفية مباشرة للإعلانات المنشورة والأسعار المتاحة.' : 'Filter published listings and available asking prices.'}
            </p>
            <form action={localePath(locale, ['cars'])} method="get" className="mt-5 grid grid-cols-2 gap-3">
              <label className="col-span-2 text-xs text-white/70">
                {isAr ? 'بحث بالماركة أو الموديل أو المعرض' : 'Brand, model, or showroom'}
                <input className={`${inputClass} mt-1.5`} type="search" name="q" placeholder={isAr ? 'مثال: تويوتا كورولا' : 'e.g. Toyota Corolla'} />
              </label>
              <label className="text-xs text-white/70">
                {isAr ? 'الماركة' : 'Brand'}
                <select className={`${inputClass} mt-1.5`} name="brand" defaultValue="">
                  <option value="">{isAr ? 'كل الماركات' : 'All brands'}</option>
                  {data.brands.map((brand) => <option key={brand.slug} value={brand.slug}>{brand.name}</option>)}
                </select>
              </label>
              <label className="text-xs text-white/70">
                {isAr ? 'نوع المركبة' : 'Vehicle type'}
                <select className={`${inputClass} mt-1.5`} name="category" defaultValue="">
                  <option value="">{isAr ? 'كل الأنواع' : 'All types'}</option>
                  {data.categories.map((category) => (
                    <option key={category} value={category}>{vehicleCategoryLabel(category, isAr)}</option>
                  ))}
                </select>
              </label>
              <label className="col-span-2 text-xs text-white/70">
                {isAr ? 'نمط الهيكل' : 'Body style'}
                <select className={`${inputClass} mt-1.5`} name="body_type" defaultValue="">
                  <option value="">{isAr ? 'كل أنماط الهيكل (سيدان، SUV، كروس أوفر...)' : 'All body styles (Sedan, SUV, Crossover...)'}</option>
                  {BODY_TYPES.map((bt) => (
                    <option key={bt} value={bt}>{bodyTypeLabel(bt, isAr)}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-white/70">
                {isAr ? 'السعر من (ج.م)' : 'Price from (EGP)'}
                <input className={`${inputClass} mt-1.5`} type="number" min="1" name="price_from" />
              </label>
              <label className="text-xs text-white/70">
                {isAr ? 'السعر إلى (ج.م)' : 'Price to (EGP)'}
                <input className={`${inputClass} mt-1.5`} type="number" min="1" name="price_to" />
              </label>
              <label className="text-xs text-white/70">
                {isAr ? 'سنة الصنع من' : 'Year from'}
                <input className={`${inputClass} mt-1.5`} type="number" min="1900" max="2100" name="year_from" />
              </label>
              <label className="text-xs text-white/70">
                {isAr ? 'سنة الصنع إلى' : 'Year to'}
                <input className={`${inputClass} mt-1.5`} type="number" min="1900" max="2100" name="year_to" />
              </label>
              <button type="submit" className="col-span-2 mt-1 rounded-lg bg-gradient-to-r from-[#dfbe7e] to-[#c4a265] px-4 py-3 text-sm font-black text-black transition hover:brightness-110">
                {isAr ? 'ابحث في المخزون الحالي' : 'Search live inventory'}
              </button>
            </form>
          </section>
        </div>

        <section className="mt-8" aria-labelledby="market-faq-title">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 id="market-faq-title" className="text-xl font-bold text-white">
                {isAr ? '١٠ أسئلة وأجوبة من بيانات السوق الرسمية' : '10 answers grounded in official market data'}
              </h3>
              <p className="mt-1 text-xs text-white/50">
                {isAr
                  ? 'تُحدّث تلقائياً كل ٧٢ ساعة عند نجاح التحقق من المصادر، مع توضيح تاريخ كل قراءة.'
                  : 'Refreshed every 72 hours after source validation; each figure is dated and cited.'}
                {data.briefing
                  ? ` ${isAr ? 'آخر نشر:' : 'Last published:'} ${formatDate(data.briefing.publishedAt, locale) ?? data.briefing.publishedAt}`
                  : ''}
              </p>
            </div>
            <Link href={localePath(locale, ['cars'])} className="text-xs font-bold text-[#dfbe7e] hover:text-white">
              {isAr ? 'أسعار السيارات المنشورة ←' : 'Published vehicle prices →'}
            </Link>
          </div>
          {data.briefing ? (
            <div className="grid gap-3 md:grid-cols-2">
              {data.briefing.questions.map((faq, index) => (
                <details key={`${index}-${faq.question}`} className="group rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
                  <summary className="cursor-pointer list-none font-semibold text-white marker:hidden">
                    <span className="flex items-center justify-between gap-4">
                      <span className="flex gap-3">
                        <span className="font-mono text-xs text-[#dfbe7e]">{String(index + 1).padStart(2, '0')}</span>
                        {faq.question}
                      </span>
                      <span className="text-[#dfbe7e] transition-transform group-open:rotate-45">+</span>
                    </span>
                  </summary>
                  <div className="mt-3 border-t border-white/10 pt-3">
                    <p className="text-sm leading-6 text-[#c5ccd5]">{faq.answer}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <a href={faq.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-white/50 underline decoration-white/20 underline-offset-2 hover:text-white">
                        {isAr ? `المصدر: ${faq.sourceName}` : `Source: ${faq.sourceName}`}
                      </a>
                      <Link href={faq.ctaHref} className="font-bold text-[#dfbe7e] hover:text-white">
                        {faq.ctaLabel} →
                      </Link>
                    </div>
                  </div>
                </details>
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-sm leading-6 text-white/55">
              {isAr
                ? 'سيظهر هنا أول موجز من ١٠ أسئلة وأجوبة بعد التحقق من بيانات البنك الدولي وبيانات خام برنت المنشورة عبر FRED.'
                : 'The first 10-question briefing will appear here after the World Bank and FRED Brent data are successfully verified.'}
            </p>
          )}
        </section>
      </div>
    </section>
  );
}
