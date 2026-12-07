import { cachePublicRead, execute, purgePublicCachePrefix, query, queryOne } from '@/lib/db';
import {
  listHomepageCarouselArticles,
  listPublishedPosts,
  localized,
  slugify,
  type RelatedBlogArticle,
} from '@/lib/global-blog';
import {
  loadLatestMarketBriefing,
  refreshMarketBriefing,
  type MarketBriefingRefreshResult,
} from '@/lib/market-briefing';
import {
  loadPortalPageState,
  savePortalPage,
  type AutoNewsSettings,
  type PlatformNewsItem,
  type PortalCarouselSlide,
} from '@/lib/portal-site';
import { localePath, type SiteLocale } from '@/lib/site-locale';
import { normalizePortalWatermark, resolvePortalBrand } from '@/lib/portal-brand';
import type { Slide } from '@/lib/minisite';

const FALLBACK_NEWS_BG = '/images/market-news-egypt.svg';

export interface ScheduledNewsQueueItem {
  id: string;
  slug: string;
  title: string;
  title_ar: string | null;
  status: 'draft' | 'scheduled' | 'published';
  published_at: string | null;
  featured_image_url: string | null;
  featured_in_home_carousel: number;
  source_name: string | null;
  source_url: string | null;
  meta_keywords: string | null;
  created_at: string;
}

interface ParsedFeedEntry {
  title: string;
  link: string;
  publishedAt: string | null;
  sourceName: string | null;
  summary: string;
}

function normalizeKeywords(keywords: string[]): string[] {
  return [...new Set(keywords.map((k) => k.trim()).filter(Boolean))];
}

function keywordScore(haystack: string, keywords: string[]): number {
  if (!keywords.length) return 0;
  const lower = haystack.toLowerCase();
  let score = 0;
  for (const kw of keywords) {
    if (lower.includes(kw.toLowerCase())) score++;
  }
  return score;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const m = re.exec(block);
  return m ? decodeXmlEntities(m[1]) : '';
}

function extractAttrLink(block: string): string {
  const m = /<link\b[^>]*\bhref=["']([^"']+)["'][^>]*\/?>/i.exec(block);
  return m ? m[1].trim() : '';
}

function isSafeExternalFeedUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return false;
    const host = url.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function parseRssOrAtomEntries(xml: string): ParsedFeedEntry[] {
  const items: ParsedFeedEntry[] = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  for (const block of itemMatches) {
    const title = extractTag(block, 'title');
    const link = extractTag(block, 'link');
    const pubDate = extractTag(block, 'pubDate');
    const sourceName = extractTag(block, 'source') || null;
    const description = extractTag(block, 'description');
    if (title && /^https:\/\//i.test(link)) {
      const parsedDate = pubDate ? new Date(pubDate) : null;
      items.push({
        title: title.slice(0, 220),
        link,
        publishedAt: parsedDate && Number.isFinite(parsedDate.valueOf()) ? parsedDate.toISOString() : null,
        sourceName: sourceName?.slice(0, 120) || null,
        summary: description.slice(0, 320),
      });
    }
  }
  if (items.length) return items;

  const entryMatches = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? [];
  for (const block of entryMatches) {
    const title = extractTag(block, 'title');
    const link = extractTag(block, 'link') || extractAttrLink(block);
    const pubDate = extractTag(block, 'published') || extractTag(block, 'updated');
    const summary = extractTag(block, 'summary') || extractTag(block, 'content');
    if (title && /^https:\/\//i.test(link)) {
      const parsedDate = pubDate ? new Date(pubDate) : null;
      items.push({
        title: title.slice(0, 220),
        link,
        publishedAt: parsedDate && Number.isFinite(parsedDate.valueOf()) ? parsedDate.toISOString() : null,
        sourceName: null,
        summary: summary.slice(0, 320),
      });
    }
  }
  return items;
}

/**
 * Dynamically builds up-to-date homepage carousel news slides and ticker items
 * from verified D1 records, filtered and prioritized by admin `keywords`
 * and `lookbackDays`.
 */
