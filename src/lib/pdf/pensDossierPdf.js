/**
 * pensDossierPdf.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Vol. II of the Atlas Clinical Formulary Collection:
 * Editorial Clinical A4 Vector PDF for Pre-Filled Multi-Dose Peptide Pens.
 *
 * Unified with Vol. I (Lyophilized Vials) & Vol. III (Subcutaneous Pellets) via:
 *  - atlasClinicalFormularyKit.js (shared Navy/Teal header, analytical strip,
 *    editorial brief, scientific appendix, peer-reviewed citations & Page X of Y)
 *  - peptideScientificResolver.js (shared CAS, MW, t1/2, target/MoA & PubMed refs)
 *
 * Supports 3 modes:
 *  1) Personalized Protocol Guide (when physician selects pens)
 *  2) Clinical Formulary + Institutional Fee Schedule (includePricing = true)
 *  3) Scientific Dossier (includePricing = false, non-commercial)
 */
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { previewOrSavePdf } from '@/lib/pdf/atlasPdfChrome';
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
  drawPenDialDiagram,
  drawAppendixHeading,
  drawReferenceCardsGrid,
  drawCitationsList,
  applyInstitutionalFooters,
} from '@/lib/pdf/atlasClinicalFormularyKit';
import {
  resolvePeptideScientificProfile,
  collectPeptideLandmarkCitations,
} from '@/lib/pdf/peptideScientificResolver';
import { localizePenField } from '@/lib/pdf/peptideClinicalSpanishTranslator';
import { FX_RATES_FROM_EUR } from '@/constants/fxRates';

const PEN_CATEGORY_ES = {
  'Tissue Repair & Recovery': 'REPARACIÓN TISULAR Y RECUPERACIÓN',
  'Growth Hormone Optimization': 'EJE SOMATOTROPO (OPTIMIZACIÓN GH)',
  'Cognitive, Sleep & Neuro': 'SISTEMA NERVIOSO, SUEÑO Y COGNICIÓN',
  'Metabolic & Longevity': 'METABOLISMO Y LONGEVIDAD CELULAR',
  'Aesthetic & Skin Longevity': 'ESTÉTICA DÉRMICA Y MATRIZ COLÁGENA',
  'Sexual Wellness & Libido': 'SALUD SEXUAL, EJE HPG Y LIBIDO',
  'Weight Loss & Metabolic': 'INCRETINAS Y CONTROL METABÓLICO',
  'Therapeutic Pen Bundles': 'BUNDLES TERAPÉUTICOS MULTI-PLUMA',
  'Clinical Peptides': 'PLUMAS CLÍNICAS MULTIDOSIS',
};

export function formatAtlasPenSku(rawSku = '', itemNumber = '') {
  const cleaned = String(rawSku || '').trim();
  if (!cleaned) return `ATL-PEN-${String(itemNumber || '01').padStart(2, '0')}`;
  return cleaned.replace(/^DN-PEN-/i, 'ATL-PEN-').replace(/^DN-/i, 'ATL-');
}

export function sanitizePdfLatinText(text = '') {
  return sanitizePdfText(text);
}

/**
 * Computes exact per-mL concentration label (e.g. "30 mg" / "3 mL" -> "10 mg/mL",
 * "6 mg / 9 mg" / "3 mL" -> "2 / 3 mg/mL", "5,000 IU" / "2 mL" -> "2,500 IU/mL").
 */
export function computePerMlRatio(concentration = '', volume = '3 mL') {
  const volMatch = String(volume || '3 mL').match(/(\d+(?:\.\d+)?)/);
  const volMl = volMatch ? parseFloat(volMatch[1]) : 3;
  if (!volMl || volMl <= 0) return String(concentration || '');

  const raw = String(concentration || '').replace(/,/g, '').trim();
  const unitMatch = raw.match(/\b(mg|mcg|iu)\b/i);
  const unit = unitMatch ? (unitMatch[1].toLowerCase() === 'iu' ? 'IU' : unitMatch[1].toLowerCase()) : 'mg';
  const nums = raw.match(/\d+(?:\.\d+)?/g);
  if (!nums || nums.length === 0) return `${concentration} / ${volume}`;

  const perMlParts = nums.map((nStr) => {
    const val = parseFloat(nStr) / volMl;
    const rounded = val >= 100 ? Math.round(val) : Number(val.toFixed(val % 1 === 0 ? 0 : 1));
    return rounded >= 1000 ? rounded.toLocaleString('en-US') : String(rounded);
  });

  return `${perMlParts.join(' / ')} ${unit}/mL`;
}

