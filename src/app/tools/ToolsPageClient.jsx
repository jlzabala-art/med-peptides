'use client';

import React from 'react';
import AdminToolsTab from '@/components/admin/AdminToolsTab';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import {
  LayoutDashboard,
  FileText,
  Calculator,
  FlaskConical,
  Tag,
  Layers,
  Globe,
} from '@/lib/icons';

const TOOLS_RAIL_NAV = [
  { id: 'admin-home', label: 'Admin Console', href: '/admin', icon: LayoutDashboard },
  { id: 'labels-studio', label: 'Labels Studio', href: '/labels', icon: FileText },
  { id: 'pricing-hub', label: 'B2B Price Schedules', href: '/pricing', icon: Tag },
  { id: 'protocols-dir', label: 'Clinical Protocols', href: '/proto', icon: FlaskConical },
  { id: 'calculator', label: 'Reconstitution Guide', href: '/calculator', icon: Calculator },
  { id: 'protocol-finder', label: 'Protocol Finder', href: '/protocol-finder', icon: Layers },
  { id: 'telstar-equip', label: 'Telstar Equipment', href: '/collection/telstar-lyophilizers', icon: Globe },
];

export default function ToolsClient() {
  return (
    <ProtectedRoute requiredRole="admin">
      <div className="atlas-page-bg" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <PublicUnifiedHeader
          track="tools"
          breadcrumb={[
            { label: 'Admin Console', href: '/admin' },
            { label: 'Account Manager & Field Tools' },
          ]}
        />
        <main className="atlas-page-shell" style={{ flex: 1 }}>
          <AtlasLeftRailLayout
            title="Account Manager Hub"
            status="active"
            statusLabel="Admin Ops"
            entityId="ATLAS-TOOLS-HUB"
            storageKey="atlas_rail_tools_hub"
            navTitle="Workspaces"
            navItems={TOOLS_RAIL_NAV}
            activeNavId="admin-home"
            propertiesTitle="Workspace Context"
            properties={[
              { label: 'Scope', value: 'Cross-Portal Ops' },
              { label: 'Security', value: 'Admin Gated' },
            ]}
            mobileTriggerLabel="Workspaces & Tools"
          >
            <AdminToolsTab />
          </AtlasLeftRailLayout>
        </main>
        <PublicUnifiedFooter />
      </div>
    </ProtectedRoute>
  );
}

