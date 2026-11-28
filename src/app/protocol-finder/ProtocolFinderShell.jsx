'use client';

import React from 'react';
import { FlaskConical, Calculator, Layers, Tag } from '@/lib/icons';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import ClinicalProtocolFinderWizard from '@/components/guided/ClinicalProtocolFinderWizard';

const FINDER_RAIL_ITEMS = [
  { id: 'finder', label: 'Protocol Finder', href: '/protocol-finder', icon: Layers },
  { id: 'protocols', label: 'Protocols Directory', href: '/proto', icon: FlaskConical },
  { id: 'calculator', label: 'Dosing Calculator', href: '/calculator', icon: Calculator },
  { id: 'pricing', label: 'B2B Price Schedules', href: '/pricing', icon: Tag },
];

export default function ProtocolFinderShell() {
  return (
    <AtlasLeftRailLayout
      title="Protocol Finder"
      status="published"
      statusLabel="Guided AI"
      entityId="ATLAS-FINDER-V2"
      storageKey="atlas_rail_protocol_finder"
      navTitle="Clinical Discovery"
      navItems={FINDER_RAIL_ITEMS}
      activeNavId="finder"
      propertiesTitle="Discovery Mode"
      properties={[
        { label: 'Engine', value: 'Algolia + SSOT' },
        { label: 'Audience', value: 'Practitioners' },
      ]}
      mobileTriggerLabel="Discovery Menu"
    >
      <div style={{ maxWidth: '860px', marginBottom: '1.25rem' }}>
        <h1 style={{ fontSize: '1.55rem', fontWeight: 800, color: '#003666', margin: '0 0 0.4rem' }}>
          Clinical Discovery &amp; Protocol Finder
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.92rem', margin: 0 }}>
          Descubre protocolos regenerativos validados y combinaciones de compuestos según el perfil del paciente.
        </p>
      </div>

      <ClinicalProtocolFinderWizard />
    </AtlasLeftRailLayout>
  );
}
