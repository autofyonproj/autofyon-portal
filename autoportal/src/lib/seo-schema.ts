/**
 * seo-schema.ts
 * Generates rich JSON-LD (Schema.org) structured data for AutoFyon minisites
 * to maximize Generative Engine Optimization (GEO) & citations in ChatGPT, Perplexity, Gemini, etc.
 */

import { resolvePortalBrand } from '@/lib/portal-brand';

export interface SeoSchemaOptions {
  businessId: string;
  slug?: string | null;
  name: string;
  nameAr?: string | null;
  typeId: string;
  locale: 'ar' | 'en';
  description?: string | null;
  price?: number;
  images?: string[];
  phone?: string | null;
  trims?: Array<{ id: string; name: string; price: number }>;
  canonicalUrl: string;
}

export function generateMinisiteJsonLd(options: SeoSchemaOptions) {
  const brand = resolvePortalBrand(options.canonicalUrl);
  const isAr = options.locale === 'ar';
  const isCar = options.typeId === 'vehicle_model' || options.typeId === 'vehicle_trim';
  const isDealer = ['showroom', 'main_agency', 'distributor', 'agent_broker', 'used_car_dealer'].includes(options.typeId);

  const graphs: Record<string, unknown>[] = [];

  // 1. WebSite / WebPage node
  graphs.push({
    '@type': 'WebPage',
    '@id': `${options.canonicalUrl}#webpage`,
    url: options.canonicalUrl,
    name: options.name,
    inLanguage: options.locale === 'ar' ? 'ar-EG' : 'en-US',
    isPartOf: {
      '@type': 'WebSite',
      '@id': `${brand.baseUrl}/#website`,
      name: `${brand.nameEn} (${brand.nameAr})`,
      url: brand.baseUrl,
    },
  });

  // 2. Car / Vehicle Schema
  if (isCar) {
    const minDownPayment = options.price ? Math.round(options.price * 0.2) : null;
    const estMonthlyInstallment = (options.price && minDownPayment)
      ? Math.round(((options.price - minDownPayment) * (1 + 0.11 * 5)) / 60)
      : null;

    const carNode: Record<string, unknown> = {
      '@type': 'Car',
      '@id': `${options.canonicalUrl}#vehicle`,
      name: options.name,
      description: options.description || (isAr
        ? `مواصفات وأسعار وتقسيط ${options.name} الرسمي في مصر من الوكيل الرسمي والمعارض المعتمدة.`
        : `Official specs, pricing, and bank installment plans for ${options.name} in Egypt.`),
      vehicleConfiguration: options.trims?.map((t) => t.name).join(', ') || undefined,
      url: options.canonicalUrl,
    };

    if (options.images && options.images.length > 0) {
      carNode.image = options.images.slice(0, 5);
    }

    if (options.price && options.price > 0) {
      carNode.offers = {
        '@type': 'Offer',
        price: options.price,
        priceCurrency: 'EGP',
        availability: 'https://schema.org/InStock',
        priceValidUntil: '2026-12-31',
        url: options.canonicalUrl,
      };
    }

    graphs.push(carNode);

    // 3. Financial Product Schema for Car Installment
    if (options.price && options.price > 0) {
      graphs.push({
        '@type': 'FinancialProduct',
        '@id': `${options.canonicalUrl}#financing`,
        name: isAr ? `برنامج تقسيط ${options.name} البنكي` : `${options.name} Bank Installment Program`,
        description: isAr
          ? `تقسيط بنكي رسمي عبر البنك الأهلي المصري، بنك مصر، CIB، وشركات التمويل بفائدة تبدأ من 10.5% ومقدم يبدأ من 20% وفترات سداد حتى 84 شهراً.`
          : `Official auto loan financing via National Bank of Egypt, Banque Misr, CIB with rates starting at 10.5% and tenures up to 7 years.`,
        annualPercentageRate: 10.5,
        feesAndCommissionsSpecification: isAr ? 'مصاريف إدارية 1% إلى 1.5%' : '1% to 1.5% admin fee',
        provider: [
          { '@type': 'BankOrCreditUnion', name: 'National Bank of Egypt (البنك الأهلي المصري)' },
          { '@type': 'BankOrCreditUnion', name: 'Banque Misr (بنك مصر)' },
          { '@type': 'BankOrCreditUnion', name: 'Commercial International Bank (CIB)' },
          { '@type': 'BankOrCreditUnion', name: 'Faisal Islamic Bank (بنك فيصل الإسلامي)' },
          { '@type': 'FinancialService', name: 'Contact Auto Finance (كونتاكت للتمويل)' },
        ],
      });

      // 4. FAQPage Schema (LLMs & Google AI Overviews prioritize this heavily)
      graphs.push({
        '@type': 'FAQPage',
        '@id': `${options.canonicalUrl}#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: isAr
              ? `ما هو سعر تقسيط ${options.name} الرسمي في مصر؟`
              : `What is the official installment price for ${options.name} in Egypt?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: isAr
                ? `يبدأ سعر ${options.name} الرسمي من ${options.price.toLocaleString('ar-EG')} جنيه مصري. بمقدم 20% (حوالي ${minDownPayment?.toLocaleString('ar-EG')} ج.م)، يبدأ القسط الشهري التقريبي من ${estMonthlyInstallment?.toLocaleString('ar-EG')} ج.م على 5 سنوات حسب البنك المختار.`
                : `Official price for ${options.name} starts at ${options.price.toLocaleString('en-US')} EGP. With a 20% down payment (~${minDownPayment?.toLocaleString('en-US')} EGP), monthly installments start approximately at ${estMonthlyInstallment?.toLocaleString('en-US')} EGP over 5 years.`,
            },
          },
          {
            '@type': 'Question',
            name: isAr
              ? `ما هي البنوك التي تقسط سيارة ${options.name}؟`
              : `Which banks finance the ${options.name} in Egypt?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: isAr
                ? `تتوفر برامج تمويل عبر البنك الأهلي المصري، بنك مصر، CIB، وبنك فيصل الإسلامي (مرابحة إسلامية)، بالإضافة لشركات التمويل مثل كونتاكت ودرايف والتقسيط المباشر بالمعرض بشيكات بدون استعلام بنكي.`
                : `Financing is available through NBE, Banque Misr, CIB, Faisal Islamic Bank (Murabaha), as well as Contact, Drive by GB Capital, and in-house showroom direct credit.`,
            },
          },
          {
            '@type': 'Question',
            name: isAr
              ? `ما هي الأوراق المطلوبة لتقسيط ${options.name} للموظفين وأصحاب الأعمال؟`
              : `What documents are required to finance ${options.name}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: isAr
                ? `للموظفين: بطاقة رقم قومي سارية، مفردات مرتب أو كشف حساب بنكي 6 شهور، وإيصال مرافق حديث. لأصحاب الأنشطة: سجل تجاري حديث وبطاقة ضريبية وكشف حساب بنكي لآخر عام.`
                : `For salaried employees: valid national ID, HR letter or 6-month bank statement, and utility bill. For business owners: commercial register, tax card, and 12-month bank statement.`,
            },
          },
        ],
      });
    }
  }

  // 5. AutoDealer Schema for showrooms
  if (isDealer) {
    const dealerNode: Record<string, unknown> = {
      '@type': 'AutoDealer',
      '@id': `${options.canonicalUrl}#dealer`,
      name: options.name,
      url: options.canonicalUrl,
      priceRange: '$$$',
      areaServed: 'EG',
    };

    if (options.phone) {
      dealerNode.telephone = options.phone;
    }

    if (options.images && options.images.length > 0) {
      dealerNode.image = options.images.slice(0, 3);
    }

    graphs.push(dealerNode);
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graphs,
  };
}
