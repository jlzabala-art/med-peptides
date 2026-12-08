/**
 * atlasClinicalCompendiumPdf.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Master 3-in-1 Bound Clinical Compendium PDF Engine for Atlas Health Services.
 * Combines any selection of:
 *   - Vol. I:   Clinical Lyophilized Peptides (10R Vials)
 *   - Vol. II:  Pre-Filled Multi-Dose Peptide Pens (U-100)
 *   - Vol. III: EU GMP Subcutaneous Hormone Pellets & Surgical Trocars
 *
 * Includes:
 *   - Full-bleed Swiss editorial cover page with optional clinic/physician personalization
 *   - Executive Table of Contents + Clinical Modality Decision Matrix (Vials vs. Pens vs. Pellets)
 *   - Selected volumes with native vector scientific diagrams & peer-reviewed citations
 *   - Institutional Back Cover with real QR verification cards for all 3 live digital formularies
 */

import { jsPDF } from 'jspdf';
import {
  FORMULARY_PALETTE,
  formatPdfMoney,
  generateQrDataUrl,
  drawFullBleedEditorialCover,
  drawAppendixHeading,
  drawModalityDecisionMatrix,
  drawClinicalProtocolChooser,
  drawEditorialBriefBox,
  drawCommercialLogisticsBox,
  drawB2BOrderingGuideBox,
  drawClickableTocBox,
  applyPdfOutlineBookmarks,
  drawInstitutionalBackCover,
  applyInstitutionalFooters,
} from '@/lib/pdf/atlasClinicalFormularyKit';
import { renderPeptidesVolumeIntoDoc } from '@/lib/pdf/peptidesPriceSchedulePdf';
import { renderPensVolumeIntoDoc } from '@/lib/pdf/pensDossierPdf';
import { renderPelletsVolumeIntoDoc } from '@/lib/pdf/pelletsPriceSchedulePdf';
import { FX_RATES_FROM_EUR, CURRENCY_SYMBOLS } from '@/constants/fxRates';

const USD_FX_MULTIPLIER = {
  USD: 1,
  EUR: 0.92,
  AED: 3.6725,
};

