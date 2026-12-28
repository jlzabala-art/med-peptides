'use client';

import React from 'react';
import SidebarBlogLink from '@/components/blog/SidebarBlogLink';
import { Award, ShieldCheck, Activity } from '@/lib/icons';
import GcpFilterRail from '@/components/ui/GcpFilterRail';

export default function EternaCollectionSidebar({ lang = 'en', onOpenInquiry = null, onOpenAi = null }) {
  const isEs = lang === 'es';
  const canonicalUrl = 'https://www.atlashealth-services.com/collection/eterna';

  const credentials = [
    {
      icon: ShieldCheck,
      label: 'GDPR / LOPDGDD',
      detail: isEs ? 'Muestras seudonimizadas (18+ bienestar)' : 'Pseudonymized sample processing (18+ wellness)',
    },
    {
      icon: Award,
      label: 'ENISA Startup (ES)',
      detail: isEs ? 'Startquake, S.L. · Gijón, España' : 'Startquake, S.L. · Gijón, Spain',
    },
    {
      icon: Activity,
      label: 'Eurofins / Unilabs',
      detail: isEs ? 'ADN ~700k, AgeScan 35/48 y microbiota' : 'DNA ~700k, AgeScan 35/48 & gut microbiota',
    },
  ];

  const steps = [
    {
      num: '01',
      title: isEs ? 'Elige tu modalidad' : 'Choose Your Modality',
      desc: isEs ? 'ADN, AgeScan, microbiota o anillo inteligente.' : 'DNA, AgeScan blood, microbiota, or smart ring.',
    },
    {
      num: '02',
      title: isEs ? 'Toma con código anónimo' : 'Pseudonymized Sampling',
      desc: isEs ? 'En casa (saliva/heces) o extracción en lab.' : 'At-home saliva/stool or partner lab blood draw.',
    },
    {
      num: '03',
      title: isEs ? 'Análisis en labs europeos' : 'EU Partner Lab Analysis',
      desc: isEs ? 'Eurofins/IBIAN, Unilabs o Lab Dra. Marín.' : 'Eurofins/IBIAN, Unilabs, or Lab Dra. Marín.',
    },
    {
      num: '04',
      title: isEs ? 'Seguimiento en la app' : 'Continuous App Insights',
      desc: isEs ? 'Panel unificado con wearables y alertas.' : 'Unified dashboard with wearables & alerts.',
    },
  ];

  const actions = {
    copyUrl: canonicalUrl,
    copyLabel: isEs ? 'Copiar Enlace ETERNA' : 'Copy ETERNA Link',
    copiedLabel: isEs ? 'Enlace Copiado' : 'Link Copied',
    ...(onOpenInquiry
      ? {
          primaryCta: {
            label: isEs ? 'Solicitar Pack ETERNA' : 'Request ETERNA Partner Pack',
            onClick: onOpenInquiry,
            icon: Award,
          },
        }
      : {}),
    ...(onOpenAi
      ? {
          onOpenAi,
          aiLabel: isEs ? 'Consultar Atlas AI' : 'Consult Atlas AI',
        }
      : {}),
  };

  return (
    <aside style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', position: 'sticky', top: '84px' }}>
      <GcpFilterRail
        asRailContainer={false}
        title="Eterna Diagnostics®"
        subtitle="Startquake, S.L. · Gijón, Spain"
        badge="EU · GDPR"
        credentials={credentials}
        stepsTitle={isEs ? 'Flujo ETERNA en 4 Pasos' : '4-Step ETERNA Workflow'}
        steps={steps}
        actions={actions}
      />
      <div className="gcp-sb-card" style={{ padding: '0.25rem 0.75rem 0.75rem' }}>
        <SidebarBlogLink topic="Genomics Longevity" hints={['longevity', 'epigenetics', 'dna']} lang={lang} />
      </div>
    </aside>
  );
}
