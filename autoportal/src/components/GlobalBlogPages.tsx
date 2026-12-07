import type { Metadata } from 'next';
import Link from 'next/link';
import { localePath, type SiteLocale } from '@/lib/site-locale';
import {
  excerptFor, getPublishedPost, listBlogCategories, listBlogTags, listPublishedPosts,
  localized, markdownToSafeHtml, BLOG_WIDGETS, type BlogWidget, type GlobalBlogPost,
} from '@/lib/global-blog';
import { cachePublicRead, queryOne } from '@/lib/db';
import { getRequestPortalBrand } from '@/lib/request-brand';
import BlogCarousel from '@/components/BlogCarousel';

const language = (locale: SiteLocale) => locale === 'ar' ? 'ar-EG' : 'en';
const dateLabel = (value: string | null, locale: SiteLocale) => value
  ? new Intl.DateTimeFormat(language(locale), { dateStyle: 'long' }).format(new Date(value))
  : '';

async function enabledWidgets(): Promise<BlogWidget[]> {
  return cachePublicRead('blog:widgets:v1', 300, async () => {
    const row = await queryOne<{ widgets: string }>('SELECT widgets FROM global_blog_settings WHERE id = 1');
    try {
      const raw = JSON.parse(row?.widgets ?? '["carousel","search","recent","categories","tags"]') as unknown;
      if (Array.isArray(raw)) {
        return raw.filter((v): v is BlogWidget => typeof v === 'string' && BLOG_WIDGETS.includes(v as BlogWidget));
      }
      if (raw && typeof raw === 'object' && 'widgets' in raw && Array.isArray((raw as { widgets: unknown }).widgets)) {
        return (raw as { widgets: unknown[] }).widgets.filter((v): v is BlogWidget => typeof v === 'string' && BLOG_WIDGETS.includes(v as BlogWidget));
      }
      return [...BLOG_WIDGETS];
    } catch {
      return [...BLOG_WIDGETS];
    }
  });
}

