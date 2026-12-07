import { cachePublicRead, queryOne } from '@/lib/db';
import {
  excerptFor, listHomepageCarouselArticles, listPublishedPosts, localized,
  type RelatedBlogArticle,
} from '@/lib/global-blog';
import { catalogFacets } from '@/lib/units';
import { VEHICLE_CATEGORIES } from '@/lib/unit-terms';
import type { SiteLocale } from '@/lib/site-locale';
import { loadLatestMarketBriefing, type PublishedMarketBriefing } from '@/lib/market-briefing';

export interface MarketInsightsData {
  inventoryCount: number;
  pricedListingCount: number;
  officialPriceListCount: number;
  recentPriceUpdateCount: number;
  lowestAskingPrice: number | null;
  brands: { slug: string; name: string }[];
  categories: string[];
  briefing: PublishedMarketBriefing | null;
  homepageCarouselArticles: RelatedBlogArticle[];
  news: {
    slug: string;
    title: string;
    excerpt: string;
    category: string | null;
    publishedAt: string | null;
  }[];
}

export async function loadMarketInsights(locale: SiteLocale): Promise<MarketInsightsData> {
  return cachePublicRead(`home:market-insights:${locale}`, 300, () => loadMarketInsightsUncached(locale));
}

async function loadMarketInsightsUncached(locale: SiteLocale): Promise<MarketInsightsData> {
  const [inventory, officialPrices, recentPriceUpdates, facets, posts, briefing, homepageCarouselArticles] = await Promise.all([
    queryOne<{
      inventory_count: number;
      priced_listing_count: number;
      lowest_asking_price: number | null;
    }>(
      `SELECT COUNT(*) AS inventory_count,
              SUM(CASE WHEN price_egp > 0 THEN 1 ELSE 0 END) AS priced_listing_count,
              MIN(CASE WHEN price_egp > 0 THEN price_egp END) AS lowest_asking_price
         FROM units
        WHERE published = 1 AND status <> 'inactive'`,
    ),
    queryOne<{ n: number }>(
      `SELECT COUNT(DISTINCT model_business_id) AS n
         FROM unit_offers
        WHERE authority = 'agency_official' AND published = 1
          AND (price_from_egp IS NOT NULL OR price_to_egp IS NOT NULL)`,
    ),
    queryOne<{ n: number }>(
      `SELECT COUNT(DISTINCT u.id) AS n
         FROM units u
        WHERE u.published = 1 AND u.status <> 'inactive' AND u.price_egp > 0
          AND EXISTS (
            SELECT 1
              FROM price_snapshots ps
             WHERE ps.subject_type = 'unit'
               AND ps.subject_id = u.id
               AND ps.price_egp = u.price_egp
               AND ps.captured_at >= datetime('now', '-7 days')
          )`,
    ),
    catalogFacets(locale),
    listPublishedPosts(locale, { limit: 3 }),
    loadLatestMarketBriefing(locale),
    listHomepageCarouselArticles(locale),
  ]);

  return {
    inventoryCount: inventory?.inventory_count ?? 0,
    pricedListingCount: inventory?.priced_listing_count ?? 0,
    officialPriceListCount: officialPrices?.n ?? 0,
    recentPriceUpdateCount: recentPriceUpdates?.n ?? 0,
    lowestAskingPrice: inventory?.lowest_asking_price ?? null,
    brands: facets.brands,
    categories: facets.categories.length ? facets.categories : [...VEHICLE_CATEGORIES],
    briefing,
    homepageCarouselArticles,
    news: posts.map((post) => ({
      slug: post.slug,
      title: localized(post, 'title', 'title_ar', locale) || post.title,
      excerpt: excerptFor(post, locale),
      category: (locale === 'ar'
        ? post.category_name_ar?.trim() || post.category_name
        : post.category_name) ?? null,
      publishedAt: post.published_at,
    })),
  };
}
