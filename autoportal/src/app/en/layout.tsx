import type { ReactNode } from 'react';
import HtmlShell from '@/components/HtmlShell';
import PublicSiteChrome from '@/components/PublicSiteChrome';
import { getRequestPortalBrand } from '@/lib/request-brand';

/** English root layout: the `/en` tree, left-to-right. */
export default async function EnglishRoot({ children }: { children: ReactNode }) {
  const brand = await getRequestPortalBrand();
  return (
    <HtmlShell locale="en">
      <PublicSiteChrome locale="en" initialBrand={brand}>{children}</PublicSiteChrome>
    </HtmlShell>
  );
}
