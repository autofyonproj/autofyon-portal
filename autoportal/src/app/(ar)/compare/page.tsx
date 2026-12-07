import type { Metadata } from 'next';
import CompareView from '@/components/CompareView';
import { loadComparePickerOptions, loadComparedVehicles } from '@/lib/compare';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'مقارنة السيارات والموديلات في مصر | أوتوفيون',
  description: 'قارن بين سيارات العلامات الجديدة والمنافسة والعلامات التقليدية في مصر جنباً إلى جنب: الأسعار، الضمان، المواصفات، والوكلاء.',
};

export default async function ArabicComparePage({
  searchParams,
}: {
  searchParams: Promise<{ models?: string }>;
}) {
  const sp = await searchParams;
  const options = await loadComparePickerOptions();
  const requested = (sp.models || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const selectedSlugs = requested.length
    ? requested
    : options.filter((o) => o.type_id === 'vehicle_model').slice(0, 2).map((o) => o.slug);
  const vehicles = await loadComparedVehicles(selectedSlugs, 'ar');

  return (
    <CompareView
      locale="ar"
      options={options}
      vehicles={vehicles}
      selectedSlugs={selectedSlugs}
    />
  );
}
