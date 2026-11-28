'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * AtlasContextProvider
 * ─────────────────────────────────────────────────────────────────────────────
 * Single unified screen-context, AI copilot open-state, portal metadata, and
 * command-provider registry across all public and portal routes (Golden Rules #67 & #79).
 */
const RECENT_ITEMS_KEY = 'atlas_recent_items_v1';
const MAX_RECENT_ITEMS = 8;

const AtlasContext = createContext({
  screenContext: null,
  recentItems: [],
  isAiOpen: false,
  aiPayload: null,
  portalMeta: null,
  commandProviders: {},
  registerContext: () => {},
  clearContext: () => {},
  clearRecentItems: () => {},
  openAtlasAi: () => {},
  closeAtlasAi: () => {},
  toggleAtlasAi: () => {},
  registerPortalMeta: () => {},
  registerCommandProvider: () => {},
});

export function AtlasContextProvider({ children }) {
  const pathname = usePathname() || '/';
  const [screenContext, setScreenContext] = useState(null);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiPayload, setAiPayload] = useState(null);
  const [portalMeta, setPortalMeta] = useState(null);
  const [commandProviders, setCommandProviders] = useState({});
  const [recentItems, setRecentItems] = useState(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(RECENT_ITEMS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Reset route-bound screen context when navigating to a new page,
  // while preserving active AI drawer continuity.
  useEffect(() => {
    setScreenContext(null);
  }, [pathname]);

  const registerContext = useCallback(
    (ctx) => {
      if (!ctx) return;
      setScreenContext((prev) => ({
        ...(prev || {}),
        ...ctx,
        updatedAt: Date.now(),
      }));

      const itemTitle = ctx.title || ctx.contextAnchor?.sectionTitle;
      if (itemTitle && pathname && pathname !== '/') {
        setRecentItems((prev) => {
          const entry = {
            path: pathname,
            title: String(itemTitle).slice(0, 80),
            subtitle: ctx.subtitle ? String(ctx.subtitle).slice(0, 80) : '',
            type: ctx.type || 'page',
            visitedAt: Date.now(),
          };
          const next = [entry, ...prev.filter((item) => item.path !== pathname)].slice(0, MAX_RECENT_ITEMS);
          try {
            localStorage.setItem(RECENT_ITEMS_KEY, JSON.stringify(next));
          } catch {
            // ignore storage quota errors
          }
          return next;
        });
      }
    },
    [pathname]
  );

  const clearContext = useCallback(() => {
    setScreenContext(null);
  }, []);

  const clearRecentItems = useCallback(() => {
    setRecentItems([]);
    try {
      localStorage.removeItem(RECENT_ITEMS_KEY);
    } catch {
      // ignore
    }
  }, []);

  const openAtlasAi = useCallback((overrideCtx = null) => {
    const initialPrompt = overrideCtx?.initialPrompt || overrideCtx?.query || null;
    if (overrideCtx) {
      setScreenContext((prev) => ({ ...(prev || {}), ...overrideCtx, updatedAt: Date.now() }));
      setAiPayload(overrideCtx);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('set-public-atlas-context', { detail: overrideCtx }));
      }
    }
    setIsAiOpen(true);
    if (typeof window !== 'undefined') {
      const detail = initialPrompt ? { initialPrompt, context: overrideCtx } : overrideCtx || null;
      window.dispatchEvent(new CustomEvent('open-public-atlas-ai', { detail }));
    }
  }, []);

  const closeAtlasAi = useCallback(() => {
    setIsAiOpen(false);
  }, []);

  const toggleAtlasAi = useCallback(() => {
    setIsAiOpen((prev) => !prev);
  }, []);

  const registerPortalMeta = useCallback((meta) => {
    setPortalMeta(meta || null);
  }, []);

  const registerCommandProvider = useCallback((id, commands = []) => {
    if (!id) return;
    setCommandProviders((prev) => ({
      ...prev,
      [id]: Array.isArray(commands) ? commands : [],
    }));
  }, []);

  // Bridge legacy context & AI trigger events into single root state
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleContext = (e) => {
      if (e?.detail) registerContext(e.detail);
    };
    const handleLegacyOpenAi = (e) => {
      if (e?.detail) setAiPayload(e.detail);
      setIsAiOpen(true);
    };
    window.addEventListener('set-public-atlas-context', handleContext);
    window.addEventListener('atlas-register-context', handleContext);
    window.addEventListener('open-atlas-ai', handleLegacyOpenAi);
    return () => {
      window.removeEventListener('set-public-atlas-context', handleContext);
      window.removeEventListener('atlas-register-context', handleContext);
      window.removeEventListener('open-atlas-ai', handleLegacyOpenAi);
    };
  }, [registerContext]);

  return (
    <AtlasContext.Provider
      value={{
        screenContext,
        recentItems,
        isAiOpen,
        aiPayload,
        portalMeta,
        commandProviders,
        registerContext,
        clearContext,
        clearRecentItems,
        openAtlasAi,
        closeAtlasAi,
        toggleAtlasAi,
        registerPortalMeta,
        registerCommandProvider,
      }}
    >
      {children}
    </AtlasContext.Provider>
  );
}

export function useAtlasContext() {
  return useContext(AtlasContext);
}

/**
 * Declarative hook for any page/module to keep Atlas AI aware of its live state.
 */
export function useRegisterAtlasContext(contextObj, deps = []) {
  const { registerContext } = useAtlasContext();
  useEffect(() => {
    if (contextObj) {
      registerContext(contextObj);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
