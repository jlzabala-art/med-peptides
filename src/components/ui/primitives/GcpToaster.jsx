'use client';

import React from 'react';
import { Toaster } from 'sonner';

/**
 * GcpToaster — Swipe-to-dismiss mobile-first notification toaster (sonner).
 */
export function GcpToaster(props) {
  return (
    <Toaster
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        style: {
          border: '1px solid var(--gcp-hairline, #dadce0)',
          borderRadius: 'var(--gcp-radius-card, 8px)',
          fontFamily: 'var(--atlas-font-sans, inherit)',
          fontSize: '0.875rem',
        },
      }}
      {...props}
    />
  );
}

export { toast as gcpToast } from 'sonner';
