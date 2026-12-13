/**
 * atlasClinicalCompendiumPdf.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Master Clinical Compendium PDF Engine for Atlas Health Services.
 * Dynamically adapts cover, TOC/matrix, ordering terms, footer URLs, and
 * institutional back cover to the exact volume(s) selected:
 *   - Vol. I:   Clinical Lyophilized Peptides (10R Vials)
 *   - Vol. II:  Pre-Filled Multi-Dose Peptide Pens (U-100)
 *   - Vol. III: EU GMP Subcutaneous Hormone Pellets & Surgical Trocars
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

function buildVolumeMeta({ activeVolumes, peptides, pens, pellets, includePricing, currency, isEs }) {
  const penVarCount = pens.reduce(
    (sum, p) => sum + (Array.isArray(p.variants) && p.variants.length ? p.variants.length : 1),
    0
  );

  const singleSpecs = {
    peptides: {
      docRef: includePricing ? 'ATL-FORM-PEP-2026' : 'ATL-SCI-PEP-2026',
      docTitle: isEs
        ? 'Atlas Health Services · Formulario Clínico de Péptidos Liofilizados (Vol. I)'
        : 'Atlas Health Services · Clinical Lyophilized Peptides Formulary (Vol. I)',
      volumeLabel: isEs ? 'VOLUMEN I · PÉPTIDOS LIOFILIZADOS (10R)' : 'VOLUME I · CLINICAL LYOPHILIZED PEPTIDES (10R)',
      title: isEs ? 'Péptidos Bioactivos Liofilizados' : 'Bioactive Lyophilized Peptides',
      subtitle: isEs
        ? 'Viales estériles 10R con pureza >=99.0% RP-HPLC, trazabilidad CAS/MW, estabilidad y evidencia clínica PubMed.'
        : 'Sterile 10R vials with >=99.0% RP-HPLC purity, CAS/MW specifications, stability profiles, and PubMed citations.',
      pillars: [
        { k: isEs ? 'COBERTURA CLÍNICA' : 'CLINICAL COVERAGE', v: `${peptides.length} ${isEs ? 'Péptidos 10R' : '10R Peptides'}` },
        { k: isEs ? 'PUREZA Y ESTERILIDAD' : 'PURITY & STERILITY', v: 'HPLC >=99.0% · USP <71>' },
        { k: isEs ? 'CONSERVACIÓN' : 'COLD CHAIN', v: '-20 °C / 2-8 °C · CoA' },
      ],
      publicUrl: includePricing
        ? 'https://www.atlashealth-services.com/pricing/peptides'
        : 'https://www.atlashealth-services.com/guides/peptide-reconstitution-dosing',
      qrLabel: includePricing ? 'atlashealth-services.com/pricing/peptides' : 'atlashealth-services.com/guides/peptide-reconstitution-dosing',
      backIntro: isEs
        ? 'Escanee el código QR para acceder a monografías completas de péptidos 10R, calculadora de reconstitución y disponibilidad institucional.'
        : 'Scan the QR code below to access interactive 10R peptide monographs, reconstitution calculator, and live institutional availability.',
    },
    pens: {
      docRef: includePricing ? 'ATL-FORM-PEN-2026' : 'ATL-SCI-PEN-2026',
      docTitle: isEs
        ? 'Atlas Health Services · Dossier de Plumas Multidosis 3 mL (Vol. II)'
        : 'Atlas Health Services · 3 mL Multi-Dose Peptide Pens Dossier (Vol. II)',
      volumeLabel: isEs ? 'VOLUMEN II · PLUMAS MULTIDOSIS 3 mL (U-100)' : 'VOLUME II · 3 mL MULTI-DOSE PEPTIDE PENS (U-100)',
      title: isEs ? 'Plumas Multidosis Precargadas 3 mL' : '3 mL Multi-Dose Pre-Filled Pens',
      subtitle: isEs
        ? 'Cartuchos líquidos listos para usar con dial mecánico de precisión (1 clic = 0.01 mL) y protocolos terapéuticos combinados.'
        : 'Ready-to-use liquid cartridges with precision mechanical click-dial (1 click = 0.01 mL) and multi-phase therapeutic bundles.',
      pillars: [
        { k: isEs ? 'COBERTURA CLÍNICA' : 'CLINICAL COVERAGE', v: `${penVarCount} ${isEs ? 'Presentaciones' : 'Presentations'}` },
        { k: isEs ? 'PRECISIÓN MECÁNICA' : 'DOSING PRECISION', v: '1 clic = 0.01 mL · U-100' },
        { k: isEs ? 'CADENA DE FRÍO' : 'COLD CHAIN', v: '2-8 °C · BUD 30d · CoA' },
      ],
      publicUrl: includePricing
        ? 'https://www.atlashealth-services.com/pricing/pens'
        : 'https://www.atlashealth-services.com/proto',
      qrLabel: includePricing ? 'atlashealth-services.com/pricing/pens' : 'atlashealth-services.com/proto',
      backIntro: isEs
        ? 'Escanee el código QR para consultar fichas clínicas de plumas 3 mL, simulador interactivo de dial por clics y disponibilidad en tiempo real.'
        : 'Scan the QR code below to access 3 mL pen clinical monographs, interactive click-dial simulator, and live availability.',
    },
    pellets: {
      docRef: includePricing ? 'ATL-FORM-PEL-2026' : 'ATL-SCI-PEL-2026',
      docTitle: isEs
        ? 'Atlas Health Services · Formulario de Pellets Hormonales Subcutáneos EU GMP (Vol. III)'
        : 'Atlas Health Services · EU GMP Subcutaneous Hormone Pellets Formulary (Vol. III)',
      volumeLabel: isEs ? 'VOLUMEN III · IMPLANTES SUBCUTÁNEOS EU GMP' : 'VOLUME III · EU GMP SUBCUTANEOUS IMPLANTS',
      title: isEs ? 'Pellets Hormonales Subcutáneos Bioidénticos' : 'Bioidentical Hormone Pellets',
      subtitle: isEs
        ? 'Cilindros cristalinos sin aglutinantes, esterilización terminal E-Beam (SAL 10^-6), farmacocinética de orden cero e instrumental quirúrgico de trócar.'
        : 'Binder-free crystalline subcutaneous implants, terminal E-Beam sterility (SAL 10^-6), zero-order release kinetics, and sterile surgical trocar kits.',
      pillars: [
        { k: isEs ? 'COBERTURA CLÍNICA' : 'CLINICAL COVERAGE', v: `${pellets.length} ${isEs ? 'Formulaciones + Trócar' : 'Formulations + Trocars'}` },
        { k: isEs ? 'ESTERILIDAD Y PUREZA' : 'PURITY & STERILITY', v: 'EU GMP >=99.5% · SAL 10^-6' },
        { k: isEs ? 'CINÉTICA Y CONSERVACIÓN' : 'KINETICS & STORAGE', v: isEs ? 'Orden Cero 3.5-6 m · 15-25 °C' : 'Zero-Order 3.5-6 mo · 15-25 °C' },
      ],
      publicUrl: includePricing
        ? 'https://www.atlashealth-services.com/pricing/pellets'
        : 'https://www.atlashealth-services.com/guides/hormone-pellets-implantation',
      qrLabel: includePricing ? 'atlashealth-services.com/pricing/pellets' : 'atlashealth-services.com/guides/hormone-pellets-implantation',
      backIntro: isEs
        ? 'Escanee el código QR para abrir la guía interactiva de implantación con trócar, ventanas séricas de seguimiento y disponibilidad institucional de pellets EU GMP.'
        : 'Scan the QR code below to open the interactive trocar implantation guide, serum monitoring targets, and live EU GMP pellet availability.',
    },
  };

  if (activeVolumes.length === 1 && singleSpecs[activeVolumes[0]]) {
    return { isSingle: true, ...singleSpecs[activeVolumes[0]] };
  }

  const nameMapEs = { peptides: 'Péptidos 10R', pens: 'Plumas 3 mL', pellets: 'Pellets Hormonales' };
  const nameMapEn = { peptides: 'Bioactive Peptides', pens: '3 mL Pens', pellets: 'Hormone Pellets' };
  const joinedEs = activeVolumes.map((v) => nameMapEs[v]).join(activeVolumes.length === 2 ? ' y ' : ', ');
  const joinedEn = activeVolumes.map((v) => nameMapEn[v]).join(activeVolumes.length === 2 ? ' & ' : ', ');

  const totalFormulations =
    (activeVolumes.includes('peptides') ? peptides.length : 0) +
    (activeVolumes.includes('pens') ? pens.length : 0) +
    (activeVolumes.includes('pellets') ? pellets.length : 0);

  const countWordEs = activeVolumes.length === 3 ? 'COMPENDIO CLÍNICO MAESTRO · 3 VOLÚMENES' : `COMPENDIO CLÍNICO · ${activeVolumes.length} VOLÚMENES`;
  const countWordEn = activeVolumes.length === 3 ? 'MASTER CLINICAL COMPENDIUM · 3 VOLUMES' : `CLINICAL COMPENDIUM · ${activeVolumes.length} VOLUMES`;

  const backToolsEs = [
    activeVolumes.includes('peptides') ? 'calculadora de reconstitución' : null,
    activeVolumes.includes('pens') ? 'simulador interactivo de dial por clics' : null,
    activeVolumes.includes('pellets') ? 'guía de implantación con trócar' : null,
  ].filter(Boolean);
  const backToolsEn = [
    activeVolumes.includes('peptides') ? 'peptide reconstitution calculator' : null,
    activeVolumes.includes('pens') ? 'click-dial pen simulator' : null,
    activeVolumes.includes('pellets') ? 'trocar implantation guide' : null,
  ].filter(Boolean);

  return {
    isSingle: false,
    docRef: includePricing ? 'ATL-COMP-FORM-2026' : 'ATL-COMP-SCI-2026',
    docTitle: isEs
      ? `Atlas Health Services · Compendio Clínico (${joinedEs})`
      : `Atlas Health Services · Clinical Compendium (${joinedEn})`,
    volumeLabel: isEs ? countWordEs : countWordEn,
    title: isEs
      ? activeVolumes.length === 3 ? 'Péptidos Bioactivos, Plumas 3 mL y Pellets Hormonales' : joinedEs
      : activeVolumes.length === 3 ? 'Bioactive Peptides, 3 mL Pens & Hormone Pellets' : joinedEn,
    subtitle: isEs
      ? 'Compendio técnico-científico unificado para clínicas de longevidad, endocrinología y medicina regenerativa. Perfiles moleculares, farmacocinética, dosificación y estándares analíticos.'
      : 'Unified scientific & clinical formulary for longevity, endocrinology, and regenerative medicine clinics. Molecular profiles, pharmacokinetics, dosing protocols, and analytical standards.',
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
    publicUrl: includePricing
      ? 'https://www.atlashealth-services.com/pricing/compendium'
      : 'https://www.atlashealth-services.com/proto',
    qrLabel: includePricing ? 'atlashealth-services.com/pricing/compendium' : 'atlashealth-services.com/proto',
    backIntro: isEs
      ? `Escanee cualquiera de los códigos QR para consultar monografías completas, ${backToolsEs.join(', ')} y disponibilidad actualizada en tiempo real.`
      : `Scan any QR code below to access interactive monographs, ${backToolsEn.join(', ')}, and live institutional availability.`,
  };
}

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

  const activeVolumes = [];
  if (includePeptides && peptides.length > 0) activeVolumes.push('peptides');
  if (includePens && pens.length > 0) activeVolumes.push('pens');
  if (includePellets && pellets.length > 0) activeVolumes.push('pellets');

  const meta = buildVolumeMeta({
    activeVolumes,
    peptides,
    pens,
    pellets,
    includePricing,
    currency,
    isEs,
  });

  doc.setProperties({
    title: meta.docTitle,
    subject: 'Unified Clinical Formulary & Scientific Dossier for Licensed Clinics',
    author: 'Atlas Health Services · Clinical Pharmacology & Precision Compounding Division',
    keywords: 'clinical compendium, peptides, peptide pens, hormone pellets, BHRT, EU GMP, atlas health',
    creator: 'Atlas Health Clinical Compendium Engine',
  });

  // Generate QR codes only for the active URLs
  const peptidesQrUrl = includePricing
    ? 'https://www.atlashealth-services.com/pricing/peptides'
    : 'https://www.atlashealth-services.com/guides/peptide-reconstitution-dosing';
  const pensQrUrl = includePricing
    ? 'https://www.atlashealth-services.com/pricing/pens'
    : 'https://www.atlashealth-services.com/proto';
  const pelletsQrUrl = includePricing
    ? 'https://www.atlashealth-services.com/pricing/pellets'
    : 'https://www.atlashealth-services.com/guides/hormone-pellets-implantation';

  const [qrMain, qrPeptides, qrPens, qrPellets] = await Promise.all([
    generateQrDataUrl(meta.publicUrl),
    activeVolumes.includes('peptides') ? generateQrDataUrl(peptidesQrUrl) : Promise.resolve(null),
    activeVolumes.includes('pens') ? generateQrDataUrl(pensQrUrl) : Promise.resolve(null),
    activeVolumes.includes('pellets') ? generateQrDataUrl(pelletsQrUrl) : Promise.resolve(null),
  ]);

  // ── Page 1: Full-Bleed Swiss Editorial Cover (tailored to selected volume(s)) ──
  drawFullBleedEditorialCover(doc, {
    collectionTag: meta.isSingle
      ? 'ATLAS CLINICAL FORMULARY COLLECTION'
      : 'ATLAS HEALTH SERVICES · CLINICAL REFERENCE EDITION',
    volumeLabel: meta.volumeLabel,
    title: meta.title,
    subtitle: meta.subtitle,
    recipientName,
    documentRef: meta.docRef,
    issuedDate,
    editionLabel: includePricing
      ? isEs
        ? `${meta.isSingle ? 'FORMULARIO' : 'COMPENDIO'} + TARIFA INSTITUCIONAL (${currency})`
        : `${meta.isSingle ? 'FORMULARY' : 'COMPENDIUM'} + INSTITUTIONAL FEES (${currency})`
      : isEs
        ? `${meta.isSingle ? 'DOSSIER CIENTÍFICO' : 'DOSSIER CIENTÍFICO MAESTRO'} · SIN TARIFA`
        : `${meta.isSingle ? 'SCIENTIFIC DOSSIER' : 'MASTER SCIENTIFIC DOSSIER'} · NON-COMMERCIAL`,
    pillars: meta.pillars,
    qrDataUrl: qrMain,
    qrUrlLabel: meta.qrLabel,
    isEs,
  });

  const outlineEntries = [
    {
      title: meta.isSingle ? (isEs ? 'Portada del Volumen' : 'Volume Cover') : (isEs ? 'Portada Compendio' : 'Compendium Cover'),
      pageNumber: 1,
    },
  ];
  const tocEntries = [];
  let tocStartY = 0;

  // ── Page 2: Executive Overview + TOC + Modality Matrix ONLY when >=2 volumes are selected ──
  if (!meta.isSingle) {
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

    tocStartY = y;
    const tocPlaceholderH = 11 + Math.max(1, activeVolumes.length) * 9.2 + 6.5;
    y += tocPlaceholderH;

    y = drawModalityDecisionMatrix(doc, { startY: y, isEs, activeVolumes });
    y = drawClinicalProtocolChooser(doc, { startY: y + 1, isEs });

    y = drawEditorialBriefBox(doc, {
      startY: y,
      title: isEs ? 'Compromiso Analítico y Regulatorio de Atlas Health Services' : 'Atlas Health Services Analytical & Quality Commitment',
      paragraphs: [
        isEs
          ? 'Cada modalidad del compendio cuenta con validación analítica independiente por lote (RP-HPLC, espectrometría de masas, ensayo de endotoxinas USP <85> y esterilidad USP <71> / Ph. Eur. SAL 10^-6). Los códigos QR de la contraportada permiten acceder directamente a las herramientas clínicas digitales de los volúmenes incluidos.'
          : 'Every modality in this compendium undergoes independent lot-level analytical release (RP-HPLC purity, mass spectrometry identity, USP <85> endotoxin testing, and USP <71> / Ph. Eur. SAL 10^-6 sterility). Direct access to digital clinical tools for the included volumes is provided via the back-cover QR codes.',
      ],
      accentColor: FORMULARY_PALETTE.teal,
    });

    if (includePricing) {
      drawCommercialLogisticsBox(doc, {
        startY: y,
        currency,
        currencySymbol,
        isEs,
        volumeType: 'all',
      });
    }

    outlineEntries.push({
      title: isEs ? 'Índice Ejecutivo y Guía Clínica' : 'Executive Index & Clinical Guide',
      pageNumber: 2,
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

  let lastEndY = 40;

  // ── Render Selected Volumes ──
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
      showShippingBox: meta.isSingle,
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
      showShippingBox: meta.isSingle,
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
      showShippingBox: meta.isSingle,
      documentRef: includePricing ? 'ATL-FORM-PEL-2026' : 'ATL-SCI-PEL-2026',
      issuedDate,
    });
    lastEndY = res3?.endY || (doc.lastAutoTable?.finalY ? doc.lastAutoTable.finalY + 10 : 120);
  }

  // Actionable Ordering / Prescriber Summary right before Back Cover (scoped to activeVolumes)
  drawB2BOrderingGuideBox(doc, {
    startY: Math.max(40, lastEndY + 4),
    currency,
    isEs,
    includePricing,
    activeVolumes,
  });
  outlineEntries.push({
    title: includePricing
      ? isEs ? 'Guía de Pedido B2B' : 'B2B Ordering Guide'
      : isEs ? 'Acceso Prescriptor' : 'Prescriber Access',
    pageNumber: doc.internal.getNumberOfPages(),
  });

  if (!meta.isSingle) {
    drawClickableTocBox(doc, {
      pageNumber: 2,
      startY: tocStartY,
      items: tocEntries,
      isEs,
    });
  }

  // ── Institutional Back Cover with ONLY the QR Verification Card(s) for selected volume(s) ──
  const selectedQrCards = [
    activeVolumes.includes('peptides') && qrPeptides
      ? {
          title: isEs ? 'Vol. I · Péptidos 10R' : 'Vol. I · Lyophilized Peptides',
          pathLabel: includePricing ? '/pricing/peptides' : '/guides/peptide-reconstitution-dosing',
          qrDataUrl: qrPeptides,
        }
      : null,
    activeVolumes.includes('pens') && qrPens
      ? {
          title: isEs ? 'Vol. II · Plumas 3 mL' : 'Vol. II · Multi-Dose Pens',
          pathLabel: includePricing ? '/pricing/pens' : '/proto',
          qrDataUrl: qrPens,
        }
      : null,
    activeVolumes.includes('pellets') && qrPellets
      ? {
          title: isEs ? 'Vol. III · Pellets EU GMP' : 'Vol. III · Hormone Pellets',
          pathLabel: includePricing ? '/pricing/pellets' : '/guides/hormone-pellets-implantation',
          qrDataUrl: qrPellets,
        }
      : null,
  ].filter(Boolean);

  drawInstitutionalBackCover(doc, {
    isEs,
    documentRef: meta.docRef,
    issuedDate,
    qrCards: selectedQrCards,
    introText: meta.backIntro,
  });
  outlineEntries.push({
    title: isEs ? 'Contraportada y Verificación QR' : 'Back Cover & QR Verification',
    pageNumber: doc.internal.getNumberOfPages(),
  });
  applyPdfOutlineBookmarks(doc, outlineEntries);

  // ── Running Footers across all content pages (skip Page 1 Cover & Final Back Cover) ──
  const totalPages = doc.internal.getNumberOfPages();
  applyInstitutionalFooters(doc, {
    rightUrl: meta.publicUrl,
    isEs,
    includePricing,
    skipPages: [1, totalPages],
  });

  return doc.output('blob');
}
