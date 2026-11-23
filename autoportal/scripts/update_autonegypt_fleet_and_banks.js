const fs = require('fs');
const path = require('path');

const targetFile = path.resolve(__dirname, '../packages/standalone-erp/autonegypt-site/index.html');
const publicFile = path.resolve(__dirname, '../packages/standalone-erp/autonegypt-public.html');

let html = fs.readFileSync(targetFile, 'utf8');
console.log('Original length:', html.length);

// ── 1. The 10 Real Fleet Cars ──────────────────────────────────────────
const REAL_CARS_CODE = `function getDemoCars() {
      return [
        {
          id: 'fleet_toyota_corolla_2025',
          brand: 'تويوتا',
          model: 'كورولا 2025 Comfort Plus',
          year: 2025,
          color: 'أبيض لؤلؤي ميتاليك (Pearl White)',
          condition: 'New',
          price: 1550000,
          status: 'Available',
          isPublic: true,
          showroomName: 'أوتو وان إيجيبت',
          showroomPhone: '01222597304',
          locationName: 'المعرض الرئيسي — التجمع',
          description: 'تويوتا كورولا موديل 2025 فئة كمفورت بلس زيرو بالضمان الرسمي للوكيل تويوتا إيجيبت 5 سنوات. محرك 1600 سي سي بنظام Dual VVT-i وناقل CVT اقتصادي وناعم، شاشة وسائط 8 بوصة تدعم Apple CarPlay و Android Auto، فتحة سقف كهربائية وحساسات ركن ذكية.',
          arabicSummary: 'زيرو ضمان توكيل تويوتا إيجيبت 5 سنوات • محرك 1.6L اقتصادي • شاشة لمس وكاميرا • بصمة وسقف كهربائي',
          specsBadges: ['ضمان تويوتا 5 سنوات', 'محرك 1600cc Dual VVT-i', 'شاشة 8 إنش كاربلاي', 'فتحة سقف كهربائية', 'حساسات ركن وكاميرا', 'تقسيط بنكي يبدأ 20%'],
          photos: [
            'https://www.toyota.com.eg/media/corolla_ext_front.png',
            'https://www.toyota.com.eg/media/corolla_int_dash.png',
            'https://www.toyota.com.eg/media/corolla_ext_rear.png'
          ]
        },
        {
          id: 'fleet_mg_7_2025',
          brand: 'إم جي',
          model: 'MG 7 تروفي Luxury 2025',
          year: 2025,
          color: 'أخضر زمردي ملكي (Emerald Green)',
          condition: 'New',
          price: 1750000,
          status: 'Available',
          isPublic: true,
          showroomName: 'أوتو وان إيجيبت',
          showroomPhone: '01222597304',
          locationName: 'المعرض الرئيسي — التجمع',
          description: 'إم جي 7 موديل 2025 فئة تروفي لاكشري الأعلى تجهيزاً. تصميم فاست باك كوبيه رياضي مع جناح خلفي كهربائي ذكي نشط، محرك 1.5 لتر تيربو 188 حصان، مقصورة جلدية فاخرة بنظام صوتي Bose بـ 14 مكبر صوت وشاشة بانورامية ممتدة 33 بوصة.',
          arabicSummary: 'زيرو فئة تروفي تيربو 188 حصان • جناح سبويلر كهربائي نشط • شاشة عريضة 33 إنش • صوت Bose • ضمان المنصور 6 سنوات',
          specsBadges: ['ضمان المنصور 6 سنوات', 'محرك 1500cc تيربو 188 حصان', 'جناح خلفي كهربائي نشط', 'شاشة بانوراما 33 إنش', 'نظام صوت Bose 14 سماعة', 'تقسيط متاح حتى 84 شهر'],
          photos: [
            'https://www.mgmotor.com.eg/media/1882/mggt_int_cockpit.jpg',
            'https://www.mgmotor.com.eg/media/1879/mg5_ext_front.jpg',
            'https://www.mgmotor.com.eg/media/1881/mgzs_ext_front.jpg'
          ]
        },
        {
          id: 'fleet_mercedes_c200_2025',
          brand: 'مرسيدس',
          model: 'C200 AMG W206 Night Package 2025',
          year: 2025,
          color: 'أسود ملوكي نايت باكج (Obsidian Black)',
          condition: 'New',
          price: 4200000,
          status: 'Available',
          isPublic: true,
          showroomName: 'أوتو وان إيجيبت',
          showroomPhone: '01222597304',
          locationName: 'فرع مدينة نصر',
          description: 'مرسيدس-بنز C200 الجيل الجديد موديل 2025 باقة AMG كاملة مع حزمة Night Package الرياضية. نظام هجين خفيف EQ Boost يولد 204 حصان، شاشة MBUX الجيل الثاني اللمسية 11.9 إنش، إضاءة Digital Light التفاعلية وفتحة سقف بانورامية مزدوجة.',
          arabicSummary: 'زيرو بالضمان الكامل • AMG Night Package • نظام MBUX الجيل الثاني • إضاءة Digital Light • تسليم فوري بالمعرض',
          specsBadges: ['ضمان مرسيدس إيجيبت', 'محرك 1500cc تيربو EQ Boost', 'باقة AMG Night أصلية', 'شاشة MBUX 11.9 إنش', 'إضاءة Digital Light', 'سقف بانوراما مزدوج'],
          photos: [
            'https://www.mercedes-benz.com/content/dam/hq/passengercars/cars/c-class/c-class-saloon-w206-fl/modeloverview/01-2024/images/mercedes-benz-c-class-w206-fl-modeloverview-696x392-01-2024.png',
            'https://www.mercedes-benz.com/content/dam/hq/passengercars/cars/e-class/e-class-saloon-w214/modeloverview/06-2023/images/mercedes-benz-e-class-w214-modeloverview-696x392-06-2023.png'
          ]
        },
        {
          id: 'fleet_bmw_320i_2025',
          brand: 'BMW',
          model: '320i M-Sport G20 LCI 2025',
          year: 2025,
          color: 'رمادي بروكلين ميتاليك (Brooklyn Grey)',
          condition: 'New',
          price: 3850000,
          status: 'Available',
          isPublic: true,
          showroomName: 'أوتو وان إيجيبت',
          showroomPhone: '01222597304',
          locationName: 'فرع مدينة نصر',
          description: 'بي إم دبليو 320i إم سبورت الشكل المحدث LCI موديل 2025 بضمان جلوبال أوتو 5 سنوات. محرك 2.0 لتر TwinPower Turbo، ناقل حركة ستيبترونيك 8 سرعات رياضي، الشاشة المنحنية المزدوجة BMW Curved Display مع نظام iDrive 8 الصوتي ونظام صوت هارمان كاردون.',
          arabicSummary: 'زيرو ضمان الوكيل جلوبال أوتو • M-Sport Package • الشاشة المنحنية Curved Display • نظام صوت هارمان كاردون',
          specsBadges: ['ضمان جلوبال أوتو 5 سنوات', 'محرك 2000cc TwinPower Turbo', 'باقة M-Sport الرياضية', 'شاشة منحنية BMW Curved', 'صوت Harman Kardon', 'جنوط M قياس 18 إنش'],
          photos: [
            'https://www.bmw-egypt.com/content/dam/bmw/marketEG/bmw-eg_com/models/3-series/3-series-sedan/PI_32754726_G20_BMW_3series_01.jpg',
            'https://www.bmw-egypt.com/content/dam/bmw/marketEG/bmw-eg_com/models/5-series/5-series-sedan/bmw-5-series-01.jpg'
          ]
        },
        {
          id: 'fleet_hyundai_tucson_2025',
          brand: 'هيونداي',
          model: 'توسان NX4 Turbo Limited 2025',
          year: 2025,
          color: 'أبيض كريستالي لؤلؤي',
          condition: 'New',
          price: 1950000,
          status: 'Available',
          isPublic: true,
          showroomName: 'أوتو وان إيجيبت',
          showroomPhone: '01222597304',
          locationName: 'المعرض الرئيسي — التجمع',
          description: 'هيونداي توسان الجيل الجديد NX4 موديل 2025 فئة تيربو ليمتد كاملة المواصفات بضمان جي بي غبور أوتو 5 سنوات. محرك 1600 سي سي سمارت ستريم يولد 180 حصان، فتحة سقف بانوراما، كاميرات رؤية محيطية 360 درجة، شنطة كهربائية ذكية وشاحن لاسلكي سريع.',
          arabicSummary: 'زيرو تيربو 180 حصان أعلى فئة • سقف بانوراما • كاميرات 360 محيطية • شاشات 10.25 إنش • ضمان غبور 5 سنوات',
          specsBadges: ['ضمان غبور 5 سنوات', 'محرك 1600cc تيربو 180 حصان', 'سقف بانوراما كهربائي', 'كاميرات 360 درجة', 'شاشة 10.25 إنش وعدادات', 'تقسيط يبدأ من 20%'],
          photos: [
            'https://www.hyundai.com/content/dam/hyundai/ww/en/data/find-a-car/tucson-nx4/highlights/pc/202208/tucson-nx4-01-exterior.jpg',
            'https://www.hyundai.com/content/dam/hyundai/ww/en/data/find-a-car/elantra-cn7/highlights/pc/202404/elantra-cn7-01-exterior-en.jpg'
          ]
        },
        {
          id: 'fleet_kia_sportage_2025',
          brand: 'كيا',
          model: 'سبورتاج GT-Line Black Edition 2025',
          year: 2025,
          color: 'أزرق كحلي داكن (Pacific Blue)',
          condition: 'New',
          price: 2150000,
          status: 'Available',
          isPublic: true,
          showroomName: 'أوتو وان إيجيبت',
          showroomPhone: '01222597304',
          locationName: 'المعرض الرئيسي — التجمع',
          description: 'كيا سبورتاج الفئة الرياضية الأعلى GT-Line موديل 2025 بضمان الوكيل EIT 5 سنوات. محرك 1.6 لتر T-GDi تيربو يولد 180 حصان، الشاشة المنحنية البانورامية المزدوجة، مقاعد جلدية فاخرة مع تبريد وتسخين أمامي، مصابيح Matrix LED ونظام دفع ذكي متطور.',
          arabicSummary: 'زيرو فئة GT-Line الرياضية • شاشات مزدوجة منحنية • تبريد وتسخين مقاعد • مصابيح ماتركس • ضمان EIT كيا 5 سنوات',
          specsBadges: ['ضمان كيا EIT 5 سنوات', 'محرك 1600cc T-GDi 180 حصان', 'شاشة بانورامية منحنية', 'مقاعد تبريد وتسخين', 'مصابيح Matrix LED', 'تقسيط فوري بالبطاقة'],
          photos: [
            'https://www.hyundai.com/content/dam/hyundai/ww/en/data/find-a-car/tucson-nx4/highlights/pc/202208/tucson-nx4-01-exterior.jpg',
            'https://www.toyota.com.eg/media/urban_cruiser_ext.png'
          ]
        },
        {
          id: 'fleet_nissan_qashqai_2025',
          brand: 'نيسان',
          model: 'قشقاي Tekna Turbo 2025',
          year: 2025,
          color: 'فضي بلاتينيوم مع سقف أسود Two-Tone',
          condition: 'New',
          price: 1650000,
          status: 'Available',
          isPublic: true,
          showroomName: 'أوتو وان إيجيبت',
          showroomPhone: '01222597304',
          locationName: 'المعرض الرئيسي — التجمع',
          description: 'نيسان قشقاي الجيل الجديد موديل 2025 فئة تيكنا الأعلى تجهيزاً. محرك 1.33 لتر تيربو بقوة 148 حصان تم تطويره بالتعاون مع مرسيدس، بروجيكتور عرض على الزجاج الأمامي Head-Up Display، مقاعد جلد نابا فاخرة مع مساج أمامي ونظام صوتي Bose بـ 10 مكبرات صوت.',
          arabicSummary: 'زيرو تيكنا أعلى فئة • بروجيكتور زجاج HUD • مقاعد نابا بمساج • صوت Bose 10 سماعات • ضمان نيسان 5 سنوات',
          specsBadges: ['ضمان نيسان 5 سنوات', 'محرك 1332cc تيربو 148 حصان', 'بروجيكتور زجاج HUD', 'فرش جلد نابا مع مساج', 'نظام صوت Bose 10 سماعات', 'كاميرات محيطية 360'],
          photos: [
            'https://www.toyota.com.eg/media/urban_cruiser_ext.png',
            'https://www.toyota.com.eg/media/corolla_ext_front.png'
          ]
        },
        {
          id: 'fleet_skoda_octavia_2025',
          brand: 'سكودا',
          model: 'أوكتافيا A8 Style Plus 2025',
          year: 2025,
          color: 'رمادي جرافيت لؤلؤي (Graphite Grey)',
          condition: 'New',
          price: 1980000,
          status: 'Available',
          isPublic: true,
          showroomName: 'أوتو وان إيجيبت',
          showroomPhone: '01222597304',
          locationName: 'فرع مدينة نصر',
          description: 'سكودا أوكتافيا A8 الألمانية موديل 2025 فئة ستايل بلس بالضمان الكامل لتوكيل كيان إيجيبت 5 سنوات. محرك 1.4 لتر تيربو TSI يولد 150 حصان وعزم دوران 250 نيوتن/متر، ناقل حركة Shift-by-Wire كهربائي، شنطة خلفية عملاقة سعة 600 لتر، إضاءة Matrix LED وتكييف ثلاثي المناطق.',
          arabicSummary: 'زيرو ألماني 1400 TSI تيربو • شنطة عملاقة 600 لتر • إضاءة Matrix LED • شاشة ديجيتال • ضمان كيان 5 سنوات',
          specsBadges: ['ضمان كيان 5 سنوات', 'محرك 1400cc TSI تيربو ألماني', 'ناقل Shift-by-Wire أوتوماتيك', 'شنطة خلفية 600 لتر', 'إضاءة Matrix LED ذكية', 'تكييف ثلاثي المناطق'],
          photos: [
            'https://emea-dam.audi.com/adobe/assets/urn:aaid:aem:789818af-c13f-43a8-81ea-14efcf354674/as/A6_2024_7603_without_cast-S.jpg?width=768',
            'https://emea-dam.audi.com/adobe/assets/urn:aaid:aem:4e43ff91-c4e3-43ea-af86-5732a4dedf29/as/A3%20Sedan.jpg?preferwebp=true'
          ]
        },
        {
          id: 'fleet_chery_tiggo8_2025',
          brand: 'شيري',
          model: 'تيجو 8 برو Flagship 7-Seats 2025',
          year: 2025,
          color: 'أسود ملكي ماسي',
          condition: 'New',
          price: 1620000,
          status: 'Available',
          isPublic: true,
          showroomName: 'أوتو وان إيجيبت',
          showroomPhone: '01222597304',
          locationName: 'المعرض الرئيسي — التجمع',
          description: 'شيري تيجو 8 برو موديل 2025 فئة فلاج شيب الأعلى 7 ركاب بضمان غبور أوتو 6 سنوات أو 150,000 كم. محرك تيربو قوي 1600 سي سي يولد 197 حصان، مقصورة رحبة بـ 3 صفوف مقاعد جلدية مع تحكم كهربائي وتبريد، شاشات مزدوجة 24.6 بوصة وباقة أمان ADAS للقيادة شبه الذاتية.',
          arabicSummary: 'زيرو 7 راكب عائلية فاخرة • 197 حصان تيربو • شاشة مزدوجة 24.6 إنش • رادار ونقط عمياء • ضمان غبور 6 سنوات',
          specsBadges: ['ضمان غبور 6 سنوات', 'محرك 1600cc تيربو 197 حصان', '7 مقاعد عائلية فاخرة', 'شاشة مزدوجة 24.6 إنش', 'باقة أمان متكاملة ADAS', 'سقف بانوراما عملاق'],
          photos: [
            'https://www.mgmotor.com.eg/media/1881/mgzs_ext_front.jpg',
            'https://www.mgmotor.com.eg/media/1879/mg5_ext_front.jpg'
          ]
        },
        {
          id: 'fleet_vw_tiguan_2025',
          brand: 'فولكس فاجن',
          model: 'تيجوان R-Line TSI 2025',
          year: 2025,
          color: 'رمادي ناردو الرياضي (Pure Grey)',
          condition: 'New',
          price: 2750000,
          status: 'Available',
          isPublic: true,
          showroomName: 'أوتو وان إيجيبت',
          showroomPhone: '01222597304',
          locationName: 'فرع مدينة نصر',
          description: 'فولكس فاجن تيجوان الجيل الجديد كلياً موديل 2025 حزمة R-Line الرياضية بضمان الشركة المصرية التجارية وأوتوموتيف 5 سنوات. محرك 1.4 لتر تيربو TSI ألماني، باقة تصميم R-Line الخارجية والداخلية، شاشة تاتش عريضة 12.9 بوصة بنظام MIB4 الجديد، جنوط رياضية 19 إنش ومقاعد جلدية رياضية فاخرة.',
          arabicSummary: 'زيرو الشكل الجديد R-Line ألماني • شاشة MIB4 المتطورة • جنوط 19 R-Line • إضاءة IQ.Light • ضمان الوكيل',
          specsBadges: ['ضمان الوكيل 5 سنوات', 'محرك 1400cc TSI تيربو ألماني', 'باقة R-Line الرياضية', 'شاشة تاتش 12.9 إنش MIB4', 'جنوط رياضية 19 إنش', 'إضاءة محيطية 30 لوناً'],
          photos: [
            'https://emea-dam.audi.com/adobe/assets/urn:aaid:aem:789818af-c13f-43a8-81ea-14efcf354674/as/A6_2024_7603_without_cast-S.jpg?width=768',
            'https://www.bmw-egypt.com/content/dam/bmw/marketEG/bmw-eg_com/models/x1/bmw-x1-01.jpg'
          ]
        }
      ];
    }`;

