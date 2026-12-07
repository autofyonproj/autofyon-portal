import { NextRequest, NextResponse } from 'next/server';
import { requirePlatformAdmin } from '@/lib/admin-auth';
import { batch, execute, purgePublicCachePrefix, query, queryOne } from '@/lib/db';
import { readingTime, slugify } from '@/lib/global-blog';


interface PostInput {
  id?: string;
  title?: string;
  title_ar?: string;
  slug?: string;
  excerpt?: string;
  excerpt_ar?: string;
  content?: string;
  content_ar?: string;
  featured_image_url?: string;
  featured_image_alt?: string;
  featured_image_alt_ar?: string;
  image_credit?: string;
  image_license?: string;
  source_name?: string;
  source_name_ar?: string;
  source_url?: string;
  source_published_at?: string | null;
  verified_at?: string | null;
  key_takeaways?: string;
  key_takeaways_ar?: string;
  carousel_order?: unknown;
  author_name?: string;
  category?: string;
  category_ar?: string;
  tags?: string;
  status?: string;
  published_at?: string | null;
  seo_title?: string;
  seo_title_ar?: string;
  seo_description?: string;
  seo_description_ar?: string;
  meta_keywords?: string;
  business_target_ids?: unknown;
  featured_in_home_carousel?: unknown;
  article_detail_url?: string;
  article_detail_url_ar?: string;
}

const text = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

