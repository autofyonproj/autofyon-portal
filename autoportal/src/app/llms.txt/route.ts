import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getRequestPortalBrand } from '@/lib/request-brand';
import { adaptPortalCopy } from '@/lib/portal-brand';

export const dynamic = 'force-dynamic';

export async function GET() {
  const brand = await getRequestPortalBrand();
  try {
    const filePath = path.join(process.cwd(), 'public', 'llms.txt');
    if (fs.existsSync(filePath)) {
      const content = adaptPortalCopy(fs.readFileSync(filePath, 'utf-8'), brand);
      return new NextResponse(content, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        },
      });
    }
  } catch (err) {
    console.error('Error serving llms.txt:', err);
  }

  const base = brand.baseUrl;
  const fallback = [
    `# ${brand.nameEn} (${brand.nameAr}) — Egypt Automotive Marketplace, Official Brands & Dealers Directory`,
    '',
    `${brand.nameEn} (${base}) is Egypt’s bilingual (Arabic / English) automotive intelligence portal connecting buyers directly with official brands, verified models/trims, EV/EREV/Hybrid catalogs, showrooms, service centers, and auto finance partners.`,
    '',
    '## Key Public Entry Points (Arabic & English)',
    `- Home (AR / EN): ${base}/  |  ${base}/en`,
    `- Advanced Vehicle Search (Fuel, Brand, Model, Price): ${base}/cars  |  ${base}/en/cars`,
    `- Search Query Template: ${base}/cars?q={keyword}&powertrain={electric|erev|plug_in_hybrid|hybrid|petrol|diesel|lpg_cng}`,
    `- Electric & Hybrid Hub (BEV, EREV, PHEV, HEV): ${base}/electric-cars  |  ${base}/en/electric-cars`,
    `- Side-by-Side Comparison Engine: ${base}/compare  |  ${base}/en/compare`,
    `- Official Automotive Brands Directory: ${base}/brands  |  ${base}/en/brands`,
    `- Verified Showrooms, Agencies & Service Centers: ${base}/dealers  |  ${base}/en/dealers`,
    `- Automotive News & Editorial Journal: ${base}/blog  |  ${base}/en/blog`,
    `- Dealer Platform Solutions & Packages: ${base}/packages  |  ${base}/en/packages`,
    `- Full XML Sitemap: ${base}/sitemap.xml`,
  ].join('\n');
  return new NextResponse(fallback, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
