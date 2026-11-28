'use client';

import React from 'react';
import { BookOpen, Calculator, FlaskConical, FileText, Syringe } from '@/lib/icons';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';

/**
 * GuideLeftRailShell
 * -----------------------------------------------------------------------------
 * Always-left 4-zone contextual rail wrapper for Clinical Guides (/guides/*).
 * Enforces Golden Rule #75 (all sidebars on the left; mobile drawer < 1024px).
 */
export default function GuideLeftRailShell({
  title = 'Clinical Guide',
  statusLabel = 'Clinical Reference',
  entityId = '',
  sections = [], // [{ id, label }]
  isEs = false,
  primaryHref = '/pricing/peptides',
  primaryLabel = '',
  children,
}) {
  const navItems = [
    ...sections.map((sec) => ({
      id: sec.id,
      label: sec.label,
      icon: BookOpen,
      onClick: () => {
        if (typeof window !== 'undefined') {
          const el = document.getElementById(sec.id);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      },
    })),
  ];

  const links = [
    {
      label: isEs ? 'Reconstitución y Plumas' : 'Reconstitution & Pens',
      href: `/guides/peptide-reconstitution-dosing${isEs ? '?lang=es' : ''}`,
      icon: Syringe,
    },
    {
      label: isEs ? 'Comparativa de Protocolos' : 'Protocols Comparison',
      href: `/guides/peptide-protocols-comparison${isEs ? '?lang=es' : ''}`,
      icon: FlaskConical,
    },
    {
      label: isEs ? 'Implantes Hormonales (Pellets)' : 'Hormone Pellet Implantation',
      href: `/guides/hormone-pellets-implantation${isEs ? '?lang=es' : ''}`,
      icon: FileText,
    },
    {
      label: isEs ? 'Calculadora Clínica' : 'Reconstitution Calculator',
      href: '/calculator',
      icon: Calculator,
    },
  ];

  return (
    <AtlasLeftRailLayout
      title={title}
      status="published"
      statusLabel={statusLabel}
      entityId={entityId}
      navTitle={isEs ? 'Contenido de la Guía' : 'Guide Sections'}
      navItems={navItems}
      propertiesTitle={isEs ? 'Estándar Clínico' : 'Clinical Standard'}
      properties={[
        { label: isEs ? 'Calidad' : 'Quality', value: 'EU GMP / cGMP' },
        { label: isEs ? 'Estabilidad' : 'Stability', value: '2°C–8°C (28d)' },
      ]}
      primaryAction={{
        label: primaryLabel || (isEs ? 'Explorar Tarifas' : 'View Price Schedules'),
        href: primaryHref,
      }}
      links={links}
      storageKey="atlas_guides_left_rail_v1"
      mobileTriggerLabel={isEs ? 'Índice y Guías' : 'Guide Index & Links'}
    >
      {children}
    </AtlasLeftRailLayout>
  );
}
