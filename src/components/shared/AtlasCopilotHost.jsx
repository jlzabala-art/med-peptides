'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import AtlasAIDrawer from './AtlasAIDrawer';
import GlobalPublicAtlasDrawer from './GlobalPublicAtlasDrawer';
import { useAtlasContext } from '@/context/AtlasContextProvider';

const PRIVATE_PORTAL_PREFIXES = [
  '/admin',
  '/doctor',
  '/patient',
  '/clinic',
  '/supplier',
  '/wholesaler',
  '/pharmacy',
];

/**
 * AtlasCopilotHost
 * ─────────────────────────────────────────────────────────────────────────────
 * Single persistent AI copilot host mounted once at the application root.
 * Selects Private Operations Assistant vs Public Clinical Assistant seamlessly
 * while keeping screen context synchronized through AtlasContextProvider.
 */
export default function AtlasCopilotHost() {
  const pathname = usePathname() || '/';
  const { isAiOpen, closeAtlasAi } = useAtlasContext();

  const isPrivatePortal = PRIVATE_PORTAL_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  // Patient DNA report renders a standalone white-label assessment UI
  if (pathname.startsWith('/patient/dna-report')) {
    return null;
  }

  if (isPrivatePortal) {
    return <AtlasAIDrawer isOpen={isAiOpen} onClose={closeAtlasAi} />;
  }

  return <GlobalPublicAtlasDrawer />;
}
