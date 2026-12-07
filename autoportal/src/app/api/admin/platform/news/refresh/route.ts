import { NextRequest, NextResponse } from 'next/server';
import { requirePlatformAdmin } from '@/lib/admin-auth';
import { execute } from '@/lib/db';
import {
  buildLiveAutomatedNews,
  listScheduledNewsQueue,
  runAutomatedNewsRefresh,
} from '@/lib/auto-news';
import { loadPortalPageState } from '@/lib/portal-site';

export async function GET(req: NextRequest) {
  const auth = await requirePlatformAdmin(req);
  if (auth instanceof Response) return auth;

  const locale = req.nextUrl.searchParams.get('locale') === 'en' ? 'en' : 'ar';
  const state = await loadPortalPageState();
  const [live, scheduledQueue] = await Promise.all([
    buildLiveAutomatedNews(locale, state.draft.autoNewsSettings),
    listScheduledNewsQueue(),
  ]);

  return NextResponse.json({
    settings: state.draft.autoNewsSettings,
    scheduledQueue,
    ...live,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requirePlatformAdmin(req);
  if (auth instanceof Response) return auth;

  let forceBriefing = true;
  try {
    const body = (await req.json()) as { forceBriefing?: boolean };
    if (typeof body.forceBriefing === 'boolean') forceBriefing = body.forceBriefing;
  } catch {
    // empty body defaults to forceBriefing: true
  }

  const summary = await runAutomatedNewsRefresh({ forceBriefing });
  const state = await loadPortalPageState();
  const [live, scheduledQueue] = await Promise.all([
    buildLiveAutomatedNews('ar', state.draft.autoNewsSettings),
    listScheduledNewsQueue(),
  ]);

  return NextResponse.json({
    ok: true,
    ...summary,
    settings: state.draft.autoNewsSettings,
    scheduledQueue,
    ...live,
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePlatformAdmin(req);
  if (auth instanceof Response) return auth;

  let body: {
    id?: string;
    status?: 'draft' | 'scheduled' | 'published';
    published_at?: string | null;
    featured_image_url?: string | null;
    featured_in_home_carousel?: boolean;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

  const sets: string[] = [];
  const params: unknown[] = [];
  if (body.status === 'draft' || body.status === 'scheduled' || body.status === 'published') {
    sets.push('status = ?');
    params.push(body.status);
    if (body.status === 'published' && body.published_at === undefined) {
      sets.push('published_at = COALESCE(published_at, CURRENT_TIMESTAMP)');
    }
  }
  if (body.published_at !== undefined) {
    sets.push('published_at = ?');
    params.push(body.published_at);
  }
  if (body.featured_image_url !== undefined) {
    sets.push('featured_image_url = ?');
    params.push(body.featured_image_url);
  }
  if (typeof body.featured_in_home_carousel === 'boolean') {
    sets.push('featured_in_home_carousel = ?');
    params.push(body.featured_in_home_carousel ? 1 : 0);
  }
  if (!sets.length) {
    return NextResponse.json({ error: 'no updates provided' }, { status: 400 });
  }
  sets.push('updated_at = CURRENT_TIMESTAMP');
  params.push(body.id);

  await execute(`UPDATE global_blog_posts SET ${sets.join(', ')} WHERE id = ?`, params);
  const scheduledQueue = await listScheduledNewsQueue();
  return NextResponse.json({ ok: true, scheduledQueue });
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePlatformAdmin(req);
  if (auth instanceof Response) return auth;

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

  await execute('DELETE FROM global_blog_posts WHERE id = ?', [id]);
  const scheduledQueue = await listScheduledNewsQueue();
  return NextResponse.json({ ok: true, scheduledQueue });
}
