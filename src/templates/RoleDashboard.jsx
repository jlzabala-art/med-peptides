"use client";

import { useRouter } from 'next/navigation';
import ShieldCheck from 'lucide-react/dist/esm/icons/shield-check';
import ArrowLeft from 'lucide-react/dist/esm/icons/arrow-left';
import Settings from 'lucide-react/dist/esm/icons/settings';
import Search from 'lucide-react/dist/esm/icons/search';
import Globe from 'lucide-react/dist/esm/icons/globe';
import Users from 'lucide-react/dist/esm/icons/users';
import Database from 'lucide-react/dist/esm/icons/database';
import Layers from 'lucide-react/dist/esm/icons/layers';
import PackageSearch from 'lucide-react/dist/esm/icons/package-search';
import MailPlus from 'lucide-react/dist/esm/icons/mail-plus';
import LayoutDashboard from 'lucide-react/dist/esm/icons/layout-dashboard';
import ShoppingCart from 'lucide-react/dist/esm/icons/shopping-cart';
import Activity from 'lucide-react/dist/esm/icons/activity';
import FlaskConical from 'lucide-react/dist/esm/icons/flask-conical';
import LogOut from 'lucide-react/dist/esm/icons/log-out';
import ClipboardList from 'lucide-react/dist/esm/icons/clipboard-list';
import FilePlus from 'lucide-react/dist/esm/icons/file-plus';
/* eslint-disable no-unused-vars, react-hooks/set-state-in-effect */
import React, { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import * as fb from '../firebase';
const db = fb?.db;

import { useAuth } from '../context/AuthContext';

import PanelShell from '../components/shell/PanelShell';
import PortalQuickActionsStrip from '../components/shell/PortalQuickActionsStrip';

import AdminUsersTab from '../components/admin/AdminUsersTab';
import AdminProductsTab from '../components/admin/AdminProductsTab';
import AdminSettingsTab from '../components/admin/AdminSettingsTab';
import AdminInvitationsTab from '../components/admin/AdminInvitationsTab';
import AdminCostsTab from '../components/admin/AdminCostsTab';
import AdminRelationshipsTab from '../components/admin/AdminRelationshipsTab';
import AdminSemanticTab from '../components/admin/AdminSemanticTab';
import AdminPricesTab from '../components/admin/AdminPricesTab';
import AdminProtocolsTab from '../components/admin/AdminProtocolsTab';
import AdminBlueprintsTab from '../components/admin/AdminWorkflowsTab';
import AdminViewsConfigTab from '../components/admin/AdminViewsConfigTab';

// New B2B Modules
import DoctorPatientsTab from '../components/doctor/DoctorPatientsTab';
import DoctorProtocolsTab from '../components/doctor/DoctorProtocolsTab';
import DoctorPrescriptionsTab from '../components/doctor/DoctorPrescriptionsTab';
import AdminPrescriptionsTab from '../components/admin/prescriptions/AdminPrescriptionsTab';
import AdminPrescriptionIntakeTab from '../components/admin/AdminPrescriptionIntakeTab';
import OrdersTab from '../components/admin/OrdersTab';

// Premium loading fallback for workplace modules
function WorkplaceLoadingFallback() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '400px',
        background: 'white',
        borderRadius: '24px',
        border: '1px solid var(--border)',
        padding: '3rem',
        gap: '1.25rem',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div
        className="workplace-pulse-loader"
        style={{
          width: '44px',
          height: '44px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--primary) 0%, #1e40af 100%)',
          animation: 'workplace-pulse 1.6s ease-in-out infinite',
        }}
      />
      <span
        style={{
          fontSize: '0.85rem',
          color: 'var(--text-muted)',
          fontWeight: 700,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
        }}
      >
        Inicializando Módulo de Trabajo...
      </span>
    </div>
  );
}