export async function buildLiveAutomatedNews(
  locale: SiteLocale,
  settings: AutoNewsSettings,
): Promise<{
  carouselSlides: PortalCarouselSlide[];
  ribbonItems: PlatformNewsItem[];
}> {
  const cacheKey = `home:auto-news:v1:${locale}:${settings.lastRefreshedAt ?? '0'}:${settings.maxAutoSlides ?? 4}:${settings.lookbackDays ?? 14}:${settings.includeBlogCarouselSlides ? 1 : 0}:${settings.includeMarketPulseSlides ? 1 : 0}:${settings.autoSyncNewsRibbon ? 1 : 0}:${(settings.keywords ?? []).join(',')}`;
  return cachePublicRead(cacheKey, 300, () => buildLiveAutomatedNewsUncached(locale, settings));
}

async function buildLiveAutomatedNewsUncached(
  locale: SiteLocale,
  settings: AutoNewsSettings,
): Promise<{
  carouselSlides: PortalCarouselSlide[];
  ribbonItems: PlatformNewsItem[];
}> {
  const maxSlides = Math.min(Math.max(settings.maxAutoSlides || 4, 1), 10);
  const lookbackDays = Math.min(Math.max(settings.lookbackDays || 14, 1), 90);
  const keywords = normalizeKeywords(settings.keywords || []);
  const fallbackBg = settings.defaultNewsBackgroundUrl || FALLBACK_NEWS_BG;
  const cutoffIso = new Date(Date.now() - lookbackDays * 24 * 60 * 60 * 1000).toISOString();

  const [
    featuredArticles,
    latestPosts,
    challengerStats,
    topChallengerHero,
    briefing,
  ] = await Promise.all([
    settings.includeBlogCarouselSlides
      ? listHomepageCarouselArticles(locale, Math.max(maxSlides * 2, 8))
      : Promise.resolve([] as RelatedBlogArticle[]),
    settings.autoSyncNewsRibbon
      ? listPublishedPosts(locale, { limit: 10 })
      : Promise.resolve([]),
    settings.includeMarketPulseSlides || settings.autoSyncNewsRibbon
      ? queryOne<{
          challenger_brands: number;
          ckd_brands: number;
          official_lists: number;
        }>(
          `SELECT
             (SELECT COUNT(*) FROM businesses
               WHERE type_id = 'vehicle_brand' AND published = 1 AND status = 'active'
                 AND json_extract(custom_data, '$.sec_1_identity.egypt_market_status')
                     IN ('new_entrant', 'competing_challenger', 'upcoming_announced')) AS challenger_brands,
             (SELECT COUNT(*) FROM businesses
               WHERE type_id = 'vehicle_brand' AND published = 1 AND status = 'active'
                 AND CAST(COALESCE(json_extract(custom_data, '$.sec_1_identity.local_assembly'), 0) AS INTEGER) = 1) AS ckd_brands,
             (SELECT COUNT(DISTINCT model_business_id) FROM unit_offers
               WHERE authority = 'agency_official' AND published = 1
                 AND (price_from_egp IS NOT NULL OR price_to_egp IS NOT NULL)) AS official_lists`,
        )
      : Promise.resolve(null),
    settings.includeMarketPulseSlides
      ? queryOne<{ hero_url: string; brand_name: string; brand_name_ar: string | null }>(
          `SELECT vg.url AS hero_url, br.name AS brand_name, br.name_ar AS brand_name_ar
             FROM vendor_gallery vg
             JOIN businesses m ON m.id = vg.business_id AND m.type_id = 'vehicle_model' AND m.published = 1
             JOIN businesses br ON br.id = m.parent_business_id AND br.type_id = 'vehicle_brand' AND br.published = 1
            WHERE vg.is_hero = 1 AND vg.approval_status = 'approved' AND vg.url IS NOT NULL AND vg.url <> ''
              AND json_extract(br.custom_data, '$.sec_1_identity.egypt_market_status')
                  IN ('new_entrant', 'competing_challenger', 'upcoming_announced')
            ORDER BY m.created_at DESC
            LIMIT 1`,
        )
      : Promise.resolve(null),
    settings.includeMarketPulseSlides
      ? loadLatestMarketBriefing(locale).catch(() => null)
      : Promise.resolve(null),
  ]);

  const topChallengerBrands = settings.includeMarketPulseSlides
    ? await query<{ name: string; name_ar: string | null }>(
        `SELECT name, name_ar
           FROM businesses
          WHERE type_id = 'vehicle_brand' AND published = 1 AND status = 'active'
            AND json_extract(custom_data, '$.sec_1_identity.egypt_market_status')
                IN ('new_entrant', 'competing_challenger', 'upcoming_announced')
          ORDER BY name
          LIMIT 6`,
      )
    : [];

  // Filter featured articles by lookbackDays when publishedAt is present, and rank by keyword match
  const windowArticles = featuredArticles.filter((a) => !a.publishedAt || a.publishedAt >= cutoffIso);
  const sourceArticles = (windowArticles.length ? windowArticles : featuredArticles).sort((a, b) => {
    const scoreA = keywordScore(`${a.title} ${a.excerpt} ${a.category || ''}`, keywords);
    const scoreB = keywordScore(`${b.title} ${b.excerpt} ${b.category || ''}`, keywords);
    return scoreB - scoreA;
  });

  const slides: PortalCarouselSlide[] = [];

  if (settings.includeBlogCarouselSlides) {
    for (const article of sourceArticles) {
      slides.push({
        id: `auto-blog-${article.id}`,
        media_type: 'image',
        url: article.featuredImageUrl || fallbackBg,
        badge_ar: article.category ? `📰 ${article.category}` : '📰 أخبار أوتوفيون',
        badge_en: article.category ? `📰 ${article.category}` : '📰 AutoFyon News',
        title_ar: article.title,
        title_en: article.title,
        caption_ar: article.excerpt || undefined,
        caption_en: article.excerpt || undefined,
        cta_text_ar: 'اقرأ التقرير الكامل ←',
        cta_text_en: 'Read Full Report →',
        cta_link: article.detailUrl,
        animation: 'fade',
        imageFit: 'cover',
        imagePosition: 'center',
        overlayOpacity: 0.64,
        active: true,
      });
    }
  }

  if (settings.includeMarketPulseSlides) {
    const challengerCount = challengerStats?.challenger_brands ?? 0;
    const ckdCount = challengerStats?.ckd_brands ?? 0;
    const officialLists = challengerStats?.official_lists ?? 0;

    if (challengerCount > 0 && slides.length < maxSlides) {
      const namesAr = topChallengerBrands.slice(0, 4).map((b) => b.name_ar || b.name).join(' · ');
      const namesEn = topChallengerBrands.slice(0, 4).map((b) => b.name).join(' · ');
      slides.push({
        id: 'auto-pulse-challengers',
        media_type: 'image',
        url: topChallengerHero?.hero_url || fallbackBg,
        badge_ar: '🚀 علامات صاعدة ومنافسة في مصر',
        badge_en: '🚀 Rising & Competing Brands in Egypt',
        title_ar: `${challengerCount.toLocaleString('ar-EG')} علامة سيارات جديدة ومنافسة في السوق المصري`,
        title_en: `${challengerCount.toLocaleString('en-EG')} Competing & Rising Automakers in Egypt`,
        caption_ar: namesAr
          ? `تغطية محدثة تشمل: ${namesAr}${ckdCount > 0 ? ` — منها ${ckdCount} علامات بتجميع محلي` : ''}`
          : undefined,
        caption_en: namesEn
          ? `Live coverage including ${namesEn}${ckdCount > 0 ? ` — ${ckdCount} with local assembly` : ''}`
          : undefined,
        cta_text_ar: 'استكشف العلامات المنافسة ←',
        cta_text_en: 'Explore Competing Brands →',
        cta_link: '/brands?market_status=new_entrant,competing_challenger,upcoming_announced',
        animation: 'kenburns',
        imageFit: 'cover',
        imagePosition: 'center',
        overlayOpacity: 0.62,
        active: true,
      });
    }

    if (officialLists > 0 && slides.length < maxSlides) {
      slides.push({
        id: 'auto-pulse-official-lists',
        media_type: 'image',
        url: fallbackBg,
        badge_ar: '📊 تحديثات الأسعار والوكلاء',
        badge_en: '📊 Official Price Lists Live',
        title_ar: `${officialLists.toLocaleString('ar-EG')} طراز بقوائم أسعار رسمية محدثة من الوكلاء`,
        title_en: `${officialLists.toLocaleString('en-EG')} Models with Published Official Agency Pricing`,
        caption_ar: 'قارن المواصفات وفئات الضمان وأسعار التسليم الرسمية مباشرة عبر شبكة الوكلاء والمعارض',
        caption_en: 'Compare trims, warranty coverage, and official dealer delivery pricing across Egypt',
        cta_text_ar: 'تصفح السيارات المصنفة ←',
        cta_text_en: 'Browse Classified Vehicles →',
        cta_link: '/cars',
        animation: 'zoom',
        imageFit: 'cover',
        imagePosition: 'center',
        overlayOpacity: 0.65,
        active: true,
      });
    }

    if (briefing && slides.length < maxSlides) {
      const leadQ = briefing.questions[0];
      slides.push({
        id: `auto-pulse-briefing-${briefing.publishedAt.slice(0, 10)}`,
        media_type: 'image',
        url: fallbackBg,
        badge_ar: '🌐 نشرة مؤشرات السوق الاقتصادية',
        badge_en: '🌐 Live Egypt Market Indicators',
        title_ar: leadQ?.question || 'مؤشرات سوق السيارات والاقتصاد في مصر',
        title_en: leadQ?.question || 'Egypt Automotive & Macroeconomic Briefing',
        caption_ar: leadQ?.answer,
        caption_en: leadQ?.answer,
        cta_text_ar: 'اطلع على النشرة الكاملة ←',
        cta_text_en: 'View Full Briefing →',
        cta_link: '/#market-insights-title',
        animation: 'fade',
        imageFit: 'cover',
        imagePosition: 'center',
        overlayOpacity: 0.68,
        active: true,
      });
    }
  }

  const ribbonItems: PlatformNewsItem[] = [];
  if (settings.autoSyncNewsRibbon) {
    const windowPosts = latestPosts
      .filter((p) => !p.published_at || p.published_at >= cutoffIso)
      .sort((a, b) => {
        const sA = keywordScore(`${a.title} ${a.title_ar ?? ''} ${a.meta_keywords ?? ''}`, keywords);
        const sB = keywordScore(`${b.title} ${b.title_ar ?? ''} ${b.meta_keywords ?? ''}`, keywords);
        return sB - sA;
      });
    for (const post of (windowPosts.length ? windowPosts : latestPosts).slice(0, 5)) {
      const arTitle = post.title_ar?.trim() || post.title;
      const enTitle = localized(post, 'title', 'title_ar', 'en') || post.title;
      ribbonItems.push({
        id: `auto-ribbon-post-${post.id}`,
        textAr: `📰 ${arTitle}`,
        textEn: `📰 ${enTitle}`,
        linkUrl: post.article_detail_url_ar || post.article_detail_url || localePath('ar', ['blog', post.slug]),
      });
    }
    const challengerCount = challengerStats?.challenger_brands ?? 0;
    if (challengerCount > 0) {
      ribbonItems.push({
        id: 'auto-ribbon-challengers',
        textAr: `🚀 ${challengerCount} علامة جديدة ومنافسة متاحة للمقارنة في مصر`,
        textEn: `🚀 ${challengerCount} competing & rising brands compared in Egypt`,
        linkUrl: '/brands?market_status=new_entrant,competing_challenger',
      });
    }
    const officialLists = challengerStats?.official_lists ?? 0;
    if (officialLists > 0) {
      ribbonItems.push({
        id: 'auto-ribbon-official',
        textAr: `📊 ${officialLists} موديل بقوائم أسعار الوكلاء المعتمدة`,
        textEn: `📊 ${officialLists} models with verified agency price lists`,
        linkUrl: '/cars',
      });
    }
  }

  return {
    carouselSlides: slides.slice(0, maxSlides),
    ribbonItems,
  };
}