// Replace getDemoCars() in html
const demoStart = html.indexOf('function getDemoCars() {');
const demoEnd = html.indexOf('function setPhotoDisplayMode(', demoStart);
if (demoStart === -1 || demoEnd === -1) {
  console.error('Could not find getDemoCars boundaries! demoStart:', demoStart, 'demoEnd:', demoEnd);
  process.exit(1);
}

html = html.slice(0, demoStart) + REAL_CARS_CODE + '\n\n    ' + html.slice(demoEnd);
console.log('Replaced getDemoCars with 10 real fleet cars.');

// ── 2. Automatic migration in loadCars() ────────────────────────────────
// If localStorage has custom cars with old demo IDs (demo_1, etc), migrate them
const loadCarsSnippet = `      // Check for user-added / edited cars in localStorage
      let customCars = [];
      try {
        const storedCustom = localStorage.getItem(STORAGE_KEY_CUSTOM_CARS);
        if (storedCustom) {
          const parsed = JSON.parse(storedCustom);
          // If stored cars contain old demo cars (demo_1, demo_2, etc), flush to real 10 fleet cars
          const hasOldDemos = Array.isArray(parsed) && parsed.some(c => c && (c.id && c.id.startsWith('demo_')));
          if (hasOldDemos) {
            console.log('Migrating old demo cars in localStorage to 10 real fleet cars...');
            localStorage.removeItem(STORAGE_KEY_CUSTOM_CARS);
            customCars = [];
          } else {
            customCars = parsed;
          }
        }
      } catch (e) {
        console.warn('Error reading custom cars:', e);
      }`;

