"use client";

import React, { useEffect, useState, Suspense } from 'react';
import PortalLayout from '../ui/PortalLayout';
import { useAuth, ADMIN_EMAILS } from '../../context/AuthContext';
import { usePathname, useRouter } from 'next/navigation';
import AtlasLoadingScreen from '../ui/AtlasLoadingScreen';
import dynamic from 'next/dynamic';
import { useNotificationContext } from '../../context/NotificationContext';
import IOSPushBanner from '../ui/IOSPushBanner';
import OfflineSyncProvider from '../shared/OfflineSyncProvider';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import AtlasAiFooterBar from '../shared/AtlasAiFooterBar';
import { useAtlasContext } from '../../context/AtlasContextProvider';
import { resolveSafeContextTitle } from '../../constants/atlasAiContextChips';
import {
  GcpCommandPalette,
  GcpCommandGroup,
  GcpCommandItem,
  GcpCommandSeparator,
} from '../ui/primitives/GcpCommandPalette';

const GlobalQuickCreateHandler = dynamic(() => import('../shared/GlobalQuickCreateHandler'), { ssr: false });
const PushNotificationPrompt = dynamic(() => import('../ui/PushNotificationPrompt'), { ssr: false });
const IncomingOrderAcknowledgmentModal = dynamic(() => import('../shared/IncomingOrderAcknowledgmentModal'), { ssr: false });

/**
 * PanelShell
 * 
 * Centralized layout component that wraps the powerful PortalLayout (formerly Admin-only)
 * to bring a unified, GCP-style responsive experience to ALL roles (B2B and B2C).
 * 
 * It dynamically injects CSS variables for role-based theming via classes.
 */
import '../../styles/themes/roles.css';

export default function PanelShell({
  children,
  sidebarNavGroups = [],
  sidebarPinnedItems = [],
  activeNavId,
  onNavigate,
  portalTitle,
  roleContext = 'patient',
  pageContext,
  headerActions,
  allowedRoles = []
}) {
  const { user, activeRole, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isDevBypass = process.env.NODE_ENV === 'development' && (
    typeof window !== 'undefined' && window.location.search.includes('dev_bypass=1')
  );

  // Handle route protection
  useEffect(() => {
    if (!loading) {
      if (isDevBypass) return;

      const isUserAdmin = activeRole === 'admin' || (user && ADMIN_EMAILS.includes(user?.email?.toLowerCase()));
      if (!user) {
        const target = pathname ? `/login?redirect=${encodeURIComponent(pathname)}` : '/login';
        router.replace(target);
      } else if (!isUserAdmin && allowedRoles.length > 0 && !allowedRoles.includes(activeRole)) {
        router.replace('/');
      }
    }
  }, [user, activeRole, loading, allowedRoles, pathname, router]);

  // Determine the effective role for theming (fallback to the passed roleContext)
  const themeRole = activeRole || roleContext;

  // Apply role-based theme classes to the body or a wrapper container
  // Admin/B2B generally uses the default blue/corporate theme.
  // Patient/B2C could use a softer, wellness-focused theme.
  useEffect(() => {
    // Add theme class to document body to ensure global styles (like modals) pick it up
    const themeClass = `theme-${themeRole}`;
    document.body.classList.add(themeClass);
    return () => {
      document.body.classList.remove(themeClass);
    };
  }, [themeRole]);

  const { openAtlasAi, registerPortalMeta } = useAtlasContext();

  useEffect(() => {
    registerPortalMeta({
      roleContext: themeRole,
      navGroups: sidebarNavGroups,
      pinnedItems: sidebarPinnedItems,
      onNavigate,
    });
  }, [themeRole, sidebarNavGroups, sidebarPinnedItems, onNavigate, registerPortalMeta]);

  useKeyboardShortcuts();

  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!isDevBypass && (loading || !user || (allowedRoles.length > 0 && !allowedRoles.includes(activeRole)))) {
    return <AtlasLoadingScreen />;
  }

  return (
    <OfflineSyncProvider>
      <div className={`universal-layout-wrapper theme-${themeRole}`}>
        <IOSPushBanner />
        <PushNotificationPrompt />
        <IncomingOrderAcknowledgmentModal />
        <PortalLayout
          sidebarNavGroups={sidebarNavGroups}
          sidebarPinnedItems={sidebarPinnedItems}
          activeNavId={activeNavId}
          onNavigate={onNavigate}
          portalTitle={portalTitle}
          roleContext={themeRole}
          pageContext={pageContext}
          headerActions={headerActions}
        >
          {children}
        </PortalLayout>
        <AtlasAiFooterBar
          compact={true}
          portalContextTitle={resolveSafeContextTitle(pageContext, resolveSafeContextTitle(portalTitle, 'Atlas Portal'))}
          onOpenPortalDrawer={(initialPrompt) => {
            openAtlasAi(initialPrompt ? { query: initialPrompt, initialPrompt } : null);
          }}
        />
        <GlobalQuickCreateHandler />
        <GcpCommandPalette
          open={cmdOpen}
          onOpenChange={setCmdOpen}
          title="Atlas Command Palette"
          placeholder="Jump to any module or ask Atlas AI..."
        >
          {(sidebarNavGroups || []).map((group, gIdx) => {
            const items = Array.isArray(group?.items) ? group.items : [];
            if (items.length === 0) return null;
            return (
              <GcpCommandGroup key={group.title || group.id || gIdx} heading={group.title || 'Navigation'}>
                {items.map((item) => (
                  <GcpCommandItem
                    key={item.id}
                    value={`${item.label || item.id} ${group.title || ''}`}
                    onSelect={() => {
                      onNavigate?.(item.id);
                      setCmdOpen(false);
                    }}
                  >
                    <span>{item.label || item.id}</span>
                  </GcpCommandItem>
                ))}
              </GcpCommandGroup>
            );
          })}
          <GcpCommandSeparator />
          <GcpCommandGroup heading="Assistant">
            <GcpCommandItem
              value="Ask Atlas AI"
              onSelect={() => {
                openAtlasAi({
                  contextType: themeRole,
                  contextAnchor: {
                    sectionTitle: resolveSafeContextTitle(pageContext) || portalTitle || 'Portal',
                  },
                });
                setCmdOpen(false);
              }}
            >
              <span>Ask Atlas AI</span>
            </GcpCommandItem>
          </GcpCommandGroup>
        </GcpCommandPalette>
      </div>
    </OfflineSyncProvider>
  );
}
