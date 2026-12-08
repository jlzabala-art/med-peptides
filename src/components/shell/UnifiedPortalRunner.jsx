'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import PanelShell from '@/components/shell/PanelShell';
import PortalQuickActionsStrip from '@/components/shell/PortalQuickActionsStrip';
import AdminTabErrorBoundary from '@/components/admin/AdminTabErrorBoundary';
import { useRegisterAtlasContext } from '@/context/AtlasContextProvider';

/**
 * UnifiedPortalRunner
 * ─────────────────────────────────────────────────────────────────────────────
 * Declarative shell engine unifying ClinicHome, PharmacyHome, SupplierHome,
 * and PatientHome onto a single URL-synced PanelShell + ErrorBoundary + Atlas Context.
 */
export default function UnifiedPortalRunner({
  config,
  headerSlot = null,
  wrapperStyle = null,
  children,
}) {
  const router = useRouter();
  const pathname = usePathname() || config?.basePath || '/';

  const pathParts = pathname.split('/').filter(Boolean);
  const activeTab = pathParts.length > 1 ? pathParts[pathParts.length - 1] : 'dashboard';

  useRegisterAtlasContext(
    {
      contextType: 'portal',
      title: `${config?.portalTitle || 'Atlas Portal'} · ${activeTab}`,
      subtitle: config?.roleContext || 'portal',
      contextAnchor: {
        type: 'portal',
        sectionTitle: `${config?.portalTitle || 'Atlas Portal'} (${activeTab})`,
        role: config?.roleContext,
      },
    },
    [config?.portalTitle, config?.roleContext, activeTab]
  );

  return (
    <PanelShell
      allowedRoles={config?.allowedRoles || ['admin']}
      sidebarNavGroups={config?.navGroups || []}
      activeNavId={activeTab}
      onNavigate={(id) => {
        const base = config?.basePath || '/';
        router.push(id === 'dashboard' ? base : `${base}/${id}`);
      }}
      portalTitle={config?.portalTitle || 'Atlas Portal'}
      roleContext={config?.roleContext || 'patient'}
      pageContext={{ activeTab }}
    >
      <div style={wrapperStyle || { padding: 'clamp(0.75rem, 2.5vw, 1.5rem)' }}>
        <AdminTabErrorBoundary tabId={activeTab} tabLabel={activeTab}>
          {typeof headerSlot === 'function' ? headerSlot(activeTab) : headerSlot}
          {activeTab === 'dashboard' && (
            <PortalQuickActionsStrip
              role={config?.roleContext}
              onSelectAction={(id) => {
                const base = config?.basePath || '/';
                router.push(id === 'dashboard' ? base : `${base}/${id}`);
              }}
            />
          )}
          {children}
        </AdminTabErrorBoundary>
      </div>
    </PanelShell>
  );
}
