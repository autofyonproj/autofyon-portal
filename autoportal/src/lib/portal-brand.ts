export type PortalBrandKey = 'autofyon' | 'autonegypt';

export interface PortalBrandProfile {
  key: PortalBrandKey;
  domain: string;
  baseUrl: string;
  nameEn: string;
  nameAr: string;
  taglineEn: string;
  taglineAr: string;
  watermark: string;
  shortWatermark: string;
  defaultLogoDark: string;
  defaultLogoLight: string;
  ogImage: string;
  heroLabelAr: string;
  heroLabelEn: string;
  footerBlurbAr: string;
  footerBlurbEn: string;
  defaultHashtags: readonly string[];
}

export const PORTAL_BRANDS: Record<PortalBrandKey, PortalBrandProfile> = {
  autofyon: {
    key: 'autofyon',
    domain: 'autofyon.com',
    baseUrl: 'https://autofyon.com',
    nameEn: 'AutoFyon',
    nameAr: 'أوتوفيون',
    taglineEn: 'DRIVE • EXPLORE • CONNECT',
    taglineAr: 'قُدْ • اكتشف • تواصل',
    watermark: 'AutoFyon · autofyon.com',
    shortWatermark: 'AUTOFYON.COM',
    defaultLogoDark: '/brand/autofyon-logo-dark.png',
    defaultLogoLight: '/brand/autofyon-logo-light.png',
    ogImage: '/brand/autofyon-logo-hd.jpg',
    heroLabelAr: 'عروض أوتوفيون المميزة',
    heroLabelEn: 'AutoFyon featured offers',
    footerBlurbAr: 'مساحة واحدة لاكتشاف السيارات والمعارض في مصر.',
    footerBlurbEn: "The automotive operating system for Egypt's car market.",
    defaultHashtags: [
      '#AutoFyon',
      '#أوتوفيون',
      '#سيارات_مصر',
      '#أسعار_السيارات',
      '#معارض_سيارات',
      '#EgyptCars',
      '#ReelsEgypt',
    ],
  },
  autonegypt: {
    key: 'autonegypt',
    domain: 'autonegypt.com',
    baseUrl: 'https://autonegypt.com',
    nameEn: 'AutoNEgypt',
    nameAr: 'أوتو إن إيجيبت',
    taglineEn: 'EGYPT AUTOMOTIVE NETWORK',
    taglineAr: 'الشبكة المصرية للسيارات والوكلاء',
    watermark: 'AutoNEgypt · autonegypt.com',
    shortWatermark: 'AUTONEGYPT.COM',
    defaultLogoDark: '/brand/autofyon-logo-dark.png',
    defaultLogoLight: '/brand/autofyon-logo-light.png',
    ogImage: '/brand/autofyon-logo-hd.jpg',
    heroLabelAr: 'عروض أوتو إن إيجيبت المميزة',
    heroLabelEn: 'AutoNEgypt featured offers',
    footerBlurbAr: 'بوابة سوق السيارات المصري الموحدة — أسعار الوكلاء والمعارض والسيارات الكهربائية.',
    footerBlurbEn: "Egypt's unified automotive network — official dealer pricing, EV specs, and showrooms.",
    defaultHashtags: [
      '#AutoNEgypt',
      '#أوتو_إن_إيجيبت',
      '#سوق_السيارات_مصر',
      '#أسعار_السيارات',
      '#معارض_مصر',
      '#EgyptAuto',
      '#ReelsEgypt',
    ],
  },
};

function cleanHostname(input: string): string {
  const raw = input.trim().toLowerCase();
  if (!raw) return '';
  try {
    const withProto = raw.includes('://') ? raw : `http://${raw}`;
    return new URL(withProto).hostname.toLowerCase().replace(/\.$/, '');
  } catch {
    return raw.split(':')[0].replace(/\.$/, '');
  }
}

/**
 * Resolves the active portal brand profile for the current host or environment.
 * Order:
 *   1. Explicit hostname (request `Host` header or `window.location.hostname`)
 *   2. `NEXT_PUBLIC_PORTAL_BRAND` / `NEXT_PUBLIC_SITE_URL` environment vars
 *   3. Safe default (`autofyon`)
 */
export function resolvePortalBrand(hostOrUrl?: string | null): PortalBrandProfile {
  const host = hostOrEnvHostname(hostOrUrl);
  if (host === 'autonegypt.com' || host.endsWith('.autonegypt.com') || host.includes('autonegypt')) {
    return PORTAL_BRANDS.autonegypt;
  }
  const envBrand = (process.env.NEXT_PUBLIC_PORTAL_BRAND ?? '').trim().toLowerCase();
  if (envBrand === 'autonegypt') return PORTAL_BRANDS.autonegypt;
  if (envBrand === 'autofyon') return PORTAL_BRANDS.autofyon;

  const envUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim().toLowerCase();
  if (envUrl.includes('autonegypt.com')) return PORTAL_BRANDS.autonegypt;

  return PORTAL_BRANDS.autofyon;
}

function hostOrEnvHostname(hostOrUrl?: string | null): string {
  if (hostOrUrl && hostOrUrl.trim()) {
    return cleanHostname(hostOrUrl);
  }
  if (typeof window !== 'undefined' && window.location?.hostname) {
    return window.location.hostname.toLowerCase().replace(/\.$/, '');
  }
  return '';
}

export function isPortalOwnedDomain(domain: string): boolean {
  const clean = cleanHostname(domain);
  return (
    clean === 'autofyon.com' ||
    clean.endsWith('.autofyon.com') ||
    clean === 'autonegypt.com' ||
    clean.endsWith('.autonegypt.com')
  );
}

/**
 * Adapts the default platform watermark (`AutoFyon · autofyon.com`) to match the
 * active brand environment (`AutoNEgypt · autonegypt.com`) while preserving any
 * custom dealership watermark unchanged.
 */
export function normalizePortalWatermark(
  rawWatermark: string | null | undefined,
  brand: PortalBrandProfile,
): string {
  const clean = rawWatermark?.trim();
  if (!clean) return brand.watermark;
  if (
    brand.key === 'autonegypt' &&
    /^autofyon(?:\s*[·•|-]\s*autofyon\.com)?$/i.test(clean)
  ) {
    return brand.watermark;
  }
  if (
    brand.key === 'autofyon' &&
    /^autonegypt(?:\s*[·•|-]\s*autonegypt\.com)?$/i.test(clean)
  ) {
    return brand.watermark;
  }
  return clean;
}

/** Adapts shared platform template copy cleanly when served on autonegypt.com. */
export function adaptPortalCopy(text: string, brand: PortalBrandProfile): string {
  if (brand.key !== 'autonegypt') return text;
  return text
    .replace(/autofyon\.com/gi, brand.domain)
    .replace(/\bAutoFyon\b/gi, brand.nameEn)
    .replace(/أوتوفيون/g, brand.nameAr);
}
