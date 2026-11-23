import { NextRequest, NextResponse } from 'next/server';
import { requirePlatformAdmin } from '@/lib/admin-auth';
import {
  loadFinancePolicies,
  saveFinancePolicies,
  resetFinancePoliciesToDefault,
  type FinancePolicy,
} from '@/lib/finance-policies';

// Cloudflare Workers: no edge runtime declaration needed

export async function GET(req: NextRequest) {
  const auth = await requirePlatformAdmin(req);
  if (auth instanceof Response) return auth;

  try {
    const policies = await loadFinancePolicies();
    return NextResponse.json({ ok: true, policies });
  } catch (error) {
    console.error('Failed to load admin finance policies:', error);
    return NextResponse.json({ ok: false, error: 'Database query failed' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requirePlatformAdmin(req);
  if (auth instanceof Response) return auth;

  try {
    const body = (await req.json()) as {
      action?: 'save' | 'reset';
      policies?: FinancePolicy[];
    };

    if (body.action === 'reset') {
      const reset = await resetFinancePoliciesToDefault();
      return NextResponse.json({ ok: true, policies: reset, message: 'Reset to default policies successfully' });
    }

    if (!Array.isArray(body.policies)) {
      return NextResponse.json({ ok: false, error: 'Policies array is required' }, { status: 400 });
    }

    // Validate policies basic schema
    for (const p of body.policies) {
      if (!p.id || !p.name?.ar || !p.name?.en || typeof p.annualFlatRate !== 'number') {
        return NextResponse.json({ ok: false, error: `Invalid policy structure for ID: ${p.id}` }, { status: 400 });
      }
    }

    const saved = await saveFinancePolicies(body.policies);
    return NextResponse.json({ ok: true, policies: saved, message: 'Policies updated successfully' });
  } catch (error) {
    console.error('Failed to save finance policies:', error);
    return NextResponse.json({ ok: false, error: 'Failed to save policies' }, { status: 500 });
  }
}