const targetLoadSnippetStart = html.indexOf('// Check for user-added / edited cars in localStorage');
const targetLoadSnippetEnd = html.indexOf('if (customCars && customCars.length) {', targetLoadSnippetStart);
if (targetLoadSnippetStart !== -1 && targetLoadSnippetEnd !== -1) {
  html = html.slice(0, targetLoadSnippetStart) + loadCarsSnippet + '\n\n      ' + html.slice(targetLoadSnippetEnd);
  console.log('Updated loadCars() with auto-migration from old demo cars.');
}

// ── 3. Dynamic Banking & Finance Policies System ───────────────────────
const FINANCE_SYSTEMS_STORE_KEY = 'AN_FINANCE_POLICIES_V1';

const DYNAMIC_FINANCE_CODE = `    /* ══════════════════════════════════════════════════════════════
       DYNAMIC BANKING & FINANCING POLICIES STORE (Egypt & GCC)
    ══════════════════════════════════════════════════════════════ */
    const STORAGE_KEY_FINANCE_POLICIES = 'AN_FINANCE_POLICIES_V1';

    const DEFAULT_FINANCING_SYSTEMS = {
      nbe: {
        id: 'nbe',
        category: 'bank',
        name: 'البنك الأهلي المصري (NBE)',
        sub: 'أكبر بنك حكومي في مصر • أقل سعر فائدة رسمي • تقسيط حتى 7 سنوات',
        minDpPercent: 20,
        annualFlatRate: 0.105, // 10.5% flat
        maxMonths: 84,
        active: true,
        notice: '<strong><i class="bi bi-bank2"></i> شروط تمويل البنك الأهلي المصري:</strong> متاح للموظفين بمرتب ثابت، ولأصحاب الأعمال بسجل تجاري وبطاقة ضريبية، وأصحاب المهن الحرة • فائدة تبدأ من 10.5% بسيطة سنوياً • فترة سداد مرنة من سنة حتى 7 سنوات (84 شهراً) • مصاريف إدارية مخفضة مع إمكانية تمويل وثيقة التأمين.'
      },
      banque_misr: {
        id: 'banque_misr',
        category: 'bank',
        name: 'بنك مصر (Banque Misr)',
        sub: 'تمويل مرن حتى 6 ملايين ج.م • برامج متعددة للموظفين والمهن الحرة',
        minDpPercent: 20,
        annualFlatRate: 0.11, // 11.0% flat
        maxMonths: 84,
        active: true,
        notice: '<strong><i class="bi bi-bank"></i> شروط تمويل بنك مصر:</strong> برامج متعددة تشمل إثبات الدخل المباشر أو كشف الحساب البنكي لـ 6 شهور • بدون مصاريف استعلام • إمكانية التقسيط بدون حظر بيع لبرامج الضمانات النقدية والشهادات • تأمين إجباري شامل معتمد.'
      },
      faisal: {
        id: 'faisal',
        category: 'islamic',
        name: 'بنك فيصل الإسلامي المصري',
        sub: 'مرابحة سيارات إسلامية شرعية 100% • هامش ربح ثابت بدون غرامات ربوية',
        minDpPercent: 25,
        annualFlatRate: 0.115, // 11.5% flat
        maxMonths: 60,
        active: true,
        notice: '<strong><i class="bi bi-shield-check"></i> شروط مرابحة بنك فيصل الإسلامي:</strong> صيغة مرابحة إسلامية متوافقة مع أحكام الشريعة برأي هيئة الرقابة الشرعية • هامش ربح محدد سلفاً ولا يتغير طوال فترة التقسيط • متاح للسيارات الجديدة والمستعملة • فترة سداد حتى 5 سنوات.'
      },
      qnb: {
        id: 'qnb',
        category: 'bank',
        name: 'بنك QNB الأهلي',
        sub: 'تمويل سيارات حتى 5,000,000 ج.م • سرعة في الموافقات الائتمانية',
        minDpPercent: 20,
        annualFlatRate: 0.11, // 11.0% flat
        maxMonths: 84,
        active: true,
        notice: '<strong><i class="bi bi-building-check"></i> شروط بنك QNB الأهلي:</strong> موافقة مبدئية خلال 48 ساعة • تغطية تأمينية مجانية على الحياة طوال فترة القرض • برامج لأصحاب الشركات والمهن الطبية والمصرفية بمقدم 20% وفترات تصل لـ 7 سنوات.'
      },
      adib: {
        id: 'adib',
        category: 'islamic',
        name: 'مصرف أبوظبي الإسلامي (ADIB)',
        sub: 'برنامج مرابحة أوتو • تمويل إسلامي يصل إلى 100% من قيمة السيارة',
        minDpPercent: 25,
        annualFlatRate: 0.12, // 12.0% flat
        maxMonths: 60,
        active: true,
        notice: '<strong><i class="bi bi-patch-check-fill"></i> شروط مصرف أبوظبي الإسلامي:</strong> مرابحة إسلامية بدون أي فوائد مركبة • برامج استثنائية لأصحاب الشهادات والودائع • تأمين تكافلي إسلامي شامل على السيارة طوال فترة التمويل.'
      },
      contact: {
        id: 'contact',
        category: 'company',
        name: 'شركة كونتكت للتمويل (Contact Financial)',
        sub: 'الموافقة والاستلام خلال 24 ساعة • برامج بدون إثبات دخل بالبطاقة فقط',
        minDpPercent: 25,
        annualFlatRate: 0.13, // 13.0% flat
        maxMonths: 60,
        active: true,
        notice: '<strong><i class="bi bi-lightning-charge-fill"></i> مزايا شركة كونتكت:</strong> رائدة التمويل الاستهلاكي والسيارات في مصر • موافقة واستلام خلال 24 - 48 ساعة • إمكانية التقسيط بدون حظر بيع في برامج كونتكت الخاصة • متاح للسيارات الزيرو والمستعملة من أي موديل.'
      },
      valu: {
        id: 'valu',
        category: 'company',
        name: 'شركة فاليو أوتو (valU Auto)',
        sub: 'تقسيط فوري عبر تطبيق الموبايل • برامج بدون دفعة مقدمة للمؤهلين',
        minDpPercent: 20,
        annualFlatRate: 0.135, // 13.5% flat
        maxMonths: 60,
        active: true,
        notice: '<strong><i class="bi bi-phone-fill"></i> مزايا تمويل فاليو:</strong> تفعيل فوري لحدك الائتماني بصورة البطاقة • لا يتطلب حظر بيع للحدود المعتمدة • أقساط شهرية مريحة من 6 شهور حتى 60 شهراً تدفع بسهولة عبر المحافظ الإلكترونية وماكينات فوري.'
      },
      drive: {
        id: 'drive',
        category: 'company',
        name: 'شركة درايف للتمويل (Drive - GB Capital)',
        sub: 'حلول تمويل متخصصة من مجموعة غبور • برامج خاصة بدون إثبات دخل',
        minDpPercent: 25,
        annualFlatRate: 0.13, // 13.0% flat
        maxMonths: 60,
        active: true,
        notice: '<strong><i class="bi bi-speedometer2"></i> مزايا شركة درايف:</strong> سهولة الإجراءات وسرعة الفحص والاستعلام الميداني • برامج مخصصة للسيارات الكورية واليابانية والأوروبية • مرونة فائقة في شروط السداد والسداد المعجل.'
      },
      direct: {
        id: 'direct',
        category: 'showroom',
        name: 'تقسيط مباشر من أوتو وان إيجيبت',
        sub: 'تقسيط داخلي بدون بنوك • شيكات شهرية • استلام في نفس اليوم',
        minDpPercent: 40,
        annualFlatRate: 0.15, // 15.0% flat
        maxMonths: 36,
        active: true,
        notice: '<strong><i class="bi bi-handshake-fill"></i> مزايا التقسيط المباشر من المعرض:</strong> تعامل مالي مباشر بينك وبين أوتو وان إيجيبت بدون أي وساطة بنكية أو استعلام عمل • شيكات بنكية أو سندات شهرية موثقة • استلام فوري للسيارة في نفس يوم التعاقد.'
      }
    };

    let FINANCING_SYSTEMS = { ...DEFAULT_FINANCING_SYSTEMS };

    function loadFinancePolicies() {
      try {
        const stored = localStorage.getItem(STORAGE_KEY_FINANCE_POLICIES);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
            FINANCING_SYSTEMS = parsed;
            return;
          }
        }
      } catch (e) {
        console.warn('Error reading stored finance policies:', e);
      }
      FINANCING_SYSTEMS = { ...DEFAULT_FINANCING_SYSTEMS };
    }

    function saveFinancePolicies() {
      try {
        localStorage.setItem(STORAGE_KEY_FINANCE_POLICIES, JSON.stringify(FINANCING_SYSTEMS));
      } catch (e) {
        console.warn('Error saving finance policies to localStorage:', e);
      }
      renderAdminFinancePolicies();
      populateCalcBankSelect();
      runInstallmentCalculation();
    }

    function resetFinancePoliciesToDefault() {
      if (confirm('هل أنت متأكد من استعادة السياسات البنكية الرسمية الافتراضية؟ سيتم إلغاء أي تعديلات مخصصة.')) {
        localStorage.removeItem(STORAGE_KEY_FINANCE_POLICIES);
        FINANCING_SYSTEMS = { ...DEFAULT_FINANCING_SYSTEMS };
        saveFinancePolicies();
        alert('تمت استعادة السياسات البنكية الرسمية بنجاح.');
      }
    }`;

