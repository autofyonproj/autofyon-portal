import { execute, queryOne, parseJson } from '@/lib/db';

export type FinanceCategory = 'bank' | 'islamic' | 'company' | 'showroom';

export interface FinancePolicy {
  id: string;
  name: { ar: string; en: string };
  category: FinanceCategory;
  sub: { ar: string; en: string };
  annualFlatRate: number; // e.g. 0.105 (10.5% flat)
  minDpPercent: number;   // e.g. 20 (20%)
  maxMonths: number;      // e.g. 84 (84 months)
  adminFeePct: number;    // e.g. 1.0 (1%)
  active: boolean;
  notice: { ar: string; en: string };
}

export const DEFAULT_FINANCE_POLICIES: FinancePolicy[] = [
  {
    id: 'nbe',
    category: 'bank',
    name: {
      ar: 'البنك الأهلي المصري (NBE)',
      en: 'National Bank of Egypt (NBE)',
    },
    sub: {
      ar: 'أكبر بنك حكومي • أقل سعر فائدة رسمي • تقسيط حتى 7 سنوات',
      en: 'Largest State Bank • Lowest Official Flat Rate • Up to 7 Years',
    },
    annualFlatRate: 0.105,
    minDpPercent: 20,
    maxMonths: 84,
    adminFeePct: 1.0,
    active: true,
    notice: {
      ar: 'شروط تمويل البنك الأهلي المصري: متاح للموظفين بمرتب ثابت ولأصحاب الأعمال والمهن الحرة بسجل تجاري وبطاقة ضريبية. فائدة تبدأ من 10.5% بسيطة سنوياً وفترة سداد حتى 84 شهراً مع إمكانية تمويل وثيقة التأمين.',
      en: 'NBE Auto Loan Terms: Available for salaried employees and business owners with commercial register & tax card. Flat rates from 10.5% per annum, tenure up to 84 months with optional insurance financing.',
    },
  },
  {
    id: 'banque_misr',
    category: 'bank',
    name: {
      ar: 'بنك مصر (Banque Misr)',
      en: 'Banque Misr Auto Loan',
    },
    sub: {
      ar: 'تمويل مرن حتى 6 ملايين ج.م • برامج متعددة للموظفين والمهن الحرة',
      en: 'Flexible Financing up to 6M EGP • Diverse Salary & Business Programs',
    },
    annualFlatRate: 0.11,
    minDpPercent: 20,
    maxMonths: 84,
    adminFeePct: 1.25,
    active: true,
    notice: {
      ar: 'شروط تمويل بنك مصر: برامج متعددة تشمل إثبات الدخل المباشر أو كشف حساب بنكي لـ 6 شهور، إمكانية التقسيط بدون حظر بيع لبرامج الضمانات النقدية، وفترات سداد ممتدة حتى 7 سنوات.',
      en: 'Banque Misr Auto Loan Terms: Multi-tier programs with direct salary proof or 6-month bank statements. Non-pledged programs available against cash certificates, tenure up to 7 years.',
    },
  },
  {
    id: 'faisal',
    category: 'islamic',
    name: {
      ar: 'بنك فيصل الإسلامي المصري',
      en: 'Faisal Islamic Bank of Egypt',
    },
    sub: {
      ar: 'مرابحة سيارات إسلامية شرعية 100% • هامش ربح ثابت دون غرامات ربوية',
      en: '100% Sharia-Compliant Murabaha • Fixed Profit Margin Without Compound Interest',
    },
    annualFlatRate: 0.115,
    minDpPercent: 25,
    maxMonths: 60,
    adminFeePct: 1.0,
    active: true,
    notice: {
      ar: 'شروط مرابحة بنك فيصل الإسلامي: صيغة مرابحة إسلامية متوافقة مع أحكام الشريعة برأي هيئة الرقابة الشرعية، هامش ربح محدد سلفاً ولا يتغير طوال فترة التقسيط، متاح للسيارات الجديدة والمستعملة حتى 5 سنوات.',
      en: 'Faisal Islamic Murabaha Terms: Fully certified by Sharia Board. Predetermined fixed profit rate with no compounding penalties, available for new & approved pre-owned vehicles up to 5 years.',
    },
  },
  {
    id: 'qnb',
    category: 'bank',
    name: {
      ar: 'بنك QNB الأهلي',
      en: 'QNB Alahli Auto Loan',
    },
    sub: {
      ar: 'تمويل سيارات حتى 5,000,000 ج.م • سرعة في الموافقات الائتمانية',
      en: 'Car Financing up to 5M EGP • Fast Track Credit Approvals',
    },
    annualFlatRate: 0.11,
    minDpPercent: 20,
    maxMonths: 84,
    adminFeePct: 1.5,
    active: true,
    notice: {
      ar: 'شروط بنك QNB الأهلي: موافقة مبدئية خلال 48 ساعة، تغطية تأمينية مجانية على الحياة طوال فترة القرض، وبرامج مميزة لأصحاب الشركات والمهن الطبية والمصرفية بمقدم يبدأ من 20%.',
      en: 'QNB Alahli Terms: Preliminary approval within 48 hours, free life insurance coverage during the loan tenure, specialized tiers for business owners and medical professionals.',
    },
  },
  {
    id: 'adib',
    category: 'islamic',
    name: {
      ar: 'مصرف أبوظبي الإسلامي (ADIB)',
      en: 'Abu Dhabi Islamic Bank (ADIB)',
    },
    sub: {
      ar: 'برنامج مرابحة أوتو • تمويل إسلامي يصل إلى 100% من قيمة السيارة',
      en: 'ADIB Auto Murabaha • Islamic Financing up to 100% Vehicle Value',
    },
    annualFlatRate: 0.12,
    minDpPercent: 25,
    maxMonths: 60,
    adminFeePct: 1.0,
    active: true,
    notice: {
      ar: 'شروط مصرف أبوظبي الإسلامي: مرابحة إسلامية خالية من الفوائد المركبة، برامج استثنائية لأصحاب الشهادات والودائع، وتأمين تكافلي إسلامي شامل على السيارة طوال فترة التمويل.',
      en: 'ADIB Auto Murabaha Terms: Zero compound interest structure, dedicated certificate-backed programs, and comprehensive Islamic Takaful insurance.',
    },
  },
  {
    id: 'contact',
    category: 'company',
    name: {
      ar: 'شركة كونتكت للتمويل الاستهلاكي (Contact)',
      en: 'Contact Consumer Finance',
    },
    sub: {
      ar: 'الموافقة والاستلام خلال 24 ساعة • برامج بدون إثبات دخل بالبطاقة فقط',
      en: 'Approval & Delivery in 24 Hours • ID-Only Programs Without Income Proof',
    },
    annualFlatRate: 0.13,
    minDpPercent: 25,
    maxMonths: 60,
    adminFeePct: 2.0,
    active: true,
    notice: {
      ar: 'مزايا شركة كونتكت: رائدة التمويل الاستهلاكي والسيارات في مصر، موافقة واستلام خلال 24 - 48 ساعة، إمكانية التقسيط بدون حظر بيع لبرامج محددة، متاح للسيارات الزيرو والمستعملة.',
      en: 'Contact Financial Advantages: Premier auto financing in Egypt, rapid 24-48h approvals, non-pledged car options on select tiers, available for all new and used vehicles.',
    },
  },
  {
    id: 'valu',
    category: 'company',
    name: {
      ar: 'شركة فاليو أوتو (valU Auto)',
      en: 'valU Auto Financing',
    },
    sub: {
      ar: 'تقسيط فوري عبر تطبيق الموبايل • برامج بدون دفعة مقدمة للمؤهلين',
      en: 'Instant App-Based Approval • Zero Down-Payment for Qualified Users',
    },
    annualFlatRate: 0.135,
    minDpPercent: 20,
    maxMonths: 60,
    adminFeePct: 1.5,
    active: true,
    notice: {
      ar: 'مزايا تمويل فاليو: تفعيل فوري لحدك الائتماني بصورة البطاقة ورقم الموبايل، بدون حظر بيع للحدود المعتمدة، وأقساط شهرية مريحة تدفع بسهولة عبر المحافظ الإلكترونية وماكينات فوري.',
      en: 'valU Advantages: Instant credit activation via national ID and mobile, no bank car pledge on approved limits, payments payable via mobile wallets and Fawry.',
    },
  },
  {
    id: 'drive',
    category: 'company',
    name: {
      ar: 'شركة درايف للتمويل (Drive - GB Capital)',
      en: 'Drive Finance (GB Capital)',
    },
    sub: {
      ar: 'حلول تمويل متخصصة من مجموعة غبور • برامج خاصة بدون إثبات دخل',
      en: 'Specialized Financing by GB Corp • Fast Track Corporate & Retail Plans',
    },
    annualFlatRate: 0.13,
    minDpPercent: 25,
    maxMonths: 60,
    adminFeePct: 2.0,
    active: true,
    notice: {
      ar: 'مزايا شركة درايف: سهولة الإجراءات وسرعة الفحص والاستعلام، برامج مخصصة للسيارات الكورية واليابانية والأوروبية والصينية، ومرونة فائقة في شروط السداد والسداد المعجل.',
      en: 'Drive Finance Terms: Expedited processing and vehicle verification, dedicated tiers for all major Asian & European brands with flexible early settlement terms.',
    },
  },
  {
    id: 'direct',
    category: 'showroom',
    name: {
      ar: 'تقسيط مباشر من المعرض (شيكات)',
      en: 'Showroom Direct In-House Credit',
    },
    sub: {
      ar: 'تقسيط داخلي بدون بنوك • شيكات شهرية • استلام في نفس اليوم',
      en: 'Direct In-House Showroom Installment • Monthly Cheques • Same-Day Delivery',
    },
    annualFlatRate: 0.15,
    minDpPercent: 40,
    maxMonths: 36,
    adminFeePct: 0.0,
    active: true,
    notice: {
      ar: 'مزايا التقسيط المباشر من المعرض: تعامل مالي مباشر مع المعرض بدون أي وساطة بنكية أو استعلام عمل، شيكات بنكية أو سندات شهرية موثقة، واستلام فوري للسيارة في نفس يوم التعاقد.',
      en: 'Showroom Direct Advantages: No bank inquiries or employment verification, contractual monthly cheques/vouchers, and immediate same-day vehicle delivery.',
    },
  },
];