/** Converts normalized PortalCarouselSlide + Slide metadata for GalleryCarousel rendering. */
export function portalSlideToCarouselSlide(
  slide: PortalCarouselSlide,
  index: number,
  locale: SiteLocale,
  watermark?: string,
): Slide {
  const isAr = locale === 'ar';
  const title = (isAr ? slide.title_ar : slide.title_en) || slide.title_ar || slide.title_en || 'AutoFyon';
  const caption = (isAr ? slide.caption_ar : slide.caption_en) ?? null;

  return {
    id: slide.id,
    mediaType: slide.media_type,
    videoId: null,
    url: slide.url,
    fieldKey: `portal_slide_${index}`,
    fieldSectionId: 'portal_hero',
    eyebrow: (isAr ? slide.badge_ar : slide.badge_en) || (isAr ? 'أخبار السوق' : 'Market News'),
    title,
    note: caption,
    caption,
    imageAlt: title,
    isHero: index === 0 ? 1 : 0,
    placeholder: false,
    startTime: slide.startTime,
    endTime: slide.endTime,
    ctaText: (isAr ? slide.cta_text_ar : slide.cta_text_en) ?? null,
    ctaLink: slide.cta_link ?? null,
    animation: slide.animation ?? 'fade',
    imageFit: slide.imageFit ?? 'cover',
    imagePosition: slide.imagePosition ?? 'center',
    overlayOpacity: slide.overlayOpacity,
    captionBg: slide.captionBg,
    displayMode: slide.displayMode,
    holdMs: slide.holdMs,
    watermark: normalizePortalWatermark(slide.watermark ?? watermark, resolvePortalBrand()),
  };
}