// Replace hardcoded FINANCING_SYSTEMS with the dynamic store
const oldFinStart = html.indexOf('FINANCING_SYSTEMS = {');
const oldFinEnd = html.indexOf('function openInstallmentCalculator(targetCarIdx) {', oldFinStart);
if (oldFinStart === -1 || oldFinEnd === -1) {
  console.error('Could not find old FINANCING_SYSTEMS boundaries!');
  process.exit(1);
}

html = html.slice(0, oldFinStart) + DYNAMIC_FINANCE_CODE + '\n\n    ' + html.slice(oldFinEnd);
console.log('Replaced hardcoded FINANCING_SYSTEMS with dynamic store.');

// ── 4. Add the Admin Tab Button ────────────────────────────────────────
const tabCarsBtn = '<button id="tabCars" class="admin-tab-btn" onclick="switchAdminTab(\'carsTab\', this)">';
const newTabFinanceBtn = `<button id="tabFinance" class="admin-tab-btn" onclick="switchAdminTab('financeTab', this)">
          <i class="bi bi-bank2"></i>
          <span>إدارة البنوك والتمويل (Finance Policies)</span>
        </button>
        ` + tabCarsBtn;

html = html.replace(tabCarsBtn, newTabFinanceBtn);
console.log('Added Finance Tab button to Admin sidebar.');

