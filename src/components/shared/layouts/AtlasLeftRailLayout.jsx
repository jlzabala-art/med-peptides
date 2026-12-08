'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Menu,
  Lock,
  LayoutGrid,
  PanelLeftClose,
  PanelLeftOpen,
} from '@/lib/icons';
import StatusBadge from '@/components/ui/StatusBadge';
import CopyableId from '@/components/ui/CopyableId';
import UnifiedMobileSidebarDrawer from '@/components/shared/public/UnifiedMobileSidebarDrawer';

const STORAGE_KEY_DEFAULT = 'atlas_left_rail_mode';

function buildAutoMonogram(label, used = null) {
  const words = String(label || '')
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(Boolean);

  let base;
  if (words.length >= 2) {
    base = `${words[0][0]}${words[1][0]}`.toUpperCase();
  } else {
    const clean = words.join('') || String(label || '').replace(/[^a-zA-Z0-9]/g, '');
    base = (clean.slice(0, 2) || 'IT').toUpperCase();
  }

  if (!used) return base;
  if (!used.has(base)) {
    used.add(base);
    return base;
  }

  // Disambiguate collisions (e.g. duplicate HP -> HP1 / HPL)
  const extraChar =
    (words[1] && words[1][1]) ||
    (words[2] && words[2][0]) ||
    (words[0] && words[0][2]) ||
    '';
  if (extraChar) {
    const candidate = `${base}${extraChar}`.toUpperCase().slice(0, 3);
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
  }
  let idx = 2;
  while (used.has(`${base[0]}${idx}`)) idx += 1;
  const fallback = `${base[0]}${idx}`;
  used.add(fallback);
  return fallback;
}

/**
 * AtlasLeftRailLayout
 * ─────────────────────────────────────────────────────────────────────────────
 * Canonical Always-Left 4-Zone Contextual Shell for Desktop (>=1280px),
 * Compact Laptop (1024px-1279px -> smart 64px Mini-Rail), and Mobile (<1024px).
 */
