import { invalidateProductsCache } from '@/repositories/productRepository';

/**
 * queryKeys.js — Central React Query Key & Domain Cache Invalidation Registry
 * ─────────────────────────────────────────────────────────────────────────────
 * Unifies cache keys across repositories, React Query hooks, and cross-module
 * action chains (e.g., Supplier Quotation -> Catalog Cost -> Pricing Schedules).
 */
export const QUERY_KEYS = {
  products: {
    all: ['products'],
    list: (filters = {}) => ['products', 'list', filters],
    detail: (id) => ['products', 'detail', id],
    kpis: ['products', 'kpis'],
  },
  suppliers: {
    all: ['suppliers'],
    list: (filters = {}) => ['suppliers', 'list', filters],
    detail: (id) => ['suppliers', 'detail', id],
  },
  supplierQuotations: {
    all: ['supplierQuotations'],
    list: (filters = {}) => ['supplierQuotations', 'list', filters],
    revisions: (groupId) => ['supplierQuotations', 'revisions', groupId],
    detail: (id) => ['supplierQuotations', 'detail', id],
  },
  quotations: {
    all: ['quotations'],
    list: (filters = {}) => ['quotations', 'list', filters],
    detail: (id) => ['quotations', 'detail', id],
  },
  orders: {
    all: ['orders'],
    list: (filters = {}) => ['orders', 'list', filters],
    detail: (id) => ['orders', 'detail', id],
  },
  prescriptions: {
    all: ['prescriptions'],
    list: (filters = {}) => ['prescriptions', 'list', filters],
    detail: (id) => ['prescriptions', 'detail', id],
  },
  protocols: {
    all: ['protocols'],
    list: (filters = {}) => ['protocols', 'list', filters],
    detail: (id) => ['protocols', 'detail', id],
  },
  customers: {
    all: ['customers'],
    kpis: ['customers', 'kpis'],
  },
  leads: {
    all: ['leads'],
    list: (filters = {}) => ['leads', 'list', filters],
  },
  kpis: {
    all: ['kpis'],
    domain: (domain) => ['kpis', domain],
  },
};

/**
 * Invalidates both React Query caches and module-level repository RAM/localStorage
 * caches for the given domain list.
 */
export async function invalidateDomainCache(queryClient, domains = []) {
  const unique = Array.from(new Set(Array.isArray(domains) ? domains : [domains])).filter(Boolean);

  if (unique.includes('products')) {
    try {
      invalidateProductsCache();
    } catch {
      // ignore if storage unavailable
    }
  }

  if (!queryClient || typeof queryClient.invalidateQueries !== 'function') {
    return unique;
  }

  await Promise.all(
    unique.map((domain) => {
      const domainEntry = QUERY_KEYS[domain];
      const key = domainEntry?.all || [domain];
      return queryClient.invalidateQueries({ queryKey: key });
    })
  );

  return unique;
}
