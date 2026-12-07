import type { Metadata } from 'next';
import CarsView, { type CarsSearchParams } from '@/components/CarsView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Electric & Plug-in Hybrid Cars in Egypt | AutoFyon',
  description:
    'Explore battery-electric and plug-in hybrid car models in Egypt. Browse available brands, trims, and catalog prices on AutoFyon.',
  keywords: [
    'electric cars Egypt',
    'EVs for sale Egypt',
    'plug-in hybrid Egypt',
    'BEV Egypt',
    'PHEV Egypt',
  ],
  alternates: {
    canonical: '/en/electric-cars',
    languages: {
      ar: '/electric-cars',
      en: '/en/electric-cars',
    },
  },
  openGraph: {
    title: 'Electric & Plug-in Hybrid Cars in Egypt | AutoFyon',
    description:
      'Browse battery-electric and plug-in hybrid models in AutoFyon’s Egypt catalog.',
    url: 'https://autofyon.com/en/electric-cars',
  },
};

interface Props {
  searchParams: Promise<CarsSearchParams>;
}

export default async function EnglishElectricCarsPage({ searchParams }: Props) {
  return <CarsView locale="en" marketMode="electrified" searchParams={await searchParams} />;
}