function hexToRgb(hex = '#0d9488') {
  const clean = String(hex).replace('#', '').trim();
  if (clean.length !== 6) return FORMULARY_PALETTE.teal;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function drawContinuationHeader(doc, { isEs, isProtocolMode }) {
  const pageW = doc.internal.pageSize.getWidth();
  const headerH = 14.5;

  doc.setFillColor(...FORMULARY_PALETTE.navyDark);
  doc.rect(0, 0, pageW, headerH, 'F');
  doc.setFillColor(...FORMULARY_PALETTE.teal);
  doc.rect(0, headerH, pageW, 0.9, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...FORMULARY_PALETTE.iceBlue);
  doc.text('ATLAS HEALTH SERVICES', 12, 6.0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(...FORMULARY_PALETTE.white);
  doc.text(
    isProtocolMode
      ? isEs
        ? 'PROTOCOLO CLINICO DE PLUMAS DE PEPTIDOS'
        : 'PERSONALIZED PEPTIDE PEN PROTOCOL'
      : isEs
        ? 'FORMULARIO CLINICO DE PLUMAS DE PEPTIDOS'
        : 'CLINICAL PEPTIDE PEN FORMULARY',
    12,
    11.4
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...FORMULARY_PALETTE.white);
  doc.text(
    isEs ? 'DIAL MECÁNICO: 1 clic = 0.01 mL' : 'MECHANICAL DIAL: 1 click = 0.01 mL',
    pageW - 12,
    9.2,
    { align: 'right' }
  );

  return headerH + 5;
}

/**
 * Renders Vol. II (Pre-Filled Multi-Dose Peptide Pens) into an existing jsPDF document.
 * Used both by standalone PDF generation and the 3-in-1 Master Clinical Compendium.
 */
export function renderPensVolumeIntoDoc(
  doc,
  {
    products = [],
    protocolItems = [],
    lang = 'en',
    selectedCategory = 'ALL',
    includePricing = false,
    showShippingBox = true,
    currency = 'USD',
    currencySymbol = '$',
    formatPrice = null,
    resolvePrice = null,
    documentRef = null,
    issuedDate = new Date().toISOString().slice(0, 10),
  } = {}
) {
  const isEs = lang === 'es';
  const isProtocolMode = Array.isArray(protocolItems) && protocolItems.length > 0;
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 12;
  const cardW = pageW - marginX * 2; // 186 mm — identical to Vol. I & Vol. III
  const bottomSafeY = pageH - 17;

  const resolvedRef =
    documentRef ||
    (isProtocolMode
      ? 'ATL-PRO-PEN-2026'
      : includePricing
        ? 'ATL-FORM-PEN-2026'
        : 'ATL-SCI-PEN-2026');

  const formatMoney = (val) => {
    const num = Number(val || 0);
    if (!Number.isFinite(num) || num <= 0) return null;
    return formatPdfMoney(num, currencySymbol, formatPrice);
  };

  // Normalize entries (expand all active EU Hub pen strengths cleanly in formulary mode)
  const entries = isProtocolMode
    ? protocolItems.map((item, idx) => ({
        index: idx + 1,
        product: item.product,
        variant: item.variant || item.product.variants?.[0] || {},
        otherVariants: (item.product.variants || []).filter((v) => v.id !== (item.variant?.id || '')),
        qty: Math.max(1, Number(item.qty) || 1),
      }))
    : products.flatMap((product, pIdx) => {
        const variants = Array.isArray(product.variants) && product.variants.length > 0 ? product.variants : [{}];
        return variants.map((v, vIdx) => ({
          index: pIdx * 10 + vIdx + 1,
          product,
          variant: v,
          otherVariants: variants.filter((_, oi) => oi !== vIdx),
          qty: null,
        }));
      });

  const totalProtocolPens = isProtocolMode
    ? entries.reduce((sum, e) => sum + (e.qty || 1), 0)
    : entries.length;

  // ── 1. Unified Editorial Cover Header ──
  const catNote =
    selectedCategory && selectedCategory !== 'ALL' ? ` · ${sanitizePdfText(selectedCategory)}` : '';

  const editionLabel = isProtocolMode
    ? isEs
      ? 'PROTOCOLO PERSONALIZADO'
      : 'PERSONALIZED PROTOCOL'
    : includePricing
      ? isEs
        ? 'FORMULARIO + TARIFA INSTITUCIONAL'
        : 'FORMULARY + INSTITUTIONAL SCHEDULE'
      : isEs
        ? 'DOSSIER CIENTÍFICO · SIN TARIFA'
        : 'SCIENTIFIC DOSSIER · NON-COMMERCIAL';

  let curY = drawEditorialCoverHeader(doc, {
    eyebrow: isEs
      ? 'VOL. II · ATLAS HEALTH SERVICES · DIVISIÓN DE FARMACOLOGÍA CLÍNICA'
      : 'VOL. II · ATLAS HEALTH SERVICES · CLINICAL PHARMACOLOGY DIVISION',
    title: isProtocolMode
      ? isEs
        ? 'Protocolo de Dosificación en Plumas Precargadas'
        : 'Peptide Pen Personalized Dosing Protocol'
      : isEs
        ? 'Formulario Clínico de Plumas Multidosis de Péptidos'
        : 'Clinical Multi-Dose Peptide Pen Formulary',
    subtitle: isEs
      ? `Plumas y cartuchos estériles de 3 mL (dial mecánico: 1 clic = 0.01 mL · 300 clics) · Pureza >=99.0% HPLC · Cadena de frío 2-8 °C${catNote}`
      : `Sterile 3 mL multi-dose pens & cartridges (mechanical dial: 1 click = 0.01 mL · 300 clicks) · >=99.0% HPLC · 2-8 °C cold-chain${catNote}`,
    documentRef: resolvedRef,
    issuedDate,
    editionLabel,
    audienceLabel: isEs ? 'Uso Médico / Clínicas' : 'Licensed Physicians & Clinics',
  });

  // ── 2. Unified Analytical & Technical Standards Strip ──
  curY = drawAnalyticalSpecStrip(doc, {
    startY: curY,
    specs: [
      {
        label: isEs ? 'PUREZA ANALÍTICA' : 'ANALYTICAL PURITY',
        value: '>= 99.0% HPLC',
        sub: isEs ? 'Verificación RP-HPLC y LC-MS' : 'RP-HPLC & LC-MS verified',
        accent: FORMULARY_PALETTE.navyMid,
      },
      {
        label: isEs ? 'CALIBRACIÓN DIAL MECÁNICO' : 'MECHANICAL DIAL CALIBRATION',
        value: isEs ? '1 clic = 0.01 mL' : '1 click = 0.01 mL',
        sub: isEs ? 'Máx. 60 clics/giro · 300 clics/3 mL' : 'Max 60 clicks/turn · 300/cartridge',
        accent: FORMULARY_PALETTE.teal,
      },
      {
        label: isEs ? 'CONSERVACIÓN CLÍNICA' : 'COLD-CHAIN STABILITY',
        value: '2 - 8 °C',
        sub: isEs ? 'Cartucho 3 mL · BUD 30 días' : '3 mL cartridge · 30d BUD',
        accent: FORMULARY_PALETTE.navyMid,
      },
      {
        label: isProtocolMode
          ? isEs
            ? 'SUMINISTRO PROTOCOLO'
            : 'PROTOCOL SUPPLY'
          : includePricing
            ? isEs
              ? 'FORMULARIO ACTIVO'
              : 'ACTIVE FORMULARY'
            : isEs
              ? 'ALCANCE CLÍNICO'
              : 'CLINICAL SCOPE',
        value: isProtocolMode
          ? `${totalProtocolPens} ${isEs ? 'Plumas' : 'Pens'}`
          : includePricing
            ? `${entries.length} ${isEs ? 'Presentaciones' : 'SKUs'} · ${currency}`
            : `${entries.length} ${isEs ? 'Presentaciones' : 'Formulations'}`,
        sub: isProtocolMode
          ? `${entries.length} ${isEs ? 'principios activos' : 'active formulations'}`
          : isEs
            ? 'Perfil molecular + guía de clics'
            : 'Molecular profile + click guide',
        accent: FORMULARY_PALETTE.teal,
      },
    ],
  });

  // ── 3. Scientific & Administration Brief (Full Formulary Mode) ──
  if (!isProtocolMode) {
    curY = drawEditorialBriefBox(doc, {
      startY: curY,
      title: isEs
        ? 'Precisión del Dial Mecánico, Farmacología Molecular y Cadena de Frío'
        : 'Mechanical Click-Dial Precision, Molecular Pharmacology & Cold-Chain Handling',
      columns: [
        {
          heading: isEs ? 'Estandarización de Dosificación por Clics' : 'Volumetric Click Dosing Standard',
          items: isEs
            ? [
                'Cada pluma/cartucho de 3.0 mL elimina errores de reconstitución manual: 1 clic mecánico = 0.01 mL (máximo 60 clics = 0.60 mL por giro).',
                'Incluye identidad molecular (CAS, peso molecular Da, semivida t1/2) sincronizada con el Vol. I de Viales Liofilizados.',
              ]
            : [
                'Pre-filled 3.0 mL pens & cartridges eliminate manual mixing variance: 1 mechanical click = 0.01 mL (max 60 clicks = 0.60 mL/turn).',
                'Molecular identity (CAS, MW Da, plasma half-life t1/2) is synchronized with Vol. I Lyophilized Peptide Vials.',
              ],
        },
        {
          heading: isEs ? 'Uso Individual y Conservación' : 'Single-Patient Use & Stability',
          items: isEs
            ? [
                'Uso exclusivo para un único paciente con aguja desechable 31G/32G 4 mm; descontar ~1-2 dosis por purga inicial.',
                'Conservar refrigerado entre 2 y 8 °C protegido de la luz; no congelar cartuchos líquidos precargados.',
              ]
            : [
                'Single-patient multi-dose cartridge using sterile 31G/32G 4 mm pen needles; deduct ~1-2 doses for initial priming.',
                'Store refrigerated at 2-8 °C protected from light; never freeze pre-filled liquid cartridges.',
              ],
        },
      ],
    });
  }

  if (!isProtocolMode && includePricing && showShippingBox) {
    curY = drawCommercialLogisticsBox(doc, {
      startY: curY,
      currency,
      currencySymbol,
      isEs,
      volumeType: 'pens',
    });
  }

  // ── 4A. Unified Pharma-Grade Formulary Table (Formulary & Scientific Dossier Modes — matches Vol. I & Vol. III) ──
  if (!isProtocolMode) {
    const colSpanCount = 6;
    const head = includePricing
      ? [[
          'Ref.',
          isEs ? 'Principio Activo, Identidad Molecular y Diana' : 'Active Principle, Molecular ID & Target',
          isEs ? 'Formato y Conc. (3 mL)' : 'Format & Conc. (3 mL)',
          isEs ? 'Dosis y Clics del Dial' : 'Dose & Dial Clicks',
          isEs ? 'Pauta y Duración' : 'Regimen & Yield',
          isEs ? `Tarifa Pluma\nEXW ${currency}` : `Pen Fee\nEXW ${currency}`,
        ]]
      : [[
          'Ref.',
          isEs ? 'Principio Activo e Identidad Molecular' : 'Active Principle & Molecular ID',
          isEs ? 'Formato y Conc. (3 mL)' : 'Format & Conc. (3 mL)',
          isEs ? 'Dosis y Clics del Dial' : 'Dose & Dial Clicks',
          isEs ? 'Diana Farmacológica, Pauta y Manejo' : 'Pharmacological Target, Regimen & Handling',
          isEs ? 'Semivida (t1/2)' : 'Half-Life (t1/2)',
        ]];

    const groupMap = new Map();
    entries.forEach((entry) => {
      const rawCat = entry.product.category || 'Clinical Peptides';
      const catTitle = isEs ? (PEN_CATEGORY_ES[rawCat] || rawCat.toUpperCase()) : rawCat.toUpperCase();
      if (!groupMap.has(catTitle)) groupMap.set(catTitle, []);
      groupMap.get(catTitle).push(entry);
    });

    const body = [];
    let seq = 0;

    groupMap.forEach((catEntries, catTitle) => {
      body.push([
        {
          content: `${sanitizePdfText(catTitle)}  (${catEntries.length})`,
          colSpan: colSpanCount,
          styles: {
            fillColor: FORMULARY_PALETTE.catBg,
            textColor: FORMULARY_PALETTE.navyDark,
            fontStyle: 'bold',
            fontSize: 7.2,
            cellPadding: { top: 2.4, bottom: 2.4, left: 3, right: 3 },
          },
        },
      ]);

      catEntries.forEach(({ product, variant, otherVariants }) => {
        seq += 1;
        const refCode = `ATL-V2-${String(seq).padStart(3, '0')}`;
        const sci = resolvePeptideScientificProfile(product, { isEs });
        const isBundle = Boolean(variant.isBundle || product.isBundle || variant.presentation === 'Bundle');
        const perMl = isBundle ? '' : computePerMlRatio(variant.concentration, variant.volume);

        const molParts = [];
        if (sci.casNumber) molParts.push(`CAS: ${sci.casNumber}`);
        if (sci.molecularWeight) {
          const mwStr = String(sci.molecularWeight).trim();
          const needsDa = /\d/.test(mwStr) && !/(?:da|kda|g\/mol)/i.test(mwStr);
          molParts.push(needsDa ? `MW: ${mwStr} Da` : mwStr);
        }
        if (!includePricing && sci.molecularFormula) molParts.push(sci.molecularFormula);

        const principleCell = sanitizePdfText(
          `${product.name || 'Peptide Pen'}\n${molParts.join(' · ')}`
        );

        const cartCell = sanitizePdfText(
          isBundle
            ? `${variant.concentration || '-'}\n(${variant.penCount || 2} × 3 mL)`
            : `${variant.concentration || '-'} · ${variant.volume || '3 mL'}\n(${perMl})`
        );

        const clicksNum = variant.clicksRange || String(variant.clicksPerDose || 10);
        const doseLine = localizePenField(
          variant.doseBreakdown || `${variant.clicksPerDose || 10} clics`,
          isEs
        );
        const dialCell = sanitizePdfText(
          isBundle
            ? `${doseLine}\n(1 ${isEs ? 'clic = 0.01 mL c/u' : 'click = 0.01 mL ea'})`
            : `${doseLine}\n${clicksNum} ${isEs ? 'clics (dial)' : 'dial clicks'}`
        );

        const freqLine = localizePenField(variant.frequency || 'Once daily, Subcutaneous', isEs);
        const cycleLine = localizePenField(variant.cycleDuration || '4 to 6 weeks', isEs);
        const yieldLine = localizePenField(
          variant.dosesPerPenLabel || `${Math.floor((variant.totalUnits || 300) / (variant.clicksPerDose || 10))} doses`,
          isEs
        );

        if (includePricing) {
          const baseEurVal = Number(
            variant.wholesalePriceEur ??
              variant.wholesalePrice ??
              variant.wholesellerPrice ??
              product.wholesalePrice ??
              product.wholesellerPrice ??
              variant.price ??
              product.price ??
              0
          );
          const unitPriceNum =
            typeof resolvePrice === 'function'
              ? Number(resolvePrice(product, variant))
              : baseEurVal;
          const displayVal =
            typeof formatPrice === 'function' || typeof resolvePrice === 'function'
              ? unitPriceNum
              : unitPriceNum * (FX_RATES_FROM_EUR[currency] || 1);
          const dosesCount = Math.max(1, Math.floor((variant.totalUnits || 300) / (variant.clicksPerDose || 10)));
          const baseFee =
            (unitPriceNum > 0 ? formatMoney(displayVal) : null) ||
            (isEs ? 'Bajo consulta' : 'On Request');
          const perDoseNote =
            isBundle
              ? `\n(${variant.penCount || 2} ${isEs ? 'plumas × 3 mL' : 'pens × 3 mL'})`
              : unitPriceNum > 0 && dosesCount >= 1
                ? `\n(~${formatMoney(displayVal / dosesCount)}/${isEs ? 'dosis' : 'dose'})`
                : '';
          const feeText = `${baseFee}${perDoseNote}`;

          body.push([
            { content: refCode, styles: { halign: 'center', fontStyle: 'bold', fontSize: 6.4, textColor: FORMULARY_PALETTE.navyMid } },
            { content: sanitizePdfText(`${principleCell}\n${sci.targetSystem || ''}`), styles: { textColor: FORMULARY_PALETTE.slate900 } },
            { content: cartCell, styles: { halign: 'center', textColor: FORMULARY_PALETTE.navyMid, fontStyle: 'bold' } },
            { content: dialCell, styles: { textColor: FORMULARY_PALETTE.slate900 } },
            { content: sanitizePdfText(`${freqLine}\n${cycleLine} · ${yieldLine}`), styles: { textColor: FORMULARY_PALETTE.slate700 } },
            { content: feeText, styles: { halign: 'right', fontStyle: 'bold', textColor: FORMULARY_PALETTE.navyDark } },
          ]);
        } else {
          const clinicalParts = [];
          if (sci.targetSystem) {
            clinicalParts.push(
              sci.mechanism ? `${sci.targetSystem} - ${sci.mechanism}` : sci.targetSystem
            );
          }
          clinicalParts.push(`${isEs ? 'Pauta' : 'Regimen'}: ${freqLine} (${cycleLine} · ${yieldLine})`);
          if (otherVariants && otherVariants.length > 0) {
            const altStr = otherVariants
              .map((ov) => `${ov.concentration}/${ov.volume || '3 mL'} (${computePerMlRatio(ov.concentration, ov.volume)}) @ ${ov.clicksRange || ov.clicksPerDose || 10} ${isEs ? 'clics' : 'cl'}`)
              .join(' | ');
            clinicalParts.push(`${isEs ? 'Otras potencias' : 'Other strengths'}: ${altStr}`);
          }
          if (product.timing) {
            clinicalParts.push(
              `${isEs ? 'Administración' : 'Timing'}: ${localizePenField(product.timing, isEs)} · 2-8 °C (BUD 30d) · ${product.needle || '31G/32G 4mm'}`
            );
          }

          body.push([
            { content: refCode, styles: { halign: 'center', fontStyle: 'bold', fontSize: 6.4, textColor: FORMULARY_PALETTE.navyMid } },
            { content: principleCell, styles: { textColor: FORMULARY_PALETTE.slate900 } },
            { content: cartCell, styles: { halign: 'center', fontStyle: 'bold', textColor: FORMULARY_PALETTE.navyMid } },
            { content: dialCell, styles: { textColor: FORMULARY_PALETTE.slate900 } },
            { content: sanitizePdfText(clinicalParts.join('\n')), styles: { textColor: FORMULARY_PALETTE.slate700 } },
            { content: sanitizePdfText(sci.halfLife || '-'), styles: { halign: 'center', textColor: FORMULARY_PALETTE.slate700 } },
          ]);
        }
      });
    });

    autoTable(doc, {
      startY: curY,
      head,
      body,
      theme: 'grid',
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      margin: { left: 12, right: 12, top: 14, bottom: 16 },
      styles: {
        fontSize: 6.9,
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
        fontSize: 7.0,
        cellPadding: { top: 2.8, bottom: 2.8, left: 2.2, right: 2.2 },
      },
      alternateRowStyles: {
        fillColor: FORMULARY_PALETTE.surface,
      },
      columnStyles: includePricing
        ? {
            0: { cellWidth: 18 },
            1: { cellWidth: 54 },
            2: { cellWidth: 26 },
            3: { cellWidth: 28 },
            4: { cellWidth: 31 },
            5: { cellWidth: 29 },
          }
        : {
            0: { cellWidth: 18 },
            1: { cellWidth: 42 },
            2: { cellWidth: 24 },
            3: { cellWidth: 26 },
            4: { cellWidth: 56 },
            5: { cellWidth: 20 },
          },
    });
  }

  // ── 4B. Enriched Clinical Pen Cards (Personalized Protocol Builder Only) ──
  const renderCard = (entry) => {
    const { index, product, variant, otherVariants, qty } = entry;
    const accentRgb = hexToRgb(product.categoryColor || '#0d9488');
    const atlasSku = formatAtlasPenSku(product.sku, index);
    const perMl = computePerMlRatio(variant.concentration, variant.volume);
    const sci = resolvePeptideScientificProfile(product);

    const clicksStr = variant.clicksRange
      ? `${variant.clicksRange} ${isEs ? 'clics' : 'clicks'}`
      : `${variant.clicksPerDose || 10} ${isEs ? 'clics' : 'clicks'}`;

    const doseText = sanitizePdfText(variant.doseBreakdown || `${variant.clicksPerDose || 10} units`);
    const freqText = sanitizePdfText(variant.frequency || 'Daily, Subcutaneous');
    const cycleText = sanitizePdfText(variant.cycleDuration || '4 to 6 weeks');
    const baseYieldLabel =
      variant.dosesPerPenLabel ||
      `${Math.floor((variant.totalUnits || 300) / (variant.clicksPerDose || 10))} doses`;
    const yieldText = sanitizePdfText(
      baseYieldLabel.includes('mL') || baseYieldLabel.length > 20
        ? baseYieldLabel
        : `${baseYieldLabel} · ${variant.volume || '3 mL'} (${variant.totalUnits || 300} clicks)`
    );

    // Molecular identity sub-line (shared with Vol. I)
    const molParts = [product.category || 'Clinical Peptide', atlasSku];
    if (sci.casNumber) molParts.push(`CAS ${sci.casNumber}`);
    if (sci.molecularWeight) molParts.push(`${sci.molecularWeight} Da`);
    if (sci.halfLife && sci.halfLife !== '-') molParts.push(`t1/2: ${sci.halfLife}`);
    const metaSubLine = sanitizePdfText(molParts.join(' · '));

    // Right-hand pill: Protocol qty, or Wholeseller/Role Fee (if includePricing & price available), or Pen Spec
    const unitPriceNum = Number(
      typeof resolvePrice === 'function'
        ? resolvePrice(product, variant)
        : (variant.wholesalePrice ??
            variant.wholesellerPrice ??
            product.wholesalePrice ??
            product.wholesellerPrice ??
            variant.price ??
            product.price ??
            0)
    );
    const formattedPrice = includePricing ? formatMoney(unitPriceNum) : null;

    let rightPillTitle;
    let rightPillValue;
    if (isProtocolMode) {
      rightPillTitle = isEs ? 'PLUMAS REQUERIDAS' : 'PENS REQUIRED';
      rightPillValue = sanitizePdfText(`${qty} x ${variant.concentration} (${variant.volume || '3 mL'})`);
    } else if (includePricing && formattedPrice) {
      rightPillTitle = isEs ? `TARIFA INSTITUCIONAL (${currency})` : `INSTITUTIONAL FEE (${currency})`;
      rightPillValue = sanitizePdfText(`${formattedPrice} · ${variant.concentration}/${variant.volume || '3 mL'}`);
    } else {
      rightPillTitle = isEs ? 'PRESENTACION DEL PEN' : 'PEN SPECIFICATION';
      rightPillValue = sanitizePdfText(`${variant.concentration || '-'} · ${variant.volume || '3 mL'} Pen`);
    }

    // Concise scientific & clinical footnote
    const footnoteParts = [];
    if (sci.targetSystem) {
      footnoteParts.push(
        sanitizePdfText(`${isEs ? 'Diana' : 'Target'}: ${sci.targetSystem}.`)
      );
    }
    if (otherVariants && otherVariants.length > 0) {
      const altList = otherVariants
        .map((ov) => {
          const ovClicks = ov.clicksRange || ov.clicksPerDose || 10;
          const ovRatio = computePerMlRatio(ov.concentration, ov.volume);
          return `${ov.concentration}/${ov.volume || '3 mL'} (${ovRatio}) @ ${ovClicks} ${isEs ? 'clics' : 'clicks'}`;
        })
        .join(' | ');
      footnoteParts.push(
        sanitizePdfText(`${isEs ? 'Otras potencias' : 'Other strengths'}: ${altList}.`)
      );
    }
    if (product.timing) {
      footnoteParts.push(
        sanitizePdfText(
          `${isEs ? 'Administracion' : 'Timing'}: ${product.timing} · 2-8 deg C (30d BUD) · ${product.needle || '31G/32G 4mm'}.`
        )
      );
    }

    // Measure wrapped lines for exact non-splitting card height
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    const doseLines = doc.splitTextToSize(doseText, 52).slice(0, 2);
    const dialLines = doc.splitTextToSize(sanitizePdfText(clicksStr), 48).slice(0, 2);
    doc.setFontSize(8.8);
    const freqLines = doc.splitTextToSize(freqText, 52).slice(0, 2);

    const heroLinesCount = Math.max(doseLines.length, dialLines.length, freqLines.length);
    const heroRowH = heroLinesCount > 1 ? 15.0 : 11.8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    const footnoteWrapped =
      footnoteParts.length > 0
        ? doc.splitTextToSize(footnoteParts.join(' '), cardW - 12).slice(0, 3)
        : [];
    const footnoteH = footnoteWrapped.length > 0 ? footnoteWrapped.length * 3.0 + 2.2 : 0;

    const cardH = 14.5 + heroRowH + 14.0 + footnoteH + 3.5;

    if (curY + cardH > bottomSafeY) {
      doc.addPage();
      curY = drawContinuationHeader(doc, { isEs, isProtocolMode });
    }

    // Card Shell
    doc.setFillColor(...FORMULARY_PALETTE.white);
    doc.setDrawColor(...FORMULARY_PALETTE.border);
    doc.setLineWidth(0.28);
    doc.roundedRect(marginX, curY, cardW, cardH, 2.4, 2.4, 'FD');

    // Numbered Circle + Title + Shared Molecular Sub-line
    const circleCx = marginX + 7.8;
    const circleCy = curY + 7.2;
    doc.setFillColor(...accentRgb);
    doc.circle(circleCx, circleCy, 3.4, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...FORMULARY_PALETTE.white);
    doc.text(String(index), circleCx, circleCy + 1.0, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.6);
    doc.setTextColor(...FORMULARY_PALETTE.slate900);
    doc.text(sanitizePdfText(product.name || 'Peptide Pen'), marginX + 14, curY + 7.0);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.3);
    doc.setTextColor(...FORMULARY_PALETTE.slate500);
    const clippedMeta = doc.splitTextToSize(metaSubLine, cardW - 44)[0] || '';
    doc.text(clippedMeta, marginX + 14, curY + 10.9);

    // Right-aligned mg/mL concentration
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(...FORMULARY_PALETTE.navyMid);
    doc.text(sanitizePdfText(perMl), marginX + cardW - 5.5, curY + 7.6, { align: 'right' });

    // Divider
    const divY = curY + 13.2;
    doc.setDrawColor(...FORMULARY_PALETTE.border);
    doc.setLineWidth(0.22);
    doc.line(marginX + 5.5, divY, marginX + cardW - 5.5, divY);

    // Hero 3-Metric Row
    const heroY = divY + 3.0;
    const barH = heroRowH - 2.0;
    const col1X = marginX + 6.0;
    const col2X = marginX + 68.0;
    const col3X = marginX + 126.0;

    // Metric 1: DOSE
    doc.setFillColor(...accentRgb);
    doc.roundedRect(col1X, heroY, 1.2, barH, 0.4, 0.4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.9);
    doc.setTextColor(...FORMULARY_PALETTE.slate500);
    doc.text(isEs ? 'DOSIS ACTIVA' : 'DOSE', col1X + 3.2, heroY + 2.6);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.0);
    doc.setTextColor(...FORMULARY_PALETTE.slate900);
    doseLines.forEach((ln, li) => doc.text(ln, col1X + 3.2, heroY + 7.0 + li * 3.8));

    // Metric 2: MECHANICAL PEN DIAL
    doc.setFillColor(...accentRgb);
    doc.roundedRect(col2X, heroY, 1.2, barH, 0.4, 0.4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.9);
    doc.setTextColor(...FORMULARY_PALETTE.slate500);
    doc.text(isEs ? 'DIAL MECÁNICO' : 'PEN CLICK-DIAL', col2X + 3.2, heroY + 2.6);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.4);
    doc.setTextColor(...FORMULARY_PALETTE.slate900);
    dialLines.forEach((ln, li) => doc.text(ln, col2X + 3.2, heroY + 7.0 + li * 3.8));

    // Metric 3: FREQUENCY
    doc.setFillColor(...accentRgb);
    doc.roundedRect(col3X, heroY, 1.2, barH, 0.4, 0.4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.9);
    doc.setTextColor(...FORMULARY_PALETTE.slate500);
    doc.text(isEs ? 'FRECUENCIA' : 'FREQUENCY', col3X + 3.2, heroY + 2.6);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(...FORMULARY_PALETTE.slate900);
    freqLines.forEach((ln, li) => doc.text(ln, col3X + 3.2, heroY + 7.0 + li * 3.6));

    // Secondary Row: CYCLE DURATION | YIELD / PEN | RIGHT PILL
    const secY = heroY + heroRowH + 1.5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.8);
    doc.setTextColor(...FORMULARY_PALETTE.slate500);
    doc.text(isEs ? 'DURACION DEL CICLO' : 'CYCLE DURATION', col1X, secY + 2.6);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.1);
    doc.setTextColor(...FORMULARY_PALETTE.slate900);
    doc.text(cycleText.slice(0, 32), col1X, secY + 7.0);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.8);
    doc.setTextColor(...FORMULARY_PALETTE.slate500);
    doc.text(isEs ? 'RENDIMIENTO / PEN' : 'YIELD / PEN', col2X, secY + 2.6);
    let yieldFs = 7.8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(yieldFs);
    while (doc.getTextWidth(yieldText) > 54 && yieldFs > 6.2) {
      yieldFs -= 0.25;
      doc.setFontSize(yieldFs);
    }
    doc.setTextColor(...FORMULARY_PALETTE.slate900);
    doc.text(yieldText, col2X, secY + 7.0);

    const specPillX = col3X;
    const specPillW = marginX + cardW - 5.5 - specPillX;
    const specPillH = 10.2;
    doc.setFillColor(...FORMULARY_PALETTE.surface);
    doc.setDrawColor(...FORMULARY_PALETTE.border);
    doc.setLineWidth(0.22);
    doc.roundedRect(specPillX, secY - 0.5, specPillW, specPillH, 1.8, 1.8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.5);
    doc.setTextColor(...FORMULARY_PALETTE.slate500);
    doc.text(rightPillTitle, specPillX + 3.0, secY + 2.7);

    let pillFs = 7.6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(pillFs);
    while (doc.getTextWidth(rightPillValue) > specPillW - 6 && pillFs > 6.0) {
      pillFs -= 0.25;
      doc.setFontSize(pillFs);
    }
    doc.setTextColor(...FORMULARY_PALETTE.navyDark);
    doc.text(rightPillValue, specPillX + 3.0, secY + 7.2);

    // Footnote
    if (footnoteWrapped.length > 0) {
      const fnY = secY + 11.4;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.4);
      doc.setTextColor(...FORMULARY_PALETTE.slate500);
      footnoteWrapped.forEach((ln, li) => {
        doc.text(ln, col1X, fnY + li * 3.0);
      });
    }

    curY += cardH + 3.2;
  };

  entries.forEach((entry) => { if (isProtocolMode) renderCard(entry); });

  // ── 5. Protocol Supply Summary (Protocol Mode Only) ──
  if (isProtocolMode) {
    const summaryH = 22;
    if (curY + summaryH > bottomSafeY) {
      doc.addPage();
      curY = drawContinuationHeader(doc, { isEs, isProtocolMode });
    }
    doc.setFillColor(...FORMULARY_PALETTE.navyDark);
    doc.roundedRect(marginX, curY + 1, cardW, summaryH, 2.2, 2.2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...FORMULARY_PALETTE.iceBlue);
    doc.text(
      isEs ? 'RESUMEN DE SUMINISTRO DEL PROTOCOLO' : 'PROTOCOL SUPPLY SUMMARY',
      marginX + 6,
      curY + 7.2
    );

    const summaryLine = entries
      .map((e) => `${e.qty}x ${sanitizePdfText(e.product.name)} (${sanitizePdfText(e.variant.concentration || '')})`)
      .join('  ·  ');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...FORMULARY_PALETTE.white);
    const wrappedSummary = doc.splitTextToSize(summaryLine, cardW - 42).slice(0, 2);
    doc.text(wrappedSummary, marginX + 6, curY + 12.6, { lineHeightFactor: 1.35 });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...FORMULARY_PALETTE.white);
    doc.text(`${totalProtocolPens} ${isEs ? 'Pens' : 'Pens'}`, marginX + cardW - 6, curY + 13.2, { align: 'right' });
  }

  // ── 6. Unified Scientific Appendix & Balanced Peer-Reviewed Citations ──
  doc.addPage();
  let appY = drawAppendixHeading(doc, {
    startY: 18,
    kicker: isEs ? 'APÉNDICE CIENTÍFICO Y CALIBRACIÓN DEL DIAL' : 'SCIENTIFIC & CLICK-DIAL CALIBRATION APPENDIX',
    title: isEs
      ? 'Conversión Volumétrica por Concentración y Evidencia Clínica'
      : 'Multi-Concentration Volumetric Conversion & Clinical Evidence',
    subtitle: isEs
      ? 'Guía técnica de equivalencia de clics (1 clic = 0.01 mL) generada sobre las presentaciones reales de este formulario y literatura indexada.'
      : 'Technical click-to-dose equivalence guide (1 click = 0.01 mL) synchronized dynamically with this formulary and PubMed literature.',
  });

  appY = drawPenDialDiagram(doc, { startY: appY, isEs });

  // Build dynamic conversion examples strictly from actual loaded pen entries
  const pickDynamicConversionLine = (entry) => {
    const v = entry.variant || {};
    const conc = sanitizePdfText(v.concentration || '5 mg');
    const vol = sanitizePdfText(v.volume || '3 mL');
    const ratio = sanitizePdfText(computePerMlRatio(conc, vol));
    const cl = v.clicksRange || String(v.clicksPerDose || 10);
    const dose = sanitizePdfText(localizePenField(v.doseBreakdown || `${cl} clicks`, isEs).split('(')[0].trim());
    return `${sanitizePdfText(entry.product?.name || 'Pen')}: ${conc} / ${vol} (${ratio}) -> ${cl} ${isEs ? 'clics' : 'clicks'} = ${dose}.`;
  };

  const pickedExamples = [];
  const seenExNames = new Set();
  const singlePenEntries = entries.filter((e) => !e.variant?.isBundle && !e.product?.isBundle);
  const priorityMatchers = [
    /glp-3|retatrutide|5-amino/i,
    /bpc-157/i,
    /epitalon|epithalon|mots-c/i,
    /cjc-1295|ghk-cu|nad\+/i,
  ];
  priorityMatchers.forEach((re) => {
    const hit = singlePenEntries.find((e) => re.test(e.product?.name || '') && !seenExNames.has(e.product?.name));
    if (hit) {
      seenExNames.add(hit.product.name);
      pickedExamples.push(pickDynamicConversionLine(hit));
    }
  });
  for (const e of singlePenEntries) {
    if (pickedExamples.length >= 4) break;
    if (e.product?.name && !seenExNames.has(e.product.name)) {
      seenExNames.add(e.product.name);
      pickedExamples.push(pickDynamicConversionLine(e));
    }
  }

  const hasBioUnitsItem = entries.some((e) => /\biu\b/i.test(e.variant?.concentration || ''));
  const secondCardBullets = isEs
    ? [
        'Stacks co-formulados (ej. BPC-157 + TB-500, CJC-1295 + Ipamorelin): cartucho estéril único de 3.0 mL con dosificación combinada por clic.',
        hasBioUnitsItem
          ? 'Unidades Biológicas (IU) vs Masa (mg): "IU" aplica exclusivamente a gonadotropinas (hCG 5,000 IU / HMG 75 IU en 3 mL).'
          : 'Volumen estándar del cartucho: 3.0 mL (300 clics totales). Máximo mecánico recomendado por inyección: 60 clics (0.60 mL).',
        'Verificar siempre la concentración impresa (mg/mL) y realizar purga inicial de 2 clics antes de la primera dosis.',
      ]
    : [
        'Co-formulated stacks (e.g. BPC-157 + TB-500, CJC-1295 + Ipamorelin): single sterile 3.0 mL cartridge delivering synchronized ratio per click.',
        hasBioUnitsItem
          ? 'Biological Units (IU) vs Mass (mg): "IU" denotes biological gonadotropin activity strictly for hCG 5,000 IU / HMG 75 IU (3 mL).'
          : 'Standard cartridge capacity: 3.0 mL (300 nominal clicks). Mechanical single-turn limit: 60 clicks (0.60 mL) per injection.',
        'Always verify the dispensed cartridge concentration (mg/mL) and prime 2 clicks before the initial injection.',
      ];

  appY = drawReferenceCardsGrid(doc, {
    startY: appY,
    cards: [
      {
        title: isEs ? 'Ejemplos de Conversión del Catálogo Actual' : 'Live Formulary Click-to-Dose Examples',
        bullets: pickedExamples.length > 0
          ? pickedExamples
          : [
              isEs
                ? 'Fórmula general: Dosis por clic = Concentración total (mg o mcg) / 300 clics (para cartucho de 3.0 mL).'
                : 'General rule: Dose per click = Total cartridge potency / 300 clicks (for standard 3.0 mL cartridge).',
            ],
      },
      {
        title: isEs ? 'Stacks Combinados, Unidades (IU) y Manejo' : 'Co-Formulated Stacks, IU & Pen Handling',
        bullets: secondCardBullets,
      },
    ],
  });

  // Balanced landmark citations across distinct categories present in `entries`
  const balancedProducts = [];
  const seenCats = new Set();
  entries.forEach((e) => {
    const cat = e.product?.category || 'other';
    if (!seenCats.has(cat)) {
      seenCats.add(cat);
      balancedProducts.push(e.product);
    }
  });
  entries.forEach((e) => {
    if (!balancedProducts.includes(e.product)) balancedProducts.push(e.product);
  });

  const citations = collectPeptideLandmarkCitations(balancedProducts, 6, { maxPerPeptide: 1 });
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

  return { isProtocolMode, entries, resolvedRef, issuedDate, endY };
}

