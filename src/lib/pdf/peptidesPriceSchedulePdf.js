import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  resolveCasForPeptide,
  resolvePeptideScientificProfile,
  resolvePeptideRegulatoryTag,
  collectPeptideLandmarkCitations,
} from '@/lib/pdf/peptideScientificResolver';
import {
  FORMULARY_PALETTE,
  sanitizePdfText,
  formatPdfMoney,
  generateQrDataUrl,
  drawFullBleedEditorialCover,
  drawEditorialCoverHeader,
  drawAnalyticalSpecStrip,
  drawEditorialBriefBox,
  drawCommercialLogisticsBox,
  drawB2BOrderingGuideBox,
  applyPdfOutlineBookmarks,
  drawPeptideStabilityDiagram,
  drawAppendixHeading,
  drawReferenceCardsGrid,
  drawCitationsList,
  applyInstitutionalFooters,
} from '@/lib/pdf/atlasClinicalFormularyKit';

export function parsePeptideBlendDisplay(productName = '', rawDose = '') {
  const nameStr = String(productName || '').trim();
  const doseStr = String(rawDose || '').trim();
  const upperName = nameStr.toUpperCase();

  if (upperName.startsWith('GLOW')) {
    const mainTitle = 'GLOW Blend (3-Peptide Stack)';
    const primaryDose = '70 mg Total';
    return {
      isBlend: true,
      mainTitle,
      titleLine: mainTitle,
      compositionLine: 'BPC-157 (10 mg) + TB-500 (10 mg) + GHK-Cu (50 mg)',
      primaryDose,
      dosageMain: primaryDose,
      subDose: '10 / 10 / 50 mg',
    };
  }

  if (upperName.startsWith('KLOW')) {
    const mainTitle = 'KLOW Blend (4-Peptide Stack)';
    const primaryDose = '80 mg Total';
    return {
      isBlend: true,
      mainTitle,
      titleLine: mainTitle,
      compositionLine: 'BPC-157 (10 mg) + TB-500 (10 mg) + GHK-Cu (50 mg) + KPV (10 mg)',
      primaryDose,
      dosageMain: primaryDose,
      subDose: '10 / 10 / 50 / 10 mg',
    };
  }

  const parenMatch = nameStr.match(/^([^(]+)\(([^)]+)\)$/);
  const doseParts = doseStr.split(/[+·/]/).map((s) => s.trim()).filter(Boolean);

  if (parenMatch && doseParts.length > 1) {
    const baseTitle = parenMatch[1].trim();
    const innerIngredients = parenMatch[2].split(/[/+]/).map((s) => s.trim()).filter(Boolean);
    const paired = innerIngredients.map((ing, i) => (doseParts[i] ? `${ing} (${doseParts[i]})` : ing)).join(' + ');
    const numericSum = doseParts.reduce((acc, part) => {
      const m = part.match(/(\d+(?:\.\d+)?)\s*mg/i);
      return m ? acc + parseFloat(m[1]) : acc;
    }, 0);
    const primaryDose = numericSum > 0 ? `${numericSum} mg Total` : doseParts.join(' + ');

    return {
      isBlend: true,
      mainTitle: baseTitle,
      titleLine: baseTitle,
      compositionLine: paired,
      primaryDose,
      dosageMain: primaryDose,
      subDose: doseParts.map((d) => d.replace(/\s*mg/i, '')).join(' / ') + ' mg',
    };
  }

  if (doseParts.length > 1) {
    const numericSum = doseParts.reduce((acc, part) => {
      const m = part.match(/(\d+(?:\.\d+)?)\s*mg/i);
      return m ? acc + parseFloat(m[1]) : acc;
    }, 0);
    const primaryDose = numericSum > 0 ? `${numericSum} mg Total` : doseParts.join(' · ');

    return {
      isBlend: true,
      mainTitle: nameStr,
      titleLine: nameStr,
      compositionLine: null,
      primaryDose,
      dosageMain: primaryDose,
      subDose: doseParts.join(' + '),
    };
  }

  return {
    isBlend: false,
    mainTitle: nameStr,
    titleLine: nameStr,
    compositionLine: null,
    primaryDose: doseStr || '-',
    dosageMain: doseStr || '-',
    subDose: null,
  };
}

export function resolveCasForPdf(productName = '', rowCas = null) {
  return resolveCasForPeptide(productName, rowCas);
}

