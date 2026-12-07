// Google Apps Script - Almostashar Auto (المستشار أوتو) Cloud Engine v2.6.0
// Master Account: autofyon@gmail.com
// Master Owner & WhatsApp: +201222597304 (01222597304)
// Quota: Accounting = 1 Laptop + 1 Mobile | Marketplace = 5 Mobile Phones ONLY

const SYSTEM_NAME = 'Almostashar Auto (المستشار أوتو)';
const MASTER_BACKUP_STORAGE = 'autofyon@gmail.com';
const MASTER_EMAIL = 'autofyon@gmail.com';
const MASTER_OWNER_PHONE = '+201222597304';
const MASTER_LOCAL_PHONE = '01222597304';

// ─── QUOTA CONSTANTS ────────────────────────────────────────
const MAX_ACCOUNTING_LAPTOP = 1;   // Accounting: 1 Computer/Laptop only
const MAX_ACCOUNTING_MOBILE = 1;   // Accounting: 1 Mobile only
const MAX_DEVICES_PER_BUSINESS = 2; // Total: 1 Laptop + 1 Mobile
const MAX_MARKET_MOBILE_USERS = 5;  // Marketplace: 5 Mobile Phones ONLY

const P = PropertiesService.getScriptProperties();

function requireMasterAccess_() {
  const activeEmail = (Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  if (activeEmail !== MASTER_EMAIL.toLowerCase()) {
    throw 'رفض الوصول: يمكن لحساب الماستر فقط إدارة شريط الأخبار.';
  }
}

// ─── PUBLIC GET HANDLER (for autonegypt.com — no auth needed) ─
function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'get_public_listings';
  let res;
  try {
    if (action === 'get_public_listings') {
      const allData = P.getProperty('PUBLIC_LISTINGS');
      let listings = [];
      if (allData) { try { listings = JSON.parse(allData); } catch(ex){} }
      res = {
        ok: true,
        listings: listings,
        count: listings.length,
        updatedAt: P.getProperty('PUBLIC_LISTINGS_UPDATED') || null,
        source: SYSTEM_NAME
      };
    } else if (action === 'get_public_carousel') {
      const raw = P.getProperty('PUBLIC_CAROUSEL');
      const slides = raw ? JSON.parse(raw) : null;
      if (slides !== null && !Array.isArray(slides)) throw 'بيانات شرائح البانر غير صالحة';
      res = {
        ok: true,
        slides: slides,
        updatedAt: P.getProperty('PUBLIC_CAROUSEL_UPDATED') || null
      };
    } else {
      res = { ok: false, error: 'Unsupported public GET action' };
    }
  } catch(err) {
    res = { ok: false, error: String(err) };
  }
  return ContentService
    .createTextOutput(JSON.stringify(res))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  let res;
  try {
    const req = JSON.parse(e.postData.contents);
    const action = req.action;
    const compName = (req.companyName || 'Auto One Egypt').trim();
    const compPhone = (req.companyPhone || '01222597304').trim();
    const clientKey = sanitizeKey(compName + '_' + compPhone);

    // 1. REGISTRATION & EULA AGREEMENT (Accounting - 1 Laptop + 1 Mobile)
    if (action === 'register_and_accept') {
      const reg = getClientRegistry();
      let client = reg.find(c => c.key === clientKey || (c.phone === compPhone && c.name === compName));
      
      const now = new Date().toISOString();
      if (!client) {
        client = {
          key: clientKey,
          name: compName,
          phone: compPhone,
          registeredAt: now,
          eulaAccepted: true,
          eulaAcceptedAt: now,
          allowedDevices: MAX_DEVICES_PER_BUSINESS,
          devices: [],
          marketUsers: [],
          status: 'Active',
          notes: req.notes || 'تسجيل واعتماد شروط الاستخدام لنظام المستشار أوتو'
        };
        reg.push(client);
      } else {
        client.eulaAccepted = true;
        client.eulaAcceptedAt = now;
        client.status = 'Active';
        if (!client.marketUsers) client.marketUsers = [];
      }

      // Check accounting device authorization (1 Laptop + 1 Mobile)
      const devType = (req.deviceType || 'Laptop').toLowerCase();
      const isLaptop = devType === 'laptop' || devType === 'computer' || devType === 'pc' || devType === 'desktop';
      const isMobile = devType === 'mobile' || devType === 'phone' || devType === 'android' || devType === 'ios';

      const devExists = (client.devices || []).find(d => d.id === req.deviceId);
      if (!devExists) {
        const laptopCount = (client.devices || []).filter(d => d.category === 'laptop').length;
        const mobileCount = (client.devices || []).filter(d => d.category === 'mobile').length;

        if (isLaptop && laptopCount >= MAX_ACCOUNTING_LAPTOP) {
          throw 'تم استهلاك حصة الكمبيوتر (كمبيوتر واحد فقط للمحاسبة). للتوسعة تواصل مع الإدارة: ' + MASTER_LOCAL_PHONE;
        }
        if (isMobile && mobileCount >= MAX_ACCOUNTING_MOBILE) {
          throw 'تم استهلاك حصة الموبايل للمحاسبة (موبايل واحد فقط). للتوسعة تواصل مع الإدارة: ' + MASTER_LOCAL_PHONE;
        }
        if ((client.devices || []).length >= MAX_DEVICES_PER_BUSINESS) {
          throw 'تم استهلاك الحصة القصوى للأجهزة (كمبيوتر واحد + موبايل واحد فقط). للتوسعة تواصل مع الإدارة: ' + MASTER_LOCAL_PHONE;
        }
        client.devices.push({
          id: req.deviceId,
          type: req.deviceType || 'Laptop',
          category: isLaptop ? 'laptop' : (isMobile ? 'mobile' : 'other'),
          firstSeen: now
        });
      }
      
      saveClientRegistry(reg);
      logMasterActivity(`تسجيل اعتماد شروط الاستخدام: [${compName}] - هاتف: [${compPhone}] - جهاز: ${req.deviceType}`);

      res = {
        ok: true,
        message: 'تم حجز وترخيص النسخة وتوثيق الموافقة على شروط نظام المستشار أوتو بنجاح',
        clientKey: client.key,
        businessName: client.name,
        businessPhone: client.phone,
        registeredDevices: client.devices.length,
        maxDevices: MAX_DEVICES_PER_BUSINESS,
        quotaInfo: '1 كمبيوتر + 1 موبايل للمحاسبة | 5 هواتف محمولة للسوق',
        masterOwner: MASTER_OWNER_PHONE,
        masterEmail: MASTER_EMAIL,
        systemName: SYSTEM_NAME
      };
    }

    // 2. ACTIVATE LICENSE PIN
    else if (action === 'activate') {
      const reg = getClientRegistry();
      const client = reg.find(c => c.key === clientKey);
      if (!client) {
        throw 'هذا المعرض غير مسجل في سحابة المستشار أوتو المركزية. يرجى إتمام التسجيل وتوثيق شروط الاستخدام أولاً.';
      }
      res = {
        ok: true,
        message: 'الجهاز مرخص ومفعل لنظام المستشار أوتو',
        deviceType: req.deviceType || 'Laptop',
        masterOwner: MASTER_OWNER_PHONE
      };
    }

    // 3. REGISTER MARKETPLACE MOBILE USER (5 Mobile Phones ONLY)
    else if (action === 'register_market_user') {
      const reg = getClientRegistry();
      let client = reg.find(c => c.key === clientKey);
      if (!client) throw 'المعرض غير مسجل. أكمل تسجيل المحاسبة أولاً.';
      if (!client.marketUsers) client.marketUsers = [];

      const marketPhone = (req.marketPhone || '').replace(/\D/g, '');
      if (!marketPhone || marketPhone.length < 10) throw 'رقم الهاتف غير صالح';

      // Mobile-only enforcement
      const devType = (req.deviceType || 'mobile').toLowerCase();
      const isDesktop = devType === 'laptop' || devType === 'computer' || devType === 'pc' || devType === 'desktop';
      if (isDesktop) throw 'سوق السيارات للموبايل فقط! لا يمكن تسجيل أجهزة الكمبيوتر في سوق البيع.';

      // Check 5-user limit
      const existing = client.marketUsers.find(u => u.phone === marketPhone);
      if (!existing) {
        if (client.marketUsers.length >= MAX_MARKET_MOBILE_USERS) {
          throw 'تم الوصول إلى الحد الأقصى: 5 هواتف محمولة فقط مصرح لهم في سوق السيارات. تواصل مع الإدارة: ' + MASTER_LOCAL_PHONE;
        }
        client.marketUsers.push({
          phone: marketPhone,
          name: req.marketUserName || 'مندوب',
          addedAt: new Date().toISOString(),
          deviceType: 'Mobile'
        });
        saveClientRegistry(reg);
        logMasterActivity(`إضافة مندوب سوق جديد: [${marketPhone}] للمعرض [${compName}]`);
      }

      res = {
        ok: true,
        message: 'تم تسجيل رقم الهاتف في سوق المستشار أوتو',
        authorizedUsers: client.marketUsers.length,
        maxMarketUsers: MAX_MARKET_MOBILE_USERS,
        remainingSlots: MAX_MARKET_MOBILE_USERS - client.marketUsers.length
      };
    }

    // 4. GET MARKETPLACE USERS
    else if (action === 'get_market_users') {
      const reg = getClientRegistry();
      const client = reg.find(c => c.key === clientKey);
      if (!client) throw 'المعرض غير مسجل.';
      res = {
        ok: true,
        marketUsers: client.marketUsers || [],
        maxMarketUsers: MAX_MARKET_MOBILE_USERS,
        authorizedCount: (client.marketUsers || []).length
      };
    }

    // 5. REMOVE MARKETPLACE USER
    else if (action === 'remove_market_user') {
      const reg = getClientRegistry();
      const client = reg.find(c => c.key === clientKey);
      if (!client) throw 'المعرض غير مسجل.';
      const targetPhone = (req.marketPhone || '').replace(/\D/g, '');
      client.marketUsers = (client.marketUsers || []).filter(u => u.phone !== targetPhone);
      saveClientRegistry(reg);
      logMasterActivity(`إلغاء تصريح مندوب سوق: [${targetPhone}] من المعرض [${compName}]`);
      res = {
        ok: true,
        message: 'تم إلغاء تصريح رقم الهاتف من سوق السيارات',
        authorizedUsers: client.marketUsers.length,
        maxMarketUsers: MAX_MARKET_MOBILE_USERS
      };
    }

    // 6. PULL DATA (معزولة بالكامل باسم ورقم المعرض)
    else if (action === 'pull') {
      verifyClientAccess(clientKey, req.deviceId);
      const lock = LockService.getScriptLock();
      lock.waitLock(20000);
      let data;
      let version;
      try {
        data = readBusinessData(clientKey);
        version = Number(P.getProperty(`BUSINESS_VERSION_${clientKey}`) || 0);
      } finally {
        lock.releaseLock();
      }
      res = {
        ok: true,
        data: data,
        version: version,
        business: compName,
        phone: compPhone,
        masterEmail: MASTER_EMAIL,
        masterOwner: MASTER_OWNER_PHONE
      };
    }

    // 7. PUSH DATA (حفظ سحابي معزول وفوري)
    else if (action === 'push') {
      verifyClientAccess(clientKey, req.deviceId);
      const lock = LockService.getScriptLock();
      lock.waitLock(20000);
      try {
        const versionKey = `BUSINESS_VERSION_${clientKey}`;
        const currentVersion = Number(P.getProperty(versionKey) || 0);
        const expectedVersion = Number(req.expectedVersion);
        if (!Number.isInteger(expectedVersion) || expectedVersion !== currentVersion) {
          throw `SYNC_CONFLICT: cloud version is ${currentVersion}`;
        }
        writeBusinessData(clientKey, compName, compPhone, req.data);
        updateClientActivity(clientKey, req.data);
        const version = currentVersion + 1;
        P.setProperty(versionKey, String(version));
        res = {
          ok: true,
          version: version,
          timestamp: new Date().toISOString(),
          business: compName,
          masterOwner: MASTER_OWNER_PHONE
        };
      } finally {
        lock.releaseLock();
      }
    }

    // 8. GET RIBBONS
    else if (action === 'get_ribbons') {
      const ribbons = getRibbonsData();
      res = { ok: true, ribbons: ribbons };
    }

    // 9. GET PUBLIC LISTINGS (no auth — for autonegypt.com public website)
    else if (action === 'get_public_listings') {
      // Public endpoint: returns only cars marked isPublic:true — no sensitive data
      const allData = P.getProperty('PUBLIC_LISTINGS');
      let listings = [];
      if (allData) { try { listings = JSON.parse(allData); } catch(e){} }
      res = {
        ok: true,
        listings: listings,
        count: listings.length,
        updatedAt: P.getProperty('PUBLIC_LISTINGS_UPDATED') || null,
        source: SYSTEM_NAME
      };
    }

    // 10. PUSH PUBLIC LISTINGS (called by local system when isPublic car is saved)
    else if (action === 'push_public_listings') {
      const listings = req.listings || [];
      // Strip sensitive fields before storing publicly
      const safe = listings.map(c => ({
        id:          c.id,
        brand:       c.brand || '',
        model:       c.model || '',
        year:        c.year || '',
        color:       c.color || '',
        condition:   c.condition || '',
        price:       c.price || 0,
        status:      c.status || 'Available',
        locationName:c.locationName || '',
        custody:     c.custody || '',
        showroomName: compName,
        showroomPhone: compPhone,
        addedToWebAt: c.addedToWebAt || new Date().toISOString(),
        description: c.description || ''
      }));
      P.setProperty('PUBLIC_LISTINGS', JSON.stringify(safe));
      P.setProperty('PUBLIC_LISTINGS_UPDATED', new Date().toISOString());
      logMasterActivity('تحديث قائمة السيارات العامة: ' + safe.length + ' سيارة معروضة على autonegypt.com');
      res = { ok: true, count: safe.length, updatedAt: new Date().toISOString() };
    }

    // 11. AUTHENTICATED PUBLIC CAROUSEL MANAGEMENT
    else if (action === 'carousel_login') {
      const configuredPassword = P.getProperty('CAROUSEL_ADMIN_PASSWORD');
      if (!configuredPassword || configuredPassword.length < 24) {
        throw 'يجب ضبط كلمة مرور قوية في Script Properties باسم CAROUSEL_ADMIN_PASSWORD';
      }
      if (!constantTimeEquals_(String(req.password || ''), configuredPassword)) {
        throw 'كلمة مرور إدارة البانر غير صحيحة';
      }
      res = {
        ok: true,
        token: issueCarouselToken_(),
        expiresInSeconds: 7200
      };
    }

    else if (action === 'save_public_carousel') {
      verifyCarouselToken_(req.token);
      const slides = normalizePublicCarousel_(req.slides);
      const serialized = JSON.stringify(slides);
      if (Utilities.newBlob(serialized, 'application/json').getBytes().length > 8500) {
        throw 'بيانات الشرائح كبيرة جداً. قلل النصوص أو استخدم صوراً أصغر.';
      }
      const updatedAt = new Date().toISOString();
      P.setProperty('PUBLIC_CAROUSEL', serialized);
      P.setProperty('PUBLIC_CAROUSEL_UPDATED', updatedAt);
      res = { ok: true, slides: slides, updatedAt: updatedAt };
    }

    // 12. SAVE RIBBON
    else if (action === 'save_ribbon') {
      requireMasterAccess_();
      const item = req.ribbon;
      if (!item) throw 'بيانات الشريط غير صحيحة';
      const ribbons = saveRibbonData(item);
      logMasterActivity(`تحديث شريط التنبيهات: [${item.type}] ${item.title}`);
      res = { ok: true, ribbons: ribbons };
    }

    else {
      throw 'Unknown action: ' + action;
    }

  } catch (err) {
    res = { ok: false, error: String(err) };
  }

  return ContentService
    .createTextOutput(JSON.stringify(res))
    .setMimeType(ContentService.MimeType.JSON);
}