// ── 5. Add the Finance Tab Pane HTML ───────────────────────────────────
const FINANCE_TAB_PANE_HTML = `
      <!-- ══════════════════════════════════════════════════════════════
           FINANCE & BANKS MANAGER TAB PANE
      ══════════════════════════════════════════════════════════════ -->
      <div class="admin-tab-pane" id="financeTab">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px;">
          <div>
            <h3 style="font-size:1.3rem;color:var(--platinum);"><i class="bi bi-bank2" style="color:var(--gold-bright);"></i> إدارة البنوك وشركات التمويل وسياسات الأقساط</h3>
            <p style="font-size:0.85rem;color:var(--text-muted);">تحكم في الفوائد السنوية، الحد الأدنى للمقدم، فترات السداد، وإضافة بنوك أو شركات تمويل جديدة</p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn-luxury btn-luxury-primary" onclick="openFinanceModal(null)">
              <i class="bi bi-plus-circle-fill"></i> إضافة جهة تمويل أو بنك جديد
            </button>
            <button class="btn-luxury btn-luxury-secondary" onclick="resetFinancePoliciesToDefault()">
              <i class="bi bi-arrow-counterclockwise"></i> استعادة السياسات الرسمية
            </button>
          </div>
        </div>

        <!-- Finance Policies Table -->
        <div class="admin-table-container">
          <table class="admin-table">
            <thead>
              <tr>
                <th>#</th>
                <th>جهة التمويل / البنك</th>
                <th>النوع والتصنيف</th>
                <th>الفائدة السنوية البسيطة</th>
                <th>أقل مقدم مطلوب</th>
                <th>أقصى فترة سداد</th>
                <th>الحالة</th>
                <th>إجراءات وتعديل</th>
              </tr>
            </thead>
            <tbody id="adminFinanceTableBody">
              <!-- Rendered via JS -->
            </tbody>
          </table>
        </div>
      </div>
`;

