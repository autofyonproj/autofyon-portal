/**
 * autoportal data access — thin wrapper over a Cloudflare D1 (SQLite) binding.
 *
 * Isolation rule: this file NEVER touches MySQL/mysql2/TiDB. The only database
 * is the D1 binding `DB` declared in wrangler.jsonc. Bindings are read from the
 * OpenNext Cloudflare context, which works both in production (Workers) and in
 * local dev (via initOpenNextCloudflareForDev + Miniflare).
 *
 * D1 placeholders use `?` and values are passed positionally to .bind(...).
 */
import { getCloudflareContext } from '@opennextjs/cloudflare';

// ── Minimal structural types for the D1 binding (no @cloudflare/workers-types) ─
export interface D1Meta {
  changes?: number;
  last_row_id?: number;
  duration?: number;
  rows_read?: number;
  rows_written?: number;
}
interface D1ResultSet<T> {
  results: T[];
  success: boolean;
  meta: D1Meta;
}
interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = unknown>(): Promise<D1ResultSet<T>>;
  first<T = unknown>(col?: string): Promise<T | null>;
  run<T = unknown>(): Promise<D1ResultSet<T>>;
}
interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1ResultSet<T>[]>;
}

interface WorkerDefaultCache {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
  delete?(request: Request): Promise<boolean>;
}

interface IsolateCacheEntry {
  expiresAt: number;
  staleUntil: number;
  value: unknown;
}

const MAX_ISOLATE_CACHE_ENTRIES = 160;
const isolateCacheStore = new Map<string, IsolateCacheEntry>();
const inflightPublicReads = new Map<string, Promise<unknown>>();

function setIsolateEntry(key: string, value: unknown, ttlSeconds: number): void {
  const now = Date.now();
  const ttlMs = Math.max(1, Math.trunc(ttlSeconds)) * 1000;
  if (isolateCacheStore.has(key)) {
    isolateCacheStore.delete(key);
  }
  while (isolateCacheStore.size >= MAX_ISOLATE_CACHE_ENTRIES) {
    const oldestKey = isolateCacheStore.keys().next().value;
    if (!oldestKey) break;
    isolateCacheStore.delete(oldestKey);
  }
  isolateCacheStore.set(key, {
    expiresAt: now + ttlMs,
    staleUntil: now + 7 * 24 * 60 * 60 * 1000,
    value,
  });
}

/**
 * Invalidate matching in-memory isolate cache entries (and edge Cache API keys)
 * when admin mutations update portal pages, cars, vendors, news, or blog items.
 */
export async function purgePublicCacheKeys(keys: string[]): Promise<void> {
  for (const key of keys) {
    isolateCacheStore.delete(key);
  }
  const cache = (globalThis as typeof globalThis & {
    caches?: { default?: WorkerDefaultCache };
  }).caches?.default;
  const subtle = globalThis.crypto?.subtle;
  if (!cache || !subtle || !cache.delete) return;
  await Promise.allSettled(
    keys.map(async (key) => {
      const digest = await subtle.digest('SHA-256', new TextEncoder().encode(key));
      const digestHex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
      await cache.delete?.(new Request(`https://autofyon-public-cache.invalid/fresh/${digestHex}`));
    }),
  );
}

/** Purge all isolate-cached entries sharing a prefix (e.g. `minisite:`). */
export function purgePublicCachePrefix(prefix: string): void {
  for (const key of isolateCacheStore.keys()) {
    if (key.startsWith(prefix)) {
      isolateCacheStore.delete(key);
    }
  }
}

export interface ExecResult {
  changes: number;
  lastRowId: number;
}

/**
 * Cache successful public read results in both the per-isolate bounded memory
 * cache (fast, works across `*.workers.dev` and Node dev) and Cloudflare's
 * edge Cache API (shared across requests in a POP on custom domains).
 *
 * The cache is intentionally opt-in; callers must never use it for private or
 * admin data. Cache failures are logged and do not prevent the source read.
 */
