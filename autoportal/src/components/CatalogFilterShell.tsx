'use client';

import { useState, type ReactNode } from 'react';

export default function CatalogFilterShell({
  activeCount,
  isAr,
  children,
}: {
  activeCount: number;
  isAr: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between md:hidden">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-white/80 dark:bg-[#12161d] px-4 py-2 text-xs font-bold text-[var(--ink)] dark:text-white shadow-sm"
        >
          <span>{open ? '✕' : '⚙️'}</span>
          <span>
            {open
              ? (isAr ? 'إخفاء فلاتر البحث المتقدمة' : 'Hide Advanced Filters')
              : (isAr ? 'فلاتر البحث المتقدمة' : 'Advanced Filters')}
          </span>
          {activeCount > 0 ? (
            <span className="rounded-full bg-[#c4a265] px-2 py-0.5 text-[10px] font-black text-black">
              {activeCount}
            </span>
          ) : null}
        </button>
      </div>

      <div className={open ? 'block' : 'hidden md:block'}>
        {children}
      </div>
    </div>
  );
}
