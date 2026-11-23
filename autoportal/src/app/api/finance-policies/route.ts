import { NextResponse } from 'next/server';
import { loadFinancePolicies } from '@/lib/finance-policies';

// Cloudflare Workers: no edge runtime declaration needed

export async function GET() {
  try {
    const policies = await loadFinancePolicies();
    return NextResponse.json({
      ok: true,
      policies,
    });
  } catch (error) {
    console.error('Error fetching finance policies:', error);
    return NextResponse.json({ ok: false, error: 'Failed to fetch finance policies' }, { status: 500 });
  }
}