export async function buildAtlasClinicalCompendiumPdfBlob({
  peptides = [],
  pens = [],
  pellets = [],
  includePeptides = true,
  includePens = true,
  includePellets = true,
  includePricing = false,
  recipientName = '',
  currency = 'USD',
  isEs = false,
} = {}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const issuedDate = new Date().toISOString().slice(0, 10);
  const currencySymbol = CURRENCY_SYMBOLS[currency] || '$';
  const documentRef = includePricing ? 'ATL-COMP-FORM-2026' : 'ATL-COMP-SCI-2026';

  const activeVolumes = [];
  if (includePeptides && peptides.length > 0) activeVolumes.push('peptides');
  if (includePens && pens.length > 0) activeVolumes.push('pens');
  if (includePellets && pellets.length > 0) activeVolumes.push('pellets');

  doc.setProperties({
    title: isEs
      ? 'Atlas Health Services · Compendio Clínico Maestro (Péptidos, Plumas y Pellets)'
      : 'Atlas Health Services · Master Clinical Compendium (Peptides, Pens & Pellets)',
    subject: 'Unified Clinical Formulary & Scientific Dossier for Licensed Clinics',
    author: 'Atlas Health Services · Clinical Pharmacology & Precision Compounding Division',
    keywords: 'clinical compendium, peptides, peptide pens, hormone pellets, BHRT, EU GMP, atlas health',
    creator: 'Atlas Health Clinical Compendium Engine',
  });

  // Generate real QR codes in parallel
  const [qrMain, qrPeptides, qrPens, qrPellets] = await Promise.all([
    generateQrDataUrl('https://www.atlashealth-services.com/pricing'),
    generateQrDataUrl('https://www.atlashealth-services.com/pricing/peptides'),
    generateQrDataUrl('https://www.atlashealth-services.com/pricing/pens'),
    generateQrDataUrl('https://www.atlashealth-services.com/pricing/pellets'),
  ]);

  const totalFormulations =
    (includePeptides ? peptides.length : 0) +
    (includePens ? pens.length : 0) +
    (includePellets ? pellets.length : 0);

  // ── Page 1: Full-Bleed Swiss Editorial Cover ──
  drawFullBleedEditorialCover(doc, {
    collectionTag: 'ATLAS HEALTH SERVICES · CLINICAL REFERENCE EDITION',
    volumeLabel: isEs
      ? `COMPENDIO CLÍNICO MAESTRO · ${activeVolumes.length} VOLÚMENES`
      : `MASTER CLINICAL COMPENDIUM · ${activeVolumes.length} VOLUMES`,
    title: isEs
      ? 'Péptidos Bioactivos, Plumas 3 mL y Pellets Hormonales'
      : 'Bioactive Peptides, 3 mL Pens & Hormone Pellets',
    subtitle: isEs
      ? 'Compendio técnico-científico unificado para clínicas de longevidad, endocrinología y medicina regenerativa. Perfiles moleculares, farmacocinética, dosificación y estándares analíticos.'
      : 'Unified scientific & clinical formulary for longevity, endocrinology, and regenerative medicine clinics. Molecular profiles, pharmacokinetics, dosing protocols, and analytical standards.',
    recipientName,
    documentRef,
    issuedDate,
    editionLabel: includePricing
      ? isEs
        ? `COMPENDIO + TARIFA INSTITUCIONAL (${currency})`
        : `COMPENDIUM + INSTITUTIONAL FEES (${currency})`
      : isEs
        ? 'DOSSIER CIENTÍFICO MAESTRO · SIN TARIFA'
        : 'MASTER SCIENTIFIC DOSSIER · NON-COMMERCIAL',
    pillars: [
      {
        k: isEs ? 'COBERTURA CLÍNICA' : 'CLINICAL COVERAGE',
        v: `${totalFormulations} ${isEs ? 'Formulaciones Activas' : 'Active Formulations'}`,
      },
      {
        k: isEs ? 'PUREZA Y ESTERILIDAD' : 'PURITY & STERILITY',
        v: 'HPLC >=99.0-99.5% · SAL 10^-6',
      },
      {
        k: isEs ? 'TRAZABILIDAD' : 'TRACEABILITY',
        v: isEs ? 'CoA por lote · cGMP / EU GMP' : 'Lot CoA · cGMP / EU GMP',
      },
    ],
    qrDataUrl: qrMain,
    qrUrlLabel: 'atlashealth-services.com/pricing',
    isEs,
  });

  // ── Page 2: Executive Overview + Interactive TOC + Modality Guidance ──
  doc.addPage();
  let y = drawAppendixHeading(doc, {
    startY: 18,
    kicker: isEs ? 'ÍNDICE EJECUTIVO Y ORIENTACIÓN CLÍNICA' : 'EXECUTIVE OVERVIEW & CLINICAL GUIDANCE',
    title: isEs
      ? 'Arquitectura del Compendio y Selección de Modalidad'
      : 'Compendium Architecture & Therapeutic Modality Selection',
    subtitle: isEs
      ? 'Guía comparativa para seleccionar la vía galénica óptima según perfil del paciente, farmacocinética requerida y adherencia clínica.'
      : 'Comparative clinical framework for selecting the optimal galenic modality by patient profile, pharmacokinetics, and adherence.',
  });

  // Reserve vertical space for the clickable Page 2 TOC box (stamped once final page numbers are known)
  const tocStartY = y;
  const tocPlaceholderH = 11 + Math.max(1, activeVolumes.length) * 9.2 + 6.5;
  y += tocPlaceholderH;

  // 3-Modality Clinical Decision Matrix
  y = drawModalityDecisionMatrix(doc, { startY: y, isEs });

  // 4-Card Clinical Indication Quick Guide (flows to Page 3 if needed)
  y = drawClinicalProtocolChooser(doc, { startY: y + 1, isEs });

  // Institutional Quality Pillar Box
  y = drawEditorialBriefBox(doc, {
    startY: y,
    title: isEs ? 'Compromiso Analítico y Regulatorio de Atlas Health Services' : 'Atlas Health Services Analytical & Quality Commitment',
    paragraphs: [
      isEs
        ? 'Cada modalidad del compendio cuenta con validación analítica independiente por lote (RP-HPLC, espectrometría de masas, ensayo de endotoxinas USP <85> y esterilidad USP <71> / Ph. Eur. SAL 10^-6). Los médicos prescriptores disponen además de herramientas digitales interactivas (calculadora de reconstitución, simulador de dial por clics y monografías completas) accesibles mediante los códigos QR de la contraportada.'
        : 'Every modality in this compendium undergoes independent lot-level analytical release (RP-HPLC purity, mass spectrometry identity, USP <85> endotoxin testing, and USP <71> / Ph. Eur. SAL 10^-6 sterility). Prescribing physicians also have direct access to interactive clinical tools (reconstitution calculator, click-dial pen simulator, and full monographs) via the back-cover QR codes.',
    ],
    accentColor: FORMULARY_PALETTE.teal,
  });

  // Ex-Works & Destination Shipping Schedule (shown ONCE where pricing applies, never repeated on every page)
  if (includePricing) {
    drawCommercialLogisticsBox(doc, {
      startY: y,
      currency,
      currencySymbol,
      isEs,
      volumeType: 'all',
    });
  }

  const usdRate = USD_FX_MULTIPLIER[currency] || 1;
  const onRequestLabel = isEs ? 'Bajo Pedido' : 'On Request';
  const formatPeptideUsdAmount = (usdVal) => {
    const n = Number(usdVal || 0);
    return Number.isFinite(n) && n > 0 ? formatPdfMoney(n * usdRate, currencySymbol) : onRequestLabel;
  };

  const eurRate = FX_RATES_FROM_EUR[currency] || 1;
  const formatPelletEurAmount = (eurVal) => {
    const n = Number(eurVal || 0);
    return Number.isFinite(n) && n > 0 ? formatPdfMoney(n * eurRate, currencySymbol) : onRequestLabel;
  };

  const tocEntries = [];
  const outlineEntries = [
    { title: isEs ? 'Portada Compendio' : 'Compendium Cover', pageNumber: 1 },
    { title: isEs ? 'Índice Ejecutivo y Guía Clínica' : 'Executive Index & Clinical Guide', pageNumber: 2 },
  ];

  let lastEndY = 40;

  // ── Render Selected Volumes Continuously ──
  if (includePeptides && peptides.length > 0) {
    doc.addPage();
    const vol1StartPage = doc.internal.getNumberOfPages();
    tocEntries.push({
      title: isEs ? 'Volumen I — Péptidos Bioactivos Liofilizados (10R)' : 'Volume I — Clinical Lyophilized Peptides (10R)',
      subtitle: isEs
        ? `${peptides.length} formulaciones · CAS, MW, semivida t1/2, estabilidad y literatura PubMed`
        : `${peptides.length} formulations · CAS, MW, t1/2, stability flow & PubMed evidence`,
      targetPage: vol1StartPage,
    });
    outlineEntries.push({
      title: isEs ? 'Vol. I · Péptidos Liofilizados 10R' : 'Vol. I · 10R Lyophilized Peptides',
      pageNumber: vol1StartPage,
    });
    const res1 = renderPeptidesVolumeIntoDoc(doc, {
      products: peptides,
      currency,
      currencySymbol,
      formatPrice: formatPeptideUsdAmount,
      isEs,
      groupByCategory: true,
      includePricing,
      showShippingBox: false,
      documentRef: includePricing ? 'ATL-FORM-PEP-2026' : 'ATL-SCI-PEP-2026',
      issuedDate,
    });
    lastEndY = res1?.endY || (doc.lastAutoTable?.finalY ? doc.lastAutoTable.finalY + 10 : 120);
  }

  if (includePens && pens.length > 0) {
    doc.addPage();
    const vol2StartPage = doc.internal.getNumberOfPages();
    const penVarCount = pens.reduce((sum, p) => sum + (Array.isArray(p.variants) && p.variants.length ? p.variants.length : 1), 0);
    tocEntries.push({
      title: isEs ? 'Volumen II — Plumas Multidosis Precargadas (3 mL)' : 'Volume II — Multi-Dose Pre-Filled Peptide Pens (3 mL)',
      subtitle: isEs
        ? `${penVarCount} presentaciones · Dial mecánico (1 clic = 0.01 mL), dosis por clics y evidencia`
        : `${penVarCount} presentations · Mechanical click-dial (1 click = 0.01 mL) & evidence`,
      targetPage: vol2StartPage,
    });
    outlineEntries.push({
      title: isEs ? 'Vol. II · Plumas Multidosis 3 mL' : 'Vol. II · 3 mL Multi-Dose Pens',
      pageNumber: vol2StartPage,
    });
    const res2 = renderPensVolumeIntoDoc(doc, {
      products: pens,
      lang: isEs ? 'es' : 'en',
      includePricing,
      showShippingBox: false,
      currency,
      currencySymbol,
      formatPrice: formatPelletEurAmount,
      documentRef: includePricing ? 'ATL-FORM-PEN-2026' : 'ATL-SCI-PEN-2026',
      issuedDate,
    });
    lastEndY = res2?.endY || (doc.lastAutoTable?.finalY ? doc.lastAutoTable.finalY + 10 : 120);
  }

  if (includePellets && pellets.length > 0) {
    doc.addPage();
    const vol3StartPage = doc.internal.getNumberOfPages();
    tocEntries.push({
      title: isEs ? 'Volumen III — Pellets Hormonales Subcutáneos (EU GMP)' : 'Volume III — EU GMP Subcutaneous Hormone Pellets',
      subtitle: isEs
        ? `${pellets.length} formulaciones + kits trócar · Orden cero, ventanas séricas y protocolo`
        : `${pellets.length} formulations + trocar kits · Zero-order PK curve & surgical protocol`,
      targetPage: vol3StartPage,
    });
    outlineEntries.push({
      title: isEs ? 'Vol. III · Pellets Hormonales EU GMP' : 'Vol. III · EU GMP Hormone Pellets',
      pageNumber: vol3StartPage,
    });
    const res3 = renderPelletsVolumeIntoDoc(doc, {
      products: pellets,
      currency,
      currencySymbol,
      formatPrice: formatPelletEurAmount,
      isEs,
      includePricing,
      showShippingBox: false,
      documentRef: includePricing ? 'ATL-FORM-PEL-2026' : 'ATL-SCI-PEL-2026',
      issuedDate,
    });
    lastEndY = res3?.endY || (doc.lastAutoTable?.finalY ? doc.lastAutoTable.finalY + 10 : 120);
  }

  // Actionable B2B Ordering Summary right before Back Cover
  drawB2BOrderingGuideBox(doc, {
    startY: Math.max(40, lastEndY + 4),
    currency,
    isEs,
    includePricing,
  });
  outlineEntries.push({
    title: includePricing
      ? isEs ? 'Guía de Pedido B2B' : 'B2B Ordering Guide'
      : isEs ? 'Acceso Prescriptor' : 'Prescriber Access',
    pageNumber: doc.internal.getNumberOfPages(),
  });

  // Stamp interactive Page 2 Clickable Table of Contents now that start pages are finalized
  drawClickableTocBox(doc, {
    pageNumber: 2,
    startY: tocStartY,
    items: tocEntries,
    isEs,
  });

  // ── Institutional Back Cover with QR Verification Cards ──
  drawInstitutionalBackCover(doc, {
    isEs,
    documentRef,
    issuedDate,
    qrCards: [
      {
        title: isEs ? 'Vol. I · Peptidos 10R' : 'Vol. I · Lyophilized Peptides',
        pathLabel: '/pricing/peptides',
        qrDataUrl: qrPeptides,
      },
      {
        title: isEs ? 'Vol. II · Plumas 3 mL' : 'Vol. II · Multi-Dose Pens',
        pathLabel: '/pricing/pens',
        qrDataUrl: qrPens,
      },
      {
        title: isEs ? 'Vol. III · Pellets EU GMP' : 'Vol. III · Hormone Pellets',
        pathLabel: '/pricing/pellets',
        qrDataUrl: qrPellets,
      },
    ],
  });
  outlineEntries.push({
    title: isEs ? 'Contraportada y Verificación QR' : 'Back Cover & QR Verification',
    pageNumber: doc.internal.getNumberOfPages(),
  });
  applyPdfOutlineBookmarks(doc, outlineEntries);

  // ── Running Footers across all content pages (skip Page 1 Cover & Final Back Cover) ──
  const totalPages = doc.internal.getNumberOfPages();
  applyInstitutionalFooters(doc, {
    rightUrl: 'https://www.atlashealth-services.com/pricing',
    isEs,
    includePricing,
    skipPages: [1, totalPages],
  });

  return doc.output('blob');
}
