/**
 * sitemap.ts — the public URLs a crawler can index.
 *
 * Sources (union, deduped by path):
 *   - home in both locales
 *   - /cars + /brands in both locales
 *   - every published businesses minisite in both locales
 *   - every published unit (car) in both locales
 *
 * Cloudflare Workers edge runtime: the file must be sync-with-Promise, not
 * streaming. Keep the query cost low; the whole site currently fits in a
 * handful of SELECTs.
 */
import type { MetadataRoute } from 'next';
import { cachePublicRead, query } from '@/lib/db';
import { localePath } from '@/lib/site-locale';
import { getRequestPortalBrand } from '@/lib/request-brand';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const brand = await getRequestPortalBrand();
  const BASE = brand.baseUrl;
  const { businesses, units, posts } = await cachePublicRead(
    'seo:sitemap:v2',
    3600,
    async () => {
      const [businessesRows, unitRows, postRows] = await Promise.all([
        query<{ slug: string; updated_at: string }>(
          `SELECT slug, updated_at FROM businesses
            WHERE published = 1 AND status = 'active'
            LIMIT 5000`,
        ),
        query<{ seller_slug: string; unit_slug: string; updated_at: string }>(
          `SELECT u.slug AS unit_slug, s.slug AS seller_slug, u.updated_at
             FROM units u JOIN businesses s ON s.id = u.seller_business_id
            WHERE u.published = 1 AND u.status <> 'inactive'
            LIMIT 5000`,
        ),
        query<{ slug: string; updated_at: string }>(
          `SELECT slug, COALESCE(published_at, updated_at, created_at) AS updated_at
             FROM global_blog_posts
            WHERE status = 'published'
            ORDER BY COALESCE(published_at, created_at) DESC
            LIMIT 5000`,
        ),
      ]);
      return { businesses: businessesRows, units: unitRows, posts: postRows };
    },
  );

  const out: MetadataRoute.Sitemap = [];

  // Static roots with multilingual alternates
  const staticRoutes = [
    { segments: [], priority: 1.0, freq: 'daily' as const },
    { segments: ['packages'], priority: 0.95, freq: 'daily' as const },
    { segments: ['cars'], priority: 0.9, freq: 'hourly' as const },
    { segments: ['electric-cars'], priority: 0.9, freq: 'hourly' as const },
    { segments: ['compare'], priority: 0.9, freq: 'daily' as const },
    { segments: ['dealers'], priority: 0.9, freq: 'daily' as const },
    { segments: ['brands'], priority: 0.85, freq: 'daily' as const },
    { segments: ['blog'], priority: 0.8, freq: 'daily' as const },
    { segments: ['almostashar'], priority: 0.85, freq: 'weekly' as const },
  ];

  for (const route of staticRoutes) {
    for (const loc of ['ar', 'en'] as const) {
      out.push({
        url: `${BASE}${localePath(loc, route.segments)}`,
        changeFrequency: route.freq,
        priority: route.priority,
        alternates: {
          languages: {
            ar: `${BASE}${localePath('ar', route.segments)}`,
            en: `${BASE}${localePath('en', route.segments)}`,
          },
        },
      });
    }
  }

  // Business minisites
  for (const b of businesses) {
    const lastModified = b.updated_at ? new Date(b.updated_at) : undefined;
    for (const loc of ['ar', 'en'] as const) {
      out.push({
        url: `${BASE}${localePath(loc, [b.slug])}`,
        lastModified,
        changeFrequency: 'weekly',
        priority: 0.7,
        alternates: {
          languages: {
            ar: `${BASE}${localePath('ar', [b.slug])}`,
            en: `${BASE}${localePath('en', [b.slug])}`,
          },
        },
      });
    }
  }

  // Units (vehicles)
  for (const u of units) {
    const lastModified = u.updated_at ? new Date(u.updated_at) : undefined;
    for (const loc of ['ar', 'en'] as const) {
      out.push({
        url: `${BASE}${localePath(loc, [u.seller_slug, 'u', u.unit_slug])}`,
        lastModified,
        changeFrequency: 'daily',
        priority: 0.85,
        alternates: {
          languages: {
            ar: `${BASE}${localePath('ar', [u.seller_slug, 'u', u.unit_slug])}`,
            en: `${BASE}${localePath('en', [u.seller_slug, 'u', u.unit_slug])}`,
          },
        },
      });
    }
  }

  // Global Blog & News articles
  for (const p of posts) {
    const lastModified = p.updated_at ? new Date(p.updated_at) : undefined;
    for (const loc of ['ar', 'en'] as const) {
      out.push({
        url: `${BASE}${localePath(loc, ['blog', p.slug])}`,
        lastModified,
        changeFrequency: 'weekly',
        priority: 0.8,
        alternates: {
          languages: {
            ar: `${BASE}${localePath('ar', ['blog', p.slug])}`,
            en: `${BASE}${localePath('en', ['blog', p.slug])}`,
          },
        },
      });
    }
  }

  return out;
}
