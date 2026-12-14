'use client';

import React, { useEffect, useState, useRef, useSyncExternalStore, useCallback } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X, Maximize2, Minimize2 } from '@/lib/icons';
import StatusBadge from './StatusBadge';
import CopyableId from './CopyableId';

const emptySubscribe = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

const SIZE_WIDTH_MAP = Object.freeze({
  sm: '420px',
  md: '560px',
  lg: '780px',
  xl: 'min(1200px, calc(100vw - 280px))',
  split: 'min(1320px, 94vw)',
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
 * GcpSideDrawer — Canonical Pillar 3 Right-Side Drawer Archetype
 * ─────────────────────────────────────────────────────────────────────────────
 * Backed by @radix-ui/react-dialog for accessible focus-trapping, Escape
 * handling, nested-dialog safety, and body scroll-lock while preserving the
 * canonical .gcp-drawer-* visual contract.
 */
export default function GcpSideDrawer({
  isOpen = false,
  onClose,
  title = '',
  subtitle = '',
  status = null,
  statusLabel = '',
  copyId = '',
  headerContent = null,
  children,
  footer = null,
  actions = null,
  size = 'md', // 'sm' | 'md' | 'lg' | 'xl' | 'split'
  width = null,
  bodyPadding = '1.35rem',
  fullWorkspace = false,
  expandable = true,
  hideHeader = false,
  disableBodyScroll = false,
  zIndex = 9999,
  preserveSidebar = false,
  className = '',
  ariaLabel = 'Panel',
}) {
  const bodyRef = useRef(null);
  const mounted = useSyncExternalStore(emptySubscribe, getClientMounted, getServerMounted);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleClose = useCallback(() => {
    setIsExpanded(false);
    onClose?.();
  }, [onClose]);

  useEffect(() => {
    if (isOpen && bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [isOpen, title]);

  if (!mounted) return null;

  const baseWidth = width || SIZE_WIDTH_MAP[size] || SIZE_WIDTH_MAP.md;
  const resolvedWidth = fullWorkspace
    ? undefined
    : isExpanded
      ? 'min(1360px, 95vw)'
      : baseWidth;

  const panelClasses = [
    'gcp-drawer-panel',
    fullWorkspace ? 'is-full-workspace' : '',
    size === 'xl' ? 'is-xl-preset' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const accessibleTitle = typeof title === 'string' && title ? title : ariaLabel;

  return (
    <DialogPrimitive.Root
      open={Boolean(isOpen)}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={`gcp-drawer-backdrop ${preserveSidebar ? 'preserve-sidebar' : ''}`}
          style={{ zIndex }}
        />

        <DialogPrimitive.Content
          aria-label={accessibleTitle}
          aria-describedby={subtitle ? undefined : undefined}
          className={panelClasses}
          style={{
            position: 'fixed',
            top: 0,
            right: 0,
            bottom: 0,
            zIndex: zIndex + 1,
            width: resolvedWidth,
          }}
        >
          {(hideHeader || headerContent) && (
            <DialogPrimitive.Title style={SR_ONLY_STYLE}>
              {accessibleTitle}
            </DialogPrimitive.Title>
          )}
          {!subtitle && (
            <DialogPrimitive.Description style={SR_ONLY_STYLE}>
              {accessibleTitle}
            </DialogPrimitive.Description>
          )}

          {!hideHeader && (
            <div className="gcp-drawer-header">
              <div style={{ flex: 1, minWidth: 0, paddingRight: '0.5rem' }}>
                {headerContent || (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <DialogPrimitive.Title
                        className="gcp-drawer-title"
                        title={typeof title === 'string' ? title : undefined}
                      >
                        {title}
                      </DialogPrimitive.Title>
                      {status && <StatusBadge status={status} customLabel={statusLabel || undefined} />}
                      {copyId && <CopyableId value={copyId} maxLength={18} />}
                    </div>
                    {subtitle && (
                      <DialogPrimitive.Description className="gcp-drawer-subtitle">
                        {subtitle}
                      </DialogPrimitive.Description>
                    )}
                  </>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
                {actions && (
                  <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>{actions}</div>
                )}

                {expandable && !fullWorkspace && (
                  <button
                    type="button"
                    className="gcp-drawer-icon-btn gcp-drawer-expand-btn"
                    onClick={() => setIsExpanded((prev) => !prev)}
                    aria-label={isExpanded ? 'Collapse panel width' : 'Expand panel width'}
                    title={isExpanded ? 'Collapse to side drawer' : 'Expand width'}
                  >
                    {isExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                  </button>
                )}

                <DialogPrimitive.Close asChild>
                  <button
                    type="button"
                    className="gcp-drawer-icon-btn gcp-drawer-icon-btn--close"
                    aria-label="Close drawer"
                  >
                    <X size={18} />
                  </button>
                </DialogPrimitive.Close>
              </div>
            </div>
          )}

          <div
            ref={bodyRef}
            className="gcp-drawer-body drawer-condensed-layout"
            style={{
              overflowY: disableBodyScroll ? 'hidden' : 'auto',
              padding: disableBodyScroll ? 0 : bodyPadding,
              display: disableBodyScroll ? 'flex' : 'block',
              flexDirection: disableBodyScroll ? 'column' : undefined,
            }}
          >
            {children}
          </div>

          {footer && <div className="gcp-drawer-footer">{footer}</div>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
