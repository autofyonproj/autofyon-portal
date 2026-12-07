import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), 'public', 'llms.txt');
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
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

  const fallback = [
    '# AutoFyon (أوتوفيون) — Egypt Automotive Marketplace, Official Brands & Dealers Directory',
    '',
    'AutoFyon (https://autofyon.com) is Egypt’s bilingual (Arabic / English) automotive intelligence portal connecting buyers directly with official brands, verified models/trims, EV/EREV/Hybrid catalogs, showrooms, service centers, and auto finance partners.',
    '',
    '## Key Public Entry Points (Arabic & English)',
    '- Home (AR / EN): https://autofyon.com/  |  https://autofyon.com/en',
    '- Advanced Vehicle Search (Fuel, Brand, Model, Price): https://autofyon.com/cars  |  https://autofyon.com/en/cars',
    '- Search Query Template: https://autofyon.com/cars?q={keyword}&powertrain={electric|erev|plug_in_hybrid|hybrid|petrol|diesel|lpg_cng}',
    '- Electric & Hybrid Hub (BEV, EREV, PHEV, HEV): https://autofyon.com/electric-cars  |  https://autofyon.com/en/electric-cars',
    '- Side-by-Side Comparison Engine: https://autofyon.com/compare  |  https://autofyon.com/en/compare',
    '- Official Automotive Brands Directory: https://autofyon.com/brands  |  https://autofyon.com/en/brands',
    '- Verified Showrooms, Agencies & Service Centers: https://autofyon.com/dealers  |  https://autofyon.com/en/dealers',
    '- Automotive News & Editorial Journal: https://autofyon.com/blog  |  https://autofyon.com/en/blog',
    '- Dealer Platform Solutions & Packages: https://autofyon.com/packages  |  https://autofyon.com/en/packages',
    '- Full XML Sitemap: https://autofyon.com/sitemap.xml',
  ].join('\n');
  return new NextResponse(fallback, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