type SettingsEnvelope = {
  widgets?: string[];
  portal?: unknown;
  finance_policies?: FinancePolicy[];
};

function parseSettings(raw: string | null): SettingsEnvelope {
  const parsed = parseJson<unknown>(raw, {});
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {};
  }
  return parsed as SettingsEnvelope;
}

export async function loadFinancePolicies(): Promise<FinancePolicy[]> {
  try {
    const row = await queryOne<{ widgets: string }>('SELECT widgets FROM global_blog_settings WHERE id = 1');
    const envelope = parseSettings(row?.widgets ?? null);
    if (Array.isArray(envelope.finance_policies) && envelope.finance_policies.length > 0) {
      return envelope.finance_policies;
    }
  } catch (err) {
    console.warn('Failed to load finance policies from DB, using defaults:', err);
  }
  return DEFAULT_FINANCE_POLICIES;
}

export async function saveFinancePolicies(policies: FinancePolicy[]): Promise<FinancePolicy[]> {
  const row = await queryOne<{ widgets: string }>('SELECT widgets FROM global_blog_settings WHERE id = 1');
  const envelope = parseSettings(row?.widgets ?? null);
  envelope.finance_policies = policies;

  await execute(
    `INSERT INTO global_blog_settings (id, widgets, updated_at) VALUES (1, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(id) DO UPDATE SET widgets = excluded.widgets, updated_at = CURRENT_TIMESTAMP`,
    [JSON.stringify(envelope)],
  );

  return policies;
}

export async function resetFinancePoliciesToDefault(): Promise<FinancePolicy[]> {
  return await saveFinancePolicies(DEFAULT_FINANCE_POLICIES);
}