/**
 * Returns a PDF Blob directly for DocumentPreviewModal (unified with Vol. I & Vol. III),
 * including full-bleed editorial cover, mechanical click-dial diagram, QR code, and optional clinic personalization.
 */
export async function buildAtlasPensDossierPdfBlob(opts = {}) {
  const {
    products = [],
    protocolItems = [],
    lang = 'en',
    includePricing = false,
    includeCover = true,
    recipientName = '',
    documentRef = null,
  } = opts;
  const isEs = lang === 'es';
  const isProtocolMode = Array.isArray(protocolItems) && protocolItems.length > 0;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const issuedDate = new Date().toISOString().slice(0, 10);
  const resolvedRef =
    documentRef ||
    (isProtocolMode
      ? 'ATL-PRO-PEN-2026'
      : includePricing
        ? 'ATL-FORM-PEN-2026'
        : 'ATL-SCI-PEN-2026');

  doc.setProperties({
    title: isProtocolMode
      ? isEs
        ? 'Protocolo Clinico de Plumas de Peptidos - Atlas Health'
        : 'Personalized Peptide Pen Protocol - Atlas Health'
      : includePricing
        ? isEs
          ? 'Formulario Clinico de Plumas de Peptidos · Tarifa Institucional - Atlas Health'
          : 'Clinical Peptide Pen Formulary · Institutional Schedule - Atlas Health'
        : isEs
          ? 'Dossier Cientifico de Plumas de Peptidos - Atlas Health'
          : 'Clinical Peptide Pen Scientific Dossier - Atlas Health',
    subject: 'Pre-Filled Multi-Dose Peptide Pen Cartridges (0.01 mL Mechanical Click Calibration)',
    author: 'Atlas Health Services · Clinical Pharmacology Division',
    keywords: 'peptide pens, mechanical click dial, clinical formulary, pharmacology, atlas health',
    creator: 'Atlas Health Clinical Formulary Engine',
  });

  const skipPages = [];
  if (includeCover && !isProtocolMode) {
    const qrDataUrl = await generateQrDataUrl('https://www.atlashealth-services.com/pricing/pens');
    drawFullBleedEditorialCover(doc, {
      collectionTag: 'ATLAS CLINICAL FORMULARY COLLECTION',
      volumeLabel: isEs ? 'VOLUMEN II · PLUMAS MULTIDOSIS 3 ML' : 'VOLUME II · 3 ML MULTI-DOSE PENS',
      title: isEs ? 'Plumas Multidosis de Péptidos' : 'Multi-Dose Peptide Pens',
      subtitle: isEs
        ? 'Guía clínica de dosificación por clics mecánicos (1 clic = 0.01 mL), perfiles moleculares, conversión multi-concentración y evidencia científica.'
        : 'Clinical click-dial dosing formulary (1 click = 0.01 mL), molecular profiles, concentration conversion, and peer-reviewed evidence.',
      recipientName,
      documentRef: resolvedRef,
      issuedDate,
      editionLabel: includePricing
        ? isEs
          ? 'FORMULARIO + TARIFA INSTITUCIONAL'
          : 'FORMULARY + INSTITUTIONAL SCHEDULE'
        : isEs
          ? 'DOSSIER CIENTÍFICO · SIN TARIFA'
          : 'SCIENTIFIC DOSSIER · NON-COMMERCIAL',
      pillars: [
        { k: isEs ? 'CALIBRACIÓN DIAL' : 'DIAL CALIBRATION', v: isEs ? '1 clic = 0.01 mL (300/cart.)' : '1 click = 0.01 mL (300/cart.)' },
        { k: isEs ? 'FORMULACIONES' : 'FORMULARY DEPTH', v: `${products.length} ${isEs ? 'Péptidos en Pen 3 mL' : '3 mL Pen Formulas'}` },
        { k: isEs ? 'ESTABILIDAD' : 'COLD-CHAIN', v: '2 - 8 °C · >= 99.0% HPLC' },
      ],
      qrDataUrl,
      qrUrlLabel: 'atlashealth-services.com/pricing/pens',
      isEs,
    });
    skipPages.push(1);
    doc.addPage();
  }

  const volStartPage = doc.internal.getNumberOfPages();
  const res = renderPensVolumeIntoDoc(doc, { ...opts, documentRef: resolvedRef, issuedDate });
  if (!isProtocolMode && res?.endY) {
    drawB2BOrderingGuideBox(doc, {
      startY: res.endY + 4,
      currency: opts.currency || 'EUR',
      isEs,
      includePricing,
    });
  }

  applyPdfOutlineBookmarks(doc, [
    ...(includeCover && !isProtocolMode ? [{ title: isEs ? 'Portada Vol. II' : 'Cover Vol. II', pageNumber: 1 }] : []),
    { title: isEs ? 'Plumas Multidosis 3 mL' : '3 mL Multi-Dose Pens', pageNumber: volStartPage },
    { title: isEs ? 'Calibración del Dial y Literatura' : 'Dial Calibration & Literature', pageNumber: doc.internal.getNumberOfPages() },
  ]);

  applyInstitutionalFooters(doc, {
    rightUrl: 'https://www.atlashealth-services.com/pricing/pens',
    isEs,
    includePricing: !isProtocolMode && includePricing,
    skipPages,
  });

  return doc.output('blob');
}

