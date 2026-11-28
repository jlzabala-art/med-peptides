import React from 'react';
import ProtocolFinderShell from './ProtocolFinderShell';
import PublicUnifiedHeader from '../../components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '../../components/shared/PublicUnifiedFooter';
import ClinicalFormatSwitcher from '../../components/pricing/shared/ClinicalFormatSwitcher';

export const metadata = {
  title: 'Asistente de Prescripción & Protocol Finder | Atlas App',
  description: 'Buscador guiado inteligente de protocolos clínicos y péptidos según objetivos terapéuticos.',
};

export default function ProtocolFinderPage() {
  return (
    <div className="atlas-page-bg" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicUnifiedHeader
        track="protocols"
        breadcrumb={[
          { label: 'Clinical Suite', href: '/proto' },
          { label: 'Protocol Finder' },
        ]}
      />
      <ClinicalFormatSwitcher activeFormat="protocols" />

      <main className="atlas-page-shell" style={{ flex: 1 }}>
        <ProtocolFinderShell />
      </main>

      <PublicUnifiedFooter track="protocols" />
    </div>
  );
}

