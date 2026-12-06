'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { getClientClockContext } from '@/components/patient/dna/ai/dnaAiCopy';
import {
  DNA_REPORT_FOODS_CATALOG,
  getLocalizedCatalogFoodLabel,
} from '@/data/genomics/dnaPreferencesCatalog';

const FOOD_BY_EXACT_NAME = new Map();
DNA_REPORT_FOODS_CATALOG.forEach((f) => {
  FOOD_BY_EXACT_NAME.set(f.nameEn.toLowerCase(), f.id);
  FOOD_BY_EXACT_NAME.set(f.nameEs.toLowerCase(), f.id);
  if (f.nameAr) FOOD_BY_EXACT_NAME.set(f.nameAr, f.id);
});

/**
 * Cross-device patient living memory hook (catalog-linked excluded foods,
 * tabbed lifestyle options, optional notes, circadian clock, and chat hydration).
 */
export function useDnaPatientMemory(sampleCode, { enabled = true, language = 'en', onHydrateMessages } = {}) {
  const [patientPrefs, setPatientPrefs] = useState({
    excludedFoodIds: [],
    dislikes: [],
    lifestyleTags: [],
    lifestyleNote: '',
  });
  const [showPrefsPanel, setShowPrefsPanel] = useState(false);

  const [excludedFoodIdsDraft, setExcludedFoodIdsDraft] = useState([]);
  const [customDislikesDraft, setCustomDislikesDraft] = useState([]);
  const [lifestyleTagsDraft, setLifestyleTagsDraft] = useState([]);
  const [prefsNoteDraft, setPrefsNoteDraft] = useState('');
  const [clockInfo, setClockInfo] = useState({ shortTime: '', clientLocalTime: '', clientTimeZone: '' });

  // Hydration-safe local circadian clock
  useEffect(() => {
    if (typeof window === 'undefined' || !enabled) return;
    const syncClock = () => setClockInfo(getClientClockContext());
    const initTimer = window.setTimeout(syncClock, 0);
    const timer = window.setInterval(syncClock, 60_000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(timer);
    };
  }, [enabled]);

  useEffect(() => {
    if (typeof window === 'undefined' || !enabled || !sampleCode) return;
    let active = true;

    fetch(`/api/genomics/patient-state?sampleCode=${encodeURIComponent(sampleCode)}`, {
      cache: 'no-store',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.ok || !json?.state) return;
        const rawPrefs = json.state.preferences || {};
        const storedIds = new Set(Array.isArray(rawPrefs.excludedFoodIds) ? rawPrefs.excludedFoodIds : []);
        const rawDislikes = Array.isArray(rawPrefs.dislikes) ? rawPrefs.dislikes : [];
        const customOnly = [];
        rawDislikes.forEach((txt) => {
          const matchedId = FOOD_BY_EXACT_NAME.get(String(txt || '').trim().toLowerCase());
          if (matchedId) {
            storedIds.add(matchedId);
          } else if (String(txt || '').trim()) {
            customOnly.push(String(txt).trim());
          }
        });

        const nextExcludedIds = Array.from(storedIds);
        const nextTags = Array.isArray(rawPrefs.lifestyleTags) ? rawPrefs.lifestyleTags : [];
        const nextNote = String(rawPrefs.lifestyleNote || '');

        setPatientPrefs({
          excludedFoodIds: nextExcludedIds,
          dislikes: rawDislikes,
          lifestyleTags: nextTags,
          lifestyleNote: nextNote,
        });
        setExcludedFoodIdsDraft(nextExcludedIds);
        setCustomDislikesDraft(customOnly);
        setLifestyleTagsDraft(nextTags);
        setPrefsNoteDraft(nextNote);

        if (
          typeof onHydrateMessages === 'function' &&
          Array.isArray(json.state.recentMessages) &&
          json.state.recentMessages.length > 0
        ) {
          onHydrateMessages(json.state.recentMessages);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [sampleCode, enabled, onHydrateMessages]);

  const toggleExcludedFoodId = useCallback((foodId) => {
    setExcludedFoodIdsDraft((prev) =>
      prev.includes(foodId) ? prev.filter((id) => id !== foodId) : [...prev, foodId]
    );
  }, []);

  const addCustomDislike = useCallback((label) => {
    const clean = String(label || '').trim().slice(0, 50);
    if (!clean) return;
    const matchedId = FOOD_BY_EXACT_NAME.get(clean.toLowerCase());
    if (matchedId) {
      setExcludedFoodIdsDraft((prev) => (prev.includes(matchedId) ? prev : [...prev, matchedId]));
      return;
    }
    setCustomDislikesDraft((prev) =>
      prev.some((x) => x.toLowerCase() === clean.toLowerCase()) ? prev : [...prev, clean]
    );
  }, []);

  const removeCustomDislike = useCallback((label) => {
    setCustomDislikesDraft((prev) => prev.filter((x) => x !== label));
  }, []);

  const toggleLifestyleTag = useCallback((tagId) => {
    setLifestyleTagsDraft((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  }, []);

  const savePreferences = useCallback(() => {
    const cleanIds = Array.from(new Set(excludedFoodIdsDraft)).slice(0, 40);
    const cleanCustom = Array.from(new Set(customDislikesDraft.map((s) => s.trim()).filter(Boolean))).slice(0, 20);
    const cleanTags = Array.from(new Set(lifestyleTagsDraft)).slice(0, 24);
    const cleanNote = prefsNoteDraft.trim().slice(0, 300);

    // Keep combined human-readable `dislikes` for backward compatibility (Waiter Card & older consumers)
    const combinedDislikes = Array.from(
      new Set([
        ...cleanIds.map((id) => getLocalizedCatalogFoodLabel(id, language)).filter(Boolean),
        ...cleanCustom,
      ])
    ).slice(0, 40);

    const nextPrefs = {
      excludedFoodIds: cleanIds,
      dislikes: combinedDislikes,
      lifestyleTags: cleanTags,
      lifestyleNote: cleanNote,
    };
    setPatientPrefs(nextPrefs);
    setShowPrefsPanel(false);

    if (sampleCode) {
      fetch('/api/genomics/patient-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sampleCode, preferences: nextPrefs }),
      }).catch(() => {});
    }
  }, [excludedFoodIdsDraft, customDislikesDraft, lifestyleTagsDraft, prefsNoteDraft, sampleCode, language]);

  const localizedDislikes = useMemo(() => {
    const ids = Array.isArray(patientPrefs.excludedFoodIds) ? patientPrefs.excludedFoodIds : [];
    const mapped = ids.map((id) => getLocalizedCatalogFoodLabel(id, language)).filter(Boolean);
    const raw = Array.isArray(patientPrefs.dislikes) ? patientPrefs.dislikes : [];
    const custom = raw.filter((txt) => !FOOD_BY_EXACT_NAME.has(String(txt || '').trim().toLowerCase()));
    return Array.from(new Set([...mapped, ...custom]));
  }, [patientPrefs, language]);

  return {
    patientPrefs,
    localizedDislikes,
    showPrefsPanel,
    setShowPrefsPanel,
    excludedFoodIdsDraft,
    toggleExcludedFoodId,
    customDislikesDraft,
    addCustomDislike,
    removeCustomDislike,
    lifestyleTagsDraft,
    toggleLifestyleTag,
    prefsNoteDraft,
    setPrefsNoteDraft,
    savePreferences,
    clockInfo,
  };
}
