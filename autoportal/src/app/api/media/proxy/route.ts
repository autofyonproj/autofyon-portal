import { NextRequest } from 'next/server';

const MAX_BYTES = 12 * 1024 * 1024; // 12 MB safety ceiling

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '::1' ||
    host.startsWith('fe80:') ||
    host.startsWith('fc') ||
    host.startsWith('fd')
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * CORS-friendly image proxy used solely by the client-side Canvas MP4 Reel
 * exporter when external automotive OEM/distributor CDNs omit ACAO headers.
 * Strict SSRF & MIME validation; zero database queries.
 */
export async function GET(req: NextRequest): Promise<Response> {
  const raw = req.nextUrl.searchParams.get('url')?.trim() ?? '';
  if (!raw || raw.length > 2048) {
    return Response.json({ error: 'Missing or invalid url.' }, { status: 400 });
  }

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return Response.json({ error: 'Malformed url.' }, { status: 400 });
  }

  if (target.protocol !== 'https:' || target.username || target.password || isBlockedHostname(target.hostname)) {
    return Response.json({ error: 'URL host not permitted.' }, { status: 403 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(target.toString(), {
      headers: {
        Accept: 'image/avif,image/webp,image/png,image/jpeg,image/svg+xml,*/*;q=0.8',
        'User-Agent': 'AutoFyon-ReelExporter/1.0 (+https://autofyon.com)',
      },
      redirect: 'follow',
    });
  } catch {
    return Response.json({ error: 'Upstream fetch failed.' }, { status: 502 });
  }

  if (!upstream.ok) {
    return Response.json({ error: `Upstream status ${upstream.status}` }, { status: 502 });
  }

  // Re-validate final URL after any redirects against SSRF
  try {
    const finalUrl = new URL(upstream.url || target.toString());
    if (finalUrl.protocol !== 'https:' || isBlockedHostname(finalUrl.hostname)) {
      return Response.json({ error: 'Redirect target not permitted.' }, { status: 403 });
    }
  } catch {
    return Response.json({ error: 'Invalid redirect target.' }, { status: 403 });
  }

  const contentType = (upstream.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (!contentType.startsWith('image/')) {
    return Response.json({ error: 'Upstream asset is not an image.' }, { status: 415 });
  }

  const contentLength = Number(upstream.headers.get('content-length') ?? 0);
  if (contentLength > MAX_BYTES) {
    return Response.json({ error: 'Image exceeds size limit.' }, { status: 413 });
  }

  const bytes = await upstream.arrayBuffer();
  if (bytes.byteLength > MAX_BYTES) {
    return Response.json({ error: 'Image exceeds size limit.' }, { status: 413 });
  }

  return new Response(bytes, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
    },
  });
}
