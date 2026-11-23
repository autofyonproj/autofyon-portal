-- Migration: 0045_finance_policies
-- Finance policies for installment calculator (banks, Islamic finance, companies, showrooms)

CREATE TABLE IF NOT EXISTS finance_policies (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  sub_en TEXT DEFAULT '',
  sub_ar TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'bank', -- bank | islamic | company | showroom
  annual_flat_rate REAL NOT NULL DEFAULT 15.0,
  min_dp_percent INTEGER NOT NULL DEFAULT 20,
  max_months INTEGER NOT NULL DEFAULT 60,
  admin_fee_pct REAL NOT NULL DEFAULT 1.5,
  active INTEGER NOT NULL DEFAULT 1,
  notice_en TEXT DEFAULT '',
  notice_ar TEXT DEFAULT '',
  display_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Seed default policies (Egyptian banks & finance companies, 2025/2026 rates)
INSERT OR IGNORE INTO finance_policies (id, name_en, name_ar, sub_en, sub_ar, category, annual_flat_rate, min_dp_percent, max_months, admin_fee_pct, active, notice_en, notice_ar, display_order) VALUES
  ('nbe',          'National Bank of Egypt',       'البنك الأهلي المصري',    'Government bank, widest coverage', 'أوسع تغطية في مصر',          'bank',     17.0, 20, 60, 1.5, 1, 'Subject to credit approval', 'خاضع للموافقة الائتمانية', 1),
  ('cib',          'CIB',                           'البنك التجاري الدولي',   'Premium financing',                 'تمويل متميز',                 'bank',     16.5, 25, 60, 1.0, 1, 'For salaried customers',      'للعملاء أصحاب الدخل الثابت', 2),
  ('banque_misr',  'Banque Misr',                   'بنك مصر',                'Wide branch network',               'شبكة فروع واسعة',             'bank',     17.5, 20, 60, 1.5, 1, '',                            '', 3),
  ('ahli_bank',    'Ahli United Bank',              'البنك الأهلي المتحد',    'Flexible installments',             'أقساط مرنة',                  'bank',     18.0, 20, 72, 1.5, 1, 'Up to 72 months available',   'متاح حتى 72 شهراً', 4),
  ('qnb',          'QNB Al Ahli',                   'بنك قطر الوطني الأهلي', 'Competitive rates',                 'أسعار تنافسية',               'bank',     16.0, 25, 60, 1.0, 1, '',                            '', 5),
  ('faisal_islamic','Faisal Islamic Bank',          'بنك فيصل الإسلامي',     'Islamic Murabaha financing',        'تمويل مرابحة إسلامي',         'islamic',  14.5, 20, 60, 1.0, 1, 'Sharia-compliant financing',  'تمويل متوافق مع أحكام الشريعة', 6),
  ('al_baraka',    'Al Baraka Bank Egypt',          'بنك البركة مصر',        'Islamic financing',                 'تمويل إسلامي',                'islamic',  14.0, 20, 60, 1.0, 1, 'No interest, Murabaha only',  'بدون فوائد، مرابحة فقط', 7),
  ('contact',      'Contact Car Finance',           'كونتاكت للتمويل',       'Specialist auto finance',           'متخصص في تمويل السيارات',     'company',  19.5, 15, 60, 2.0, 1, 'Fast approval, 48 hrs',       'موافقة سريعة خلال 48 ساعة', 8),
  ('mansour',      'Mansour Automotive Finance',    'تمويل منصور للسيارات',  'Toyota & GM brands',                'تويوتا وجنرال موتورز',        'company',  18.5, 20, 60, 1.5, 1, '',                            '', 9),
  ('al_ahly_tamweel','Al Ahly Tamweel',             'الأهلي للتمويل',        'NBE subsidiary',                   'ذراع البنك الأهلي للتمويل',   'company',  17.0, 20, 60, 1.5, 1, '',                            '', 10),
  ('showroom',     'In-House Showroom Finance',     'تمويل المعرض المباشر',   'Flexible terms, fast',              'شروط مرنة وسريعة',            'showroom',  0.0, 30, 36, 0.0, 1, 'Ask showroom for details',    'استفسر من المعرض عن التفاصيل', 11);

-- Trigger to auto-update updated_at
CREATE TRIGGER IF NOT EXISTS finance_policies_updated
AFTER UPDATE ON finance_policies
BEGIN
  UPDATE finance_policies SET updated_at = datetime('now') WHERE id = NEW.id;
END;
