import type { Metadata } from 'next';
import CompareView from '@/components/CompareView';
import { loadComparePickerOptions, loadComparedVehicles } from '@/lib/compare';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Compare Vehicles Side-by-Side in Egypt | AutoFyon',
  description: 'Compare new challenger brands and established models in Egypt side by side across price, warranty, specs, and dealers.',
};

export default async function EnglishComparePage({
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
  const vehicles = await loadComparedVehicles(selectedSlugs, 'en');

  return (
    <CompareView
      locale="en"
      options={options}
      vehicles={vehicles}
      selectedSlugs={selectedSlugs}
    />
  );
}
