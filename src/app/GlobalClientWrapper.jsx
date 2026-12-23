"use client";

import React, { Suspense, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Header from '../layout/Header';
import Footer from '../layout/Footer';
import BackToTop from '../layout/BackToTop';
import BottomTabBar from '../layout/BottomTabBar';
import { useAuth } from '../context/AuthContext';
import { PublicWorkspaceProvider } from '../context/PublicWorkspaceContext';
import { PdfPreviewProvider } from '../context/PdfPreviewContext';
import { useAtlasContext } from '../context/AtlasContextProvider';
import { EntityInspectorProvider } from '../context/EntityInspectorContext';
import { useUIStore } from '../stores/uiStore';
import { usePathname, useRouter } from 'next/navigation';
import { GcpToaster } from '../components/ui/primitives/GcpToaster';
import AppErrorBoundary from '../components/AppErrorBoundary';
import GoogleAnalyticsTracker from '../components/analytics/GoogleAnalyticsTracker';
import WebVitalsReporter from '../components/shared/WebVitalsReporter';

// ⚡ Dynamic Client-Only Lazy Imports for Zero TBT & Optimal LCP
const PWAInstallPrompt = dynamic(() => import('../components/mobile/PWAInstallPrompt'), { ssr: false });
const Cart = dynamic(() => import('../snippets/Cart'), { ssr: false });
const UniversalSearchModal = dynamic(() => import('../components/shared/DatasheetQuickSearchModal'), { ssr: false });
const AtlasCopilotHost = dynamic(() => import('../components/shared/AtlasCopilotHost'), { ssr: false });
const UnifiedCommandPalette = dynamic(() => import('../components/navigation/UnifiedCommandPalette'), { ssr: false });
const EntityInspectorHost = dynamic(() => import('../components/shared/EntityInspectorHost'), { ssr: false });
const GlobalBottomStickyBar = dynamic(() => import('../components/shared/GlobalBottomStickyBar'), { ssr: false });
const GlobalQuoteCartDrawer = dynamic(() => import('../components/shared/GlobalQuoteCartDrawer'), { ssr: false });
const GlobalQrModal = dynamic(() => import('../components/shared/GlobalQrModal'), { ssr: false });
const GlobalHelpDrawer = dynamic(() => import('../components/ui/HelpDrawer'), { ssr: false });
const GCPImpersonationDock = dynamic(() => import('../components/navigation/GCPImpersonationDock'), { ssr: false });

const PORTAL_PREFIXES = [
  '/admin',
  '/doctor',
  '/patient',
  '/clinic',
  '/supplier',
  '/wholesaler',
  '/pharmacy',
  '/login',
  '/auth',
  '/session-ended',
  '/shared',
  '/quotation',
  '/p',
  '/raw',
  '/proto',
  '/catalog',
  '/verify',
  '/c',
  '/collection',
  '/mediluxe',
  '/company',
  '/atlas',
  '/rx',
  '/d',
  '/intake',
  '/labels',
  '/lab',
  '/dr',
  '/account-manager',
  '/tools',
  '/b2b',
  '/lotusland',
  '/rfq',
  '/medical',
  '/pricing',
  '/compounding',
  '/calculator',
  '/vials',
  '/guides',
  '/blog',
  '/eterna',
  '/dna-ai',
  '/discover',
  '/skin-hair-report'
];

function StorefrontShell({ children }) {
  const { isProfessional, activeRole } = useAuth();
  const { activeModal, setActiveModal, searchQuery, setSearchQuery, setSearchInitialTab } = useUIStore();
  const { openAtlasAi } = useAtlasContext();
  const router = useRouter();

  useEffect(() => {
    const handleOpen = () => openAtlasAi();
    window.addEventListener('open-atlas-ai', handleOpen);
    return () => window.removeEventListener('open-atlas-ai', handleOpen);
  }, [openAtlasAi]);

  const handleCategorySelect = (cat) => {
    if (cat === 'Home') return router.push(activeRole === 'admin' ? '/admin' : '/');
    if (cat === 'Peptides' || cat === 'Products') return router.push('/collection/peptides');
    if (cat === 'FAQ') return router.push('/faq');
    if (cat === 'Contact' || cat === 'Partner') return router.push('/contact');
    if (cat === 'Supplies') return router.push('/collection/supplies');
    if (cat === 'Academy') return router.push('/academy');
    
    const focusAreaMap = {
      'Recovery & Repair': '/proto?goal=Recovery & Repair',
      'Metabolic & Weight': '/proto?goal=Metabolic & Weight',
      'Longevity & Anti-Aging': '/proto?goal=Longevity & Anti-Aging',
      'Cognitive & Mood': '/proto?goal=Cognitive & Mood',
      'Sleep & Circadian': '/proto?goal=Sleep & Circadian',
      'Hormonal Optimization': '/proto?goal=Hormonal Optimization',
      'Immune Support': '/proto?goal=Immune Support',
    };

    if (focusAreaMap[cat]) return router.push(focusAreaMap[cat]);
    if (cat === 'Research Pathways' || cat === 'Objectives') return router.push('/objectives');
    if (cat === 'Calculator') return router.push('/calculator');
    if (cat === 'About' || cat === 'Logistics') return router.push('/about');
    if (cat === 'Quality') return router.push('/quality');
    if (cat === 'Custom Synthesis') {
      if (isProfessional) router.push('/custom-synthesis');
      return;
    }
    if (cat === 'API Materials' || cat === 'API Dashboard' || cat === 'Wholesale') return router.push('/api-dashboard');
    if (cat === 'Admin') return router.push('/admin');
    if (cat === 'Dashboard') {
      const dashboardPath = (activeRole === 'admin') ? '/admin'
        : (activeRole === 'doctor' || activeRole === 'medical_director') ? '/doctor'
        : (activeRole === 'wholesaler' || activeRole === 'wholeseller') ? '/wholesaler'
        : activeRole === 'supplier' ? '/supplier'
        : activeRole === 'clinic' ? '/clinic'
        : '/patient';
      return router.push(dashboardPath);
    }
    if (cat === 'Settings') return router.push('/settings');
    if (cat === 'Legal') return router.push('/legal');

    const slug = cat.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    router.push(`/collection/${slug}`);
  };

  return (
    <AppErrorBoundary>
      <Header 
        onSelectCategory={handleCategorySelect}
        onOpenSearch={(q, tab) => {
          if (q !== undefined) setSearchQuery(q);
          if (tab) setSearchInitialTab(tab);
          setActiveModal('search');
        }}
        onOpenCart={() => setActiveModal('cart')}
      />
      
      <main>
        {children}
      </main>

      <Footer />
      <Cart />
      <BackToTop />
      <BottomTabBar />

      {activeModal === 'search' && (
        <Suspense fallback={null}>
          <UniversalSearchModal 
            isOpen={true}
            initialQuery={searchQuery || ''}
            onClose={() => setActiveModal(null)} 
          />
        </Suspense>
      )}
      <GcpToaster />
      <PWAInstallPrompt />
    </AppErrorBoundary>
  );
}

export default function GlobalClientWrapper({ children }) {
  const pathname = usePathname();
  const { isAdmin, activeRole } = useAuth();
  const isSuperUser = Boolean(isAdmin || activeRole === 'admin');

  // Golden Rule #80: Cross-screen and initial-entry navigation always open at the top of the page.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    if (window.location.hash) return undefined;

    let userInteracted = false;
    const markInteracted = () => {
      userInteracted = true;
    };
    window.addEventListener('wheel', markInteracted, { passive: true, once: true });
    window.addEventListener('touchstart', markInteracted, { passive: true, once: true });
    window.addEventListener('keydown', markInteracted, { passive: true, once: true });

    const resetScrollToTop = () => {
      if (userInteracted) return;
      window.scrollTo(0, 0);
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
      document
        .querySelectorAll('main, [data-scroll-root="true"], .gcp-shell-main')
        .forEach((el) => {
          if (el && typeof el.scrollTop === 'number') el.scrollTop = 0;
        });
    };

    resetScrollToTop();
    const rafId = window.requestAnimationFrame(resetScrollToTop);
    const settleTimer = window.setTimeout(resetScrollToTop, 120);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      window.removeEventListener('wheel', markInteracted);
      window.removeEventListener('touchstart', markInteracted);
      window.removeEventListener('keydown', markInteracted);
    };
  }, [pathname]);

  const isStandaloneAppRoute =
    pathname === '/dna-ai' || pathname?.startsWith('/dna-ai/');

  // Standalone isolated micro-apps (e.g. /dna-ai) must render zero global chrome,
  // zero floating storefront docks, and zero external command palettes.
  if (isStandaloneAppRoute) {
    return (
      <AppErrorBoundary>
        <GoogleAnalyticsTracker />
        <GcpToaster />
        {children}
      </AppErrorBoundary>
    );
  }

  const isPortalRoute =
    pathname === '/' ||
    PORTAL_PREFIXES.some((prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`));

  const hideBottomStickyBar = [
    '/discover',
    '/skin-hair-report',
    '/blog',
  ].some((p) => pathname === p || pathname?.startsWith(`${p}/`));

  const isPrivatePortalRoute = [
    '/admin',
    '/doctor',
    '/patient',
    '/clinic',
    '/supplier',
    '/wholesaler',
    '/pharmacy',
    '/login',
    '/auth',
    '/session-ended',
  ].some((prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`));

  // Portal routes have their own layout — mount unified Copilot, Command Palette & Entity Inspector once
  if (isPortalRoute) {
    return (
      <PublicWorkspaceProvider>
        <EntityInspectorProvider>
          <PdfPreviewProvider>
            <AppErrorBoundary>
              <GoogleAnalyticsTracker />
              <WebVitalsReporter />
              {children}
              {!isPrivatePortalRoute && !hideBottomStickyBar && <GlobalBottomStickyBar />}
              <AtlasCopilotHost />
              {!isPrivatePortalRoute && <GlobalQrModal />}
              <UnifiedCommandPalette />
              <EntityInspectorHost />
              <GlobalHelpDrawer />
              <GlobalQuoteCartDrawer />
              <GcpToaster />
              <PWAInstallPrompt />
            </AppErrorBoundary>
          </PdfPreviewProvider>
        </EntityInspectorProvider>
      </PublicWorkspaceProvider>
    );
  }

  return (
    <PublicWorkspaceProvider>
      <EntityInspectorProvider>
        <PdfPreviewProvider>
          <StorefrontShell>{children}</StorefrontShell>
          <GoogleAnalyticsTracker />
          <WebVitalsReporter />
          <GlobalBottomStickyBar />
          <AtlasCopilotHost />
          <GlobalQrModal />
          <UnifiedCommandPalette />
          <EntityInspectorHost />
          <GlobalHelpDrawer />
          <GlobalQuoteCartDrawer />
          <GcpToaster />
          {isSuperUser && <GCPImpersonationDock />}
        </PdfPreviewProvider>
      </EntityInspectorProvider>
    </PublicWorkspaceProvider>
  );
}

