import { getRequestPortalBrand } from '@/lib/request-brand';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  const brand = await getRequestPortalBrand();
  const base = brand.baseUrl;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/">
  <ShortName>${brand.nameEn} ${brand.nameAr}</ShortName>
  <Description>Search cars, EVs, brands, prices, and certified dealers in Egypt on ${brand.nameEn}.</Description>
  <InputEncoding>UTF-8</InputEncoding>
  <OutputEncoding>UTF-8</OutputEncoding>
  <Image width="16" height="16" type="image/png">${base}${brand.defaultLogoDark}</Image>
  <Url type="text/html" method="get" template="${base}/cars?q={searchTerms}" />
  <Url type="application/opensearchdescription+xml" rel="self" template="${base}/opensearch.xml" />
</OpenSearchDescription>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/opensearchdescription+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
