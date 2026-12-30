'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  parseInspectParam,
  formatInspectParam,
  canInspectEntityType,
} from '@/lib/entityInspector';
import { useAuth } from '@/context/AuthContext';
import { safeReplaceState } from '@/hooks/useSafeUrlState';

const EntityInspectorContext = createContext({
  activeEntity: null,
  openEntity: () => {},
  closeEntity: () => {},
});

export function EntityInspectorProvider({ children }) {
  const { isAdmin, activeRole } = useAuth();
  const isAdminUser = Boolean(isAdmin || activeRole === 'admin');
  const [activeEntity, setActiveEntity] = useState(null);

  // Sync initial `?inspect=type:id` query parameter (Rule #73 admin guarded)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const syncFromUrl = () => {
      const sp = new URLSearchParams(window.location.search);
      const parsed = parseInspectParam(sp.get('inspect'));
      if (parsed && canInspectEntityType(parsed.type, { isAdmin: isAdminUser })) {
        setActiveEntity(parsed);
      }
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, [isAdminUser]);

  const openEntity = useCallback(
    (type, id, meta = null) => {
      if (!canInspectEntityType(type, { isAdmin: isAdminUser })) return false;
      const cleanId = String(id || '').trim();
      if (!cleanId) return false;
      const cleanType = String(type).toLowerCase().trim();
      setActiveEntity({ type: cleanType, id: cleanId, meta });

      if (typeof window !== 'undefined') {
        const param = formatInspectParam(cleanType, cleanId);
        if (param) {
          const url = new URL(window.location.href);
          url.searchParams.set('inspect', param);
          safeReplaceState(url.toString());
        }
      }
      return true;
    },
    [isAdminUser]
  );

  const closeEntity = useCallback(() => {
    setActiveEntity(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('inspect')) {
        url.searchParams.delete('inspect');
        safeReplaceState(url.toString());
      }
    }
  }, []);

  return (
    <EntityInspectorContext.Provider value={{ activeEntity, openEntity, closeEntity }}>
      {children}
    </EntityInspectorContext.Provider>
  );
}

export function useEntityInspector() {
  return useContext(EntityInspectorContext);
}
