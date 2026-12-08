'use client';

import React from 'react';
import {
  ArrowRight,
  ClipboardList,
  Package,
  Calendar,
  Plus,
  History,
  ShoppingBag,
  Inbox,
  FlaskConical,
  FileText,
  Truck,
  Users,
  Globe,
  TrendingUp,
  Layers,
  Brain,
} from '@/lib/icons';

const ROLE_ACTIONS = {
  patient: {
    heading: 'Quick Actions · Your Health Today',
    accent: '#7c3aed',
    items: [
      {
        id: 'prescriptions',
        title: 'My Prescriptions',
        subtitle: 'Review active dosing & pay pending Rx',
        icon: ClipboardList,
      },
      {
        id: 'orders',
        title: 'My Orders & Tracking',
        subtitle: 'Check delivery status & receipts',
        icon: Package,
      },
      {
        id: 'appointments',
        title: 'Care Team & Calendar',
        subtitle: 'View upcoming visits & message doctor',
        icon: Calendar,
      },
    ],
  },
  clinic: {
    heading: 'Quick Actions · Clinic Operations',
    accent: '#003666',
    items: [
      {
        id: 'new-order',
        title: 'New Clinic Order',
        subtitle: 'Order peptides, IVs & diagnostics fast',
        icon: Plus,
      },
      {
        id: 'order-history',
        title: 'Repeat Past Order',
        subtitle: 'Track or reorder previous shipments',
        icon: History,
      },
      {
        id: 'inventory',
        title: 'Clinic Inventory',
        subtitle: 'Check stock levels & restock items',
        icon: ShoppingBag,
      },
    ],
  },
  compounding_pharmacy: {
    heading: 'Quick Actions · Production & Supply',
    accent: '#0d9488',
    items: [
      {
        id: 'incoming-orders',
        title: 'Production Queue',
        subtitle: 'Incoming Rx & orders to compound today',
        icon: Inbox,
      },
      {
        id: 'formulations',
        title: 'Formulations',
        subtitle: 'Active formulas, SOPs & concentrations',
        icon: FlaskConical,
      },
      {
        id: 'new-order',
        title: 'Buy APIs & Stock',
        subtitle: 'Upstream raw material procurement',
        icon: Plus,
      },
    ],
  },
  supplier: {
    heading: 'Quick Actions · Pending B2B Work',
    accent: '#c2410c',
    items: [
      {
        id: 'rfqs',
        title: 'Open Quote Requests (RFQs)',
        subtitle: 'Submit pricing & availability offers',
        icon: FileText,
      },
      {
        id: 'orders',
        title: 'Wholesale Orders',
        subtitle: 'Confirm & prepare active POs',
        icon: ShoppingBag,
      },
      {
        id: 'shipments',
        title: 'Shipment Tracker',
        subtitle: 'Upload airwaybills & tracking codes',
        icon: Truck,
      },
    ],
  },
  doctor: {
    heading: 'Quick Actions · Clinical Workflow',
    accent: '#0d9488',
    items: [
      {
        id: 'new-prescription',
        title: 'New Prescription',
        subtitle: 'Prescribe protocols or peptides in 2 clicks',
        icon: ClipboardList,
      },
      {
        id: 'patients',
        title: 'My Patients',
        subtitle: 'Review DNA, NAD+ & lab results',
        icon: Users,
      },
      {
        id: 'catalog',
        title: 'Atlas Formulary',
        subtitle: 'Check availability, dosing & pricing',
        icon: ShoppingBag,
      },
    ],
  },
  wholesaler: {
    heading: 'Quick Actions · Partner Growth',
    accent: '#c2410c',
    items: [
      {
        id: 'shared-catalogs',
        title: 'Share Catalog',
        subtitle: 'Create & copy custom client catalog links',
        icon: Globe,
      },
      {
        id: 'orders',
        title: 'Client Orders',
        subtitle: 'Monitor B2B orders & fulfillment',
        icon: Package,
      },
      {
        id: 'commissions',
        title: 'My Commissions',
        subtitle: 'Pending payouts vs. settled statements',
        icon: TrendingUp,
      },
    ],
  },
  admin: {
    heading: 'Daily Operations · Quick Queues',
    accent: '#003666',
    items: [
      {
        id: 'suppliers',
        title: 'Suppliers & Quotations',
        subtitle: 'Compare offers (e.g. ilapo vs. DE Pharma)',
        icon: FileText,
      },
      {
        id: 'prescriptions',
        title: 'Prescriptions & Orders',
        subtitle: 'Review pending payments & dispatch',
        icon: ClipboardList,
      },
      {
        id: 'products',
        title: 'Catalog & Pricing',
        subtitle: 'Manage SKUs, margins & preferred suppliers',
        icon: Layers,
      },
    ],
  },
};

/**
 * PortalQuickActionsStrip — 3-card action bar shown at the top of each
 * role's main Dashboard so users immediately see their top daily tasks.
 */
export default function PortalQuickActionsStrip({ role, onSelectAction }) {
  const config = ROLE_ACTIONS[role];
  if (!config) return null;

  return (
    <section
      aria-label={config.heading}
      style={{
        marginBottom: '20px',
        background: '#ffffff',
        border: '1px solid #dadce0',
        borderRadius: '12px',
        padding: '16px',
      }}
    >
      <div
        style={{
          fontSize: '0.75rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: '#5f6368',
          marginBottom: '12px',
        }}
      >
        {config.heading}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '12px',
        }}
      >
        {config.items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectAction?.(item.id)}
              style={{
                minHeight: '56px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                border: '1px solid #e8eaed',
                background: '#f8f9fa',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'border-color 0.15s ease, background 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '9px',
                    background: '#ffffff',
                    border: '1px solid #dadce0',
                    color: config.accent,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      color: '#202124',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.title}
                  </div>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color: '#5f6368',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.subtitle}
                  </div>
                </div>
              </div>
              <ArrowRight size={16} style={{ color: '#5f6368', flexShrink: 0 }} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
