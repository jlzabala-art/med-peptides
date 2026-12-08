'use client';

import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'atlas_saved_blog_slugs';
const SYNC_EVENT = 'atlas-saved-blogs-changed';

function readSaved() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

export function useSavedBlogPosts() {
  const [savedSlugs, setSavedSlugs] = useState([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSavedSlugs(readSaved());
    const onSync = () => setSavedSlugs(readSaved());
    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  const toggleSaved = useCallback((slug) => {
    if (!slug || typeof window === 'undefined') return false;
    const current = readSaved();
    const exists = current.includes(slug);
    const next = exists ? current.filter((s) => s !== slug) : [slug, ...current];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(SYNC_EVENT));
    } catch {
      // ignore quota errors
    }
    setSavedSlugs(next);
    return !exists;
  }, []);

  const isSaved = useCallback((slug) => savedSlugs.includes(slug), [savedSlugs]);

  return { savedSlugs, toggleSaved, isSaved };
}

export default useSavedBlogPosts;
