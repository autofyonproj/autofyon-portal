import { NextResponse } from 'next/server';
import { refreshMarketBriefing } from '@/lib/market-briefing';

export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error('Market briefing refresh is unavailable: CRON_SECRET is not configured.');
    return NextResponse.json({ error: 'Scheduled publishing is not configured.' }, { status: 503 });
  }
  if (request.headers.get('x-cron-secret') !== secret) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    return NextResponse.json(await refreshMarketBriefing());
  } catch (error) {
    console.error('Market briefing refresh failed:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Market briefing refresh failed.' },
      { status: 500 },
    );
  }
}
