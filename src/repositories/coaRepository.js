/**
 * src/repositories/coaRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Client-side CoA repository implementing Atlas Rule #2 layered caching:
 *   Layer 1: RAM (in-module TTL = 5 min)
 *   Layer 2: localStorage (TTL = 30 min)
 *   Layer 3: /api/coas (Firestore-backed `coa_records` SSOT)
 *   Layer 4: CANONICAL_QUOTE_COAS static fallback
 */

import { CANONICAL_QUOTE_COAS } from '@/lib/quotations/resolveQuoteCoaUrl';

const STORAGE_KEY = 'atlas_coa_records_cache_v1';
const RAM_TTL_MS = 5 * 60 * 1000;
const STORAGE_TTL_MS = 30 * 60 * 1000;

let ramCache = null;
let ramCacheAt = 0;

export function invalidateCoaClientCache() {
  ramCache = null;
  ramCacheAt = 0;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }
}

export async function fetchCoaRecordsClient({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && ramCache && now - ramCacheAt < RAM_TTL_MS) {
    return ramCache;
  }

  if (!forceRefresh && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.records) && parsed.records.length > 0 && now - (parsed.savedAt || 0) < STORAGE_TTL_MS) {
          ramCache = parsed.records;
          ramCacheAt = now;
          return parsed.records;
        }
      }
    } catch {
      // ignore malformed cache
    }
  }

  try {
    const res = await fetch('/api/coas', { cache: forceRefresh ? 'no-store' : 'default' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const records = Array.isArray(data?.records) && data.records.length > 0 ? data.records : [...CANONICAL_QUOTE_COAS];
    ramCache = records;
    ramCacheAt = now;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ records, savedAt: now }));
      } catch {
        // ignore quota errors
      }
    }
    return records;
  } catch {
    return ramCache || [...CANONICAL_QUOTE_COAS];
  }
}