/**
 * Renders Vol. I (Clinical Lyophilized Peptides) into an existing jsPDF document.
 * Used both by standalone PDF generation and the 3-in-1 Master Clinical Compendium.
 */
export function renderPeptidesVolumeIntoDoc(
  doc,
  {
    products = [],
    currency = 'USD',
    currencySymbol = '$',
    formatPrice,
    isDistributor = false,
    isEs = false,
    groupByCategory = true,
    includePricing = true,
    showShippingBox = true,
    documentRef = 'ATL-FORM-PEP-2026',
    issuedDate = new Date().toISOString().slice(0, 10),
  } = {}
) {
  const formatMoney = (val) => formatPdfMoney(val, currencySymbol, formatPrice);

  // ── 1. Editorial Cover Header ──
  const editionLabel = includePricing
    ? isDistributor
      ? isEs
        ? 'FORMULARIO + TARIFA DISTRIBUIDOR'
        : 'FORMULARY + DISTRIBUTOR SCHEDULE'
      : isEs
        ? 'FORMULARIO + TARIFA INSTITUCIONAL'
        : 'FORMULARY + INSTITUTIONAL SCHEDULE'
    : isEs
      ? 'DOSSIER CIENTÍFICO · SIN TARIFA'
      : 'SCIENTIFIC DOSSIER · NON-COMMERCIAL';

  let cursorY = drawEditorialCoverHeader(doc, {
    eyebrow: isEs
      ? 'VOL. I · ATLAS HEALTH SERVICES · DIVISIÓN DE FARMACOLOGÍA CLÍNICA'
      : 'VOL. I · ATLAS HEALTH SERVICES · CLINICAL PHARMACOLOGY DIVISION',
    title: isEs
      ? 'Formulario Clínico de Péptidos Liofilizados'
      : 'Clinical Lyophilized Peptide Formulary',
    subtitle: isEs
      ? 'Viales estériles de vidrio borosilicato 10R (USP Tipo I) · Pureza analítica >=99.0% RP-HPLC · Trazabilidad CoA por lote'
      : 'Sterile 10R borosilicate glass vials (USP Type I) · Analytical release >=99.0% RP-HPLC · Batch-level CoA traceability',
    documentRef,
    issuedDate,
    editionLabel,
    audienceLabel: isEs ? 'Uso Médico / Clínicas' : 'Licensed Physicians & Clinics',
  });

  // ── 2. Analytical & Pharmaceutical Standards Strip (Non-Commercial) ──
  cursorY = drawAnalyticalSpecStrip(doc, {
    startY: cursorY,
    specs: [
      {
        label: isEs ? 'PUREZA ANALÍTICA' : 'ANALYTICAL PURITY',
        value: '>= 99.0% HPLC',
        sub: isEs ? 'Verificación RP-HPLC y LC-MS' : 'RP-HPLC & LC-MS verified',
        accent: FORMULARY_PALETTE.navyMid,
      },
      {
        label: isEs ? 'ESTERILIDAD Y ENDOTOXINAS' : 'STERILITY & ENDOTOXINS',
        value: 'USP <71> / <85>',
        sub: isEs ? 'Filtración 0.22 mcm · cGMP' : '0.22 mcm sterile fill · cGMP',
        accent: FORMULARY_PALETTE.teal,
      },
      {
        label: isEs ? 'PRESENTACIÓN GALÉNICA' : 'GALENIC PRESENTATION',
        value: isEs ? 'Vial 10R Liofilizado' : '10R Lyophilized Vial',
        sub: isEs ? 'Borosilicato USP Tipo I' : 'USP Type I borosilicate glass',
        accent: FORMULARY_PALETTE.navyMid,
      },
      {
        label: includePricing
          ? isEs
            ? 'FORMULARIO ACTIVO'
            : 'ACTIVE FORMULARY'
          : isEs
            ? 'PROFUNDIDAD CLÍNICA'
            : 'CLINICAL SCOPE',
        value: includePricing ? `${products.length} SKUs · ${currency}` : `${products.length} ${isEs ? 'Formulaciones' : 'Formulations'}`,
        sub: includePricing
          ? isEs
            ? 'Unidad y Pack Institucional x10'
            : 'Single vial & Institutional Pack x10'
          : isEs
            ? 'Monografías y farmacocinética'
            : 'Molecular & PK reference data',
        accent: FORMULARY_PALETTE.teal,
      },
    ],
  });

  // ── 3. Scientific Overview Brief ──
  cursorY = drawEditorialBriefBox(doc, {
    startY: cursorY,
    title: isEs
      ? 'Fundamento Científico, Estabilidad y Control de Calidad'
      : 'Scientific Overview, Stability & Quality Assurance',
    columns: [
      {
        heading: isEs ? 'Estándar de Manufactura y Trazabilidad' : 'Manufacturing & Analytical Release',
        items: isEs
          ? [
              'Síntesis en fase sólida (SPPS) con purificación preparativa RP-HPLC >=99.0% e identidad confirmada por espectrometría de masas.',
              'Liofilización en atmósfera controlada en viales 10R borosilicato USP Tipo I; Certificado de Análisis (CoA) verificable por lote.',
            ]
          : [
              'Solid-phase peptide synthesis (SPPS) with preparative RP-HPLC >=99.0% purity and mass spectrometry identity confirmation.',
              'Controlled-cycle lyophilization in 10R USP Type I borosilicate vials with lot-specific Certificate of Analysis (CoA).',
            ],
      },
      {
        heading: isEs ? 'Conservación y Manejo Clínico' : 'Storage & Clinical Handling',
        items: isEs
          ? [
              'Polvo liofilizado: estable a 2-8 °C a corto plazo y -20 °C para almacenamiento prolongado protegido de la luz.',
              'Tras reconstitución con agua bacteriostática (0.9% alcohol bencílico): conservar refrigerado a 2-8 °C (28-30 días).',
            ]
          : [
              'Lyophilized cake: stable at 2-8 °C short-term and -20 °C for long-term storage protected from light.',
              'Post-reconstitution with bacteriostatic water (0.9% benzyl alcohol): refrigerate at 2-8 °C (28-30 days stability).',
            ],
      },
    ],
  });

  if (includePricing && showShippingBox) {
    cursorY = drawCommercialLogisticsBox(doc, {
      startY: cursorY,
      currency,
      currencySymbol,
      isEs,
      volumeType: 'peptides',
    });
  }

  // ── 4. Build Formulary Table (With or Without Pricing) ──
  const colSpanCount = includePricing ? 6 : 5;
  const head = includePricing
    ? [[
        'Ref.',
        isEs ? 'Principio Activo, Identidad Molecular y Diana' : 'Active Principle, Molecular ID & Target',
        isEs ? 'Vial 10R / Dosis' : '10R Vial / Dose',
        isEs ? 'Semivida (t1/2)' : 'Half-Life (t1/2)',
        isEs ? `Vial (1x)\nEXW ${currency}` : `Single (1x)\nEXW ${currency}`,
        isEs ? `Pack x10\nEXW ${currency}` : `Pack x10\nEXW ${currency}`,
      ]]
    : [[
        'Ref.',
        isEs ? 'Principio Activo e Identidad Molecular' : 'Active Principle & Molecular ID',
        isEs ? 'Vial 10R / Dosis' : '10R Vial / Dose',
        isEs ? 'Diana Farmacológica y Mecanismo' : 'Pharmacological Target & Mechanism',
        isEs ? 'Semivida (t1/2)' : 'Half-Life (t1/2)',
      ]];

  const buildRow = (p, rowIdx) => {
    const refCode = `ATL-V1-${String(rowIdx).padStart(3, '0')}`;
    const parsedBlend = parsePeptideBlendDisplay(p.productName || p.name, p.dosage);
    const sci = resolvePeptideScientificProfile(p, { isEs });
    const badge = resolvePeptideRegulatoryTag(p, { isEs });

    // Molecular metadata line
    const molParts = [];
    if (sci.casNumber) molParts.push(`CAS: ${sci.casNumber}`);
    if (sci.molecularWeight) {
      const mwStr = String(sci.molecularWeight).trim();
      const needsDa = /\d/.test(mwStr) && !/(?:da|kda|g\/mol)/i.test(mwStr);
      molParts.push(needsDa ? `MW: ${mwStr} Da` : mwStr);
    }
    if (!includePricing && sci.molecularFormula) molParts.push(sci.molecularFormula);

    let principleCell = sanitizePdfText(parsedBlend.mainTitle);
    if (badge) principleCell += `  [${sanitizePdfText(badge)}]`;
    if (parsedBlend.compositionLine) principleCell += `\n${sanitizePdfText(parsedBlend.compositionLine)}`;
    if (molParts.length) principleCell += `\n${sanitizePdfText(molParts.join(' · '))}`;

    if (includePricing) {
      if (sci.targetSystem) {
        principleCell += `\n${sanitizePdfText(sci.targetSystem)}`;
      }
      const unitVal = Number(p.unitPrice || 0);
      const p10 = p.pack10Price || unitVal * 10 * 0.85;
      const perUnit = p.tier10UnitPrice || p10 / 10;

      return [
        { content: refCode, styles: { halign: 'center', fontStyle: 'bold', fontSize: 6.4, textColor: FORMULARY_PALETTE.navyMid } },
        { content: principleCell, styles: { textColor: FORMULARY_PALETTE.slate900 } },
        { content: sanitizePdfText(parsedBlend.primaryDose || p.dosage || '-'), styles: { halign: 'center', fontStyle: 'bold', textColor: FORMULARY_PALETTE.navyMid } },
        { content: sanitizePdfText(sci.halfLife || '-'), styles: { halign: 'center', textColor: FORMULARY_PALETTE.slate700 } },
        { content: formatMoney(unitVal), styles: { halign: 'right', fontStyle: 'bold', textColor: FORMULARY_PALETTE.slate900 } },
        {
          content: `${formatMoney(p10)}\n(${formatMoney(perUnit)}/vial)`,
          styles: { halign: 'right', fontStyle: 'bold', textColor: FORMULARY_PALETTE.navyDark },
        },
      ];
    }

    // Pure Scientific Dossier row (no pricing)
    const moaText = [sci.targetSystem, sci.mechanism]
      .filter(Boolean)
      .map((s) => sanitizePdfText(s))
      .join(' - ');

    return [
      { content: refCode, styles: { halign: 'center', fontStyle: 'bold', fontSize: 6.4, textColor: FORMULARY_PALETTE.navyMid } },
      { content: principleCell, styles: { textColor: FORMULARY_PALETTE.slate900 } },
      { content: sanitizePdfText(parsedBlend.primaryDose || p.dosage || '-'), styles: { halign: 'center', fontStyle: 'bold', textColor: FORMULARY_PALETTE.navyMid } },
      { content: moaText || '-', styles: { textColor: FORMULARY_PALETTE.slate700 } },
      { content: sanitizePdfText(sci.halfLife || '-'), styles: { halign: 'center', textColor: FORMULARY_PALETTE.slate700 } },
    ];
  };

  const body = [];
  let globalIndex = 0;

  if (groupByCategory) {
    const map = new Map();
    products.forEach((p) => {
      const catKey = p.categoryKey || 'general_health';
      const catTitle = isEs
        ? p?.categoryMeta?.labelEs || p?.categoryMeta?.label || 'Péptidos Clínicos'
        : p?.categoryMeta?.labelEn || p?.categoryMeta?.label || 'Clinical Peptides';
      if (!map.has(catKey)) {
        map.set(catKey, { title: catTitle, items: [] });
      }
      map.get(catKey).items.push(p);
    });

    map.forEach((section) => {
      body.push([
        {
          content: `${sanitizePdfText(section.title).toUpperCase()}  (${section.items.length})`,
          colSpan: colSpanCount,
          styles: {
            fillColor: FORMULARY_PALETTE.catBg,
            textColor: FORMULARY_PALETTE.navyDark,
            fontStyle: 'bold',
            fontSize: 7.4,
            cellPadding: { top: 2.4, bottom: 2.4, left: 3, right: 3 },
          },
        },
      ]);

      section.items.forEach((p) => {
        globalIndex += 1;
        body.push(buildRow(p, globalIndex));
      });
    });
  } else {
    products.forEach((p, idx) => {
      body.push(buildRow(p, idx + 1));
    });
  }

  autoTable(doc, {
    startY: cursorY,
    head,
    body,
    theme: 'grid',
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    margin: { left: 12, right: 12, top: 14, bottom: 16 },
    styles: {
      fontSize: 7.0,
      cellPadding: { top: 2.3, bottom: 2.3, left: 2.2, right: 2.2 },
      valign: 'middle',
      overflow: 'linebreak',
      lineColor: FORMULARY_PALETTE.border,
      lineWidth: 0.18,
    },
    headStyles: {
      fillColor: FORMULARY_PALETTE.navyDark,
      textColor: FORMULARY_PALETTE.white,
      fontStyle: 'bold',
      fontSize: 7.1,
      cellPadding: { top: 2.8, bottom: 2.8, left: 2.2, right: 2.2 },
    },
    alternateRowStyles: {
      fillColor: FORMULARY_PALETTE.surface,
    },
    columnStyles: includePricing
      ? {
          0: { cellWidth: 18 },
          1: { cellWidth: 68 },
          2: { cellWidth: 20 },
          3: { cellWidth: 22 },
          4: { cellWidth: 25 },
          5: { cellWidth: 33 },
        }
      : {
          0: { cellWidth: 18 },
          1: { cellWidth: 54 },
          2: { cellWidth: 19 },
          3: { cellWidth: 71 },
          4: { cellWidth: 24 },
        },
  });

  // ── 5. Scientific Appendix & Peer-Reviewed Literature (Dedicated Section) ──
  doc.addPage();
  let appY = drawAppendixHeading(doc, {
    startY: 18,
    kicker: isEs ? 'APÉNDICE CIENTÍFICO Y FARMACOTÉCNICO' : 'SCIENTIFIC & PHARMACOTECHNICAL APPENDIX',
    title: isEs
      ? 'Reconstitución, Farmacocinética y Evidencia Clínica'
      : 'Reconstitution, Pharmacokinetics & Clinical Evidence',
    subtitle: isEs
      ? 'Directrices técnicas de manejo en consulta y referencias indexadas seleccionadas para los principales principios activos del formulario.'
      : 'Technical clinic handling guidelines and selected peer-reviewed references supporting key active principles in this formulary.',
  });

  appY = drawPeptideStabilityDiagram(doc, { startY: appY, isEs });

  appY = drawReferenceCardsGrid(doc, {
    startY: appY,
    cards: [
      {
        title: isEs ? 'Protocolo Estándar de Reconstitución' : 'Standard Reconstitution Protocol',
        bullets: isEs
          ? [
              'Atemperar el vial liofilizado 10-15 min antes de abrir para evitar condensación interna.',
              'Introducir diluyente estéril (agua bacteriostática USP) lentamente por la pared de vidrio; no agitar vigorosamente.',
              'Rotar suavemente hasta disolución límpida; verificar ausencia de partículas visibles antes de dispensar.',
            ]
          : [
              'Allow lyophilized vial to equilibrate 10-15 min at room temperature prior to puncture to prevent condensation.',
              'Inject sterile diluent (USP bacteriostatic water) slowly down the glass wall; avoid vigorous shaking.',
              'Swirl gently until completely clear; visually inspect for particulates prior to clinical administration.',
            ],
      },
      {
        title: isEs ? 'Consideraciones Farmacocinéticas' : 'Pharmacokinetic Considerations',
        bullets: isEs
          ? [
              'Análogos incretínicos acilados (Semaglutide, Tirzepatide, Retatrutide): unión a albúmina >99%, t1/2 de 5-7 días, estado estacionario en 4-5 semanas.',
              'Secretagogos pulsátiles (Ipamorelin, CJC-1295 sin DAC, Sermorelin): aclaramiento rápido (15-120 min) para preservar la pulsatilidad fisiológica de GH.',
              'Péptidos tisulares y mitocondriales (BPC-157, TB-500, MOTS-c, Epithalon): efecto cascada biológica más prolongado que su semivida plasmática.',
            ]
          : [
              'Acylated incretin analogs (Semaglutide, Tirzepatide, Retatrutide): >99% albumin binding, t1/2 5-7 days, steady state reached in 4-5 weeks.',
              'Pulsatile GH secretagogues (Ipamorelin, CJC-1295 no-DAC, Sermorelin): rapid clearance (15-120 min) to preserve physiological GH pulsatility.',
              'Tissue & mitochondrial peptides (BPC-157, TB-500, MOTS-c, Epithalon): downstream transcriptional signaling persists well beyond plasma t1/2.',
            ],
      },
    ],
  });

  const citations = collectPeptideLandmarkCitations(products, 8);
  let endY = appY + 4;
  if (citations.length > 0) {
    endY = drawCitationsList(doc, {
      startY: appY + 2,
      heading: isEs
        ? 'Literatura Científica Indexada Seleccionada (PubMed / NEJM / The Lancet)'
        : 'Selected Peer-Reviewed Clinical Literature (PubMed / NEJM / The Lancet)',
      citations,
    });
  }
  return { endY };
}

