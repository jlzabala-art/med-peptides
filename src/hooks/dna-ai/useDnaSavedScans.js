'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';

/**
 * Cross-device Firestore + localStorage hook for DNA Saved Food Scans.
 * Powers both the Portal Drawer and the Standalone /dna-ai experience.
 */
export function useDnaSavedScans(sampleCode, { enabled = true } = {}) {
  const savedScansKey = `atlas_dna_saved_scans_${sampleCode || 'default'}`;

  const [savedScans, setSavedScans] = useState([]);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [savedFilter, setSavedFilter] = useState('ALL'); // 'ALL' | 'GREEN' | 'AMBER' | 'RED'
  const [savedSearch, setSavedSearch] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined' || !enabled) return;
    let active = true;

    queueMicrotask(() => {
      if (!active) return;
      try {
        const rawSaved = window.localStorage.getItem(savedScansKey);
        if (rawSaved) {
          const parsedSaved = JSON.parse(rawSaved);
          if (Array.isArray(parsedSaved)) setSavedScans(parsedSaved);
        }
      } catch {
        // Ignore storage errors
      }
    });

    if (sampleCode) {
      fetch(`/api/genomics/saved-scans?sampleCode=${encodeURIComponent(sampleCode)}`, {
        cache: 'no-store',
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (!active || !json?.ok || !Array.isArray(json.scans)) return;
          if (json.source === 'firestore') setCloudSynced(true);
          if (json.scans.length > 0) {
            setSavedScans((prev) => {
              const map = new Map();
              [...json.scans, ...prev].forEach((s) => {
                if (s?.id && !map.has(s.id)) map.set(s.id, s);
              });
              const merged = Array.from(map.values()).slice(0, 40);
              try {
                window.localStorage.setItem(savedScansKey, JSON.stringify(merged));
              } catch {
                // Ignore storage quota errors
              }
              return merged;
            });
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [savedScansKey, sampleCode, enabled]);

  const persistLocal = useCallback(
    (nextScans) => {
      const trimmed = nextScans.slice(0, 40);
      setSavedScans(trimmed);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(savedScansKey, JSON.stringify(trimmed));
        } catch {
          // Ignore storage quota errors
        }
      }
      return trimmed;
    },
    [savedScansKey]
  );

  const saveScanRecord = useCallback(
    (savedRecord) => {
      if (!savedRecord?.id || !savedRecord?.verdict) return;
      setSavedScans((prev) => {
        const next = [savedRecord, ...prev.filter((s) => s.id !== savedRecord.id)].slice(0, 40);
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(savedScansKey, JSON.stringify(next));
          } catch {
            // Ignore storage quota errors
          }
        }
        return next;
      });

      if (sampleCode) {
        fetch('/api/genomics/saved-scans', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sampleCode,
            ...savedRecord,
          }),
        })
          .then((r) => {
            if (r.ok) setCloudSynced(true);
          })
          .catch(() => {});
      }
    },
    [sampleCode, savedScansKey]
  );

  const deleteSavedScan = useCallback(
    (scanId) => {
      setSavedScans((prev) => {
        const next = prev.filter((s) => s.id !== scanId);
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(savedScansKey, JSON.stringify(next));
          } catch {
            // Ignore
          }
        }
        return next;
      });
      if (sampleCode) {
        fetch(
          `/api/genomics/saved-scans?sampleCode=${encodeURIComponent(sampleCode)}&scanId=${encodeURIComponent(scanId)}`,
          { method: 'DELETE' }
        ).catch(() => {});
      }
    },
    [sampleCode, savedScansKey]
  );

  const clearAllSavedScans = useCallback(() => {
    persistLocal([]);
    if (sampleCode) {
      fetch(`/api/genomics/saved-scans?sampleCode=${encodeURIComponent(sampleCode)}&clearAll=true`, {
        method: 'DELETE',
      }).catch(() => {});
    }
  }, [persistLocal, sampleCode]);

  const filteredSavedScans = useMemo(() => {
    return savedScans.filter((rec) => {
      const v = rec?.verdict;
      if (!v) return false;
      if (savedFilter !== 'ALL' && v.verdict !== savedFilter) return false;
      if (savedSearch.trim()) {
        const q = savedSearch.trim().toLowerCase();
        const hay = `${v.itemTitle || ''} ${v.headline || ''} ${(v.flaggedTriggers || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [savedScans, savedFilter, savedSearch]);

  return {
    savedScans,
    filteredSavedScans,
    cloudSynced,
    savedFilter,
    setSavedFilter,
    savedSearch,
    setSavedSearch,
    saveScanRecord,
    deleteSavedScan,
    clearAllSavedScans,
  };
}
