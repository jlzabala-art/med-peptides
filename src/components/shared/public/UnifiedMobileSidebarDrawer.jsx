'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { X, List, BookOpen } from '@/lib/icons';

/**
 * UnifiedMobileSidebarDrawer
 * ─────────────────────────────────────────────────────────────────────────────
 * Standard GCP off-canvas mobile drawer shell shared by public, clinical,
 * protocol, pricing, and filter sidebars (<= 1024px).
 */
export default function UnifiedMobileSidebarDrawer({
  isOpen = false,
  onClose,
  title = 'Navigation & Filters',
  icon = null,
  headerContent = null,
  children,
}) {
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="gcp-sb-drawer-backdrop"
      onClick={() => onClose?.()}
    >
      <div
        className="gcp-sb-drawer-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="gcp-sb-drawer-header">
          {headerContent ? (
            headerContent
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <span style={{ color: '#5f6368', display: 'inline-flex', flexShrink: 0 }}>
                {icon || <List size={16} />}
              </span>
              <h4
                style={{
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  color: '#202124',
                  margin: 0,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {title}
              </h4>
            </div>
          )}

          <button
            type="button"
            onClick={() => onClose?.()}
            aria-label="Close navigation drawer"
            className="gcp-sb-drawer-close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="gcp-sb-drawer-body">{children}</div>

        <div
          style={{
            padding: '10px 14px',
            borderTop: '1px solid #e8eaed',
            background: '#f8f9fa',
            flexShrink: 0,
          }}
        >
          <Link
            href="/blog"
            onClick={() => onClose?.()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 10px',
              borderRadius: '8px',
              border: '1px solid #dadce0',
              background: '#ffffff',
              color: '#3c4043',
              fontSize: '0.82rem',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            <BookOpen size={14} color="#5f6368" />
            <span>Atlas Blog</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
