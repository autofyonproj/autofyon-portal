import { execute, queryOne } from '@/lib/db';
import { localePath, type SiteLocale } from '@/lib/site-locale';

const REFRESH_INTERVAL_MS = 72 * 60 * 60 * 1000;
const LOCK_MINUTES = 15;
const WORLD_BANK_BASE = 'https://api.worldbank.org/v2/country/EGY/indicator';
const FRED_SERIES_URL = 'https://fred.stlouisfed.org/series/DCOILBRENTEU';
const EXCHANGE_RATE_URL = `${WORLD_BANK_BASE}/PA.NUS.FCRF?format=json&per_page=10`;
const INFLATION_URL = `${WORLD_BANK_BASE}/FP.CPI.TOTL.ZG?format=json&per_page=10`;

interface DataPoint {
  period: string;
  value: number;
}

interface MarketObservation {
  latest: DataPoint;
  previous: DataPoint;
  sourceName: string;
  sourceUrl: string;
  sourceUpdatedAt: string | null;
}

interface MarketSourceData {
  collectedAt: string;
  exchangeRate: MarketObservation;
  inflation: MarketObservation;
  brent: MarketObservation;
}

export interface MarketQuestion {
  question: string;
  answer: string;
  sourceName: string;
  sourceUrl: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface PublishedMarketBriefing {
  publishedAt: string;
  questions: MarketQuestion[];
}

interface WorldBankRecord {
  date?: unknown;
  value?: unknown;
  countryiso3code?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { Accept: 'application/json, text/csv;q=0.9, */*;q=0.8' },
    signal: AbortSignal.timeout(20_000),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Market data source returned HTTP ${response.status}: ${url}`);
  const text = await response.text();
  if (text.length > 1_000_000) throw new Error(`Market data source response was too large: ${url}`);
  return text;
}

async function fetchWorldBankSeries(
  url: string,
  indicatorName: string,
): Promise<MarketObservation> {
  const raw: unknown = JSON.parse(await fetchText(url));
  if (!Array.isArray(raw) || !Array.isArray(raw[1])) {
    throw new Error(`World Bank returned an invalid ${indicatorName} response.`);
  }

  const metadata = isRecord(raw[0]) ? raw[0] : null;
  const points = (raw[1] as unknown[])
    .filter((row): row is WorldBankRecord => isRecord(row))
    .filter((row) => row.countryiso3code === 'EGY' && typeof row.date === 'string' && /^\d{4}$/.test(row.date))
    .map((row) => ({ period: row.date as string, value: row.value }))
    .filter((point): point is { period: string; value: number } =>
      typeof point.value === 'number' && Number.isFinite(point.value))
    .sort((a, b) => b.period.localeCompare(a.period));

  if (points.length < 2) throw new Error(`World Bank has fewer than two observations for ${indicatorName}.`);
  const sourceUpdatedAt = metadata && typeof metadata.lastupdated === 'string'
    ? metadata.lastupdated
    : null;

  return {
    latest: points[0],
    previous: points[1],
    sourceName: `World Bank — ${indicatorName}`,
    sourceUrl: url,
    sourceUpdatedAt,
  };
}

async function fetchBrentSeries(now: Date): Promise<MarketObservation> {
  const end = now.toISOString().slice(0, 10);
  const start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const url = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=DCOILBRENTEU&cosd=${start}&coed=${end}`;
  const lines = (await fetchText(url)).trim().split(/\r?\n/);
  if (lines[0]?.replace(/^\uFEFF/, '') !== 'observation_date,DCOILBRENTEU') {
    throw new Error('Federal Reserve FRED returned an unexpected Brent series format.');
  }

  const points = lines.slice(1).flatMap((line): DataPoint[] => {
    const [period, rawValue] = line.split(',');
    const value = Number(rawValue);
    return /^\d{4}-\d{2}-\d{2}$/.test(period ?? '') && rawValue?.trim() && Number.isFinite(value)
      ? [{ period, value }]
      : [];
  });

