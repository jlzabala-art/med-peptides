'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useAtlasContext } from '@/context/AtlasContextProvider';

const GCPCommandPalette = dynamic(() => import('./GCPCommandPalette'), { ssr: false });
const GlobalPublicCommandPalette = dynamic(() => import('../shared/GlobalPublicCommandPalette'), { ssr: false });
const CommandPalette = dynamic(() => import('../CommandPalette'), { ssr: false });

const PRIVATE_PORTAL_PREFIXES = [
  '/admin',
  '/doctor',
  '/patient',
  '/clinic',
  '/supplier',
  '/wholesaler',
  '/pharmacy',
];

export function resolveCommandPaletteMode({ isSuperUser = false, isPrivatePortal = false, hasPortalMeta = false } = {}) {
  if (isSuperUser) return 'admin';
  if (isPrivatePortal && hasPortalMeta) return 'portal';
  return 'public';
}

export function shouldHandleGlobalShortcut(pathname = '/') {
  return !String(pathname || '/').startsWith('/patient/dna-report');
}

/**
 * UnifiedCommandPalette
 * ─────────────────────────────────────────────────────────────────────────────
 * Single global ⌘K / Ctrl+K Command Center host mounted once at app root.
 * Eliminates competing keydown listeners across Admin, Portals, and Storefront.
 */
export default function UnifiedCommandPalette() {
  const pathname = usePathname() || '/';
  const { isAdmin, activeRole } = useAuth();
  const { portalMeta, openAtlasAi } = useAtlasContext();

  const [isOpen, setIsOpen] = useState(false);

  const isSuperUser = Boolean(isAdmin || activeRole === 'admin');
  const isPrivatePortal = PRIVATE_PORTAL_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  const mode = resolveCommandPaletteMode({
    isSuperUser,
    isPrivatePortal,
    hasPortalMeta: Boolean(portalMeta?.navGroups?.length),
  });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (!shouldHandleGlobalShortcut(pathname)) {
          const dnaInput = document.getElementById('gcp-omnibox-search');
          if (dnaInput) dnaInput.focus();
          return;
        }
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    const handleOpen = () => {
      if (!shouldHandleGlobalShortcut(pathname)) {
        const dnaInput = document.getElementById('gcp-omnibox-search');
        if (dnaInput) {
          dnaInput.focus();
          return;
        }
      }
      setIsOpen(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open-atlas-command-palette', handleOpen);
    window.addEventListener('open-gcp-command-palette', handleOpen);
    window.addEventListener('sidebar:open-palette', handleOpen);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open-atlas-command-palette', handleOpen);
      window.removeEventListener('open-gcp-command-palette', handleOpen);
      window.removeEventListener('sidebar:open-palette', handleOpen);
    };
  }, [pathname, isOpen]);

  if (mode === 'admin') {
    return (
      <GCPCommandPalette
        controlledOpen={isOpen}
        onControlledClose={() => setIsOpen(false)}
      />
    );
  }

  if (mode === 'portal') {
    return (
      <CommandPalette
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        navGroups={portalMeta?.navGroups || []}
        pinnedItems={portalMeta?.pinnedItems || []}
        onNavigate={portalMeta?.onNavigate}
        portalType={portalMeta?.roleContext}
        onAskAI={(q) => {
          setIsOpen(false);
          openAtlasAi({ initialPrompt: q, query: q });
        }}
      />
    );
  }

  return (
    <GlobalPublicCommandPalette
      controlledOpen={isOpen}
      onControlledClose={() => setIsOpen(false)}
    />
  );
}
