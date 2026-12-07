import { NextRequest, NextResponse } from 'next/server';
import { requirePlatformAdmin } from '@/lib/admin-auth';
import { execute, queryOne } from '@/lib/db';
import { assertNesting, loadTypeRule, TypologyError } from '@/lib/typology';
import { resolveSections } from '@/lib/minisite';
import { parseCustomDomain } from '@/lib/custom-domain';
import { isVendorTierId } from '@/lib/tiers';
import { canonicalVendorIdentityData, findCanonicalVendorMatch } from '@/lib/vendor-reconciliation';


function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Universal Registry Endpoint:
 * Instantiates any Car or Vendor, automatically resolving their website creation policies,
 * shelves, and default data structures.
 */
export async function POST(req: NextRequest) {
  const auth = await requirePlatformAdmin(req);
  if (auth instanceof Response) return auth;

  try {
    const body = await req.json();
    const {
      type_id,
      name,
      name_ar,
      parent_business_id,
      slug: customSlug,
      custom_domain,
      service_level = 'template',
      subscription_tier = 'free',
      published = 1,
      initial_values = {},
    } = body;
    const initialValues: Record<string, unknown> =
      initial_values && typeof initial_values === 'object' && !Array.isArray(initial_values)
        ? initial_values as Record<string, unknown>
        : {};

    if (!type_id || !name) {
      return NextResponse.json({ error: 'type_id and name are required' }, { status: 400 });
    }

    const parsedDomain = parseCustomDomain(custom_domain);
    if (parsedDomain.error) {
      return NextResponse.json({ error: parsedDomain.error }, { status: 400 });
    }
    if (parsedDomain.domain && type_id !== 'showroom') {
      return NextResponse.json({ error: 'Custom domains are available only for showroom sites.' }, { status: 400 });
    }
    if (parsedDomain.domain && !published) {
      return NextResponse.json({ error: 'A custom domain can be assigned only to a published showroom.' }, { status: 400 });
    }

    const typeRule = await loadTypeRule(type_id);
    if (!typeRule) {
      return NextResponse.json({ error: `نوع النشاط أو المركبة "${type_id}" غير مسجل في النظام` }, { status: 400 });
    }

    // 1. Enforce Nesting Policy
    if (parent_business_id) {
      const parent = await queryOne<{ type_id: string; name: string }>(
        'SELECT type_id, name FROM businesses WHERE id = ?',
        [parent_business_id]
      );
      if (!parent) {
        return NextResponse.json({ error: 'العقدة الأب المحددة غير موجودة' }, { status: 400 });
      }

      try {
        await assertNesting(parent.type_id, type_id);
      } catch (err: unknown) {
        if (err instanceof TypologyError) {
          return NextResponse.json({ error: err.message }, { status: 409 });
        }
        throw err;
      }
    }

    const baseSlug = customSlug ? slugify(customSlug) : slugify(name);
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    const readIdentityValue = (...values: unknown[]): string | undefined => {
      const value = values.find((candidate) => typeof candidate === 'string' && candidate.trim());
      return typeof value === 'string' ? value.trim() : undefined;
    };
    const legacyIdentity = initialValues.sec_1_identity && typeof initialValues.sec_1_identity === 'object'
      ? initialValues.sec_1_identity as Record<string, unknown>
      : {};
    const vendorIdentity = initialValues.sec_vendor_identity && typeof initialValues.sec_vendor_identity === 'object'
      ? initialValues.sec_vendor_identity as Record<string, unknown>
      : {};
    const showroomIdentity = initialValues.sec_auto_showroom && typeof initialValues.sec_auto_showroom === 'object'
      ? initialValues.sec_auto_showroom as Record<string, unknown>
      : {};
    const isCanonicalVendorType = typeRule.vendor_claimable === 1 &&
      ['main_agency', 'distributor', 'authorized_agent', 'showroom', 'service_center'].includes(type_id);
    let canonicalMatch = null;
    if (isCanonicalVendorType) {
      try {
        canonicalMatch = await findCanonicalVendorMatch({
          name: normalizedName,
          name_ar: typeof name_ar === 'string' ? name_ar : undefined,
          slug: baseSlug || undefined,
          type_id,
          parent_business_id: parent_business_id || null,
          phone: readIdentityValue(vendorIdentity.phone, legacyIdentity.phone, showroomIdentity.phone, showroomIdentity.whatsapp),
          website: readIdentityValue(vendorIdentity.website, legacyIdentity.official_website),
          address: readIdentityValue(vendorIdentity.address, legacyIdentity.address),
          city: readIdentityValue(vendorIdentity.city, legacyIdentity.city),
          governorate: readIdentityValue(vendorIdentity.governorate, legacyIdentity.governorate),
        }, {
          isBranch: ['showroom', 'service_center'].includes(type_id),
          parentId: parent_business_id || null,
        });
      } catch (error) {
        const detail = error instanceof Error ? error.message : 'Vendor identity conflict';
        return NextResponse.json({ error: detail }, { status: 409 });
      }
    }

    if (parsedDomain.domain) {
      const domainConflict = await queryOne<{ id: string }>(
        `SELECT id FROM businesses
          WHERE lower(custom_domain) IN (?, ?)
            AND (? IS NULL OR id <> ?)
          LIMIT 1`,
        [parsedDomain.domain, `www.${parsedDomain.domain}`, canonicalMatch?.id ?? null, canonicalMatch?.id ?? null],
      );
      if (domainConflict) {
        return NextResponse.json({ error: 'This custom domain is already assigned to another site.' }, { status: 409 });
      }
    }

    if (canonicalMatch) {
      const vendorData = await canonicalVendorIdentityData(
        canonicalMatch.custom_data,
        {
          id: canonicalMatch.id,
          name: normalizedName,
          name_ar: typeof name_ar === 'string' ? name_ar : undefined,
          slug: canonicalMatch.slug,
          type_id,
          parent_business_id: parent_business_id || null,
          phone: readIdentityValue(vendorIdentity.phone, legacyIdentity.phone, showroomIdentity.phone, showroomIdentity.whatsapp),
          website: readIdentityValue(vendorIdentity.website, legacyIdentity.official_website),
          address: readIdentityValue(vendorIdentity.address, legacyIdentity.address),
          city: readIdentityValue(vendorIdentity.city, legacyIdentity.city),
          governorate: readIdentityValue(vendorIdentity.governorate, legacyIdentity.governorate),
        },
        ['main_agency', 'distributor', 'authorized_agent'].includes(type_id),
      );
      const customDataPatch = { ...initialValues, ...vendorData };
      await execute(
        `UPDATE businesses
            SET name = ?, name_ar = COALESCE(?, name_ar),
                custom_data = json_patch(COALESCE(custom_data, '{}'), ?),
                updated_at = CURRENT_TIMESTAMP
          WHERE id = ?`,
        [
          normalizedName,
          typeof name_ar === 'string' && name_ar.trim() ? name_ar.trim() : null,
          JSON.stringify(customDataPatch),
          canonicalMatch.id,
        ],
      );
      const resolvedShelves = await resolveSections(type_id);
      const shelfIds = resolvedShelves.map((section) => section.id);
      return NextResponse.json({
        ok: true,
        message: 'Existing canonical business matched and updated.',
        matched_existing: true,
        node: {
          id: canonicalMatch.id,
          name: normalizedName,
          slug: canonicalMatch.slug,
          type_id,
          vendor_claimable: typeRule.vendor_claimable,
          website_policy: {
            minisite_mode: 'standalone',
            shelves_count: shelfIds.length,
            shelves: shelfIds,
            public_url: `/${canonicalMatch.slug}`,
            en_url: `/en/${canonicalMatch.slug}`,
          },
        },
      });
    }

    // 2. Resolve Unique Slug
    let finalSlug = baseSlug || `node-${Date.now().toString().slice(-6)}`;
    const existingSlug = await queryOne<{ id: string }>('SELECT id FROM businesses WHERE slug = ?', [finalSlug]);
    if (existingSlug) {
      finalSlug = `${finalSlug}-${Math.floor(100 + Math.random() * 900)}`;
    }

    // 3. Resolve Website Policy & Shelves
    const resolvedShelves = await resolveSections(type_id);
    const shelfIds = resolvedShelves.map((s) => s.id);

    // Initial custom_data structure pre-populated with standard policies
    const isVehicle = type_id.startsWith('vehicle_');
    const autoCustomData: Record<string, Record<string, unknown>> = {
      sec_1_identity: {
        name,
        name_ar: name_ar || name,
        tagline: isVehicle ? 'طراز معتمد رسمياً في مصر' : 'عضو معتمد في شبكة السيارات المصرية',
        tagline_ar: isVehicle ? 'طراز معتمد رسمياً في مصر' : 'عضو معتمد في شبكة السيارات المصرية',
      },
      ...initialValues,
    };

    const businessId = `biz_${type_id.slice(0, 4)}_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
    const validTier = isVendorTierId(subscription_tier) ? subscription_tier : 'free';

    // 4. Create the Node in Database
    await execute(
      `INSERT INTO businesses (
        id, name, name_ar, slug, type_id, status, published,
        parent_business_id, custom_domain, minisite_mode, subscription_tier, custom_data
      ) VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?, 'standalone', ?, ?)`,
      [
        businessId,
        name,
        name_ar || name,
        finalSlug,
        type_id,
        published ? 1 : 0,
        parent_business_id || null,
        parsedDomain.domain,
        validTier,
        JSON.stringify(autoCustomData),
      ]
    );

    return NextResponse.json({
      ok: true,
      message: 'تم تسجيل الكيان وتفعيل سياسة موقعه بنجاح',
      node: {
        id: businessId,
        name,
        slug: finalSlug,
        type_id,
        subscription_tier: validTier,
        is_parent: typeRule.is_parent,
        vendor_claimable: typeRule.vendor_claimable,
        website_policy: {
          minisite_mode: 'standalone',
          shelves_count: shelfIds.length,
          shelves: shelfIds,
          public_url: `/${finalSlug}`,
          en_url: `/en/${finalSlug}`,
        },
      },
    }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'فشل التسجيل التلقائي';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
