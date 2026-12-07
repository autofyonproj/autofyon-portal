const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://autofyon.com';

export async function GET(): Promise<Response> {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/">
  <ShortName>AutoFyon أوتوفيون</ShortName>
  <Description>Search cars, EVs, brands, prices, and certified dealers in Egypt on AutoFyon.</Description>
  <InputEncoding>UTF-8</InputEncoding>
  <OutputEncoding>UTF-8</OutputEncoding>
  <Image width="16" height="16" type="image/png">${BASE}/brand/autofyon-logo-dark.png</Image>
  <Url type="text/html" method="get" template="${BASE}/cars?q={searchTerms}" />
  <Url type="application/opensearchdescription+xml" rel="self" template="${BASE}/opensearch.xml" />
</OpenSearchDescription>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/opensearchdescription+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
