function normalizeIdentityText(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function normalizePhone(value) {
  let digits = String(value || '')
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => {
      const codePoint = digit.charCodeAt(0);
      return String(codePoint - (codePoint <= 0x0669 ? 0x0660 : 0x06f0));
    })
    .replace(/\D/g, '');
  if (digits.startsWith('002')) digits = digits.slice(3);
  else if (digits.startsWith('20')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

function normalizeWebsite(value) {
  if (!value) return '';
  try {
    return new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`)
      .hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

function parseCustomData(value, context) {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('expected a JSON object');
    }
    return parsed;
  } catch (error) {
    throw new Error(`Cannot reconcile ${context}: invalid custom_data (${error.message}).`);
  }
}

function getVendorIdentity(record) {
  const customData = parseCustomData(record.custom_data, `business "${record.id}"`);
  const legacyIdentity = customData.sec_1_identity || {};
  const vendorIdentity = customData.sec_vendor_identity || {};
  const showroomIdentity = customData.sec_auto_showroom || {};
  return {
    ...legacyIdentity,
    ...vendorIdentity,
    company_name: vendorIdentity.company_name || legacyIdentity.business_name || legacyIdentity.name || '',
    phone: vendorIdentity.phone || legacyIdentity.phone ||
      showroomIdentity.phone || showroomIdentity.whatsapp || '',
    website: vendorIdentity.website || legacyIdentity.official_website || '',
    address: vendorIdentity.address || legacyIdentity.address || '',
    city: vendorIdentity.city || legacyIdentity.city || '',
    governorate: vendorIdentity.governorate || legacyIdentity.governorate || '',
  };
}

function sameLocation(incoming, existing) {
  return ['city', 'governorate', 'address'].every((field) => {
    const newValue = normalizeIdentityText(incoming[field]);
    const oldValue = normalizeIdentityText(existing[field]);
    return !newValue || !oldValue || newValue === oldValue;
  });
}

function hasComparableLocation(incoming, existing) {
  return ['city', 'governorate', 'address'].some((field) =>
    normalizeIdentityText(incoming[field]) && normalizeIdentityText(existing[field]),
  );
}

function collectPhoneNumbers(value, context) {
  let parsed;
  try {
    parsed = typeof value === 'string' ? JSON.parse(value || '{}') : value;
  } catch (error) {
    throw new Error(`Cannot reconcile ${context}: invalid phones JSON (${error.message}).`);
  }
  const values = [];
  const visit = (item) => {
    if (typeof item === 'string' || typeof item === 'number') values.push(String(item));
    else if (Array.isArray(item)) item.forEach(visit);
    else if (item && typeof item === 'object') Object.values(item).forEach(visit);
  };
  visit(parsed);
  return new Set(values.map(normalizePhone).filter((phone) => phone.length >= 5));
}

function findBusinessMatch(incoming, businesses, { isBranch = false, parentId = null } = {}) {
  const incomingName = normalizeIdentityText(incoming.name);
  const incomingPhone = normalizePhone(incoming.phone);
  const incomingWebsite = normalizeWebsite(incoming.website);
  const candidates = businesses.map((business) => {
    const identity = getVendorIdentity(business);
    const sameName = [business.name, identity.company_name]
      .some((name) => normalizeIdentityText(name) === incomingName);
    const locationMatches = !isBranch || sameLocation(incoming, identity);
    const phoneMatches = incomingPhone && incomingPhone === normalizePhone(identity.phone);
    const websiteMatches = incomingWebsite &&
      incomingWebsite === normalizeWebsite(identity.website);
    const idMatches = incoming.id && incoming.id === business.id;
    const slugMatches = incoming.slug &&
      normalizeIdentityText(incoming.slug) === normalizeIdentityText(business.slug);
    const stableMatch = idMatches || slugMatches ||
      (!isBranch && (phoneMatches || websiteMatches)) ||
      (isBranch && sameName && phoneMatches && locationMatches);
    const nameMatch = sameName && business.type_id === incoming.type_id &&
      (!isBranch || (locationMatches && business.parent_business_id === parentId));
    return {
      business,
      sameName,
      locationMatches,
      comparableLocation: hasComparableLocation(incoming, identity),
      phoneMatches,
      stableMatch,
      nameMatch,
      typeMatches: business.type_id === incoming.type_id,
      parentMatches: !isBranch || business.parent_business_id === parentId,
    };
  });

  const stableMatches = candidates.filter((candidate) => candidate.stableMatch);
  if (stableMatches.length > 1) {
    throw new Error(
      `Ambiguous ${isBranch ? 'branch' : 'agency'} identity "${incoming.name}": ` +
      stableMatches.map(({ business }) => `${business.name} (${business.id})`).join(', '),
    );
  }
  if (stableMatches.length === 1) {
    const match = stableMatches[0];
    if (!match.typeMatches || !match.parentMatches) {
      throw new Error(
        `Identity conflict for "${incoming.name}": matched ${match.business.id}, ` +
        'but its type or agency differs. Review the record before importing.',
      );
    }
    return match.business;
  }

  const phoneMatches = candidates.filter((candidate) => candidate.phoneMatches);
  if (isBranch && phoneMatches.length) {
    throw new Error(
      `Phone conflict for branch "${incoming.name}": the phone is already associated with ` +
      `${phoneMatches.map(({ business }) => `${business.name} (${business.id})`).join(', ')}. ` +
      'Review the location before importing.',
    );
  }

  const nameMatches = candidates.filter((candidate) =>
    candidate.sameName && (!isBranch || !candidate.comparableLocation || candidate.locationMatches),
  );
  const eligibleNameMatches = nameMatches.filter((candidate) => candidate.nameMatch);
  if (eligibleNameMatches.length > 1) {
    throw new Error(
      `Ambiguous ${isBranch ? 'branch' : 'agency'} name "${incoming.name}": ` +
      eligibleNameMatches.map(({ business }) => `${business.name} (${business.id})`).join(', '),
    );
  }
  if (eligibleNameMatches.length === 1) return eligibleNameMatches[0].business;
  if (nameMatches.length > 0) {
    throw new Error(
      `Possible existing identity for "${incoming.name}" has a different type, agency, ` +
      'or location. Review the candidate before importing.',
    );
  }
  return null;
}

function findProspectMatches(incoming, prospects, { isBranch = false } = {}) {
  const incomingName = normalizeIdentityText(incoming.name);
  const incomingPhone = normalizePhone(incoming.phone);
  return prospects.filter((prospect) => {
    const prospectPhones = collectPhoneNumbers(prospect.phones, `prospect "${prospect.id}"`);
    const phoneMatches = incomingPhone && prospectPhones.has(incomingPhone);
    const prospectName = normalizeIdentityText(prospect.name);
    const nameMatches = prospectName &&
      (prospectName === incomingName || prospectName.includes(incomingName) || incomingName.includes(prospectName));
    if (phoneMatches) return true;
    return nameMatches && (!isBranch || sameLocation(incoming, prospect));
  });
}

function mergeVendorCustomData(existingCustomData, incoming, brandName, isAgency) {
  const existing = typeof existingCustomData === 'string'
    ? parseCustomData(existingCustomData, `business "${incoming.id || incoming.name}"`)
    : existingCustomData || {};
  const legacyIdentity = existing.sec_1_identity || {};
  const vendorIdentity = existing.sec_vendor_identity || {};
  const identity = {
    ...vendorIdentity,
    company_name: vendorIdentity.company_name || legacyIdentity.business_name || legacyIdentity.name,
    company_name_ar: vendorIdentity.company_name_ar || legacyIdentity.business_name_ar || legacyIdentity.name_ar,
    phone: vendorIdentity.phone || legacyIdentity.phone ||
      existing.sec_auto_showroom?.phone || existing.sec_auto_showroom?.whatsapp,
    website: vendorIdentity.website || legacyIdentity.official_website,
    address: vendorIdentity.address || legacyIdentity.address,
    city: vendorIdentity.city || legacyIdentity.city,
    governorate: vendorIdentity.governorate || legacyIdentity.governorate,
  };
  const values = {
    company_name: incoming.name,
    company_name_ar: incoming.name_ar || incoming.name,
    phone: incoming.phone,
    website: incoming.website,
    address: incoming.address,
    city: incoming.city,
    governorate: incoming.governorate,
  };
  Object.entries(values).forEach(([key, value]) => {
    if (typeof value === 'string' && value.trim()) identity[key] = value.trim();
  });
  if (isAgency) {
    const brands = Array.isArray(identity.official_brands)
      ? identity.official_brands
      : identity.official_brands ? [identity.official_brands] : [];
    identity.official_brands = [...new Set([...brands, brandName].filter(Boolean))];
  }
  return { sec_vendor_identity: identity };
}

module.exports = {
  normalizeIdentityText,
  normalizePhone,
  normalizeWebsite,
  parseCustomData,
  findBusinessMatch,
  findProspectMatches,
  mergeVendorCustomData,
};