function imageUrl(value: unknown): string | null {
  const raw = text(value, 500);
  if (!raw) return null;
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function sourceUrl(value: unknown): string | null {
  const raw = text(value, 2048);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function normalizedOptionalDate(value: unknown): string | null {
  const raw = text(value, 64);
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isFinite(date.valueOf()) ? date.toISOString() : null;
}

function validOptionalDate(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return true;
  return typeof value === 'string' && normalizedOptionalDate(value) !== null;
}

function normalizedCarouselOrder(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return 0;
  const order = typeof value === 'number' ? value : Number(value);
  return Number.isInteger(order) && order >= 0 && order <= 1000 ? order : null;
}

function validTakeaways(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value !== 'string' || value.length > 4000) return false;
  return value.split(/\r?\n/).filter((line) => line.trim()).length <= 6;
}

function internalArticleUrl(value: unknown): string | null {
  const raw = text(value, 1000);
  if (!raw) return null;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\') || /[\u0000-\u001f]/.test(raw)) return null;
  try {
    const url = new URL(raw, 'https://autofyon.com');
    return url.origin === 'https://autofyon.com' ? `${url.pathname}${url.search}${url.hash}` : null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const auth = await requirePlatformAdmin(req);
  if (auth instanceof Response) return auth;

  const [posts, categories, tags, settings, vehicleTargets, postTargets] = await Promise.all([
    query<{ id: string; [key: string]: unknown }>(`SELECT p.*, c.name AS category, c.name_ar AS category_ar
             FROM global_blog_posts p
             LEFT JOIN global_blog_categories c ON c.id = p.category_id
            ORDER BY p.updated_at DESC LIMIT 200`),
    query<{ id: string; slug: string; name: string; name_ar: string | null }>('SELECT id, slug, name, name_ar FROM global_blog_categories ORDER BY sort_order, name'),
    query<{ name: string }>('SELECT t.name FROM global_blog_tags t ORDER BY t.name'),
    queryOne<{ widgets: string }>('SELECT widgets FROM global_blog_settings WHERE id = 1'),
    query<{
      id: string; slug: string; name: string; name_ar: string | null; type_id: string;
      parent_name: string | null; parent_name_ar: string | null;
    }>(
      `SELECT b.id, b.slug, b.name, b.name_ar, b.type_id,
              parent.name AS parent_name, parent.name_ar AS parent_name_ar
         FROM businesses b
         LEFT JOIN businesses parent ON parent.id = b.parent_business_id
        WHERE b.type_id IN (
          'vehicle_brand', 'vehicle_model', 'vehicle_trim',
          'main_agency', 'distributor', 'showroom', 'agent_broker', 'used_car_dealer'
        )
          AND b.published = 1 AND b.status = 'active'
        ORDER BY COALESCE(parent.name, b.name), b.name`,
    ),
    query<{ post_id: string; business_id: string }>(
      'SELECT post_id, business_id FROM global_blog_post_business_targets',
    ),
  ]);
  const postTags = await query<{ post_id: string; name: string }>(
    `SELECT pt.post_id, t.name
       FROM global_blog_post_tags pt
       JOIN global_blog_tags t ON t.id = pt.tag_id
      ORDER BY t.name`,
  );
  const tagsByPost = new Map<string, string[]>();
  for (const tag of postTags) {
    const values = tagsByPost.get(tag.post_id) ?? [];
    values.push(tag.name);
    tagsByPost.set(tag.post_id, values);
  }
  const targetsByPost = new Map<string, string[]>();
  for (const target of postTargets) {
    const values = targetsByPost.get(target.post_id) ?? [];
    values.push(target.business_id);
    targetsByPost.set(target.post_id, values);
  }
  const parsedWidgets = (() => {
    try {
      const raw = JSON.parse(settings?.widgets ?? '["carousel","search","recent","categories","tags"]');
      if (Array.isArray(raw)) return raw as string[];
      if (raw && typeof raw === 'object' && Array.isArray((raw as { widgets?: unknown }).widgets)) {
        return (raw as { widgets: string[] }).widgets;
      }
      return ['carousel', 'search', 'recent', 'categories', 'tags'];
    } catch {
      return ['carousel', 'search', 'recent', 'categories', 'tags'];
    }
  })();
  return NextResponse.json({
    posts: posts.map((post) => ({
      ...post,
      tags: tagsByPost.get(post.id) ?? [],
      business_target_ids: targetsByPost.get(post.id) ?? [],
    })),
    categories,
    tags,
    widgets: parsedWidgets,
    businessTargets: vehicleTargets,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requirePlatformAdmin(req);
  if (auth instanceof Response) return auth;
  let body: PostInput;
  try { body = await req.json() as PostInput; } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Invalid post payload.' }, { status: 400 });

  const title = text(body.title, 255);
  const titleAr = text(body.title_ar, 255);
  if (!title && !titleAr) return NextResponse.json({ error: 'Enter a title in at least one language.' }, { status: 400 });
  const slug = slugify(text(body.slug, 120) || title || titleAr);
  if (!slug) return NextResponse.json({ error: 'The title must produce a URL-safe slug.' }, { status: 400 });
  if (!['draft', 'published', 'scheduled'].includes(body.status ?? 'draft')) {
    return NextResponse.json({ error: 'Status must be draft, published, or scheduled.' }, { status: 400 });
  }
  if ((body.status === 'scheduled' && !body.published_at) || (body.published_at && !Number.isFinite(new Date(body.published_at).valueOf()))) {
    return NextResponse.json({ error: 'Scheduled posts need a valid publish date and time.' }, { status: 400 });
  }
  if (body.status === 'published' && body.published_at && new Date(body.published_at).valueOf() > Date.now()) {
    return NextResponse.json({ error: 'Use scheduled status for a future publish time.' }, { status: 400 });
  }
  if (body.featured_in_home_carousel !== undefined &&
    body.featured_in_home_carousel !== 0 && body.featured_in_home_carousel !== 1 &&
    body.featured_in_home_carousel !== false && body.featured_in_home_carousel !== true) {
    return NextResponse.json({ error: 'Homepage carousel selection must be true or false.' }, { status: 400 });
  }
  const businessTargetIds = await normalizeBusinessTargetIds(body.business_target_ids ?? []);
  if (!businessTargetIds) {
    return NextResponse.json({ error: 'Choose only active published vehicle or dealer pages.' }, { status: 400 });
  }
  const featuredInHomeCarousel = body.featured_in_home_carousel === true || body.featured_in_home_carousel === 1 ? 1 : 0;
  const carouselOrder = normalizedCarouselOrder(body.carousel_order);
  if (carouselOrder === null) {
    return NextResponse.json({ error: 'Carousel priority must be a whole number between 0 and 1000.' }, { status: 400 });
  }
  if (text(body.featured_image_url, 500) && !imageUrl(body.featured_image_url)) {
    return NextResponse.json({ error: 'Featured images must use an HTTPS URL or a local path.' }, { status: 400 });
  }
  if (text(body.source_url, 2048) && !sourceUrl(body.source_url)) {
    return NextResponse.json({ error: 'Source links must use HTTPS.' }, { status: 400 });
  }
  if (!validOptionalDate(body.source_published_at) || !validOptionalDate(body.verified_at)) {
    return NextResponse.json({ error: 'Source and verification dates must be valid dates.' }, { status: 400 });
  }
  if (!validTakeaways(body.key_takeaways) || !validTakeaways(body.key_takeaways_ar)) {
    return NextResponse.json({ error: 'Each language may have at most six takeaways, up to 4000 characters.' }, { status: 400 });
  }
  if ((text(body.article_detail_url, 1000) && !internalArticleUrl(body.article_detail_url)) ||
    (text(body.article_detail_url_ar, 1000) && !internalArticleUrl(body.article_detail_url_ar))) {
    return NextResponse.json({ error: 'Article detail links must be paths on this site.' }, { status: 400 });
  }
  const duplicate = await queryOne('SELECT id FROM global_blog_posts WHERE slug = ?', [slug]);
  if (duplicate) return NextResponse.json({ error: 'That post URL is already in use.' }, { status: 409 });

  const id = `post_${globalThis.crypto.randomUUID()}`;
  const categoryId = await upsertCategory(body.category, body.category_ar);
  const tagIds = await upsertTags(body.tags);
  const content = text(body.content, 500_000);
  const contentAr = text(body.content_ar, 500_000);
  const publishedAt = normalizeDate(body.published_at, body.status ?? 'draft');

  await batch([
    {
      sql: `INSERT INTO global_blog_posts
        (id, slug, title, title_ar, excerpt, excerpt_ar, content, content_ar,
         featured_image_url, featured_image_alt, featured_image_alt_ar, image_credit, image_license,
         source_name, source_name_ar, source_url, source_published_at, verified_at,
         key_takeaways, key_takeaways_ar, carousel_order, author_name, category_id, status, published_at,
         seo_title, seo_title_ar, seo_description, seo_description_ar, meta_keywords, reading_time,
         featured_in_home_carousel, article_detail_url, article_detail_url_ar)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)` ,
      params: postValues(body, { id, slug, title, titleAr, content, contentAr, categoryId, publishedAt, featuredInHomeCarousel, carouselOrder }),
    },
    ...tagIds.map((tagId) => ({
      sql: 'INSERT OR IGNORE INTO global_blog_post_tags (post_id, tag_id) VALUES (?, ?)',
      params: [id, tagId],
    })),
    ...businessTargetIds.map((businessId) => ({
      sql: 'INSERT INTO global_blog_post_business_targets (post_id, business_id) VALUES (?, ?)',
      params: [id, businessId],
    })),
  ]);
  purgePublicCachePrefix('blog:');
  purgePublicCachePrefix('home:auto-news:');
  return NextResponse.json({ ok: true, id, slug }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePlatformAdmin(req);
  if (auth instanceof Response) return auth;
  let body: PostInput;
  try { body = await req.json() as PostInput; } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Invalid post payload.' }, { status: 400 });
  if (!body.id) return NextResponse.json({ error: 'Post id is required.' }, { status: 400 });
  const existing = await queryOne<{
    id: string;
    featured_in_home_carousel: number;
    carousel_order: number;
    article_detail_url: string | null;
    article_detail_url_ar: string | null;
  }>(
    'SELECT id, featured_in_home_carousel, carousel_order, article_detail_url, article_detail_url_ar FROM global_blog_posts WHERE id = ?',
    [body.id],
  );
  if (!existing) return NextResponse.json({ error: 'Post not found.' }, { status: 404 });

  const title = text(body.title, 255);
  const titleAr = text(body.title_ar, 255);
  if (!title && !titleAr) return NextResponse.json({ error: 'Enter a title in at least one language.' }, { status: 400 });
  const slug = slugify(text(body.slug, 120) || title || titleAr);
  if (!slug) return NextResponse.json({ error: 'The title must produce a URL-safe slug.' }, { status: 400 });
  if (!['draft', 'published', 'scheduled'].includes(body.status ?? 'draft')) {
    return NextResponse.json({ error: 'Status must be draft, published, or scheduled.' }, { status: 400 });
  }
  if ((body.status === 'scheduled' && !body.published_at) || (body.published_at && !Number.isFinite(new Date(body.published_at).valueOf()))) {
    return NextResponse.json({ error: 'Scheduled posts need a valid publish date and time.' }, { status: 400 });
  }
  if (body.status === 'published' && body.published_at && new Date(body.published_at).valueOf() > Date.now()) {
    return NextResponse.json({ error: 'Use scheduled status for a future publish time.' }, { status: 400 });
  }
  if (body.featured_in_home_carousel !== undefined &&
    body.featured_in_home_carousel !== 0 && body.featured_in_home_carousel !== 1 &&
    body.featured_in_home_carousel !== false && body.featured_in_home_carousel !== true) {
    return NextResponse.json({ error: 'Homepage carousel selection must be true or false.' }, { status: 400 });
  }
  const businessTargetIds = body.business_target_ids === undefined
    ? null
    : await normalizeBusinessTargetIds(body.business_target_ids);
  if (businessTargetIds === null && body.business_target_ids !== undefined) {
    return NextResponse.json({ error: 'Choose only active published vehicle or dealer pages.' }, { status: 400 });
  }
  const featuredInHomeCarousel = body.featured_in_home_carousel === undefined
    ? existing.featured_in_home_carousel
    : body.featured_in_home_carousel === true || body.featured_in_home_carousel === 1 ? 1 : 0;
  const carouselOrder = body.carousel_order === undefined
    ? existing.carousel_order
    : normalizedCarouselOrder(body.carousel_order);
  if (carouselOrder === null) {
    return NextResponse.json({ error: 'Carousel priority must be a whole number between 0 and 1000.' }, { status: 400 });
  }
  const articleDetailUrl = body.article_detail_url === undefined
    ? existing.article_detail_url
    : internalArticleUrl(body.article_detail_url);
  const articleDetailUrlAr = body.article_detail_url_ar === undefined
    ? existing.article_detail_url_ar
    : internalArticleUrl(body.article_detail_url_ar);
  if (text(body.featured_image_url, 500) && !imageUrl(body.featured_image_url)) {
    return NextResponse.json({ error: 'Featured images must use an HTTPS URL or a local path.' }, { status: 400 });
  }
  if (text(body.source_url, 2048) && !sourceUrl(body.source_url)) {
    return NextResponse.json({ error: 'Source links must use HTTPS.' }, { status: 400 });
  }
  if (!validOptionalDate(body.source_published_at) || !validOptionalDate(body.verified_at)) {
    return NextResponse.json({ error: 'Source and verification dates must be valid dates.' }, { status: 400 });
  }
  if (!validTakeaways(body.key_takeaways) || !validTakeaways(body.key_takeaways_ar)) {
    return NextResponse.json({ error: 'Each language may have at most six takeaways, up to 4000 characters.' }, { status: 400 });
  }
  if ((text(body.article_detail_url, 1000) && !internalArticleUrl(body.article_detail_url)) ||
    (text(body.article_detail_url_ar, 1000) && !internalArticleUrl(body.article_detail_url_ar))) {
    return NextResponse.json({ error: 'Article detail links must be paths on this site.' }, { status: 400 });
  }
  const duplicate = await queryOne<{ id: string }>('SELECT id FROM global_blog_posts WHERE slug = ? AND id <> ?', [slug, body.id]);
  if (duplicate) return NextResponse.json({ error: 'That post URL is already in use.' }, { status: 409 });

  const categoryId = await upsertCategory(body.category, body.category_ar);
  const tagIds = await upsertTags(body.tags);
  const content = text(body.content, 500_000);
  const contentAr = text(body.content_ar, 500_000);
  const publishedAt = normalizeDate(body.published_at, body.status ?? 'draft');

  await batch([
    {
      sql: `UPDATE global_blog_posts SET
        slug = ?, title = ?, title_ar = ?, excerpt = ?, excerpt_ar = ?, content = ?, content_ar = ?,
        featured_image_url = ?, featured_image_alt = ?, featured_image_alt_ar = ?, image_credit = ?, image_license = ?,
        source_name = ?, source_name_ar = ?, source_url = ?, source_published_at = ?, verified_at = ?,
        key_takeaways = ?, key_takeaways_ar = ?, carousel_order = ?,
        author_name = ?, category_id = ?, status = ?, published_at = ?,
        seo_title = ?, seo_title_ar = ?, seo_description = ?, seo_description_ar = ?, meta_keywords = ?,
        reading_time = ?, featured_in_home_carousel = ?, article_detail_url = ?, article_detail_url_ar = ?,
        updated_at = CURRENT_TIMESTAMP
        WHERE id = ?`,
      params: [
        slug, title, titleAr, text(body.excerpt, 500), text(body.excerpt_ar, 500),
        content, contentAr, imageUrl(body.featured_image_url),
        text(body.featured_image_alt, 255), text(body.featured_image_alt_ar, 255),
        text(body.image_credit, 200), text(body.image_license, 120),
        text(body.source_name, 160), text(body.source_name_ar, 160), sourceUrl(body.source_url),
        normalizedOptionalDate(body.source_published_at), normalizedOptionalDate(body.verified_at),
        text(body.key_takeaways, 4000), text(body.key_takeaways_ar, 4000), carouselOrder,
        text(body.author_name, 120),
        categoryId, body.status ?? 'draft', publishedAt, text(body.seo_title, 255),
        text(body.seo_title_ar, 255), text(body.seo_description, 500),
        text(body.seo_description_ar, 500), text(body.meta_keywords, 500),
        readingTime(`${content} ${contentAr}`), featuredInHomeCarousel,
        articleDetailUrl, articleDetailUrlAr, body.id,
      ],
    },
    { sql: 'DELETE FROM global_blog_post_tags WHERE post_id = ?', params: [body.id] },
    ...tagIds.map((tagId) => ({
      sql: 'INSERT OR IGNORE INTO global_blog_post_tags (post_id, tag_id) VALUES (?, ?)',
      params: [body.id, tagId],
    })),
    ...(businessTargetIds === null ? [] : [
      { sql: 'DELETE FROM global_blog_post_business_targets WHERE post_id = ?', params: [body.id] },
      ...businessTargetIds.map((businessId) => ({
        sql: 'INSERT INTO global_blog_post_business_targets (post_id, business_id) VALUES (?, ?)',
        params: [body.id, businessId],
      })),
    ]),
  ]);
  purgePublicCachePrefix('blog:');
  purgePublicCachePrefix('home:auto-news:');
  return NextResponse.json({ ok: true, slug });
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePlatformAdmin(req);
  if (auth instanceof Response) return auth;
  let body: { id?: string };
  try { body = await req.json() as { id?: string }; } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ error: 'Post id is required.' }, { status: 400 });
  const result = await execute('DELETE FROM global_blog_posts WHERE id = ?', [body.id]);
  if (!result.changes) return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
  purgePublicCachePrefix('blog:');
  purgePublicCachePrefix('home:auto-news:');
  return NextResponse.json({ ok: true });
}

function postValues(
  body: PostInput,
  values: {
    id: string; slug: string; title: string; titleAr: string; content: string; contentAr: string;
    categoryId: string | null; publishedAt: string | null; featuredInHomeCarousel: number; carouselOrder: number;
  },
): unknown[] {
  return [
    values.id, values.slug, values.title, values.titleAr,
    text(body.excerpt, 500), text(body.excerpt_ar, 500), values.content, values.contentAr,
    imageUrl(body.featured_image_url),
    text(body.featured_image_alt, 255), text(body.featured_image_alt_ar, 255),
    text(body.image_credit, 200), text(body.image_license, 120),
    text(body.source_name, 160), text(body.source_name_ar, 160), sourceUrl(body.source_url),
    normalizedOptionalDate(body.source_published_at), normalizedOptionalDate(body.verified_at),
    text(body.key_takeaways, 4000), text(body.key_takeaways_ar, 4000), values.carouselOrder,
    text(body.author_name, 120), values.categoryId,
    body.status ?? 'draft', values.publishedAt, text(body.seo_title, 255),
    text(body.seo_title_ar, 255), text(body.seo_description, 500),
    text(body.seo_description_ar, 500), text(body.meta_keywords, 500),
    readingTime(`${values.content} ${values.contentAr}`),
    values.featuredInHomeCarousel,
    internalArticleUrl(body.article_detail_url),
    internalArticleUrl(body.article_detail_url_ar),
  ];
}

function normalizeDate(value: string | null | undefined, status: string): string | null {
  if (status === 'draft') {
    const date = value ? new Date(value) : null;
    return date && Number.isFinite(date.valueOf()) ? date.toISOString() : null;
  }
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.valueOf()) ? null : date.toISOString();
}

async function upsertCategory(nameValue: unknown, nameArValue: unknown): Promise<string | null> {
  const name = text(nameValue, 100);
  const nameAr = text(nameArValue, 100);
  if (!name && !nameAr) return null;
  const slug = slugify(name || nameAr) || `category-${globalThis.crypto.randomUUID().slice(0, 8)}`;
  const id = `cat_${slug}`;
  await execute(
    `INSERT INTO global_blog_categories (id, slug, name, name_ar)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(slug) DO UPDATE SET name = excluded.name, name_ar = excluded.name_ar`,
    [id, slug, name || nameAr, nameAr || null],
  );
  const row = await queryOne<{ id: string }>('SELECT id FROM global_blog_categories WHERE slug = ?', [slug]);
  return row?.id ?? null;
}

async function upsertTags(raw: unknown): Promise<string[]> {
  const names = [...new Set(text(raw, 1000).split(',').map((name) => name.trim()).filter(Boolean))].slice(0, 12);
  const ids: string[] = [];
  for (const name of names) {
    const slug = slugify(name) || `tag-${globalThis.crypto.randomUUID().slice(0, 8)}`;
    const id = `tag_${slug}`;
    await execute(
      'INSERT OR IGNORE INTO global_blog_tags (id, slug, name) VALUES (?, ?, ?)',
      [id, slug, name.slice(0, 60)],
    );
    const row = await queryOne<{ id: string }>('SELECT id FROM global_blog_tags WHERE slug = ?', [slug]);
    if (row) ids.push(row.id);
  }
  return ids;
}

async function normalizeBusinessTargetIds(value: unknown): Promise<string[] | null> {
  if (!Array.isArray(value) || value.length > 50 ||
    value.some((id) => typeof id !== 'string' || !id.trim())) return null;
  const ids = [...new Set((value as string[]).map((id) => id.trim()))];
  if (!ids.length) return [];
  const valid = await query<{ id: string }>(
    `SELECT id FROM businesses
      WHERE id IN (${ids.map(() => '?').join(',')})
        AND type_id IN (
          'vehicle_brand', 'vehicle_model', 'vehicle_trim',
          'main_agency', 'distributor', 'showroom', 'agent_broker', 'used_car_dealer'
        )
        AND published = 1 AND status = 'active'`,
    ids,
  );
  return valid.length === ids.length ? ids : null;
}