/**
 * Backwards-compatible helper that generates and opens the PDF via previewOrSavePdf.
 */
export async function generateAtlasPensDossierPdf(opts = {}) {
  const isEs = opts.lang === 'es';
  const isProtocolMode = Array.isArray(opts.protocolItems) && opts.protocolItems.length > 0;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const issuedDate = new Date().toISOString().slice(0, 10);
  const { entries, resolvedRef } = renderPensVolumeIntoDoc(doc, { ...opts, issuedDate });
  applyInstitutionalFooters(doc, {
    rightUrl: 'https://www.atlashealth-services.com/pricing/pens',
    isEs,
    includePricing: !isProtocolMode && Boolean(opts.includePricing),
  });

  const filename = isProtocolMode
    ? isEs
      ? `Atlas_Health_Protocolo_Plumas_${issuedDate}.pdf`
      : `Atlas_Health_Peptide_Pen_Protocol_${issuedDate}.pdf`
    : opts.includePricing
      ? isEs
        ? `Atlas_Health_Formulario_Plumas_${opts.currency || 'USD'}.pdf`
        : `Atlas_Health_Peptide_Pen_Formulary_${opts.currency || 'USD'}.pdf`
      : isEs
        ? `Atlas_Health_Dossier_Cientifico_Plumas_${issuedDate}.pdf`
        : `Atlas_Health_Peptide_Pen_Scientific_Dossier_${issuedDate}.pdf`;

  return previewOrSavePdf(doc, filename, {
    title: isProtocolMode
      ? isEs
        ? 'Plumas Precargadas — Protocolo Clínico PDF'
        : 'Pre-Filled Peptide Pens — Clinical Protocol PDF'
      : isEs
        ? 'Plumas Precargadas — Formulario Clínico PDF'
        : 'Pre-Filled Peptide Pens — Clinical Formulary PDF',
    subtitle: `${entries.length} ${isEs ? 'fórmulas' : 'formulas'} · ${resolvedRef}`,
  });
}