// Insert the financeTab pane before id="carsTab"
const carsTabIdx = html.indexOf('id="carsTab"');
const paneInsertPoint = html.lastIndexOf('<div class="admin-tab-pane"', carsTabIdx);
if (paneInsertPoint !== -1) {
  html = html.slice(0, paneInsertPoint) + FINANCE_TAB_PANE_HTML + '\n      ' + html.slice(paneInsertPoint);
  console.log('Inserted financeTab pane HTML.');
}

// ── 6. Add Finance Modal & Admin Functions ─────────────────────────────
const FINANCE_ADMIN_JS = `
    /* ══════════════════════════════════════════════════════════════
       FINANCE ADMIN FUNCTIONS & MODAL
    ══════════════════════════════════════════════════════════════ */
    let editingFinanceId = null;

    function renderAdminFinancePolicies() {
      const tbody = document.getElementById('adminFinanceTableBody');
      if (!tbody) return;
      loadFinancePolicies();

      const keys = Object.keys(FINANCING_SYSTEMS);
      if (!keys.length) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">لا توجد جهات تمويل مسجلة حالياً</td></tr>';
        return;
      }

      tbody.innerHTML = keys.map((key, i) => {
        const item = FINANCING_SYSTEMS[key];
        const categoryMap = {
          bank: '<span class="admin-badge-status" style="background:#1d4ed8;color:#fff;">بنك رسمي</span>',
          islamic: '<span class="admin-badge-status" style="background:#047857;color:#fff;">مرابحة إسلامية</span>',
          company: '<span class="admin-badge-status" style="background:#d97706;color:#fff;">شركة تمويل</span>',
          showroom: '<span class="admin-badge-status" style="background:#7c3aed;color:#fff;">تقسيط مباشر</span>'
        };
        const catBadge = categoryMap[item.category] || '<span class="admin-badge-status" style="background:#4b5563;color:#fff;">جهة تمويل</span>';
        const ratePercent = (Number(item.annualFlatRate) * 100).toFixed(1) + '%';
        const minDp = (item.minDpPercent || 20) + '%';
        const maxTenure = (item.maxMonths || 60) + ' شهر (' + Math.round((item.maxMonths || 60) / 12) + ' سنوات)';

        return \`
          <tr>
            <td>\${i + 1}</td>
            <td>
              <strong style="color:var(--platinum);font-size:0.95rem;">\${item.name}</strong>
              <div style="font-size:0.75rem;color:var(--text-muted);margin-top:2px;">\${item.sub || ''}</div>
            </td>
            <td>\${catBadge}</td>
            <td style="color:var(--gold-bright);font-weight:800;font-size:1rem;">\${ratePercent}</td>
            <td style="font-weight:700;">\${minDp}</td>
            <td style="color:var(--text-muted);">\${maxTenure}</td>
            <td>
              <span class="admin-badge-status" style="background:\${item.active !== false ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'};color:\${item.active !== false ? '#34d399' : '#f87171'};">
                \${item.active !== false ? 'مفعل بالموقع' : 'معطل'}
              </span>
            </td>
            <td>
              <div style="display:flex;gap:6px;align-items:center;">
                <button class="btn-action-edit" onclick="openFinanceModal('\${key}')" title="تعديل سياسة البنك">
                  <i class="bi bi-pencil-fill"></i>
                </button>
                <button class="btn-action-edit" onclick="toggleFinancePolicyActive('\${key}')" title="تبديل تفعيل البنك">
                  <i class="bi \${item.active !== false ? 'bi-eye-slash-fill' : 'bi-eye-fill'}"></i>
                </button>
                <button class="btn-action-del" onclick="deleteFinancePolicy('\${key}')" title="حذف جهة التمويل">
                  <i class="bi bi-trash3-fill"></i>
                </button>
              </div>
            </td>
          </tr>
        \`;
      }).join('');
    }

    function toggleFinancePolicyActive(key) {
      if (FINANCING_SYSTEMS[key]) {
        FINANCING_SYSTEMS[key].active = FINANCING_SYSTEMS[key].active === false ? true : false;
        saveFinancePolicies();
      }
    }

    function deleteFinancePolicy(key) {
      if (confirm('هل أنت متأكد من حذف جهة التمويل: ' + (FINANCING_SYSTEMS[key]?.name || key) + '؟')) {
        delete FINANCING_SYSTEMS[key];
        saveFinancePolicies();
      }
    }

    function openFinanceModal(key) {
      editingFinanceId = key;
      const modal = document.getElementById('financePolicyModal');
      if (!modal) return;

      const titleEl = document.getElementById('financeModalTitle');
      if (key && FINANCING_SYSTEMS[key]) {
        const item = FINANCING_SYSTEMS[key];
        titleEl.textContent = 'تعديل سياسة: ' + item.name;
        document.getElementById('finOrgName').value = item.name || '';
        document.getElementById('finCategory').value = item.category || 'bank';
        document.getElementById('finSub').value = item.sub || '';
        document.getElementById('finRate').value = (Number(item.annualFlatRate) * 100).toFixed(1);
        document.getElementById('finMinDp').value = item.minDpPercent || 20;
        document.getElementById('finMaxMonths').value = item.maxMonths || 60;
        document.getElementById('finNotice').value = item.notice || '';
      } else {
        titleEl.textContent = 'إضافة جهة تمويل أو بنك جديد';
        document.getElementById('finOrgName').value = '';
        document.getElementById('finCategory').value = 'bank';
        document.getElementById('finSub').value = '';
        document.getElementById('finRate').value = '11.5';
        document.getElementById('finMinDp').value = '20';
        document.getElementById('finMaxMonths').value = '84';
        document.getElementById('finNotice').value = '';
      }
      modal.classList.add('open');
    }

    function closeFinanceModal() {
      const modal = document.getElementById('financePolicyModal');
      if (modal) modal.classList.remove('open');
      editingFinanceId = null;
    }

    function saveFinancePolicySubmit() {
      const name = document.getElementById('finOrgName')?.value.trim();
      if (!name) {
        alert('يرجى كتابة اسم البنك أو جهة التمويل.');
        return;
      }
      const category = document.getElementById('finCategory')?.value || 'bank';
      const sub = document.getElementById('finSub')?.value.trim() || '';
      const rateInput = Number(document.getElementById('finRate')?.value) || 11;
      const annualFlatRate = rateInput / 100;
      const minDpPercent = Number(document.getElementById('finMinDp')?.value) || 20;
      const maxMonths = Number(document.getElementById('finMaxMonths')?.value) || 60;
      const notice = document.getElementById('finNotice')?.value.trim() || ('<strong>شروط تمويل ' + name + ':</strong> يرجى تقديم الأوراق المطلوبة لاستيفاء شروط التقسيط.');

      const key = editingFinanceId || ('org_' + Date.now());

      FINANCING_SYSTEMS[key] = {
        id: key,
        category,
        name,
        sub,
        annualFlatRate,
        minDpPercent,
        maxMonths,
        active: true,
        notice
      };

      saveFinancePolicies();
      closeFinanceModal();
      alert('تم حفظ سياسة التمويل بنجاح.');
    }
`;

