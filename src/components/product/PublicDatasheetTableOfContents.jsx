"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { safeReplaceState } from '@/hooks/useSafeUrlState';
import { 
  List, 
  Menu, 
  X, 
  ChevronRight,
  Search
} from '@/lib/icons';
import { triggerHaptic } from '@/utils/haptics';
import AssociatedProtocolsSidebarWidget from './AssociatedProtocolsSidebarWidget';
import SimilarProtocolsSidebarWidget from './SimilarProtocolsSidebarWidget';
import ProtocolTopicalAdjunctsSidebarWidget from '@/components/protocol/ProtocolTopicalAdjunctsSidebarWidget';
import './PublicDatasheetTableOfContents.css';

/**
 * PublicDatasheetTableOfContents
 * ─────────────────────────────────────────────────────────────────────────────
 * Google Cloud Console & Cloud Documentation inspired Table of Contents.
 * 
 * - LAPTOP / DESKTOP (>= 1024px):
 *   Sticky sidebar navigation on the right with real-time IntersectionObserver
 *   ScrollSpy, active progress indicator, and smooth offset scrolling.
 * 
 * - MOBILE (< 1024px):
 *   Floating / Sticky TOC Trigger button (Hamburger / List) that opens a
 *   touch-optimized slide-in drawer with step badges and auto-scroll on select.
 */