export default function AtlasLeftRailLayout({
  variant = 'card', // 'card' | 'console'
  productIcon = null,
  title = 'Navigation',
  status = null,
  statusLabel = '',
  entityId = '',
  backAction = null, // { label, onClick }
  navItems = [], // [{ id, label, icon, badge?, href?, onClick? }]
  activeNavId = '',
  onSelectNav = null,
  navTitle = 'Context',
  secondaryNavTitle = '',
  secondaryNavItems = [], // [{ id, label, icon, badge?, href?, onClick? }]
  propertiesTitle = 'Entity Properties',
  properties = [], // [{ label, value, copyable?, status?, statusLabel? }]
  primaryAction = null,
  secondaryActions = [],
  links = [],
  extraRailContent = null,
  storageKey = STORAGE_KEY_DEFAULT,
  defaultLaptopMode = 'mini', // 'mini' | 'expanded'
  autoMini = false,
  onRailModeChange = null,
  hideSecondaryInMini = true,
  collapseLabel = 'Collapse',
  expandLabel = 'Expand',
  showMobilePill = true,
  mobileTriggerLabel = 'Sections & Context',
  containerClassName = '',
  children,
}) {
  const [railMode, setRailMode] = useState('expanded'); // 'expanded' | 'mini'
  const [detailOverride, setDetailOverride] = useState(null); // { forAutoMini: true, mode: 'expanded' | 'mini' }
  const [mobileOpen, setMobileOpen] = useState(false);
  const onRailModeChangeRef = useRef(onRailModeChange);

  useEffect(() => {
    onRailModeChangeRef.current = onRailModeChange;
  }, [onRailModeChange]);

  // Hydration-safe viewport + localStorage initialization
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    let active = true;

    let saved = null;
    try {
      saved = window.localStorage.getItem(storageKey);
    } catch {
      // ignore storage errors
    }

    const isCompactLaptop = window.innerWidth >= 1024 && window.innerWidth <= 1279;
    let initialMode = 'expanded';
    if (saved === 'mini' || saved === 'collapsed') {
      initialMode = 'mini';
    } else if (saved === 'expanded') {
      initialMode = 'expanded';
    } else if (isCompactLaptop && defaultLaptopMode === 'mini') {
      initialMode = 'mini';
    }

    Promise.resolve().then(() => {
      if (active) {
        setRailMode(initialMode);
      }
    });

    return () => {
      active = false;
    };
  }, [storageKey, defaultLaptopMode]);

  const activeDetailOverride =
    autoMini && detailOverride?.forAutoMini === true ? detailOverride.mode : null;
  const isMini = autoMini
    ? (activeDetailOverride ? activeDetailOverride === 'mini' : true)
    : railMode === 'mini';

  useEffect(() => {
    onRailModeChangeRef.current?.(isMini ? 'mini' : 'expanded');
  }, [isMini]);

  useEffect(() => {
    if (typeof document === 'undefined' || variant !== 'console') return undefined;
    const rootEl = document.documentElement;
    rootEl.setAttribute('data-atlas-console-rail', '1');
    rootEl.style.setProperty('--atlas-console-rail-w', isMini ? '64px' : '256px');
    return () => {
      rootEl.removeAttribute('data-atlas-console-rail');
      rootEl.style.removeProperty('--atlas-console-rail-w');
    };
  }, [variant, isMini]);

  const toggleRailMode = useCallback(() => {
    if (autoMini) {
      setDetailOverride((prev) => {
        const current = prev?.forAutoMini ? prev.mode : 'mini';
        return { forAutoMini: true, mode: current === 'mini' ? 'expanded' : 'mini' };
      });
      return;
    }
    setRailMode((prev) => {
      const next = prev === 'mini' ? 'expanded' : 'mini';
      try {
        window.localStorage.setItem(storageKey, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, [autoMini, storageKey]);

  // Listen to unified mobile toggle + Cmd/Ctrl + \ shortcut
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onToggleMobile = () => {
      if (window.innerWidth < 1024) {
        setMobileOpen((prev) => !prev);
      } else {
        toggleRailMode();
      }
    };
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault();
        if (window.innerWidth < 1024) setMobileOpen((prev) => !prev);
        else toggleRailMode();
      }
    };

    window.addEventListener('atlas:toggle-left-sidebar', onToggleMobile);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('atlas:toggle-left-sidebar', onToggleMobile);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [toggleRailMode]);

  const { isLevelOneItem, navMonograms } = useMemo(() => {
    const hasRootAll = navItems.some((item) =>
      ['all', 'overview'].includes(String(item?.id || '').toLowerCase())
    );
    const checkLevelOne = (item) => {
      if (!item) return true;
      if (item.level === 2 || item.isSubItem || item.parentId || item.shortLabel) return false;
      if (item.level === 1 || item.isCategory || item.useIconInMini) return true;
      const lowId = String(item.id || '').toLowerCase();
      if (lowId === 'all' || lowId === 'overview') return true;
      return !hasRootAll;
    };

    const used = new Set();
    const map = new Map();
    for (const item of navItems) {
      if (!item) continue;
      if (!checkLevelOne(item)) {
        const explicit = item.shortLabel ? String(item.shortLabel).trim().toUpperCase().slice(0, 4) : '';
        if (explicit) {
          used.add(explicit);
          map.set(item.id, explicit);
        } else {
          map.set(item.id, buildAutoMonogram(item.label, used));
        }
      }
    }
    return { isLevelOneItem: checkLevelOne, navMonograms: map };
  }, [navItems]);

  const renderMonogramBadge = (text, isActive) => (
    <span
      className="gcp-sb-item-icon"
      style={{
        fontSize: text.length >= 3 ? '0.58rem' : '0.65rem',
        fontWeight: 700,
        fontFamily: 'var(--font-jetbrains-mono, ui-monospace, monospace)',
        letterSpacing: '0.01em',
        lineHeight: 1,
        width: '26px',
        height: '26px',
        borderRadius: '6px',
        border: isActive ? '1px solid #1a73e8' : '1px solid #dadce0',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        background: isActive ? '#e8f0fe' : '#f8f9fa',
        color: isActive ? '#1967d2' : '#5f6368',
      }}
    >
      {text}
    </span>
  );

  const renderItemLead = (item, _miniMode, isActive) => {
    const Icon = item.icon || LayoutGrid;
    if (!isLevelOneItem(item)) {
      const code = navMonograms.get(item.id) || buildAutoMonogram(item.label);
      return renderMonogramBadge(code, isActive);
    }
    return (
      <span className="gcp-sb-item-icon">
        <Icon size={16} />
      </span>
    );
  };

  const renderRailContent = (inMobileDrawer = false) => {
    const miniMode = isMini && !inMobileDrawer;

    return (
      <div className="gcp-sb-card atlas-left-rail-inner">
        {/* Zone 1: Identity & Collapse Header */}
        <div className="atlas-left-z1">
          {!miniMode && (
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#202124', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {title}
              </div>
              {(status || entityId) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                  {status && <StatusBadge status={status} customLabel={statusLabel || undefined} />}
                  {entityId && <CopyableId value={entityId} maxLength={16} />}
                </div>
              )}
            </div>
          )}

          {!inMobileDrawer && (
            <button
              type="button"
              onClick={toggleRailMode}
              className="atlas-left-collapse-btn"
              aria-label={miniMode ? 'Expand sidebar' : 'Collapse sidebar to mini rail'}
              title={miniMode ? 'Expand sidebar (Ctrl/Cmd+\\)' : 'Collapse sidebar (Ctrl/Cmd+\\)'}
            >
              {miniMode ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            </button>
          )}
        </div>

        {/* Zone 2: Primary Context Tree */}
        {navItems.length > 0 && (
          <div className="atlas-left-z2">
            {!miniMode && (
              <div className="gcp-sb-section-title gcp-sb-section-title--static" style={{ marginBottom: '4px' }}>
                {navTitle}
              </div>
            )}
            <div className="gcp-sb-items" style={{ paddingRight: miniMode ? 0 : '0.45rem' }}>
              {navItems.map((item) => {
                const isActive = activeNavId === item.id;
                const isLevelTwo = !isLevelOneItem(item);
                const cls = `gcp-sb-item ${isActive ? 'is-active' : ''}`;
                const itemIndentStyle = !miniMode && isLevelTwo
                  ? { paddingLeft: '14px', borderLeft: '1px solid #e8eaed', marginLeft: '8px' }
                  : undefined;
                const tooltipText =
                  item.badge !== undefined && item.badge !== null
                    ? `${item.label} · ${item.badge}`
                    : item.label;

                if (item.href) {
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      className={cls}
                      style={itemIndentStyle}
                      data-tooltip={miniMode ? tooltipText : undefined}
                      aria-label={item.label}
                      onClick={() => {
                        item.onClick?.();
                        if (inMobileDrawer) setMobileOpen(false);
                      }}
                    >
                      <span className="gcp-sb-item-main" style={{ justifyContent: miniMode ? 'center' : 'flex-start' }}>
                        {renderItemLead(item, miniMode, isActive)}
                        {!miniMode && <span className="gcp-sb-item-label">{item.label}</span>}
                      </span>
                      {!miniMode && item.badge !== undefined && item.badge !== null && (
                        <span className="gcp-sb-count">{item.badge}</span>
                      )}
                    </Link>
                  );
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={cls}
                    style={itemIndentStyle}
                    data-tooltip={miniMode ? tooltipText : undefined}
                    aria-label={item.label}
                    onClick={() => {
                      if (onSelectNav) onSelectNav(item.id);
                      else item.onClick?.();
                      if (inMobileDrawer) setMobileOpen(false);
                    }}
                  >
                    <span className="gcp-sb-item-main" style={{ justifyContent: miniMode ? 'center' : 'flex-start' }}>
                      {renderItemLead(item, miniMode, isActive)}
                      {!miniMode && <span className="gcp-sb-item-label">{item.label}</span>}
                    </span>
                    {!miniMode && item.badge !== undefined && item.badge !== null && (
                      <span className="gcp-sb-count">{item.badge}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Zone 3: Live Context Summary (hidden in 64px mini mode, collapsible on laptop) */}
        {!miniMode && properties.length > 0 && (
          <details className="atlas-left-z3" open>
            <summary className="atlas-left-z3-summary">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Lock size={12} style={{ color: '#80868b' }} />
                <span>{propertiesTitle}</span>
              </span>
            </summary>
            <div className="gcp-sb-kv-list" style={{ padding: '0 0.875rem 0.5rem' }}>
              {properties.map((prop) => (
                <div key={prop.label} className="gcp-sb-kv-row">
                  <span className="gcp-sb-kv-label">{prop.label}</span>
                  {prop.status ? (
                    <StatusBadge status={prop.status} customLabel={prop.statusLabel || prop.value} />
                  ) : prop.copyable ? (
                    <CopyableId value={String(prop.value || '')} maxLength={18} truncate={Boolean(prop.truncate)} />
                  ) : (
                    <span className="gcp-sb-kv-value">{prop.value}</span>
                  )}
                </div>
              ))}
            </div>
          </details>
        )}

        {!miniMode && extraRailContent}

        {!miniMode && links.length > 0 && (
          <div style={{ padding: '0.5rem 0.875rem', borderTop: '1px solid var(--gcp-sb-divider, #e8eaed)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {links.map((lnk) => (
              <Link
                key={lnk.href}
                href={lnk.href}
                onClick={() => inMobileDrawer && setMobileOpen(false)}
                className="gcp-sb-item"
                style={{ minHeight: '32px', fontSize: '0.78rem', padding: '4px 8px' }}
              >
                <span className="gcp-sb-item-label">{lnk.label}</span>
              </Link>
            ))}
          </div>
        )}

        {/* Zone 4: Pinned Action Footer */}
        {(primaryAction || (secondaryActions.length > 0 && !(miniMode && hideSecondaryInMini))) && (
          <div className="gcp-sb-actions atlas-left-z4" style={{ alignItems: miniMode ? 'center' : 'stretch' }}>
            {primaryAction && (
              <button
                type="button"
                onClick={() => {
                  primaryAction.onClick?.();
                  if (inMobileDrawer) setMobileOpen(false);
                }}
                className="gcp-btn-primary"
                data-tooltip={miniMode ? primaryAction.label : undefined}
                aria-label={primaryAction.label}
                style={{ width: miniMode ? '40px' : '100%', padding: miniMode ? '0' : undefined, minHeight: '36px', justifyContent: 'center' }}
              >
                {primaryAction.icon && <primaryAction.icon size={15} />}
                {!miniMode && <span>{primaryAction.label}</span>}
              </button>
            )}

            {!(miniMode && hideSecondaryInMini) && secondaryActions.map((act) => (
              <button
                key={act.label}
                type="button"
                onClick={() => {
                  act.onClick?.();
                  if (inMobileDrawer) setMobileOpen(false);
                }}
                className="gcp-btn-secondary"
                data-tooltip={miniMode ? act.label : undefined}
                aria-label={act.label}
                style={{
                  width: miniMode ? '40px' : '100%',
                  padding: miniMode ? '0' : '0.42rem 0.75rem',
                  minHeight: '36px',
                  justifyContent: 'center',
                  color: '#5f6368',
                  borderColor: '#dadce0',
                  background: '#ffffff',
                }}
              >
                {act.icon && <act.icon size={15} />}
                {!miniMode && <span>{act.label}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderConsoleNavList = (items, { miniMode, inMobileDrawer, allowActive }) => (
    <div className="gcp-sb-items">
      {items.map((item) => {
        const isActive = allowActive && activeNavId === item.id;
        const cls = `gcp-sb-item ${isActive ? 'is-active' : ''}`;
        const Icon = item.icon || null;
        const hasBadge = item.badge !== undefined && item.badge !== null;
        const isZero = hasBadge && Number(item.badge) === 0;
        const tooltipText = hasBadge ? `${item.label} · ${item.badge}` : item.label;

        const leadNode = miniMode ? (
          renderItemLead(item, true, isActive)
        ) : Icon ? (
          <span className="gcp-sb-item-icon">
            <Icon size={18} strokeWidth={1.75} />
          </span>
        ) : null;

        if (item.href) {
          return (
            <Link
              key={item.id}
              href={item.href}
              className={cls}
              data-tooltip={miniMode ? tooltipText : undefined}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                item.onClick?.();
                if (inMobileDrawer) setMobileOpen(false);
              }}
            >
              <span className="gcp-sb-item-main" style={{ justifyContent: miniMode ? 'center' : 'flex-start' }}>
                {leadNode}
                {!miniMode && <span className="gcp-sb-item-label">{item.label}</span>}
              </span>
              {!miniMode && hasBadge && (
                <span className={`gcp-sb-count${isZero ? ' is-zero' : ''}`}>{item.badge}</span>
              )}
            </Link>
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            className={cls}
            data-tooltip={miniMode ? tooltipText : undefined}
            aria-label={item.label}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => {
              if (allowActive && onSelectNav) onSelectNav(item.id);
              else item.onClick?.();
              if (inMobileDrawer) setMobileOpen(false);
            }}
          >
            <span className="gcp-sb-item-main" style={{ justifyContent: miniMode ? 'center' : 'flex-start' }}>
              {leadNode}
              {!miniMode && <span className="gcp-sb-item-label">{item.label}</span>}
            </span>
            {!miniMode && hasBadge && (
              <span className={`gcp-sb-count${isZero ? ' is-zero' : ''}`}>{item.badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );

  const renderConsoleContent = (inMobileDrawer = false) => {
    const miniMode = isMini && !inMobileDrawer;
    const ProductIcon = productIcon;

    const scrollBody = (
      <div className={inMobileDrawer ? 'atlas-console-drawer-body' : 'atlas-console-scroll'}>
        {backAction && (
          <button
            type="button"
            onClick={() => {
              backAction.onClick?.();
              if (inMobileDrawer) setMobileOpen(false);
            }}
            className="atlas-console-back"
            data-tooltip={miniMode ? backAction.label : undefined}
            aria-label={backAction.label}
          >
            <ArrowLeft size={16} />
            {!miniMode && <span>{backAction.label}</span>}
          </button>
        )}

        {navItems.length > 0 && (
          <nav aria-label={navTitle || title}>
            {!miniMode && navTitle && (
              <div className="atlas-console-section-title">{navTitle}</div>
            )}
            {renderConsoleNavList(navItems, { miniMode, inMobileDrawer, allowActive: true })}
          </nav>
        )}

        {secondaryNavItems.length > 0 && (
          <>
            <div className="atlas-console-divider" />
            <div>
              {!miniMode && secondaryNavTitle && (
                <div className="atlas-console-section-title">{secondaryNavTitle}</div>
              )}
              {renderConsoleNavList(secondaryNavItems, { miniMode, inMobileDrawer, allowActive: false })}
            </div>
          </>
        )}

        {!miniMode && extraRailContent}
      </div>
    );

    if (inMobileDrawer) {
      return scrollBody;
    }

    return (
      <>
        <div
          className="atlas-console-header"
          data-tooltip={miniMode ? title : undefined}
        >
          {ProductIcon && (
            <span className="atlas-console-header-icon">
              <ProductIcon size={20} strokeWidth={1.75} />
            </span>
          )}
          {!miniMode && <span className="atlas-console-header-title">{title}</span>}
        </div>

        {scrollBody}

        <div className="atlas-console-footer">
          <button
            type="button"
            onClick={toggleRailMode}
            className="atlas-console-collapse-btn"
            data-tooltip={miniMode ? expandLabel : undefined}
            aria-label={miniMode ? expandLabel : collapseLabel}
            title={miniMode ? `${expandLabel} (Ctrl/Cmd+\\)` : `${collapseLabel} (Ctrl/Cmd+\\)`}
          >
            {miniMode ? (
              <PanelLeftOpen size={16} />
            ) : (
              <>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                  <PanelLeftClose size={16} />
                  <span>{collapseLabel}</span>
                </span>
                <span className="atlas-console-shortcut">⌘\</span>
              </>
            )}
          </button>
        </div>
      </>
    );
  };

  if (variant === 'console') {
    return (
      <div className={containerClassName}>
        {showMobilePill && (
          <div className="atlas-console-mobile-pill-wrap no-print">
            <div className="atlas-left-mobile-pill">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="gcp-btn-secondary"
                style={{ minHeight: '38px', padding: '4px 10px', color: '#202124', borderColor: '#dadce0', background: '#ffffff', fontSize: '0.8rem' }}
              >
                <Menu size={16} />
                <span>{mobileTriggerLabel}</span>
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, overflow: 'hidden' }}>
                {status && <StatusBadge status={status} customLabel={statusLabel || undefined} />}
                {entityId && <CopyableId value={entityId} maxLength={16} />}
              </div>
            </div>
          </div>
        )}

        <div className={`atlas-console-shell ${isMini ? 'is-mini' : ''}`}>
          <aside className={`atlas-console-rail no-print ${isMini ? 'is-mini' : ''}`} aria-label={title}>
            {renderConsoleContent(false)}
          </aside>
          <div className="atlas-console-content">{children}</div>
        </div>

        <UnifiedMobileSidebarDrawer
          isOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
          title={title}
        >
          {renderConsoleContent(true)}
        </UnifiedMobileSidebarDrawer>
      </div>
    );
  }

  return (
    <div className={containerClassName}>
      {/* Mobile Top Context Pill (< 1024px) */}
      {showMobilePill && (
        <div className="atlas-left-mobile-pill no-print">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="gcp-btn-secondary"
            style={{ minHeight: '44px', padding: '4px 10px', color: '#202124', borderColor: '#dadce0', background: '#ffffff', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
          >
            <Menu size={16} />
            {(() => {
              const activeItem = navItems.find((n) => n.id === activeNavId);
              if (activeItem && !isLevelOneItem(activeItem)) {
                const code = navMonograms.get(activeItem.id) || buildAutoMonogram(activeItem.label);
                return (
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 6px', borderRadius: '5px', background: '#e8f0fe', color: '#1967d2', fontFamily: 'var(--font-jetbrains-mono, ui-monospace, monospace)' }}>
                    {code}
                  </span>
                );
              }
              return null;
            })()}
            <span>{mobileTriggerLabel}</span>
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, overflow: 'hidden' }}>
            {status && <StatusBadge status={status} customLabel={statusLabel || undefined} />}
            {entityId && <CopyableId value={entityId} maxLength={16} />}
          </div>
        </div>
      )}

      {/* Canonical Left-Only Desktop/Laptop Shell */}
      <div className={`atlas-left-shell ${isMini ? 'is-mini' : ''}`}>
        <aside className={`atlas-left-rail no-print ${isMini ? 'is-mini' : ''}`} aria-label={title}>
          {renderRailContent(false)}
        </aside>
        <div style={{ minWidth: 0 }}>{children}</div>
      </div>

      {/* Unified Left Off-Canvas Drawer (< 1024px) */}
      <UnifiedMobileSidebarDrawer
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title={title}
      >
        {renderRailContent(true)}
      </UnifiedMobileSidebarDrawer>
    </div>
  );
}
