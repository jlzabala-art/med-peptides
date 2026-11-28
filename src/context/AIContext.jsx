'use client';

import React, { useCallback } from 'react';
import { useAtlasContext } from './AtlasContextProvider';

/**
 * AIProvider & useAIContext — Delegating Compatibility Shim
 * Bridges legacy `useAIContext()` calls directly into the unified
 * AtlasContextProvider state machine (Wave 4 consolidation).
 */
export function AIProvider({ children }) {
  return children;
}

export function useAIContext() {
  const atlas = useAtlasContext();
  const setPageContext = useCallback(
    (ctx) => {
      atlas?.registerContext?.(ctx);
    },
    [atlas]
  );
  const clearPageContext = useCallback(() => {
    atlas?.clearContext?.();
  }, [atlas]);

  return {
    pageContext: atlas?.screenContext || null,
    setPageContext,
    clearPageContext,
  };
}

