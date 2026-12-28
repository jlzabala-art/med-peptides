'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { FileText, ShoppingBag, Calculator, FlaskConical, Compass, Syringe, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import FloatingActionDock from './public/FloatingActionDock';
import { useAtlasContext } from '@/context/AtlasContextProvider';
import { usePublicWorkspace } from '@/context/PublicWorkspaceContext';
import { useSurfacePolicy } from '@/hooks/useSurfacePolicy';
import { useHidePricing } from '@/context/PricingVisibilityContext';

/**
 * GlobalBottomStickyBar
 * ─────────────────────────────────────────────────────────────────────────────
 * Universal Apple-Glassmorphism bottom sticky bar across all public & catalog
 * screens (Golden Rule #69).
 * - Hosts the SINGLE Atlas AI trigger and Sections outline trigger (desktop & mobile).
 * - Automatically personalizes its summary and actions from `AtlasContextProvider`
 *   or route-aware defaults.
 */
export default function GlobalBottomStickyBar() {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { screenContext, openAtlasAi } = useAtlasContext();
  const { currency, isSpanish, rfqItems, setIsQuoteDrawerOpen } = usePublicWorkspace();
  const { canSeePricing } = useSurfacePolicy();
  const hidePricing = useHidePricing();
  const allowPricingNavigation = canSeePricing && !hidePricing;
  const [tocProgress, setTocProgress] = useState({
    currentProgress: 1,
    totalSections: 0,
    hasToc: false,
  });
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      setIsMinimized(sessionStorage.getItem('atlas_bottom_dock_minimized') === '1');
    } catch {
      // ignore storage access errors
    }
  }, []);

  const toggleMinimized = () => {
    setIsMinimized((prev) => {
      const next = !prev;
      try {
        sessionStorage.setItem('atlas_bottom_dock_minimized', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Reset TOC progress on route change
  useEffect(() => {
    setTocProgress({ currentProgress: 1, totalSections: 0, hasToc: false });
  }, [pathname]);

  // Listen to live TOC section progress dispatched by sidebars / outlines
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleTocUpdate = (e) => {
      if (e?.detail) {
        setTocProgress({
          currentProgress: e.detail.currentProgress || 1,
          totalSections: e.detail.totalSections || 0,
          hasToc: true,
        });
      }
    };
    window.addEventListener('datasheet-toc-progress', handleTocUpdate);
    return () => window.removeEventListener('datasheet-toc-progress', handleTocUpdate);
  }, []);

  const isPricingRoute = pathname.startsWith('/pricing');
  const isClinicalNonQuoteRoute = pathname.startsWith('/rx') || pathname.startsWith('/verify');
  const totalRfqQty = useMemo(
    () => rfqItems.reduce((sum, item) => sum + Math.max(1, Number(item?.qty ?? item?.quantity ?? 1) || 1), 0),
    [rfqItems]
  );

  const checkoutAction = useMemo(() => {
    if (isClinicalNonQuoteRoute || !allowPricingNavigation) return null;
    if (!isPricingRoute && totalRfqQty === 0) return null;
    return {
      label: totalRfqQty > 0
        ? (isSpanish ? `Pedido (${totalRfqQty})` : `Checkout (${totalRfqQty})`)
        : (isSpanish ? 'Carrito / Pedido' : 'Checkout'),
      icon: <ShoppingBag size={14} />,
      onClick: () => setIsQuoteDrawerOpen(true),
      badgeCount: totalRfqQty,
    };
  }, [allowPricingNavigation, isClinicalNonQuoteRoute, isPricingRoute, totalRfqQty, isSpanish, setIsQuoteDrawerOpen]);

  const resolvedConfig = useMemo(() => {
    // 1. Live page-registered bottomBar takes top priority
    if (screenContext?.bottomBar) {
      return screenContext.bottomBar;
    }

    const quoteAction = null;

    if (pathname.startsWith('/pricing/peptides')) {
      return {
        summaryTitle: isSpanish ? 'Tarifa Oficial de Péptidos' : 'Official Peptides Schedule',
        summarySubtitle: `${currency} · Atlas Health Services`,
        atlasAiLabel: isSpanish ? 'Consultar a Atlas AI' : 'Ask Atlas AI',
        secondaryAction: quoteAction,
        primaryAction: {
          label: isSpanish ? 'Calculadora' : 'Dosing Calculator',
          icon: <Calculator size={14} />,
          onClick: () => router.push('/calculator'),
        },
      };
    }

    if (pathname.startsWith('/pricing/24genetics') || pathname.startsWith('/pricing/24genomics')) {
      return {
        summaryTitle: '24Genetics Clinical DNA Panels',
        summarySubtitle: `${currency} · CE-IVD Genomics`,
        atlasAiLabel: isSpanish ? 'Consultar Paneles AI' : 'Ask Atlas AI',
        secondaryAction: quoteAction,
        primaryAction: {
          label: isSpanish ? 'Explorar Protocolos' : 'Clinical Protocols',
          icon: <FlaskConical size={14} />,
          onClick: () => router.push('/proto'),
        },
      };
    }

    if (pathname.startsWith('/pricing/pens') || pathname.startsWith('/pricing/dnlab-pens')) {
      return {
        summaryTitle: isSpanish ? 'Plumas Precargadas de Péptidos' : 'Pre-filled Peptide Pens Portfolio',
        summarySubtitle: isSpanish ? 'Cartucho 3 mL (300 UI) · Atlas Health' : '3 mL Cartridge (300 IU) · Atlas Health',
        atlasAiLabel: isSpanish ? 'Consultar a Atlas AI' : 'Ask Atlas AI',
        secondaryAction: quoteAction,
        primaryAction: {
          label: isSpanish ? 'Guía de Uso / Dial' : 'Pen Dosing Guide',
          icon: <Calculator size={14} />,
          onClick: () => router.push('/calculator?format=pen'),
        },
      };
    }

    if (pathname.startsWith('/pricing/pellets')) {
      return {
        summaryTitle: isSpanish ? 'Pellets Hormonales Subcutáneos' : 'Subcutaneous Hormone Pellets',
        summarySubtitle: isSpanish ? 'Terapia EU GMP · Trócares Quirúrgicos' : 'EU GMP Subcutaneous Therapy · Surgical Trocars',
        atlasAiLabel: isSpanish ? 'Consultar a Atlas AI' : 'Ask Atlas AI',
        secondaryAction: quoteAction,
        primaryAction: {
          label: isSpanish ? 'Guía de Trócar' : 'Trocar Guide',
          icon: <Syringe size={14} />,
          onClick: () => router.push('/guides/hormone-pellets-implantation'),
        },
      };
    }

    if (pathname.startsWith('/pricing/fillers')) {
      return {
        summaryTitle: isSpanish ? 'Inyectables Estéticos y Skin Boosters' : 'Aesthetic Injectables & Skin Boosters',
        summarySubtitle: `${currency} · Wholeseller B2B`,
        atlasAiLabel: isSpanish ? 'Consultar a Atlas AI' : 'Ask Atlas AI',
        secondaryAction: quoteAction,
        primaryAction: {
          label: isSpanish ? 'Descargar PDF' : 'Download PDF',
          icon: <Syringe size={14} />,
          onClick: () => router.push('/pricing/fillers'),
        },
      };
    }

    if (pathname.startsWith('/pricing/colway')) {
      return {
        summaryTitle: isSpanish ? 'Colway Bio-Colágeno & Tricología' : 'Colway Bio-Collagen & Trichology',
        summarySubtitle: `${currency} · Official B2B Schedule`,
        atlasAiLabel: isSpanish ? 'Consultar a Atlas AI' : 'Ask Atlas AI',
        secondaryAction: quoteAction,
        primaryAction: {
          label: isSpanish ? 'Ver Catálogo' : 'Explore Catalog',
          icon: <FlaskConical size={14} />,
          onClick: () => router.push('/pricing/colway'),
        },
      };
    }

    if (pathname.startsWith('/pricing/nplab-hormones') || pathname.startsWith('/pricing/pharmapolis-hrt')) {
      return {
        summaryTitle: isSpanish ? 'Terapia Hormonal & Longevidad B2B' : 'Hormone Therapy & Longevity B2B',
        summarySubtitle: `${currency} · EU GMP Schedule`,
        atlasAiLabel: isSpanish ? 'Consultar a Atlas AI' : 'Ask Atlas AI',
        secondaryAction: quoteAction,
        primaryAction: {
          label: isSpanish ? 'Protocolos' : 'Protocols',
          icon: <FlaskConical size={14} />,
          onClick: () => router.push('/proto'),
        },
      };
    }

    if (pathname.startsWith('/pricing')) {
      return {
        summaryTitle: isSpanish ? 'Directorio de Tarifas B2B' : 'Institutional Price Schedules',
        summarySubtitle: `${currency} · Atlas Verified Network`,
        atlasAiLabel: isSpanish ? 'Consultar a Atlas AI' : 'Ask Atlas AI',
        secondaryAction: quoteAction,
        primaryAction: {
          label: isSpanish ? 'Ver Catálogo' : 'Explore Catalog',
          icon: <FileText size={14} />,
          onClick: () => router.push('/catalog'),
        },
      };
    }

    if (pathname.startsWith('/vials')) {
      return {
        summaryTitle: isSpanish ? 'Portafolio de Péptidos en Vial' : 'Lyophilized Peptide Vials',
        summarySubtitle: isSpanish ? 'Pureza HPLC ≥99% · Catálogo Clínico' : 'HPLC ≥99% Purity · Clinical Portfolio',
        atlasAiLabel: isSpanish ? 'Consultar a Atlas AI' : 'Ask Atlas AI',
        secondaryAction: quoteAction,
        primaryAction: {
          label: isSpanish ? 'Calculadora' : 'Dosing Calculator',
          icon: <Calculator size={14} />,
          onClick: () => router.push('/calculator'),
        },
      };
    }

    if (pathname.startsWith('/p/') || pathname.startsWith('/raw/')) {
      const isCosmeceutical =
        pathname.toLowerCase().includes('colway') ||
        screenContext?.contextAnchor?.type === 'cosmeceutical';
      const title =
        screenContext?.contextAnchor?.name ||
        screenContext?.contextAnchor?.sectionTitle ||
        (isCosmeceutical ? (isSpanish ? 'Ficha Cosmecéutica' : 'Cosmeceutical Dossier') : 'Clinical Monograph');
      return {
        summaryTitle: title,
        summarySubtitle: isCosmeceutical
          ? (isSpanish ? 'Línea Celular & Dermatológica' : 'Cellular & Dermatological Line')
          : (isSpanish ? 'Monografía Técnica & Especificaciones' : 'Clinical Monograph & Specifications'),
        atlasAiLabel: isSpanish ? 'Consultar a Atlas AI' : 'Ask Atlas AI',
        secondaryAction: quoteAction,
        primaryAction: allowPricingNavigation
          ? {
              label: isSpanish ? 'Tarifas B2B' : 'Price Schedules',
              icon: <FileText size={14} />,
              onClick: () => router.push(isCosmeceutical ? '/pricing/colway' : '/pricing'),
            }
          : null,
      };
    }

    if (pathname.startsWith('/proto')) {
      return {
        summaryTitle: screenContext?.contextAnchor?.sectionTitle || (isSpanish ? 'Protocolos Clínicos' : 'Clinical Protocols'),
        summarySubtitle: isSpanish ? 'Vías Terapéuticas y Dosificación' : 'Therapeutic Pathways & Dosing',
        atlasAiLabel: isSpanish ? 'Consultar Protocolo AI' : 'Ask Atlas AI',
        secondaryAction: quoteAction,
        primaryAction: {
          label: isSpanish ? 'Calculadora' : 'Calculator',
          icon: <Calculator size={14} />,
          onClick: () => router.push('/calculator'),
        },
      };
    }

    return {
      summaryTitle: 'Atlas Health Services',
      summarySubtitle: isSpanish ? 'Medicina de Precisión y Regenerativa' : 'Precision & Regenerative Medicine',
      atlasAiLabel: isSpanish ? 'Preguntar a Atlas AI' : 'Ask Atlas AI',
      secondaryAction: quoteAction,
      primaryAction: allowPricingNavigation
        ? {
            label: isSpanish ? 'Explorar Tarifas' : 'Price Schedules',
            icon: <FileText size={14} />,
            onClick: () => router.push('/pricing'),
          }
        : null,
    };
  }, [screenContext, pathname, currency, isSpanish, rfqItems.length, setIsQuoteDrawerOpen, router, allowPricingNavigation]);

  // Keep isolated standalone share pages (e.g. /eterna) completely free of global navigation docks
  if (pathname.startsWith('/eterna') || resolvedConfig?.hidden) {
    return null;
  }

  const hasSectionsOutline = Boolean(
    resolvedConfig?.showSections || resolvedConfig?.onOpenSections || tocProgress.hasToc
  );
  const totalSections = resolvedConfig?.sectionsCount ?? tocProgress.totalSections;
  const activeSection = resolvedConfig?.activeSectionIndex ?? tocProgress.currentProgress;

  const sectionsAction = hasSectionsOutline
    ? {
        label: resolvedConfig?.sectionsLabel || (isSpanish ? 'Secciones' : 'Sections'),
        countLabel: totalSections > 0 ? `${activeSection || 1}/${totalSections}` : null,
        onClick: () => {
          if (resolvedConfig?.onOpenSections) {
            resolvedConfig.onOpenSections();
          } else if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('open-datasheet-toc'));
          }
        },
      }
    : null;

  const handleOpenAi = () => {
    if (resolvedConfig?.onOpenAtlasAi) {
      resolvedConfig.onOpenAtlasAi();
    } else {
      openAtlasAi();
    }
  };

  // Universal Bottom Dock + Atlas AI across all public & clinical routes (zero exceptions).
  // Only hide if a specific page explicitly sets resolvedConfig.hidden === true.
  // Keep isolated standalone share pages (e.g. /eterna) completely free of global navigation docks
  if (pathname.startsWith('/eterna') || resolvedConfig?.hidden) {
    return null;
  }

  if (isMinimized) {
    return (
      <div
        className="no-print atlas-global-sticky-dock"
        style={{
          position: 'sticky',
          bottom: '0.75rem',
          zIndex: 42,
          padding: '0 0.75rem',
          pointerEvents: 'none',
          display: 'flex',
          justifyContent: 'flex-end',
        }}
      >
        <div
          style={{
            pointerEvents: 'auto',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            background: 'rgba(255, 255, 255, 0.94)',
            backdropFilter: 'blur(12px)',
            border: '1px solid #dadce0',
            borderRadius: '999px',
            padding: '4px 6px',
            boxShadow: '0 4px 14px rgba(15, 23, 42, 0.12)',
          }}
        >
          {resolvedConfig.showAtlasAi !== false && (
            <button
              type="button"
              onClick={handleOpenAi}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 10px',
                borderRadius: '999px',
                border: 'none',
                background: 'transparent',
                color: '#3c4043',
                fontSize: '0.74rem',
                fontWeight: 650,
                cursor: 'pointer',
              }}
            >
              <Sparkles size={13} color="#7c3aed" />
              <span>{resolvedConfig.atlasAiLabel || 'Ask Atlas AI'}</span>
            </button>
          )}
          {checkoutAction && (
            <button
              type="button"
              onClick={checkoutAction.onClick}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 10px',
                borderRadius: '999px',
                border: 'none',
                background: '#003666',
                color: '#ffffff',
                fontSize: '0.74rem',
                fontWeight: 650,
                cursor: 'pointer',
              }}
            >
              {checkoutAction.icon}
              <span>{checkoutAction.label}</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleMinimized}
            title={isSpanish ? 'Expandir barra inferior' : 'Expand bottom dock'}
            aria-label={isSpanish ? 'Expandir barra inferior' : 'Expand bottom dock'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '28px',
              height: '28px',
              borderRadius: '999px',
              border: '1px solid #dadce0',
              background: '#ffffff',
              color: '#5f6368',
              cursor: 'pointer',
            }}
          >
            <ChevronUp size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="no-print atlas-global-sticky-dock"
      style={{
        position: 'sticky',
        bottom: '0.75rem',
        zIndex: 42,
        padding: '0 0.75rem',
        pointerEvents: 'none',
      }}
    >
      <div style={{ pointerEvents: 'auto', position: 'relative' }}>
        <FloatingActionDock
          summaryTitle={resolvedConfig.summaryTitle}
          summarySubtitle={resolvedConfig.summarySubtitle}
          badge={resolvedConfig.badge || null}
          showAtlasAi={resolvedConfig.showAtlasAi !== false}
          atlasAiLabel={resolvedConfig.atlasAiLabel || 'Ask Atlas AI'}
          onOpenAtlasAi={handleOpenAi}
          showQr={resolvedConfig.showQr !== false}
          qrLabel={resolvedConfig.qrLabel || (isSpanish ? 'Código QR' : 'QR Code')}
          sectionsAction={sectionsAction}
          secondaryAction={resolvedConfig.secondaryAction || null}
          primaryAction={resolvedConfig.primaryAction || null}
          checkoutAction={resolvedConfig.checkoutAction ?? checkoutAction}
        />
        <button
          type="button"
          onClick={toggleMinimized}
          title={isSpanish ? 'Minimizar barra inferior' : 'Minimize bottom dock'}
          aria-label={isSpanish ? 'Minimizar barra inferior' : 'Minimize bottom dock'}
          style={{
            position: 'absolute',
            top: '-10px',
            right: '14px',
            width: '22px',
            height: '22px',
            borderRadius: '999px',
            border: '1px solid #dadce0',
            background: '#ffffff',
            color: '#5f6368',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 1px 4px rgba(15, 23, 42, 0.12)',
          }}
        >
          <ChevronDown size={12} />
        </button>
      </div>
    </div>
  );
}
