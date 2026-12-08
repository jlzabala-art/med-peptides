"use client";

import { usePathname, useRouter } from 'next/navigation';
/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import AdminTabErrorBoundary from '../components/admin/AdminTabErrorBoundary';
import RefillReminderBanner from '../components/shared/RefillReminderBanner';
import { conversationRepository } from '../repositories/conversationRepository';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, onSnapshot, limit } from 'firebase/firestore';
// eslint-disable-next-line no-restricted-imports
import { db } from '../firebase';

import PanelShell from '../components/shell/PanelShell';
import PortalQuickActionsStrip from '../components/shell/PortalQuickActionsStrip';
import PageTransition from '../components/PageTransition';
import dynamic from 'next/dynamic';
import { useRoleAccess } from '../hooks/useRoleAccess';
import { usePortalNavigation } from '../hooks/usePortalNavigation';

import GlobalNotificationCenter from '../components/shared/widgets/GlobalNotificationCenter';
import MarketIntelligenceHub from '../components/admin/market/MarketIntelligenceHub';

// ── Dynamic Admin Tab Components handled via Server Components & React Query ──

// ── Removed unused tab component imports for code splitting ─────────────────
// icon alias (lucide doesn't export MailPlus2 — must be before NAV_GROUPS)
function MailPlus2(props) {
  return <UserPlus {...props} />;
}


import { NAVIGATION_REGISTRY, getNavigationForRole, ROUTE_ALIASES } from '../config/navigationRegistry';
import { ShieldCheck, ArrowLeft, Settings, Users, Database, Layers, PackageSearch, LayoutDashboard, Bot, Link2, BarChart3, ChevronRight, ChevronDown, ClipboardList, Zap, Globe, Wrench, ShoppingCart, Receipt, FlaskConical, Box, Tag, DollarSign, FileText, Eye, EyeOff, Mail, Activity, BookOpen, Cpu, LogOut, Menu, X, Building2, TrendingUp, Truck, Search, Building, Stethoscope, HeartPulse, UserPlus, Lock, Briefcase, LayoutTemplate, Network, ScrollText, MessageSquare, Calendar, UploadCloud, Settings2, CheckCircle, PieChart, CreditCard, ShieldAlert, Pill, FilePlus, ArrowLeftRight, UserCog, BarChart4, Workflow, GraduationCap, PackageOpen, Package, Inbox } from '../lib/icons';

// ── Always-visible pinned items (Command Center views now sit in top group for Admin) ──
const PINNED_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
];

const COMMAND_CENTER_VIEW_MAP = {
  'dashboard-ceo': 'CEO',
  'dashboard-finance': 'Finance',
  'dashboard-clinical': 'Clinical',
  'dashboard-supply': 'Operations',
};

const VIEW_TO_NAV_ID = {
  CEO: 'dashboard-ceo',
  Finance: 'dashboard-finance',
  Clinical: 'dashboard-clinical',
  Operations: 'dashboard-supply',
};

const EXTERNAL_PORTAL_ROUTES = {
  'portal-doctors': '/doctor',
  'portal-patients': '/patient',
  'portal-dna-patient': '/patient/dna-report',
  'portal-dna-nutritionist': '/patient/dna-report?audience=nutritionist',
};

// ── Hooks ──────────────────────────────────────────────────────────────────────
function useUnreadMessagesCount() {
  const { user } = useAuth();
  const { is } = useRoleAccess();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return;
    let unsub = null;
    const timer = setTimeout(() => {
      unsub = conversationRepository.subscribeToUnreadMessages(
        { userId: user.uid, isAdmin: is('admin') },
        setUnread
      );
    }, 800);
    return () => {
      clearTimeout(timer);
      if (unsub) unsub();
    };
  }, [user, is]);

  return unread;
}

function useInboxPendingCount() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let unsub = null;
    const timer = setTimeout(() => {
      unsub = conversationRepository.subscribeToInboxPending(setCount);
    }, 1000);
    return () => {
      clearTimeout(timer);
      if (unsub) unsub();
    };
  }, []);
  return count;
}

function useUpcomingCalendarCount() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    let unsub = null;
    const timer = setTimeout(() => {
      unsub = conversationRepository.subscribeToUpcomingCalendarEvents(user.uid, setCount);
    }, 1200);
    return () => {
      clearTimeout(timer);
      if (unsub) unsub();
    };
  }, [user]);

  return count;
}

function usePendingApiCount() {
  const { is } = useRoleAccess();
  const isAdmin = is('admin');
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isAdmin || typeof window === 'undefined') return;
    let unsub = null;
    const timer = setTimeout(() => {
      const q = query(collection(db, 'products'), where('isApiPlaceholder', '==', true), limit(50));
      unsub = onSnapshot(q, (snap) => setCount(snap.size), (err) => {
        console.error('Error fetching pending APIs', err);
        setCount(0);
      });
    }, 1500);
    return () => {
      clearTimeout(timer);
      if (unsub) unsub();
    };
  }, [isAdmin]);

  return count;
}

