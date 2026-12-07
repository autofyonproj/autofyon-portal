/**
 * R2 media helper — image storage for gallery & carousel uploads (Cloudflare R2 binding).
 *
 * Isolation rule: nothing here touches MySQL/TiDB or the legacy marketplace.
 * The bucket is the `MEDIA` R2 binding declared in wrangler.jsonc, read the same
 * connectionless way as D1 (getCloudflareContext), so it works under Workers and
 * local dev (Miniflare). Objects are served back through GET /api/media/[...key].
 */
import { getCloudflareContext } from '@opennextjs/cloudflare';

// ── Minimal structural types (no @cloudflare/workers-types needed) ────────────
interface R2Uploaded { key: string; }
interface R2ObjectLike {
  body: ReadableStream | null;
  contentType?: string | null;
}
interface R2Bucket {
  put(key: string, value: ArrayBuffer | Uint8Array | string, options?: {
    httpMediaType?: string;
    contentType?: string;
  }): Promise<R2Uploaded | null>;
  get(key: string): Promise<R2ObjectLike | null>;
  delete(key: string): Promise<void>;
}

export type UploadScope =
  | 'portal-carousel'
  | 'business'
  | 'unit'
  | 'blog'
  | 'general';

export interface UploadFolderContext {
  scope?: UploadScope;
  businessId?: string;
  sectionId?: string;
  unitId?: string;
}

async function getBucket(): Promise<R2Bucket> {
  const { env } = await getCloudflareContext({ async: true });
  const bucket = (env as unknown as { MEDIA?: R2Bucket }).MEDIA;
  if (!bucket) throw new Error('R2 binding "MEDIA" is not available. Check wrangler.jsonc.');
  return bucket;
}

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

export function isAllowedImageType(mime: string): boolean {
  return Object.prototype.hasOwnProperty.call(ALLOWED_IMAGE_TYPES, mime);
}

function extensionFor(mime: string, fileName: string): string {
  if (ALLOWED_IMAGE_TYPES[mime]) return ALLOWED_IMAGE_TYPES[mime];
  // Fall back to a sanitized extension from the name; never allow traversal.
  const m = /\.([a-z0-9]+)$/i.exec(fileName || '');
  return m ? m[1].toLowerCase().slice(0, 5) : 'bin';
}

function cleanSegment(raw: string | undefined, fallback: string): string {
  const cleaned = (raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

/**
 * Automatically prepare the structured server storage key for an upload:
 *  - portal-carousel → portal/carousel/YYYY-MM/<name>-<uuid>.<ext>
 *  - blog            → blog/YYYY-MM/<name>-<uuid>.<ext>
 *  - unit            → businesses/<biz>/units/<unit>/<name>-<uuid>.<ext>
 *  - business        → businesses/<biz>/<section>/<name>-<uuid>.<ext>
 *  - general         → gallery/<name>-<uuid>.<ext>
 */
export function buildUploadKey(
  contentType: string,
  baseName: string,
  ctx: UploadFolderContext = {},
): { key: string; folder: string } {
  const clean = cleanSegment((baseName || 'image').replace(/\.[a-z0-9]+$/i, ''), 'image');
  const ext = extensionFor(contentType, baseName);
  const uuid = globalThis.crypto.randomUUID().slice(0, 8);
  const ym = new Date().toISOString().slice(0, 7); // YYYY-MM

  let folder = 'gallery';
  const scope = ctx.scope;
  if (scope === 'portal-carousel') {
    folder = `portal/carousel/${ym}`;
  } else if (scope === 'blog') {
    folder = `blog/${ym}`;
  } else if (scope === 'unit' || ctx.unitId) {
    const bizSeg = cleanSegment(ctx.businessId, 'shared');
    const unitSeg = cleanSegment(ctx.unitId, 'unit');
    folder = `businesses/${bizSeg}/units/${unitSeg}`;
  } else if (scope === 'business' || ctx.businessId) {
    const bizSeg = cleanSegment(ctx.businessId, 'shared');
    const secSeg = cleanSegment(ctx.sectionId, 'gallery');
    folder = `businesses/${bizSeg}/${secSeg}`;
  }

  return {
    folder,
    key: `${folder}/${clean}-${uuid}.${ext}`,
  };
}

/** Mime type for a stored key, used when the object carries no content type. */
function mimeFromKey(key: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(key);
  const ext = m ? m[1].toLowerCase() : '';
  const found = Object.entries(ALLOWED_IMAGE_TYPES).find(([, e]) => e === ext);
  return found ? found[0] : 'application/octet-stream';
}

/**
 * Store an image in R2 under its auto-prepared scoped path and return the key + folder.
 */
export async function putImage(
  data: ArrayBuffer,
  contentType: string,
  baseName: string,
  ctx: UploadFolderContext = {},
): Promise<{ key: string; folder: string }> {
  const { key, folder } = buildUploadKey(contentType, baseName, ctx);

  const bucket = await getBucket();
  // Both fields: Workers uses httpMediaType for the stored content type, while
  // local Miniflare only honours contentType.
  const res = await bucket.put(key, data, { httpMediaType: contentType, contentType });
  if (!res) throw new Error('R2 put failed');
  return { key, folder };
}

/** Read an image back out of R2 for streaming to the client. */
export async function getImage(key: string): Promise<{ stream: ReadableStream | null; contentType: string } | null> {
  const bucket = await getBucket();
  const obj = await bucket.get(key);
  if (!obj) return null;
  return {
    stream: obj.body ?? null,
    contentType: obj.contentType || mimeFromKey(key),
  };
}

export async function deleteImage(key: string): Promise<void> {
  if (!key || key.includes('..') || key.includes('//')) return;
  const bucket = await getBucket();
  await bucket.delete(key);
}

/** Extract R2 key if URL points to /api/media/<key> */
export function keyFromMediaUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  if (!url.startsWith('/api/media/')) return null;
  const key = url.slice('/api/media/'.length).replace(/^\/+/, '');
  if (!key || key.includes('..') || key.includes('//')) return null;
  return key;
}

/** Best-effort delete for an R2-backed /api/media/... URL. */
export async function deleteMediaByUrl(url: string | null | undefined): Promise<void> {
  const key = keyFromMediaUrl(url);
  if (!key) return;
  try {
    await deleteImage(key);
  } catch {
    // non-fatal when R2 binding unavailable or object already deleted
  }
}

/** Public path that GET /api/media/[...key] serves this key from. */
export function mediaUrl(key: string): string {
  return `/api/media/${key}`;
}
