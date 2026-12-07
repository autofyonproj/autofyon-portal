'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useEffect, useState, useCallback, useSyncExternalStore } from 'react';
import { localePath, type SiteLocale } from '@/lib/site-locale';
import { resolvePortalBrand, type PortalBrandProfile } from '@/lib/portal-brand';
import PublicLanguageSwitch from '@/components/PublicLanguageSwitch';

function PortalBrandWordmark({
  brand,
  locale,
  size = 'md',
}: {
  brand: PortalBrandProfile;
  locale: SiteLocale;
  size?: 'sm' | 'md' | 'lg';
}) {
  if (brand.key === 'autonegypt') {
    const isAr = locale === 'ar';
    return (
      <span className="inline-flex items-center gap-2.5 select-none">
        <span className="public-brand-mark" aria-hidden="true">A</span>
        <span className="public-brand-copy">
          <span className="public-brand-name">
            {isAr ? brand.nameAr : brand.nameEn}
            <span className="text-[#e01f26]">.com</span>
          </span>
          <span className="public-brand-caption">
            {isAr ? brand.taglineAr : brand.taglineEn}
          </span>
        </span>
      </span>
    );
  }
  const hClass = size === 'sm' ? 'h-7' : size === 'lg' ? 'h-12' : 'h-9 md:h-10';
  return (
    <span className={`inline-flex items-center relative ${hClass} max-w-[210px] md:max-w-[260px]`}>
      {/* Light mode logo */}
      <img
        src={brand.defaultLogoLight}
        alt={`${brand.domain} — ${brand.taglineEn}`}
        className={`${hClass} w-auto object-contain logo-light select-none`}
        width={340}
        height={95}
      />
      {/* Dark mode logo */}
      <img
        src={brand.defaultLogoDark}
        alt={`${brand.domain} — ${brand.taglineEn}`}
        className={`${hClass} w-auto object-contain logo-dark select-none`}
        width={340}
        height={95}
      />
    </span>
  );
}

/* ─── SVG Icons ─────────────────────────────────────────────────────────── */
function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  );
}
function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  );
}
function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
    </svg>
  );
}
function XIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  );
}
function ChevronIcon({ dir = 'right' }: { dir?: 'left' | 'right' }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      style={{ transform: dir === 'left' ? 'rotate(180deg)' : undefined }}>
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  );
}

function subscribeTheme(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('af-theme-change', cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener('af-theme-change', cb);
    window.removeEventListener('storage', cb);
  };
}

function getThemeSnapshot(): boolean {
  if (typeof window === 'undefined') return true;
  const stored = localStorage.getItem('af-dark');
  return stored !== null ? stored === '1' : true;
}

