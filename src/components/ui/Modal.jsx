"use client";

import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from '@/lib/icons';

const SIZE_MAP = Object.freeze({
  sm: '400px',
  md: '600px',
  lg: '800px',
  full: 'calc(100vw - 2rem)',
});

const SR_ONLY_STYLE = Object.freeze({
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
});

/**
 * Modal — accessible dialog backed by @radix-ui/react-dialog.
 * Standardized across Atlas Health with 100% backward-compatible props.
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  size = 'md', // 'sm', 'md', 'lg', 'full'
  maxWidth, // optional override
  children,
  footer = null,
}) {
  const mw = maxWidth || SIZE_MAP[size] || '600px';
  const accessibleTitle = typeof title === 'string' && title ? title : 'Dialog';

  return (
    <DialogPrimitive.Root
      open={Boolean(isOpen)}
      onOpenChange={(open) => {
        if (!open) onClose?.();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="gcp-p-overlay" />
        <DialogPrimitive.Content
          aria-label={accessibleTitle}
          className="gcp-p-dialog gcp-primitive"
          style={{ width: `min(${mw}, calc(100vw - 2rem))` }}
        >
          {!title && (
            <DialogPrimitive.Title style={SR_ONLY_STYLE}>
              {accessibleTitle}
            </DialogPrimitive.Title>
          )}
          <DialogPrimitive.Description style={SR_ONLY_STYLE}>
            {accessibleTitle}
          </DialogPrimitive.Description>

          {title && (
            <div className="gcp-p-dialog-header">
              <DialogPrimitive.Title className="gcp-p-dialog-title">
                {title}
              </DialogPrimitive.Title>
              <DialogPrimitive.Close asChild>
                <button
                  type="button"
                  aria-label="Close dialog"
                  className="gcp-p-icon-close gcp-primitive"
                >
                  <X size={18} />
                </button>
              </DialogPrimitive.Close>
            </div>
          )}

          <div className="gcp-p-dialog-body">{children}</div>

          {footer && <div className="gcp-p-dialog-footer">{footer}</div>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
