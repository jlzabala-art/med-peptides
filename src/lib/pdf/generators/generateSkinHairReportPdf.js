/**
 * generateSkinHairReportPdf.js
 * ─────────────────────────────────────────────────────────────────────────────
 * ATLAS DermaHair DNA™ — Skin & Hair genomic report (TrichoTest™-style layout)
 * built EXCLUSIVELY from 24Genetics Skin & Hair genotypes + clinical anamnesis.
 *
 * Sections (mirrors Fagron TrichoTest™ structure, extended with Skin):
 *   Cover   · Patient data, scope, 6-domain radar, genetic priorities
 *   I       · Hair actives matrix (cosmetic or Rx depending on practice mode)
 *   II      · Skin actives matrix + in-cabin procedures (Skin differentiator)
 *   III     · Nutricosmetic / micronutrient actives (100% genotype-driven)
 *   IV      · Personalized formulas ready for the clinic / pharmacy
 *   V       · Full 24Genetics genotype tables by category
 *   VI      · Methodology, PGx transparency, disclaimer & references
 */

import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import QRCode from 'qrcode';
import {
  patchPdfDoc,
  measureWrappedBlock,
  fitSingleLineByWord,
  drawPdfRadarChart,
  pdfColors,
} from '../clinicalPdfKit.js';
import {
  evaluateSkinHair24g,
  PRACTICE_MODES,
  EVIDENCE_SOURCES,
} from '../../../data/genomics/skinHairEngine24g.js';

const A4 = [595.28, 841.89];
const M = 36; // page margin
const CONTENT_W = A4[0] - M * 2;

const CATEGORY_ORDER = ['hair', 'premature_aging', 'aesthetics', 'pathologies', 'vitamins_minerals', 'others'];

