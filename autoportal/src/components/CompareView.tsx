'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { localeDir, localePath, type SiteLocale } from '@/lib/site-locale';
import type { ComparePickerOption, ComparedVehicle } from '@/lib/compare';
import {
  bodyTypeLabel,
  egyptMarketStatusLabel,
  originRegionLabel,
  qualityTierLabel,
  vehicleCategoryLabel,
} from '@/lib/unit-terms';

export default function CompareView({
  locale,
  options,
  vehicles,
  selectedSlugs,
}: {
  locale: SiteLocale;
  options: ComparePickerOption[];
  vehicles: ComparedVehicle[];
  selectedSlugs: string[];
}) {
  const router = useRouter();
  const isAr = locale === 'ar';
  const [slots, setSlots] = useState<[string, string, string]>([
    selectedSlugs[0] || '',
    selectedSlugs[1] || '',
    selectedSlugs[2] || '',
  ]);

  const applyComparison = (nextSlots: [string, string, string]) => {
    const active = nextSlots.filter(Boolean);
    const target = active.length
      ? `${localePath(locale, ['compare'])}?models=${encodeURIComponent(active.join(','))}`
      : localePath(locale, ['compare']);
    router.push(target);
  };

  const handleSlotChange = (idx: 0 | 1 | 2, val: string) => {
    const next: [string, string, string] = [...slots] as [string, string, string];
    next[idx] = val;
    setSlots(next);
    applyComparison(next);
  };

  const specRows: {
    key: string;
    label: string;
    get: (v: ComparedVehicle) => string;
  }[] = [
    {
      key: 'price',
      label: isAr ? 'السعر الرسمي / الابتدائي' : 'Starting / Official Price',
      get: (v) => (v.priceEgp
        ? `${v.priceEgp.toLocaleString(isAr ? 'ar-EG' : 'en-US')} ${isAr ? 'ج.م' : 'EGP'}`
        : (isAr ? 'عند الطلب' : 'On request')),
    },
    {
      key: 'category',
      label: isAr ? 'فئة المركبة ونمط الهيكل' : 'Vehicle Category & Body',
      get: (v) => [
        vehicleCategoryLabel(v.vehicleCategory, isAr),
        v.bodyType ? bodyTypeLabel(v.bodyType, isAr) : null,
        v.segment,
      ].filter(Boolean).join(' · ') || '—',
    },
    {
      key: 'market_status',
      label: isAr ? 'الوضع في مصر والمنشأ' : 'Egypt Status & Origin',
      get: (v) => [
        v.marketStatus ? egyptMarketStatusLabel(v.marketStatus, isAr) : null,
        v.originRegion ? originRegionLabel(v.originRegion, isAr) : null,
        v.localAssembly ? (isAr ? 'تجميع محلي CKD' : 'Local Assembly (CKD)') : null,
      ].filter(Boolean).join(' · ') || '—',
    },
    {
      key: 'quality',
      label: isAr ? 'فئة الجودة والأمان' : 'Quality Tier & Safety',
      get: (v) => [
        v.qualityTier ? qualityTierLabel(v.qualityTier, isAr) : null,
        v.safetyProgram,
      ].filter(Boolean).join(' · ') || '—',
    },
    {
      key: 'warranty',
      label: isAr ? 'الضمان الرسمي' : 'Official Warranty',
      get: (v) => {
        const parts: string[] = [];
        if (v.warrantyYears) parts.push(isAr ? `${v.warrantyYears} سنوات` : `${v.warrantyYears} years`);
        if (v.warrantyKm) parts.push(`${v.warrantyKm.toLocaleString(isAr ? 'ar-EG' : 'en-US')} ${isAr ? 'كم' : 'km'}`);
        if (v.batteryWarrantyYears) {
          parts.push(isAr ? `بطارية ${v.batteryWarrantyYears} س` : `${v.batteryWarrantyYears}y battery`);
        }
        return parts.join(' / ') || '—';
      },
    },
    {
      key: 'engine',
      label: isAr ? 'منظومة الدفع والمحرك' : 'Powertrain & Engine',
      get: (v) => v.engineType || '—',
    },
    {
      key: 'power',
      label: isAr ? 'القوة والعزم' : 'Power & Torque',
      get: (v) => [
        v.powerHp ? `${v.powerHp} HP` : null,
        v.torqueNm ? `${v.torqueNm} Nm` : null,
      ].filter(Boolean).join(' · ') || '—',
    },
    {
      key: 'transmission',
      label: isAr ? 'ناقل الحركة والأداء' : 'Transmission & Performance',
      get: (v) => [
        v.transmission,
        v.acceleration ? `0-100: ${v.acceleration}s` : null,
        v.topSpeed ? `${v.topSpeed} km/h` : null,
      ].filter(Boolean).join(' · ') || '—',
    },
    {
      key: 'dealers',
      label: isAr ? 'شبكة الوكلاء والمعارض' : 'Assigned Dealers / Agents',
      get: (v) => (v.dealerCount > 0
        ? (isAr ? `${v.dealerCount} وكلاء/معارض مرتبطة` : `${v.dealerCount} linked dealers`)
        : (isAr ? 'غير مرتبط بعد' : 'None linked yet')),
    },
  ];

  return (
    <main dir={localeDir(locale)} className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-12 space-y-8">
      <header className="space-y-2 border-b border-[var(--line)] pb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--gold-glass)] px-3 py-1 text-[11px] font-bold text-[var(--gold-deep)] dark:text-[#dfbe7e]">
          <span>⚖️</span>
          <span>{isAr ? 'مقارنة ذكية للمشترين في مصر' : 'EGYPT BUYER SIDE-BY-SIDE COMPARISON'}</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-[var(--ink)] dark:text-white">
          {isAr ? 'قارن بين الموديلات والفئات جنباً إلى جنب' : 'Compare Vehicles & Trims Side by Side'}
        </h1>
        <p className="text-sm text-[var(--ink-soft)] dark:text-neutral-400 max-w-3xl">
          {isAr
            ? 'قارن العلامات الجديدة والمنافسة مع العلامات التقليدية في مصر من حيث الأسعار، الضمان، منظومة الدفع، الأمان، وتوفر الوكلاء.'
            : 'Compare rising challenger brands against established leaders in Egypt across price, warranty coverage, powertrain, safety, and dealer support.'}
        </p>
      </header>

      {/* Responsive 3-Slot Selector */}
      <section aria-label={isAr ? 'اختيار السيارات للمقارنة' : 'Select vehicles to compare'} className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {([0, 1, 2] as const).map((idx) => (
          <div key={idx} className="rounded-2xl border border-[var(--line)] bg-white/80 dark:bg-[#12161d] p-4 space-y-2 shadow-sm">
            <label className="block text-xs font-bold text-[var(--ink-soft)] dark:text-neutral-400">
              {isAr ? `المركبة ${idx + 1}` : `Vehicle ${idx + 1}`}
            </label>
            <select
              value={slots[idx]}
              onChange={(e) => handleSlotChange(idx, e.target.value)}
              className="catalog-input"
            >
              <option value="">{isAr ? '— اختر طرازاً أو فئة —' : '— Select model or trim —'}</option>
              {options.map((opt) => (
                <option key={opt.slug} value={opt.slug}>
                  {opt.brandName} · {(isAr && opt.name_ar ? opt.name_ar : opt.name)}
                  {opt.type_id === 'vehicle_trim' ? (isAr ? ' (فئة)' : ' (Trim)') : ''}
                </option>
              ))}
            </select>
          </div>
        ))}
      </section>

      {vehicles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--line-strong)] p-10 text-center space-y-3 bg-white/40 dark:bg-white/[0.02]">
          <p className="text-lg font-bold text-[var(--ink)] dark:text-white">
            {isAr ? 'اختر سيارتين على الأقل لبدء المقارنة' : 'Pick 2 or 3 vehicles above to compare side by side'}
          </p>
          <p className="text-xs text-[var(--ink-soft)] dark:text-neutral-400">
            {isAr
              ? 'يمكنك مقارنة أي موديل أو فئة مباشرة مع منافسيها في السوق المصري.'
              : 'You can compare any standalone model or trim minisite in the Egyptian catalog.'}
          </p>
          <Link
            href={localePath(locale, ['cars'])}
            className="inline-flex items-center gap-2 rounded-xl bg-[#c4a265] px-4 py-2 text-xs font-bold text-black hover:brightness-110"
          >
            {isAr ? 'تصفح جميع السيارات ←' : 'Browse All Vehicles →'}
          </Link>
        </div>
      ) : (
        <>
          {/* Vehicle Header Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {vehicles.map((v) => (
              <article key={v.id} className="rounded-2xl border border-[var(--line)] bg-white dark:bg-[#12161d] overflow-hidden shadow-sm flex flex-col justify-between">
                <div className="aspect-[16/9] bg-neutral-900/10 dark:bg-black/40 relative overflow-hidden">
                  {v.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={v.imageUrl} alt={v.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs opacity-50">
                      {v.brandName}
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[var(--gold-deep)] dark:text-[#dfbe7e]">
                    <Link href={localePath(locale, [v.brandSlug])} className="hover:underline">
                      {v.brandName}
                    </Link>
                    {v.marketStatus && (v.marketStatus === 'new_entrant' || v.marketStatus === 'competing_challenger') && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-700 dark:text-emerald-300">
                        {egyptMarketStatusLabel(v.marketStatus, isAr)}
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-black text-[var(--ink)] dark:text-white">{v.title}</h2>
                  <div className="text-sm font-black text-[#8b7340] dark:text-[#dfbe7e]" dir="ltr">
                    {v.priceEgp
                      ? `${v.priceEgp.toLocaleString(isAr ? 'ar-EG' : 'en-US')} ${isAr ? 'EGP' : 'EGP'}`
                      : (isAr ? 'السعر عند الطلب' : 'Price on request')}
                  </div>
                  <div className="pt-2">
                    <Link
                      href={localePath(locale, [v.slug])}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--gold-deep)] dark:text-[#dfbe7e] hover:underline"
                    >
                      <span>{isAr ? 'فتح الميني سايت الكامل ←' : 'Open Full Minisite →'}</span>
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop Comparison Table (md+) */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-[var(--line)] bg-white dark:bg-[#12161d] shadow-sm">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--page-sunk)] dark:bg-white/[0.04]">
                  <th className="p-4 text-start font-black text-xs uppercase tracking-wider text-[var(--ink-soft)] dark:text-neutral-400 w-56">
                    {isAr ? 'المواصفة / المعيار' : 'Specification'}
                  </th>
                  {vehicles.map((v) => (
                    <th key={v.id} className="p-4 text-start font-black text-[var(--ink)] dark:text-white">
                      {v.brandName} {v.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {specRows.map((row) => (
                  <tr key={row.key} className="hover:bg-black/[0.015] dark:hover:bg-white/[0.02]">
                    <td className="p-4 font-bold text-xs text-[var(--ink-soft)] dark:text-neutral-400">{row.label}</td>
                    {vehicles.map((v) => (
                      <td key={v.id} className="p-4 font-semibold text-[var(--ink)] dark:text-neutral-100 tabular-nums">
                        {row.get(v)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Attribute Comparison (< md) */}
          <div className="space-y-3 md:hidden">
            {specRows.map((row) => (
              <div key={row.key} className="rounded-xl border border-[var(--line)] bg-white dark:bg-[#12161d] p-4 space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wide text-[var(--gold-deep)] dark:text-[#dfbe7e]">
                  {row.label}
                </h3>
                <div className="divide-y divide-[var(--line)]">
                  {vehicles.map((v) => (
                    <div key={v.id} className="py-2 first:pt-0 last:pb-0 flex items-baseline justify-between gap-3">
                      <span className="text-xs font-bold text-[var(--ink-soft)] dark:text-neutral-400 shrink-0">
                        {v.brandName} {v.title}
                      </span>
                      <span className="text-xs font-semibold text-[var(--ink)] dark:text-white text-end tabular-nums">
                        {row.get(v)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