/**
 * buildPeptidesPriceSchedulePdfBlob
 * Generates standalone Vol. I A4 Clinical Formulary PDF with full-bleed cover,
 * vector stability diagram, QR code, and optional clinic personalization.
 */
export async function buildPeptidesPriceSchedulePdfBlob(opts = {}) {
  const {
    products = [],
    isEs = false,
    includePricing = true,
    includeCover = true,
    recipientName = '',
    documentRef = 'ATL-FORM-PEP-2026',
  } = opts;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const issuedDate = new Date().toISOString().slice(0, 10);

  doc.setProperties({
    title: isEs
      ? includePricing
        ? 'Formulario Clínico de Péptidos Bioactivos · Tarifa Institucional - Atlas Health'
        : 'Dossier Científico de Péptidos Bioactivos - Atlas Health'
      : includePricing
        ? 'Clinical Bioactive Peptide Formulary · Institutional Schedule - Atlas Health'
        : 'Clinical Bioactive Peptide Scientific Dossier - Atlas Health',
    subject: 'Sterile Lyophilized Bioactive Peptide Vials (10R USP Type I Borosilicate)',
    author: 'Atlas Health Services · Clinical Pharmacology & Supply Division',
    keywords: 'clinical peptides, formulary, pharmacology, HPLC, cGMP, atlas health',
    creator: 'Atlas Health Clinical Formulary Engine',
  });

  const skipPages = [];
  if (includeCover) {
    const qrDataUrl = await generateQrDataUrl('https://www.atlashealth-services.com/pricing/peptides');
    drawFullBleedEditorialCover(doc, {
      collectionTag: 'ATLAS CLINICAL FORMULARY COLLECTION',
      volumeLabel: isEs ? 'VOLUMEN I · VIALES LIOFILIZADOS 10R' : 'VOLUME I · 10R LYOPHILIZED VIALS',
      title: isEs ? 'Péptidos Bioactivos Clínicos' : 'Clinical Bioactive Peptides',
      subtitle: isEs
        ? 'Formulario clínico, perfiles moleculares (CAS, peso molecular, semivida t1/2), criterios de estabilidad y literatura científica indexada.'
        : 'Clinical formulary, molecular profiles (CAS, molecular weight, plasma half-life), stability guidelines, and peer-reviewed evidence.',
      recipientName,
      documentRef,
      issuedDate,
      editionLabel: includePricing
        ? isEs
          ? 'FORMULARIO + TARIFA INSTITUCIONAL'
          : 'FORMULARY + INSTITUTIONAL SCHEDULE'
        : isEs
          ? 'DOSSIER CIENTÍFICO · SIN TARIFA'
          : 'SCIENTIFIC DOSSIER · NON-COMMERCIAL',
      pillars: [
        { k: isEs ? 'PUREZA ANALÍTICA' : 'ANALYTICAL PURITY', v: '>= 99.0% RP-HPLC & LC-MS' },
        { k: isEs ? 'FORMULACIONES' : 'FORMULARY DEPTH', v: `${products.length} ${isEs ? 'Viales Estériles 10R' : 'Sterile 10R Vials'}` },
        { k: isEs ? 'ESTÁNDAR CALIDAD' : 'QUALITY STANDARD', v: 'USP <71> / <85> · cGMP' },
      ],
      qrDataUrl,
      qrUrlLabel: 'atlashealth-services.com/pricing/peptides',
      isEs,
    });
    skipPages.push(1);
    doc.addPage();
  }

  const volStartPage = doc.internal.getNumberOfPages();
  const res = renderPeptidesVolumeIntoDoc(doc, { ...opts, issuedDate });
  if (res?.endY) {
    drawB2BOrderingGuideBox(doc, {
      startY: res.endY + 4,
      currency: opts.currency || 'USD',
      isEs,
      includePricing,
    });
  }

  applyPdfOutlineBookmarks(doc, [
    ...(includeCover ? [{ title: isEs ? 'Portada Vol. I' : 'Cover Vol. I', pageNumber: 1 }] : []),
    { title: isEs ? 'Formulario Péptidos 10R' : '10R Peptides Formulary', pageNumber: volStartPage },
    { title: isEs ? 'Guía de Pedido y Referencias' : 'Ordering & References', pageNumber: doc.internal.getNumberOfPages() },
  ]);

  applyInstitutionalFooters(doc, {
    rightUrl: 'https://www.atlashealth-services.com/pricing/peptides',
    isEs,
    includePricing,
    skipPages,
  });

  return doc.output('blob');
}