  if (points.length < 2) throw new Error('FRED has fewer than two recent Brent observations.');
  const latest = points[points.length - 1];
  const previous = points[points.length - 2];
  return {
    latest,
    previous,
    sourceName: 'U.S. Energy Information Administration via Federal Reserve Bank of St. Louis FRED',
    sourceUrl: FRED_SERIES_URL,
    sourceUpdatedAt: latest.period,
  };
}

async function collectMarketData(now: Date): Promise<MarketSourceData> {
  const [exchangeRate, inflation, brent] = await Promise.all([
    fetchWorldBankSeries(EXCHANGE_RATE_URL, 'official exchange rate (annual average)'),
    fetchWorldBankSeries(INFLATION_URL, 'consumer price inflation (annual)'),
    fetchBrentSeries(now),
  ]);
  return { collectedAt: now.toISOString(), exchangeRate, inflation, brent };
}

function number(value: number, locale: SiteLocale, digits = 2): string {
  return value.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-EG', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function signed(value: number, locale: SiteLocale, digits = 1): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${number(value, locale, digits)}%`;
}

function yearOnYearChange(point: MarketObservation): number {
  return ((point.latest.value - point.previous.value) / Math.abs(point.previous.value)) * 100;
}

function percentagePoints(point: MarketObservation): number {
  return point.latest.value - point.previous.value;
}

function signedPoints(value: number, locale: SiteLocale): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${number(value, locale, 1)}`;
}

function buildQuestions(data: MarketSourceData, locale: SiteLocale): MarketQuestion[] {
  const ar = locale === 'ar';
  const fx = data.exchangeRate;
  const inflation = data.inflation;
  const brent = data.brent;
  const fxChange = yearOnYearChange(fx);
  const inflationChange = percentagePoints(inflation);
  const brentChange = yearOnYearChange(brent);
  const cars = localePath(locale, ['cars']);
  const budgetCars = `${cars}?sort=price_asc`;
  const usedCars = `${cars}?kind=used`;
  const dealers = localePath(locale, ['dealers']);

  if (ar) {
    return [
      {
        question: 'ما أحدث متوسط رسمي لسعر الدولار مقابل الجنيه؟',
        answer: `يسجل البنك الدولي متوسط سعر صرف رسمي قدره ${number(fx.latest.value, locale)} جنيه للدولار لعام ${fx.latest.period}. هذا متوسط سنوي، وليس سعر صرف يومياً أو عرضاً من معرض.`,
        sourceName: fx.sourceName, sourceUrl: fx.sourceUrl,
        ctaLabel: 'قارن أسعار السيارات المنشورة', ctaHref: cars,
      },
      {
        question: 'هل تغير متوسط سعر الصرف عن العام السابق؟',
        answer: `تغير متوسط سعر الصرف الرسمي من ${number(fx.previous.value, locale)} في ${fx.previous.period} إلى ${number(fx.latest.value, locale)} في ${fx.latest.period}، بنسبة ${signed(fxChange, locale)}. لا يعني ذلك تغير سعر كل سيارة بالنسبة نفسها.`,
        sourceName: fx.sourceName, sourceUrl: fx.sourceUrl,
        ctaLabel: 'استعرض الأسعار الحالية', ctaHref: budgetCars,
      },
      {
        question: 'هل يخبرني سعر الصرف بالسعر الذي سأدفعه للسيارة؟',
        answer: `لا؛ رقم البنك الدولي هو متوسط سنوي بلغ ${number(fx.latest.value, locale)} جنيه للدولار في ${fx.latest.period}. سعر السيارة الفعلي يتحدد في الإعلان أو العرض المقدم من البائع، وليس بهذه النسبة وحدها.`,
        sourceName: fx.sourceName, sourceUrl: fx.sourceUrl,
        ctaLabel: 'تصفح إعلانات السيارات', ctaHref: cars,
      },
      {
        question: 'ما أحدث معدل تضخم سنوي لمصر؟',
        answer: `يسجل مؤشر البنك الدولي للتضخم السنوي لأسعار المستهلكين ${number(inflation.latest.value, locale, 1)}% لعام ${inflation.latest.period}. هذا مؤشر عام للأسعار، وليس تضخم أسعار السيارات تحديداً.`,
        sourceName: inflation.sourceName, sourceUrl: inflation.sourceUrl,
        ctaLabel: 'قارن السيارات المستعملة', ctaHref: usedCars,
      },
      {
        question: 'هل التضخم أعلى أم أقل من الفترة السابقة؟',
        answer: `تغير التضخم السنوي من ${number(inflation.previous.value, locale, 1)}% في ${inflation.previous.period} إلى ${number(inflation.latest.value, locale, 1)}% في ${inflation.latest.period}، بفارق ${signedPoints(inflationChange, locale)} نقطة مئوية. لا يقيس ذلك تغير قيمة سيارة بعينها.`,
        sourceName: inflation.sourceName, sourceUrl: inflation.sourceUrl,
        ctaLabel: 'تصفح السيارات حسب السعر', ctaHref: budgetCars,
      },
      {
        question: 'ما أحدث قراءة لخام برنت العالمي؟',
        answer: `بلغت أحدث قراءة يومية متاحة لخام برنت ${number(brent.latest.value, locale)} دولاراً للبرميل في ${brent.latest.period}. هذا مؤشر عالمي للطاقة وليس سعراً محلياً للوقود أو السيارات.`,
        sourceName: brent.sourceName, sourceUrl: brent.sourceUrl,
        ctaLabel: 'اكتشف المعارض والبائعين', ctaHref: dealers,
      },
      {
        question: 'هل ارتفع برنت عن القراءة اليومية السابقة؟',
        answer: `سجل برنت ${number(brent.previous.value, locale)} دولاراً في ${brent.previous.period} ثم ${number(brent.latest.value, locale)} دولاراً في ${brent.latest.period}، بتغير ${signed(brentChange, locale)} بين القراءتين. لا يحول هذا التغير وحده إلى توقع لسعر سيارة في مصر.`,
        sourceName: brent.sourceName, sourceUrl: brent.sourceUrl,
        ctaLabel: 'شاهد الإعلانات المتاحة', ctaHref: cars,
      },
      {
        question: 'هل يعني تغير الدولار أو النفط أن أسعار السيارات ستتغير فوراً؟',
        answer: `بلغ متوسط الصرف الرسمي ${number(fx.latest.value, locale)} جنيه للدولار في ${fx.latest.period}. هذا متوسط سنوي وسياق اقتصادي، وليس مؤشراً لحظياً أو معادلة تحدد توقيت ونسبة تغير أسعار السيارات.`,
        sourceName: fx.sourceName, sourceUrl: fx.sourceUrl,
        ctaLabel: 'تحقق من أسعار البائعين الحالية', ctaHref: budgetCars,
      },
      {
        question: 'هل أشتري الآن أم أنتظر تغير المؤشرات؟',
        answer: `أحدث متوسط صرف سنوي متاح هو ${number(fx.latest.value, locale)} جنيه للدولار لعام ${fx.latest.period}، وليس توقعاً للمستقبل. قارن السيارات المتاحة واطلب سعراً حديثاً من البائع قبل اتخاذ قرارك.`,
        sourceName: fx.sourceName, sourceUrl: fx.sourceUrl,
        ctaLabel: 'ابدأ مقارنة السيارات', ctaHref: cars,
      },
      {
        question: 'كيف أتحقق من سعر سيارة تناسب ميزانيتي؟',
        answer: `مؤشر التضخم السنوي المنشور لعام ${inflation.latest.period} هو ${number(inflation.latest.value, locale, 1)}%، لكنه لا يحدد سعر طراز أو فئة بعينها. استخدم سعر الإعلان المنشور وتواصل مع المعرض لتأكيد السعر والتوافر.`,
        sourceName: inflation.sourceName, sourceUrl: inflation.sourceUrl,
        ctaLabel: 'ابحث في المخزون وتواصل مع المعرض', ctaHref: cars,
      },
    ];
  }

  return [
    {
      question: 'What is Egypt’s latest reported average exchange rate?',
      answer: `The World Bank reports an official annual average of EGP ${number(fx.latest.value, locale)} per USD for ${fx.latest.period}. This is an annual average, not today’s exchange quote or a dealer offer.`,
      sourceName: fx.sourceName, sourceUrl: fx.sourceUrl,
      ctaLabel: 'Compare published car prices', ctaHref: cars,
    },
    {
      question: 'How much did the official average change from the prior year?',
      answer: `The official average moved from EGP ${number(fx.previous.value, locale)} in ${fx.previous.period} to EGP ${number(fx.latest.value, locale)} in ${fx.latest.period}, a ${signed(fxChange, locale)} change. That does not imply every vehicle price changed by the same percentage.`,
      sourceName: fx.sourceName, sourceUrl: fx.sourceUrl,
      ctaLabel: 'Browse current asking prices', ctaHref: budgetCars,
    },
    {
      question: 'Does the exchange-rate figure tell me what I’ll pay for a car?',
      answer: `No. The World Bank figure is an annual average of EGP ${number(fx.latest.value, locale)} per USD for ${fx.latest.period}. A vehicle’s actual asking price is the seller’s current listing or quote, not this rate alone.`,
      sourceName: fx.sourceName, sourceUrl: fx.sourceUrl,
      ctaLabel: 'Browse vehicle listings', ctaHref: cars,
    },
    {
      question: 'What is Egypt’s latest reported annual inflation rate?',
      answer: `The World Bank’s annual consumer-price inflation indicator for Egypt is ${number(inflation.latest.value, locale, 1)}% for ${inflation.latest.period}. It measures broad consumer prices, not car prices specifically.`,
      sourceName: inflation.sourceName, sourceUrl: inflation.sourceUrl,
      ctaLabel: 'Compare used vehicles', ctaHref: usedCars,
    },
    {
      question: 'Was inflation higher or lower than in the previous reported year?',
      answer: `Annual inflation changed from ${number(inflation.previous.value, locale, 1)}% in ${inflation.previous.period} to ${number(inflation.latest.value, locale, 1)}% in ${inflation.latest.period}, a ${signedPoints(inflationChange, locale)} percentage-point difference. This is not a measure of an individual car’s depreciation.`,
      sourceName: inflation.sourceName, sourceUrl: inflation.sourceUrl,
      ctaLabel: 'Sort listings by asking price', ctaHref: budgetCars,
    },
    {
      question: 'What is the latest global Brent oil reading?',
      answer: `The latest daily Brent observation is USD ${number(brent.latest.value, locale)} per barrel on ${brent.latest.period}. It is a global energy benchmark, not an Egyptian pump price or car price.`,
      sourceName: brent.sourceName, sourceUrl: brent.sourceUrl,
      ctaLabel: 'Find showrooms and sellers', ctaHref: dealers,
    },
    {
      question: 'Did Brent rise or fall from its previous daily reading?',
      answer: `Brent was USD ${number(brent.previous.value, locale)} on ${brent.previous.period} and USD ${number(brent.latest.value, locale)} on ${brent.latest.period}, a ${signed(brentChange, locale)} move between those observations. That alone does not forecast Egyptian vehicle prices.`,
      sourceName: brent.sourceName, sourceUrl: brent.sourceUrl,
      ctaLabel: 'See current vehicle listings', ctaHref: cars,
    },
    {
      question: 'Do changes in the dollar or oil price mean car prices will change immediately?',
      answer: `The latest reported annual exchange-rate average is EGP ${number(fx.latest.value, locale)} per USD for ${fx.latest.period}. It is an annual macroeconomic indicator, not a live quote or a verified formula for when vehicle prices will change.`,
      sourceName: fx.sourceName, sourceUrl: fx.sourceUrl,
      ctaLabel: 'Check sellers’ current asking prices', ctaHref: budgetCars,
    },
    {
      question: 'Should I buy now or wait for these indicators to move?',
      answer: `The latest World Bank exchange-rate observation is an annual average of EGP ${number(fx.latest.value, locale)} per USD for ${fx.latest.period}, not a forecast. Compare available vehicles and confirm a current quote with the seller before deciding.`,
      sourceName: fx.sourceName, sourceUrl: fx.sourceUrl,
      ctaLabel: 'Compare available vehicles', ctaHref: cars,
    },
    {
      question: 'How do I check the price of a car that fits my budget?',
      answer: `Egypt’s latest reported annual consumer-price inflation is ${number(inflation.latest.value, locale, 1)}% for ${inflation.latest.period}, but it does not set the price of a particular model or trim. Use the published asking price and confirm price and availability with the showroom.`,
      sourceName: inflation.sourceName, sourceUrl: inflation.sourceUrl,
      ctaLabel: 'Search inventory and contact a showroom', ctaHref: cars,
    },
  ];
}

function isMarketQuestionSet(value: unknown): value is MarketQuestion[] {
  if (!Array.isArray(value) || value.length !== 10) return false;
  return value.every((item) => {
    if (!isRecord(item)) return false;
    if (['question', 'answer', 'sourceName', 'sourceUrl', 'ctaLabel', 'ctaHref']
      .some((key) => typeof item[key] !== 'string' || !(item[key] as string).trim())) return false;
    try {
      const source = new URL(item.sourceUrl as string);
      const destination = new URL(item.ctaHref as string, 'https://autofyon.com');
      const localizedPath = destination.pathname.replace(/^\/en(?=\/)/, '');
      return source.protocol === 'https:' &&
        destination.origin === 'https://autofyon.com' &&
        ['/cars', '/dealers'].includes(localizedPath) &&
        !(item.ctaHref as string).startsWith('//');
    } catch {
      return false;
    }
  });
}

export async function loadLatestMarketBriefing(locale: SiteLocale): Promise<PublishedMarketBriefing | null> {
  const row = await queryOne<{
    published_at: string;
    faq_en_json: string;
    faq_ar_json: string;
  }>(
    `SELECT published_at, faq_en_json, faq_ar_json
       FROM market_briefings
      ORDER BY published_at DESC
      LIMIT 1`,
  );
  if (!row) return null;

  const questions: unknown = JSON.parse(locale === 'ar' ? row.faq_ar_json : row.faq_en_json);
  if (!isMarketQuestionSet(questions)) {
    throw new Error('The latest market briefing failed its 10-question/citation/link integrity check.');
  }
  return { publishedAt: row.published_at, questions };
}

export type MarketBriefingRefreshResult =
  | { status: 'published'; publishedAt: string; questionCount: 10 }
  | { status: 'not_due'; nextEligibleAt: string }
  | { status: 'already_running' };

export async function refreshMarketBriefing(
  options: { force?: boolean } = {},
): Promise<MarketBriefingRefreshResult> {
  const token = crypto.randomUUID();
  const lock = await execute(
    `UPDATE market_briefing_refresh_lock
        SET token = ?, locked_until = datetime('now', '+${LOCK_MINUTES} minutes')
      WHERE id = 1 AND datetime(locked_until) <= CURRENT_TIMESTAMP`,
    [token],
  );
  if (lock.changes !== 1) return { status: 'already_running' };

  try {
    const previous = await queryOne<{ published_at: string }>(
      'SELECT published_at FROM market_briefings ORDER BY published_at DESC LIMIT 1',
    );
    if (previous && !options.force) {
      const lastPublishedAt = Date.parse(previous.published_at);
      if (Number.isFinite(lastPublishedAt) && Date.now() - lastPublishedAt < REFRESH_INTERVAL_MS) {
        return {
          status: 'not_due',
          nextEligibleAt: new Date(lastPublishedAt + REFRESH_INTERVAL_MS).toISOString(),
        };
      }
    }

    const sourceData = await collectMarketData(new Date());
    const questionsEn = buildQuestions(sourceData, 'en');
    const questionsAr = buildQuestions(sourceData, 'ar');
    if (questionsEn.length !== 10 || questionsAr.length !== 10 ||
      !isMarketQuestionSet(questionsEn) || !isMarketQuestionSet(questionsAr)) {
      throw new Error('Generated market briefing did not contain exactly 10 cited answers with valid service links.');
    }

    const publishedAt = new Date().toISOString();
    await execute(
      `INSERT INTO market_briefings (id, published_at, source_data_json, faq_en_json, faq_ar_json)
       VALUES (?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        publishedAt,
        JSON.stringify(sourceData),
        JSON.stringify(questionsEn),
        JSON.stringify(questionsAr),
      ],
    );
    return { status: 'published', publishedAt, questionCount: 10 };
  } finally {
    await execute(
      `UPDATE market_briefing_refresh_lock
          SET token = NULL, locked_until = CURRENT_TIMESTAMP
        WHERE id = 1 AND token = ?`,
      [token],
    );
  }
}
