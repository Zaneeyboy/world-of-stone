/**
 * Admin cache with in-memory + localStorage persistence.
 * Data is cached indefinitely (no TTL) until explicitly invalidated.
 * This preserves data across route changes and browser refreshes.
 */

const store = new Map<string, unknown>();
const PREFIX = 'wos-cache:';

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/** Return cached value, or undefined if not cached. */
export function getCache<T>(key: string): T | undefined {
  if (store.has(key)) return store.get(key) as T;

  if (!canUseStorage()) return undefined;

  try {
    const raw = window.localStorage.getItem(`${PREFIX}${key}`);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as T;
    store.set(key, parsed);
    return parsed;
  } catch {
    return undefined;
  }
}

/** Store a value in the cache. */
export function setCache<T>(key: string, data: T): void {
  store.set(key, data);

  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota or serialization errors; in-memory cache still works.
  }
}

/** Remove one or more keys from the cache, forcing a fresh fetch next time. */
export function invalidateCache(...keys: string[]): void {
  keys.forEach((k) => {
    store.delete(k);
    if (canUseStorage()) {
      try {
        window.localStorage.removeItem(`${PREFIX}${k}`);
      } catch {
        // Ignore storage errors.
      }
    }
  });
}

// ─── Typed cache keys ──────────────────────────────────────────────────────
export const CACHE_KEYS = {
  JOBS: 'admin:jobs',
  CLIENTS: 'admin:clients',
  LEADS: 'admin:leads',
  LEADS_STATS: 'admin:leads:stats',
  INVOICES: 'admin:invoices',
  INVOICE_STATS: 'admin:invoice:stats',
  PROJECTS: 'admin:projects',
  PROMOTIONS: 'admin:promotions',
  TESTIMONIALS: 'admin:testimonials',
  PRODUCTS: 'admin:products',
} as const;
