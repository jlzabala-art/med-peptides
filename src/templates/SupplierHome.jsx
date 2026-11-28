"use client";

import React from 'react';
import { Globe } from '@/lib/icons';
import { useAuth } from '../context/AuthContext';
import UnifiedPortalRunner from '../components/shell/UnifiedPortalRunner';
import DashboardEngine from '../engine/DashboardEngine';
import { SUPPLIER_PORTAL_CONFIG } from '../config/portals/portalConfigs';

export const SUPPLIER_NAV_GROUPS = SUPPLIER_PORTAL_CONFIG.navGroups;

export function SupplierDashboardTab({ userProfile }) {
  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', paddingBottom: '4rem' }}>
      <div style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: 'clamp(2rem, 5vw, 2.75rem)', fontWeight: 900, color: 'var(--primary)', margin: 0, letterSpacing: '-0.02em' }}>
            <Globe size={36} /> Supplier Portal
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', fontWeight: 500, marginTop: '0.5rem' }}>
            Corporate B2B Management (Raw Material Sales & Bulk Distribution).
          </p>
        </div>
        <div style={{ background: 'white', padding: '1rem 1.5rem', borderRadius: '16px', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', fontWeight: 800 }}>
            {userProfile?.firstName?.[0] || 'S'}
          </div>
          <div>
            <div style={{ fontWeight: 800, color: 'var(--text-main)' }}>
              {userProfile?.firstName} {userProfile?.lastName}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Supplier
            </div>
          </div>
        </div>
      </div>
      <DashboardEngine role="supplier" dataContext={{}} />
    </div>
  );
}

export function PlaceholderTab() {
  return (
    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
      <h2 style={{ marginBottom: '1rem' }}>Coming Soon</h2>
      <p>This module is under development.</p>
    </div>
  );
}

export const SupplierHomeContext = React.createContext({});

export default function SupplierHome({ children }) {
  const { userProfile } = useAuth();
  return (
    <UnifiedPortalRunner config={SUPPLIER_PORTAL_CONFIG}>
      <SupplierHomeContext.Provider value={{ userProfile }}>{children}</SupplierHomeContext.Provider>
    </UnifiedPortalRunner>
  );
}
