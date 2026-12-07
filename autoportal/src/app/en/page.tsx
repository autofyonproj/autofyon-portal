import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { requirePlatformAdmin } from '@/lib/admin-auth';
import { listFeatured } from '@/lib/minisite';
import { loadPortalPageState, loadPublishedPortalContent } from '@/lib/portal-site';
import { buildLiveAutomatedNews } from '@/lib/auto-news';
import { loadMarketInsights } from '@/lib/market-insights';
import HomeListing from '@/components/HomeListing';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: 'AutoFyon | Discover Cars and Dealerships in Egypt' },
  description:
    'Explore cars, dealerships, and authorized agents across Egypt. Compare vehicle details and prices, then contact sellers directly through AutoFyon.',
  alternates: {
    canonical: '/en',
    languages: {
      ar: '/',
      en: '/en',
    },
  },
  openGraph: {
    title: 'AutoFyon | Discover Cars and Dealerships in Egypt',
    description:
      'Explore cars, dealerships, and authorized agents across Egypt. Compare vehicle details and prices, then contact sellers directly through AutoFyon.',
    url: 'https://autofyon.com/en',
    images: [
      {
        url: '/brand/autofyon-logo-hd.jpg',
        width: 1376,
        height: 768,
        alt: 'AutoFyon — cars and dealerships in Egypt',
      },
    ],
  },
};

export default async function EnglishHome({ searchParams }: { searchParams: Promise<{ preview?: string }> }) {
  const [items, marketInsights, search, requestHeaders] = await Promise.all([
    listFeatured(),
    loadMarketInsights('en'),
    searchParams,
    headers(),
  ]);
  const request = new Request('http://localhost/en', { headers: Object.fromEntries(requestHeaders.entries()) });
  const isPreview = search.preview === '1' && !(await requirePlatformAdmin(request) instanceof Response);
  const content = isPreview ? (await loadPortalPageState()).draft : await loadPublishedPortalContent();
  const autoNews = await buildLiveAutomatedNews('en', content.autoNewsSettings);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': 'https://autofyon.com/en#website',
        url: 'https://autofyon.com/en',
        name: 'AutoFyon Egypt',
        description: 'Premier Automotive & Dealerships Portal in Egypt',
        inLanguage: 'en-US',
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: 'https://autofyon.com/en/cars?q={search_term_string}',
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        '@id': 'https://autofyon.com/#organization',
        name: 'AutoFyon',
        alternateName: 'أوتوفيون',
        url: 'https://autofyon.com',
        logo: {
          '@type': 'ImageObject',
          url: 'https://autofyon.com/brand/autofyon-logo-dark.png',
        },
        sameAs: ['https://www.facebook.com/autofyon'],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeListing
        locale="en"
        items={items}
        content={content}
        marketInsights={marketInsights}
        autoNewsSlides={autoNews.carouselSlides}
        autoNewsRibbon={autoNews.ribbonItems}
        preview={isPreview}
      />
    </>
  );
}
