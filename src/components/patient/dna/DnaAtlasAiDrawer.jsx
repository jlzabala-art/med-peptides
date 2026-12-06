'use client';

import React from 'react';
import { isRtlLanguage } from '@/utils/genomics/dnaPortalI18n';
import DnaAtlasAiWorkspace from './ai/DnaAtlasAiWorkspace';

/**
 * DNA Patient Atlas AI Pro Drawer (Lightweight Slide-Over Shell)
 * Delegates all state, hooks, and responsive UX to DnaAtlasAiWorkspace.
 */
export default function DnaAtlasAiDrawer({
  isOpen,
  onClose,
  language = 'en',
  ...workspaceProps
}) {
  if (!isOpen) return null;

  const isRtl = isRtlLanguage(language);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={isRtl ? 'dna-rtl-root' : undefined}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(32, 33, 36, 0.45)',
        zIndex: 120,
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '480px',
          height: '100%',
          backgroundColor: '#ffffff',
          boxShadow: '0 8px 28px rgba(0, 0, 0, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          borderInlineStart: '1px solid #dadce0',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <DnaAtlasAiWorkspace
          variant="drawer"
          isOpen={isOpen}
          onClose={onClose}
          language={language}
          {...workspaceProps}
        />
      </div>
    </div>
  );
}