export async function cachePublicRead<T>(
  key: string,
  ttlSeconds: number,
  load: () => Promise<T>,
): Promise<T> {
  const now = Date.now();
  const isolateHit = isolateCacheStore.get(key);
  if (isolateHit && isolateHit.expiresAt > now) {
    // Refresh insertion order for LRU behavior
    isolateCacheStore.delete(key);
    isolateCacheStore.set(key, isolateHit);
    return isolateHit.value as T;
  }

  const pending = inflightPublicReads.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const run = (async (): Promise<T> => {
    const cache = (globalThis as typeof globalThis & {
      caches?: { default?: WorkerDefaultCache };
    }).caches?.default;
    const subtle = globalThis.crypto?.subtle;
    let freshKey: Request | null = null;
    let staleKey: Request | null = null;
    let stale: Response | undefined;

    if (cache && subtle) {
      const digest = await subtle.digest('SHA-256', new TextEncoder().encode(key));
      const digestHex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
      freshKey = new Request(`https://autofyon-public-cache.invalid/fresh/${digestHex}`);
      staleKey = new Request(`https://autofyon-public-cache.invalid/stale/${digestHex}`);

      try {
        const cached = await cache.match(freshKey);
        if (cached) {
          const parsed = (await cached.json()) as T;
          setIsolateEntry(key, parsed, ttlSeconds);
          return parsed;
        }
      } catch (error) {
        console.error('Public edge cache read failed:', error);
      }
    }

    let value: T;
    try {
      value = await load();
    } catch (error) {
      if (isolateHit && isolateHit.staleUntil > Date.now()) {
        console.warn('Serving in-memory stale public data after source read failed:', error);
        return isolateHit.value as T;
      }
      if (cache && staleKey) {
        try {
          stale = await cache.match(staleKey);
          if (stale) {
            console.warn('Serving edge stale public data after source read failed:', error);
            return (await stale.json()) as T;
          }
        } catch (cacheError) {
          console.error('Public stale cache read failed:', cacheError);
        }
      }
      throw error;
    }

    setIsolateEntry(key, value, ttlSeconds);

    if (cache && freshKey && staleKey) {
      try {
        const body = JSON.stringify(value);
        await cache.put(
          freshKey,
          new Response(body, {
            headers: {
              'Cache-Control': `public, max-age=${Math.max(1, Math.trunc(ttlSeconds))}`,
              'Content-Type': 'application/json',
            },
          }),
        );
        // Only refresh stale mirror if none existed or payload is reasonably sized
        if (body.length <= 512_000) {
          await cache.put(
            staleKey,
            new Response(body, {
              headers: {
                'Cache-Control': 'public, max-age=604800',
                'Content-Type': 'application/json',
              },
            }),
          );
        }
      } catch (error) {
        console.error('Public edge cache write failed:', error);
      }
    }
    return value;
  })();

  inflightPublicReads.set(key, run);
  try {
    return await run;
  } finally {
    inflightPublicReads.delete(key);
  }
}

async function getDB(): Promise<D1Database> {
  const { env } = await getCloudflareContext({ async: true });
  const db = (env as unknown as { DB: D1Database }).DB;
  if (!db) {
    throw new Error('D1 binding "DB" is not available. Check wrangler.jsonc / .dev.vars.');
  }
  return db;
}

/** Run a SELECT and return all rows. */
export async function query<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const db = await getDB();
  const { results } = await db.prepare(sql).bind(...params).all<T>();
  return results ?? [];
}

/** Run a query and return the first row (or null). */
export async function queryOne<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<T | null> {
  const db = await getDB();
  return await db.prepare(sql).bind(...params).first<T>();
}

/** Run an INSERT/UPDATE/DELETE and report affected rows + last insert rowid. */
export async function execute(
  sql: string,
  params: unknown[] = [],
): Promise<ExecResult> {
  const db = await getDB();
  const res = await db.prepare(sql).bind(...params).run();
  return {
    changes: res.meta?.changes ?? 0,
    lastRowId: res.meta?.last_row_id ?? 0,
  };
}

export interface Statement {
  sql: string;
  params?: unknown[];
}

/** Run related writes in one D1 transaction. */
export async function executeBatch(statements: Statement[]): Promise<void> {
  if (!statements.length) return;
  const db = await getDB();
  await db.batch(statements.map(({ sql, params = [] }) => db.prepare(sql).bind(...params)));
}

/**
 * Atomic multi-statement write. D1 batch runs all statements in a single
 * transaction (all commit or all roll back) — the correct primitive on Workers,
 * where there is no persistent connection to open a manual transaction on.
 */
export async function batch(statements: Statement[]): Promise<ExecResult[]> {
  const db = await getDB();
  const prepared = statements.map((s) => db.prepare(s.sql).bind(...(s.params ?? [])));
  const results = await db.batch(prepared as unknown as D1PreparedStatement[]);
  return results.map((r) => ({
    changes: r.meta?.changes ?? 0,
    lastRowId: r.meta?.last_row_id ?? 0,
  }));
}

/** Parse a JSON TEXT column defensively; returns `fallback` on any problem. */
export function parseJson<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === 'object') return value as T;
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