export async function GlobalBlogIndex({
  locale,
  searchParams,
}: {
  locale: SiteLocale;
  searchParams: { q?: string; category?: string; tag?: string };
}) {
  const [posts, categories, tags, widgets, recent] = await Promise.all([
    listPublishedPosts(locale, { search: searchParams.q, category: searchParams.category, tag: searchParams.tag }),
    listBlogCategories(),
    listBlogTags(),
    enabledWidgets(),
    listPublishedPosts(locale, { limit: 5 }),
  ]);
  const isAr = locale === 'ar';
  const localizedPosts = posts.filter((post) => localized(post, 'title', 'title_ar', locale));
  const localizedRecent = recent.filter((post) => localized(post, 'title', 'title_ar', locale));
  const localizedCategories = categories.filter((category) => localized(category, 'name', 'name_ar', locale));
  const localizedTags = tags.filter((tag) => localized(tag, 'name', 'name_ar', locale));
  return (
    <main className="blog-index-page" dir={isAr ? 'rtl' : 'ltr'}>
      <header className="blog-index-header">
        <p className="home-section-kicker">{isAr ? 'أوتو بورتال · المقالات' : 'AUTOPORTAL · JOURNAL'}</p>
        <h1>{isAr ? 'المقالات والأخبار' : 'Stories & news'}</h1>
        <p>
          {isAr ? 'رؤى وأدلة وأخبار من عالم السيارات.' : 'Insights, guides, and news from the automotive world.'}
        </p>
      </header>

      {widgets.includes('carousel') && localizedPosts.length ? (
        <BlogCarousel posts={localizedPosts.slice(0, 5)} locale={locale} />
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section>
          {localizedPosts.length ? (
            <div className="grid gap-5 md:grid-cols-2">
              {localizedPosts.map((post) => <PostCard key={post.id} post={post} locale={locale} />)}
            </div>
          ) : (
            <p className="public-empty-state">
              {isAr ? 'لا توجد مقالات تطابق اختيارك.' : 'No posts match your filters.'}
            </p>
          )}
        </section>
        <aside className="blog-widget-stack">
          {widgets.map((widget) => {
            if (widget === 'carousel') return null;
            if (widget === 'search') return <SearchWidget key={widget} locale={locale} />;
            if (widget === 'recent') return (
              <Widget key={widget} title={isAr ? 'أحدث المقالات' : 'Recent posts'}>
                <ul className="space-y-2 text-sm">
                  {localizedRecent.map((post) => (
                    <li key={post.id}><Link className="hover:underline" href={localePath(locale, ['blog', post.slug])}>{localized(post, 'title', 'title_ar', locale)}</Link></li>
                  ))}
                </ul>
              </Widget>
            );
            if (widget === 'categories') return (
              <Widget key={widget} title={isAr ? 'التصنيفات' : 'Categories'}>
                <ul className="space-y-2 text-sm">
                  {localizedCategories.map((category) => (
                    <li key={category.id}>
                      <Link href={localePath(locale, ['blog']) + `?category=${encodeURIComponent(category.slug)}`} className="flex justify-between gap-2 hover:underline">
                        <span>{localized(category, 'name', 'name_ar', locale)}</span><span className="opacity-50">{category.post_count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Widget>
            );
            return (
              <Widget key={widget} title={isAr ? 'الوسوم' : 'Tags'}>
                <div className="flex flex-wrap gap-2">
                  {localizedTags.map((tag) => (
                    <Link key={tag.id} href={localePath(locale, ['blog']) + `?tag=${encodeURIComponent(tag.slug)}`} className="rounded-full border border-[var(--line)] px-2.5 py-1 text-xs hover:bg-[var(--gold-glass)]">
                      {localized(tag, 'name', 'name_ar', locale)}
                    </Link>
                  ))}
                </div>
              </Widget>
            );
          })}
        </aside>
      </div>
    </main>
  );
}

export async function GlobalBlogPostPage({ slug, locale }: { slug: string; locale: SiteLocale }) {
  const [post, portalBrand] = await Promise.all([getPublishedPost(slug), getRequestPortalBrand()]);
  if (!post) return null;
  const title = localized(post, 'title', 'title_ar', locale);
  const content = localized(post, 'content', 'content_ar', locale);
  const excerpt = excerptFor(post, locale);
  const imageAlt = localized(post, 'featured_image_alt', 'featured_image_alt_ar', locale) || title;
  const sourceName = localized(post, 'source_name', 'source_name_ar', locale);
  const takeaways = localized(post, 'key_takeaways', 'key_takeaways_ar', locale)
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 6);
  const articleUrl = `${portalBrand.baseUrl}${localePath(locale, ['blog', post.slug])}`;
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'NewsArticle',
        headline: title,
        description: excerpt || title,
        url: articleUrl,
        mainEntityOfPage: { '@type': 'WebPage', '@id': articleUrl },
        inLanguage: locale === 'ar' ? 'ar-EG' : 'en-US',
        datePublished: post.published_at ?? post.created_at ?? undefined,
        dateModified: post.updated_at ?? post.published_at ?? post.created_at ?? undefined,
        ...(post.featured_image_url
          ? {
              image: [
                post.featured_image_url.startsWith('http')
                  ? post.featured_image_url
                  : `${portalBrand.baseUrl}${post.featured_image_url}`,
              ],
            }
          : {}),
        author: {
          '@type': 'Person',
          name: post.author_name || `${portalBrand.nameEn} Editorial`,
        },
        publisher: {
          '@type': 'Organization',
          name: portalBrand.nameEn,
          url: portalBrand.baseUrl,
          logo: { '@type': 'ImageObject', url: `${portalBrand.baseUrl}${portalBrand.defaultLogoDark}` },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: locale === 'ar' ? 'الرئيسية' : 'Home', item: `${portalBrand.baseUrl}${localePath(locale, [])}` },
          { '@type': 'ListItem', position: 2, name: locale === 'ar' ? 'المقالات والأخبار' : 'Journal', item: `${portalBrand.baseUrl}${localePath(locale, ['blog'])}` },
          { '@type': 'ListItem', position: 3, name: title, item: articleUrl },
        ],
      },
    ],
  };
  return (
    <main className="blog-post-page" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <Link href={localePath(locale, ['blog'])} className="text-sm text-[var(--gold)] hover:underline">
        {locale === 'ar' ? '← العودة للمقالات' : '← Back to stories'}
      </Link>
      <article className="blog-post-article">
        <header className="blog-story-header">
          {post.category_slug ? (
            <Link className="text-xs font-bold uppercase tracking-wider text-[var(--gold)]" href={localePath(locale, ['blog']) + `?category=${encodeURIComponent(post.category_slug)}`}>
              {localized(post, 'category_name', 'category_name_ar', locale)}
            </Link>
          ) : null}
          <h1 className="mt-2 font-display text-4xl font-bold leading-tight sm:text-5xl">{title}</h1>
          {excerpt ? <p className="mt-5 text-lg leading-8 text-[var(--ink-soft)]">{excerpt}</p> : null}
          <div className="blog-post-meta">
            {post.author_name ? <span>{post.author_name}</span> : null}
            {post.published_at ? <time dateTime={post.published_at}>{dateLabel(post.published_at, locale)}</time> : null}
            {post.source_published_at ? (
              <time dateTime={post.source_published_at}>
                {locale === 'ar' ? 'تاريخ المصدر:' : 'Source date:'} {dateLabel(post.source_published_at, locale)}
              </time>
            ) : null}
            <span>{post.reading_time} {locale === 'ar' ? 'دقيقة للقراءة' : 'min read'}</span>
            {post.verified_at ? (
              <span>
                {locale === 'ar' ? 'تم التحقق:' : 'Verified:'} {dateLabel(post.verified_at, locale)}
              </span>
            ) : null}
          </div>
          {post.source_url ? (
            <a className="blog-source-link" href={post.source_url} target="_blank" rel="noopener noreferrer">
              {locale === 'ar' ? 'المصدر الأصلي' : 'Original source'}
              {sourceName ? ` · ${sourceName}` : ''}
              <span aria-hidden> ↗</span>
            </a>
          ) : null}
        </header>
        {post.featured_image_url ? (
          <figure className="blog-story-image">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.featured_image_url} alt={imageAlt} />
            {post.image_credit || post.image_license ? (
              <figcaption>
                {post.image_credit ? `${locale === 'ar' ? 'الصورة:' : 'Image:'} ${post.image_credit}` : null}
                {post.image_credit && post.image_license ? ' · ' : null}
                {post.image_license}
              </figcaption>
            ) : null}
          </figure>
        ) : null}
        {takeaways.length ? (
          <section className="blog-takeaways" aria-label={locale === 'ar' ? 'أهم النقاط' : 'Key takeaways'}>
            <h2>{locale === 'ar' ? 'أهم النقاط' : 'Key takeaways'}</h2>
            <ul>{takeaways.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul>
          </section>
        ) : null}
        <div className="blog-prose mt-8" dangerouslySetInnerHTML={{ __html: markdownToSafeHtml(content) }} />
        {post.tags?.length ? (
          <div className="mt-8 flex flex-wrap gap-2">
            {post.tags.map((tag) => <Link key={tag.id} href={localePath(locale, ['blog']) + `?tag=${encodeURIComponent(tag.slug)}`} className="rounded-full border px-3 py-1 text-xs">{localized(tag, 'name', 'name_ar', locale)}</Link>)}
          </div>
        ) : null}
      </article>
    </main>
  );
}

export async function blogPostMetadata(slug: string, locale: SiteLocale): Promise<Metadata> {
  const post = await getPublishedPost(slug);
  if (!post) return { title: locale === 'ar' ? 'المقال غير موجود' : 'Post not found' };
  const title = (locale === 'ar' ? post.seo_title_ar : post.seo_title)
    || localized(post, 'title', 'title_ar', locale);
  const description = (locale === 'ar' ? post.seo_description_ar : post.seo_description)
    || (locale === 'ar' ? post.excerpt_ar : post.excerpt)
    || excerptFor(post, locale);
  return {
    title,
    description,
    keywords: post.meta_keywords?.split(',').map((keyword) => keyword.trim()).filter(Boolean),
    openGraph: {
      type: 'article',
      title,
      description,
      publishedTime: post.published_at ?? undefined,
      authors: post.author_name ? [post.author_name] : undefined,
      images: post.featured_image_url ? [post.featured_image_url] : undefined,
    },
  };
}

function PostCard({ post, locale }: { post: GlobalBlogPost; locale: SiteLocale }) {
  const title = localized(post, 'title', 'title_ar', locale);
  return (
    <article className="blog-post-card">
      {post.featured_image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="h-52 w-full object-cover" src={post.featured_image_url} alt="" loading="lazy" />
      ) : null}
      <div className="blog-post-card-copy">
        {post.category_slug ? <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--gold)]">{localized(post, 'category_name', 'category_name_ar', locale)}</span> : null}
        <h2 className="font-display text-xl font-bold"><Link href={localePath(locale, ['blog', post.slug])} className="hover:underline">{title}</Link></h2>
        <p className="text-sm leading-7 text-[var(--ink-soft)]">{excerptFor(post, locale)}</p>
        <div className="flex justify-between text-xs text-[var(--ink-soft)]">
          <span>{post.author_name}</span>
          <span>{post.reading_time} {locale === 'ar' ? 'دقيقة' : 'min'}</span>
        </div>
      </div>
    </article>
  );
}

function SearchWidget({ locale }: { locale: SiteLocale }) {
  return (
    <Widget title={locale === 'ar' ? 'بحث' : 'Search'}>
      <form action={localePath(locale, ['blog'])} className="flex gap-2">
        <input name="q" maxLength={120} className="min-w-0 flex-1 rounded border px-2 py-2 text-sm" placeholder={locale === 'ar' ? 'ابحث عن مقال…' : 'Search stories…'} />
        <button className="rounded bg-[var(--gold)] px-3 text-sm font-bold text-white" type="submit">{locale === 'ar' ? 'بحث' : 'Go'}</button>
      </form>
    </Widget>
  );
}

function Widget({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="blog-widget"><h2>{title}</h2>{children}</section>;
}

export async function globalBlogMetadata(locale: SiteLocale): Promise<Metadata> {
  return {
    title: locale === 'ar' ? 'المقالات والأخبار | أوتو بورتال' : 'Stories & news | AutoPortal',
    description: locale === 'ar' ? 'رؤى وأدلة وأخبار من عالم السيارات.' : 'Insights, guides, and news from the automotive world.',
  };
}
