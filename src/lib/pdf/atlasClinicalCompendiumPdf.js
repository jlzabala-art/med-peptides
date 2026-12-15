import React from 'react';
import { buildPeptidesScheduleData } from '@/lib/pdf/peptidesPriceSchedulePdf';
import { buildPensScheduleData } from '@/lib/pdf/pensDossierPdf';
import { buildPelletsScheduleData } from '@/lib/pdf/pelletsPriceSchedulePdf';
import { AtlasGenericReportDocument, renderReactPdfBlob } from '../../pdf/index.js';

/**
 * Master Clinical Compendium PDF Engine (Vol. I Peptides, Vol. II Pens, Vol. III Pellets)
 * consolidated onto declarative @react-pdf/renderer (AtlasGenericReportDocument).
 */
export async function buildAtlasClinicalCompendiumPdfBlob({
  peptides = [],
  pens = [],
  pellets = [],
  includeVolumes = ['peptides', 'pens', 'pellets'],
  currency = 'EUR',
  formatPrice,
  includePricing = true,
  isEs = false,
  recipientName = '',
  documentRef = 'ATL-COMPENDIUM-2026',
} = {}) {
  const active = new Set(includeVolumes);
  const sections = [];

  if (active.has('peptides')) {
    const pep = buildPeptidesScheduleData({ products: peptides, currency, formatPrice, isEs, includePricing });
    sections.push({
      title: isEs ? 'Volumen I · Péptidos Liofilizados' : 'Volume I · Lyophilized Peptides',
      columns: pep.columns,
      rows: pep.rows,
    });
  }

  if (active.has('pens')) {
    const pen = buildPensScheduleData({ products: pens, currency, formatPrice, isEs, includePricing });
    sections.push({
      title: isEs ? 'Volumen II · Plumas Multidosis (U-100)' : 'Volume II · Multi-Dose Peptide Pens (U-100)',
      columns: pen.columns,
      rows: pen.rows,
    });
  }

  if (active.has('pellets')) {
    const pel = buildPelletsScheduleData({ products: pellets, currency, formatPrice, isEs, includePricing });
    sections.push({
      title: isEs ? 'Volumen III · Pellets Hormonales' : 'Volume III · Subcutaneous Hormone Pellets',
      columns: pel.columns,
      rows: pel.rows,
    });
  }

  const docEl = React.createElement(AtlasGenericReportDocument, {
    eyebrow: 'ATLAS CLINICAL FORMULARY COMPENDIUM',
    title: isEs ? 'Compendio Clínico Atlas Health' : 'Atlas Health Master Formulary Compendium',
    subtitle: recipientName
      ? `${isEs ? 'Preparado para' : 'Prepared for'}: ${recipientName} · ${currency}`
      : `${sections.length} Volumes · ${currency}`,
    documentCode: documentRef,
    badges: [
      includePricing ? `${currency} Schedule` : 'Scientific Dossier',
      `${sections.length} Active Volumes`,
    ],
    calloutTitle: isEs ? 'Alcance del Compendio' : 'Compendium Scope',
    calloutItems: sections.map((s) => `${s.title}: ${s.rows.length} items`),
    sections,
  });

  return renderReactPdfBlob(docEl);
}
