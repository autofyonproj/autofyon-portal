import React from 'react';
import type { SiteLocale } from '@/lib/site-locale';
import type { ModelServiceCategory } from '@/lib/minisite';

interface PartnerItem {
  id: string;
  slug: string;
  name: { en: string; ar: string };
  category: { en: string; ar: string };
  badge: { en: string; ar: string };
  tagline: { en: string; ar: string };
  description: { en: string; ar: string };
  iconSvg: React.ReactNode;
  brandColor: string;
  badgeBg: string;
}

const PARTNERS: PartnerItem[] = [
  {
    id: 'banque-misr',
    slug: 'banque-misr',
    name: { en: 'Banque Misr Auto Finance', ar: 'بنك مصر - تمويل السيارات' },
    category: { en: 'Auto Loans & Financing', ar: 'تمويل وتقسيط السيارات' },
    badge: { en: 'Up to 84 Mos | 0% Down opt.', ar: 'تقسيط حتى 84 شهراً | تمويل حتى 100%' },
    tagline: { en: 'Fastest credit approval in Egypt', ar: 'أسهل إجراءات وأسرع موافقة ائتمانية في مصر' },
    description: {
      en: 'Flexible auto financing solutions with competitive interest rates and extended repayment terms for new vehicles.',
      ar: 'برامج تمويل مرنة تناسب الموظفين وأصحاب المهن الحرة، مع إمكانية تمويل كامل قيمة السيارة وسرعة صرف التمويل.',
    },
    brandColor: 'from-amber-600/20 to-amber-900/10 border-amber-500/30 text-amber-500',
    badgeBg: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/25',
    iconSvg: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    ),
  },
  {
    id: 'mobil-1',
    slug: 'mobil-1',
    name: { en: 'Mobil 1 Engine Protection', ar: 'موبيل 1 - الزيوت التخليقية' },
    category: { en: 'Engine Oils & Lubricants', ar: 'زيوت وحماية المحركات' },
    badge: { en: '10,000 KM | Turbo & GDI Protection', ar: 'حماية 10,000 كم | للمحركات الحديثة والتيربو' },
    tagline: { en: 'Global OEM certified synthetic oil', ar: 'الزيت الموصى به عالمياً للحفاظ على ضمان محركك' },
    description: {
      en: 'Advanced full synthetic motor oil delivering ultimate engine protection, fuel efficiency, and temperature control.',
      ar: 'تركيبة تخليقية متقدمة تحمي محركات التيربو والـ GDI من الرواسب والحرارة العالية وتضمن استقرار الأداء.',
    },
    brandColor: 'from-red-600/20 to-red-900/10 border-red-500/30 text-red-500',
    badgeBg: 'bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/25',
    iconSvg: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
  {
    id: 'misr-insurance',
    slug: 'misr-insurance',
    name: { en: 'Misr Insurance Auto Cover', ar: 'مصر للتأمين - التأمين الشامل' },
    category: { en: 'Comprehensive Motor Insurance', ar: 'التأمين الشامل للسيارات' },
    badge: { en: 'Authorized Agency Repair | Roadside', ar: 'إصلاح بالتوكيل المعتمد | مساعدة على الطريق' },
    tagline: { en: 'Egypt’s largest insurer since 1900', ar: 'حماية كاملة لاستثمارك وشبكة إصلاح معتمدة' },
    description: {
      en: 'Complete coverage against traffic accidents, theft, fire, and roadside emergencies with fast track repairs at official agency centers.',
      ar: 'وثيقة تأمين شاملة توفر راحة البال وحماية ضد الحوادث والسرقة مع إمكانية الإصلاح المباشر بمراكز الوكيل الرسمية.',
    },
    brandColor: 'from-blue-600/20 to-blue-900/10 border-blue-500/30 text-blue-500',
    badgeBg: 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/25',
    iconSvg: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
  },
  {
    id: 'vodafone',
    slug: 'vodafone',
    name: { en: 'Vodafone Connected Car', ar: 'فودافون - إنترنت السيارات الذكية' },
    category: { en: 'Connected Car & Telematics', ar: 'تكنولوجيا الاتصال والـ eSIM' },
    badge: { en: '4G/5G Ready | Live GPS & Media', ar: 'شريحة مدمجة | ملاحة وتحديثات وبث مباشر' },
    tagline: { en: 'Seamless high-speed in-cabin WiFi', ar: 'أقوى شبكة لخرائط الملاحة وشاشات الترفيه' },
    description: {
      en: 'High-speed internet connectivity for onboard navigation screens, real-time traffic updates, and wireless hotspot.',
      ar: 'حلول إنترنت متصلة للمقصورة الذكية تتيح تحديثات الخرائط اللحظية وبث الموسيقى والشاشات دون انقطاع.',
    },
    brandColor: 'from-rose-600/20 to-rose-900/10 border-rose-500/30 text-rose-500',
    badgeBg: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/25',
    iconSvg: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
      </svg>
    ),
  },
];

export interface ModelEcosystemDockProps {
  carName: string;
  locale: SiteLocale;
  modelServices?: ModelServiceCategory[];
  carSlug?: string;
}

