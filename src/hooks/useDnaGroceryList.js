'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';

/**
 * Normalizes any food or grocery label into a canonical key so Chapter 3
 * (Food Matrix Grocery View) and Chapter 5 (Supermarket Checklist) stay
 * synchronized in localStorage.
 */
export function normalizeGroceryKey(labelOrKey) {
  return String(labelOrKey || '')
    .trim()
    .toLowerCase()
    .replace(/\s*\([^)]*\)\s*/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Shared persisted grocery checklist hook backed by localStorage per specimen code.
 * Hydration-safe: initializes empty on SSR and syncs from localStorage inside useEffect.
 */
export function useDnaGroceryList(sampleCode) {
  const storageKey = `atlas_grocery_${sampleCode || 'default'}`;
  const [checkedItems, setCheckedItems] = useState({});

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved = window.localStorage.getItem(storageKey);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object') {
            setCheckedItems(parsed);
            return;
          }
        }
        setCheckedItems({});
      } catch {
        setCheckedItems({});
      }
    });
    return () => {
      active = false;
    };
  }, [storageKey]);

  const isItemChecked = useCallback(
    (labelOrKey, legacyFallbackKey = null) => {
      const norm = normalizeGroceryKey(labelOrKey);
      if (norm && checkedItems[norm]) return true;
      if (labelOrKey && checkedItems[labelOrKey]) return true;
      if (legacyFallbackKey && checkedItems[legacyFallbackKey]) return true;
      return false;
    },
    [checkedItems]
  );

  const toggleItem = useCallback(
    (labelOrKey, legacyFallbackKey = null) => {
      const norm = normalizeGroceryKey(labelOrKey) || String(labelOrKey || '');
      if (!norm) return;
      setCheckedItems((prev) => {
        const currentlyChecked = Boolean(
          prev[norm] ||
            (labelOrKey && prev[labelOrKey]) ||
            (legacyFallbackKey && prev[legacyFallbackKey])
        );
        const next = { ...prev };
        if (currentlyChecked) {
          delete next[norm];
          if (labelOrKey) delete next[labelOrKey];
          if (legacyFallbackKey) delete next[legacyFallbackKey];
        } else {
          next[norm] = true;
        }
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(storageKey, JSON.stringify(next));
          } catch {
            // Ignore localStorage quota errors
          }
        }
        return next;
      });
    },
    [storageKey]
  );

  const resetList = useCallback(() => {
    setCheckedItems({});
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore storage errors
      }
    }
  }, [storageKey]);

  const checkedCount = useMemo(
    () => Object.values(checkedItems).filter(Boolean).length,
    [checkedItems]
  );

  return {
    checkedItems,
    isItemChecked,
    toggleItem,
    resetList,
    checkedCount,
  };
}

/**
 * Lightweight offline cache for the last server-evaluated clinical profile
 * so supermarkets with poor mobile coverage keep food lists available cleanly.
 */
export function useOfflineClinicalProfile(sampleCode, serverProfile) {
  const cacheKey = `atlas_dna_profile_v1_${sampleCode || 'default'}`;
  const [cachedFallback, setCachedFallback] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (serverProfile) {
      try {
        window.localStorage.setItem(cacheKey, JSON.stringify(serverProfile));
      } catch {
        // Ignore storage quota errors
      }
      return;
    }
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(cacheKey);
        if (raw) setCachedFallback(JSON.parse(raw));
      } catch {
        // Ignore parse errors
      }
    });
    return () => {
      active = false;
    };
  }, [cacheKey, serverProfile]);

  return serverProfile || cachedFallback;
}