// Insert FINANCE_ADMIN_JS before </script>
const scriptCloseIdx = html.indexOf('// ═══ CAROUSEL DATA STORE ══════');
const targetScriptPos = scriptCloseIdx !== -1 ? scriptCloseIdx : html.lastIndexOf('</script>');
html = html.slice(0, targetScriptPos) + FINANCE_ADMIN_JS + '\n\n    ' + html.slice(targetScriptPos);
console.log('Inserted Finance Admin JavaScript logic.');

// ── 7. Insert the Finance Policy Modal HTML before </body> ─────────────
const FINANCE_MODAL_HTML = `
  <!-- ══════════════════════════════════════════════════════════════
       FINANCE POLICY MODAL (ADD / EDIT BANK)
  ══════════════════════════════════════════════════════════════ -->
  <div class="calc-modal-backdrop" id="financePolicyModal" style="z-index:99999;">
    <div class="calc-modal-container" style="max-width:680px;">
      <div class="calc-modal-header">
        <h3 id="financeModalTitle"><i class="bi bi-bank2" style="color:var(--gold-bright);"></i> إدارة سياسة التمويل</h3>
        <button class="calc-close-btn" onclick="closeFinanceModal()">&times;</button>
      </div>
      <div style="padding:20px;max-height:80vh;overflow-y:auto;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;">
          <div>
            <label style="display:block;font-size:0.85rem;font-weight:700;color:var(--platinum);margin-bottom:5px;">اسم البنك أو جهة التمويل *</label>
            <input type="text" id="finOrgName" class="form-control-luxury" placeholder="مثال: البنك الأهلي المصري">
          </div>
          <div>
            <label style="display:block;font-size:0.85rem;font-weight:700;color:var(--platinum);margin-bottom:5px;">التصنيف والنوع *</label>
            <select id="finCategory" class="form-control-luxury">
              <option value="bank">بنك تجاري رسمي</option>
              <option value="islamic">مصرف / مرابحة إسلامية</option>
              <option value="company">شركة تمويل استهلاكي</option>
              <option value="showroom">تقسيط مباشر من المعرض</option>
            </select>
          </div>
        </div>

        <div style="margin-bottom:14px;">
          <label style="display:block;font-size:0.85rem;font-weight:700;color:var(--platinum);margin-bottom:5px;">وصف مختصر / البنوك المندرجة</label>
          <input type="text" id="finSub" class="form-control-luxury" placeholder="مثال: فائدة مخفضة للموظفين والمهن الحرة">
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:14px;">
          <div>
            <label style="display:block;font-size:0.85rem;font-weight:700;color:var(--platinum);margin-bottom:5px;">الفائدة السنوية البسيطة (%) *</label>
            <input type="number" id="finRate" step="0.1" class="form-control-luxury" placeholder="11.0">
          </div>
          <div>
            <label style="display:block;font-size:0.85rem;font-weight:700;color:var(--platinum);margin-bottom:5px;">أقل مقدم مطلوب (%) *</label>
            <input type="number" id="finMinDp" step="5" class="form-control-luxury" placeholder="20">
          </div>
          <div>
            <label style="display:block;font-size:0.85rem;font-weight:700;color:var(--platinum);margin-bottom:5px;">أقصى فترة سداد (شهر) *</label>
            <input type="number" id="finMaxMonths" step="12" class="form-control-luxury" placeholder="84">
          </div>
        </div>

        <div style="margin-bottom:20px;">
          <label style="display:block;font-size:0.85rem;font-weight:700;color:var(--platinum);margin-bottom:5px;">الشروط والسياسة الائتمانية المعروضة للعميل</label>
          <textarea id="finNotice" rows="4" class="form-control-luxury" placeholder="اكتب شروط التمويل والأوراق المطلوبة والتفاصيل..."></textarea>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn-luxury btn-luxury-secondary" onclick="closeFinanceModal()">إلغاء</button>
          <button type="button" class="btn-luxury btn-luxury-primary" onclick="saveFinancePolicySubmit()">
            <i class="bi bi-check-circle-fill"></i> حفظ سياسة التمويل
          </button>
        </div>
      </div>
    </div>
  </div>
`;