export async function listScheduledNewsQueue(): Promise<ScheduledNewsQueueItem[]> {
  return query<ScheduledNewsQueueItem>(
    `SELECT id, slug, title, title_ar, status, published_at, featured_image_url,
            featured_in_home_carousel, source_name, source_url, meta_keywords, created_at
       FROM global_blog_posts
      WHERE status IN ('scheduled', 'draft')
      ORDER BY CASE status WHEN 'scheduled' THEN 0 ELSE 1 END,
               COALESCE(published_at, created_at) ASC
      LIMIT 40`,
  );
}

/**
 * Harvests headlines matching `settings.keywords` within `settings.lookbackDays`
 * from admin RSS feeds (and Google News Egypt RSS for configured keywords) and
 * enqueues unseen items into `global_blog_posts` (draft / scheduled / published)
 * staggered by `settings.scheduleSpacingHours`.
 */
export async function harvestKeywordNewsToSchedule(
  settings: AutoNewsSettings,
): Promise<{ fetched: number; queued: number; errors: string[] }> {
  const keywords = normalizeKeywords(settings.keywords || []);
  const customFeeds = (settings.rssFeedUrls || []).filter(isSafeExternalFeedUrl);
  if (!settings.enableExternalNewsFetch || (!keywords.length && !customFeeds.length)) {
    return { fetched: 0, queued: 0, errors: [] };
  }

  const lookbackDays = Math.min(Math.max(settings.lookbackDays || 14, 1), 90);
  const cutoffMs = Date.now() - lookbackDays * 24 * 60 * 60 * 1000;
  const feedUrls: string[] = [...customFeeds];

  if (keywords.length) {
    const queryTerm = encodeURIComponent(`(${keywords.slice(0, 6).join(' OR ')}) (سيارات OR مصر OR automotive OR egypt) when:${lookbackDays}d`);
    feedUrls.push(`https://news.google.com/rss/search?q=${queryTerm}&hl=ar&gl=EG&ceid=EG:ar`);
  }

  const collected: ParsedFeedEntry[] = [];
  const errors: string[] = [];

  for (const url of feedUrls.slice(0, 6)) {
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' },
        signal: AbortSignal.timeout(12_000),
        cache: 'no-store',
      });
      if (!res.ok) {
        errors.push(`${url}: HTTP ${res.status}`);
        continue;
      }
      const xml = await res.text();
      collected.push(...parseRssOrAtomEntries(xml.slice(0, 600_000)));
    } catch (err) {
      errors.push(`${url}: ${err instanceof Error ? err.message : 'fetch error'}`);
    }
  }

  const existing = await query<{ slug: string; source_url: string | null }>(
    'SELECT slug, source_url FROM global_blog_posts',
  );
  const seenUrls = new Set(existing.map((r) => r.source_url).filter(Boolean));
  const seenSlugs = new Set(existing.map((r) => r.slug));

  const spacingMs = Math.min(Math.max(settings.scheduleSpacingHours || 6, 1), 72) * 3600 * 1000;
  const nowMs = Date.now();
  let queued = 0;

  for (const entry of collected) {
    if (queued >= 8) break;
    if (seenUrls.has(entry.link)) continue;
    if (entry.publishedAt) {
      const pubMs = Date.parse(entry.publishedAt);
      if (Number.isFinite(pubMs) && pubMs < cutoffMs) continue;
    }

    const hay = `${entry.title} ${entry.summary}`;
    const matched = keywords.filter((k) => hay.toLowerCase().includes(k.toLowerCase()));
    if (keywords.length && !matched.length && customFeeds.length === 0) continue;

    const baseSlug = slugify(entry.title) || `news-${Date.now()}-${queued}`;
    let candidateSlug = baseSlug;
    let suffix = 1;
    while (seenSlugs.has(candidateSlug)) {
      candidateSlug = `${baseSlug.slice(0, 88)}-${suffix++}`;
    }
    seenSlugs.add(candidateSlug);
    seenUrls.add(entry.link);

    const status = settings.autoQueueStatus || 'scheduled';
    const scheduledIso = status === 'scheduled'
      ? new Date(nowMs + (queued + 1) * spacingMs).toISOString()
      : status === 'published'
        ? new Date().toISOString()
        : null;

    const safeExcerpt = entry.summary
      ? entry.summary.slice(0, 220)
      : entry.sourceName
        ? `تقرير إخباري عبر ${entry.sourceName}`
        : 'خبر سوق السيارات';
    const contentBody = [
      entry.summary || entry.title,
      '',
      entry.sourceName
        ? `Source: ${entry.sourceName} — [Read original article](${entry.link})`
        : `[Read original article](${entry.link})`,
    ].join('\n');

    await execute(
      `INSERT INTO global_blog_posts
         (id, slug, title, title_ar, excerpt, excerpt_ar, content, content_ar,
          featured_image_url, source_name, source_name_ar, source_url, source_published_at,
          verified_at, author_name, status, published_at, meta_keywords,
          featured_in_home_carousel, reading_time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, ?, ?, ?, ?, 1)`,
      [
        `post_${crypto.randomUUID().slice(0, 12)}`,
        candidateSlug,
        entry.title,
        entry.title,
        safeExcerpt,
        safeExcerpt,
        contentBody,
        contentBody,
        settings.defaultNewsBackgroundUrl || FALLBACK_NEWS_BG,
        entry.sourceName,
        entry.sourceName,
        entry.link,
        entry.publishedAt,
        'AutoFyon News Engine',
        status,
        scheduledIso,
        (matched.length ? matched : keywords).join(', '),
        settings.featureHarvestedInCarousel ? 1 : 0,
      ],
    );
    queued++;
  }

  return { fetched: collected.length, queued, errors };
}

