import type { ReactNode } from 'react';
import HtmlShell from '@/components/HtmlShell';
import PublicSiteChrome from '@/components/PublicSiteChrome';
import { getRequestPortalBrand } from '@/lib/request-brand';

/** Arabic root layout: the bare path, right-to-left. */
export default async function ArabicRoot({ children }: { children: ReactNode }) {
  const brand = await getRequestPortalBrand();
  return (
    <HtmlShell locale="ar">
      <PublicSiteChrome locale="ar" initialBrand={brand}>{children}</PublicSiteChrome>
    </HtmlShell>
  );
}