const T = {
  es: {
    brand: 'ATLAS DermaHair DNA™',
    subtitle: 'Informe Genómico de Piel y Cabello · Basado en 24Genetics Skin & Hair',
    modeAesthetic: 'EDICIÓN CLÍNICA ESTÉTICA · 100% COSMÉTICO (SIN MEDICAMENTOS)',
    modeRx: 'EDICIÓN MÉDICA · INCLUYE FÓRMULAS MAGISTRALES CON RECETA',
    patient: 'Cliente / Paciente', sample: 'ID Muestra 24Genetics', gender: 'Sexo', date: 'Fecha del informe',
    clinic: 'Centro', specialist: 'Responsable', age: 'Edad',
    scope: 'Alcance del análisis',
    scopeText: (n, o) => `${n} rasgos genéticos de piel y cabello evaluados a partir del informe 24Genetics Skin & Hair. ${o > 0 ? `${o} rasgos no se incluyen en este informe por estar ajustados al sexo por el laboratorio.` : ''}`,
    domains: 'Perfil de 6 dominios (100 = más favorable)',
    priorities: 'Top Prioridades (Necesita refuerzo)',
    strengths: 'Tus 3 Fortalezas Naturales (Verde)',
    noPriorities: 'Sin rasgos desfavorables destacados.',
    weeklyTitle: 'RUTINA SEMANAL (GUÍA PARA EL ESPEJO DEL BAÑO)',
    labsTitle: 'ANALÍTICA RECOMENDADA ANTES DE EMPEZAR',
    signTitleRx: 'VALIDACIÓN Y FIRMA MÉDICA',
    signTitleAes: 'VALIDACIÓN DEL CENTRO Y REVISIÓN A 90 DÍAS',
    signFieldsRx: ['Médico prescriptor', 'Nº Colegiado', 'Fecha y Firma', 'Próxima revisión: 90 días'],
    signFieldsAes: ['Especialista / Centro', 'Fecha de entrega', 'Revisión en cabina: 30 / 60 / 90 días', 'Notas'],
    qrHint: 'Escanea para ver online',
    stats: (s) => `${s.highRiskCount} rasgos de prioridad alta · ${s.moderateRiskCount} moderados · ${s.favorableCount} favorables`,
    howToReadTitle: 'Cómo leer este informe (en 3 pasos)',
    howToReadText: '1) Rojo = tu piel o cabello necesita refuerzo extra ahi. 2) Verde = tus genes ya te protegen bien en esa zona. 3) Ve directo a "Tu Plan en 30 Segundos" en la página 2 para saber qué usar mañana, noche y en cabina.',
    quickPlanTitle: 'TU PLAN EN 30 SEGUNDOS (RESUMEN EN LENGUAJE CLARO)',
    s1: 'SECCIÓN I · CABELLO — Matriz de Activos Recomendados',
    s1rx: 'SECCIÓN I · CABELLO — Matriz de Principios Activos y Medicamentos',
    s2: 'SECCIÓN II · PIEL — Matriz Dermocosmética (Diferencial 24G)',
    s2b: 'Tratamientos en Cabina Recomendados',
    s3: 'SECCIÓN III · NUTRICOSMÉTICA — Activos Orales Guiados por Genotipo',
    s4: 'SECCIÓN IV · FÓRMULAS PERSONALIZADAS',
    s5: 'SECCIÓN V · DATOS GENÉTICOS COMPLETOS (24Genetics Skin & Hair)',
    s6: 'SECCIÓN VI · METODOLOGÍA, TRANSPARENCIA Y REFERENCIAS',
    colActive: 'Activo', colScore: 'Idoneidad', colEvidence: 'Base', colMarkers: 'Marcadores 24G / Motivo',
    evGen: 'GENOTIPO 24G', evPath: 'VÍA 24G', evClin: 'ANAMNESIS',
    blocked: 'BLOQUEADO',
    rxBadge: 'REQUIERE RECETA', cosmeticBadge: 'COSMÉTICO · SIN RECETA',
    vehicle: 'Vehículo', posology: 'Modo de uso',
    trait: 'Rasgo', result: 'Resultado', genotypes: 'Genes (genotipo)',
    cat: {
      hair: 'Cabello', premature_aging: 'Envejecimiento prematuro', aesthetics: 'Estética',
      pathologies: 'Patologías cutáneas', vitamins_minerals: 'Vitaminas y minerales', others: 'Otros',
    },
    lvl: { '-2': 'Desfavorable', '-1': 'Poco desfavorable', '0': 'Media', '1': 'Poco favorable', '2': 'Favorable' },
    methodTitle: 'Metodología',
    methodText: 'Este informe reorganiza los genotipos impresos en el informe 24Genetics Skin & Hair (GWAS, Illumina GSA) en un formato de decisión clínica inspirado en los informes farmacogenéticos capilares. Cada recomendación indica su base: GENOTIPO 24G (rasgo desfavorable del propio informe), VÍA 24G (vía biológica relacionada) o ANAMNESIS (cuestionario clínico/estético). El índice de idoneidad (0-100) prioriza activos; no es un porcentaje de respuesta farmacogenética.',
    gapsTitle: 'Transparencia: genes farmacogenéticos NO incluidos en 24Genetics Skin & Hair',
    gapsText: 'Los siguientes genes de tests farmacogenéticos capilares no están en este informe, por lo que no se ha inferido ningún resultado sobre ellos:',
    disclaimerTitle: 'Aviso',
    disclaimerAesthetic: 'Documento de orientación dermocosmética y nutricosmética para centros de estética. No constituye diagnóstico ni prescripción médica y no recomienda medicamentos. El informe original de 24Genetics no es válido para uso clínico o diagnóstico. Ante caída capilar intensa, en placas, o lesiones cutáneas, derivar a dermatología.',
    disclaimerRx: 'Documento de apoyo a la prescripción para uso exclusivo del médico. Las decisiones sobre medicamentos se basan en la valoración clínica; los genotipos 24Genetics aportan contexto de predisposición, no farmacogenética. Verificar contraindicaciones, embarazo y analítica antes de prescribir.',
    refs: 'Referencias',
    page: 'Página',
  },
  en: {
    brand: 'ATLAS DermaHair DNA™',
    subtitle: 'Skin & Hair Genomic Report · Based on 24Genetics Skin & Hair',
    modeAesthetic: 'AESTHETIC CLINIC EDITION · 100% COSMETIC (NO DRUGS)',
    modeRx: 'MEDICAL EDITION · INCLUDES PRESCRIPTION COMPOUNDED FORMULAS',
    patient: 'Client / Patient', sample: '24Genetics Sample ID', gender: 'Sex', date: 'Report date',
    clinic: 'Clinic', specialist: 'Specialist', age: 'Age',
    scope: 'Analysis scope',
    scopeText: (n, o) => `${n} skin and hair genetic traits evaluated from the 24Genetics Skin & Hair report. ${o > 0 ? `${o} traits are not included as the lab adjusts them by sex.` : ''}`,
    domains: '6-domain profile (100 = most favorable)',
    priorities: 'Top Priorities (Needs Support)',
    strengths: 'Your 3 Natural Strengths (Green)',
    noPriorities: 'No notable unfavorable traits.',
    weeklyTitle: 'WEEKLY BATHROOM MIRROR ROUTINE',
    labsTitle: 'RECOMMENDED BASELINE LAB CHECKS',
    signTitleRx: 'PHYSICIAN VALIDATION & SIGNATURE',
    signTitleAes: 'CLINIC SIGN-OFF & 90-DAY REVIEW',
    signFieldsRx: ['Prescribing Physician', 'License / Reg. No.', 'Date & Signature', 'Follow-up: 90 days'],
    signFieldsAes: ['Specialist / Clinic', 'Issue Date', 'In-clinic review: 30 / 60 / 90 days', 'Notes'],
    qrHint: 'Scan for online report',
    stats: (s) => `${s.highRiskCount} high-priority traits · ${s.moderateRiskCount} moderate · ${s.favorableCount} favorable`,
    howToReadTitle: 'How to read this report (3 easy steps)',
    howToReadText: '1) Red = your skin or hair needs extra support here. 2) Green = your DNA already protects you well here. 3) Jump to "Your 30-Second Action Plan" on page 2 for what to use morning, night, and in-clinic.',
    quickPlanTitle: 'YOUR 30-SECOND ACTION PLAN (PLAIN-LANGUAGE GUIDE)',
    s1: 'SECTION I · HAIR — Recommended Actives Matrix',
    s1rx: 'SECTION I · HAIR — Active Ingredients & Drugs Matrix',
    s2: 'SECTION II · SKIN — Dermocosmetic Matrix (24G Differentiator)',
    s2b: 'Recommended In-Cabin Treatments',
    s3: 'SECTION III · NUTRICOSMETICS — Genotype-Guided Oral Actives',
    s4: 'SECTION IV · PERSONALIZED FORMULAS',
    s5: 'SECTION V · COMPLETE GENETIC DATA (24Genetics Skin & Hair)',
    s6: 'SECTION VI · METHODOLOGY, TRANSPARENCY & REFERENCES',
    colActive: 'Active', colScore: 'Suitability', colEvidence: 'Basis', colMarkers: '24G markers / Rationale',
    evGen: '24G GENOTYPE', evPath: '24G PATHWAY', evClin: 'ANAMNESIS',
    blocked: 'BLOCKED',
    rxBadge: 'PRESCRIPTION REQUIRED', cosmeticBadge: 'COSMETIC · NO RX',
    vehicle: 'Vehicle', posology: 'Directions',
    trait: 'Trait', result: 'Result', genotypes: 'Genes (genotype)',
    cat: {
      hair: 'Hair', premature_aging: 'Premature aging', aesthetics: 'Aesthetics',
      pathologies: 'Skin pathologies', vitamins_minerals: 'Vitamins & minerals', others: 'Others',
    },
    lvl: { '-2': 'Unfavorable', '-1': 'Slightly unfavorable', '0': 'Average', '1': 'Slightly favorable', '2': 'Favorable' },
    methodTitle: 'Methodology',
    methodText: 'This report reorganizes the genotypes printed in the 24Genetics Skin & Hair report (GWAS, Illumina GSA) into a clinical decision format inspired by hair pharmacogenetic reports. Each recommendation states its basis: 24G GENOTYPE (unfavorable trait in the report itself), 24G PATHWAY (related biological pathway) or ANAMNESIS (clinical/aesthetic questionnaire). The suitability index (0-100) ranks actives; it is not a pharmacogenetic response percentage.',
    gapsTitle: 'Transparency: pharmacogenetic genes NOT included in 24Genetics Skin & Hair',
    gapsText: 'The following genes used by hair pharmacogenetic tests are absent from this report; no result has been inferred for them:',
    disclaimerTitle: 'Disclaimer',
    disclaimerAesthetic: 'Dermocosmetic and nutricosmetic guidance for aesthetic clinics. It is not a diagnosis or medical prescription and does not recommend drugs. The original 24Genetics report is not valid for clinical or diagnostic use. Refer to dermatology for intense or patchy hair loss or skin lesions.',
    disclaimerRx: 'Prescribing-support document for physician use only. Drug decisions rely on clinical assessment; 24Genetics genotypes provide predisposition context, not pharmacogenetics. Check contraindications, pregnancy and labs before prescribing.',
    refs: 'References',
    page: 'Page',
  },
};