export interface AutoNewsRefreshSummary {
  briefing: MarketBriefingRefreshResult | { status: 'error'; message: string };
  harvest: { fetched: number; queued: number; errors: string[] };
  refreshedAt: string;
  generatedSlidesCount: number;
  generatedRibbonCount: number;
}

/**
 * Refreshes macro briefings (World Bank / FRED), harvests keyword news within the
 * configured lookback window into the scheduled queue, and stamps lastRefreshedAt.
 */
export async function runAutomatedNewsRefresh(
  options: { forceBriefing?: boolean } = {},
): Promise<AutoNewsRefreshSummary> {
  const state = await loadPortalPageState();
  const settings = state.draft.autoNewsSettings;

  let briefingResult: AutoNewsRefreshSummary['briefing'];
  try {
    briefingResult = await refreshMarketBriefing({ force: options.forceBriefing });
  } catch (err) {
    briefingResult = {
      status: 'error',
      message: err instanceof Error ? err.message : 'Briefing refresh failed',
    };
  }

  const harvest = await harvestKeywordNewsToSchedule(settings).catch((err) => ({
    fetched: 0,
    queued: 0,
    errors: [err instanceof Error ? err.message : 'Harvest error'],
  }));

  const refreshedAt = new Date().toISOString();
  purgePublicCachePrefix('home:auto-news:');
  purgePublicCachePrefix('blog:');
  const preview = await buildLiveAutomatedNewsUncached('ar', settings);

  await savePortalPage(state.published ? 'publish' : 'save', {
    ...state.draft,
    autoNewsSettings: {
      ...settings,
      lastRefreshedAt: refreshedAt,
    },
  });

  return {
    briefing: briefingResult,
    harvest,
    refreshedAt,
    generatedSlidesCount: preview.carouselSlides.length,
    generatedRibbonCount: preview.ribbonItems.length,
  };
}
