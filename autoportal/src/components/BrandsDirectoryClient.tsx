'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { localePath, type SiteLocale } from '@/lib/site-locale';
import {
  ORIGIN_REGIONS,
  egyptMarketStatusLabel,
  originRegionLabel,
} from '@/lib/unit-terms';
import type { BrandSummary } from '@/lib/units';

type BrandTab = 'all' | 'new_competing' | 'electrified' | 'ckd';

export default function BrandsDirectoryClient({
  brands,
  locale,
}: {
  brands: BrandSummary[];
  locale: SiteLocale;
}) {
  const isAr = locale === 'ar';
  const [activeTab, setActiveTab] = useState<BrandTab>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('');
  const [search, setSearch] = useState('');

  const carsLabel = isAr ? 'مركبة معروضة' : 'vehicles in stock';
  const modelsLabel = isAr ? 'طرازات' : 'models';
  const availableLabel = isAr ? 'متاح للطلب والاستيراد' : 'Available on request';

  const counts = useMemo(() => ({
    all: brands.length,
    new_competing: brands.filter(
      (b) => b.marketStatus === 'new_entrant' || b.marketStatus === 'competing_challenger' || b.marketStatus === 'upcoming_announced',
    ).length,
    electrified: brands.filter((b) => b.hasElectrified).length,
    ckd: brands.filter((b) => b.localAssembly).length,
  }), [brands]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return brands.filter((b) => {
      if (activeTab === 'new_competing') {
        if (!['new_entrant', 'competing_challenger', 'upcoming_announced'].includes(b.marketStatus ?? '')) {
          return false;
        }
      } else if (activeTab === 'electrified') {
        if (!b.hasElectrified) return false;
      } else if (activeTab === 'ckd') {
        if (!b.localAssembly) return false;
      }
      if (selectedRegion) {
        const regionText = `${b.originRegion ?? ''} ${b.origin ?? ''}`.toLowerCase();
        if (!regionText.includes(selectedRegion.toLowerCase())) return false;
      }
      if (q) {
        const haystack = `${b.name} ${b.nameEn} ${b.nameAr ?? ''} ${b.origin ?? ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [brands, activeTab, selectedRegion, search]);

  const tabs: { id: BrandTab; label: string; count: number }[] = [
    { id: 'all', label: isAr ? 'كل العلامات' : 'All Brands', count: counts.all },
    { id: 'new_competing', label: isAr ? 'علامات جديدة ومنافسة في مصر' : 'New & Competing in Egypt', count: counts.new_competing },
    { id: 'electrified', label: isAr ? 'سيارات كهربائية وهجينة' : 'EV & Hybrid Brands', count: counts.electrified },
    { id: 'ckd', label: isAr ? 'تجميع محلي (CKD)' : 'Locally Assembled (CKD)', count: counts.ckd },
  ];

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => {
            const on = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  on
                    ? 'border-[#c4a265] bg-[#c4a265]/20 text-[var(--ink)] dark:text-white'
                    : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-soft)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="rounded-full bg-[var(--page-sunk)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-soft)]">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedRegion('')}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                !selectedRegion
                  ? 'border-[#c4a265]/70 bg-[#c4a265]/20 text-[var(--gold-deep)]'
                  : 'border-[var(--line)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
              }`}
            >
              {isAr ? 'كل المناشئ' : 'All Origins'}
            </button>
            {ORIGIN_REGIONS.map((region) => {
              const on = selectedRegion === region;
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => setSelectedRegion(on ? '' : region)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    on
                      ? 'border-[#c4a265]/70 bg-[#c4a265]/20 text-[var(--gold-deep)]'
                      : 'border-[var(--line)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
                  }`}
                >
                  {originRegionLabel(region, isAr)}
                </button>
              );
            })}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? 'ابحث عن علامة أو بلد المنشأ...' : 'Filter by brand or origin...'}
            className="w-full sm:w-64 rounded-xl border border-[var(--line)] bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:border-[#c4a265] focus:outline-none"
          />
        </div>
      </div>

      {/* Brands Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--line)] py-16 text-center text-[var(--ink-soft)]">
          <p className="text-sm">
            {isAr ? 'لا توجد علامات مطابقة لهذا التصنيف حالياً.' : 'No brands match the selected classification filter yet.'}
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 list-none p-0">
          {filtered.map((b) => (
            <li key={b.slug} className="group">
              <Link
                href={localePath(locale, [b.slug])}
                className="h-full flex flex-col items-center justify-between p-4 sm:p-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--gold)] transition-all duration-300 hover:scale-[1.03] shadow-lg"
              >
                {/* Brand Emblem / Logo */}
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[var(--page-sunk)] border border-[var(--line)] p-3 flex items-center justify-center relative overflow-hidden group-hover:border-[var(--gold)] transition-colors">
                  {b.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={b.logoUrl}
                      alt={b.name}
                      className="w-full h-full object-contain filter drop-shadow group-hover:scale-110 transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <span className="text-2xl font-black text-[var(--ink-soft)] group-hover:text-[var(--gold-deep)] transition-colors">
                      {b.name.slice(0, 1)}
                    </span>
                  )}
                </div>

                {/* Brand Title & Info */}
                <div className="mt-3 text-center space-y-1 w-full">
                  <h2 className="font-black text-sm sm:text-base text-[var(--ink)] group-hover:text-[var(--gold-deep)] transition-colors line-clamp-1">
                    {b.name}
                  </h2>
                  {isAr && b.nameEn !== b.name && (
                    <p className="text-[10px] text-[var(--ink-soft)] font-mono tracking-wider line-clamp-1">
                      {b.nameEn}
                    </p>
                  )}
                  {(b.originRegion || b.origin) && (
                    <p className="text-[10px] text-[var(--ink-soft)] line-clamp-1">
                      {b.originRegion ? originRegionLabel(b.originRegion, isAr) : b.origin}
                    </p>
                  )}
                </div>

                {/* Status / Stock Pills */}
                <div className="mt-3 w-full flex flex-col items-center gap-1.5 text-center">
                  {b.marketStatus && (b.marketStatus === 'new_entrant' || b.marketStatus === 'competing_challenger' || b.marketStatus === 'upcoming_announced') && (
                    <span className="inline-block text-[10px] font-bold text-[var(--gold-deep)] bg-[var(--gold-glass)] border border-[var(--gold-border)] px-2 py-0.5 rounded-full">
                      {egyptMarketStatusLabel(b.marketStatus, isAr)}
                    </span>
                  )}
                  {b.localAssembly && (
                    <span className="inline-block text-[10px] font-bold text-sky-700 dark:text-sky-300 bg-sky-500/10 border border-sky-500/25 px-2 py-0.5 rounded-full">
                      {isAr ? 'تجميع محلي CKD' : 'CKD Egypt'}
                    </span>
                  )}
                  {b.count > 0 ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                      <span>●</span> {b.count} {carsLabel}
                    </span>
                  ) : b.modelCount > 0 ? (
                    <span className="inline-block text-[10px] font-medium text-[var(--ink-soft)] bg-[var(--page-sunk)] px-2 py-0.5 rounded-full border border-[var(--line)]">
                      {b.modelCount} {modelsLabel}
                    </span>
                  ) : (
                    <span className="inline-block text-[10px] font-medium text-[var(--ink-soft)] bg-[var(--page-sunk)] px-2 py-0.5 rounded-full border border-[var(--line)]">
                      {availableLabel}
                    </span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
