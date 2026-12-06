'use client';

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { FlaskConical, Syringe, Pill, Layers, Calculator, BookOpen, ShoppingBag, ChevronDown, Dna, Sparkles, Snowflake } from '@/lib/icons';
import { usePublicWorkspace } from '@/context/PublicWorkspaceContext';
import { useSurfacePolicy } from '@/hooks/useSurfacePolicy';
import { PRICING_GROUPS, findPricingGroupByFormat } from '@/constants/pricingTaxonomy';

/**
 * ClinicalFormatSwitcher
 * ─────────────────────────────────────────────────────────────────────────────
 * Unified Google Cloud UX format navigation bar across all core clinical
 * & pricing modules (/pricing, /pricing/peptides, /pricing/pens,
 * /pricing/pellets, /proto, /calculator) so clinicians experience one continuous suite.
 */
export default function ClinicalFormatSwitcher({
  activeFormat = 'pens', // 'directory' | 'peptides' | 'pens' | 'pellets' | 'protocols' | 'calculator'
  lang: langProp = null,
  currency: currencyProp = null,
}) {
  const workspace = usePublicWorkspace?.() || null;
  const { canSeeFormatSwitcher } = useSurfacePolicy();
  const lang = (workspace?.lang || langProp || 'en') === 'es' ? 'es' : 'en';
  const currency = currencyProp || workspace?.currency || null;
  const isEs = lang === 'es';
  const rfqCount = Array.isArray(workspace?.rfqItems) ? workspace.rfqItems.length : 0;
  const [openGroupId, setOpenGroupId] = useState(null);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 12 });
  const switcherRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!openGroupId || typeof window === 'undefined') return undefined;
    const onDocClick = (e) => {
      const inSwitcher = switcherRef.current && switcherRef.current.contains(e.target);
      const inDropdown = dropdownRef.current && dropdownRef.current.contains(e.target);
      if (!inSwitcher && !inDropdown) setOpenGroupId(null);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpenGroupId(null);
    };
    const onScrollOrResize = () => setOpenGroupId(null);
    window.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [openGroupId]);

  const handleToggleGroup = (groupId, event) => {
    if (openGroupId === groupId) {
      setOpenGroupId(null);
      return;
    }
    const rect = event?.currentTarget?.getBoundingClientRect?.();
    if (rect && typeof window !== 'undefined') {
      setDropdownPos({
        top: rect.bottom + 8,
        left: Math.max(12, Math.min(rect.left, window.innerWidth - 308)),
      });
    }
    setOpenGroupId(groupId);
  };

  const buildHref = (basePath) => {
    if (typeof workspace?.buildWorkspaceHref === 'function') {
      const href = workspace.buildWorkspaceHref(basePath);
      if (basePath === '/pricing/pens' || basePath === '/calculator') {
        const [pathOnly, qs] = href.split('?');
        if (!qs) return pathOnly;
        const p = new URLSearchParams(qs);
        p.delete('currency');
        const nextQs = p.toString();
        return nextQs ? `${pathOnly}?${nextQs}` : pathOnly;
      }
      return href;
    }
    const params = new URLSearchParams();
    params.set('lang', isEs ? 'es' : 'en');
    if (currency && basePath !== '/pricing/pens' && basePath !== '/calculator') {
      params.set('currency', currency);
    }
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  if (!canSeeFormatSwitcher) {
    return null;
  }

  const activeGroup = findPricingGroupByFormat(activeFormat);
  const groupIconMap = {
    peptides: FlaskConical,
    genomics: Dna,
    derma: Sparkles,
    equipment: Snowflake,
  };

  const tabs = [
    {
      id: 'directory',
      href: buildHref('/pricing'),
      icon: Layers,
      label: isEs ? 'Todos los Catálogos' : 'All Schedules',
      shortLabel: isEs ? 'Todos' : 'All',
      badge: null,
    },
    ...PRICING_GROUPS.map((grp) => {
      const isSingleItem = grp.items.length === 1;
      const singleItem = isSingleItem ? grp.items[0] : null;
      return {
        id: isSingleItem ? singleItem.id : grp.id,
        isGroup: !isSingleItem,
        group: grp,
        href: buildHref(isSingleItem ? singleItem.href : `/pricing?group=${grp.hubMacroId}`),
        icon: groupIconMap[grp.iconKey] || Layers,
        label: isEs ? grp.labelEs : grp.labelEn,
        shortLabel: isEs ? grp.shortEs : grp.shortEn,
        badge: isSingleItem ? (singleItem.badge || null) : String(grp.items.length),
      };
    }),
    {
      id: 'protocols',
      href: buildHref('/proto'),
      icon: BookOpen,
      label: isEs ? 'Protocolos Clínicos' : 'Clinical Protocols',
      shortLabel: isEs ? 'Protocolos' : 'Protocols',
      badge: null,
    },
    {
      id: 'calculator',
      href: buildHref('/calculator'),
      icon: Calculator,
      label: isEs ? 'Calculadora de Uso' : 'Dosing Guide',
      shortLabel: isEs ? 'Dosis' : 'Dosing',
      badge: '6 Formats',
    },
  ];

  return (
    <nav
      aria-label={isEs ? 'Selector rápido de formato clínico' : 'Clinical format switcher'}
      className="atlas-format-switcher-nav atlas-hide-when-footer-nav"
    >
      <style dangerouslySetInnerHTML={{ __html: `
        .atlas-format-switcher-nav {
          background: #f8fafc;
          border-bottom: 1px solid #e2e8f0;
          width: 100%;
        }
        .atlas-format-switcher-inner {
          max-width: 1240px;
          margin: 0 auto;
          padding: 6px 18px;
          display: flex;
          align-items: center;
          gap: 6px;
          overflow-x: auto;
          scrollbar-width: none;
        }
        .atlas-format-switcher-inner::-webkit-scrollbar {
          display: none;
        }
        .atlas-format-switcher-tab {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 5px 11px;
          border-radius: 7px;
          font-size: 0.74rem;
          text-decoration: none;
          white-space: nowrap;
          transition: all 0.15s ease;
          min-width: 0;
          flex-shrink: 0;
        }
        .atlas-format-switcher-short {
          display: none;
        }
        .atlas-switcher-dropdown-item {
          transition: background-color 0.14s ease, color 0.14s ease;
        }
        .atlas-switcher-dropdown-item:hover {
          background-color: #f1f5f9 !important;
          color: #003666 !important;
        }
        .atlas-switcher-dropdown-footer:hover {
          background-color: #f8fafc !important;
        }
        @media (max-width: 768px) {
          .atlas-format-switcher-inner {
            padding: 6px 16px 6px 10px;
            display: flex;
            align-items: center;
            flex-wrap: nowrap;
            gap: 6px;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
            mask-image: linear-gradient(to right, black 92%, transparent 100%);
            -webkit-mask-image: linear-gradient(to right, black 92%, transparent 100%);
          }
          .atlas-format-switcher-tab {
            padding: 5px 10px;
            font-size: 0.72rem;
            gap: 5px;
            border-radius: 7px;
            min-height: 34px;
            flex-shrink: 0;
          }
          .atlas-format-switcher-full,
          .atlas-format-switcher-badge {
            display: none !important;
          }
          .atlas-format-switcher-short {
            display: inline !important;
            overflow: hidden;
            text-overflow: ellipsis;
          }
        }
      ` }} />
      <div ref={switcherRef} className="atlas-format-switcher-inner">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isGroupActive = t.isGroup && activeGroup?.id === t.id;
          const isActive = t.id === activeFormat || isGroupActive;
          const isDropdownOpen = t.isGroup && openGroupId === t.id;

          if (t.isGroup) {
            return (
              <div key={t.id} style={{ position: 'relative', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={(e) => handleToggleGroup(t.id, e)}
                  className="atlas-format-switcher-tab"
                  style={{
                    fontWeight: isActive ? 800 : 650,
                    background: isActive ? '#003666' : '#ffffff',
                    color: isActive ? '#ffffff' : '#475569',
                    border: isActive ? '1px solid #003666' : '1px solid #cbd5e1',
                    boxShadow: isActive ? '0 1px 3px rgba(0, 54, 102, 0.16)' : 'none',
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={13} color={isActive ? '#93c5fd' : '#64748b'} style={{ flexShrink: 0 }} />
                  <span className="atlas-format-switcher-full">{t.label}</span>
                  <span className="atlas-format-switcher-short">{t.shortLabel}</span>
                  <span
                    className="atlas-format-switcher-badge"
                    style={{
                      fontSize: '0.62rem',
                      fontWeight: 750,
                      padding: '1px 6px',
                      borderRadius: '999px',
                      background: isActive ? 'rgba(255, 255, 255, 0.18)' : '#f1f5f9',
                      color: isActive ? '#e0f2fe' : '#64748b',
                    }}
                  >
                    {t.badge}
                  </span>
                  <ChevronDown size={12} style={{ transform: isDropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
                </button>
                {isDropdownOpen && typeof document !== 'undefined' && createPortal(
                  <div
                    ref={dropdownRef}
                    role="menu"
                    style={{
                      position: 'fixed',
                      top: dropdownPos.top,
                      left: dropdownPos.left,
                      minWidth: '295px',
                      width: 'max-content',
                      maxWidth: 'min(360px, calc(100vw - 24px))',
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      borderRadius: '12px',
                      boxShadow: '0 14px 34px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.06)',
                      padding: '8px',
                      zIndex: 10070,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '3px',
                    }}
                  >
                    <div
                      style={{
                        padding: '4px 10px 6px',
                        fontSize: '0.65rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: '#64748b',
                        borderBottom: '1px solid #f1f5f9',
                        marginBottom: '2px',
                      }}
                    >
                      {t.label}
                    </div>
                    {t.group.items.map((item) => {
                      const isCur = item.id === activeFormat;
                      return (
                        <Link
                          key={item.id}
                          role="menuitem"
                          href={buildHref(item.href)}
                          onClick={() => setOpenGroupId(null)}
                          className="atlas-switcher-dropdown-item"
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            fontSize: '0.78rem',
                            fontWeight: isCur ? 750 : 600,
                            color: isCur ? '#003666' : '#1e293b',
                            background: isCur ? '#eff6ff' : 'transparent',
                            border: isCur ? '1px solid #bfdbfe' : '1px solid transparent',
                            textDecoration: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '14px',
                          }}
                        >
                          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {isCur ? '✓ ' : ''}{isEs ? item.labelEs : item.labelEn}
                          </span>
                          {item.badge && (
                            <span
                              style={{
                                fontSize: '0.64rem',
                                padding: '2px 8px',
                                borderRadius: '999px',
                                background: isCur ? '#dbeafe' : '#f1f5f9',
                                color: isCur ? '#1d4ed8' : '#475569',
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                                flexShrink: 0,
                              }}
                            >
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                    <Link
                      href={t.href}
                      onClick={() => setOpenGroupId(null)}
                      className="atlas-switcher-dropdown-footer"
                      style={{
                        marginTop: '4px',
                        padding: '8px 10px',
                        borderTop: '1px solid #e2e8f0',
                        borderRadius: '0 0 8px 8px',
                        fontSize: '0.74rem',
                        fontWeight: 750,
                        color: '#1a73e8',
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span>{isEs ? 'Ver todo el grupo en Hub' : 'View all in Hub'}</span>
                      <span>→</span>
                    </Link>
                  </div>,
                  document.body
                )}
              </div>
            );
          }

          return (
            <Link
              key={t.id}
              href={t.href}
              aria-current={isActive ? 'page' : undefined}
              className="atlas-format-switcher-tab"
              style={{
                fontWeight: isActive ? 800 : 650,
                background: isActive ? '#003666' : '#ffffff',
                color: isActive ? '#ffffff' : '#475569',
                border: isActive ? '1px solid #003666' : '1px solid #cbd5e1',
                boxShadow: isActive ? '0 1px 3px rgba(0, 54, 102, 0.16)' : 'none',
              }}
            >
              <Icon size={13} color={isActive ? '#93c5fd' : '#64748b'} style={{ flexShrink: 0 }} />
              <span className="atlas-format-switcher-full">{t.label}</span>
              <span className="atlas-format-switcher-short">{t.shortLabel}</span>
              {t.badge && (
                <span
                  className="atlas-format-switcher-badge"
                  style={{
                    fontSize: '0.62rem',
                    fontWeight: 750,
                    padding: '1px 6px',
                    borderRadius: '999px',
                    background: isActive ? 'rgba(255, 255, 255, 0.18)' : '#f1f5f9',
                    color: isActive ? '#e0f2fe' : '#64748b',
                  }}
                >
                  {t.badge}
                </span>
              )}
            </Link>
          );
        })}

        {rfqCount > 0 && typeof workspace?.setIsQuoteDrawerOpen === 'function' && (
          <button
            type="button"
            onClick={() => workspace.setIsQuoteDrawerOpen(true)}
            className="atlas-format-switcher-tab"
            style={{
              marginLeft: 'auto',
              fontWeight: 750,
              background: '#f0fdf4',
              color: '#166534',
              border: '1px solid #86efac',
              cursor: 'pointer',
            }}
            title={isEs ? 'Abrir cotización combinada B2B' : 'Open combined B2B quote cart'}
          >
            <ShoppingBag size={13} color="#16a34a" style={{ flexShrink: 0 }} />
            <span>{isEs ? `Presupuesto (${rfqCount})` : `Quote (${rfqCount})`}</span>
          </button>
        )}
      </div>

      {/* Level 2: Sibling Schedules Sub-Rail when inside a Theme Group */}
      {activeGroup && activeGroup.items.length > 1 && (
        <div
          style={{
            borderTop: '1px solid #e2e8f0',
            background: '#ffffff',
          }}
        >
          <div
            style={{
              maxWidth: '1240px',
              margin: '0 auto',
              padding: '4px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              overflowX: 'auto',
              scrollbarWidth: 'none',
            }}
          >
            <span style={{ fontSize: '0.66rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#64748b', whiteSpace: 'nowrap', marginRight: '2px' }}>
              {isEs ? activeGroup.shortEs : activeGroup.shortEn}:
            </span>
            {activeGroup.items.map((sib) => {
              const isCur = sib.id === activeFormat;
              return (
                <Link
                  key={sib.id}
                  href={buildHref(sib.href)}
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    fontSize: '0.71rem',
                    fontWeight: isCur ? 800 : 600,
                    background: isCur ? '#eff6ff' : 'transparent',
                    color: isCur ? '#1d4ed8' : '#475569',
                    border: isCur ? '1px solid #bfdbfe' : '1px solid transparent',
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {isEs ? sib.labelEs : sib.labelEn}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </nav>
  );
}