const bodyClosePos = html.lastIndexOf('</body>');
html = html.slice(0, bodyClosePos) + FINANCE_MODAL_HTML + '\n' + html.slice(bodyClosePos);
console.log('Inserted Finance Modal HTML before </body>.');

// ── 8. Enhance Credit Calculator with Specific Bank Selector ───────────
const bankSelectMarkup = `
            <!-- Specific Bank Selector -->
            <div style="margin-bottom:14px;">
              <label style="display:block;font-size:0.85rem;font-weight:700;color:var(--gold-bright);margin-bottom:5px;">
                <i class="bi bi-bank2"></i> اختر البنك أو جهة التمويل المحددة:
              </label>
              <select id="calcSpecificBankSelect" class="form-control-luxury" onchange="onCalcSpecificBankChange(this.value)">
                <!-- Filled dynamically via JS -->
              </select>
            </div>
`;

// Insert bankSelectMarkup right before calcCarSelect
const calcCarSelectPos = html.indexOf('<!-- Selected Car Dropdown -->');
if (calcCarSelectPos !== -1) {
  html = html.slice(0, calcCarSelectPos) + bankSelectMarkup + '\n            ' + html.slice(calcCarSelectPos);
  console.log('Added specific bank dropdown to credit calculator.');
}

// ── 9. Add Bank Selection JS to Calculator Logic ───────────────────────
const CALC_BANK_HOOKS = `
    let currentSpecificBankId = 'nbe';

    function populateCalcBankSelect() {
      const select = document.getElementById('calcSpecificBankSelect');
      if (!select) return;
      loadFinancePolicies();

      const activeKeys = Object.keys(FINANCING_SYSTEMS).filter(k => FINANCING_SYSTEMS[k].active !== false);
      if (!activeKeys.length) {
        select.innerHTML = '<option value="">لا توجد جهات تمويل نشطة</option>';
        return;
      }

      if (!activeKeys.includes(currentSpecificBankId)) {
        currentSpecificBankId = activeKeys[0];
      }

      select.innerHTML = activeKeys.map(k => {
        const item = FINANCING_SYSTEMS[k];
        const rate = (Number(item.annualFlatRate) * 100).toFixed(1) + '%';
        const dp = item.minDpPercent || 20;
        return '<option value="' + k + '" ' + (k === currentSpecificBankId ? 'selected' : '') + '>' +
               item.name + ' — فائدة ' + rate + ' (مقدم يبدأ ' + dp + '%)' +
               '</option>';
      }).join('');
    }

    function onCalcSpecificBankChange(bankId) {
      if (FINANCING_SYSTEMS[bankId]) {
        currentSpecificBankId = bankId;
        const bankData = FINANCING_SYSTEMS[bankId];

        // Sync slider min down payment
        const minDp = bankData.minDpPercent || 20;
        const dpSlider = document.getElementById('calcDpRange');
        if (dpSlider) {
          dpSlider.min = minDp;
          if (Number(dpSlider.value) < minDp) {
            dpSlider.value = minDp;
            onDpRangeChange(minDp);
          }
        }

        // Sync max months
        const maxMonths = bankData.maxMonths || 84;
        const tenureSlider = document.getElementById('calcTenureRange');
        if (tenureSlider) {
          tenureSlider.max = maxMonths;
          if (Number(tenureSlider.value) > maxMonths) {
            tenureSlider.value = maxMonths;
            onTenureRangeChange(maxMonths);
          }
        }

        runInstallmentCalculation();
      }
    }
`;

// Hook populateCalcBankSelect into openInstallmentCalculator
html = html.replace('function openInstallmentCalculator(targetCarIdx) {', 'function openInstallmentCalculator(targetCarIdx) {\n      populateCalcBankSelect();');

// Also update runInstallmentCalculation to use currentSpecificBankId
const calcSysDataOld = 'const sysData = FINANCING_SYSTEMS[currentCalcSystem] || FINANCING_SYSTEMS.bank;';
const calcSysDataNew = 'const sysData = (FINANCING_SYSTEMS && FINANCING_SYSTEMS[currentSpecificBankId]) || (FINANCING_SYSTEMS && FINANCING_SYSTEMS[currentCalcSystem]) || Object.values(FINANCING_SYSTEMS)[0];';
html = html.replace(calcSysDataOld, calcSysDataNew);

// Add CALC_BANK_HOOKS before openInstallmentCalculator
const openCalcPos = html.indexOf('function openInstallmentCalculator(targetCarIdx) {');
html = html.slice(0, openCalcPos) + CALC_BANK_HOOKS + '\n    ' + html.slice(openCalcPos);
console.log('Hooked specific bank calculation logic into calculator.');

// Hook renderAdminFinancePolicies into switchAdminTab
const switchAdminTabOld = 'if (tabName === \'carsTab\') renderAdminCars();';
const switchAdminTabNew = 'if (tabName === \'carsTab\') renderAdminCars();\n      if (tabName === \'financeTab\') renderAdminFinancePolicies();';
html = html.replace(switchAdminTabOld, switchAdminTabNew);

// Write modified HTML to targetFile
fs.writeFileSync(targetFile, html, 'utf8');
console.log('Wrote updated autonegypt-site/index.html (length: ' + html.length + ')');

// Also sync to autonegypt-public.html
fs.writeFileSync(publicFile, html, 'utf8');
console.log('Synced to autonegypt-public.html.');