// ── Intent-based navigation groups ────────────────────────────────────────────
const NAV_GROUPS = NAVIGATION_REGISTRY.map(group => ({
  ...group,
  items: group.items.map(item => ({
    ...item,
    id: item.id.replace(/^\//, '') || 'dashboard'
  }))
}));

// Tab→group lookup
const TAB_TO_GROUP = {};
for (const g of NAV_GROUPS) for (const item of g.items) TAB_TO_GROUP[item.id] = g.id;

// ── Loading spinner ────────────────────────────────────────────────────────────
function AdminLoadingFallback() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '400px',
        gap: '1rem',
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: '50%',
          border: '3px solid rgba(0,54,102,0.1)',
          borderTopColor: 'var(--primary)',
          animation: 'adminSpin 1s linear infinite',
        }}
      />
      <span style={{ fontSize: '0.8rem', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>
        Loading module...
      </span>
      <style>{`@keyframes adminSpin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ── Main ───────────────────────────────────────────────────────────────────────
export default function AdminDashboard({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const { loading: authLoading, logout, userProfile } = useAuth();
  const { is, can } = useRoleAccess();
  const isAdmin = is('admin');
  const router = useRouter();
  const pathname = usePathname();
  const unreadMessages = useUnreadMessagesCount();
  const pendingInboxItems = useInboxPendingCount();
  const upcomingCalendarCount = useUpcomingCalendarCount();
  const pendingApiCount = usePendingApiCount();
  const isAccountManager = is('account_manager') || userProfile?.role === 'account_manager';
  const [activeDashboardView, setActiveDashboardView] = useState('CEO');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const syncFromUrl = () => {
      const sp = new URLSearchParams(window.location.search);
      const v = sp.get('view');
      if (v && VIEW_TO_NAV_ID[v]) {
        setActiveDashboardView(v);
      }
    };
    syncFromUrl();
    const onViewEvent = (e) => {
      const v = e?.detail;
      if (v && VIEW_TO_NAV_ID[v]) setActiveDashboardView(v);
    };
    window.addEventListener('atlas-dashboard-view', onViewEvent);
    return () => window.removeEventListener('atlas-dashboard-view', onViewEvent);
  }, [pathname]);

  const dynamicPinnedItems = React.useMemo(() => {
    // Admin uses the dedicated Command Center sidebar group instead of a standalone pinned item
    if (isAccountManager || isAdmin) {
      return [];
    }
    return PINNED_ITEMS.map((item) => {
      if (item.id === 'messages') {
        return {
          ...item,
          badge: unreadMessages > 0 ? unreadMessages : null,
          badgeColor: '#25D366', // WhatsApp green
        };
      }
      if (item.id === 'operations-inbox') {
        return {
          ...item,
          badge: pendingInboxItems > 0 ? pendingInboxItems : null,
          badgeColor: '#0ea5e9', // Blue
        };
      }
      if (item.id === 'calendar') {
        return {
          ...item,
          badge: upcomingCalendarCount > 0 ? upcomingCalendarCount : null,
          badgeColor: '#f97316', // Orange for calendar
        };
      }
      if (item.id === 'pending-apis') {
        return {
          ...item,
          badge: pendingApiCount > 0 ? pendingApiCount : null,
          badgeColor: '#eab308', // Yellow
        };
      }
      return item;
    });
  }, [unreadMessages, pendingInboxItems, upcomingCalendarCount, pendingApiCount, isAccountManager, isAdmin]);

  const filteredNavGroups = React.useMemo(() => {
    // 1. Determine which role to use for navigation (simulated or real)
    const roleToUse = userProfile?.role || 'admin';

    // 2. Fetch the proper navigation structure for that role from the registry
    const baseNavGroups = getNavigationForRole(roleToUse).map(group => ({
      ...group,
      items: group.items.map(item => ({
        ...item,
        id: item.id.replace(/^\//, '') || 'dashboard'
      }))
    }));

    const commandCenterGroup = {
      id: 'command-center',
      label: 'Command Center',
      icon: LayoutDashboard,
      items: [
        { id: 'dashboard-ceo', label: 'Executive Overview', icon: LayoutDashboard },
        { id: 'dashboard-finance', label: 'Finance & Margin', icon: TrendingUp },
        { id: 'dashboard-clinical', label: 'Clinical Ops', icon: Activity },
        { id: 'dashboard-supply', label: 'Supply & Catalog', icon: Package },
      ],
    };

    const externalPortalsGroup = {
      id: 'external-portals',
      label: 'External Portals',
      icon: Globe,
      items: [
        { id: 'portal-doctors', label: 'Doctors Portal', icon: Stethoscope },
        { id: 'portal-patients', label: 'Patients Portal', icon: Users },
        { id: 'portal-dna-patient', label: 'DNA Portal · Patient', icon: HeartPulse },
        { id: 'portal-dna-nutritionist', label: 'DNA Portal · Nutritionist', icon: FlaskConical },
      ],
    };

    // 3. Admin overrides filtering
    if (isAdmin) {
      return [
        commandCenterGroup,
        ...baseNavGroups.filter(group => group.items.length > 0),
        externalPortalsGroup,
      ];
    }

    // 4. Normal Auth logic for non-admin users with specific allowed tabs
    if (!userProfile?.allowedAdminTabs || userProfile.allowedAdminTabs.length === 0) {
      return baseNavGroups.filter(group => group.items.length > 0);
    }

    // Filter by allowedAdminTabs if the user is restricted
    return baseNavGroups.map((group) => ({
      ...group,
      items: group.items.filter((item) => userProfile.allowedAdminTabs.includes(item.id)),
    })).filter((group) => group.items.length > 0);
  }, [userProfile, isAdmin]);

  // Derive active tab from the URL path instead of query params.
  // E.g., /admin/users -> 'users', /admin -> 'dashboard'
  const pathParts = pathname.split('/').filter(Boolean);
  const rawTab = pathParts.length > 1 ? pathParts[1] : 'dashboard';

  // Redirect stale bookmarks (old slugs → new consolidated routes)
  React.useEffect(() => {
    if (ROUTE_ALIASES[rawTab]) {
      router.replace(`/admin/${ROUTE_ALIASES[rawTab]}`);
    }
  }, [rawTab, router]);

  const activeTab = ROUTE_ALIASES[rawTab] ?? rawTab;

  // Flatten allowed tab IDs from the filtered groups
  const allowedNavIds = React.useMemo(() => {
    return filteredNavGroups.flatMap(group => group.items.map(i => i.id));
  }, [filteredNavGroups]);

  React.useEffect(() => {
    // Let admins bypass restrictions
    if (isAdmin) return;

    if (allowedNavIds.length > 0) {
      if (
        !allowedNavIds.includes(activeTab) &&
        activeTab !== 'dashboard' &&
        activeTab !== 'my-profile'
      ) {
        router.push(`/admin/${allowedNavIds[0]}`);
      } else if (activeTab === 'dashboard' && !allowedNavIds.includes('dashboard')) {
        router.push(`/admin/${allowedNavIds[0]}`);
      }
    }
  }, [
    allowedNavIds,
    activeTab,
    router,
    isAdmin
  ]);

  const { navigateTo: navToTab, isPending } = usePortalNavigation();

  const handleSidebarNavigate = useCallback((tabId) => {
    if (COMMAND_CENTER_VIEW_MAP[tabId]) {
      const nextView = COMMAND_CENTER_VIEW_MAP[tabId];
      setActiveDashboardView(nextView);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('atlas-dashboard-view', { detail: nextView }));
      }
      router.push(`/admin/dashboard?view=${encodeURIComponent(nextView)}`);
      return;
    }
    if (EXTERNAL_PORTAL_ROUTES[tabId]) {
      router.push(EXTERNAL_PORTAL_ROUTES[tabId]);
      return;
    }
    navToTab(tabId);
  }, [router, navToTab]);

  const effectiveActiveNavId =
    isAdmin && activeTab === 'dashboard'
      ? (VIEW_TO_NAV_ID[activeDashboardView] || 'dashboard-ceo')
      : activeTab;

  const handleLogout = () => {
    if (logout) logout();
    window.location.href = '/';
  };

  const currentGroup = NAV_GROUPS.find((g) => g.items.some((i) => i.id === activeTab));
  const currentItem =
    currentGroup?.items.find((i) => i.id === activeTab) ??
    PINNED_ITEMS.find((i) => i.id === activeTab);

  return (
    <PanelShell
      sidebarNavGroups={filteredNavGroups}
      sidebarPinnedItems={dynamicPinnedItems}
      activeNavId={effectiveActiveNavId}
      onNavigate={handleSidebarNavigate}
      portalTitle={isAccountManager ? "Clinical Portal" : "Admin Portal"}
      roleContext={isAccountManager ? "account_manager" : "admin"}
      pageContext={{
        activeTab: activeTab,
        label: currentItem?.label || (isAccountManager ? 'Prescripciones' : 'Dashboard'),
        group: currentGroup?.label || (isAccountManager ? 'Gestión Clínica' : 'Overview'),
      }}
      headerActions={
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button
            onClick={handleLogout}
            style={{
              background: 'none',
              border: 'none',
              padding: '0.5rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              marginLeft: '4px',
            }}
            title="Logout"
          >
            <LogOut size={18} color="var(--color-text-secondary)" />
          </button>
        </div>
      }
    >
      <div 
        className="admin-content-inner"
        style={{ 
          padding: 'clamp(0.5rem, 2vw, 1.5rem)', 
          width: '100%', 
          display: 'flex', 
          flexDirection: 'column', 
          flex: 1, 
          minHeight: 0, 
          boxSizing: 'border-box',
          opacity: isPending ? 0.75 : 1,
          transition: 'opacity 150ms cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <React.Suspense fallback={<AdminLoadingFallback />}>
          {activeTab === 'dashboard' && !isAccountManager && (
            <PortalQuickActionsStrip
              role="admin"
              onSelectAction={(id) => handleSidebarNavigate(id)}
            />
          )}
          {children}
        </React.Suspense>
      </div>
    </PanelShell>
  );
}