export async function generateSkinHairReportPdf({
  sampleId,
  patientName,
  clinicName,
  specialistName,
  traits,
  gender,
  practiceMode = PRACTICE_MODES.AESTHETIC_CLINIC,
  audience = 'professional', // 'client' (simple 3-4p) | 'professional' (full)
  anamnesis = {},
  lang = 'es',
} = {}) {
  const L = lang === 'en' ? 'en' : 'es';
  const t = T[L];
  const isClientEdition = audience === 'client';
  const report = evaluateSkinHair24g({
    sampleId, patientName, clinicName, specialistName, traits, gender, practiceMode, anamnesis, lang: L,
  });
  const isAesthetic = report.practiceMode === PRACTICE_MODES.AESTHETIC_CLINIC;

  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const italic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  patchPdfDoc(pdfDoc, { font, bold, italic });
  pdfDoc.setTitle(`${t.brand} - ${report.patient.name} - ${report.patient.sampleId}`);
  pdfDoc.setAuthor('Atlas Health Services');

  const C = pdfColors;
  const accent = isAesthetic ? rgb(157 / 255, 23 / 255, 77 / 255) : C.navyPrimary; // rose for aesthetic, navy for Rx
  const accentBg = isAesthetic ? rgb(253 / 255, 242 / 255, 248 / 255) : C.googleBlueBg;

  let page;
  let y;

  const newPage = () => {
    page = pdfDoc.addPage(A4);
    page.drawRectangle({ x: 0, y: A4[1] - 6, width: A4[0], height: 6, color: accent });
    page.drawText(t.brand, { x: M, y: A4[1] - 24, size: 8.5, font: bold, color: accent });
    const right = `${report.patient.name} · ${report.patient.sampleId}`;
    page.drawText(right, { x: A4[0] - M - font.widthOfTextAtSize(right, 7.5), y: A4[1] - 24, size: 7.5, font, color: C.mutedSlate });
    page.drawLine({ start: { x: M, y: A4[1] - 31 }, end: { x: A4[0] - M, y: A4[1] - 31 }, thickness: 0.5, color: C.gcpBorder });
    y = A4[1] - 48;
  };

  const ensure = (h) => {
    if (y - h < 50) newPage();
  };

  const text = (str, { x = M, size = 8.5, f = font, color = C.darkSlate, maxWidth = CONTENT_W, lh, maxLines = 12 } = {}) => {
    const lineH = lh || size * 1.35;
    const { lines } = measureWrappedBlock(str, { font: f, size, maxWidth, lineHeight: lineH, maxLines });
    for (const line of lines) {
      page.drawText(line, { x, y, size, font: f, color });
      y -= lineH;
    }
  };

  const measure = (str, size, f, maxWidth, maxLines = 12) =>
    measureWrappedBlock(str, { font: f, size, maxWidth, lineHeight: size * 1.35, maxLines });

  const sectionTitle = (str) => {
    ensure(40);
    y -= 6;
    page.drawRectangle({ x: M, y: y - 6, width: CONTENT_W, height: 22, color: accentBg });
    page.drawRectangle({ x: M, y: y - 6, width: 3, height: 22, color: accent });
    page.drawText(fitSingleLineByWord(str, bold, 10.5, CONTENT_W - 16), { x: M + 10, y: y + 1, size: 10.5, font: bold, color: accent });
    y -= 28;
  };

  const pill = (label, x, yy, fg, bg, size = 6.2) => {
    const w = bold.widthOfTextAtSize(label, size) + 8;
    page.drawRectangle({ x, y: yy - 2.5, width: w, height: size + 5, color: bg, borderColor: fg, borderWidth: 0.5 });
    page.drawText(label, { x: x + 4, y: yy, size, font: bold, color: fg });
    return w;
  };

  const levelColors = (lvl) => {
    if (lvl <= -2) return { fg: C.gcpRed, bg: C.gcpRedBg };
    if (lvl === -1) return { fg: C.gcpAmber, bg: C.gcpAmberBg };
    if (lvl >= 1) return { fg: C.gcpGreen, bg: C.gcpGreenBg };
    return { fg: C.gcpPillText, bg: C.gcpPillBg };
  };

  const scoreColor = (s, blocked) => {
    if (blocked) return C.gcpRed;
    if (s >= 85) return C.gcpGreen;
    if (s >= 65) return C.googleBlue;
    return C.mutedSlate;
  };

  const evidenceLabel = (src) =>
    src === EVIDENCE_SOURCES.GENOTYPE_DIRECT ? t.evGen : src === EVIDENCE_SOURCES.PATHWAY_SUPPORT ? t.evPath : t.evClin;

  // ── Actives matrix (TrichoTest-like ranked bars) ──
  const activesMatrix = (actives) => {
    const colName = 215;
    const colBar = 92;
    const colEv = 64;
    const xBar = M + colName + 6;
    const xEv = xBar + colBar + 8;
    const xRat = xEv + colEv + 4;
    const ratW = A4[0] - M - xRat;

    ensure(20);
    page.drawText(t.colActive, { x: M, y, size: 7, font: bold, color: C.mutedSlate });
    page.drawText(t.colScore, { x: xBar, y, size: 7, font: bold, color: C.mutedSlate });
    page.drawText(t.colEvidence, { x: xEv, y, size: 7, font: bold, color: C.mutedSlate });
    page.drawText(t.colMarkers, { x: xRat, y, size: 7, font: bold, color: C.mutedSlate });
    y -= 6;
    page.drawLine({ start: { x: M, y }, end: { x: A4[0] - M, y }, thickness: 0.6, color: C.gcpBorder });
    y -= 10;

    for (const a of actives) {
      const name = L === 'es' ? a.name : (a.nameEn || a.name);
      const rationale = `${a.blocked && a.blockReason ? `[${a.blockReason}] ` : ''}${L === 'es' ? a.rationaleEs : a.rationaleEn}`;
      const nameM = measure(name, 7.8, bold, colName, 4);
      const ratM = measure(rationale, 6.6, font, ratW, 7);
      const mkM = measure(a.markers || '', 6.2, italic, ratW, 3);
      const rowH = Math.max(nameM.height, ratM.height + mkM.height + 2, 22) + 6;
      ensure(rowH + 4);
      const top = y;

      // Name
      let yy = top;
      for (const ln of nameM.lines) {
        page.drawText(ln, { x: M, y: yy, size: 7.8, font: bold, color: a.blocked ? C.mutedSlate : C.darkSlate });
        yy -= 7.8 * 1.35;
      }
      // Score bar
      const col = scoreColor(a.score, a.blocked);
      page.drawRectangle({ x: xBar, y: top - 2, width: colBar - 26, height: 7, color: C.gcpPillBg });
      page.drawRectangle({ x: xBar, y: top - 2, width: Math.max(2, ((colBar - 26) * (a.blocked ? 100 : a.score)) / 100), height: 7, color: col });
      page.drawText(a.blocked ? '--' : `${a.score}`, { x: xBar + colBar - 22, y: top - 1, size: 7.5, font: bold, color: col });
      if (a.blocked) pill(t.blocked, xBar, top - 14, C.gcpRed, C.gcpRedBg, 5.8);
      // Evidence pill
      const ev = evidenceLabel(a.evidenceSource);
      const evCol = a.evidenceSource === EVIDENCE_SOURCES.CLINICAL_ANAMNESIS
        ? { fg: C.gcpPillText, bg: C.gcpPillBg }
        : a.evidenceSource === EVIDENCE_SOURCES.PATHWAY_SUPPORT
          ? { fg: C.googleBlue, bg: C.googleBlueBg }
          : { fg: C.gcpGreen, bg: C.gcpGreenBg };
      pill(ev, xEv, top - 1, evCol.fg, evCol.bg, 5.6);
      // Rationale + markers
      yy = top;
      for (const ln of ratM.lines) {
        page.drawText(ln, { x: xRat, y: yy, size: 6.6, font, color: C.darkSlate });
        yy -= 6.6 * 1.35;
      }
      for (const ln of mkM.lines) {
        page.drawText(ln, { x: xRat, y: yy, size: 6.2, font: italic, color: C.mutedSlate });
        yy -= 6.2 * 1.35;
      }
      y = top - rowH;
      page.drawLine({ start: { x: M, y: y + 4 }, end: { x: A4[0] - M, y: y + 4 }, thickness: 0.3, color: C.cardBorder });
    }
    y -= 6;
  };

  // ════════════════════════════════════════════════════════════════════════
  // COVER PAGE
  // ════════════════════════════════════════════════════════════════════════
  page = pdfDoc.addPage(A4);
  page.drawRectangle({ x: 0, y: A4[1] - 150, width: A4[0], height: 150, color: accent });
  page.drawText(t.brand, { x: M, y: A4[1] - 62, size: 26, font: bold, color: C.white });
  page.drawText(t.subtitle, { x: M, y: A4[1] - 86, size: 11, font, color: C.white });
  const modeLabel = isAesthetic ? t.modeAesthetic : t.modeRx;
  page.drawRectangle({ x: M, y: A4[1] - 124, width: bold.widthOfTextAtSize(modeLabel, 8) + 16, height: 20, color: C.white });
  page.drawText(modeLabel, { x: M + 8, y: A4[1] - 117, size: 8, font: bold, color: accent });

  // QR Code to live interactive online report
  try {
    const portalUrl = `https://www.atlashealth-services.com/skin-hair-report?sample=${encodeURIComponent(report.patient.sampleId)}&mode=${encodeURIComponent(report.practiceMode)}&lang=${L}`;
    const qrBuf = await QRCode.toBuffer(portalUrl, { width: 160, margin: 1, color: { dark: '#0f172a', light: '#ffffff' } });
    const qrImg = await pdfDoc.embedPng(qrBuf);
    const qrX = A4[0] - M - 76;
    page.drawRectangle({ x: qrX - 4, y: A4[1] - 128, width: 80, height: 92, color: C.white });
    page.drawImage(qrImg, { x: qrX, y: A4[1] - 114, width: 72, height: 72 });
    page.drawText(fitSingleLineByWord(t.qrHint, bold, 5.8, 74), { x: qrX, y: A4[1] - 124, size: 5.8, font: bold, color: accent });
  } catch { /* ignore QR failure */ }

  y = A4[1] - 178;

  // Patient data grid
  const p = report.patient;
  const cells = [
    [t.patient, p.name], [t.sample, p.sampleId], [t.gender, p.gender],
    [t.age, String(report.anamnesis.age ?? '-')], [t.clinic, p.clinicName], [t.date, p.analysisDate],
  ];
  const cw = CONTENT_W / 3;
  cells.forEach(([k, v], i) => {
    const cx = M + (i % 3) * cw;
    const cy = y - Math.floor(i / 3) * 34;
    page.drawRectangle({ x: cx, y: cy - 20, width: cw - 6, height: 30, color: C.lightBg, borderColor: C.cardBorder, borderWidth: 0.6 });
    page.drawText(k.toUpperCase(), { x: cx + 7, y: cy, size: 6.2, font: bold, color: C.mutedSlate });
    page.drawText(fitSingleLineByWord(v, bold, 9.5, cw - 20), { x: cx + 7, y: cy - 13, size: 9.5, font: bold, color: C.darkSlate });
  });
  y -= 82;

  page.drawText(t.scope.toUpperCase(), { x: M, y, size: 7.5, font: bold, color: accent });
  y -= 12;
  text(t.scopeText(report.summaryStats.totalTraitsEvaluated, report.summaryStats.omittedTraitsCount), { size: 8.5 });
  text(t.stats(report.summaryStats), { size: 8.5, f: bold });
  y -= 8;

  // Radar + priorities side by side
  const radarTop = y;
  page.drawText(t.domains.toUpperCase(), { x: M, y, size: 7.5, font: bold, color: accent });
  const ds = report.domainScores;
  const radarLabels = L === 'es'
    ? ['Cabello', 'Antiox/Colag', 'Sol/Manchas', 'Piel Sensible', 'Vitaminas', 'Firmeza/Circ']
    : ['Hair Health', 'Antiox/Collag', 'Sun & Spots', 'Skin Barrier', 'Vitamins', 'Firmness/Circ'];
  const radarVals = [ds.hairFollicle, ds.antioxidantGlycation, ds.photoagingPigment, ds.immuneBarrier, ds.micronutrients, ds.tissueMicrocirc];
  drawPdfRadarChart(page, {
    cx: M + 120, cy: radarTop - 120, radius: 72, labels: radarLabels, values: radarVals,
    vertexColors: radarVals.map((v) => (v < 45 ? C.gcpRed : v < 70 ? C.gcpAmber : C.gcpGreen)),
    strokeColor: accent, font, labelSize: 6.5,
  });
  radarVals.forEach((v, i) => {
    page.drawText(`${radarLabels[i]}: ${v}`, { x: M + 14 + (i % 3) * 78, y: radarTop - 222 - Math.floor(i / 3) * 10, size: 6.3, font, color: C.mutedSlate });
  });

  // Priorities + Top 3 Strengths column
  const px = M + 270;
  const pw = A4[0] - M - px;
  let py = radarTop;
  page.drawText(t.priorities.toUpperCase(), { x: px, y: py, size: 7.5, font: bold, color: accent });
  py -= 14;
  const alerts = [...report.redAlerts].sort((a, b) => a.level - b.level).slice(0, 6);
  if (alerts.length === 0) {
    page.drawText(t.noPriorities, { x: px, y: py, size: 8, font, color: C.mutedSlate });
    py -= 16;
  }
  for (const a of alerts) {
    const { fg, bg } = levelColors(a.level);
    page.drawRectangle({ x: px, y: py - 13, width: pw, height: 19, color: bg });
    page.drawRectangle({ x: px, y: py - 13, width: 2.5, height: 19, color: fg });
    page.drawText(fitSingleLineByWord(L === 'es' ? a.labelEs : a.labelEn, bold, 7.6, pw - 90), { x: px + 7, y: py - 6, size: 7.6, font: bold, color: C.darkSlate });
    const lv = t.lvl[String(a.level)] || '';
    page.drawText(lv, { x: px + pw - bold.widthOfTextAtSize(lv, 6.4) - 6, y: py - 6, size: 6.4, font: bold, color: fg });
    py -= 21;
  }
  py -= 6;
  page.drawText(t.strengths.toUpperCase(), { x: px, y: py, size: 7.5, font: bold, color: C.gcpGreen });
  py -= 14;
  for (const s of (report.greenStrengths || []).slice(0, 3)) {
    page.drawRectangle({ x: px, y: py - 13, width: pw, height: 19, color: C.gcpGreenBg });
    page.drawRectangle({ x: px, y: py - 13, width: 2.5, height: 19, color: C.gcpGreen });
    page.drawText(fitSingleLineByWord(L === 'es' ? s.labelEs : s.labelEn, bold, 7.6, pw - 75), { x: px + 7, y: py - 6, size: 7.6, font: bold, color: C.darkSlate });
    const lv = t.lvl[String(s.level)] || '';
    page.drawText(lv, { x: px + pw - bold.widthOfTextAtSize(lv, 6.4) - 6, y: py - 6, size: 6.4, font: bold, color: C.gcpGreen });
    py -= 21;
  }
  y = Math.min(radarTop - 250, py - 10);

  // How to read box + Cover disclaimer
  y = 148;
  page.drawRectangle({ x: M, y: 100, width: CONTENT_W, height: 48, color: accentBg, borderColor: accent, borderWidth: 0.6 });
  y = 136;
  page.drawText(t.howToReadTitle.toUpperCase(), { x: M + 8, y, size: 7.2, font: bold, color: accent });
  y -= 11;
  text(t.howToReadText, { x: M + 8, size: 7.2, color: C.darkSlate, maxWidth: CONTENT_W - 16, maxLines: 3 });

  page.drawRectangle({ x: M, y: 40, width: CONTENT_W, height: 52, color: C.lightBg, borderColor: C.cardBorder, borderWidth: 0.5 });
  y = 80;
  text(isAesthetic ? t.disclaimerAesthetic : t.disclaimerRx, { x: M + 8, size: 6.8, f: italic, color: C.mutedSlate, maxWidth: CONTENT_W - 16, maxLines: 5 });

  // ════════════════════════════════════════════════════════════════════════
  // PAGE 2 TOP · 30-SECOND PLAIN-LANGUAGE ACTION PLAN
  // ════════════════════════════════════════════════════════════════════════
  newPage();
  sectionTitle(t.quickPlanTitle);
  for (const step of report.quickActionPlan || []) {
    const sTitle = L === 'es' ? step.titleEs : step.titleEn;
    const sBody = L === 'es' ? step.summaryEs : step.summaryEn;
    const bM = measure(sBody, 7.6, font, CONTENT_W - 20, 5);
    const cardH = bM.height + 24;
    ensure(cardH + 6);
    const top = y;
    page.drawRectangle({ x: M, y: top - cardH + 10, width: CONTENT_W, height: cardH, color: C.lightBg, borderColor: C.gcpBorder, borderWidth: 0.6 });
    page.drawRectangle({ x: M, y: top - cardH + 10, width: 3, height: cardH, color: accent });
    y -= 2;
    text(sTitle, { x: M + 10, size: 8.4, f: bold, color: accent, maxWidth: CONTENT_W - 20, maxLines: 2 });
    text(sBody, { x: M + 10, size: 7.6, color: C.darkSlate, maxWidth: CONTENT_W - 20, maxLines: 5 });
    y = top - cardH - 4;
  }

  // ════════════════════════════════════════════════════════════════════════
  // SECTIONS I–III (Professional Edition Only; Client Edition skips dense matrices)
  // ════════════════════════════════════════════════════════════════════════
  if (!isClientEdition) {
    sectionTitle(isAesthetic ? t.s1 : t.s1rx);
    activesMatrix(report.recommendations.hair);

    sectionTitle(t.s2);
    activesMatrix(report.recommendations.skin);
  }

  ensure(40);
  page.drawText(t.s2b.toUpperCase(), { x: M, y, size: 8, font: bold, color: accent });
  y -= 14;
  for (const proc of report.cabinProcedures) {
    const title = L === 'es' ? proc.titleEs : proc.titleEn;
    const detail = L === 'es' ? proc.detailEs : proc.detailEn;
    const isCaution = proc.status === 'caution';
    const tM = measure(title, 8, bold, CONTENT_W - 20, 3);
    const dM = measure(detail, 7, font, CONTENT_W - 20, 6);
    const h = tM.height + dM.height + 18;
    ensure(h + 6);
    page.drawRectangle({
      x: M, y: y - h + 10, width: CONTENT_W, height: h,
      color: isCaution ? C.gcpAmberBg : C.gcpGreenBg, borderColor: isCaution ? C.gcpAmber : C.gcpGreenBorder, borderWidth: 0.6,
    });
    y -= 2;
    text(title, { x: M + 10, size: 8, f: bold, color: isCaution ? C.gcpAmber : C.gcpGreen, maxWidth: CONTENT_W - 20, maxLines: 3 });
    text(detail, { x: M + 10, size: 7, maxWidth: CONTENT_W - 20, maxLines: 6 });
    if (proc.markers) text(proc.markers, { x: M + 10, size: 6.2, f: italic, color: C.mutedSlate, maxWidth: CONTENT_W - 20, maxLines: 1 });
    y -= 10;
  }

  if (!isClientEdition) {
    sectionTitle(t.s3);
    activesMatrix(report.recommendations.nutricosmetics);
  }

  // ════════════════════════════════════════════════════════════════════════
  // SECTION IV · FORMULAS
  // ════════════════════════════════════════════════════════════════════════
  newPage();
  sectionTitle(t.s4);
  for (const fm of report.formulas) {
    const title = L === 'es' ? fm.titleEs : fm.titleEn;
    const posology = L === 'es' ? fm.posologyEs : fm.posologyEn;
    const vehicle = L === 'es' ? fm.vehicle : (fm.vehicleEn || fm.vehicle);
    const tM = measure(title, 9, bold, CONTENT_W - 150, 3);
    const posM = measure(`${t.posology}: ${posology}`, 7.2, font, CONTENT_W - 20, 5);
    const vM = measure(`${t.vehicle}: ${vehicle}`, 7.2, italic, CONTENT_W - 20, 3);
    const h = tM.height + vM.height + fm.ingredients.length * 12 + posM.height + 34;
    ensure(h + 8);
    const top = y;
    page.drawRectangle({ x: M, y: top - h + 10, width: CONTENT_W, height: h, color: C.white, borderColor: C.gcpBorder, borderWidth: 0.8 });
    page.drawRectangle({ x: M, y: top - h + 10, width: 3, height: h, color: accent });
    y -= 4;
    text(title, { x: M + 12, size: 9, f: bold, color: C.darkSlate, maxWidth: CONTENT_W - 150, maxLines: 3 });
    const badge = fm.requiresPrescription ? t.rxBadge : t.cosmeticBadge;
    const bw = bold.widthOfTextAtSize(badge, 6.4) + 8;
    pill(badge, A4[0] - M - bw - 8, top - 6, fm.requiresPrescription ? C.gcpRed : C.gcpGreen, fm.requiresPrescription ? C.gcpRedBg : C.gcpGreenBg, 6.4);
    text(`${t.vehicle}: ${vehicle}`, { x: M + 12, size: 7.2, f: italic, color: C.mutedSlate, maxWidth: CONTENT_W - 20, maxLines: 3 });
    y -= 3;
    for (const ing of fm.ingredients) {
      const ingName = L === 'es' ? ing.name : (ing.nameEn || ing.name);
      page.drawCircle({ x: M + 16, y: y + 2.5, size: 1.6, color: accent });
      page.drawText(fitSingleLineByWord(ingName, font, 7.6, CONTENT_W - 130), { x: M + 22, y, size: 7.6, font, color: C.darkSlate });
      const st = String(ing.strength || '');
      page.drawText(st, { x: A4[0] - M - 12 - bold.widthOfTextAtSize(st, 7.6), y, size: 7.6, font: bold, color: accent });
      y -= 12;
    }
    y -= 3;
    text(`${t.posology}: ${posology}`, { x: M + 12, size: 7.2, maxWidth: CONTENT_W - 20, maxLines: 5 });
    y = top - h - 4;
  }

  // ── WEEKLY BATHROOM MIRROR ROUTINE + LAB CHECKLIST + SIGNATURE BOX ──
  newPage();
  sectionTitle(t.weeklyTitle);
  for (const row of report.weeklyRoutine || []) {
    const slot = L === 'es' ? row.slotEs : row.slotEn;
    const det = L === 'es' ? row.detailEs : row.detailEn;
    const dM = measure(det, 7.6, font, CONTENT_W - 140, 4);
    const h = Math.max(dM.height + 14, 26);
    ensure(h + 4);
    const top = y;
    page.drawRectangle({ x: M, y: top - h + 10, width: CONTENT_W, height: h, color: C.lightBg, borderColor: C.cardBorder, borderWidth: 0.6 });
    page.drawRectangle({ x: M, y: top - h + 10, width: 120, height: h, color: accentBg });
    page.drawText(fitSingleLineByWord(slot, bold, 7.8, 108), { x: M + 8, y: top - 4, size: 7.8, font: bold, color: accent });
    let yy = top - 2;
    for (const ln of dM.lines) {
      page.drawText(ln, { x: M + 130, y: yy, size: 7.6, font, color: C.darkSlate });
      yy -= 7.6 * 1.35;
    }
    y = top - h - 4;
  }

  y -= 8;
  ensure(80);
  page.drawText(t.labsTitle.toUpperCase(), { x: M, y, size: 8, font: bold, color: accent });
  y -= 12;
  for (const lab of report.baselineLabChecks || []) {
    const lbl = L === 'es' ? lab.labelEs : lab.labelEn;
    ensure(16);
    page.drawRectangle({ x: M, y: y - 1, width: 7, height: 7, borderColor: accent, borderWidth: 0.8, color: C.white });
    text(lbl, { x: M + 12, size: 7.6, maxWidth: CONTENT_W - 16, maxLines: 2 });
  }

  y -= 10;
  ensure(96);
  const sTitle = isAesthetic ? t.signTitleAes : t.signTitleRx;
  const sFields = isAesthetic ? t.signFieldsAes : t.signFieldsRx;
  page.drawText(sTitle.toUpperCase(), { x: M, y, size: 8, font: bold, color: accent });
  y -= 8;
  const boxW = CONTENT_W / 2;
  sFields.forEach((fLabel, idx) => {
    const bx = M + (idx % 2) * boxW;
    const by = y - Math.floor(idx / 2) * 32;
    page.drawRectangle({ x: bx, y: by - 26, width: boxW - 6, height: 28, color: C.white, borderColor: C.gcpBorder, borderWidth: 0.6 });
    page.drawText(fLabel, { x: bx + 8, y: by - 10, size: 6.8, font: bold, color: C.mutedSlate });
  });
  y -= 76;

  // ════════════════════════════════════════════════════════════════════════
  // SECTION V & VI (Full 24G Genotype Map & PGx Transparency — Professional Edition)
  // ════════════════════════════════════════════════════════════════════════
  if (!isClientEdition) {
    newPage();
    sectionTitle(t.s5);
  const byCat = new Map();
  report.presentTraits.forEach((tr) => {
    if (!byCat.has(tr.category)) byCat.set(tr.category, []);
    byCat.get(tr.category).push(tr);
  });
  const xRes = M + 150;
  const xGen = M + 250;
  const genW = A4[0] - M - xGen;
  for (const cat of CATEGORY_ORDER) {
    const list = byCat.get(cat);
    if (!list || list.length === 0) continue;
    ensure(40);
    page.drawText((t.cat[cat] || cat).toUpperCase(), { x: M, y, size: 8, font: bold, color: accent });
    y -= 6;
    page.drawLine({ start: { x: M, y }, end: { x: A4[0] - M, y }, thickness: 0.6, color: C.gcpBorder });
    y -= 10;
    for (const tr of list) {
      const genes = tr.markers
        .filter((m) => m.gene && m.gene !== 'Intergenic' && m.gene !== 'Intron' && m.gene !== 'ND')
        .map((m) => `${m.gene} ${m.gt}`)
        .join(' · ') || '-';
      const gM = measure(genes, 6.4, font, genW, 4);
      const nM = measure(L === 'es' ? tr.labelEs : tr.labelEn, 7.4, bold, 145, 3);
      const rowH = Math.max(gM.height, nM.height, 12) + 5;
      ensure(rowH);
      const top = y;
      let yy = top;
      for (const ln of nM.lines) { page.drawText(ln, { x: M, y: yy, size: 7.4, font: bold, color: C.darkSlate }); yy -= 10; }
      const { fg, bg } = levelColors(tr.level);
      pill(t.lvl[String(tr.level)] || '-', xRes, top - 1, fg, bg, 6);
      yy = top;
      for (const ln of gM.lines) { page.drawText(ln, { x: xGen, y: yy, size: 6.4, font, color: C.mutedSlate }); yy -= 8.6; }
      y = top - rowH;
    }
    y -= 8;
  }

  // ════════════════════════════════════════════════════════════════════════
  // SECTION VI · METHODOLOGY
  // ════════════════════════════════════════════════════════════════════════
  sectionTitle(t.s6);
  page.drawText(t.methodTitle.toUpperCase(), { x: M, y, size: 7.8, font: bold, color: accent });
  y -= 12;
  text(t.methodText, { size: 7.4 });
  y -= 6;
  ensure(30);
  page.drawText(t.gapsTitle.toUpperCase(), { x: M, y, size: 7.8, font: bold, color: accent });
  y -= 12;
  text(t.gapsText, { size: 7.2 });
  for (const g of report.pgxGapDisclosure) {
    ensure(12);
    text(`- ${g.gene}: ${L === 'es' ? g.roleEs : g.roleEn}`, { x: M + 8, size: 6.8, color: C.mutedSlate, maxWidth: CONTENT_W - 8, maxLines: 2 });
  }
  y -= 6;
  ensure(40);
  page.drawText(t.disclaimerTitle.toUpperCase(), { x: M, y, size: 7.8, font: bold, color: accent });
  y -= 12;
  text(isAesthetic ? t.disclaimerAesthetic : t.disclaimerRx, { size: 7.2, f: italic, color: C.mutedSlate });
  y -= 6;
  ensure(30);
  page.drawText(t.refs.toUpperCase(), { x: M, y, size: 7.8, font: bold, color: accent });
  y -= 12;
    for (const r of report.references) {
      ensure(20);
      text(r, { size: 6.6, color: C.mutedSlate, maxLines: 3 });
    }
  }

  // Footer page numbers
  const pages = pdfDoc.getPages();
  pages.forEach((pg, i) => {
    const label = `${t.page} ${i + 1} / ${pages.length}`;
    pg.drawText(label, { x: A4[0] - M - font.widthOfTextAtSize(label, 7), y: 22, size: 7, font, color: C.mutedSlate });
    pg.drawText('Atlas Health Services · 24Genetics Skin & Hair', { x: M, y: 22, size: 7, font, color: C.mutedSlate });
  });

  const bytes = await pdfDoc.save();
  return { bytes, report };
}
