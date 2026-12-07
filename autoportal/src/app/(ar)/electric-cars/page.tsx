import type { Metadata } from 'next';
import CarsView, { type CarsSearchParams } from '@/components/CarsView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'السيارات الكهربائية والهجينة القابلة للشحن في مصر | أوتوفيون',
  description:
    'استكشف موديلات السيارات الكهربائية بالكامل والهجينة القابلة للشحن في مصر، وقارن الماركات والأسعار والفئات المتاحة من خلال كتالوج أوتوفيون.',
  keywords: [
    'سيارات كهربائية في مصر',
    'سيارات كهرباء للبيع',
    'سيارات هجينة قابلة للشحن',
    'PHEV مصر',
    'BEV مصر',
    'أسعار السيارات الكهربائية',
  ],
  alternates: {
    canonical: '/electric-cars',
    languages: {
      ar: '/electric-cars',
      en: '/en/electric-cars',
    },
  },
  openGraph: {
    title: 'السيارات الكهربائية والهجينة القابلة للشحن في مصر | أوتوفيون',
    description:
      'اكتشف السيارات الكهربائية بالكامل والهجينة القابلة للشحن في دليل سيارات مصر.',
    url: 'https://autofyon.com/electric-cars',
  },
};

interface Props {
  searchParams: Promise<CarsSearchParams>;
}

export default async function ArabicElectricCarsPage({ searchParams }: Props) {
  return <CarsView locale="ar" marketMode="electrified" searchParams={await searchParams} />;
}
