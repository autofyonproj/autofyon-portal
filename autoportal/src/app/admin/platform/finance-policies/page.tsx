'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import type { FinancePolicy, FinanceCategory } from '@/lib/finance-policies';

export default function AdminFinancePoliciesPage() {
  const [policies, setPolicies] = useState<FinancePolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Editing state
  const [editingPolicy, setEditingPolicy] = useState<FinancePolicy | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  // Live preview state
  const [previewPrice, setPreviewPrice] = useState(1500000);
  const [previewSelectedBank, setPreviewSelectedBank] = useState<string>('');
  const [previewDpPercent, setPreviewDpPercent] = useState(25);
  const [previewTenureMonths, setPreviewTenureMonths] = useState(60);

  useEffect(() => {
    fetchPolicies();
  }, []);

  async function fetchPolicies() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/finance-policies');
      if (res.ok) {
        const data = await res.json();
        if (data.ok && Array.isArray(data.policies)) {
          setPolicies(data.policies);
          if (data.policies.length > 0) {
            setPreviewSelectedBank(data.policies[0].id);
            setPreviewDpPercent(data.policies[0].minDpPercent || 25);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load policies:', err);
      setStatusMessage({ text: 'فشل في تحميل السياسات المالية', type: 'error' });
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveAll(newPolicies?: FinancePolicy[]) {
    const toSave = newPolicies || policies;
    setSaving(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/admin/finance-policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save', policies: toSave }),
      });
      const data = await res.json();
      if (data.ok) {
        setPolicies(data.policies);
        setStatusMessage({ text: 'تم حفظ كافة سياسات التمويل والبنوك بنجاح ونشرها فورياً للمنصة', type: 'success' });
      } else {
        setStatusMessage({ text: data.error || 'حدث خطأ أثناء الحفظ', type: 'error' });
      }
    } catch {
      setStatusMessage({ text: 'تعذر الاتصال بالخادم لحفظ البيانات', type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function handleResetDefaults() {
    if (!confirm('هل أنت متأكد من رغبتك في استعادة السياسات البنكية الرسمية الافتراضية للقطاع المصرفي المصري؟')) {
      return;
    }
    setSaving(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/admin/finance-policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset' }),
      });
      const data = await res.json();
      if (data.ok) {
        setPolicies(data.policies);
        setStatusMessage({ text: 'تمت استعادة السياسات الرسمية الافتراضية بنجاح', type: 'success' });
      } else {
        setStatusMessage({ text: data.error || 'فشلت الاستعادة', type: 'error' });
      }
    } catch {
      setStatusMessage({ text: 'تعذر الاتصال بالخادم للاستعادة', type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  function handleToggleActive(id: string) {
    const updated = policies.map((p) => (p.id === id ? { ...p, active: !p.active } : p));
    setPolicies(updated);
    handleSaveAll(updated);
  }

  function handleDelete(id: string) {
    if (!confirm('هل أنت متأكد من حذف هذه المؤسسة التمويلية؟')) return;
    const updated = policies.filter((p) => p.id !== id);
    setPolicies(updated);
    handleSaveAll(updated);
  }

  function handleSaveSingleModal(policyData: FinancePolicy) {
    let updated: FinancePolicy[];
    const exists = policies.some((p) => p.id === policyData.id);
    if (exists) {
      updated = policies.map((p) => (p.id === policyData.id ? policyData : p));
    } else {
      updated = [...policies, policyData];
    }
    setPolicies(updated);
    setEditingPolicy(null);
    setIsNewModalOpen(false);
    handleSaveAll(updated);
  }

  const categoryLabels: Record<FinanceCategory, { ar: string; badge: string }> = {
    bank: { ar: 'بنك تجاري معتمد', badge: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20' },
    islamic: { ar: 'مصرف إسلامي (مرابحة)', badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20' },
    company: { ar: 'شركة تمويل استهلاكي مرخصة', badge: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20' },
    showroom: { ar: 'تقسيط مباشر من المعرض', badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20' },
  };

  // Preview calculations
  const activePreviewPolicy = policies.find((p) => p.id === previewSelectedBank) || policies[0];
  const previewDpAmount = activePreviewPolicy ? Math.round((previewPrice * previewDpPercent) / 100) : 0;
  const previewLoanAmount = Math.max(0, previewPrice - previewDpAmount);
  const previewAnnualFlatRate = activePreviewPolicy ? activePreviewPolicy.annualFlatRate : 0.11;
  const previewTenureYears = previewTenureMonths / 12;
  const previewTotalInterest = Math.round(previewLoanAmount * previewAnnualFlatRate * previewTenureYears);
  const previewTotalPayable = previewLoanAmount + previewTotalInterest;
  const previewMonthlyInstallment = previewTenureMonths > 0 ? Math.round(previewTotalPayable / previewTenureMonths) : 0;
  const previewAdminFee = activePreviewPolicy ? Math.round((previewLoanAmount * activePreviewPolicy.adminFeePct) / 100) : 0;

  return (
    <div dir="rtl" className="space-y-8 max-w-7xl mx-auto px-4 py-6">
      {/* Platform Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/10 dark:border-neutral-800 pb-5">
        <div>
          <div className="inline-block text-[11px] font-extrabold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-2.5 py-0.5 rounded-full mb-1">
            نظام الحسبة المالية والسياسات الائتمانية المركزية
          </div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <span>💳</span>
            <span>إدارة سياسات البنوك وحاسبة التقسيط (Finance Policies)</span>
          </h1>
          <p className="text-xs opacity-60 mt-1">
            تحكم كامل في نسب الفائدة، نسب المقدم، والمدد لجميع البنوك وشركات التمويل التي تظهر في حاسبة أقساط سيارات أوتوفيون
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/admin/platform"
            className="text-xs px-3.5 py-2 rounded-xl border border-black/15 dark:border-neutral-700 font-semibold hover:bg-black/5 dark:hover:bg-neutral-800 transition"
          >
            ← العودة للوحة التحكم العليا
          </Link>
          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={saving}
            className="text-xs px-3.5 py-2 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 font-semibold hover:bg-red-500/10 transition"
          >
            استعادة السياسات الرسمية الافتراضية ⟲
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingPolicy({
                id: `org_${Date.now().toString().slice(-4)}`,
                name: { ar: '', en: '' },
                category: 'bank',
                sub: { ar: '', en: '' },
                annualFlatRate: 0.11,
                minDpPercent: 20,
                maxMonths: 84,
                adminFeePct: 1.0,
                active: true,
                notice: { ar: '', en: '' },
              });
              setIsNewModalOpen(true);
            }}
            className="text-xs px-3.5 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black font-bold hover:opacity-90 transition shadow-sm flex items-center gap-1.5"
          >
            <span>+</span>
            <span>إضافة جهة تمويل أو بنك جديد</span>
          </button>
        </div>
      </div>

      {/* Status Alert */}
      {statusMessage && (
        <div
          className={`p-4 rounded-xl text-sm font-semibold flex items-center justify-between ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20'
              : 'bg-red-500/10 text-red-800 dark:text-red-300 border border-red-500/20'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button onClick={() => setStatusMessage(null)} className="text-xs opacity-60 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-black/10 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm text-center">
          <div className="text-3xl font-extrabold text-emerald-600">{policies.length}</div>
          <div className="text-xs font-bold opacity-70 mt-1">إجمالي الجهات المسجلة</div>
        </div>
        <div className="p-4 rounded-2xl border border-black/10 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm text-center">
          <div className="text-3xl font-extrabold text-blue-600">
            {policies.filter((p) => p.active).length}
          </div>
          <div className="text-xs font-bold opacity-70 mt-1">سياسات مفعلة حالياً</div>
        </div>
        <div className="p-4 rounded-2xl border border-black/10 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm text-center">
          <div className="text-3xl font-extrabold text-purple-600">
            {policies.length > 0
              ? (
                  (policies.reduce((acc, p) => acc + p.annualFlatRate, 0) / policies.length) *
                  100
                ).toFixed(1) + '%'
              : '0%'}
          </div>
          <div className="text-xs font-bold opacity-70 mt-1">متوسط الفائدة السنوية</div>
        </div>
        <div className="p-4 rounded-2xl border border-black/10 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm text-center">
          <div className="text-3xl font-extrabold text-amber-600">
            {policies.filter((p) => p.category === 'islamic').length}
          </div>
          <div className="text-xs font-bold opacity-70 mt-1">بنوك مرابحة إسلامية</div>
        </div>
      </div>

      {/* Main Grid: Policies Table + Live Calculator Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left/Main Column: Policies List (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <span>🏛️</span>
              <span>قائمة البنوك وجهات التمويل المعتمدة</span>
            </h2>
            <span className="text-xs opacity-60">يتم تطبيق التعديلات فورياً على جميع حاسبات السيارات</span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm opacity-60 bg-black/5 dark:bg-neutral-900 rounded-2xl">
              جاري تحميل السياسات المالية...
            </div>
          ) : (
            <div className="space-y-3">
              {policies.map((p) => (
                <div
                  key={p.id}
                  className={`p-5 rounded-2xl border transition-all ${
                    p.active
                      ? 'bg-white dark:bg-neutral-900 border-black/10 dark:border-neutral-800 shadow-sm'
                      : 'bg-black/[0.02] dark:bg-neutral-950 border-black/5 dark:border-neutral-900 opacity-60'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base font-bold">{p.name.ar}</span>
                        <span className="text-xs opacity-60" dir="ltr">({p.name.en})</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            categoryLabels[p.category]?.badge || 'bg-gray-100'
                          }`}
                        >
                          {categoryLabels[p.category]?.ar || p.category}
                        </span>
                        {!p.active && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/10 text-red-600 border border-red-500/20">
                            معطلة
                          </span>
                        )}
                      </div>
                      <p className="text-xs opacity-75">{p.sub.ar}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(p.id)}
                        className={`text-xs px-2.5 py-1 rounded-lg font-semibold border transition ${
                          p.active
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                            : 'bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 border-neutral-500/20 hover:bg-neutral-500/20'
                        }`}
                      >
                        {p.active ? 'مفعل ✓' : 'تفعيل'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPolicy({ ...p });
                          setIsNewModalOpen(true);
                        }}
                        className="text-xs px-2.5 py-1 rounded-lg font-semibold border border-black/15 dark:border-neutral-700 hover:bg-black/5 dark:hover:bg-neutral-800 transition"
                      >
                        تعديل ✎
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        className="text-xs px-2.5 py-1 rounded-lg font-semibold text-red-600 hover:bg-red-500/10 transition"
                      >
                        حذف ✕
                      </button>
                    </div>
                  </div>

                  {/* Policy Numeric Specs Badges */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 pt-3 border-t border-black/5 dark:border-neutral-800 text-xs">
                    <div className="p-2 rounded-xl bg-black/[0.02] dark:bg-neutral-800/40">
                      <div className="opacity-60 text-[11px]">الفائدة الثابتة</div>
                      <div className="font-extrabold text-sm text-emerald-600">
                        {(p.annualFlatRate * 100).toFixed(1)}% سنوياً
                      </div>
                    </div>
                    <div className="p-2 rounded-xl bg-black/[0.02] dark:bg-neutral-800/40">
                      <div className="opacity-60 text-[11px]">أقل مقدم مطلوب</div>
                      <div className="font-extrabold text-sm text-blue-600">{p.minDpPercent}%</div>
                    </div>
                    <div className="p-2 rounded-xl bg-black/[0.02] dark:bg-neutral-800/40">
                      <div className="opacity-60 text-[11px]">أقصى مدة للتقسيط</div>
                      <div className="font-extrabold text-sm text-purple-600">
                        {p.maxMonths} شهر ({(p.maxMonths / 12).toFixed(0)} سنوات)
                      </div>
                    </div>
                    <div className="p-2 rounded-xl bg-black/[0.02] dark:bg-neutral-800/40">
                      <div className="opacity-60 text-[11px]">المصاريف الإدارية</div>
                      <div className="font-extrabold text-sm text-amber-600">{p.adminFeePct}%</div>
                    </div>
                  </div>

                  {/* Conditions & Notice Preview */}
                  {p.notice?.ar && (
                    <div className="mt-2.5 text-[11px] leading-relaxed opacity-65 bg-amber-500/[0.04] dark:bg-amber-500/[0.02] border border-amber-500/10 p-2.5 rounded-xl">
                      <strong>شروط التمويل:</strong> {p.notice.ar}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Live Testing Calculator Preview (4 cols) */}
        <div className="lg:col-span-4 sticky top-6 space-y-4">
          <div className="p-5 rounded-2xl border border-black/10 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-md">
            <div className="flex items-center justify-between border-b border-black/10 dark:border-neutral-800 pb-3 mb-4">
              <h3 className="font-bold text-sm flex items-center gap-1.5">
                <span>🧮</span>
                <span>محاكاة حاسبة القسط الحية</span>
              </h3>
              <span className="text-[10px] font-bold bg-blue-500/10 text-blue-600 px-2 py-0.5 rounded-full">
                Live Preview
              </span>
            </div>

            <div className="space-y-4 text-xs">
              {/* Vehicle Price Input */}
              <div>
                <label className="block font-bold opacity-75 mb-1">سعر السيارة الافتراضي (ج.م)</label>
                <input
                  type="number"
                  step="50000"
                  value={previewPrice}
                  onChange={(e) => setPreviewPrice(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-neutral-700 bg-transparent text-sm font-bold"
                />
              </div>

              {/* Bank Selector */}
              <div>
                <label className="block font-bold opacity-75 mb-1">الجهة التمويلية المختارة</label>
                <select
                  value={previewSelectedBank}
                  onChange={(e) => {
                    setPreviewSelectedBank(e.target.value);
                    const b = policies.find((p) => p.id === e.target.value);
                    if (b && previewDpPercent < b.minDpPercent) {
                      setPreviewDpPercent(b.minDpPercent);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-neutral-700 bg-transparent text-xs font-semibold"
                >
                  {policies
                    .filter((p) => p.active)
                    .map((p) => (
                      <option key={p.id} value={p.id} className="dark:bg-neutral-900">
                        {p.name.ar} ({(p.annualFlatRate * 100).toFixed(1)}%)
                      </option>
                    ))}
                </select>
              </div>

              {/* Down Payment Slider */}
              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <span>المقدم ({previewDpPercent}%)</span>
                  <span className="font-bold text-blue-600">{previewDpAmount.toLocaleString('en-US')} ج.م</span>
                </div>
                <input
                  type="range"
                  min={activePreviewPolicy?.minDpPercent || 15}
                  max="75"
                  step="5"
                  value={previewDpPercent}
                  onChange={(e) => setPreviewDpPercent(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              {/* Loan Tenure Slider */}
              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <span>فترة التقسيط ({previewTenureMonths} شهر)</span>
                  <span className="font-bold text-purple-600">{(previewTenureMonths / 12).toFixed(1)} سنوات</span>
                </div>
                <input
                  type="range"
                  min="12"
                  max={activePreviewPolicy?.maxMonths || 84}
                  step="12"
                  value={previewTenureMonths}
                  onChange={(e) => setPreviewTenureMonths(Number(e.target.value))}
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>

              {/* Calculated Outputs Breakdown */}
              <div className="p-4 rounded-xl bg-black/[0.03] dark:bg-neutral-800/50 space-y-2 border border-black/5 dark:border-neutral-700">
                <div className="flex justify-between items-center text-sm font-bold border-b border-black/10 dark:border-neutral-700 pb-2">
                  <span>القسط الشهري التقريبي:</span>
                  <span className="text-emerald-600 text-base font-extrabold">
                    {previewMonthlyInstallment.toLocaleString('en-US')} ج.م
                  </span>
                </div>
                <div className="flex justify-between opacity-75">
                  <span>مبلغ التمويل الصافي:</span>
                  <span>{previewLoanAmount.toLocaleString('en-US')} ج.م</span>
                </div>
                <div className="flex justify-between opacity-75">
                  <span>إجمالي الفائدة / المرابحة:</span>
                  <span>{previewTotalInterest.toLocaleString('en-US')} ج.م</span>
                </div>
                <div className="flex justify-between opacity-75">
                  <span>المصاريف الإدارية التقديرية:</span>
                  <span>{previewAdminFee.toLocaleString('en-US')} ج.م</span>
                </div>
                <div className="flex justify-between opacity-75">
                  <span>إجمالي المبلغ المسدد:</span>
                  <span>{previewTotalPayable.toLocaleString('en-US')} ج.م</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit / Create Policy Modal */}
      {isNewModalOpen && editingPolicy && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-neutral-900 border border-black/15 dark:border-neutral-700 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-black/10 dark:border-neutral-800 pb-3">
              <h3 className="font-bold text-lg">
                {editingPolicy.name.ar ? `تعديل سياسة: ${editingPolicy.name.ar}` : 'إضافة مؤسسة تمويلية أو بنك جديد'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsNewModalOpen(false);
                  setEditingPolicy(null);
                }}
                className="text-lg opacity-60 hover:opacity-100"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveSingleModal(editingPolicy);
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold mb-1">اسم المؤسسة (بالعربية)*</label>
                  <input
                    type="text"
                    required
                    value={editingPolicy.name.ar}
                    onChange={(e) =>
                      setEditingPolicy({ ...editingPolicy, name: { ...editingPolicy.name, ar: e.target.value } })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-neutral-700 bg-transparent text-sm"
                    placeholder="مثال: بنك القاهرة"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">اسم المؤسسة (بالإنجليزية)*</label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={editingPolicy.name.en}
                    onChange={(e) =>
                      setEditingPolicy({ ...editingPolicy, name: { ...editingPolicy.name, en: e.target.value } })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-neutral-700 bg-transparent text-sm"
                    placeholder="e.g. Banque Du Caire"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold mb-1">تصنيف الجهة التمويلية</label>
                  <select
                    value={editingPolicy.category}
                    onChange={(e) =>
                      setEditingPolicy({ ...editingPolicy, category: e.target.value as FinanceCategory })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-neutral-700 bg-transparent text-sm"
                  >
                    <option value="bank" className="dark:bg-neutral-900">بنك تجاري معتمد</option>
                    <option value="islamic" className="dark:bg-neutral-900">مصرف إسلامي (مرابحة شرعية)</option>
                    <option value="company" className="dark:bg-neutral-900">شركة تمويل استهلاكي مرخصة</option>
                    <option value="showroom" className="dark:bg-neutral-900">تقسيط مباشر من المعرض</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">معرف السجل (ID)</label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={editingPolicy.id}
                    onChange={(e) => setEditingPolicy({ ...editingPolicy, id: e.target.value.toLowerCase().trim() })}
                    className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-neutral-700 bg-transparent text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold mb-1">نسبة الفائدة السنوية (%)*</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="50"
                    required
                    value={(editingPolicy.annualFlatRate * 100).toFixed(1)}
                    onChange={(e) =>
                      setEditingPolicy({ ...editingPolicy, annualFlatRate: Number(e.target.value) / 100 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-neutral-700 bg-transparent text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">أقل مقدم مطلوب (%)*</label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    max="90"
                    required
                    value={editingPolicy.minDpPercent}
                    onChange={(e) => setEditingPolicy({ ...editingPolicy, minDpPercent: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-neutral-700 bg-transparent text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">أقصى مدة (شهور)*</label>
                  <input
                    type="number"
                    step="6"
                    min="12"
                    max="120"
                    required
                    value={editingPolicy.maxMonths}
                    onChange={(e) => setEditingPolicy({ ...editingPolicy, maxMonths: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-neutral-700 bg-transparent text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">المصاريف الإدارية (%)</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    max="10"
                    value={editingPolicy.adminFeePct}
                    onChange={(e) => setEditingPolicy({ ...editingPolicy, adminFeePct: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-neutral-700 bg-transparent text-sm font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">الوصف المختصر والمميزات (عربي)</label>
                <input
                  type="text"
                  value={editingPolicy.sub.ar}
                  onChange={(e) =>
                    setEditingPolicy({ ...editingPolicy, sub: { ...editingPolicy.sub, ar: e.target.value } })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-neutral-700 bg-transparent text-sm"
                  placeholder="مثال: تمويل سريع حتى 5 مليون ج.م وبدون تحويل مرتب"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">نص الشروط والأحكام الرسمية (عربي)</label>
                <textarea
                  rows={3}
                  value={editingPolicy.notice.ar}
                  onChange={(e) =>
                    setEditingPolicy({ ...editingPolicy, notice: { ...editingPolicy.notice, ar: e.target.value } })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-neutral-700 bg-transparent text-xs leading-relaxed"
                  placeholder="تفاصيل شروط التمويل والأوراق المطلوبة..."
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="activeCheck"
                  checked={editingPolicy.active}
                  onChange={(e) => setEditingPolicy({ ...editingPolicy, active: e.target.checked })}
                  className="rounded w-4 h-4 accent-emerald-600"
                />
                <label htmlFor="activeCheck" className="font-bold cursor-pointer">
                  تفعيل هذه السياسة فورياً وإتاحتها في حاسبات التقسيط للعملاء
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-black/10 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsNewModalOpen(false);
                    setEditingPolicy(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-black/15 dark:border-neutral-700 font-semibold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition shadow-sm"
                >
                  حفظ السياسة التمويلية ✓
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