function issueCarouselToken_() {
  let secret = P.getProperty('CAROUSEL_TOKEN_SECRET');
  if (!secret) {
    secret = Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid();
    P.setProperty('CAROUSEL_TOKEN_SECRET', secret);
  }
  const expiresAt = Date.now() + 2 * 60 * 60 * 1000;
  const payload = Utilities.base64EncodeWebSafe(
    Utilities.newBlob(JSON.stringify({ scope: 'carousel:write', expiresAt: expiresAt })).getBytes()
  ).replace(/=+$/g, '');
  const signature = Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(payload, secret)
  ).replace(/=+$/g, '');
  return payload + '.' + signature;
}

function verifyCarouselToken_(token) {
  if (typeof token !== 'string') throw 'يلزم تسجيل الدخول لإدارة البانر';
  const parts = token.split('.');
  if (parts.length !== 2) throw 'جلسة إدارة البانر غير صالحة';
  const secret = P.getProperty('CAROUSEL_TOKEN_SECRET');
  if (!secret) throw 'إعداد جلسة إدارة البانر مفقود';
  const expected = Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(parts[0], secret)
  ).replace(/=+$/g, '');
  if (!constantTimeEquals_(parts[1], expected)) throw 'جلسة إدارة البانر غير صالحة';
  const paddedPayload = parts[0] + '='.repeat((4 - parts[0].length % 4) % 4);
  const payload = JSON.parse(
    Utilities.newBlob(Utilities.base64DecodeWebSafe(paddedPayload)).getDataAsString()
  );
  if (payload.scope !== 'carousel:write' || Number(payload.expiresAt) <= Date.now()) {
    throw 'انتهت جلسة إدارة البانر. سجل الدخول مرة أخرى.';
  }
}