export default function ModelEcosystemDock({
  carName,
  locale,
  modelServices = [],
  carSlug,
}: ModelEcosystemDockProps) {
  const isAr = locale === 'ar';

  // Active categories that have connected providers
  const activeServices = modelServices.filter((s) => s.providers && s.providers.length > 0);

  return (
    <section className="panel mt-12 border-t border-[var(--line)] pt-8">
      {/* Header and Advisory Context */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--gold-glass)] text-[var(--gold)] border border-[var(--gold-border)] mb-2">
            <span>🏛️</span>
            <span>{isAr ? 'منظومة الموزعين والخدمات المعتمدة' : 'Authorized Network & Ecosystem'}</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-[var(--ink)]">
            {isAr
              ? `شبكة المعارض ومراكز الخدمة المعتمدة لـ ${carName}`
              : `Authorized Showrooms & Certified Service for ${carName}`}
          </h2>
          <p className="text-xs md:text-sm text-[var(--ink-soft)] mt-1 max-w-2xl">
            {isAr
              ? 'تواصل مباشرة مع المعارض والوكلاء ومراكز الصيانة المعتمدة لتقديم هذا الموديل عبر واتساب المباشر لكل فرع.'
              : 'Connect directly with authorized dealers, verified service centers, and certified lenders for this model via direct WhatsApp.'}
          </p>
        </div>

        <div className="text-[11px] text-[var(--ink-soft)] bg-[var(--page-sunk)] px-3 py-1.5 rounded-lg border border-[var(--line)] self-start md:self-auto flex items-center gap-1.5 font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>{isAr ? 'شبكة معتمدة وموثقة من أوتوفيون' : 'Verified by AutoFyon Platform'}</span>
        </div>
      </div>

      {/* 1. Connected Dynamic Providers by Category (if any linked by Admin) */}
      {activeServices.length > 0 && (
        <div className="space-y-6 mb-8">
          {activeServices.map((cat) => (
            <div key={cat.id} className="rounded-2xl border border-[var(--line)] p-4 sm:p-5 bg-white/50 dark:bg-neutral-900/50">
              <div className="flex items-center justify-between mb-3 border-b border-[var(--line)] pb-2.5">
                <h3 className="font-bold text-sm sm:text-base flex items-center gap-2 text-[var(--ink)]">
                  <span>{cat.id === 'showrooms' ? '🏢' : cat.id === 'maintenance' ? '🛠️' : cat.id === 'spare_parts' ? '⚙️' : '💼'}</span>
                  <span>{isAr ? cat.label_ar : cat.label}</span>
                </h3>
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#c4a265]/15 text-[#8b7340] dark:text-[#e6cb97] font-mono">
                  {cat.providers.length} {isAr ? 'جهة معتمدة' : 'providers'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {cat.providers.map((p) => {
                  const pName = isAr ? (p.name_ar || p.name) : p.name;
                  const waText = encodeURIComponent(
                    isAr
                      ? `مرحباً ${pName}، أتواصل معكم عبر منصة أوتوفيون بخصوص سيارة ${carName}.`
                      : `Hello ${pName}, I am contacting you via AutoFyon regarding the ${carName}.`
                  );

                  return (
                    <div
                      key={p.id}
                      className="flex flex-col justify-between p-4 rounded-xl border border-[var(--line)] bg-white dark:bg-neutral-900 hover:border-[#c4a265]/60 transition-all shadow-sm"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                            {isAr ? 'معتمد رسمياً' : 'Verified Partner'}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono">AutoFyon Partner</span>
                        </div>
                        <h4 className="font-bold text-sm text-[var(--ink)] line-clamp-1">{pName}</h4>
                        <p className="text-xs text-[var(--ink-soft)] mt-1">
                          {isAr ? 'خدمات معتمدة متوفرة لهذا الطراز' : 'Certified services available for this model'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-[var(--line)]">
                        <a
                          href={`https://wa.me/?text=${waText}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors no-underline shadow-sm"
                        >
                          <span>💬</span>
                          <span>{isAr ? 'واتساب مباشر' : 'Direct WhatsApp'}</span>
                        </a>
                        <a
                          href={`/${p.slug}`}
                          className="py-1.5 px-3 rounded-lg border border-[var(--line)] hover:bg-gray-100 dark:hover:bg-neutral-800 text-xs font-medium text-[var(--ink)] transition-colors no-underline"
                        >
                          {isAr ? 'الملف ←' : 'Profile →'}
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 2. National Ecosystem & Finance Partners */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {PARTNERS.map((partner) => {
          const name = isAr ? partner.name.ar : partner.name.en;
          const category = isAr ? partner.category.ar : partner.category.en;
          const badge = isAr ? partner.badge.ar : partner.badge.en;
          const tagline = isAr ? partner.tagline.ar : partner.tagline.en;
          const desc = isAr ? partner.description.ar : partner.description.en;

          return (
            <a
              key={partner.id}
              href={`/${partner.slug}`}
              className="group relative flex flex-col justify-between p-5 rounded-2xl bg-gradient-to-b from-white/70 to-white/40 dark:from-neutral-900/70 dark:to-neutral-950/40 border border-[var(--line)] hover:border-[var(--signal)] hover:shadow-lg transition duration-200 no-underline"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-2.5 rounded-xl border bg-gradient-to-br ${partner.brandColor}`}>
                    {partner.iconSvg}
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${partner.badgeBg}`}>
                    {badge}
                  </span>
                </div>

                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-soft)] mb-1">
                  {category}
                </div>
                <h3 className="text-base font-bold text-[var(--ink)] group-hover:text-[var(--signal)] transition-colors">
                  {name}
                </h3>
                <p className="text-xs font-semibold text-[var(--gold)] mt-0.5 line-clamp-1">
                  {tagline}
                </p>
                <p className="text-xs text-[var(--ink-soft)] mt-2 leading-relaxed line-clamp-2">
                  {desc}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 mt-4 border-t border-[var(--line)] text-xs font-semibold text-[var(--signal)]">
                <span>{isAr ? 'استعراض التغطية والفرع' : 'View Coverage & Details'}</span>
                <span className="transform group-hover:translate-x-1 transition-transform rtl:group-hover:-translate-x-1">
                  {isAr ? '←' : '→'}
                </span>
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}
