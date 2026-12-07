import type { MetadataRoute } from 'next';
import { getRequestPortalBrand } from '@/lib/request-brand';

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const brand = await getRequestPortalBrand();
  const base = brand.baseUrl;
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Admin and internal private routes are not crawlable.
        disallow: ['/admin', '/api/admin', '/api/standalone'],
      },
      {
        userAgent: ['GPTBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'cohere-ai'],
        allow: ['/', '/llms.txt', '/cars', '/brands', '/dealers'],
        disallow: ['/admin', '/api/admin'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