function constantTimeEquals_(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) {
    diff |= (left.charCodeAt(i) || 0) ^ (right.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function normalizePublicCarousel_(slides) {
  if (!Array.isArray(slides) || slides.length < 1 || slides.length > 12) {
    throw 'يجب أن يحتوي البانر على شريحة واحدة إلى 12 شريحة';
  }
  const seenIds = Object.create(null);
  const normalized = slides.map((slide) => {
    if (!slide || typeof slide !== 'object' || Array.isArray(slide)) throw 'بيانات الشريحة غير صالحة';
    const id = slide.id;
    if (!((typeof id === 'string' && id.trim().length > 0 && id.length <= 80) || (typeof id === 'number' && isFinite(id)))) {
      throw 'معرّف الشريحة غير صالح';
    }
    if (seenIds[String(id)]) throw 'معرّفات الشرائح يجب أن تكون فريدة';
    seenIds[String(id)] = true;

    const mediaType = String(slide.mediaType || '');
    if (['img', 'yt', 'embed'].indexOf(mediaType) < 0) throw 'نوع وسائط الشريحة غير مدعوم';
    const title = normalizeCarouselTitle_(slide.title);
    if (!title.replace(/<[^>]*>/g, '').trim()) throw 'عنوان الشريحة مطلوب';

    let bg = String(slide.bg || '').trim();
    if (bg.indexOf('data:image/') === 0) bg = saveCarouselImage_(bg);
    else if (bg) bg = safeCarouselUrl_(bg, 'رابط صورة الخلفية');
    if (mediaType === 'img' && !bg) throw 'رابط صورة الخلفية مطلوب';

    let embedUrl = '';
    if (mediaType === 'embed') {
      embedUrl = safeCarouselUrl_(
        slide.embedUrl || (String(id) === '6' ? '/slides/autonegypt-gold-reveal.html' : ''),
        'رابط الشريحة التفاعلية'
      );
    }

    const yt = carouselText_(slide.yt, 500);
    if (mediaType === 'yt' && !/^(?:https:\/\/)?(?:www\.)?(?:youtube\.com\/|youtube-nocookie\.com\/|youtu\.be\/)/i.test(yt)
        && !/^[A-Za-z0-9_-]{11}$/.test(yt)) {
      throw 'رابط فيديو YouTube غير صالح';
    }

    return {
      id: id,
      mediaType: mediaType,
      showLogo: slide.showLogo === true,
      eyebrow: carouselText_(slide.eyebrow, 160),
      title: title,
      desc: carouselText_(slide.desc, 700),
      bg: bg,
      yt: yt,
      embedUrl: embedUrl,
      cta: carouselText_(slide.cta, 120),
      ctaLink: safeCarouselLink_(slide.ctaLink),
    };
  });
  return normalized;
}

function carouselText_(value, maxLength) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw 'نص الشريحة غير صالح';
  return value.trim().slice(0, maxLength);
}

function normalizeCarouselTitle_(value) {
  const title = carouselText_(value, 600);
  return title
    .replace(/<span\s+class=(["'])gold-gradient-text\1\s*>/gi, '\u0001OPEN_SPAN\u0001')
    .replace(/<\/span>/gi, '\u0001CLOSE_SPAN\u0001')
    .replace(/<br\s*\/?>/gi, '\u0001BR\u0001')
    .replace(/<[^>]*>/g, '')
    .replace(/\u0001OPEN_SPAN\u0001/g, '<span class="gold-gradient-text">')
    .replace(/\u0001CLOSE_SPAN\u0001/g, '</span>')
    .replace(/\u0001BR\u0001/g, '<br>');
}

function safeCarouselUrl_(value, label) {
  if (typeof value !== 'string' || !value.trim()) throw label + ' غير صالح';
  const url = value.trim();
  if (/^\/(?!\/)[A-Za-z0-9_./~%?&=+#-]*$/.test(url) && !url.includes('..')) return url;
  const httpsUrl = url.match(/^https:\/\/([^/?#]+)(?:[/?#][^\s]*)?$/i);
  if (httpsUrl && /^[A-Za-z0-9.-]+(?::\d+)?$/.test(httpsUrl[1]) && !httpsUrl[1].startsWith('.') && !httpsUrl[1].endsWith('.')) return url;
  throw label + ' يجب أن يكون رابط HTTPS أو مساراً محلياً آمناً';
}

function safeCarouselLink_(value) {
  if (value === undefined || value === null) return '#cars';
  if (typeof value !== 'string') throw 'رابط زر الشريحة غير صالح';
  const link = value.trim();
  if (!link) return '#cars';
  if (link === 'javascript:openInstallmentCalculator()') return link;
  if (/^#[A-Za-z0-9_-]+$/.test(link)) return link;
  return safeCarouselUrl_(link, 'رابط زر الشريحة');
}

function saveCarouselImage_(dataUrl) {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) throw 'الصورة يجب أن تكون JPEG أو PNG أو WebP';
  if (match[2].length > Math.ceil((5 * 1024 * 1024 * 4) / 3) + 4) throw 'حجم الصورة يتجاوز 5 ميجابايت';
  const bytes = Utilities.base64Decode(match[2]);
  if (bytes.length > 5 * 1024 * 1024) throw 'حجم الصورة يتجاوز 5 ميجابايت';
  const mimeType = match[1].toLowerCase();
  const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType.slice(6);
  const folderName = 'AutoEgypt Carousel Media';
  const folders = DriveApp.getFoldersByName(folderName);
  const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);
  const file = folder.createFile(
    Utilities.newBlob(bytes, mimeType, 'autonegypt-carousel-' + Utilities.getUuid() + '.' + extension)
  );
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/uc?export=view&id=' + encodeURIComponent(file.getId());
}

// ─── MASTER REGISTRY & SECURITY ─────────────────────────────
function sanitizeKey(str) {
  return String(str || '').replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_').substring(0, 30);
}

function getClientRegistry() {
  const raw = P.getProperty('CLIENTS_REGISTRY');
  if (!raw) return [];
  try { return JSON.parse(raw); } catch(e) { return []; }
}

function saveClientRegistry(arr) {
  P.setProperty('CLIENTS_REGISTRY', JSON.stringify(arr));
  syncRegistryToSheet(arr);
}

function verifyClientAccess(clientKey, deviceId) {
  const reg = getClientRegistry();
  const client = reg.find(c => c.key === clientKey);
  if (!client) throw 'المعرض غير مسجل بسحابة autofyon@gmail.com. تواصل مع: ' + MASTER_LOCAL_PHONE;
  if (client.status !== 'Active') throw 'تم تعليق هذا الترخيص مؤقتاً. راجع الإدارة: ' + MASTER_LOCAL_PHONE;
  const dev = (client.devices || []).find(d => d.id === deviceId);
  if (!dev) {
    if ((client.devices || []).length < MAX_DEVICES_PER_BUSINESS) {
      client.devices.push({ id: deviceId, type: 'Device', category: 'other', firstSeen: new Date().toISOString() });
      saveClientRegistry(reg);
    } else {
      throw 'تجاوزت الحد الأقصى للأجهزة (كمبيوتر واحد + موبايل واحد). تواصل مع الإدارة: ' + MASTER_LOCAL_PHONE;
    }
  }
}

// ─── RIBBONS / ANNOUNCEMENT SYSTEM ─────────────────────────
function getRibbonsData() {
  const raw = P.getProperty('MARKET_RIBBONS');
  if (raw) {
    try { return JSON.parse(raw); } catch(e){}
  }
  return [{
    id: 'ribbon-welcome-cloud',
    title: 'مرحباً بكم في منصة المستشار أوتو (Almostashar Auto)',
    content: 'أهلاً بكم في منظومة المستشار أوتو لإدارة معارض السيارات وسوق البيع المباشر. [تواصل مع الإدارة عبر الواتساب](https://wa.me/201222597304) لأي استفسارات.',
    type: 'news',
    audience: 'public',
    targetPhone: '',
    fromDateTime: '2026-11-01T00:00',
    toDateTime: '2026-12-31T23:59',
    active: true
  }];
}

function saveRibbonData(item) {
  let list = getRibbonsData();
  if (!item.id) item.id = 'ribbon-' + Date.now();
  item.updatedAt = new Date().toISOString();
  const idx = list.findIndex(r => r.id === item.id);
  if (idx >= 0) list[idx] = item;
  else list.unshift(item);
  P.setProperty('MARKET_RIBBONS', JSON.stringify(list));
  syncRibbonsToSheet(list);
  return list;
}

function syncRibbonsToSheet(list) {
  try {
    const ss = SpreadsheetApp.getActive();
    const sh = ss.getSheetByName('📢_شريط_الإعلانات_والتنبيهات') || ss.insertSheet('📢_شريط_الإعلانات_والتنبيهات');
    sh.clear();
    const headers = ['معرّف', 'النوع (news/notice/warning)', 'الجمهور (public/private)', 'الهاتف المستهدف', 'من تاريخ', 'إلى تاريخ', 'العنوان', 'النص والروابط'];
    const rows = list.map(r => [r.id, r.type, r.audience, r.targetPhone || 'الجميع', r.fromDateTime, r.toDateTime, r.title, r.content]);
    const all = [headers].concat(rows);
    sh.getRange(1, 1, all.length, headers.length).setValues(all);
    sh.getRange(1, 1, 1, headers.length).setBackground('#1A73E8').setFontColor('#ffffff').setFontWeight('bold');
  } catch(e){}
}

// ─── MULTI-TENANT ISOLATED DATA STORAGE ─────────────────────
const B_TABS = ['Cars', 'Contracts', 'Installments', 'Customers', 'Journal', 'Accounts', 'Settings', 'Leads'];

function readBusinessData(clientKey) {
  const ss = SpreadsheetApp.getActive();
  const out = {};
  B_TABS.forEach(tabName => {
    const sheetTitle = `${clientKey}_${tabName}`;
    const sh = ss.getSheetByName(sheetTitle);
    if (!sh) { out[tabName] = []; return; }
    const vals = sh.getDataRange().getValues();
    if (vals.length < 2) { out[tabName] = []; return; }
    const headers = vals.shift();
    out[tabName] = vals.map(row => Object.fromEntries(headers.map((h, i) => [h, row[i]])));
  });
  return out;
}

function writeBusinessData(clientKey, compName, compPhone, data) {
  const ss = SpreadsheetApp.getActive();
  B_TABS.forEach(tabName => {
    const sheetTitle = `${clientKey}_${tabName}`;
    const sh = ss.getSheetByName(sheetTitle) || ss.insertSheet(sheetTitle);
    sh.clear();
    const rows = data[tabName] || [];
    if (!rows.length) return;
    const headers = [...new Set(rows.flatMap(Object.keys))];
    const vals = [headers].concat(rows.map(r => headers.map(k => String(r[k] ?? ''))));
    const rg = sh.getRange(1, 1, vals.length, headers.length);
    rg.setNumberFormat('@');
    rg.setValues(vals);
  });
}

function syncRegistryToSheet(reg) {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName('🏢_سجل_المعارض_والتراخيص') || ss.insertSheet('🏢_سجل_المعارض_والتراخيص', 0);
  sh.clear();
  const headers = [
    'كود المعرض', 'اسم المعرض', 'رقم الهاتف/واتساب', 'الحالة',
    'تاريخ التسجيل', 'موافقة الشروط EULA',
    'أجهزة المحاسبة (1 PC + 1 Mobile)', 'مندوبو السوق (5 موبايل)',
    'أحدث نشاط'
  ];
  const rows = reg.map(c => [
    c.key,
    c.name,
    c.phone,
    c.status || 'Active',
    c.registeredAt || '',
    c.eulaAccepted ? 'نعم (مقبول)' : 'معلق',
    (c.devices || []).length + ' / ' + MAX_DEVICES_PER_BUSINESS + ' (1 PC + 1 Mobile)',
    (c.marketUsers || []).length + ' / ' + MAX_MARKET_MOBILE_USERS + ' هواتف محمولة',
    c.lastActivity || ''
  ]);
  const allVals = [headers].concat(rows);
  sh.getRange(1, 1, allVals.length, headers.length).setValues(allVals);
  sh.getRange(1, 1, 1, headers.length).setBackground('#075E54').setFontColor('#ffffff').setFontWeight('bold');
}

function updateClientActivity(clientKey, data) {
  const reg = getClientRegistry();
  const client = reg.find(c => c.key === clientKey);
  if (client) {
    client.lastActivity = new Date().toISOString();
    if (data && data.Cars) client.carsCount = data.Cars.length;
    if (data && data.Contracts) client.contractsCount = data.Contracts.length;
    saveClientRegistry(reg);
  }
}

function logMasterActivity(msg) {
  try {
    const ss = SpreadsheetApp.getActive();
    const sh = ss.getSheetByName('📜_سجل_العمليات_المركزي') || ss.insertSheet('📜_سجل_العمليات_المركزي');
    sh.appendRow([new Date().toISOString(), msg, MASTER_EMAIL, MASTER_OWNER_PHONE]);
  } catch(e){}
}