export default function PublicDatasheetTableOfContents({
  sections = [],
  lang = 'en',
  title = null,
  hideFloatingTrigger = true,
  isBloodoSuite = false,
  currentProductSlug = '',
  associatedProtocols = [],
  similarProtocols = [],
  currentProtocolSlug = '',
  topicalAdjuncts = [],
  activeSection = '',
  onSelectSection = null,
  children
}) {
  const isEs = lang === 'es';
  const [activeId, setActiveId] = useState(activeSection || sections[0]?.id || '');
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Filter sections that actually exist
  const availableSections = useMemo(() => {
    return sections.filter(sec => sec && sec.id);
  }, [sections]);

  const currentActiveId = activeSection || activeId || availableSections[0]?.id || '';
  const [filterQuery, setFilterQuery] = useState('');
  const filterInputRef = useRef(null);

  // Keyboard shortcut listener (/ or ⌘K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable) {
        return;
      }
      if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        filterInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const displayedSections = useMemo(() => {
    if (!filterQuery.trim()) return availableSections;
    const q = filterQuery.toLowerCase();
    return availableSections.filter(sec => 
      (sec.label && sec.label.toLowerCase().includes(q)) ||
      (sec.id && sec.id.toLowerCase().includes(q))
    );
  }, [availableSections, filterQuery]);

  const handleFilterKeyDown = (e) => {
    if (e.key === 'Escape') {
      setFilterQuery('');
      filterInputRef.current?.blur();
    } else if (e.key === 'Enter' && displayedSections.length > 0) {
      e.preventDefault();
      scrollToSection(null, displayedSections[0].id);
    }
  };

  // Support external trigger (e.g. from PublicStickyActionBar)
  useEffect(() => {
    const handleExternalOpen = () => {
      triggerHaptic('light');
      setIsMobileDrawerOpen(true);
    };
    window.addEventListener('open-datasheet-toc', handleExternalOpen);
    return () => window.removeEventListener('open-datasheet-toc', handleExternalOpen);
  }, []);

  // Real-time ScrollSpy via IntersectionObserver (only when NOT in single-section controlled mode)
  useEffect(() => {
    if (onSelectSection || typeof window === 'undefined' || !availableSections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Find visible entries
        const visibleEntries = entries.filter((e) => e.isIntersecting);
        if (visibleEntries.length > 0) {
          // Sort by top coordinate to pick the topmost visible section
          visibleEntries.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          const topEntry = visibleEntries[0];
          if (topEntry?.target?.id) {
            setActiveId(topEntry.target.id);
          }
        }
      },
      {
        rootMargin: '-80px 0px -55% 0px',
        threshold: [0.1, 0.25, 0.5]
      }
    );

    availableSections.forEach((sec) => {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [availableSections, onSelectSection]);

  // Section click handler: delegates to onSelectSection or scrolls smoothly
  const scrollToSection = (e, targetId) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!targetId) return;

    triggerHaptic('light');

    if (onSelectSection) {
      setActiveId(targetId);
      setIsMobileDrawerOpen(false);
      onSelectSection(targetId);
      return;
    }

    const el = document.getElementById(targetId);
    if (el) {
      setActiveId(targetId);
      setIsMobileDrawerOpen(false);

      // Smooth scroll
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });

      // Update URL hash safely without jumping
      if (typeof window !== 'undefined' && window.history?.replaceState) {
        safeReplaceState(`#${targetId}`);
      }
    }
  };

  // Find active index for reading progress indicator
  const activeIndex = availableSections.findIndex(s => s.id === currentActiveId);
  const currentProgress = activeIndex >= 0 ? activeIndex + 1 : 1;
  const activeLabel = availableSections.find(s => s.id === currentActiveId)?.label || '';

  // Broadcast TOC progress to bottom sticky action bar
  useEffect(() => {
    if (typeof window !== 'undefined' && availableSections.length > 0) {
      window.dispatchEvent(new CustomEvent('datasheet-toc-progress', {
        detail: {
          currentProgress,
          totalSections: availableSections.length,
          activeId: currentActiveId,
          activeLabel
        }
      }));
    }
  }, [currentProgress, availableSections.length, currentActiveId, activeLabel]);

  if (!availableSections.length) return null;

  return (
    <>
      {/* ══════════════════════════════════════════════════════════════
          1. LAPTOP / DESKTOP STICKY SIDEBAR (>= 1024px)
          ══════════════════════════════════════════════════════════════ */}
      <aside className="pds-sidebar-toc" aria-label="Table of Contents">
        <div className="pds-toc-card">
          {/* Card Header */}
          <div className="pds-toc-header">
            <div className="pds-toc-header-left">
              <List size={15} className="pds-toc-header-icon" />
              <span className="pds-toc-header-title">
                {title || (isEs ? 'EN ESTA PÁGINA' : 'ON THIS PAGE')}
              </span>
            </div>
            <span className="pds-toc-progress-pill">
              {currentProgress}/{availableSections.length}
            </span>
          </div>

          {/* Quick Section Filter (GCP / Cloud Docs style) */}
          {availableSections.length > 3 && (
            <div className="pds-toc-filter-box">
              <Search size={13} className="pds-toc-filter-icon" />
              <input
                ref={filterInputRef}
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                onKeyDown={handleFilterKeyDown}
                placeholder={isEs ? 'Filtrar secciones...' : 'Filter sections...'}
                className="pds-toc-filter-input"
                aria-label={isEs ? 'Filtrar secciones' : 'Filter sections'}
              />
              {filterQuery ? (
                <button
                  type="button"
                  onClick={() => setFilterQuery('')}
                  className="pds-toc-filter-clear"
                  title="Clear"
                >
                  <X size={11} />
                </button>
              ) : (
                <kbd className="pds-toc-filter-kbd">/</kbd>
              )}
            </div>
          )}

          {/* Navigation Links */}
          <nav className="pds-toc-nav" role="navigation">
            {displayedSections.length === 0 ? (
              <div className="pds-toc-empty">
                {isEs ? 'No se encontraron secciones' : 'No matching sections'}
              </div>
            ) : (
              <ul className="pds-toc-list">
                {displayedSections.map((sec, idx) => {
                  const isActive = currentActiveId === sec.id;
                  const IconComponent = sec.icon;

                  return (
                    <li key={sec.id} className="pds-toc-item">
                      <a
                        href={`#${sec.id}`}
                        className={`pds-toc-link ${isActive ? 'is-active' : ''}`}
                        onClick={(e) => scrollToSection(e, sec.id)}
                        title={sec.label}
                      >
                        <span className="pds-toc-step-number">{idx + 1}</span>
                        {IconComponent && (
                          <IconComponent size={14} className="pds-toc-item-icon" />
                        )}
                        <span className="pds-toc-item-text">{sec.label}</span>
                        {isActive && <ChevronRight size={13} className="pds-toc-active-arrow" />}
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </nav>

          {/* Associated Clinical Protocols (All Products) */}
          {Array.isArray(associatedProtocols) && associatedProtocols.length > 0 && (
            <AssociatedProtocolsSidebarWidget
              protocols={associatedProtocols}
              lang={lang}
            />
          )}

          {/* Similar Protocols by Goal + Evidence Grade (Protocol Pages Only) */}
          {Array.isArray(similarProtocols) && similarProtocols.length > 0 && (
            <SimilarProtocolsSidebarWidget
              protocols={similarProtocols}
              lang={lang}
              currentSlug={currentProtocolSlug}
            />
          )}

          {/* Topical Cosmeceutical Adjuncts (Colway Hair System, etc.) */}
          {Array.isArray(topicalAdjuncts) && topicalAdjuncts.length > 0 && (
            <ProtocolTopicalAdjunctsSidebarWidget
              adjuncts={topicalAdjuncts}
              lang={lang}
            />
          )}

          {/* Optional Injected Sidebar Children */}
          {children}
        </div>
      </aside>

      {/* ══════════════════════════════════════════════════════════════
          2. MOBILE FLOATING TRIGGER BUTTON (< 1024px)
          ══════════════════════════════════════════════════════════════ */}
      {!hideFloatingTrigger && (
        <div className="pds-mobile-toc-fab-container">
          <button
            type="button"
            className="pds-mobile-toc-fab"
            onClick={() => {
              triggerHaptic('light');
              setIsMobileDrawerOpen(true);
            }}
            aria-label={isEs ? 'Abrir índice de contenido' : 'Open table of contents'}
            aria-expanded={isMobileDrawerOpen}
          >
            <Menu size={16} className="pds-fab-icon" />
            <span className="pds-fab-label">
              {isEs ? 'Índice' : 'Sections'}
            </span>
            <span className="pds-fab-badge">
              {currentProgress}/{availableSections.length}
            </span>
          </button>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          3. MOBILE SLIDE-IN DRAWER / BOTTOM SHEET (< 1024px)
          ══════════════════════════════════════════════════════════════ */}
      {isMobileDrawerOpen && (
        <div 
          className="pds-mobile-toc-backdrop" 
          onClick={() => setIsMobileDrawerOpen(false)}
          role="presentation"
        >
          <div 
            className="pds-mobile-toc-drawer" 
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={isEs ? 'Índice de contenido' : 'Table of contents'}
          >
            {/* Drawer Header */}
            <div className="pds-drawer-header">
              <div className="pds-drawer-title-group">
                <List size={18} className="pds-drawer-icon" />
                <div>
                  <h4 className="pds-drawer-title">
                    {title || (isEs ? 'Índice del Documento' : 'Document Outline')}
                  </h4>
                  <span className="pds-drawer-subtitle">
                    {isEs ? 'Navegación rápida por apartados' : 'Jump directly to any section'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="pds-drawer-close-btn"
                onClick={() => setIsMobileDrawerOpen(false)}
                aria-label={isEs ? 'Cerrar índice' : 'Close index'}
              >
                <X size={18} />
              </button>
            </div>

            {/* Currently Viewing Banner */}
            {activeLabel && (
              <div className="pds-drawer-current-banner">
                <span className="pds-current-label">
                  {isEs ? 'Sección activa actual:' : 'Currently reading:'}
                </span>
                <strong className="pds-current-title">{activeLabel}</strong>
              </div>
            )}

            {/* Drawer Section List */}
            <div className="pds-drawer-body">
              <ul className="pds-drawer-list">
                {availableSections.map((sec, idx) => {
                  const isActive = currentActiveId === sec.id;
                  const IconComponent = sec.icon;

                  return (
                    <li key={sec.id} className="pds-drawer-item">
                      <button
                        type="button"
                        className={`pds-drawer-btn ${isActive ? 'is-active' : ''}`}
                        onClick={(e) => scrollToSection(e, sec.id)}
                      >
                        <div className="pds-drawer-btn-left">
                          <span className={`pds-drawer-step ${isActive ? 'is-active' : ''}`}>
                            {idx + 1}
                          </span>
                          {IconComponent && (
                            <IconComponent size={16} className="pds-drawer-item-icon" />
                          )}
                          <span className="pds-drawer-item-text">{sec.label}</span>
                        </div>
                        {isActive ? (
                          <span className="pds-drawer-active-tag">
                            {isEs ? 'Actual' : 'Active'}
                          </span>
                        ) : (
                          <ChevronRight size={15} className="pds-drawer-arrow" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>

              {/* Associated Clinical Protocols (All Products) */}
              {Array.isArray(associatedProtocols) && associatedProtocols.length > 0 && (
                <AssociatedProtocolsSidebarWidget
                  protocols={associatedProtocols}
                  lang={lang}
                />
              )}

              {/* Similar Protocols by Goal + Evidence Grade (Protocol Pages Only) */}
              {Array.isArray(similarProtocols) && similarProtocols.length > 0 && (
                <SimilarProtocolsSidebarWidget
                  protocols={similarProtocols}
                  lang={lang}
                  currentSlug={currentProtocolSlug}
                />
              )}

              {/* Topical Cosmeceutical Adjuncts (Colway Hair System, etc.) */}
              {Array.isArray(topicalAdjuncts) && topicalAdjuncts.length > 0 && (
                <ProtocolTopicalAdjunctsSidebarWidget
                  adjuncts={topicalAdjuncts}
                  lang={lang}
                />
              )}

              {children}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
