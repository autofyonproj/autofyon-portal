import { NextRequest, NextResponse } from 'next/server';
import { batch, queryOne } from '@/lib/db';
import { requirePlatformAdmin } from '@/lib/admin-auth';
import { canonicalVendorIdentityData } from '@/lib/vendor-reconciliation';

type ReviewAction = 'approve' | 'request_changes' | 'reject' | 'revoke' | 'publish' | 'unpublish';

interface ReviewRow {
  id: string;
  prospect_id: string;
  status: string;
  business_id: string | null;
  authorized_phone: string;
  publish_consent: number | null;
  phone_consent: number | null;
  whatsapp_consent: number | null;
  email_consent: number | null;
  company_name: string | null;
  company_name_ar: string | null;
  type_id: string | null;
  city: string | null;
  address: string | null;
  email: string | null;
  tagline: string | null;
  description: string | null;
  canonical_business_match: number;
  business_type_id: string | null;
  business_status: string | null;
  business_published: number | null;
  landing_published: number | null;
  landing_exists: number;
  business_name: string | null;
  business_slug: string | null;
  business_custom_data: string | null;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ inviteId: string }> },
) {
  const auth = await requirePlatformAdmin(request);
  if (auth instanceof Response) return auth;

  const { inviteId } = await context.params;
  let body: { action?: ReviewAction; note?: string };
  try {
    body = await request.json() as { action?: ReviewAction; note?: string };
  } catch {
    return NextResponse.json({ error: 'Request must be valid JSON' }, { status: 400 });
  }

  const action = body.action;
  if (!['approve', 'request_changes', 'reject', 'revoke', 'publish', 'unpublish'].includes(action ?? '')) {
    return NextResponse.json({ error: 'Unsupported review action' }, { status: 400 });
  }
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';
  const invite = await queryOne<ReviewRow>(
    `SELECT i.id, i.prospect_id, i.status, i.business_id, i.authorized_phone,
            d.publish_consent, d.phone_consent, d.whatsapp_consent, d.email_consent,
            d.company_name, d.company_name_ar, d.type_id, d.city, d.address, d.email,
            d.tagline, d.description,
            b.type_id AS business_type_id, b.name AS business_name, b.slug AS business_slug,
            b.custom_data AS business_custom_data, b.status AS business_status,
            b.published AS business_published, l.published AS landing_published,
            CASE WHEN l.business_id IS NULL THEN 0 ELSE 1 END AS landing_exists,
            EXISTS(
              SELECT 1 FROM vendor_onboarding_audit match_audit
              WHERE match_audit.invite_id = i.id
                AND match_audit.action = 'canonical_business_match'
            ) AS canonical_business_match
       FROM vendor_registration_invites i
  LEFT JOIN vendor_onboarding_drafts d ON d.invite_id = i.id
  LEFT JOIN businesses b ON b.id = i.business_id
  LEFT JOIN autofyon_media_landings l ON l.business_id = b.id
      WHERE i.id = ?`,
    [inviteId],
  );
  if (!invite) return NextResponse.json({ error: 'Invitation not found' }, { status: 404 });

  const now = new Date().toISOString();
  const auditId = `voa_${crypto.randomUUID()}`;
  const statements = [];

  if (action === 'publish' || action === 'unpublish') {
    if (invite.status !== 'approved' || !invite.business_id) {
      return NextResponse.json({ error: 'Only approved vendor pages can be published or unpublished' }, { status: 409 });
    }
    if (invite.landing_exists !== 1) {
      return NextResponse.json({ error: 'The vendor page is not available for publication' }, { status: 409 });
    }
    if (action === 'publish' && invite.publish_consent !== 1) {
      return NextResponse.json({ error: 'Dealer has not consented to public publication' }, { status: 409 });
    }
    if (action === 'publish' && invite.business_status !== 'active') {
      return NextResponse.json({ error: 'Only active vendor accounts can be published' }, { status: 409 });
    }
    const published = action === 'publish' ? 1 : 0;
    statements.push(
      {
        sql: 'UPDATE businesses SET published = ?, updated_at = ? WHERE id = ?',
        params: [published, now, invite.business_id],
      },
      {
        sql: 'UPDATE autofyon_media_landings SET published = ?, updated_at = ? WHERE business_id = ?',
        params: [published, now, invite.business_id],
      },
    );
  } else if (action === 'approve') {
    if (invite.status !== 'submitted' || !invite.business_id) {
      return NextResponse.json({ error: 'Only submitted applications can be approved' }, { status: 409 });
    }
    if (invite.canonical_business_match === 1 && !invite.business_type_id) {
      return NextResponse.json({ error: 'Matched canonical business is no longer available' }, { status: 409 });
    }
    if (invite.publish_consent !== 1) {
      return NextResponse.json({ error: 'Dealer has not consented to public publication' }, { status: 409 });
    }
    const applicant = await queryOne<{ id: string }>(
      'SELECT id FROM admin_users WHERE lower(email) = lower(?) LIMIT 1',
      [`vendor_${invite.authorized_phone}@autofyon.local`],
    );
    if (!applicant) {
      return NextResponse.json({ error: 'Applicant account was not found' }, { status: 409 });
    }

    if (invite.canonical_business_match === 1) {
      const businessTypeId = invite.business_type_id || invite.type_id || 'showroom';
      const businessName = invite.company_name || invite.business_name || '';
      const businessNameAr = invite.company_name_ar || undefined;
      const identityData = await canonicalVendorIdentityData(
        invite.business_custom_data,
        {
          id: invite.business_id,
          name: businessName,
          name_ar: businessNameAr,
          slug: invite.business_slug || undefined,
          type_id: businessTypeId,
          phone: invite.phone_consent === 1 ? `+${invite.authorized_phone}` : undefined,
          address: invite.address || undefined,
          city: invite.city || undefined,
        },
        ['main_agency', 'distributor', 'authorized_agent'].includes(businessTypeId),
      );
      if (invite.email_consent === 1 && invite.email) {
        identityData.sec_vendor_identity.email = invite.email;
      }

      const publicContact: Record<string, string> = {};
      if (invite.phone_consent === 1) publicContact.phone = `+${invite.authorized_phone}`;
      if (invite.whatsapp_consent === 1) publicContact.whatsapp = `+${invite.authorized_phone}`;
      if (invite.email_consent === 1 && invite.email) publicContact.email = invite.email;
      const dataPatch: Record<string, unknown> = { ...identityData };
      if (Object.keys(publicContact).length > 0) dataPatch.sec_auto_showroom = publicContact;

      statements.push({
        sql: `UPDATE businesses SET name = ?, name_ar = COALESCE(?, name_ar),
                custom_data = json_patch(COALESCE(custom_data, '{}'), ?), updated_at = ?
              WHERE id = ?`,
        params: [
          businessName,
          businessNameAr || null,
          JSON.stringify(dataPatch),
          now,
          invite.business_id,
        ],
      });
      statements.push({
        sql: `UPDATE autofyon_media_landings
                 SET display_name = COALESCE(NULLIF(?, ''), display_name),
                     tagline = COALESCE(NULLIF(?, ''), tagline),
                     description = COALESCE(NULLIF(?, ''), description),
                     phone = COALESCE(NULLIF(?, ''), phone),
                     whatsapp = COALESCE(NULLIF(?, ''), whatsapp),
                     updated_at = ?
               WHERE business_id = ?`,
        params: [
          invite.company_name || '',
          invite.tagline || '',
          invite.description || '',
          publicContact.phone || '',
          publicContact.whatsapp || '',
          now,
          invite.business_id,
        ],
      });
      statements.push({
        sql: `INSERT INTO business_app_licenses
                (id, business_id, application_id, status, starts_at, updated_by, updated_at)
              VALUES (?, ?, 'marketplace', 'active', ?, ?, ?)
              ON CONFLICT(business_id, application_id) DO UPDATE SET
                status = CASE WHEN business_app_licenses.status = 'requested'
                  THEN 'active' ELSE business_app_licenses.status END,
                starts_at = COALESCE(business_app_licenses.starts_at, excluded.starts_at),
                updated_by = excluded.updated_by,
                updated_at = excluded.updated_at`,
        params: [
          `app_${invite.business_id}_marketplace`,
          invite.business_id,
          now,
          auth.user.id,
          now,
        ],
      });
    } else {
      statements.push(
        {
          sql: `UPDATE businesses SET status = 'active', published = 1, updated_at = ?
                WHERE id = ? AND status = 'pending'`,
          params: [now, invite.business_id],
        },
        {
          sql: `UPDATE autofyon_media_landings SET published = 1, updated_at = ?
                WHERE business_id = ?`,
          params: [now, invite.business_id],
        },
        {
          sql: `UPDATE business_app_licenses SET status = 'active', starts_at = COALESCE(starts_at, ?),
                  updated_by = ?, updated_at = ?
                WHERE business_id = ? AND status = 'requested'`,
          params: [now, auth.user.id, now, invite.business_id],
        },
      );
    }
    statements.push(
      {
        sql: `UPDATE business_memberships SET status = 'active', updated_at = CURRENT_TIMESTAMP
              WHERE business_id = ? AND admin_user_id = ? AND status <> 'revoked'`,
        params: [invite.business_id, applicant.id],
      },
      {
        sql: `UPDATE vendor_registration_invites
                 SET status = 'approved', decided_at = ?, decision_note = ?, updated_at = CURRENT_TIMESTAMP
               WHERE id = ? AND status = 'submitted'`,
        params: [now, note, inviteId],
      },
    );
  } else if (action === 'request_changes' || action === 'reject') {
    if (invite.status !== 'submitted' || !invite.business_id) {
      return NextResponse.json({ error: 'Only submitted applications can be reviewed' }, { status: 409 });
    }
    const newStatus = action === 'request_changes' ? 'changes_requested' : 'rejected';
    if (invite.canonical_business_match !== 1) {
      statements.push(
        {
          sql: `UPDATE businesses SET status = 'pending', published = 0, updated_at = ? WHERE id = ?`,
          params: [now, invite.business_id],
        },
        {
          sql: `UPDATE business_memberships SET status = 'suspended', updated_at = CURRENT_TIMESTAMP
                WHERE business_id = ?`,
          params: [invite.business_id],
        },
        {
          sql: `UPDATE autofyon_media_landings SET published = 0, updated_at = ? WHERE business_id = ?`,
          params: [now, invite.business_id],
        },
        {
          sql: `UPDATE business_app_licenses SET status = 'suspended', updated_by = ?, updated_at = ?
                WHERE business_id = ? AND status IN ('requested', 'active')`,
          params: [auth.user.id, now, invite.business_id],
        },
      );
    }
    statements.push({
      sql: `UPDATE vendor_registration_invites
               SET status = ?, decided_at = ?, decision_note = ?, updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND status = 'submitted'`,
      params: [newStatus, now, note, inviteId],
    });
    if (action === 'reject') {
      statements.push({
        sql: `UPDATE vendor_prospects SET campaign_status = 'declined', updated_at = ?
              WHERE id = ?`,
        params: [now, invite.prospect_id],
      });
      statements.push({
        sql: `UPDATE vendor_referrals SET status = 'rejected', updated_at = CURRENT_TIMESTAMP
              WHERE prospect_id = ? AND status IN ('approved', 'invited')`,
        params: [invite.prospect_id],
      });
    }
  } else {
    if (!['invited', 'verified', 'changes_requested'].includes(invite.status)) {
      return NextResponse.json({ error: 'Only active invitations can be revoked' }, { status: 409 });
    }
    statements.push(
      {
        sql: `UPDATE vendor_registration_invites
                 SET status = 'revoked', decided_at = ?, decision_note = ?, updated_at = CURRENT_TIMESTAMP
               WHERE id = ?`,
        params: [now, note, inviteId],
      },
      { sql: 'DELETE FROM vendor_registration_otps WHERE invite_id = ?', params: [inviteId] },
    );
  }

  statements.push({
    sql: `INSERT INTO vendor_onboarding_audit (id, invite_id, actor_id, action, detail)
          VALUES (?, ?, ?, ?, ?)`,
    params: [
      auditId,
      inviteId,
      auth.user.id,
      action,
      note || (action === 'publish' ? 'Admin published the vendor page.' : action === 'unpublish' ? 'Admin unpublished the vendor page.' : ''),
    ],
  });
  await batch(statements);

  const publication = invite.business_id
    ? await queryOne<{ business_published: number | null; landing_published: number | null; landing_exists: number }>(
        `SELECT b.published AS business_published, l.published AS landing_published,
                CASE WHEN l.business_id IS NULL THEN 0 ELSE 1 END AS landing_exists
           FROM businesses b
      LEFT JOIN autofyon_media_landings l ON l.business_id = b.id
          WHERE b.id = ?`,
        [invite.business_id],
      )
    : null;
  const isPublic = publication?.business_published === 1 &&
    publication.landing_published === 1 &&
    publication.landing_exists === 1;

  return NextResponse.json({
    ok: true,
    inviteId,
    status: action === 'approve' || action === 'publish' || action === 'unpublish'
      ? 'approved'
      : action === 'reject' ? 'rejected' : action === 'request_changes' ? 'changes_requested' : 'revoked',
    published: publication ? isPublic : undefined,
    businessPublished: publication?.business_published ?? null,
    landingPublished: publication?.landing_published ?? null,
    landingExists: publication?.landing_exists ?? 0,
  });
}