/* ─── Component ─────────────────────────────────────────────────────────── */
export default function PublicSiteChrome({
  locale,
  initialBrand,
  children,
}: {
  locale: SiteLocale;
  initialBrand?: PortalBrandProfile;
  children: ReactNode;
}) {
  const brand = initialBrand ?? resolvePortalBrand();
  const isAr = locale === 'ar';
  const isDark = useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  /* Sync <html> .dark class cleanly to DOM without triggering React state loops */
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const toggleDark = useCallback(() => {
    const next = !getThemeSnapshot();
    localStorage.setItem('af-dark', next ? '1' : '0');
    document.documentElement.classList.toggle('dark', next);
    window.dispatchEvent(new Event('af-theme-change'));
  }, []);

  /* Scroll-aware shadow intensification */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Close mobile nav on resize to desktop or Escape */
  useEffect(() => {
    const onResize = () => { if (window.innerWidth > 820) setMenuOpen(false); };
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const navLinks = [
    { href: localePath(locale, ['cars']),          label: isAr ? 'السيارات'        : 'Vehicles' },
    { href: localePath(locale, ['electric-cars']), label: isAr ? 'الكهربائية'      : 'Electric' },
    { href: localePath(locale, ['brands']),        label: isAr ? 'الماركات'        : 'Brands'   },
    { href: localePath(locale, ['compare']),       label: isAr ? 'المقارنة'        : 'Compare'  },
    { href: localePath(locale, ['dealers']),       label: isAr ? 'المعارض'         : 'Dealers'  },
    { href: localePath(locale, ['packages']),      label: isAr ? 'الباقات والحلول' : 'Packages' },
    { href: localePath(locale, ['blog']),          label: isAr ? 'الأخبار'         : 'News'     },
  ];

  return (
    <div className="public-shell">

      {/* ════════════════════════════════════════════════════════════
          HEADER
      ════════════════════════════════════════════════════════════ */}
      <header
        className="public-header"
        style={scrolled ? { boxShadow: '0 1px 0 var(--af-red, #e01f26), 0 4px 32px rgba(0,0,0,0.12)' } : undefined}
      >
        <div className="public-header-inner">

          {/* ── Brand Wordmark ─────────────────────────────────────── */}
          <Link
            className="public-brand"
            href={localePath(locale, [])}
            aria-label={`${isAr ? brand.nameAr : brand.nameEn} — ${isAr ? brand.taglineAr : brand.taglineEn}`}
          >
            <PortalBrandWordmark brand={brand} locale={locale} size="md" />
          </Link>

          {/* ── Desktop Navigation ──────────────────────────────────── */}
          <nav className="public-nav" aria-label={isAr ? 'التنقل الرئيسي' : 'Main navigation'}>
            {navLinks.map((l) => (
              <Link key={l.href} href={l.href}>{l.label}</Link>
            ))}
          </nav>

          {/* ── Header Actions ──────────────────────────────────────── */}
          <div className="public-header-actions">

            {/* Dark / Light toggle */}
            <button
              className="theme-toggle"
              onClick={toggleDark}
              aria-label={isDark
                ? (isAr ? 'الوضع الفاتح' : 'Switch to light mode')
                : (isAr ? 'الوضع الداكن' : 'Switch to dark mode')}
            >
              {isDark ? <SunIcon /> : <MoonIcon />}
            </button>

            {/* Language switch */}
            <PublicLanguageSwitch locale={locale} />

            {/* Primary CTA */}
            <Link className="public-join-link" href={localePath(locale, ['packages'])}>
              {isAr ? 'باقات المعارض' : 'For Dealers'}
            </Link>

            {/* Mobile hamburger */}
            <button
              className="public-menu-btn"
              onClick={() => setMenuOpen((p) => !p)}
              aria-label={isAr ? 'القائمة' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
            >
              {menuOpen ? <XIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        {/* ── Mobile Navigation Drawer ──────────────────────────────── */}
        {menuOpen && (
          <nav
            id="mobile-nav"
            aria-label={isAr ? 'التنقل الرئيسي' : 'Main navigation'}
            className="border-t border-[#c4a265]/25 bg-[#12110e] px-4 pb-5 pt-2 flex flex-col max-h-[calc(100vh-64px)] overflow-y-auto"
          >
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between py-3.5 text-sm font-semibold text-[#f0e6d2] border-b border-white/10 hover:text-[#d7b66f] transition-colors"
              >
                {l.label}
                <ChevronIcon dir={isAr ? 'left' : 'right'} />
              </Link>
            ))}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href={localePath(locale, ['packages'])}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg border border-[#c4a265]/50 py-2.5 text-center text-xs font-bold text-[#dfbe7e]"
              >
                {isAr ? 'باقات المعارض' : 'For Dealers'}
              </Link>
              <Link
                href="/join"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg bg-[#e01f26] py-2.5 text-center text-xs font-bold text-white shadow-md"
              >
                {isAr ? 'سجّل معرضك' : 'List Showroom'}
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* ════════════════════════════════════════════════════════════
          PAGE CONTENT
      ════════════════════════════════════════════════════════════ */}
      <div className="public-content">{children}</div>

      {/* ════════════════════════════════════════════════════════════
          FOOTER — dark charcoal, red top border, DRIVE•EXPLORE•CONNECT
      ════════════════════════════════════════════════════════════ */}
      <footer className="public-footer">
        <div className="public-footer-inner">

          {/* Col 1 — Brand */}
          <div className="space-y-3">
            <Link href={localePath(locale, [])} className="inline-block" aria-label={brand.nameEn}>
              <PortalBrandWordmark brand={brand} locale={locale} size="md" />
            </Link>
            <p className="text-xs opacity-70 leading-relaxed max-w-sm">
              {isAr ? brand.footerBlurbAr : brand.footerBlurbEn}
            </p>
          </div>

          {/* Col 2 — Links */}
          <nav aria-label={isAr ? 'روابط إضافية' : 'Footer links'}>
            <Link href={localePath(locale, ['cars'])}>{isAr ? 'السيارات' : 'Vehicles'}</Link>
            <Link href={localePath(locale, ['electric-cars'])}>{isAr ? 'السيارات الكهربائية' : 'Electric cars'}</Link>
            <Link href={localePath(locale, ['brands'])}>{isAr ? 'الماركات' : 'Brands'}</Link>
            <Link href={localePath(locale, ['compare'])}>{isAr ? 'مقارنة السيارات' : 'Compare Vehicles'}</Link>
            <Link href={localePath(locale, ['dealers'])}>{isAr ? 'المعارض' : 'Dealers'}</Link>
            <Link href={localePath(locale, ['packages'])}>{isAr ? 'باقات وحلول المعارض' : 'Dealership Packages'}</Link>
            <a href="/brochure/autofyon-brochure-en.html" target="_blank" rel="noopener noreferrer">{isAr ? 'البروشور الرسمي (PDF)' : 'Official Brochure (PDF)'}</a>
            <Link href={localePath(locale, ['blog'])}>{isAr ? 'المقالات' : 'Journal'}</Link>
            <Link href="/join">{isAr ? 'انضم كمعرض' : 'List Your Showroom'}</Link>
            <Link href="/admin" prefetch={false}>{isAr ? 'دخول الإدارة' : 'Admin'}</Link>
          </nav>

          {/* Col 3 — Copyright */}
          <div>
            <span className="public-footer-note">
              © {new Date().getFullYear()} {brand.domain}<br />
              {isAr ? 'جميع الحقوق محفوظة' : 'All rights reserved'}<br />
              <span style={{ color: 'rgba(224,31,38,0.6)', letterSpacing: '0.15em', fontSize: 10 }}>
                {isAr ? brand.taglineAr : brand.taglineEn}
              </span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