export default function RoleDashboard({ onBack, defaultTab = '' }) {
  const { isProfessional, loading: authLoading, user, userProfile, activeRole } = useAuth();
  const router = useRouter();
  const [viewConfig, setViewConfig] = useState(null);
  const [configLoading, setConfigLoading] = useState(true);

  // Active tab is now controlled by Next.js router, but fallback to state if not provided
  const [internalTab, setInternalTab] = useState('');
  const activeTab = defaultTab || internalTab;

  const roleKey = activeRole || 'guest';

  // Map of ALL possible tabs and their components/icons
  const TAB_REGISTRY = {
    users: { component: AdminUsersTab, label: 'Users', icon: Users },
    products: { component: AdminProductsTab, label: 'Catalog & Items', icon: PackageSearch },
    costs: { component: AdminCostsTab, label: 'Costs', icon: Database },
    prices: { component: AdminPricesTab, label: 'Prices', icon: Globe },
    relationships: { component: AdminRelationshipsTab, label: 'Relations', icon: Layers },
    semantic: { component: AdminSemanticTab, label: 'Semantic', icon: Search },
    settings: { component: AdminSettingsTab, label: 'Settings', icon: Settings },
    invitations: { component: AdminInvitationsTab, label: 'Invites', icon: MailPlus },
    orders: { component: OrdersTab, label: 'Orders', icon: ShoppingCart },
    patients: { component: DoctorPatientsTab, label: 'Patients', icon: Activity },
    protocols: { component: AdminProtocolsTab, label: 'Global Protocols', icon: ClipboardList },
    doctor_protocols: { component: DoctorProtocolsTab, label: 'My Protocols', icon: FlaskConical },
    blueprints: { component: AdminBlueprintsTab, label: 'Blueprints', icon: LayoutDashboard },
    prescriptions: {
      component: DoctorPrescriptionsTab,
      label: 'Prescriptions',
      icon: ClipboardList,
    },
    admin_prescriptions: {
      component: AdminPrescriptionsTab,
      label: 'Global Prescriptions',
      icon: ClipboardList,
    },
    prescription_intake: {
      component: AdminPrescriptionIntakeTab,
      label: 'Prescription Intake',
      icon: FilePlus,
    },
    views: { component: AdminViewsConfigTab, label: 'Simulate Roles', icon: Layers },
  };

  async function fetchViewConfig(currentRoleKey) {
    try {
      setConfigLoading(true);
      let searchKey = currentRoleKey;
      if (searchKey.endsWith('_pending')) {
        searchKey = searchKey.replace('_pending', '');
      }

      const docRef = doc(db, 'viewConfigs', searchKey);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const configData = docSnap.data();
        setViewConfig(configData);
        const availableTabs = Object.keys(configData.tabs || {});
        if (availableTabs.length > 0) {
          setInternalTab(availableTabs[0]);
        }
      } else {
        console.warn(`No viewConfig found for roleKey: ${searchKey}`);
        // Fallbacks for known missing configs (e.g. after a backup restore)
        let fallbackTabs = {};
        if (searchKey === 'medical_director') {
          fallbackTabs = {
            prescriptions: { order: 1 },
            patients: { order: 2 },
            doctor_protocols: { order: 3 },
            prescription_intake: { order: 4 },
          };
        }
        setViewConfig({ tabs: fallbackTabs });
        if (Object.keys(fallbackTabs).length > 0) {
          setInternalTab(Object.keys(fallbackTabs)[0]);
        }
      }
    } catch (err) {
      console.error('Error fetching viewConfig:', err);
      setViewConfig({ tabs: {} });
    } finally {
      setConfigLoading(false);
    }
  }

  useEffect(() => {
    if (user && roleKey !== 'guest') {
      fetchViewConfig(roleKey);
    }
  }, [user, roleKey]);

  if (authLoading || configLoading) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100vh',
          backgroundColor: '#f1f5f9',
        }}
      >
        <ShieldCheck size={48} className="animate-pulse" color="var(--primary)" />
        <p style={{ marginTop: '1rem', color: 'var(--text-muted)', fontWeight: 600 }}>
          Loading Workplace...
        </p>
      </div>
    );
  }

  if (!isProfessional && roleKey === 'guest') {
    return (
      <div
        style={{
          textAlign: 'center',
          padding: '15vh 2rem',
          minHeight: '100vh',
          backgroundColor: '#f1f5f9',
        }}
      >
        <ShieldCheck size={64} color="var(--error)" style={{ marginBottom: '1rem' }} />
        <h1>Access Denied</h1>
        <p>You do not have access to a professional workplace view.</p>
        <button className="btn btn-primary" onClick={onBack} style={{ marginTop: '2rem' }}>
          Return to Home
        </button>
      </div>
    );
  }

  const enabledTabsKeys = viewConfig?.tabs ? Object.keys(viewConfig.tabs) : [];

  const sidebarNavGroups = [
    {
      id: 'workplace-modules',
      label: 'Workplace Modules',
      items: enabledTabsKeys
        .map((tabKey) => {
          const tabReg = TAB_REGISTRY[tabKey];
          if (!tabReg) return null;
          return {
            id: tabKey,
            label: tabReg.label,
            icon: tabReg.icon,
          };
        })
        .filter(Boolean),
    },
  ];

  return (
    <PanelShell
      allowedRoles={[
        'admin',
        'manager',
        'wholesaler',
        'supplier',
        'clinic',
        'compounding_pharmacy',
        'patient',
        'doctor',
      ]}
      sidebarNavGroups={sidebarNavGroups}
      activeNavId={activeTab}
      onNavigate={(id) => {
        setInternalTab(id);
      }}
      portalTitle="Workplace"
      roleContext={roleKey}
      pageContext={{ activeTab }}
    >
      <div style={{ padding: '2rem' }}>
        <React.Suspense fallback={<WorkplaceLoadingFallback />}>
          {enabledTabsKeys.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '4rem',
                backgroundColor: 'white',
                borderRadius: '12px',
                border: '1px solid var(--border)',
              }}
            >
              <ShieldCheck
                size={48}
                color="var(--primary)"
                style={{ opacity: 0.2, marginBottom: '1rem' }}
              />
              <h3>No Modules Assigned</h3>
              <p style={{ color: 'var(--text-muted)' }}>
                Your profile currently has no active modules assigned. Please contact the
                administrator.
              </p>
            </div>
          ) : (
            (() => {
              const tabConfig = viewConfig.tabs[activeTab];
              const tabReg = TAB_REGISTRY[activeTab];
              if (!tabReg || !tabConfig) return null;
              const Component = tabReg.component;
              return (
                <>
                  {activeTab === enabledTabsKeys[0] && (
                    <PortalQuickActionsStrip
                      role={roleKey}
                      onSelectAction={(id) => {
                        if (viewConfig?.tabs?.[id]) setInternalTab(id);
                        else if (roleKey === 'wholesaler') router.push(`/wholesaler/${id}`);
                      }}
                    />
                  )}
                  <Component {...tabConfig} userId={user.uid} doctorId={user.uid} />
                </>
              );
            })()
          )}
        </React.Suspense>
      </div>
    </PanelShell>
  );
}
