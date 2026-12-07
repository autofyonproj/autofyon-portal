import { headers } from 'next/headers';
import { resolvePortalBrand, type PortalBrandProfile } from '@/lib/portal-brand';

/**
 * Server-side resolver reading `x-forwarded-host` / `host` headers so both
 * `autofyon.com` and `autonegypt.com` get their own concept, watermark,
 * canonical URLs, and Schema.org identity from one shared engine.
 */
export async function getRequestPortalBrand(): Promise<PortalBrandProfile> {
  try {
    const reqHeaders = await headers();
    const forwarded = reqHeaders.get('x-forwarded-host')?.split(',')[0]?.trim();
    const host = forwarded || reqHeaders.get('host') || '';
    return resolvePortalBrand(host);
  } catch {
    return resolvePortalBrand();
  }
}
