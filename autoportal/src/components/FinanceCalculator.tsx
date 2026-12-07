'use client';

import React, { useState, useMemo, useEffect } from 'react';
import type { SiteLocale } from '@/lib/site-locale';
import { DEFAULT_FINANCE_POLICIES, type FinancePolicy, type FinanceCategory } from '@/lib/finance-policies';

export interface TrimOption {
  id: string;
  name: string;
  name_ar?: string;
  slug?: string;
  price: number;
}

export interface FinanceCalculatorProps {
  price: number;
  locale: SiteLocale;
  carName?: string;
  carSlug?: string;
  trims?: TrimOption[];
  initialPolicies?: FinancePolicy[];
}

export default function FinanceCalculator({
  price: initialBasePrice,
  locale,
  carName = 'السيارة',
  carSlug,
  trims = [],
  initialPolicies,
}: FinanceCalculatorProps) {
  const isAr = locale === 'ar';

  // Policies state (initialized with props or defaults, then optionally refreshed)
  const [policies, setPolicies] = useState<FinancePolicy[]>(() => {
    if (Array.isArray(initialPolicies) && initialPolicies.length > 0) {
      return initialPolicies;
    }
    return DEFAULT_FINANCE_POLICIES;
  });

  // Selected Trim
  const [selectedTrimId, setSelectedTrimId] = useState<string>(() => {
    return trims.length > 0 ? trims[0].id : '';
  });

  // Active Price based on selected trim or initial price
  const activePrice = useMemo(() => {
    if (selectedTrimId) {
      const foundTrim = trims.find((t) => t.id === selectedTrimId);
      if (foundTrim && foundTrim.price > 0) {
        return foundTrim.price;
      }
    }
    return initialBasePrice > 0 ? initialBasePrice : 1500000;
  }, [selectedTrimId, trims, initialBasePrice]);

  // Payment Mode
  const [paymentMode, setPaymentMode] = useState<'finance' | 'cash'>('finance');

  // Active Category Filter
  const [activeCategory, setActiveCategory] = useState<FinanceCategory | 'all'>('all');

  // Filtered Active Policies
  const activePolicies = useMemo(() => {
    const act = policies.filter((p) => p.active);
    if (activeCategory === 'all') return act;
    return act.filter((p) => p.category === activeCategory);
  }, [policies, activeCategory]);

  // Selected Bank / Policy
  const [selectedBankId, setSelectedBankId] = useState<string>(() => {
    const act = (initialPolicies || DEFAULT_FINANCE_POLICIES).filter((p) => p.active);
    return act.length > 0 ? act[0].id : 'nbe';
  });

  const selectedPolicy = useMemo(() => {
    return activePolicies.find((p) => p.id === selectedBankId) || activePolicies[0] || DEFAULT_FINANCE_POLICIES[0];
  }, [activePolicies, selectedBankId]);

  // Sliders State
  const [downPaymentPct, setDownPaymentPct] = useState<number>(() => {
    return selectedPolicy ? Math.max(20, selectedPolicy.minDpPercent) : 25;
  });
  const [tenureMonths, setTenureMonths] = useState<number>(60);

  // Keep down payment percentage within bank limit when bank changes
  useEffect(() => {
    if (selectedPolicy) {
      if (downPaymentPct < selectedPolicy.minDpPercent) {
        setDownPaymentPct(selectedPolicy.minDpPercent);
      }
      if (tenureMonths > selectedPolicy.maxMonths) {
        setTenureMonths(selectedPolicy.maxMonths);
      }
    }
  }, [selectedPolicy, downPaymentPct, tenureMonths]);

  // Calculated figures
  const downPaymentAmount = useMemo(() => {
    return Math.round((activePrice * downPaymentPct) / 100);
  }, [activePrice, downPaymentPct]);

  const financedAmount = useMemo(() => {
    return Math.max(0, activePrice - downPaymentAmount);
  }, [activePrice, downPaymentAmount]);

  const tenureYears = tenureMonths / 12;
  const flatRate = selectedPolicy ? selectedPolicy.annualFlatRate : 0.11;
  const totalInterest = Math.round(financedAmount * flatRate * tenureYears);
  const totalPayable = financedAmount + totalInterest;
  const monthlyInstallment = tenureMonths > 0 ? Math.round(totalPayable / tenureMonths) : 0;
  const adminFee = selectedPolicy ? Math.round((financedAmount * selectedPolicy.adminFeePct) / 100) : 0;

  // Selected Trim Label
  const selectedTrimObj = trims.find((t) => t.id === selectedTrimId);
  const selectedTrimName = selectedTrimObj
    ? isAr
      ? selectedTrimObj.name_ar || selectedTrimObj.name
      : selectedTrimObj.name
    : '';

  // WhatsApp Pre-filled Lead Message
  const whatsappMessage = useMemo(() => {
    const bankName = selectedPolicy ? (isAr ? selectedPolicy.name.ar : selectedPolicy.name.en) : '';
    const textAr = `السلام عليكم ورحمة الله، أود التقديم على تمويل وتقسيط سيارة ${carName}${
      selectedTrimName ? ` (فئة ${selectedTrimName})` : ''
    } عبر أوتوفيون:
- السعر الإجمالي: ${activePrice.toLocaleString()} ج.م
- الجهة التمويلية: ${bankName}
- المقدم المدفوع: ${downPaymentPct}% (${downPaymentAmount.toLocaleString()} ج.م)
- مدة التقسيط: ${tenureMonths} شهراً
- القسط الشهري التقريبي: ${monthlyInstallment.toLocaleString()} ج.م/شهر
برجاء التواصل معي لمراجعة الشروط والمستندات المطلوبة.`;

    const textEn = `Hello, I would like to apply for car financing for ${carName}${
      selectedTrimName ? ` (${selectedTrimName})` : ''
    } via AutoFyon:
- Total Price: ${activePrice.toLocaleString()} EGP
- Financing Partner: ${bankName}
- Down Payment: ${downPaymentPct}% (${downPaymentAmount.toLocaleString()} EGP)
- Duration: ${tenureMonths} Months
- Est. Monthly Installment: ${monthlyInstallment.toLocaleString()} EGP/mo
Please contact me to proceed with documents and verification.`;

    return encodeURIComponent(isAr ? textAr : textEn);
  }, [
    carName,
    selectedTrimName,
    activePrice,
    selectedPolicy,
    isAr,
    downPaymentPct,
    downPaymentAmount,
    tenureMonths,
    monthlyInstallment,
  ]);

  const categoryLabels: Record<FinanceCategory | 'all', { ar: string; en: string }> = {
    all: { ar: 'كافة الجهات', en: 'All Providers' },
    bank: { ar: 'بنوك معتمدة', en: 'Commercial Banks' },
    islamic: { ar: 'مرابحة إسلامية', en: 'Islamic Murabaha' },
    company: { ar: 'شركات تمويل', en: 'Finance Companies' },
    showroom: { ar: 'تقسيط مباشر', en: 'Showroom Direct' },
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="rounded-3xl border border-black/10 dark:border-neutral-800 p-5 sm:p-7 bg-white dark:bg-neutral-900 shadow-md space-y-6"
      id="finance-calculator"
    >
      {/* Header and Mode Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/10 dark:border-neutral-800 pb-5">
        <div>
          <div className="inline-block text-[11px] font-extrabold bg-blue-500/10 text-blue-700 dark:text-blue-400 px-3 py-1 rounded-full mb-1">
            {isAr ? 'حاسبة التمويل والأقساط الرسمية' : 'Official Auto Finance & Installments'}
          </div>
          <h3 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <span>🧮</span>
            <span>
              {isAr
                ? `حاسبة تقسيط ${carName}`
                : `${carName} Payment & Installment Calculator`}
            </span>
          </h3>
          <p className="text-xs opacity-65 mt-0.5">
            {isAr
              ? 'احسب قسطك الشهري بدقة وفقاً لسياسات البنوك المصرية وشركات التمويل المعتمدة لعام 2025/2026'
              : 'Calculate your exact monthly payment based on official Egyptian banks and verified lenders'}
          </p>
        </div>

        {/* Cash vs Finance Switch */}
        <div className="inline-flex rounded-xl border border-black/10 dark:border-neutral-700 p-1 bg-black/[0.03] dark:bg-neutral-800 text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => setPaymentMode('finance')}
            className={`px-3.5 py-1.5 rounded-lg transition ${
              paymentMode === 'finance'
                ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            {isAr ? 'تقسيط وتمويل بنكي' : 'Bank Installments'}
          </button>
          <button
            type="button"
            onClick={() => setPaymentMode('cash')}
            className={`px-3.5 py-1.5 rounded-lg transition ${
              paymentMode === 'cash'
                ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            {isAr ? 'شراء نقدي كاش' : 'Direct Cash'}
          </button>
        </div>
      </div>

      {/* Trims Selector (if model has multiple trims) */}
      {trims.length > 0 && (
        <div className="space-y-2 bg-black/[0.02] dark:bg-neutral-800/40 p-4 rounded-2xl border border-black/5 dark:border-neutral-800">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200">
              <span>🚗</span>
              <span>{isAr ? 'اختر فئة السيارة (Trim Selection):' : 'Select Vehicle Trim:'}</span>
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-sm">
              {activePrice.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {trims.map((trim) => {
              const isSelected = trim.id === selectedTrimId;
              const trimTitle = isAr ? trim.name_ar || trim.name : trim.name;
              return (
                <button
                  key={trim.id}
                  type="button"
                  onClick={() => setSelectedTrimId(trim.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition shrink-0 border flex flex-col items-start gap-0.5 ${
                    isSelected
                      ? 'bg-black text-white dark:bg-white dark:text-black border-transparent shadow-sm'
                      : 'bg-white dark:bg-neutral-900 border-black/10 dark:border-neutral-700 opacity-75 hover:opacity-100'
                  }`}
                >
                  <span>{trimTitle}</span>
                  {trim.price > 0 && (
                    <span className={`text-[10px] font-normal ${isSelected ? 'opacity-80' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}`}>
                      {trim.price.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {paymentMode === 'cash' ? (
        /* Cash Purchase View */
        <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                {isAr ? 'السعر النقدي الرسمي' : 'Official Cash Purchase Price'}
              </span>
              <div className="text-3xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
                {activePrice.toLocaleString()} {isAr ? 'جنيه مصري' : 'EGP'}
              </div>
            </div>
            <div className="text-xs text-neutral-600 dark:text-neutral-300">
              {isAr ? 'يشمل الضريبة والمواصفات الرسمية' : 'Inclusive of official specs & local taxes'}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-emerald-500/20 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-emerald-600">✓</span>
              <span>{isAr ? 'تسليم فوري ومباشر من الوكلاء' : 'Direct delivery from authorized agents'}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-emerald-600">✓</span>
              <span>{isAr ? 'نقل ملكية وتسجيل مروري سريع' : 'Fast title transfer & traffic registry'}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-emerald-600">✓</span>
              <span>{isAr ? 'ضمان الوكيل المعتمد في مصر' : 'Official agency warranty included'}</span>
            </div>
          </div>

          <div className="pt-2">
            <a
              href={`https://wa.me/201000000000?text=${whatsappMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition shadow-sm"
            >
              <span>💬</span>
              <span>{isAr ? 'استفسر واحجز السيارة نقداً عبر واتساب' : 'Inquire & Book Cash via WhatsApp'}</span>
            </a>
          </div>
        </div>
      ) : (
        /* Installment & Financing View */
        <div className="space-y-6">
          {/* Bank Category Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold">
            {(['all', 'bank', 'islamic', 'company', 'showroom'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-xl transition shrink-0 ${
                  activeCategory === cat
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-black/[0.04] dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-black/[0.08]'
                }`}
              >
                {categoryLabels[cat][locale]}
              </button>
            ))}
          </div>

          {/* Bank / Financing Institution Selector */}
          <div>
            <label className="block text-xs font-bold opacity-75 mb-1.5">
              {isAr ? 'اختر البنك أو جهة التمويل:' : 'Select Bank / Financing Organization:'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {activePolicies.map((p) => {
                const isSelected = p.id === selectedBankId;
                const pTitle = isAr ? p.name.ar : p.name.en;
                const pRate = (p.annualFlatRate * 100).toFixed(1);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedBankId(p.id)}
                    className={`p-3 rounded-2xl border text-start transition flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'border-blue-600 bg-blue-500/[0.06] dark:bg-blue-500/[0.1] shadow-sm'
                        : 'border-black/10 dark:border-neutral-800 bg-white dark:bg-neutral-900 opacity-75 hover:opacity-100 hover:border-black/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 w-full">
                      <span className="font-bold text-xs leading-snug">{pTitle}</span>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300 shrink-0">
                        {pRate}% {isAr ? 'فائدة' : 'rate'}
                      </span>
                    </div>
                    <span className="text-[11px] opacity-60 line-clamp-1">{isAr ? p.sub.ar : p.sub.en}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders: Down Payment & Duration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 rounded-2xl bg-black/[0.02] dark:bg-neutral-800/40 border border-black/5 dark:border-neutral-800">
            {/* Down Payment Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span className="opacity-75">{isAr ? 'المقدم المدفوع:' : 'Down Payment:'}</span>
                <span className="text-blue-600 dark:text-blue-400 font-extrabold">
                  {downPaymentPct}% ({downPaymentAmount.toLocaleString()} {isAr ? 'ج.م' : 'EGP'})
                </span>
              </div>
              <input
                type="range"
                min={selectedPolicy ? selectedPolicy.minDpPercent : 15}
                max="75"
                step="5"
                value={downPaymentPct}
                onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] opacity-50 font-semibold">
                <span>{selectedPolicy ? selectedPolicy.minDpPercent : 15}% ({isAr ? 'الحد الأدنى' : 'Min'})</span>
                <span>75%</span>
              </div>
            </div>

            {/* Duration Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span className="opacity-75">{isAr ? 'مدة التقسيط:' : 'Loan Duration:'}</span>
                <span className="text-purple-600 dark:text-purple-400 font-extrabold">
                  {tenureMonths} {isAr ? 'شهراً' : 'Months'} ({(tenureMonths / 12).toFixed(1)} {isAr ? 'سنوات' : 'Years'})
                </span>
              </div>
              <input
                type="range"
                min="12"
                max={selectedPolicy ? selectedPolicy.maxMonths : 84}
                step="12"
                value={tenureMonths}
                onChange={(e) => setTenureMonths(Number(e.target.value))}
                className="w-full accent-purple-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] opacity-50 font-semibold">
                <span>12 {isAr ? 'شهر' : 'Mo'}</span>
                <span>{selectedPolicy ? selectedPolicy.maxMonths : 84} {isAr ? 'شهر' : 'Mo'} ({isAr ? 'الحد الأقصى' : 'Max'})</span>
              </div>
            </div>
          </div>

          {/* Result Card: Monthly Payment + Detailed Breakdown */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-emerald-500/10 via-blue-500/5 to-purple-500/10 border border-emerald-500/20 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/10 dark:border-neutral-700 pb-4">
              <div>
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                  {isAr ? 'القسط الشهري التقديري' : 'Estimated Monthly Installment'}
                </span>
                <div className="text-3xl sm:text-4xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                  {monthlyInstallment.toLocaleString()} <span className="text-sm font-bold text-neutral-600 dark:text-neutral-400">{isAr ? 'جنيه / شهر' : 'EGP / mo'}</span>
                </div>
              </div>

              {/* Direct Apply Button */}
              <a
                href={`https://wa.me/201000000000?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm transition shadow-lg shadow-emerald-600/20 hover:scale-[1.02] active:scale-95 shrink-0"
              >
                <span>💬</span>
                <span>{isAr ? 'تقديم طلب تقسيط الآن عبر واتساب' : 'Apply for Financing on WhatsApp'}</span>
              </a>
            </div>

            {/* Financial Details Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white/70 dark:bg-neutral-800/70 border border-black/5 dark:border-neutral-700">
                <span className="opacity-60 block text-[11px]">{isAr ? 'مبلغ التمويل الصافي' : 'Net Financed Amount'}</span>
                <span className="font-extrabold text-sm text-neutral-900 dark:text-neutral-100">
                  {financedAmount.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white/70 dark:bg-neutral-800/70 border border-black/5 dark:border-neutral-700">
                <span className="opacity-60 block text-[11px]">{isAr ? 'إجمالي الفائدة / المرابحة' : 'Total Profit / Interest'}</span>
                <span className="font-extrabold text-sm text-blue-600 dark:text-blue-400">
                  {totalInterest.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white/70 dark:bg-neutral-800/70 border border-black/5 dark:border-neutral-700">
                <span className="opacity-60 block text-[11px]">{isAr ? 'المصاريف الإدارية' : 'Estimated Admin Fee'}</span>
                <span className="font-extrabold text-sm text-amber-600 dark:text-amber-400">
                  {adminFee.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white/70 dark:bg-neutral-800/70 border border-black/5 dark:border-neutral-700">
                <span className="opacity-60 block text-[11px]">{isAr ? 'إجمالي المبلغ المسدد' : 'Total Payable Amount'}</span>
                <span className="font-extrabold text-sm text-purple-600 dark:text-purple-400">
                  {totalPayable.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                </span>
              </div>
            </div>

            {/* Terms and Notice Box */}
            {selectedPolicy?.notice && (
              <div className="text-[11px] leading-relaxed opacity-75 p-3.5 rounded-2xl bg-black/[0.03] dark:bg-neutral-800/50 border border-black/5 dark:border-neutral-700">
                <strong>{isAr ? 'شروط وأحكام التمويل:' : 'Financing Terms & Requirements:'} </strong>
                {isAr ? selectedPolicy.notice.ar : selectedPolicy.notice.en}
              </div>
            )}

            {/* Official Platform Backlink Badge */}
            <div className="pt-3 border-t border-black/5 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
              <div className="flex items-center gap-1.5 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>{isAr ? 'مدعوم من محرك تمويل أوتوفيون الرسمي (١١ جهة تمويل)' : 'Powered by Official AutoFyon Finance Engine (11 Lenders)'}</span>
              </div>
              <a
                href="https://autofyon.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8b7340] dark:text-[#e6cb97] hover:underline font-semibold flex items-center gap-1"
              >
                <span>autofyon.com</span>
                <span>↗</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
