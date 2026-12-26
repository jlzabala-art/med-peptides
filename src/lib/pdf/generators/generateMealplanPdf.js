import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fs from 'fs';
import path from 'path';
import QRCode from 'qrcode';
import { evaluateNutrigenomicProfile } from '@/data/genomics/clinicalNutrigenomicEngine';
import {
  evaluate24gDietEffectiveness,
  evaluate24gWeightReboundRisk,
} from '@/data/genomics/dietReboundEngine24g';
import { getGenomicReport } from '@/services/genomicsRepository';
import {
  patchPdfDoc,
  getWrappedLines,
  measureWrappedBlock,
  fitSingleLineByWord,
  drawWrappedBlock,
  drawPdfDonutGauge,
  drawPdfRadarChart,
  pdfColors
} from '@/lib/pdf/clinicalPdfKit';
import { drawGeneBitesAssociation } from '@/lib/pdf/drawGeneBitesAssociation';

export async function generateMealplanPdf({
  sampleId,
  patientName,
  doctorName,
  clinicName,
  mealPlanPartner,
  includeOriginal = false,
  full = false,
  audience = 'patient',
  nutritionistToken = null,
  lang = 'en',
  anthropometricsOverride = null
}) {
    const isNutritionist = audience === 'nutritionist';
    const isEs = lang === 'es';
    const compactMode = !isNutritionist && !full;
    const resolvedPartner = mealPlanPartner || 'GeneBites®';
    const effectiveIncludeOriginal = isNutritionist && includeOriginal;
    // Canonical repository lookup (Firestore & 4-tier cache cascade)
    const storedReport = await getGenomicReport(sampleId);
    const resolvedPatient = storedReport?.patientName || patientName;
    const resolvedDoctor = storedReport?.doctor || doctorName;
    const resolvedClinic = storedReport?.clinic || clinicName;
    const resolvedSnps = storedReport?.snps;
    const resolvedAncestry = storedReport?.ancestry;
    const resolvedAnthropometrics = anthropometricsOverride || storedReport?.anthropometrics || null;

    // Execute dynamic clinical nutrigenomics rules engine
    const plan = evaluateNutrigenomicProfile({
      patientName: resolvedPatient,
      sampleCode: sampleId,
      clinic: resolvedClinic,
      doctor: resolvedDoctor,
      genotypes: resolvedSnps,
      nativeTraits: storedReport?.nativeTraits,
      rawGsa24Snps: storedReport?.rawGsa24Snps,
      anthropometrics: resolvedAnthropometrics,
      ancestry: resolvedAncestry
    });

    const pdfDoc = await PDFDocument.create();
    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const helveticaOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

    patchPdfDoc(pdfDoc, { helvetica, helveticaBold, helveticaOblique });

    const {
      navyPrimary,
      tealAccent,
      darkSlate,
      mutedSlate,
      lightBg,
      cardBorder,
      greenBorder: _greenBorder,
      greenBg: _greenBg,
      greenText: _greenText,
      amberBorder: _amberBorder,
      amberBg,
      amberText,
      redBorder,
      redBg,
      redText,
      blueBorder,
      blueBg,
      white,
      gcpBorder,
      gcpPillBg,
      gcpPillText,
      googleBlue,
      googleBlueBg,
      googleBlueBorder,
      gcpGreen,
      gcpGreenBg,
      gcpGreenBorder,
      gcpAmber,
      gcpAmberBg,
      gcpAmberBorder,
      gcpRed,
      gcpRedBg,
      gcpRedBorder
    } = pdfColors;

    // =========================================================================
    // COVER PAGE: EXECUTIVE LUXURY ATLAS BRAND COVER & CREDENTIALS (GOOGLE CLOUD UX)
    // =========================================================================
    const coverPage = pdfDoc.addPage([595.28, 841.89]); // A4 Standard
    const { width: cWidth, height: cHeight } = coverPage.getSize();

    // Top Accent Bar (GCP 4px Clean Status Line)
    coverPage.drawRectangle({ x: 0, y: cHeight - 4, width: cWidth, height: 4, color: googleBlue });

    let yCover = cHeight - 36;

    // 1. TOP BAR: Brand Logo + Clinical Intelligence Header (GCP Style)
    const logoPath = path.join(process.cwd(), 'public/atlas-health-logo.png');
    const logoSize = 44;
    if (fs.existsSync(logoPath)) {
      try {
        const logoBytes = fs.readFileSync(logoPath);
        const logoImg = await pdfDoc.embedJpg(logoBytes);
        coverPage.drawImage(logoImg, {
          x: 44,
          y: yCover - logoSize + 8,
          width: logoSize,
          height: logoSize
        });
      } catch (err) {
        console.warn('Cover logo embedding skipped:', err.message);
      }
    }

    // Brand Name & Service Line beside logo (NO geographic text)
    const headerTextX = 44 + logoSize + 12;
    coverPage.drawText('ATLAS HEALTH SERVICES', {
      x: headerTextX,
      y: yCover - 2,
      size: 11,
      font: helveticaBold,
      color: navyPrimary
    });
    coverPage.drawText('Personalized Nutrition Platform · DNA & Heritage Wellness', {
      x: headerTextX,
      y: yCover - 16,
      size: 7.8,
      font: helvetica,
      color: mutedSlate
    });

    // Top-Right: GCP Semantic Status Badge
    const statusBadge = isEs
      ? (isNutritionist ? 'EDICIÓN PROFESIONAL (ES)' : 'GUÍA PERSONALIZADA (ES)')
      : (isNutritionist ? 'NUTRITIONIST EDITION' : 'PERSONALIZED GUIDE');
    const sW = helveticaBold.widthOfTextAtSize(statusBadge, 6.8) + 16;
    coverPage.drawRectangle({
      x: cWidth - 44 - sW,
      y: yCover - 14,
      width: sW,
      height: 18,
      color: gcpGreenBg,
      borderColor: gcpGreen,
      borderWidth: 0.8
    });
    coverPage.drawText(statusBadge, {
      x: cWidth - 44 - sW + 8,
      y: yCover - 9,
      size: 6.8,
      font: helveticaBold,
      color: gcpGreen
    });

    // Clean Separator
    yCover -= (logoSize + 6);
    coverPage.drawLine({
      start: { x: 44, y: yCover },
      end: { x: cWidth - 44, y: yCover },
      thickness: 0.8,
      color: cardBorder
    });

    // 2. HERO TITLE SECTION
    yCover -= 26;
    coverPage.drawText(isEs ? 'GUÍA PERSONALIZADA DE ADN Y NUTRICIÓN' : 'PERSONALIZED DNA & HERITAGE GUIDE', {
      x: 44,
      y: yCover,
      size: 19,
      font: helveticaBold,
      color: darkSlate
    });

    yCover -= 15;
    coverPage.drawText(
      isEs
        ? 'Nutrición de Precisión 24Genomics, Orígenes Ancestrales y Ritmo Diario'
        : 'DNA-Guided Nutrition, Ancestral Origins & Daily Rhythm',
      {
      x: 44,
      y: yCover,
      size: 9.5,
      font: helvetica,
      color: googleBlue
    });

    // Metadata Chips Row (GCP Chips)
    yCover -= 18;
    const chips = [
      { label: isEs ? 'Nutrición de Precisión + Ancestría' : 'Precision Nutrition + Ancestry', bg: gcpGreenBg, border: gcpGreen, text: gcpGreen },
      { label: isEs ? 'Secuenciación Illumina NGS' : 'Illumina NGS Sequencing', bg: rgb(241 / 255, 243 / 255, 244 / 255), border: cardBorder, text: darkSlate },
      {
        label: isEs
          ? (isNutritionist ? 'Dossier Clínico Completo (24Genomics)' : compactMode ? 'Guía Ejecutiva (24Genomics)' : 'Guía de Precisión 16 Páginas (24Genomics)')
          : (isNutritionist ? 'Complete Merged Dossier (24Genomics)' : compactMode ? 'Executive Guide (24Genomics)' : '16-Page Precision Guide (24Genomics)'),
        bg: rgb(232 / 255, 240 / 255, 254 / 255), border: rgb(210 / 255, 227 / 255, 252 / 255), text: googleBlue
      }
    ];
    let chipX = 44;
    chips.forEach(ch => {
      const chW = helveticaBold.widthOfTextAtSize(ch.label, 6.8) + 14;
      coverPage.drawRectangle({
        x: chipX,
        y: yCover - 2,
        width: chW,
        height: 15,
        color: ch.bg,
        borderColor: ch.border,
        borderWidth: 0.8
      });
      coverPage.drawText(ch.label, {
        x: chipX + 7,
        y: yCover + 2,
        size: 6.8,
        font: helveticaBold,
        color: ch.text
      });
      chipX += chW + 8;
    });

    // 3. RESOURCE DETAILS CARD (GCP Standard Property Grid - 4 Spacious Rows, Zero Collision)
    yCover -= 22;
    const cardH = 114;
    coverPage.drawRectangle({
      x: 44,
      y: yCover - cardH,
      width: cWidth - 88,
      height: cardH,
      color: white,
      borderColor: cardBorder,
      borderWidth: 1.0
    });

    // Card Header Strip
    coverPage.drawRectangle({
      x: 44,
      y: yCover - 22,
      width: cWidth - 88,
      height: 22,
      color: lightBg
    });
    coverPage.drawText(isEs ? 'RESUMEN DE MUESTRA Y PERFIL GENÓMICO' : 'SPECIMEN & HERITAGE OVERVIEW', {
      x: 56,
      y: yCover - 15,
      size: 7.8,
      font: helveticaBold,
      color: darkSlate
    });

    const c1Label = 56;
    const c1Val = 138;
    const c2Label = 300;
    const c2Val = 380;
    let rowY = yCover - 38;

    // Row 1: Patient Name & Specimen ID
    coverPage.drawText(isEs ? 'Paciente:' : 'Patient Name:', { x: c1Label, y: rowY, size: 7.5, font: helveticaBold, color: mutedSlate });
    coverPage.drawText(resolvedPatient || patientName, { x: c1Val, y: rowY, size: 8.5, font: helveticaBold, color: darkSlate });

    coverPage.drawText(isEs ? 'ID de Muestra:' : 'Specimen ID:', { x: c2Label, y: rowY, size: 7.5, font: helveticaBold, color: mutedSlate });
    coverPage.drawText(String(sampleId), { x: c2Val, y: rowY, size: 8.5, font: helveticaBold, color: darkSlate });

    // Row 2: Clinical Scope (GCP Key-Value Pair)
    rowY -= 18;
    coverPage.drawText(isEs ? 'Alcance:' : 'Nutrition Scope:', { x: c1Label, y: rowY, size: 7.5, font: helveticaBold, color: mutedSlate });
    coverPage.drawText(
      isEs ? 'Nutrición de Precisión 24Genomics · Optimización Cronobiológica' : 'Precision DNA Nutrition · Chronobiology Optimization',
      {
      x: c1Val,
      y: rowY,
      size: 7.8,
      font: helveticaBold,
      color: gcpGreen
    });

    // Row 3: Sequencing Lab & Technology
    rowY -= 18;
    coverPage.drawText(isEs ? 'Laboratorio:' : 'Sequencing Lab:', { x: c1Label, y: rowY, size: 7.5, font: helveticaBold, color: mutedSlate });
    coverPage.drawText('24Genetics SL · Madrid, Spain', { x: c1Val, y: rowY, size: 7.8, font: helvetica, color: darkSlate });

    coverPage.drawText(isEs ? 'Tecnología:' : 'Technology:', { x: c2Label, y: rowY, size: 7.5, font: helveticaBold, color: mutedSlate });
    coverPage.drawText('Illumina GSA-24 Microarray', { x: c2Val, y: rowY, size: 7.8, font: helvetica, color: darkSlate });

    // Row 4: Nutrition Partner & Issue Date
    rowY -= 18;
    coverPage.drawText(isEs ? 'Partner de Nutrición:' : 'Nutrition Partner:', { x: c1Label, y: rowY, size: 7.5, font: helveticaBold, color: mutedSlate });
    coverPage.drawText(resolvedPartner, { x: c1Val, y: rowY, size: 7.8, font: helvetica, color: darkSlate });

    coverPage.drawText(isEs ? 'Fecha Emisión:' : 'Issue Date:', { x: c2Label, y: rowY, size: 7.5, font: helveticaBold, color: mutedSlate });
    const issueDateText = `${plan.patient?.analysisDate || '2026'} · ${isEs ? 'Edición Precisión' : 'Precision Edition'}`;
    coverPage.drawText(issueDateText, { x: c2Val, y: rowY, size: 7.8, font: helvetica, color: darkSlate });

    yCover -= (cardH + 18);

    // 4. HOW THIS REPORT IS ORGANIZED — STEP-BY-STEP READING & SHARING GUIDE
    coverPage.drawText(
      isEs ? 'CÓMO SE ORGANIZA ESTE INFORME · GUÍA PASO A PASO' : 'HOW THIS REPORT IS ORGANIZED · YOUR STEP-BY-STEP GUIDE',
      {
      x: 44,
      y: yCover,
      size: 9.8,
      font: helveticaBold,
      color: navyPrimary
    });
    yCover -= 11;
    coverPage.drawText(
      isEs
        ? 'Empieza aquí: cada página tiene un propósito claro y te indica cómo utilizarla o con quién compartirla.'
        : 'Start here: each page of this guide has one clear purpose and tells you who to use or share it with.',
      {
      x: 44,
      y: yCover,
      size: 7.4,
      font: helvetica,
      color: mutedSlate
    });

    yCover -= 10;
    const coverRoadmap = [
      {
        badge: isEs ? 'PASO 1 · PÁG 2' : 'STEP 1 · PAGE 2',
        audience: isEs ? 'PARA TI Y ESPECIALISTA' : 'FOR YOU & SPECIALIST',
        badgeColor: googleBlue,
        badgeBg: rgb(232 / 255, 240 / 255, 254 / 255),
        title: isEs ? 'Metodología en 2 Pasos y Síntesis Ancestría × Nutrición' : '2-Step Methodology & Ancestry × Nutrition Synthesis',
        desc: isEs
          ? 'Integra primero tus orígenes ancestrales y luego tu ADN de Nutrición 24Genomics en una matriz de decisiones.'
          : 'Maps your Ancestral Origins first and 24Genomics Nutrition DNA second, with your heritage breakdown and decision matrix.'
      },
      {
        badge: isEs ? 'PASO 2 · PÁGS 3-6' : 'STEP 2 · PAGES 3-6',
        audience: isEs ? 'RESUMEN 9 DOMINIOS Y ACCIÓN' : '9-DOMAIN DNA & PRECISION',
        badgeColor: tealAccent,
        badgeBg: rgb(240 / 255, 253 / 255, 250 / 255),
        title: isEs
          ? 'Resumen Genético 24Genomics, Radar, Analítica Sangre, Día 24h y Seguridad'
          : '24Genomics Genetic Overview, Radar, Blood Labs, 24h Day & Safety Red Lines',
        desc: isEs
          ? '9 dominios metabólicos con evidencia científica, 10 micronutrientes, analítica recomendada, guía restaurante y líneas rojas.'
          : '9 metabolic domains with evidence tiers, 10 micronutrients, DNA × blood panel, restaurant guide, and clinical red lines.'
      },
      {
        badge: isEs ? 'PASO 3 · PÁGS 7-8' : 'STEP 3 · PAGES 7-8',
        audience: isEs ? 'DIETAS Y REBOTE' : 'DIET FIT & DAILY PLATE',
        badgeColor: tealAccent,
        badgeBg: rgb(240 / 255, 253 / 255, 250 / 255),
        title: isEs
          ? 'Eficacia de 5 Dietas (%), Riesgo de Rebote Ponderal y Regla del Plato 1-2-3'
          : '5-Diet Effectiveness (%), Weight Rebound Risk & 1-2-3 Plate Blueprint',
        desc: isEs
          ? 'Puntuación % Mediterránea, Alta en Proteína, Low-Carb, Hipocalórica y Baja en Grasa + protocolo anti-rebote en 4 pasos.'
          : 'Mediterranean, High-Protein, Low-Carb, Low-Calorie & Low-Fat % scores, 4-step anti-rebound protocol, and 24-hour rhythm.'
      },
      {
        badge: isEs ? 'PASO 4 · PÁG 9' : 'STEP 4 · PAGE 9',
        audience: isEs ? 'COMIDAS DIARIAS' : 'FOR DAILY MEALS',
        badgeColor: gcpGreen,
        badgeBg: gcpGreenBg,
        title: isEs ? 'Semáforo Diario de Alimentos y Rutina de 24 Horas' : 'Daily Food Traffic Light & 24-Hour Supplement Routine',
        desc: isEs
          ? 'Resumen rápido Verde / Ámbar / Rojo junto a tus 4 momentos diarios de nutrición y suplementación.'
          : 'Quick Green / Amber / Red food summary paired with your 4 simple morning-to-bedtime nutrition and supplement moments.'
      },
      {
        badge: isEs ? 'PASO 5 · PÁGS 10-11' : 'STEP 5 · PAGES 10-11',
        audience: isEs ? 'COCINA / CHEF' : 'FOR YOUR KITCHEN / CHEF',
        badgeColor: tealAccent,
        badgeBg: rgb(240 / 255, 253 / 255, 250 / 255),
        title: isEs ? 'Tu Menú de Precisión de 7 Días (Lun-Jue y Vie-Dom)' : 'Your 7-Day Precision Meal Plan (Mon-Thu & Fri-Sun)',
        desc: isEs
          ? 'Menú completo en 2 páginas de desayunos, almuerzos y cenas. Compártelo directamente con tu cocina o servicio de catering.'
          : 'Spacious 2-page breakfast, lunch, and dinner menu with heritage tags. Share directly with your home kitchen or catering service.'
      },
      {
        badge: isEs ? 'PASO 6 · PÁGS 12-13' : 'STEP 6 · PAGES 12-13',
        audience: isEs ? 'COMPRA SEMANAL' : 'FOR SUPERMARKET SHOPPING',
        badgeColor: gcpGreen,
        badgeBg: gcpGreenBg,
        title: isEs ? 'Lista Completa de Alimentos (17 Familias + 4 Cambios Clave)' : 'Complete Personalized Food List (17 Families + Kitchen Swaps)',
        desc: isEs
          ? '115+ alimentos en 17 familias clasificados en VERDE (Prioritario), ÁMBAR (Moderado) o ROJO (Evitar), más 4 cambios de despensa.'
          : '115+ foods across all 17 food families classified as GREEN (Eat Freely), AMBER (Moderate), or RED (Avoid), plus 4 easy kitchen swaps.'
      },
      {
        badge: isEs ? 'PASO 7 · PÁGS 14-16' : 'STEP 7 · PAGES 14-16',
        audience: isEs ? 'FARMACIA Y NEVERA' : 'PHARMACY & FRIDGE SHEET',
        badgeColor: gcpAmber,
        badgeBg: gcpAmberBg,
        title: isEs ? 'Nutrientes Dirigidos, Opciones de Farmacia y Hoja de Nevera' : 'Targeted Nutrients, Dispensing Packs & One-Page Fridge Cheat Sheet',
        desc: isEs
          ? 'Guía clara de tus 5 nutrientes, opciones de farmacia/fórmula magistral y resumen imprimible para la nevera con QR digital.'
          : 'Plain-language guide to your 5 nutrients, pharmacy/compounding options, and a print-ready fridge checklist with digital portal QR.'
      }
    ];

    coverRoadmap.forEach((sec) => {
      const sH = 33;
      coverPage.drawRectangle({
        x: 44,
        y: yCover - sH,
        width: cWidth - 88,
        height: sH,
        color: white,
        borderColor: cardBorder,
        borderWidth: 1.0
      });

      // Left accent strip
      coverPage.drawRectangle({
        x: 44,
        y: yCover - sH,
        width: 3.5,
        height: sH,
        color: sec.badgeColor
      });

      // Step Badge
      const bW = helveticaBold.widthOfTextAtSize(sec.badge, 6.0) + 10;
      coverPage.drawRectangle({
        x: 54,
        y: yCover - 14,
        width: bW,
        height: 11,
        color: sec.badgeBg,
        borderColor: cardBorder,
        borderWidth: 0.7
      });
      coverPage.drawText(sec.badge, {
        x: 59,
        y: yCover - 11,
        size: 6.0,
        font: helveticaBold,
        color: sec.badgeColor
      });

      // Title
      coverPage.drawText(sec.title, {
        x: 54 + bW + 6,
        y: yCover - 11,
        size: 7.4,
        font: helveticaBold,
        color: darkSlate
      });

      // Audience Pill on Right
      const audW = helveticaBold.widthOfTextAtSize(sec.audience, 5.4) + 10;
      coverPage.drawRectangle({
        x: cWidth - 52 - audW,
        y: yCover - 14,
        width: audW,
        height: 11,
        color: lightBg,
        borderColor: cardBorder,
        borderWidth: 0.6
      });
      coverPage.drawText(sec.audience, {
        x: cWidth - 52 - audW + 5,
        y: yCover - 11,
        size: 5.4,
        font: helveticaBold,
        color: navyPrimary
      });

      drawWrappedBlock(coverPage, sec.desc, {
        x: 54,
        y: yCover - 23,
        size: 6.4,
        font: helvetica,
        color: mutedSlate,
        maxWidth: cWidth - 108,
        lineHeight: 8.2,
        maxLines: 2
      });

      yCover -= (sH + 4);
    });

    // 5. INTERACTIVE DIGITAL PORTAL ACTION BANNER (GCP Action Banner)
    yCover -= 4;
    const portalH = 56;
    coverPage.drawRectangle({
      x: 44,
      y: yCover - portalH,
      width: cWidth - 88,
      height: portalH,
      color: rgb(232 / 255, 240 / 255, 254 / 255), // #e8f0fe
      borderColor: rgb(210 / 255, 227 / 255, 252 / 255), // #d2e3fc
      borderWidth: 1.0
    });

    // Left accent vertical bar
    coverPage.drawRectangle({
      x: 44,
      y: yCover - portalH,
      width: 4,
      height: portalH,
      color: googleBlue
    });

    // Generate QR Code for Cover (Asymmetric: Nutritionist QR vs Patient QR)
    const langQuerySuffix = lang && lang !== 'en' ? `&lang=${encodeURIComponent(lang)}` : '';
    const baseCoverUrl = `https://www.atlashealth-services.com/patient/dna-report?patient=${encodeURIComponent(resolvedPatient || patientName)}&sample=${encodeURIComponent(sampleId)}${langQuerySuffix}`;
    const coverPortalUrl = (isNutritionist && nutritionistToken)
      ? `${baseCoverUrl}&view=nutritionist&nt=${encodeURIComponent(nutritionistToken)}`
      : baseCoverUrl;
    try {
      const coverQrBuffer = await QRCode.toBuffer(coverPortalUrl, {
        type: 'png',
        margin: 1,
        width: 150,
        color: { dark: '#1a73e8', light: '#ffffff' }
      });
      const coverQrImg = await pdfDoc.embedPng(coverQrBuffer);
      coverPage.drawImage(coverQrImg, {
        x: 56,
        y: yCover - portalH + 4,
        width: 48,
        height: 48
      });
    } catch (e) {
      console.warn('Cover QR code skipped:', e.message);
    }

    coverPage.drawText(isEs ? 'PORTAL GENÓMICO DIGITAL INTERACTIVO' : 'INTERACTIVE DIGITAL GENOMIC PORTAL', {
      x: 116,
      y: yCover - 17,
      size: 8.5,
      font: helveticaBold,
      color: googleBlue
    });
    coverPage.drawText(
      isEs
        ? 'Escanea el código QR con tu móvil para abrir tu panel digital interactivo,\nexplorar el buscador de alimentos, horarios y compartir con tu equipo médico.'
        : 'Scan the QR code with your smartphone camera to access your interactive digital dashboard,\nexplore dynamic food filters, review dosage schedules, and share with your healthcare team.',
      {
      x: 116,
      y: yCover - 31,
      size: 7.0,
      font: helvetica,
      color: darkSlate,
      maxWidth: cWidth - 88 - 82,
      lineHeight: 9.8
    });

    // 6. SYSTEM FOOTER
    coverPage.drawText(
      isEs
        ? `INFORME MÉDICO Y GENÓMICO CONFIDENCIAL · PREPARADO EXCLUSIVAMENTE PARA ${(resolvedPatient || patientName).toUpperCase()} · ATLAS HEALTH SERVICES`
        : `CONFIDENTIAL MEDICAL & GENOMIC REPORT · PREPARED EXCLUSIVELY FOR ${(resolvedPatient || patientName).toUpperCase()} · ATLAS HEALTH SERVICES`,
      {
      x: 44,
      y: 18,
      size: 6.2,
      font: helveticaBold,
      color: mutedSlate
    });
    await drawGeneBitesAssociation(pdfDoc, coverPage, {
      isEs,
      font: helvetica,
      color: mutedSlate,
      y: 20,
      rightMargin: 36,
    });

    // =========================================================================
    // =========================================================================
    // =========================================================================
    // PAGE 2: 2-STEP METHODOLOGY & ANCESTRY × NUTRITION SYNTHESIS
    // =========================================================================
    const anc = plan?.ancestralMetabolicProfile;
    if (!compactMode && anc) {
      const ancPage = pdfDoc.addPage([595.28, 841.89]);
      const { width: aW, height: aH } = ancPage.getSize();
      ancPage.drawRectangle({ x: 0, y: aH - 8, width: aW, height: 8, color: navyPrimary });
      ancPage.drawRectangle({ x: 0, y: aH - 12, width: aW, height: 4, color: tealAccent });

      const ancBadge = isEs ? 'PÁGINA 2 DE 16 · METODOLOGÍA Y ANCESTRÍA' : 'PAGE 2 OF 16 · METHODOLOGY & HERITAGE';
      const ancBadgeW = helveticaBold.widthOfTextAtSize(ancBadge, 7.2) + 16;
      ancPage.drawRectangle({
        x: aW - 36 - ancBadgeW,
        y: aH - 42,
        width: ancBadgeW,
        height: 18,
        color: rgb(240 / 255, 253 / 255, 250 / 255),
        borderColor: tealAccent,
        borderWidth: 1.0,
      });
      ancPage.drawText(ancBadge, {
        x: aW - 36 - ancBadgeW + 8,
        y: aH - 36,
        size: 7.2,
        font: helveticaBold,
        color: tealAccent,
      });

      ancPage.drawText(
        isEs
          ? (isNutritionist ? 'GENÓMICA INTEGRADA · METODOLOGÍA EN 2 PASOS Y MATRIZ ANCESTRAL' : 'TU HISTORIA ANCESTRAL × NUTRICIÓN · POR QUÉ COMBINAMOS AMBOS')
          : (isNutritionist ? 'INTEGRATED GENOMICS · 2-STEP METHODOLOGY & ANCESTRY MATRIX' : 'YOUR HERITAGE × NUTRITION STORY · WHY WE TEST BOTH'),
        { x: 36, y: aH - 36, size: 8.5, font: helveticaBold, color: tealAccent }
      );
      ancPage.drawText(
        `${resolvedPatient} — ${isEs ? (isNutritionist ? 'Síntesis Combinada 24Genomics Ancestría y Nutrición' : 'Cómo tus Orígenes Definen tu Plato Diario') : (isNutritionist ? 'Combined 24Genetics Ancestry & Nutrition Synthesis' : 'How Your Origins Shape Your Daily Plate')}`,
        { x: 36, y: aH - 60, size: 14.5, font: helveticaBold, color: navyPrimary }
      );

      // 2-Step Visual Methodology Flow Diagram (3 connected cards)
      let ay = aH - 84;
      ancPage.drawText(
        isEs
          ? (isNutritionist ? 'METODOLOGÍA EN 2 PASOS: ¿POR QUÉ ANCESTRÍA PRIMERO Y LUEGO NUTRICIÓN?' : 'POR QUÉ ANALIZAMOS TU ANCESTRÍA PRIMERO Y TU NUTRICIÓN DESPUÉS')
          : (isNutritionist ? '2-STEP METHODOLOGY: WHY ANCESTRY FIRST, THEN NUTRITION?' : 'WHY WE TEST YOUR ANCESTRY FIRST, THEN YOUR NUTRITION'),
        { x: 36, y: ay, size: 9.8, font: helveticaBold, color: navyPrimary }
      );
      ay -= 14;

      const methSteps = [
        {
          num: '1',
          tag: isEs ? 'PASO 1 · ANCESTRÍA' : 'STEP 1 · ANCESTRY',
          title: isEs ? 'Base Evolutiva' : 'Evolutionary Baseline',
          desc: isEs
            ? (isNutritionist
                ? 'Haplogrupos y herencia regional orientan la tolerancia a lácteos A2, demanda solar de Vitamina D y base metabólica.'
                : 'Muestra dónde prosperaron tus ancestros y qué alimentos tradicionales digiere mejor tu organismo.')
            : (isNutritionist
                ? 'Haplogroups & regional heritage map lactose/A2 dairy tolerance, solar Vitamin D demand & oxidative baseline.'
                : 'Shows where your ancestors thrived and which traditional foods your body evolved to digest best.'),
          bg: rgb(239 / 255, 246 / 255, 255 / 255),
          fg: navyPrimary,
        },
        {
          num: '2',
          tag: isEs ? 'PASO 2 · ADN NUTRICIÓN' : 'STEP 2 · NUTRITION DNA',
          title: isEs ? 'Calibración Genética 24G' : 'Personal 24G Calibration',
          desc: isEs
            ? (isNutritionist
                ? 'Calibra variantes individuales 24Genomics (MTHFR, GC, MC4R, IRS1, ZPR1, GCKR) sobre tu base ancestral.'
                : 'Ajusta con precisión tus vitaminas, carbohidratos, grasas y cafeína según tus genes 24Genomics.')
            : (isNutritionist
                ? 'Calibrates individual 24Genomics variants (MTHFR, GC, MC4R, IRS1, ZPR1, GCKR) on top of your ancestral baseline.'
                : 'Fine-tunes your exact daily vitamins, carbs, fats & caffeine cutoff based on your personal 24Genomics DNA.'),
          bg: rgb(240 / 255, 253 / 255, 250 / 255),
          fg: tealAccent,
        },
        {
          num: '3',
          tag: isEs ? 'RESULTADO · TU PLAN' : 'RESULT · YOUR PLAN',
          title: isEs ? 'Cultura + Biología' : 'Culture + Biology Match',
          desc: isEs
            ? (isNutritionist
                ? 'Entrega un menú culturalmente alineado y suplementación dirigida con mayor adherencia y precisión clínica.'
                : 'Un menú práctico y un protocolo diario que encajan tanto con tu biología como con tu cultura alimentaria.')
            : (isNutritionist
                ? 'Delivers a culturally aligned meal plan & targeted supplement protocol with higher adherence and precision.'
                : 'A practical daily menu & supplement plan that fits both your biology and your food culture.'),
          bg: rgb(240 / 255, 253 / 255, 244 / 255),
          fg: gcpGreen,
        },
      ];

      const mCardW = (aW - 72 - 24) / 3;
      const mCardH = 104;
      methSteps.forEach((ms, idx) => {
        const mx = 36 + idx * (mCardW + 12);
        ancPage.drawRectangle({
          x: mx,
          y: ay - mCardH,
          width: mCardW,
          height: mCardH,
          color: ms.bg,
          borderColor: ms.fg,
          borderWidth: 1.0,
        });
        ancPage.drawCircle({ x: mx + 18, y: ay - 18, size: 10, color: ms.fg });
        ancPage.drawText(ms.num, { x: mx + 15.2, y: ay - 21.5, size: 9.5, font: helveticaBold, color: white });
        ancPage.drawText(ms.tag, { x: mx + 34, y: ay - 16, size: 6.8, font: helveticaBold, color: ms.fg });
        ancPage.drawText(ms.title, { x: mx + 34, y: ay - 27, size: 8.6, font: helveticaBold, color: darkSlate });
        drawWrappedBlock(ancPage, ms.desc, {
          x: mx + 12,
          y: ay - 44,
          size: 7.7,
          font: helvetica,
          color: darkSlate,
          maxWidth: mCardW - 24,
          lineHeight: 10.6,
          maxLines: 5,
        });
        if (idx < 2) {
          ancPage.drawText('->', { x: mx + mCardW + 2, y: ay - 52, size: 10, font: helveticaBold, color: navyPrimary });
        }
      });
      ay -= (mCardH + 22);

      // Heritage Composition Bar & Summary Box
      ancPage.drawText(
        isEs ? 'TU COMPOSICIÓN ANCESTRAL Y SÍNTESIS METABÓLICA' : 'YOUR ANCESTRAL COMPOSITION & METABOLIC SYNTHESIS',
        {
        x: 36,
        y: ay,
        size: 10.0,
        font: helveticaBold,
        color: navyPrimary,
      });
      ay -= 12;

      const herbBoxH = 92;
      ancPage.drawRectangle({
        x: 36,
        y: ay - herbBoxH,
        width: aW - 72,
        height: herbBoxH,
        color: rgb(248 / 255, 250 / 255, 252 / 255),
        borderColor: cardBorder,
        borderWidth: 1.0,
      });
      const regionDisplay = anc.primaryRegion || (isEs ? 'Perfil Global 24Genomics' : 'Global 24Genomics Baseline');
      const maternalDisplay = anc.maternalHaplogroup || (isEs ? 'Estándar' : 'Standard');
      const paternalDisplay = anc.paternalHaplogroup || (isEs ? 'Estándar' : 'Standard');
      ancPage.drawText(
        isEs
          ? `Herencia Principal: ${regionDisplay} (${anc.primaryPercent ?? 80}%)   ·   Materno: ${maternalDisplay}   ·   Paterno: ${paternalDisplay}`
          : `Primary Heritage: ${regionDisplay} (${anc.primaryPercent ?? 80}%)   ·   Maternal: ${maternalDisplay}   ·   Paternal: ${paternalDisplay}`,
        { x: 48, y: ay - 18, size: 8.8, font: helveticaBold, color: navyPrimary }
      );

      // Proportional Heritage Bar
      const pct = Math.min(100, Math.max(10, Number(anc.primaryPercent ?? 80)));
      const barTotalW = aW - 96;
      const barPrimaryW = (barTotalW * pct) / 100;
      ancPage.drawRectangle({ x: 48, y: ay - 44, width: barTotalW, height: 18, color: rgb(226 / 255, 232 / 255, 240 / 255) });
      ancPage.drawRectangle({ x: 48, y: ay - 44, width: barPrimaryW, height: 18, color: tealAccent });
      ancPage.drawText(`${regionDisplay} (${pct.toFixed(1)}%)`, {
        x: 56,
        y: ay - 38,
        size: 8.0,
        font: helveticaBold,
        color: white,
      });

      drawWrappedBlock(
        ancPage,
        isEs
          ? (anc.clinicalSynthesisEs || 'Combina tu base ancestral con tus variantes nutrigenómicas 24Genomics para personalizar grasas saludables, lácteos fermentados y cereales integrales.')
          : (anc.clinicalSynthesisEn || 'Combines ancestral dietary heritage with nutrigenomic variants to tailor fats, fermented dairy, and whole grains.'),
        {
        x: 48,
        y: ay - 56,
        size: 8.2,
        font: helvetica,
        color: darkSlate,
        maxWidth: aW - 96,
        lineHeight: 11.2,
        maxLines: 3,
      });
      ay -= (herbBoxH + 24);

      // 4-Column Decision Matrix (Spacious 56pt rows, 8.0pt font)
      ancPage.drawText(
        isEs
          ? (isNutritionist ? 'MATRIZ CRUZADA ANCESTRÍA × NUTRICIÓN 24GENOMICS' : '4 REGLAS DE NUTRICIÓN BASADAS EN TU HERENCIA Y ADN')
          : (isNutritionist ? 'ANCESTRY × NUTRITION CROSS-TEST MATRIX' : '4 HERITAGE-BASED NUTRITION RULES FOR DAILY LIFE'),
        { x: 36, y: ay, size: 10.0, font: helveticaBold, color: navyPrimary }
      );
      ay -= 14;

      // Table Header
      ancPage.drawRectangle({ x: 36, y: ay - 22, width: aW - 72, height: 24, color: navyPrimary });
      ancPage.drawText(isEs ? 'Señal Ancestral' : 'Ancestry Signal', { x: 44, y: ay - 13, size: 8.0, font: helveticaBold, color: white });
      ancPage.drawText(
        isEs ? (isNutritionist ? 'Gen / Eje Nutricional' : 'Prioridad Corporal') : (isNutritionist ? 'Nutrition Gene / Axis' : 'Body Priority'),
        { x: 168, y: ay - 13, size: 8.0, font: helveticaBold, color: white }
      );
      ancPage.drawText(isEs ? 'Efecto Combinado' : 'Combined Effect', { x: 298, y: ay - 13, size: 8.0, font: helveticaBold, color: white });
      ancPage.drawText(isEs ? 'Acción Dieta / Suplemento' : 'Diet / Supplement Action', { x: 432, y: ay - 13, size: 8.0, font: helveticaBold, color: white });
      ay -= 26;

      const matrixRows = [
        [
          `${anc.primaryRegion || 'Ancestral Heritage'} (${anc.primaryPercent ?? 80}%)`,
          isNutritionist ? 'MCM6 / AOC1 (Lactose & DAO)' : isEs ? 'Lácteos y Confort Digestivo' : 'Dairy & Gut Comfort',
          anc.dairyAdaptation?.status || (isEs ? 'Preferencia lácteos fermentados A2' : 'Fermented A2 preference'),
          isEs ? 'Priorizar kéfir A2 de cabra/oveja, queso curado o bebidas vegetales' : 'Prioritize A2 goat/sheep yogurt, labneh & aged cheese',
        ],
        [
          isEs ? `Dieta Tradicional (${anc.primaryRegion || 'Ancestral'})` : `${anc.primaryRegion || 'Ancestral'} Diet`,
          isNutritionist ? 'TCF7L2 / FTO / MC4R / IRS1' : isEs ? 'Glucemia y Saciedad' : 'Blood Sugar & Satiety',
          anc.carbohydrateAdaptation?.status || (isEs ? 'Sensibilidad a carbos refinados' : 'Refined carb sensitivity'),
          isEs ? 'Orden del plato 1-2-3; granos ancestrales y almidón enfriado' : '1-2-3 plate order; ancient grains (millet, buckwheat, lentils)',
        ],
        [
          `${isEs ? 'Linaje Materno' : 'Maternal'} ${anc.maternalHaplogroup || 'mtDNA'}`,
          isNutritionist ? 'MTHFR / ZPR1 / CYP4F2' : isEs ? 'Metilación y Antioxidantes' : 'Cellular Energy & Vitality',
          isEs ? 'Demanda de folato activo y antioxidantes naturales' : 'Targeted folate & lipid-soluble antioxidant demand',
          isEs ? 'Polifenoles de AOVE diarios, hojas verdes y folato activo' : 'Daily EVOO polyphenols, leafy greens & methylated folate',
        ],
        [
          isEs ? 'Latitud Solar y Ritmo' : 'Solar Latitude Heritage',
          isNutritionist ? 'GC (Vit D) / ADORA2A / CLOCK' : isEs ? 'Vitamina D y Sueño Profundo' : 'Vitamin D & Sleep Rhythm',
          isEs ? 'Optimización de transporte Vitamina D y descanso nocturno' : 'Indoor Vitamin D3 optimization & circadian sleep protection',
          isEs ? 'Vitamina D3 + K2 con comida rica en AOVE; cafeína antes de 12:00' : 'Targeted D3 + K2 (MK-7) with olive-oil meal; early caffeine cutoff',
        ],
      ];

      matrixRows.forEach((cols, rIdx) => {
        const rowH = 54;
        ancPage.drawRectangle({
          x: 36,
          y: ay - rowH,
          width: aW - 72,
          height: rowH,
          color: rIdx % 2 === 0 ? lightBg : white,
          borderColor: cardBorder,
          borderWidth: 0.7,
        });
        drawWrappedBlock(ancPage, cols[0], { x: 44, y: ay - 14, size: 8.0, font: helveticaBold, color: navyPrimary, maxWidth: 116, lineHeight: 10.8, maxLines: 3 });
        drawWrappedBlock(ancPage, cols[1], { x: 168, y: ay - 14, size: 7.9, font: helvetica, color: darkSlate, maxWidth: 122, lineHeight: 10.8, maxLines: 3 });
        drawWrappedBlock(ancPage, cols[2], { x: 298, y: ay - 14, size: 7.9, font: helvetica, color: darkSlate, maxWidth: 126, lineHeight: 10.8, maxLines: 3 });
        drawWrappedBlock(ancPage, cols[3], { x: 432, y: ay - 14, size: 7.9, font: helveticaBold, color: tealAccent, maxWidth: 120, lineHeight: 10.8, maxLines: 3 });
        ay -= (rowH + 4);
      });

      // Bottom Key Takeaway Banner
      ay -= 10;
      ancPage.drawRectangle({
        x: 36,
        y: ay - 48,
        width: aW - 72,
        height: 48,
        color: rgb(232 / 255, 240 / 255, 254 / 255),
        borderColor: rgb(191 / 255, 219 / 255, 254 / 255),
        borderWidth: 1.0,
      });
      ancPage.drawText(isEs ? 'CONCLUSIÓN CLAVE PARA TUS SIGUIENTES PASOS:' : 'KEY TAKEAWAY FOR YOUR NEXT STEPS:', { x: 48, y: ay - 16, size: 8.2, font: helveticaBold, color: navyPrimary });
      drawWrappedBlock(
        ancPage,
        isEs
          ? (isNutritionist
              ? 'Cada recomendación dietética (Págs 3–11) y cada dosis de suplementación (Págs 12–13) integra adaptaciones ancestrales con los genotipos 24Genomics individuales.'
              : 'Tu plan respeta tus raíces alimentarias mientras usa tu ADN 24Genomics para elegir las grasas, cereales y vitaminas que estabilizan tu energía.')
          : (isNutritionist
              ? 'Every meal recommendation on Pages 3–11 and every nutrient dose on Pages 12–13 respects both ancestral digestive adaptations (A2 dairy, Mediterranean polyphenols) and individual 24Genomics SNP targets.'
              : 'Your plan honors your traditional food roots while using your DNA to choose the exact fats, grains, and daily vitamins that keep your energy steady.'),
        { x: 48, y: ay - 28, size: 7.9, font: helvetica, color: darkSlate, maxWidth: aW - 96, lineHeight: 10.5, maxLines: 2 }
      );

      ancPage.drawText(
        isEs
          ? 'Página 2 de 16 · Metodología en 2 Pasos y Matriz Ancestría × Nutrición · Atlas Health Services'
          : (isNutritionist
              ? 'Page 2 of 16 · 2-Step Methodology & Ancestry × Nutrition Matrix · Atlas Health Services'
              : 'Page 2 of 16 · Your Heritage & Nutrition Blueprint · Atlas Health Services'),
        { x: 36, y: 18, size: 7.0, font: helvetica, color: mutedSlate }
      );
    }

    // =========================================================================
    // PAGES 3 & 4: 24GENOMICS 9-DOMAIN GENETIC RESULTS OVERVIEW (DOMAINS 1–8)
    // =========================================================================
    const overview24g = plan.nutrigenOverview24g || null;
    const resolveOverviewPdfCol = (tier) => {
      if (tier === 'positive' || tier === 'low') {
        return { fg: gcpGreen, bg: gcpGreenBg, border: gcpGreenBorder };
      }
      if (tier === 'medium_positive' || tier === 'medium_low') {
        return { fg: tealAccent, bg: rgb(240 / 255, 253 / 255, 250 / 255), border: rgb(153 / 255, 246 / 255, 228 / 255) };
      }
      if (tier === 'medium_negative' || tier === 'medium_high') {
        return { fg: gcpAmber, bg: gcpAmberBg, border: gcpAmberBorder };
      }
      if (tier === 'not_tested') {
        return { fg: mutedSlate, bg: lightBg, border: cardBorder };
      }
      return { fg: gcpRed, bg: gcpRedBg, border: gcpRedBorder };
    };

    const renderOverviewPage = ({ pageNumber, subtitle, domainsSlice, showGsaFooter = false }) => {
      const ovPage = pdfDoc.addPage([595.28, 841.89]);
      const { width: oW, height: oH } = ovPage.getSize();
      ovPage.drawRectangle({ x: 0, y: oH - 8, width: oW, height: 8, color: googleBlue });

      let yo = oH - 28;
      ovPage.drawText('ATLAS HEALTH SERVICES · 24GENOMICS PRECISION NUTRITION', {
        x: 36, y: yo, size: 8.8, font: helveticaBold, color: navyPrimary
      });
      const oBadge = isEs ? `PÁGINA ${pageNumber} DE 16 · RESUMEN GENÉTICO` : `PAGE ${pageNumber} OF 16 · GENETIC OVERVIEW`;
      const oBadgeW = helveticaBold.widthOfTextAtSize(oBadge, 7.0) + 16;
      ovPage.drawRectangle({
        x: oW - 36 - oBadgeW, y: yo - 4, width: oBadgeW, height: 17,
        color: googleBlueBg, borderColor: googleBlueBorder, borderWidth: 0.9
      });
      ovPage.drawText(oBadge, {
        x: oW - 36 - oBadgeW + 8, y: yo + 1, size: 7.0, font: helveticaBold, color: googleBlue
      });

      yo -= 19;
      ovPage.drawText(
        isEs
          ? `RESUMEN DE RESULTADOS GENÉTICOS · ${pageNumber === 3 ? 'PARTE 1 (DOMINIOS 1-4)' : 'PARTE 2 (DOMINIOS 5-8)'}`
          : `GENETIC RESULTS OVERVIEW · ${pageNumber === 3 ? 'PART 1 (DOMAINS 1–4)' : 'PART 2 (DOMAINS 5–8)'}`,
        {
          x: 36, y: yo, size: 13.8, font: helveticaBold, color: darkSlate
        }
      );
      yo -= 13;
      ovPage.drawText(subtitle, {
        x: 36, y: yo, size: 8.3, font: helvetica, color: mutedSlate
      });
      yo -= 10;
      ovPage.drawLine({ start: { x: 36, y: yo }, end: { x: oW - 36, y: yo }, thickness: 0.9, color: cardBorder });

      yo -= 13;
      const srcLabel = isEs
        ? (overview24g?.dataSourceLabelEs || '24Genomics Nutrition 2.0 (Informe PDF · Listo para RAW GSA-24)')
        : (overview24g?.dataSourceLabel || '24Genomics Nutrition 2.0 (PDF Report · GSA-24 RAW Ready)');
      ovPage.drawText(`${isEs ? 'PACIENTE' : 'PATIENT'}: ${resolvedPatient || patientName}   |   ${isEs ? 'MUESTRA' : 'SAMPLE'}: ${sampleId}   |   ${isEs ? 'FUENTE' : 'SOURCE'}: ${srcLabel}`, {
        x: 36, y: yo, size: 7.4, font: helveticaBold, color: tealAccent
      });
      yo -= 10;

      const cardW = oW - 72;
      domainsSlice.forEach((dom) => {
        const visibleTraits = (dom.subTraits || []).filter((st) => isNutritionist || !st.notTested);
        const cCol = resolveOverviewPdfCol(dom.tier);

        // Pre-measure domain summary (up to 2 full wrapped lines, zero mid-word slicing)
        const domSummary = isEs
          ? (isNutritionist ? (dom.summaryClinicalEs || dom.summaryClinical) : (dom.summaryPatientEs || dom.summaryPatient))
          : (isNutritionist ? dom.summaryClinical : dom.summaryPatient);
        const evTag = dom.evidenceLabel
          ? `  [${isEs ? (dom.evidenceLabelEs || dom.evidenceLabel) : dom.evidenceLabel} · ~${dom.geneticsWeightPct || 30}% DNA / ~${dom.lifestyleWeightPct || 70}% ${isEs ? 'Hábitos' : 'Habits'}]`
          : '';
        const summaryMeasured = measureWrappedBlock(`${String(domSummary || '').trim()}${evTag}`, {
          font: helveticaOblique,
          size: 6.4,
          maxWidth: cardW - 22,
          lineHeight: 8.2,
          maxLines: 2,
        });
        const summaryBlockH = Math.max(11, summaryMeasured.lines.length * 8.2 + 4);

        // Pre-measure every sub-trait row so titles and clinical notes wrap cleanly without truncation
        const measuredRows = visibleTraits.map((st) => {
          const stTitle = isEs ? (st.labelEs || st.label) : st.label;
          const titleM = measureWrappedBlock(String(stTitle || ''), {
            font: helveticaBold,
            size: 7.0,
            maxWidth: 178,
            lineHeight: 8.5,
            maxLines: 2,
          });

          let middleText;
          if (isNutritionist) {
            const covTag = st.coverage === 'gsa24_raw'
              ? 'GSA-24 RAW'
              : st.coverage === 'proxy'
              ? '24G PROXY'
              : st.coverage === 'not_in_pdf'
              ? (isEs ? 'PEND. RAW' : 'PENDING RAW')
              : '24G DIRECT';
            const markerStr = (st.markers || []).slice(0, 3).join(', ');
            middleText = st.notTested
              ? `${covTag} · ${isEs ? 'Auto-activo con RAW GSA-24' : 'Auto-unlocks with 24G GSA-24 RAW'}`
              : `${covTag}${markerStr ? ' · ' + markerStr : ''}`;
          } else {
            middleText = String((isEs ? (st.patientNoteEs || st.patientNote) : st.patientNote) || '');
          }

          const noteM = measureWrappedBlock(middleText, {
            font: helvetica,
            size: 6.2,
            maxWidth: 212,
            lineHeight: 8.2,
            maxLines: 2,
          });

          const lineCount = Math.max(1, titleM.lines.length, noteM.lines.length);
          const rowH = lineCount > 1 ? 20.5 : 13.5;
          return { st, titleLines: titleM.lines, noteLines: noteM.lines, rowH };
        });

        const rowsTotalH = measuredRows.reduce((acc, r) => acc + r.rowH, 0);
        const cardH = 24 + summaryBlockH + rowsTotalH + 8;

        ovPage.drawRectangle({
          x: 36, y: yo - cardH, width: cardW, height: cardH,
          color: white, borderColor: cardBorder, borderWidth: 0.9
        });
        ovPage.drawRectangle({ x: 36, y: yo - cardH, width: 4, height: cardH, color: cCol.fg });

        // Top Header Strip inside Card
        ovPage.drawRectangle({
          x: 40, y: yo - 24, width: cardW - 4, height: 24, color: lightBg
        });
        ovPage.drawText(
          fitSingleLineByWord(
            `${dom.number}. ${String((isEs ? dom.titleEs : dom.title) || dom.title || '').toUpperCase()}`,
            helveticaBold,
            8.6,
            cardW - 132
          ),
          { x: 48, y: yo - 16, size: 8.6, font: helveticaBold, color: navyPrimary }
        );

        // Vector Donut Gauge + Tier Badge on Right (#3)
        drawPdfDonutGauge(ovPage, {
          cx: oW - 36 - 98,
          cy: yo - 12,
          r: 9.5,
          thickness: 2.4,
          percent: dom.scorePercent,
          color: cCol.fg,
          trackColor: cardBorder,
          font: helveticaBold,
          fontSize: 5.8,
          textColor: darkSlate,
        });
        const tPill = String((isEs ? dom.tierLabelEs : dom.tierLabel) || dom.tierLabel || 'Balanced').toUpperCase();
        const tPillW = Math.min(78, helveticaBold.widthOfTextAtSize(tPill, 5.8) + 8);
        ovPage.drawRectangle({
          x: oW - 36 - tPillW - 4, y: yo - 19, width: tPillW, height: 13,
          color: cCol.bg, borderColor: cCol.border, borderWidth: 0.6
        });
        ovPage.drawText(fitSingleLineByWord(tPill, helveticaBold, 5.8, tPillW - 4), {
          x: oW - 36 - tPillW, y: yo - 15, size: 5.8, font: helveticaBold, color: cCol.fg
        });

        // Wrapped domain summary + Scientific Evidence Level & Genetics/Lifestyle Weight (#2)
        let sumY = yo - 34;
        summaryMeasured.lines.forEach((ln) => {
          ovPage.drawText(ln, { x: 48, y: sumY, size: 6.4, font: helveticaOblique, color: mutedSlate });
          sumY -= 8.2;
        });

        // Sub-trait rows (dynamic height, zero mid-word cuts)
        let ry = yo - 24 - summaryBlockH - 9;
        measuredRows.forEach(({ st, titleLines, noteLines, rowH }) => {
          const sCol = resolveOverviewPdfCol(st.tier);
          ovPage.drawCircle({ x: 51, y: ry + 2.4, size: 2.9, color: sCol.fg });

          titleLines.forEach((ln, li) => {
            ovPage.drawText(ln, {
              x: 58, y: ry - li * 8.5, size: 7.0, font: helveticaBold, color: darkSlate
            });
          });

          noteLines.forEach((ln, li) => {
            ovPage.drawText(ln, {
              x: 242, y: ry - li * 8.2, size: 6.2, font: helvetica, color: mutedSlate
            });
          });

          const stTierTxt = isEs ? (st.tierLabelEs || st.tierLabel) : st.tierLabel;
          const rLabel = st.notTested ? (isEs ? 'NO EN PDF' : 'NOT IN PDF') : `${st.scorePercent}% · ${stTierTxt}`;
          const rW = helveticaBold.widthOfTextAtSize(rLabel, 6.0);
          ovPage.drawText(rLabel, {
            x: oW - 42 - rW, y: ry, size: 6.0, font: helveticaBold, color: sCol.fg
          });
          ry -= rowH;
        });

        yo -= (cardH + 8);
      });

      // Clinical Scope / GSA-24 RAW Readiness Banner on Page 4
      if (showGsaFooter) {
        const gsa = overview24g?.gsa24Readiness || {};
        const boxH = isNutritionist ? 54 : 38;
        const boxY = Math.max(46, yo - boxH);
        ovPage.drawRectangle({
          x: 36, y: boxY, width: cardW, height: boxH,
          color: lightBg, borderColor: cardBorder, borderWidth: 0.8
        });
        ovPage.drawRectangle({ x: 36, y: boxY, width: 3.5, height: boxH, color: googleBlue });
        ovPage.drawText(
          isEs
            ? (isNutritionist
                ? `ALCANCE 24GENOMICS Y PREPARACIÓN RAW GSA-24 (${gsa.hasRawData ? `${gsa.detectedRsIdCount} rsIDs RAW ACTIVOS` : 'MODO PDF · LISTO PARA RAW GSA-24'})`
                : 'NOTA CLÍNICA SOBRE TU INFORME 24GENOMICS')
            : (isNutritionist
                ? `24GENOMICS DATA SCOPE & GSA-24 RAW READINESS (${gsa.hasRawData ? `${gsa.detectedRsIdCount} RAW rsIDs ACTIVE` : 'PDF-ONLY MODE · READY FOR GSA-24 RAW'})`
                : 'CLINICAL NOTE ON YOUR 24GENOMICS DNA REPORT'),
          { x: 46, y: boxY + boxH - 13, size: 7.2, font: helveticaBold, color: navyPrimary }
        );
        const noteBody = isEs
          ? (isNutritionist
              ? '100% derivado de 24Genomics Nutrition 2.0 (44 rasgos · 155+ loci). Celiaquía refleja 31 loci GWAS no-HLA (no sustituye HLA-DQ2/DQ8 ni serología anti-tTG). Al adjuntar el archivo RAW Illumina GSA-24 de 24Genomics se desbloquean automáticamente enzimas Fase I/II, HLA-DQ, CYP1A2, ALDOB, ALDH2, PPARD y AMY1.'
              : 'Todos los resultados proceden exclusivamente de tu análisis 24Genomics Nutrition 2.0. La predisposición celíaca es poligénica y debe confirmarse con tu médico antes de retirar el gluten.')
          : (isNutritionist
              ? '100% derived from 24Genomics Nutrition 2.0 (44 traits · 155+ loci). Coeliac reflects 31 non-HLA GWAS loci (does not replace HLA-DQ2/DQ8 or anti-tTG serology). Uploading the patient\'s 24Genomics Illumina GSA-24 RAW file automatically unlocks Phase I/II enzymes, HLA-DQ haplotypes, CYP1A2, ALDOB, ALDH2, PPARD & AMY1.'
              : 'All results above come exclusively from your 24Genomics Nutrition 2.0 DNA analysis. Coeliac predisposition is polygenic and should always be confirmed clinically with your physician before eliminating gluten.');
        drawWrappedBlock(ovPage, noteBody, {
          x: 46, y: boxY + boxH - 25, size: 6.7, font: helvetica, color: darkSlate,
          maxWidth: cardW - 18, lineHeight: 9.2, maxLines: isNutritionist ? 3 : 2
        });
      }

      // 4-Color Semantic Legend Strip above Footer
      const legY = 31;
      const legendItems = isEs
        ? [
            { label: 'Favorable (>=70%)', col: gcpGreen },
            { label: 'Equilibrado (50-69%)', col: tealAccent },
            { label: 'Atención (35-49%)', col: gcpAmber },
            { label: 'Prioridad Alta (<35%)', col: gcpRed },
          ]
        : [
            { label: 'Favorable (>=70%)', col: gcpGreen },
            { label: 'Balanced (50-69%)', col: tealAccent },
            { label: 'Attention (35-49%)', col: gcpAmber },
            { label: 'High Priority (<35%)', col: gcpRed },
          ];
      let lx = 36;
      legendItems.forEach((it) => {
        ovPage.drawCircle({ x: lx + 3, y: legY + 2.5, size: 3.0, color: it.col });
        ovPage.drawText(it.label, { x: lx + 9, y: legY, size: 6.5, font: helveticaBold, color: darkSlate });
        lx += 118;
      });

      ovPage.drawText(
        isEs
          ? `Página ${pageNumber} de 16 · Resumen de Resultados Genéticos 24Genomics · Atlas Health Services`
          : `Page ${pageNumber} of 16 · 24Genomics Genetic Results Overview · Atlas Health Services`,
        { x: 36, y: 16, size: 7.0, font: helvetica, color: mutedSlate }
      );
    };

    if (!compactMode && overview24g?.overviewDomains?.length) {
      renderOverviewPage({
        pageNumber: 3,
        subtitle: isEs
          ? 'Control de peso, ácidos grasos (MUFA/PUFA), lípidos cardiovasculares (HDL/LDL/TG) y carbohidratos — 100% 24Genomics'
          : 'Weight morphology, fatty acids (MUFA/PUFA), cardiovascular lipids (HDL/LDL/TG), and carbohydrate handling — 100% 24Genomics',
        domainsSlice: overview24g.overviewDomains.slice(0, 4),
        showGsaFooter: false,
      });
      renderOverviewPage({
        pageNumber: 4,
        subtitle: isEs
          ? 'Glucosa y T2D (32 loci), eficacia metabólica del ejercicio, metilación/antioxidantes e intolerancias (+ DAO y Sodio)'
          : 'Glucose & T2D (32 loci), metabolic exercise response, cellular methylation/antioxidants, and intolerances (+ DAO & Salt)',
        domainsSlice: overview24g.overviewDomains.slice(4, 8),
        showGsaFooter: true,
      });

      // =========================================================================
      // VISUAL DASHBOARD PAGE (PAGE 5 OF 15):
      // 8-AXIS RADAR · TOP 3 STRENGTHS/PRIORITIES · 10 VITAMINS & MINERALS ·
      // ANTHROPOMETRIC TARGETS · WEEKLY DNA EXERCISE PLAN
      // =========================================================================
      const visPage = pdfDoc.addPage([595.28, 841.89]);
      const { width: vW, height: vH } = visPage.getSize();
      visPage.drawRectangle({ x: 0, y: vH - 8, width: vW, height: 8, color: googleBlue });

      let yv = vH - 26;
      visPage.drawText(
        isEs ? 'ATLAS HEALTH SERVICES · PANEL VISUAL 24GENOMICS' : 'ATLAS HEALTH SERVICES · 24GENOMICS VISUAL DASHBOARD',
        { x: 36, y: yv, size: 8.6, font: helveticaBold, color: navyPrimary }
      );
      const visBadge = isEs ? 'PÁGINA 5 DE 16 · RADAR, MICRONUTRIENTES Y EJERCICIO' : 'PAGE 5 OF 16 · RADAR, MICRONUTRIENTS & EXERCISE';
      const visBadgeW = helveticaBold.widthOfTextAtSize(visBadge, 6.8) + 14;
      visPage.drawRectangle({
        x: vW - 36 - visBadgeW, y: yv - 3, width: visBadgeW, height: 16,
        color: googleBlueBg, borderColor: googleBlueBorder, borderWidth: 0.9
      });
      visPage.drawText(visBadge, {
        x: vW - 36 - visBadgeW + 7, y: yv + 2, size: 6.8, font: helveticaBold, color: googleBlue
      });

      yv -= 18;
      visPage.drawText(
        isEs ? 'RADAR METABÓLICO, 10 MICRONUTRIENTES Y PLAN DE EJERCICIO 24GENOMICS' : 'METABOLIC RADAR, 10 VITAMINS/MINERALS & WEEKLY EXERCISE PLAN',
        { x: 36, y: yv, size: 12.2, font: helveticaBold, color: darkSlate }
      );
      yv -= 11;
      visPage.drawLine({ start: { x: 36, y: yv }, end: { x: vW - 36, y: yv }, thickness: 0.8, color: cardBorder });
      yv -= 12;

      // ROW 1: LEFT 8-AXIS RADAR CHART + RIGHT TOP 3 STRENGTHS vs TOP 3 PRIORITIES (#3 + #4)
      const row1H = 188;
      const radarBoxW = 205;
      const hlBoxX = 36 + radarBoxW + 10;
      const hlBoxW = vW - 72 - radarBoxW - 10;

      visPage.drawRectangle({
        x: 36, y: yv - row1H, width: radarBoxW, height: row1H,
        color: lightBg, borderColor: cardBorder, borderWidth: 0.9
      });
      visPage.drawText(
        isEs ? 'RADAR METABÓLICO (8 EJES)' : '8-AXIS METABOLIC RADAR',
        { x: 46, y: yv - 14, size: 7.4, font: helveticaBold, color: navyPrimary }
      );
      const ovDoms8 = overview24g.overviewDomains || [];
      drawPdfRadarChart(visPage, {
        cx: 36 + radarBoxW / 2,
        cy: yv - row1H / 2 - 8,
        radius: 56,
        labels: ovDoms8.map((d) => String((isEs ? d.titleEs : d.title) || '').split(' ')[0]),
        values: ovDoms8.map((d) => d.scorePercent),
        vertexColors: ovDoms8.map((d) => resolveOverviewPdfCol(d.tier).fg),
        strokeColor: googleBlue,
        gridColor: cardBorder,
        font: helveticaBold,
        labelSize: 5.6,
        labelColor: darkSlate,
      });

      // Right: Top 3 Strengths (Top) & Top 3 Priorities (Bottom)
      const hl = overview24g.executiveHighlights24g || {};
      const halfHlH = (row1H - 8) / 2;

      // Top 3 Strengths Card
      visPage.drawRectangle({
        x: hlBoxX, y: yv - halfHlH, width: hlBoxW, height: halfHlH,
        color: gcpGreenBg, borderColor: gcpGreenBorder, borderWidth: 0.8
      });
      visPage.drawText(
        isEs ? 'TOP 3 VENTAJAS GENÉTICAS 24GENOMICS' : 'TOP 3 GENETIC ADVANTAGES (24GENOMICS)',
        { x: hlBoxX + 10, y: yv - 14, size: 7.4, font: helveticaBold, color: gcpGreen }
      );
      (hl.topStrengths || []).slice(0, 3).forEach((s, idx) => {
        const sy = yv - 29 - idx * 20;
        const sTitle = (isEs ? s.titleEs : s.title) || s.title;
        visPage.drawText(
          fitSingleLineByWord(`${idx + 1}. ${String(sTitle || '')} (${s.scorePercent}%)`, helveticaBold, 7.1, hlBoxW - 20),
          { x: hlBoxX + 10, y: sy, size: 7.1, font: helveticaBold, color: darkSlate }
        );
        visPage.drawText(
          fitSingleLineByWord(String((isEs ? s.actionEs : s.action) || ''), helvetica, 6.0, hlBoxW - 26),
          { x: hlBoxX + 16, y: sy - 9, size: 6.0, font: helvetica, color: mutedSlate }
        );
      });

      // Top 3 Priority Actions Card
      const prTopY = yv - halfHlH - 8;
      visPage.drawRectangle({
        x: hlBoxX, y: prTopY - halfHlH, width: hlBoxW, height: halfHlH,
        color: gcpAmberBg, borderColor: gcpAmberBorder, borderWidth: 0.8
      });
      visPage.drawText(
        isEs ? 'TOP 3 PRIORIDADES DE ACCIÓN HOY' : 'TOP 3 HIGH-LEVERAGE PRIORITIES TODAY',
        { x: hlBoxX + 10, y: prTopY - 14, size: 7.4, font: helveticaBold, color: gcpAmber }
      );
      (hl.topPriorities || []).slice(0, 3).forEach((p, idx) => {
        const py = prTopY - 29 - idx * 20;
        const pTitle = (isEs ? p.titleEs : p.title) || p.title;
        visPage.drawText(
          fitSingleLineByWord(`${idx + 1}. ${String(pTitle || '')} (${p.scorePercent}%)`, helveticaBold, 7.1, hlBoxW - 20),
          { x: hlBoxX + 10, y: py, size: 7.1, font: helveticaBold, color: darkSlate }
        );
        visPage.drawText(
          fitSingleLineByWord(String((isEs ? p.actionEs : p.action) || ''), helvetica, 6.0, hlBoxW - 26),
          { x: hlBoxX + 16, y: py - 9, size: 6.0, font: helvetica, color: mutedSlate }
        );
      });

      yv -= (row1H + 14);

      // ROW 2: 10-MICRONUTRIENT 24GENOMICS VISUAL BOARD (5 cols x 2 rows) (#2)
      visPage.drawText(
        isEs
          ? 'TABLERO VISUAL DE 10 VITAMINAS Y MINERALES NATIVOS 24GENOMICS (A, B6, B9, D, E, K, Ca, Fe, Mg, Zn)'
          : '10 NATIVE 24GENOMICS VITAMINS & MINERALS VISUAL BOARD (A, B6, B9, D, E, K, Ca, Fe, Mg, Zn)',
        { x: 36, y: yv, size: 8.2, font: helveticaBold, color: navyPrimary }
      );
      yv -= 10;

      const microList = overview24g.micronutrientBoard24g || [];
      const mCols = 5;
      const mGap = 7;
      const mCardW = (vW - 72 - mGap * (mCols - 1)) / mCols;
      const mCardH = 74;

      microList.slice(0, 10).forEach((mc, idx) => {
        const col = idx % mCols;
        const row = Math.floor(idx / mCols);
        const mx = 36 + col * (mCardW + mGap);
        const my = yv - row * (mCardH + 7) - mCardH;
        const mCol = resolveOverviewPdfCol(mc.tier);

        visPage.drawRectangle({
          x: mx, y: my, width: mCardW, height: mCardH,
          color: white, borderColor: mc.isAlert ? gcpRed : cardBorder, borderWidth: mc.isAlert ? 1.1 : 0.7
        });
        // Circular Symbol Badge
        visPage.drawCircle({ x: mx + 18, y: my + mCardH - 18, size: 11, color: mCol.bg, borderColor: mCol.fg, borderWidth: 1.4 });
        const symW = helveticaBold.widthOfTextAtSize(mc.symbol, 7.6);
        visPage.drawText(mc.symbol, { x: mx + 18 - symW / 2, y: my + mCardH - 20.5, size: 7.6, font: helveticaBold, color: mCol.fg });

        visPage.drawText(`${mc.scorePercent}%`, { x: mx + 34, y: my + mCardH - 16, size: 8.6, font: helveticaBold, color: mCol.fg });
        visPage.drawText(fitSingleLineByWord(String((isEs ? mc.nameEs : mc.name) || mc.name), helveticaBold, 6.2, mCardW - 38), {
          x: mx + 34, y: my + mCardH - 26, size: 6.2, font: helveticaBold, color: darkSlate
        });

        drawWrappedBlock(visPage, String((isEs ? mc.actionNoteEs : mc.actionNote) || ''), {
          x: mx + 6, y: my + mCardH - 38, size: 5.8, font: helvetica, color: darkSlate,
          maxWidth: mCardW - 12, lineHeight: 7.6, maxLines: 2
        });
        visPage.drawText(fitSingleLineByWord(String((isEs ? mc.foodSourcesEs : mc.foodSources) || ''), helveticaBold, 5.4, mCardW - 12), {
          x: mx + 6, y: my + 6, size: 5.4, font: helveticaBold, color: gcpGreen
        });
      });

      yv -= (2 * (mCardH + 7) + 12);

      // ROW 3: BOTTOM-LEFT ANTHROPOMETRIC & MACRO TARGETS (#1) + BOTTOM-RIGHT WEEKLY EXERCISE PLAN (#6)
      const botH = 196;
      const leftW = (vW - 72 - 12) * 0.45;
      const rightW = (vW - 72 - 12) * 0.55;
      const rightX = 36 + leftW + 12;

      // Bottom-Left: Anthropometrics & Calibrated Macros
      visPage.drawRectangle({
        x: 36, y: yv - botH, width: leftW, height: botH,
        color: lightBg, borderColor: cardBorder, borderWidth: 0.9
      });
      visPage.drawRectangle({ x: 36, y: yv - 4, width: leftW, height: 4, color: googleBlue });
      visPage.drawText(
        isEs ? 'OBJETIVOS CALÓRICOS Y MACROS 24G' : 'ANTHROPOMETRIC & 24G MACRO TARGETS',
        { x: 46, y: yv - 18, size: 7.8, font: helveticaBold, color: navyPrimary }
      );
      const an = overview24g.anthropometrics;
      if (an) {
        visPage.drawText(
          `${isEs ? 'IMC' : 'BMI'}: ${an.bmi} (${isEs ? an.bmiCategoryEs : an.bmiCategory})  ·  ${an.weightKg}kg${an.goalWeightKg ? ` -> ${an.goalWeightKg}kg` : ''}`,
          { x: 46, y: yv - 34, size: 7.4, font: helveticaBold, color: darkSlate }
        );
        // BMI color bar
        const bW = leftW - 20;
        visPage.drawRectangle({ x: 46, y: yv - 47, width: bW * 0.18, height: 6, color: rgb(147 / 255, 197 / 255, 253 / 255) });
        visPage.drawRectangle({ x: 46 + bW * 0.18, y: yv - 47, width: bW * 0.32, height: 6, color: gcpGreen });
        visPage.drawRectangle({ x: 46 + bW * 0.50, y: yv - 47, width: bW * 0.24, height: 6, color: gcpAmber });
        visPage.drawRectangle({ x: 46 + bW * 0.74, y: yv - 47, width: bW * 0.26, height: 6, color: gcpRed });

        visPage.drawText(
          `BMR: ${an.bmr} kcal   |   TDEE: ${an.dee} kcal   |   ${isEs ? 'Objetivo' : 'Target'}: ${an.targetKcal} kcal/d`,
          { x: 46, y: yv - 66, size: 7.2, font: helveticaBold, color: gcpGreen }
        );
        const macroRows = [
          [isEs ? 'Proteína diaria' : 'Daily Protein', `${an.macros.proteinG} g (${an.macros.proteinPct}%)`, googleBlue],
          [isEs ? 'Carbohidratos netos' : 'Daily Carbs', `${an.macros.carbsG} g (${an.macros.carbsPct}%)`, gcpAmber],
          [isEs ? 'Grasas saludables' : 'Healthy Fats', `${an.macros.fatsG} g (${an.macros.fatsPct}%)`, gcpGreen],
          [isEs ? 'Fibra mínima' : 'Minimum Fiber', `${an.macros.fiberG} g / ${isEs ? 'día' : 'day'}`, tealAccent],
        ];
        macroRows.forEach((mr, mIdx) => {
          const myRow = yv - 90 - mIdx * 22;
          visPage.drawRectangle({ x: 46, y: myRow - 6, width: leftW - 20, height: 18, color: white, borderColor: cardBorder, borderWidth: 0.6 });
          visPage.drawText(mr[0], { x: 52, y: myRow, size: 7.0, font: helveticaBold, color: darkSlate });
          visPage.drawText(mr[1], { x: 46 + leftW - 92, y: myRow, size: 7.2, font: helveticaBold, color: mr[2] });
        });
      } else {
        drawWrappedBlock(
          visPage,
          isEs
            ? 'Introduce tu edad, peso, altura y actividad en el Portal Digital Interactivo (escanea el QR) para calcular al instante tu IMC, metabolismo basal (BMR), gasto diario (TDEE) y gramos exactos de proteína, carbohidratos y grasas calibrados a tu dieta ganadora 24Genomics.'
            : 'Enter your age, weight, height, and activity level in the Interactive Digital Portal (scan QR) to auto-calculate your exact BMI, Basal Metabolic Rate (BMR), TDEE, and daily Protein/Carb/Fat gram targets calibrated to your winning 24Genomics diet.',
          { x: 46, y: yv - 42, size: 7.5, font: helvetica, color: darkSlate, maxWidth: leftW - 20, lineHeight: 10.8, maxLines: 7 }
        );
        visPage.drawText(
          isEs ? 'Fórmula clínica: Mifflin-St Jeor + Dieta #1 24G' : 'Clinical formula: Mifflin-St Jeor + #1 24G Diet',
          { x: 46, y: yv - botH + 16, size: 6.6, font: helveticaBold, color: tealAccent }
        );
      }

      // Bottom-Right: Weekly DNA Exercise Prescription (#6)
      const exBp = overview24g.exerciseBlueprint24g || {};
      visPage.drawRectangle({
        x: rightX, y: yv - botH, width: rightW, height: botH,
        color: white, borderColor: cardBorder, borderWidth: 0.9
      });
      visPage.drawRectangle({ x: rightX, y: yv - 4, width: rightW, height: 4, color: tealAccent });
      visPage.drawText(
        isEs
          ? `PRESCRIPCIÓN SEMANAL DE EJERCICIO (${exBp.efficacyScore ?? 72}%)`
          : `WEEKLY DNA EXERCISE PRESCRIPTION (${exBp.efficacyScore ?? 72}%)`,
        { x: rightX + 10, y: yv - 18, size: 7.8, font: helveticaBold, color: tealAccent }
      );
      visPage.drawText(
        fitSingleLineByWord(String((isEs ? exBp.headlineEs : exBp.headline) || ''), helveticaBold, 7.1, rightW - 20),
        { x: rightX + 10, y: yv - 31, size: 7.1, font: helveticaBold, color: navyPrimary }
      );
      let ey = yv - 47;
      (exBp.pillars || []).slice(0, 3).forEach((pl, pIdx) => {
        visPage.drawText(
          fitSingleLineByWord(`${pIdx + 1}. ${String((isEs ? pl.titleEs : pl.title) || '')}`, helveticaBold, 6.9, rightW - 20),
          { x: rightX + 10, y: ey, size: 6.9, font: helveticaBold, color: darkSlate }
        );
        drawWrappedBlock(visPage, String((isEs ? pl.detailEs : pl.detail) || ''), {
          x: rightX + 18, y: ey - 10, size: 6.2, font: helvetica, color: mutedSlate,
          maxWidth: rightW - 28, lineHeight: 8.4, maxLines: 2
        });
        ey -= 33;
      });

      // Mini 7-day strip inside Exercise Card
      const wkDays = exBp.weeklySchedule || [];
      const wdW = (rightW - 20 - 6 * 3) / 7;
      const wdY = yv - botH + 10;
      wkDays.slice(0, 7).forEach((wd, wIdx) => {
        const wx = rightX + 10 + wIdx * (wdW + 3);
        visPage.drawRectangle({ x: wx, y: wdY, width: wdW, height: 28, color: lightBg, borderColor: cardBorder, borderWidth: 0.6 });
        visPage.drawText(String((isEs ? wd.dayEs : wd.day) || ''), { x: wx + 4, y: wdY + 17, size: 6.2, font: helveticaBold, color: mutedSlate });
        visPage.drawText(fitSingleLineByWord(String((isEs ? wd.focusEs : wd.focus) || ''), helveticaBold, 5.5, wdW - 6), { x: wx + 3, y: wdY + 6, size: 5.5, font: helveticaBold, color: navyPrimary });
      });

      visPage.drawText(
        isEs
          ? 'Página 5 de 16 · Radar Metabólico, 10 Micronutrientes y Prescripción de Ejercicio · Atlas Health Services'
          : 'Page 5 of 16 · Metabolic Radar, 10 Vitamins/Minerals & DNA Exercise Prescription · Atlas Health Services',
        { x: 36, y: 16, size: 7.0, font: helvetica, color: mutedSlate }
      );

      // =========================================================================
      // PAGE 6 OF 16: PRECISION CLINICAL ACTION GUIDE
      // #1 DNA × BLOOD LAB PANEL · #4 HABIT IMPACT BARS · #3 24H REAL-DAY TIMELINE ·
      // #5 RESTAURANT & TRAVEL GUIDE · #6 CLINICAL SAFETY RED LINES
      // =========================================================================
      const precPage = pdfDoc.addPage([595.28, 841.89]);
      const { width: prW, height: prH } = precPage.getSize();
      precPage.drawRectangle({ x: 0, y: prH - 8, width: prW, height: 8, color: navyPrimary });

      let ypr = prH - 26;
      precPage.drawText(
        isEs ? 'ATLAS HEALTH SERVICES · GUÍA CLÍNICA DE PRECISIÓN 24GENOMICS' : 'ATLAS HEALTH SERVICES · 24GENOMICS PRECISION CLINICAL GUIDE',
        { x: 36, y: ypr, size: 8.6, font: helveticaBold, color: navyPrimary }
      );
      const prBadge = isEs ? 'PÁGINA 6 DE 16 · ANALÍTICA, DÍA 24H Y SEGURIDAD' : 'PAGE 6 OF 16 · BLOOD LABS, 24H DAY & SAFETY';
      const prBadgeW = helveticaBold.widthOfTextAtSize(prBadge, 6.8) + 14;
      precPage.drawRectangle({
        x: prW - 36 - prBadgeW, y: ypr - 3, width: prBadgeW, height: 16,
        color: googleBlueBg, borderColor: googleBlueBorder, borderWidth: 0.9
      });
      precPage.drawText(prBadge, {
        x: prW - 36 - prBadgeW + 7, y: ypr + 2, size: 6.8, font: helveticaBold, color: googleBlue
      });

      ypr -= 18;
      precPage.drawText(
        isEs ? 'ANALÍTICA RECOMENDADA, IMPACTO DE HÁBITOS, DÍA 24H, RESTAURANTES Y LÍNEAS ROJAS' : 'DNA × BLOOD LABS, HABIT IMPACT, ONE REAL DAY (24H), DINING OUT & SAFETY RED LINES',
        { x: 36, y: ypr, size: 10.6, font: helveticaBold, color: darkSlate }
      );
      ypr -= 10;
      precPage.drawLine({ start: { x: 36, y: ypr }, end: { x: prW - 36, y: ypr }, thickness: 0.8, color: cardBorder });
      ypr -= 12;

      // SECTION 1: DNA × RECOMMENDED BLOOD BIOMARKERS TABLE (#1)
      precPage.drawText(
        isEs ? '1. ANALÍTICA DE SANGRE RECOMENDADA POR TU ADN 24GENOMICS (ADN = PREDISPOSICIÓN · SANGRE = ESTADO REAL)' : '1. RECOMMENDED BLOOD BIOMARKER PANEL BY YOUR 24GENOMICS DNA (DNA = PREDISPOSITION · BLOOD = CURRENT STATE)',
        { x: 36, y: ypr, size: 7.4, font: helveticaBold, color: navyPrimary }
      );
      ypr -= 10;

      const labTests = overview24g.recommendedBloodTests24g || [];
      const labTableW = prW - 72;
      precPage.drawRectangle({ x: 36, y: ypr - 15, width: labTableW, height: 15, color: navyPrimary });
      precPage.drawText(isEs ? 'Biomarcador' : 'Biomarker', { x: 42, y: ypr - 10.5, size: 6.4, font: helveticaBold, color: white });
      precPage.drawText(isEs ? 'Óptimo' : 'Optimal', { x: 170, y: ypr - 10.5, size: 6.4, font: helveticaBold, color: white });
      precPage.drawText(isEs ? 'Gen 24G' : '24G Trigger', { x: 234, y: ypr - 10.5, size: 6.4, font: helveticaBold, color: white });
      precPage.drawText(isEs ? 'Por qué pedirlo a tu médico' : 'Why check with your physician', { x: 322, y: ypr - 10.5, size: 6.4, font: helveticaBold, color: white });
      precPage.drawText(isEs ? 'Tu Valor' : 'Your Lab', { x: prW - 82, y: ypr - 10.5, size: 6.4, font: helveticaBold, color: white });
      ypr -= 15;

      labTests.slice(0, 5).forEach((lt, idx) => {
        const rh = 24;
        precPage.drawRectangle({ x: 36, y: ypr - rh, width: labTableW, height: rh, color: idx % 2 === 0 ? lightBg : white, borderColor: cardBorder, borderWidth: 0.6 });
        drawWrappedBlock(precPage, String((isEs ? lt.nameEs : lt.name) || ''), {
          x: 42, y: ypr - 10, size: 6.3, font: helveticaBold, color: darkSlate, maxWidth: 122, lineHeight: 7.8, maxLines: 2
        });
        precPage.drawText(fitSingleLineByWord(String(lt.optimalRange || ''), helveticaBold, 6.2, 60), { x: 170, y: ypr - 13, size: 6.2, font: helveticaBold, color: gcpGreen });
        precPage.drawText(fitSingleLineByWord(String(lt.geneTrigger || ''), helvetica, 5.9, 82), { x: 234, y: ypr - 13, size: 5.9, font: helvetica, color: mutedSlate });
        drawWrappedBlock(precPage, String((isEs ? lt.whyEs : lt.why) || ''), {
          x: 322, y: ypr - 10, size: 5.9, font: helvetica, color: darkSlate, maxWidth: prW - 84 - 328, lineHeight: 7.6, maxLines: 2
        });
        precPage.drawRectangle({ x: prW - 84, y: ypr - rh + 5, width: 42, height: 13, color: white, borderColor: cardBorder, borderWidth: 0.6 });
        ypr -= rh;
      });

      ypr -= 12;

      // SECTION 2: HABIT IMPACT COMPARISON BAR (#4: DNA BASELINE vs ACTIVE PROTOCOL)
      const hMod = overview24g.habitRiskReductionModel24g || {};
      const simH = 58;
      precPage.drawRectangle({ x: 36, y: ypr - simH, width: labTableW, height: simH, color: gcpGreenBg, borderColor: gcpGreenBorder, borderWidth: 0.8 });
      precPage.drawText(
        isEs
          ? '2. TU ADN NO ES TU DESTINO · RIESGO DE REBOTE SIN PLAN VS. CON TU PROTOCOLO ACTIVO 24GENOMICS'
          : '2. YOUR HABITS OVERRIDE GENETICS · REBOUND RISK (DNA ALONE VS. ACTIVE 24GENOMICS PROTOCOL)',
        { x: 44, y: ypr - 13, size: 7.4, font: helveticaBold, color: gcpGreen }
      );
      const baseRisk = hMod.geneticBaselineRiskPct ?? 65;
      const effRisk = hMod.fullProtocolEffectiveRiskPct ?? 26;
      const bBarW = 240;
      // Bar 1: DNA Alone
      precPage.drawText(isEs ? `Solo ADN (sin plan): ${baseRisk}%` : `DNA Baseline (no plan): ${baseRisk}%`, { x: 44, y: ypr - 30, size: 6.8, font: helveticaBold, color: redText });
      precPage.drawRectangle({ x: 178, y: ypr - 32, width: bBarW, height: 8, color: white, borderColor: cardBorder, borderWidth: 0.5 });
      precPage.drawRectangle({ x: 178, y: ypr - 32, width: Math.max(8, (bBarW * baseRisk) / 100), height: 8, color: gcpRed });
      // Bar 2: Active Protocol
      precPage.drawText(isEs ? `Con tu protocolo activo: ~${effRisk}%` : `With active 4-habit plan: ~${effRisk}%`, { x: 44, y: ypr - 46, size: 6.8, font: helveticaBold, color: gcpGreen });
      precPage.drawRectangle({ x: 178, y: ypr - 48, width: bBarW, height: 8, color: white, borderColor: cardBorder, borderWidth: 0.5 });
      precPage.drawRectangle({ x: 178, y: ypr - 48, width: Math.max(8, (bBarW * effRisk) / 100), height: 8, color: gcpGreen });
      precPage.drawText(
        isEs ? `-${Math.max(0, baseRisk - effRisk)} pts\nprotección` : `-${Math.max(0, baseRisk - effRisk)} pts\nreduction`,
        { x: 432, y: ypr - 34, size: 8.6, font: helveticaBold, color: gcpGreen, lineHeight: 9.5 }
      );
      ypr -= (simH + 12);

      // SECTION 3: ONE REAL DAY IN YOUR LIFE — 24H INTEGRATED TIMELINE (#3)
      precPage.drawText(
        isEs ? '3. UN DÍA REAL EN TU VIDA · CÓMO ENCAJAR COMIDAS, SUPLEMENTOS, CAFÉ, EJERCICIO Y AYUNO (24H)' : '3. ONE REAL DAY IN YOUR LIFE · INTEGRATED 24-HOUR CHRONOBIOLOGY TIMELINE',
        { x: 36, y: ypr, size: 7.6, font: helveticaBold, color: navyPrimary }
      );
      ypr -= 10;

      const daySlots = overview24g.dailyMasterTimeline24g || [];
      daySlots.slice(0, 7).forEach((sl, idx) => {
        const sH = 22;
        precPage.drawRectangle({ x: 36, y: ypr - sH, width: labTableW, height: sH, color: idx % 2 === 0 ? lightBg : white, borderColor: cardBorder, borderWidth: 0.5 });
        precPage.drawRectangle({ x: 36, y: ypr - sH, width: 38, height: sH, color: rgb(240 / 255, 253 / 255, 250 / 255) });
        precPage.drawText(sl.timeLabel, { x: 43, y: ypr - 13, size: 6.8, font: helveticaBold, color: tealAccent });
        drawWrappedBlock(precPage, String((isEs ? sl.titleEs : sl.title) || ''), {
          x: 80, y: ypr - 9.5, size: 6.5, font: helveticaBold, color: navyPrimary, maxWidth: 168, lineHeight: 7.8, maxLines: 2
        });
        drawWrappedBlock(precPage, String((isEs ? sl.detailEs : sl.detail) || ''), {
          x: 254, y: ypr - 9.5, size: 5.9, font: helvetica, color: darkSlate, maxWidth: prW - 36 - 260, lineHeight: 7.6, maxLines: 2
        });
        ypr -= sH;
      });
      ypr -= 10;

      // SECTION 4 (BOTTOM LEFT): DINING OUT & TRAVEL (#5) + SECTION 5 (BOTTOM RIGHT): CLINICAL SAFETY RED LINES (#6)
      const b6H = 204;
      const half6W = (labTableW - 10) / 2;
      const right6X = 36 + half6W + 10;

      // Left: Restaurant & Travel Guide
      const din = overview24g.diningOutGuide24g || {};
      precPage.drawRectangle({ x: 36, y: ypr - b6H, width: half6W, height: b6H, color: white, borderColor: cardBorder, borderWidth: 0.8 });
      precPage.drawRectangle({ x: 36, y: ypr - 4, width: half6W, height: 4, color: tealAccent });
      precPage.drawText(
        isEs ? '4. GUÍA DE RESTAURANTES Y VIAJES (TU ADN)' : '4. PERSONALIZED RESTAURANT & TRAVEL GUIDE',
        { x: 44, y: ypr - 16, size: 7.4, font: helveticaBold, color: tealAccent }
      );
      let dy6 = ypr - 30;
      (din.waiterRules || []).slice(0, 4).forEach((w, i) => {
        precPage.drawText(`${i + 1}. [${w.tag}]`, { x: 44, y: dy6, size: 6.3, font: helveticaBold, color: navyPrimary });
        drawWrappedBlock(precPage, String((isEs ? w.ruleEs : w.rule) || ''), {
          x: 44, y: dy6 - 8.5, size: 6.0, font: helvetica, color: darkSlate, maxWidth: half6W - 16, lineHeight: 7.8, maxLines: 2
        });
        dy6 -= 29;
      });
      if (din.safeOrderFormula) {
        precPage.drawRectangle({ x: 44, y: ypr - b6H + 7, width: half6W - 16, height: 44, color: rgb(240 / 255, 253 / 255, 250 / 255), borderColor: tealAccent, borderWidth: 0.6 });
        precPage.drawText(isEs ? 'PEDIDO SEGURO UNIVERSAL:' : 'UNIVERSAL SAFE ORDER:', { x: 50, y: ypr - b6H + 40, size: 6.1, font: helveticaBold, color: tealAccent });
        precPage.drawText(fitSingleLineByWord(`1) ${String(isEs ? din.safeOrderFormula.starterEs : din.safeOrderFormula.starter || '')}`, helvetica, 5.7, half6W - 28), { x: 50, y: ypr - b6H + 30, size: 5.7, font: helvetica, color: darkSlate });
        precPage.drawText(fitSingleLineByWord(`2) ${String(isEs ? din.safeOrderFormula.mainEs : din.safeOrderFormula.main || '')}`, helvetica, 5.7, half6W - 28), { x: 50, y: ypr - b6H + 21, size: 5.7, font: helvetica, color: darkSlate });
        precPage.drawText(fitSingleLineByWord(`3) ${String(isEs ? din.safeOrderFormula.drinkEs : din.safeOrderFormula.drink || '')}`, helvetica, 5.7, half6W - 28), { x: 50, y: ypr - b6H + 12, size: 5.7, font: helvetica, color: darkSlate });
      }

      // Right: Clinical Safety Red Lines
      const redL = overview24g.clinicalSafetyRedLines24g || [];
      precPage.drawRectangle({ x: right6X, y: ypr - b6H, width: half6W, height: b6H, color: redBg, borderColor: redBorder, borderWidth: 0.8 });
      precPage.drawRectangle({ x: right6X, y: ypr - 4, width: half6W, height: 4, color: gcpRed });
      precPage.drawText(
        isEs ? '5. LÍNEAS ROJAS DE SEGURIDAD (QUÉ NO HACER)' : '5. CLINICAL SAFETY RED LINES (WHAT NEVER TO DO)',
        { x: right6X + 8, y: ypr - 16, size: 7.4, font: helveticaBold, color: redText }
      );
      let ry6 = ypr - 31;
      redL.slice(0, 4).forEach((rl, i) => {
        precPage.drawRectangle({ x: right6X + 8, y: ry6 - 32, width: half6W - 16, height: 39, color: white, borderColor: redBorder, borderWidth: 0.6 });
        precPage.drawText(
          fitSingleLineByWord(`${i + 1}. ${String((isEs ? rl.titleEs : rl.title) || '')}`, helveticaBold, 6.4, half6W - 26),
          { x: right6X + 13, y: ry6 - 4, size: 6.4, font: helveticaBold, color: redText }
        );
        drawWrappedBlock(precPage, String((isEs ? rl.detailEs : rl.detail) || ''), {
          x: right6X + 13, y: ry6 - 13.5, size: 5.9, font: helvetica, color: darkSlate, maxWidth: half6W - 26, lineHeight: 7.8, maxLines: 2
        });
        ry6 -= 42;
      });

      precPage.drawText(
        isEs
          ? 'Página 6 de 16 · Analítica Recomendada, Día 24h, Restaurantes y Líneas Rojas · Atlas Health Services'
          : 'Page 6 of 16 · DNA × Blood Labs, 24h Master Day, Dining Out & Clinical Red Lines · Atlas Health Services',
        { x: 36, y: 16, size: 7.0, font: helvetica, color: mutedSlate }
      );
    }

    // =========================================================================
    // PAGE 3: YOUR DNA IN PLAIN ENGLISH + VISUAL PLATE & 24H RHYTHM BLUEPRINT
    // =========================================================================
    const dnaPage = pdfDoc.addPage([595.28, 841.89]); // A4 Standard
    const { width: dW, height: dH } = dnaPage.getSize();

    dnaPage.drawRectangle({ x: 0, y: dH - 8, width: dW, height: 8, color: tealAccent });
    let yd = dH - 28;

    dnaPage.drawText('ATLAS HEALTH SERVICES · PRECISION NUTRITION PLATFORM', {
      x: 36, y: yd, size: 9.0, font: helveticaBold, color: navyPrimary
    });
    const badgeDna = isEs ? 'PÁGINA 7 DE 16 · CLAVES ADN Y GUÍA VISUAL' : 'PAGE 7 OF 16 · DNA INSIGHTS & VISUAL BLUEPRINT';
    const badgeDnaW = helveticaBold.widthOfTextAtSize(badgeDna, 7.2) + 16;
    dnaPage.drawRectangle({
      x: dW - 36 - badgeDnaW, y: yd - 4, width: badgeDnaW, height: 18,
      color: rgb(240 / 255, 253 / 255, 250 / 255), borderColor: tealAccent, borderWidth: 1.0
    });
    dnaPage.drawText(badgeDna, {
      x: dW - 36 - badgeDnaW + 8, y: yd + 1, size: 7.2, font: helveticaBold, color: tealAccent
    });

    yd -= 20;
    dnaPage.drawText(
      isEs ? 'TU ADN EN LENGUAJE CLARO Y GUÍA DIARIA DEL PLATO' : 'YOUR DNA IN PLAIN ENGLISH & DAILY PLATE BLUEPRINT',
      { x: 36, y: yd, size: 14.2, font: helveticaBold, color: darkSlate }
    );
    yd -= 14;
    dnaPage.drawText(
      isEs
        ? '4 prioridades personalizadas de tu panel 24Genomics, regla del plato 1-2-3 y ritmo circadiano de 24 horas'
        : '4 personalized 24Genomics takeaways, your 1-2-3 plate sequencing visual, and 24-hour circadian rhythm',
      { x: 36, y: yd, size: 8.6, font: helvetica, color: mutedSlate }
    );
    yd -= 12;
    dnaPage.drawLine({ start: { x: 36, y: yd }, end: { x: dW - 36, y: yd }, thickness: 1.0, color: cardBorder });

    yd -= 15;
    dnaPage.drawText(`${isEs ? 'PACIENTE' : 'PATIENT'}: ${resolvedPatient || patientName}   |   ${isEs ? 'MUESTRA' : 'SPECIMEN ID'}: ${sampleId}   |   24Genomics Nutrition 2.0`, {
      x: 36, y: yd, size: 8.0, font: helveticaBold, color: tealAccent
    });
    yd -= 10;
    dnaPage.drawLine({ start: { x: 36, y: yd }, end: { x: dW - 36, y: yd }, thickness: 0.8, color: cardBorder });

    // SECTION 1: 4 DYNAMIC PLAIN-LANGUAGE FINDINGS FROM PATIENT'S ACTUAL 24GENOMICS AXES (ZERO HARDCODED HOSSAM COPY)
    yd -= 20;
    dnaPage.drawText(
      isEs ? '1. TU PERFIL GENÉTICO EN LENGUAJE CLARO (RESUMEN DINÁMICO 24GENOMICS)' : '1. YOUR GENETIC PROFILE IN PLAIN ENGLISH (DYNAMIC 24GENOMICS SUMMARY)',
      { x: 36, y: yd, size: 10.2, font: helveticaBold, color: navyPrimary }
    );
    yd -= 12;

    const dynAxes = plan.fiveClinicalAxes || [];
    const ax1 = dynAxes[0] || {};
    const ax2 = dynAxes[1] || {};
    const ax3 = dynAxes[2] || {};
    const ax4 = dynAxes[3] || {};
    const plainFindings = [
      {
        badge: isNutritionist ? `24G · ${ax1.keyGenes || 'MC4R / FTO'}` : isEs ? 'APETITO Y SACIEDAD' : 'APPETITE & SATIETY',
        title: isEs ? (ax1.titleEs || 'Control del Apetito y Saciedad') : (ax1.titleEn || 'Appetite & Fullness Signal'),
        accent: googleBlue,
        action: isEs
          ? `${ax1.clinicalFindingEs || ''} ${ax1.proteinTargetEs || ''}`.trim()
          : `${ax1.clinicalFindingEn || ''} ${ax1.proteinTargetEn || ''}`.trim()
      },
      {
        badge: isNutritionist ? `24G · ${ax2.keyGenes || 'MTHFR'}` : isEs ? 'VITAMINAS ACTIVAS' : 'ACTIVE VITAMINS',
        title: isEs ? (ax2.titleEs || 'Vitaminas Activas y Vitalidad') : (ax2.titleEn || 'Active Vitamins & Vitality'),
        accent: tealAccent,
        action: isEs
          ? (ax2.clinicalFindingEs || ax2.foodPrescriptionEs || '')
          : (ax2.clinicalFindingEn || ax2.foodPrescriptionEn || '')
      },
      {
        badge: isNutritionist ? `24G · ${ax3.keyGenes || 'IRS1 / FTO'}` : isEs ? 'ENERGÍA ESTABLE' : 'STEADY ENERGY',
        title: isEs ? (ax3.titleEs || 'Azúcar y Energía Estable') : (ax3.titleEn || 'Steady Sugar & Energy'),
        accent: gcpGreen,
        action: isEs
          ? `${ax3.clinicalFindingEs || ''} ${ax3.plateSequencingRuleEs || ''}`.trim()
          : `${ax3.clinicalFindingEn || ''} ${ax3.plateSequencingRuleEn || ''}`.trim()
      },
      {
        badge: isNutritionist ? `24G · ${ax4.keyGenes || 'ZPR1 / GC'}` : isEs ? 'SEGURIDAD Y VITAMINAS' : 'VITAMIN SAFETY',
        title: isEs ? (ax4.titleEs || 'Vitamina E Natural y Vitamina D') : (ax4.titleEn || 'Vitamin E Safety & Vitamin D'),
        accent: gcpAmber,
        action: isEs
          ? (ax4.criticalToxicityAlertEs || ax4.vitaminDStrategyEs || '')
          : (ax4.criticalToxicityAlertEn || ax4.vitaminDStrategyEn || '')
      }
    ];

    const boxW = (dW - 72 - 16) / 2;
    const boxH = 104;
    plainFindings.forEach((f, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bX = 36 + col * (boxW + 16);
      const bY = yd - (row * (boxH + 12)) - boxH;

      dnaPage.drawRectangle({
        x: bX, y: bY, width: boxW, height: boxH,
        color: white, borderColor: cardBorder, borderWidth: 1.0
      });
      dnaPage.drawRectangle({ x: bX, y: bY, width: 4, height: boxH, color: f.accent });

      const bW = helveticaBold.widthOfTextAtSize(f.badge, 6.4) + 12;
      dnaPage.drawRectangle({
        x: bX + 12, y: bY + boxH - 22, width: bW, height: 14,
        color: lightBg, borderColor: f.accent, borderWidth: 0.8
      });
      dnaPage.drawText(f.badge, {
        x: bX + 18, y: bY + boxH - 18, size: 6.4, font: helveticaBold, color: f.accent
      });

      dnaPage.drawText(f.title, {
        x: bX + 12, y: bY + boxH - 39, size: 9.4, font: helveticaBold, color: navyPrimary
      });

      drawWrappedBlock(dnaPage, f.action, {
        x: bX + 12, y: bY + boxH - 54, size: 8.2, font: helvetica, color: darkSlate,
        maxWidth: boxW - 24, lineHeight: 11.4, maxLines: 4
      });
    });

    yd -= (2 * boxH + 12 + 24);

    // SECTION 2: THE 1-2-3 PLATE SEQUENCING INFOGRAPHIC (SPACIOUS)
    dnaPage.drawText(
      isEs ? '2. REGLA DEL PLATO 1-2-3 (COME EN ESTE ORDEN EXACTO)' : '2. THE 1-2-3 PLATE ORDER (EAT IN THIS EXACT SEQUENCE)',
      { x: 36, y: yd, size: 10.5, font: helveticaBold, color: navyPrimary }
    );
    yd -= 12;

    const barTotalW = dW - 72;
    const plateSteps = isEs
      ? [
          { num: '1', pct: '50%', label: 'Verduras y Fibra', sub: 'Tapiza el estómago y frena la absorción de glucosa hasta un 45%.', bg: rgb(220 / 255, 252 / 255, 231 / 255), fg: rgb(22 / 255, 101 / 255, 52 / 255) },
          { num: '2', pct: '30%', label: 'Proteína y AOVE', sub: 'Activa hormonas de saciedad para mantenerte saciado 5 horas.', bg: rgb(219 / 255, 234 / 255, 254 / 255), fg: navyPrimary },
          { num: '3', pct: '20%', label: 'Carbos al Final', sub: 'Un puño pequeño de quinoa, mijo, lentejas o basmati enfriado.', bg: rgb(254 / 255, 243 / 255, 199 / 255), fg: rgb(146 / 255, 64 / 255, 14 / 255) },
        ]
      : [
          { num: '1', pct: '50%', label: 'Greens & Fiber First', sub: 'Coats stomach & slows glucose absorption by up to 45%.', bg: rgb(220 / 255, 252 / 255, 231 / 255), fg: rgb(22 / 255, 101 / 255, 52 / 255) },
          { num: '2', pct: '30%', label: 'Clean Protein & EVOO', sub: 'Triggers satiety hormones so you stay full for 5 hours.', bg: rgb(219 / 255, 234 / 255, 254 / 255), fg: navyPrimary },
          { num: '3', pct: '20%', label: 'Ancient Carbs Last', sub: 'Small fist of millet, quinoa, lentils or cooled basmati.', bg: rgb(254 / 255, 243 / 255, 199 / 255), fg: rgb(146 / 255, 64 / 255, 14 / 255) },
        ];
    const pStepW = (barTotalW - 24) / 3;
    const pStepH = 88;
    plateSteps.forEach((st, idx) => {
      const sx = 36 + idx * (pStepW + 12);
      dnaPage.drawRectangle({ x: sx, y: yd - pStepH, width: pStepW, height: pStepH, color: st.bg, borderColor: st.fg, borderWidth: 1.0 });
      dnaPage.drawCircle({ x: sx + 20, y: yd - 20, size: 11, color: st.fg });
      dnaPage.drawText(st.num, { x: sx + 17, y: yd - 23.5, size: 10.0, font: helveticaBold, color: white });
      dnaPage.drawText(`${st.pct} · ${st.label}`, { x: sx + 36, y: yd - 23, size: 8.2, font: helveticaBold, color: st.fg });
      drawWrappedBlock(dnaPage, st.sub, {
        x: sx + 12, y: yd - 44, size: 7.8, font: helvetica, color: darkSlate, maxWidth: pStepW - 24, lineHeight: 10.6, maxLines: 3
      });
      if (idx < 2) {
        dnaPage.drawText('->', { x: sx + pStepW + 2, y: yd - 44, size: 10, font: helveticaBold, color: navyPrimary });
      }
    });
    yd -= (pStepH + 26);

    // SECTION 3: 24-HOUR VISUAL ROUTINE TIMELINE & 3 GOLDEN KITCHEN RULES
    dnaPage.drawText(
      isEs ? '3. LÍNEA DE RITMO DIARIO DE 24 HORAS' : '3. 24-HOUR DAILY RHYTHM TIMELINE',
      { x: 36, y: yd, size: 10.5, font: helveticaBold, color: navyPrimary }
    );
    yd -= 28;
    dnaPage.drawLine({ start: { x: 56, y: yd }, end: { x: dW - 56, y: yd }, thickness: 2.4, color: cardBorder });
    const timelineNodes = isEs
      ? [
          { time: '07:00', label: 'Agua + Probiótico', color: tealAccent },
          { time: '08:30', label: 'Desayuno Salado', color: googleBlue },
          { time: '12:00', label: 'Tope Cafeína', color: rgb(217 / 255, 119 / 255, 6 / 255) },
          { time: '13:30', label: 'Almuerzo 1-2-3', color: navyPrimary },
          { time: '19:30', label: 'Cena Ligera', color: rgb(22 / 255, 163 / 255, 74 / 255) },
          { time: '22:00', label: 'Ayuno 12h', color: rgb(100 / 255, 116 / 255, 139 / 255) },
        ]
      : [
          { time: '07:00', label: 'Water + Probiotic', color: tealAccent },
          { time: '08:30', label: 'Savory Breakfast', color: googleBlue },
          { time: '12:00', label: 'Caffeine Cutoff', color: rgb(217 / 255, 119 / 255, 6 / 255) },
          { time: '13:30', label: '1-2-3 Main Meal', color: navyPrimary },
          { time: '19:30', label: 'Light Dinner', color: rgb(22 / 255, 163 / 255, 74 / 255) },
          { time: '22:00', label: '12h Night Rest', color: rgb(100 / 255, 116 / 255, 139 / 255) },
        ];
    const nodeSpan = (dW - 112) / (timelineNodes.length - 1);
    timelineNodes.forEach((nd, idx) => {
      const nx = 56 + idx * nodeSpan;
      dnaPage.drawCircle({ x: nx, y: yd, size: 6.5, color: nd.color });
      dnaPage.drawText(nd.time, { x: nx - 14, y: yd + 12, size: 8.0, font: helveticaBold, color: nd.color });
      dnaPage.drawText(nd.label, { x: nx - 28, y: yd - 16, size: 7.3, font: helvetica, color: darkSlate });
    });

    yd -= 42;
    const kH = 66;
    dnaPage.drawRectangle({
      x: 36, y: yd - kH, width: dW - 72, height: kH,
      color: lightBg, borderColor: cardBorder, borderWidth: 1.0
    });
    dnaPage.drawText(
      isEs ? '3 REGLAS DE ORO EN COCINA PARA EL ÉXITO DIARIO:' : '3 GOLDEN KITCHEN RULES FOR DAILY MEAL SUCCESS:',
      { x: 48, y: yd - 18, size: 8.8, font: helveticaBold, color: navyPrimary }
    );
    const kitchenReminders = isEs
      ? '1. Hidratación: Bebe 2,5 L de agua al día entre comidas  ·  2. Corte de Cafeína: Cero cafeína a partir de las 12:00\n3. Reposo Nocturno: Mantén 12 horas de ayuno metabólico entre la cena (19:30) y el desayuno (07:30-08:30).'
      : '1. Hydration: Drink 2.5L water daily between meals  ·  2. Caffeine Cutoff: Strict zero caffeine past 12:00 PM\n3. Overnight Rest: Maintain a 12-hour metabolic rest between dinner (19:30) and breakfast (07:30-08:30).';
    drawWrappedBlock(dnaPage, kitchenReminders, {
      x: 48, y: yd - 33, size: 8.2, font: helvetica, color: darkSlate, maxWidth: dW - 96, lineHeight: 12.0, maxLines: 2
    });

    dnaPage.drawText(
      isEs
        ? 'Página 7 de 16 · Tu ADN en Lenguaje Claro y Guía Diaria del Plato · Atlas Health Services'
        : 'Page 7 of 16 · Your DNA in Plain English & Daily Blueprint · Atlas Health Services',
      { x: 36, y: 18, size: 7.0, font: helvetica, color: mutedSlate }
    );

    // =========================================================================
    // PAGE 4: 24GENOMICS DIET EFFECTIVENESS (%) & WEIGHT REBOUND RISK (%)
    // =========================================================================
    const dietPage = pdfDoc.addPage([595.28, 841.89]); // A4 Standard
    const { width: drW, height: drH } = dietPage.getSize();
    const dietProfile = plan.dietEffectivenessProfile || evaluate24gDietEffectiveness(plan.genotypesEvaluated || {});
    const reboundProfile = plan.weightReboundProfile || evaluate24gWeightReboundRisk(plan.genotypesEvaluated || {});

    const resolvePdfTierColors = (tier) => {
      if (tier === 'positive' || tier === 'low') {
        return { fg: gcpGreen, bg: gcpGreenBg, border: gcpGreenBorder };
      }
      if (tier === 'medium_positive' || tier === 'medium_low') {
        return { fg: tealAccent, bg: rgb(240 / 255, 253 / 255, 250 / 255), border: rgb(153 / 255, 246 / 255, 228 / 255) };
      }
      if (tier === 'medium_negative' || tier === 'medium_high') {
        return { fg: gcpAmber, bg: gcpAmberBg, border: gcpAmberBorder };
      }
      return { fg: gcpRed, bg: gcpRedBg, border: gcpRedBorder };
    };

    dietPage.drawRectangle({ x: 0, y: drH - 8, width: drW, height: 8, color: tealAccent });
    let ydr = drH - 28;

    dietPage.drawText('ATLAS HEALTH SERVICES · PRECISION NUTRITION PLATFORM', {
      x: 36, y: ydr, size: 9.0, font: helveticaBold, color: navyPrimary
    });
    const badgeDiet = isEs ? 'PÁGINA 8 DE 16 · 5 DIETAS Y EFECTO REBOTE' : 'PAGE 8 OF 16 · 5-DIET EFFICACY & WEIGHT REBOUND';
    const badgeDietW = helveticaBold.widthOfTextAtSize(badgeDiet, 7.2) + 16;
    dietPage.drawRectangle({
      x: drW - 36 - badgeDietW, y: ydr - 4, width: badgeDietW, height: 18,
      color: rgb(240 / 255, 253 / 255, 250 / 255), borderColor: tealAccent, borderWidth: 1.0
    });
    dietPage.drawText(badgeDiet, {
      x: drW - 36 - badgeDietW + 8, y: ydr + 1, size: 7.2, font: helveticaBold, color: tealAccent
    });

    ydr -= 20;
    dietPage.drawText(
      isEs ? 'EFICACIA DE DIETAS (%) Y PERFIL DE EFECTO REBOTE' : 'DIET EFFECTIVENESS (%) & WEIGHT REBOUND PROFILE',
      { x: 36, y: ydr, size: 14.2, font: helveticaBold, color: darkSlate }
    );
    ydr -= 14;
    dietPage.drawText(
      isEs
        ? 'Respuesta genética personalizada a 5 estrategias nutricionales y riesgo de rebote ponderal (100% 24Genomics)'
        : 'Personalized macronutrient response scores across 5 strategies and post-diet regain risk from your 24Genomics DNA panel',
      { x: 36, y: ydr, size: 8.4, font: helvetica, color: mutedSlate }
    );
    ydr -= 12;
    dietPage.drawLine({ start: { x: 36, y: ydr }, end: { x: drW - 36, y: ydr }, thickness: 1.0, color: cardBorder });

    ydr -= 15;
    dietPage.drawText(`${isEs ? 'PACIENTE' : 'PATIENT'}: ${resolvedPatient || patientName}   |   ${isEs ? 'MUESTRA' : 'SPECIMEN ID'}: ${sampleId}   |   PANEL: 24Genomics Nutrition 2.0`, {
      x: 36, y: ydr, size: 8.0, font: helveticaBold, color: tealAccent
    });
    ydr -= 10;
    dietPage.drawLine({ start: { x: 36, y: ydr }, end: { x: drW - 36, y: ydr }, thickness: 0.8, color: cardBorder });

    // SECTION 1: RECOMMENDED NUTRITIONAL PLAN BANNER
    ydr -= 18;
    dietPage.drawText(
      isEs ? '1. ESTRATEGIA NUTRICIONAL RECOMENDADA (MEJOR AJUSTE GENÉTICO)' : '1. RECOMMENDED NUTRITIONAL STRATEGY (DNA BEST FIT)',
      { x: 36, y: ydr, size: 10.2, font: helveticaBold, color: navyPrimary }
    );
    ydr -= 10;

    const recPlan = dietProfile?.recommendedDiet;
    const bannerH = 72;
    dietPage.drawRectangle({
      x: 36, y: ydr - bannerH, width: drW - 72, height: bannerH,
      color: gcpGreenBg, borderColor: gcpGreenBorder, borderWidth: 1.0
    });
    dietPage.drawRectangle({ x: 36, y: ydr - bannerH, width: 4, height: bannerH, color: gcpGreen });
    dietPage.drawText(
      isEs ? 'PLAN NUTRICIONAL MÁS EFICAZ PARA TU GENOTIPO 24GENOMICS:' : 'MOST EFFECTIVE DIET PLAN FOR YOUR GENOTYPE:',
      { x: 48, y: ydr - 15, size: 7.4, font: helveticaBold, color: gcpGreen }
    );
    dietPage.drawText(
      String((isEs ? recPlan?.headlineEs : recPlan?.headline) || recPlan?.headline || 'Mediterranean & Balanced Glycemic Control'),
      { x: 48, y: ydr - 30, size: 11.0, font: helveticaBold, color: navyPrimary }
    );
    drawWrappedBlock(
      dietPage,
      isEs
        ? (isNutritionist ? (recPlan?.rationaleClinicalEs || recPlan?.rationaleClinical || '') : (recPlan?.rationalePatientEs || recPlan?.rationalePatient || ''))
        : (isNutritionist ? (recPlan?.rationaleClinical || '') : (recPlan?.rationalePatient || '')),
      { x: 48, y: ydr - 45, size: 8.0, font: helvetica, color: darkSlate, maxWidth: drW - 96, lineHeight: 11.0, maxLines: 2 }
    );
    ydr -= (bannerH + 20);

    // SECTION 2: 5-CARD DIET EFFECTIVENESS MATRIX (2 TOP + 3 BOTTOM — 100% 24GENOMICS)
    dietPage.drawText(
      isEs ? '2. COMPARATIVA DE EFICACIA DE DIETAS (5 ESTRATEGIAS · % RESPUESTA)' : '2. DIET EFFECTIVENESS COMPARISON (5 STRATEGIES · % RESPONSE)',
      { x: 36, y: ydr, size: 10.2, font: helveticaBold, color: navyPrimary }
    );
    ydr -= 10;

    const dietCards = dietProfile?.diets || [];
    const topRowDiets = dietCards.slice(0, 2);
    const botRowDiets = dietCards.slice(2, 5);
    const dCardH = 104;
    const rowGap = 9;

    const renderDietCard = (diet, cX, cY, cW, compact = false) => {
      const tCol = resolvePdfTierColors(diet.tier);
      dietPage.drawRectangle({
        x: cX, y: cY, width: cW, height: dCardH,
        color: white, borderColor: cardBorder, borderWidth: 1.0
      });
      dietPage.drawRectangle({ x: cX, y: cY + dCardH - 4, width: cW, height: 4, color: tCol.fg });

      const dTitle = isEs
        ? (compact ? (diet.shortTitleEs || diet.shortTitle) : (diet.titleEs || diet.title))
        : (compact ? diet.shortTitle : diet.title);
      dietPage.drawText(dTitle, {
        x: cX + 10, y: cY + dCardH - 19, size: compact ? 8.4 : 8.9, font: helveticaBold, color: navyPrimary
      });
      const pillTxt = String((isEs ? diet.tierLabelEs : diet.tierLabel) || diet.tierLabel).toUpperCase();
      const pillW = Math.min(compact ? 68 : 88, helveticaBold.widthOfTextAtSize(pillTxt, 5.5) + 8);
      dietPage.drawRectangle({
        x: cX + cW - 10 - pillW, y: cY + dCardH - 23, width: pillW, height: 12,
        color: tCol.bg, borderColor: tCol.border, borderWidth: 0.7
      });
      dietPage.drawText(pillTxt, {
        x: cX + cW - 10 - pillW + 4, y: cY + dCardH - 19, size: 5.5, font: helveticaBold, color: tCol.fg
      });

      dietPage.drawText(`${diet.scorePercent}%`, {
        x: cX + 10, y: cY + dCardH - 41, size: compact ? 14.5 : 15.8, font: helveticaBold, color: tCol.fg
      });
      const barX = cX + (compact ? 48 : 54);
      const barW = cW - (compact ? 58 : 64);
      const barY = cY + dCardH - 38;
      dietPage.drawRectangle({ x: barX, y: barY, width: barW, height: 7, color: lightBg, borderColor: cardBorder, borderWidth: 0.5 });
      dietPage.drawRectangle({
        x: barX, y: barY, width: Math.max(6, (barW * Math.min(100, diet.scorePercent)) / 100), height: 7,
        color: tCol.fg
      });

      const dBody = isEs
        ? (isNutritionist ? (diet.clinicalRationaleEs || diet.clinicalRationale) : (diet.patientSummaryEs || diet.patientSummary))
        : (isNutritionist ? diet.clinicalRationale : diet.patientSummary);
      drawWrappedBlock(
        dietPage,
        dBody,
        {
          x: cX + 10,
          y: cY + dCardH - 53,
          size: compact ? 7.0 : 7.5,
          font: helvetica,
          color: darkSlate,
          maxWidth: cW - 20,
          lineHeight: 9.8,
          maxLines: isNutritionist ? 3 : 4
        }
      );
      if (isNutritionist && Array.isArray(diet.markers)) {
        const markersLine = '24G: ' + diet.markers.slice(0, compact ? 3 : 4).map((m) => `${m.gene}(${m.genotype})`).join(' · ');
        dietPage.drawText(fitSingleLineByWord(markersLine, helveticaBold, 6.1, cW - 20), {
          x: cX + 10, y: cY + 8, size: 6.1, font: helveticaBold, color: mutedSlate
        });
      }
    };

    const topW = (drW - 72 - 12) / 2;
    topRowDiets.forEach((diet, idx) => {
      renderDietCard(diet, 36 + idx * (topW + 12), ydr - dCardH, topW, false);
    });
    const botCount = Math.max(1, botRowDiets.length);
    const botW = (drW - 72 - 10 * (botCount - 1)) / botCount;
    botRowDiets.forEach((diet, idx) => {
      renderDietCard(diet, 36 + idx * (botW + 10), ydr - (2 * dCardH + rowGap), botW, true);
    });

    ydr -= (2 * dCardH + rowGap + 20);

    // SECTION 3: WEIGHT REBOUND RISK & ANTI-REBOUND PROTOCOL
    dietPage.drawText(
      isEs ? '3. RIESGO DE EFECTO REBOTE Y PROTOCOLO DE MANTENIMIENTO' : '3. WEIGHT REBOUND RISK & MAINTENANCE PROTOCOL',
      { x: 36, y: ydr, size: 10.2, font: helveticaBold, color: navyPrimary }
    );
    ydr -= 10;

    const rCol = resolvePdfTierColors(reboundProfile?.tier || 'medium_high');
    const rebBoxH = 228;
    const rebLeftW = (drW - 72 - 14) * 0.46;
    const rebRightW = (drW - 72 - 14) * 0.54;
    const rebRightX = 36 + rebLeftW + 14;

    // Left Card: Rebound % + 4-Tier Scale + Drivers
    dietPage.drawRectangle({
      x: 36, y: ydr - rebBoxH, width: rebLeftW, height: rebBoxH,
      color: lightBg, borderColor: cardBorder, borderWidth: 1.0
    });
    dietPage.drawRectangle({ x: 36, y: ydr - rebBoxH, width: 4, height: rebBoxH, color: rCol.fg });

    dietPage.drawText(
      isEs ? 'RIESGO DE RECUPERACIÓN PONDERAL POST-DIETA' : 'POST-DIET WEIGHT REGAIN RISK',
      { x: 48, y: ydr - 18, size: 7.4, font: helveticaBold, color: mutedSlate }
    );
    dietPage.drawText(`${reboundProfile?.riskPercent ?? 50}%`, {
      x: 48, y: ydr - 46, size: 22.0, font: helveticaBold, color: rCol.fg
    });
    const rTierTxt = String((isEs ? reboundProfile?.tierLabelEs : reboundProfile?.tierLabel) || reboundProfile?.tierLabel || 'Elevated').toUpperCase();
    const rTierW = helveticaBold.widthOfTextAtSize(rTierTxt, 6.8) + 12;
    dietPage.drawRectangle({
      x: 112, y: ydr - 44, width: rTierW, height: 16,
      color: rCol.bg, borderColor: rCol.border, borderWidth: 0.8
    });
    dietPage.drawText(rTierTxt, {
      x: 118, y: ydr - 39, size: 6.8, font: helveticaBold, color: rCol.fg
    });

    // 4-Tier Vector Meter
    const tiersPdf = isEs
      ? [
          { key: 'low', label: 'BAJO', color: gcpGreen },
          { key: 'medium_low', label: 'MOD', color: tealAccent },
          { key: 'medium_high', label: 'ELEV', color: gcpAmber },
          { key: 'high', label: 'ALTO', color: gcpRed },
        ]
      : [
          { key: 'low', label: 'LOW', color: gcpGreen },
          { key: 'medium_low', label: 'MOD', color: tealAccent },
          { key: 'medium_high', label: 'ELEV', color: gcpAmber },
          { key: 'high', label: 'HIGH', color: gcpRed },
        ];
    const segW = (rebLeftW - 24 - 12) / 4;
    tiersPdf.forEach((sg, idx) => {
      const sX = 48 + idx * (segW + 4);
      const isAct = reboundProfile?.tier === sg.key;
      dietPage.drawRectangle({
        x: sX, y: ydr - 66, width: segW, height: isAct ? 8 : 5,
        color: isAct ? sg.color : cardBorder
      });
      dietPage.drawText(sg.label, {
        x: sX + segW / 2 - 8, y: ydr - 78, size: 6.2, font: isAct ? helveticaBold : helvetica, color: isAct ? sg.color : mutedSlate
      });
    });

    drawWrappedBlock(
      dietPage,
      isEs
        ? (isNutritionist ? (reboundProfile?.summaryClinicalEs || reboundProfile?.summaryClinical || '') : (reboundProfile?.summaryPatientEs || reboundProfile?.summaryPatient || ''))
        : (isNutritionist ? (reboundProfile?.summaryClinical || '') : (reboundProfile?.summaryPatient || '')),
      { x: 48, y: ydr - 96, size: 7.7, font: helvetica, color: darkSlate, maxWidth: rebLeftW - 22, lineHeight: 10.6, maxLines: 4 }
    );

    dietPage.drawText(
      isEs ? (isNutritionist ? 'PRINCIPALES MARCADORES 24GENOMICS:' : 'SEÑALES GENÉTICAS CLAVE:') : (isNutritionist ? 'TOP 24GENOMICS DRIVERS:' : 'KEY GENETIC SIGNALS:'),
      { x: 48, y: ydr - 152, size: 7.0, font: helveticaBold, color: navyPrimary }
    );
    (reboundProfile?.drivers || []).slice(0, 3).forEach((drv, dIdx) => {
      const lineY = ydr - 166 - dIdx * 16;
      const drvLabel = (isEs && drv.labelEs) ? drv.labelEs : drv.label;
      const lineTxt = isNutritionist
        ? `- ${drv.gene} (${drv.genotype}): ${drvLabel}`
        : `- ${drvLabel}`;
      dietPage.drawText(fitSingleLineByWord(lineTxt, helvetica, 7.0, rebLeftW - 22), {
        x: 48, y: lineY, size: 7.0, font: helvetica, color: darkSlate
      });
    });

    // Right Card: 4-Step Anti-Rebound Maintenance Protocol
    dietPage.drawRectangle({
      x: rebRightX, y: ydr - rebBoxH, width: rebRightW, height: rebBoxH,
      color: white, borderColor: cardBorder, borderWidth: 1.0
    });
    dietPage.drawText(
      isEs ? 'PROTOCOLO ANTI-REBOTE EN 4 PASOS' : '4-STEP ANTI-REBOUND MAINTENANCE PROTOCOL',
      { x: rebRightX + 12, y: ydr - 18, size: 8.0, font: helveticaBold, color: tealAccent }
    );
    let protoY = ydr - 36;
    (reboundProfile?.antiReboundProtocol || []).slice(0, 4).forEach((step, sIdx) => {
      const stTitle = (isEs && step.titleEs) ? step.titleEs : step.title;
      const stDetail = (isEs && step.detailEs) ? step.detailEs : step.detail;
      dietPage.drawText(`${sIdx + 1}. ${stTitle}`, {
        x: rebRightX + 12, y: protoY, size: 7.8, font: helveticaBold, color: navyPrimary
      });
      drawWrappedBlock(dietPage, stDetail, {
        x: rebRightX + 20, y: protoY - 12, size: 7.3, font: helvetica, color: darkSlate, maxWidth: rebRightW - 32, lineHeight: 10.0, maxLines: 2
      });
      protoY -= 44;
    });

    ydr -= (rebBoxH + 14);
    dietPage.drawText(
      String((isEs ? dietProfile?.methodologyNoteEs : dietProfile?.methodologyNote) || (isEs ? 'Calculado exclusivamente con marcadores genéticos 24Genomics Nutrition 2.0.' : 'Derived exclusively from 24Genomics Nutrition 2.0 genotype markers.')),
      { x: 36, y: Math.max(32, ydr), size: 7.0, font: helveticaOblique, color: mutedSlate }
    );
    dietPage.drawText(
      isEs
        ? 'Página 8 de 16 · Eficacia de 5 Dietas y Perfil de Efecto Rebote · Atlas Health Services'
        : 'Page 8 of 16 · 5-Diet Effectiveness & Weight Rebound Profile · Atlas Health Services',
      { x: 36, y: 18, size: 7.0, font: helvetica, color: mutedSlate }
    );

    // =========================================================================
    // PAGE 5: DAILY FOOD TRAFFIC LIGHT & 24-HOUR SUPPLEMENT ROUTINE
    // =========================================================================
    const page1 = pdfDoc.addPage([595.28, 841.89]); // A4 Standard
    const { width: p1Width, height: p1Height } = page1.getSize();

    page1.drawRectangle({ x: 0, y: p1Height - 8, width: p1Width, height: 8, color: tealAccent });
    let y1 = p1Height - 28;

    page1.drawText('ATLAS HEALTH SERVICES · PRECISION NUTRITION PLATFORM', {
      x: 36, y: y1, size: 9.0, font: helveticaBold, color: navyPrimary
    });

    const badge1 = isEs ? 'PÁGINA 9 DE 16 · SEMÁFORO Y RUTINA 24H' : 'PAGE 9 OF 16 · FOOD TRAFFIC LIGHT & 24H ROUTINE';
    const badge1W = helveticaBold.widthOfTextAtSize(badge1, 7.2) + 16;
    page1.drawRectangle({
      x: p1Width - 36 - badge1W, y: y1 - 4, width: badge1W, height: 18,
      color: rgb(240 / 255, 253 / 255, 250 / 255), borderColor: tealAccent, borderWidth: 1.0
    });
    page1.drawText(badge1, {
      x: p1Width - 36 - badge1W + 8, y: y1 + 1, size: 7.2, font: helveticaBold, color: tealAccent
    });

    y1 -= 20;
    page1.drawText(
      isEs ? 'SEMÁFORO DIARIO DE ALIMENTOS Y RUTINA 24 HORAS' : 'DAILY FOOD TRAFFIC LIGHT & 24-HOUR ROUTINE',
      { x: 36, y: y1, size: 14.5, font: helveticaBold, color: darkSlate }
    );
    y1 -= 14;
    page1.drawText(
      isEs
        ? 'Reglas rápidas de alimentación diaria junto a tus 4 momentos clave de nutrición y suplementación'
        : 'Quick food rules for everyday meals paired with your 4 simple morning-to-bedtime nutrient moments',
      { x: 36, y: y1, size: 8.8, font: helvetica, color: mutedSlate }
    );
    y1 -= 12;
    page1.drawLine({ start: { x: 36, y: y1 }, end: { x: p1Width - 36, y: y1 }, thickness: 1.0, color: cardBorder });

    // SECTION 1: DAILY FOOD TRAFFIC LIGHT (SPACIOUS 3 COLUMNS)
    y1 -= 20;
    page1.drawText(
      isEs
        ? '1. SEMÁFORO DIARIO DE ALIMENTOS (RESUMEN · LAS 17 FAMILIAS EN PÁGINAS 12-13)'
        : '1. DAILY FOOD TRAFFIC LIGHT (QUICK SUMMARY · ALL 17 FAMILIES ON PAGES 12-13)',
      { x: 36, y: y1, size: 10.5, font: helveticaBold, color: navyPrimary }
    );

    y1 -= 12;
    const trafficCols = [
      {
        badge: isEs ? 'VERDE · COMER LIBREMENTE' : 'GREEN · EAT FREELY',
        subtitle: isEs ? 'Superalimentos Diarios para tu ADN' : 'Daily DNA Superfoods (Unlimited)',
        badgeColor: gcpGreen,
        badgeBg: gcpGreenBg,
        badgeBorder: gcpGreenBorder,
        accentColor: gcpGreen,
        items: isEs
          ? [
              'Rúcula, espinacas, brócoli y espárragos',
              'Salmón salvaje, sardinas, bacalao y marisco',
              'Huevos camperos y pollo o pavo ecológico',
              'Arándanos, moras y aguacate natural',
              'Aceite de oliva virgen extra, nueces y almendras',
              'Kéfir y queso feta A2 de cabra u oveja'
            ]
          : [
              'Arugula, spinach, broccoli & asparagus',
              'Wild salmon, sardines, cod & shellfish',
              'Pasture eggs & organic chicken/turkey',
              'Blueberries, blackberries & avocado',
              'Extra virgin olive oil, walnuts & almonds',
              'Goat/sheep kefir & feta (A2 lactose-safe)'
            ]
      },
      {
        badge: isEs ? 'ÁMBAR · MODERAR / REGLA' : 'AMBER · MODERATE / RULE',
        subtitle: isEs ? '1-2x/Semana o Regla de Ración' : '1-2x/Week or Portion Rule',
        badgeColor: gcpAmber,
        badgeBg: gcpAmberBg,
        badgeBorder: gcpAmberBorder,
        accentColor: gcpAmber,
        items: isEs
          ? [
              'Quinoa, trigo sarraceno y lentejas (1/2 taza)',
              'Arroz basmati enfriado o boniato (comer al FINAL)',
              'Pan de centeno masa madre (máx 1 rebanada)',
              'Ternera o cordero de pasto (máx 2x por semana)',
              'Café solo por la mañana (antes de las 11:00)',
              'Miel cruda natural (máx 1/2 cdta pre-entreno)'
            ]
          : [
              'Quinoa, buckwheat & red lentils (1/2 cup)',
              'Cooled basmati rice or sweet potato (eat LAST)',
              'Rye sourdough bread (max 1 slice at lunch)',
              'Grass-fed beef or lamb (max 2x per week)',
              'Morning black coffee (strictly before 11 AM)',
              'Raw Sidr honey (max 1/2 tsp pre-workout)'
            ]
      },
      {
        badge: isEs ? 'ROJO · EVITAR ESTRICTAMENTE' : 'RED · AVOID STRICTLY',
        subtitle: isEs ? 'Conflicto con tu Perfil Genético' : 'Conflicts with Your Genes',
        badgeColor: gcpRed,
        badgeBg: gcpRedBg,
        badgeBorder: gcpRedBorder,
        accentColor: gcpRed,
        items: isEs
          ? [
              'Harinas blancas y cereales con ácido fólico sintético',
              'Cápsulas de Vitamina E sintética (si ZPR1/CYP4F2)',
              'Leche de vaca, nata y quesos frescos sin fermentar',
              'Aceites refinados (girasol, maíz, soja, colza)',
              'Refrescos azucarados, zumos y edulcorantes',
              'Café por la tarde (tras 11:00) y alcohol frecuente'
            ]
          : [
              'White flour & cereals with synthetic folic acid',
              'Synthetic Vitamin E supplement pills',
              'Cow milk, cream & unfermented soft cheese',
              'Seed oils (sunflower, corn, soy, canola)',
              'Sugary drinks, juices & artificial sweeteners',
              'Afternoon coffee (after 11 AM) & alcohol'
            ]
      }
    ];

    const colW = (p1Width - 72 - 16) / 3;
    let maxColContentH = 0;
    trafficCols.forEach((tc) => {
      let colH = 54;
      tc.items.forEach((it) => {
        const wrapped = getWrappedLines(it, helvetica, 7.9, colW - 24);
        colH += wrapped.length * 10.6 + 8.0;
      });
      if (colH > maxColContentH) maxColContentH = colH;
    });
    const cH = Math.max(250, maxColContentH + 16);

    trafficCols.forEach((tc, cIdx) => {
      const cX = 36 + cIdx * (colW + 8);

      page1.drawRectangle({
        x: cX, y: y1 - cH, width: colW, height: cH,
        color: white, borderColor: gcpBorder, borderWidth: 1.0
      });
      page1.drawRectangle({ x: cX, y: y1 - 4, width: colW, height: 4, color: tc.accentColor });
      page1.drawRectangle({ x: cX + 1, y: y1 - 42, width: colW - 2, height: 38, color: rgb(250 / 255, 251 / 255, 252 / 255) });

      const bW = helveticaBold.widthOfTextAtSize(tc.badge, 6.6) + 12;
      page1.drawRectangle({
        x: cX + 10, y: y1 - 21, width: bW, height: 14,
        color: tc.badgeBg, borderColor: tc.badgeBorder, borderWidth: 0.8
      });
      page1.drawText(tc.badge, {
        x: cX + 16, y: y1 - 17, size: 6.6, font: helveticaBold, color: tc.badgeColor
      });

      page1.drawText(tc.subtitle, {
        x: cX + 10, y: y1 - 35, size: 7.4, font: helveticaBold, color: darkSlate, maxWidth: colW - 20
      });

      page1.drawLine({ start: { x: cX, y: y1 - 42 }, end: { x: cX + colW, y: y1 - 42 }, thickness: 0.8, color: gcpBorder });

      let iY = y1 - 58;
      tc.items.forEach((it) => {
        page1.drawText('•', { x: cX + 10, y: iY, size: 8.2, font: helveticaBold, color: tc.accentColor });
        iY = drawWrappedBlock(page1, it, {
          x: cX + 20, y: iY, size: 7.9, font: helvetica, color: darkSlate,
          maxWidth: colW - 28, lineHeight: 10.6, maxLines: 2
        });
        iY -= 8.0;
      });
    });

    y1 -= (cH + 26);

    // SECTION 2: 24-HOUR DAILY ROUTINE WITH YOUR MEALS (4 SPACIOUS CARDS)
    page1.drawText(
      isEs
        ? '2. TU RUTINA DIARIA DE 24 HORAS (COMIDAS Y 3 MOMENTOS DE SUPLEMENTACIÓN)'
        : '2. YOUR 24-HOUR DAILY ROUTINE (MEALS & 3 SIMPLE SUPPLEMENT MOMENTS)',
      { x: 36, y: y1, size: 10.5, font: helveticaBold, color: navyPrimary }
    );

    y1 -= 12;
    const dailySteps = isEs
      ? [
          {
            time: '1 · AL DESPERTAR (07:30)',
            meal: 'En Ayunas',
            step: 'Probiótico Matinal',
            action: 'Bebe 1 vaso de agua + toma Nutriente [5] (Probiótico en cápsula vegetal).',
            why: 'Llega vivo al intestino antes de que suba la acidez gástrica.'
          },
          {
            time: '2 · DESAYUNO (08:30)',
            meal: 'Con Desayuno Salado',
            step: 'Folato Activo + Vit D3/K2',
            action: 'Toma Nutrientes [1]+[2] (+[4]) con huevos, aguacate o AOVE.',
            why: 'Las grasas saludables garantizan la absorción de Vitamina D3 y K2.'
          },
          {
            time: '3 · COMIDA Y CENA',
            meal: 'Principales (13:30 / 19:30)',
            step: 'Secuencia del Plato 1-2-3',
            action: 'Verduras primero -> Proteína segundo -> Carbohidrato complejo al final.',
            why: 'Evita la somnolencia post-comida y los antojos vespertinos.'
          },
          {
            time: '4 · NOCHE (22:00)',
            meal: '45 Min Antes de Dormir',
            step: 'Magnesio Nocturno',
            action: 'Toma Nutriente [3] (Magnesio Quelado) + infusión tibia de manzanilla.',
            why: 'Relaja músculos y sistema nervioso para un sueño reparador.'
          }
        ]
      : [
          {
            time: '1 · UPON WAKING (07:30)',
            meal: 'On an Empty Stomach',
            step: 'Morning Gut Probiotic',
            action: 'Drink 1 glass of water + take Nutrient [5] (Probiotic in vegetable capsule).',
            why: 'Reaches your gut alive before stomach acid rises.'
          },
          {
            time: '2 · BREAKFAST (08:30)',
            meal: 'With Savory Breakfast',
            step: 'Active Folate + Vit D3/K2',
            action: 'Take Nutrients [1]+[2] (+[4]) with eggs, avocado or olive oil.',
            why: 'Healthy fats unlock 100% absorption of Vitamin D3 & K2.'
          },
          {
            time: '3 · LUNCH & DINNER',
            meal: 'Main Meals (13:30 / 19:30)',
            step: '1-2-3 Plate Sequence',
            action: 'Eat Veggies first -> Protein second -> Small complex carb last.',
            why: 'Prevents post-lunch sleepiness and stops evening cravings.'
          },
          {
            time: '4 · BEDTIME (22:00)',
            meal: '45 Min Before Sleep',
            step: 'Nighttime Magnesium',
            action: 'Take Nutrient [3] (Chelated Magnesium) + warm chamomile tea.',
            why: 'Relaxes muscles and nervous system for deep sleep.'
          }
        ];

    const stepW = (p1Width - 72 - 24) / 4;
    const sH = 216;

    dailySteps.forEach((st, sIdx) => {
      const sX = 36 + sIdx * (stepW + 8);

      page1.drawRectangle({
        x: sX, y: y1 - sH, width: stepW, height: sH,
        color: lightBg, borderColor: cardBorder, borderWidth: 1.0
      });
      page1.drawRectangle({
        x: sX, y: y1 - 26, width: stepW, height: 26,
        color: rgb(241 / 255, 245 / 255, 249 / 255)
      });

      page1.drawText(st.time, {
        x: sX + 8, y: y1 - 16, size: 7.0, font: helveticaBold, color: tealAccent, maxWidth: stepW - 16
      });
      page1.drawText(st.meal, {
        x: sX + 8, y: y1 - 42, size: 7.4, font: helveticaOblique, color: mutedSlate, maxWidth: stepW - 16
      });
      drawWrappedBlock(page1, st.step, {
        x: sX + 8, y: y1 - 58, size: 8.6, font: helveticaBold, color: navyPrimary,
        maxWidth: stepW - 16, lineHeight: 11.0, maxLines: 2
      });
      drawWrappedBlock(page1, st.action, {
        x: sX + 8, y: y1 - 88, size: 7.8, font: helvetica, color: darkSlate,
        maxWidth: stepW - 16, lineHeight: 10.6, maxLines: 5
      });

      page1.drawLine({
        start: { x: sX + 8, y: y1 - 152 }, end: { x: sX + stepW - 8, y: y1 - 152 },
        thickness: 0.7, color: cardBorder
      });
      drawWrappedBlock(page1, `${isEs ? 'Por qué ayuda:' : 'Why it helps:'} ${st.why}`, {
        x: sX + 8, y: y1 - 166, size: 7.4, font: helveticaOblique, color: mutedSlate,
        maxWidth: stepW - 16, lineHeight: 10.0, maxLines: 4
      });
    });

    // QR Code for Digital Interactive Portal
    const portalBaseUrl = 'https://www.atlashealth-services.com/patient/dna-report';
    const portalUrl = `${portalBaseUrl}?patient=${encodeURIComponent(resolvedPatient || patientName)}&sample=${encodeURIComponent(sampleId)}${langQuerySuffix}`;
    let qrImage = null;
    try {
      const qrBuffer = await QRCode.toBuffer(portalUrl, {
        type: 'png',
        margin: 1,
        width: 130,
        color: { dark: '#003666', light: '#ffffff' }
      });
      qrImage = await pdfDoc.embedPng(qrBuffer);
    } catch (e) {
      console.warn('QR Code generation skipped:', e.message);
    }

    page1.drawText(
      isEs
        ? 'Página 9 de 16 · Semáforo Diario de Alimentos y Rutina 24 Horas · Atlas Health Services'
        : 'Page 9 of 16 · Daily Food Traffic Light & 24-Hour Routine · Atlas Health Services · www.atlashealthservices.com',
      { x: 36, y: 18, size: 7.0, font: helvetica, color: mutedSlate }
    );

    if (qrImage) {
      page1.drawImage(qrImage, { x: p1Width - 36 - 32, y: 8, width: 30, height: 30 });
      page1.drawText(isEs ? 'Portal Digital' : 'Digital Portal', { x: p1Width - 36 - 88, y: 21, size: 5.8, font: helveticaBold, color: navyPrimary });
      page1.drawText(isEs ? 'Escanea para ver ->' : 'Scan to view online ->', { x: p1Width - 36 - 88, y: 13, size: 5.4, font: helvetica, color: mutedSlate });
    }

    // =========================================================================
    // PAGES 8 & 9: 7-DAY PRECISION MEAL PLAN (MON-THU & FRI-SUN)
    // Spacious 2-page split with 8.0pt typography & dynamic Ancestry × DNA tags
    // =========================================================================
    const ancShortTag = anc?.primaryRegion ? String(anc.primaryRegion).split('/')[0].trim().slice(0, 14) : '24Genomics';
    const dayAncestryTags = isEs
      ? [
          `${ancShortTag} · Lácteos A2`,
          'Mediterráneo · Plato 1-2-3',
          'MTHFR · Polifenoles AOVE',
          'GC Vitamina D · Grasas',
          'IRS1 Control Glucémico',
          'MC4R Proteína Saciedad',
          'Reset Circadiano Gut'
        ]
      : [
          `${ancShortTag} · A2 Dairy`,
          'Med Pattern · 1-2-3 Plate',
          'MTHFR · EVOO Polyphenols',
          'GC Vitamin D · Healthy Fats',
          'IRS1 Glucose Control',
          'MC4R Satiety Protein',
          'Circadian Gut Reset'
        ];

    // PAGE 8: DAYS 1 TO 4 (MONDAY TO THURSDAY)
    const page2 = pdfDoc.addPage([595.28, 841.89]);
    const { width: p2Width, height: p2Height } = page2.getSize();
    page2.drawRectangle({ x: 0, y: p2Height - 8, width: p2Width, height: 8, color: tealAccent });

    let y2 = p2Height - 28;
    page2.drawText(
      isEs ? 'ATLAS HEALTH SERVICES · PLATAFORMA DE NUTRICIÓN DE PRECISIÓN' : 'ATLAS HEALTH SERVICES · PRECISION NUTRITION PLATFORM',
      { x: 36, y: y2, size: 9.0, font: helveticaBold, color: navyPrimary }
    );
    const badge2 = isEs ? 'PÁGINA 10 DE 16 · MENÚ 7 DÍAS (LUN-JUE)' : 'PAGE 10 OF 16 · 7-DAY MEAL PLAN (MON-THU)';
    const badge2W = helveticaBold.widthOfTextAtSize(badge2, 7.2) + 16;
    page2.drawRectangle({
      x: p2Width - 36 - badge2W, y: y2 - 4, width: badge2W, height: 18,
      color: rgb(240 / 255, 253 / 255, 250 / 255), borderColor: tealAccent, borderWidth: 1.0
    });
    page2.drawText(badge2, {
      x: p2Width - 36 - badge2W + 8, y: y2 + 1, size: 7.2, font: helveticaBold, color: tealAccent
    });

    y2 -= 20;
    page2.drawText(
      isEs ? 'MENÚ NUTRIGENÓMICO DE 7 DÍAS · PARTE 1 (LUN A JUE)' : '7-DAY NUTRIGENOMIC MEAL PLAN · PART 1 (MON TO THU)',
      { x: 36, y: y2, size: 14.0, font: helveticaBold, color: darkSlate }
    );
    y2 -= 14;
    page2.drawText(
      isEs
        ? 'Formulación culinaria de precisión con alimentos en luz verde y tu perfil 24Genomics'
        : 'Precision culinary formulation using green-light foods & ancestral heritage · Sourced for daily adherence',
      { x: 36, y: y2, size: 8.5, font: helvetica, color: mutedSlate }
    );
    y2 -= 10;
    page2.drawLine({ start: { x: 36, y: y2 }, end: { x: p2Width - 36, y: y2 }, thickness: 1.0, color: cardBorder });

    y2 -= 18;
    const planColW = (p2Width - 72 - 14) / 2;
    const dayBoxH = 304;

    const renderDayCard = (targetPage, d, dX, dY, cardW, cardH, ancTag) => {
      targetPage.drawRectangle({
        x: dX, y: dY, width: cardW, height: cardH,
        color: lightBg, borderColor: cardBorder, borderWidth: 1.0
      });
      targetPage.drawRectangle({
        x: dX, y: dY + cardH - 36, width: cardW, height: 36,
        color: rgb(241 / 255, 245 / 255, 249 / 255)
      });

      const dLabelName = (isEs && d.dayNameEs ? d.dayNameEs : d.dayName).toUpperCase();
      targetPage.drawText(`${isEs ? 'DÍA' : 'DAY'} ${d.day} | ${dLabelName}`, {
        x: dX + 10, y: dY + cardH - 15, size: 8.6, font: helveticaBold, color: navyPrimary
      });

      // Ancestry × DNA tag pill on top right
      const tagW = helveticaBold.widthOfTextAtSize(ancTag, 6.2) + 12;
      targetPage.drawRectangle({
        x: dX + cardW - 10 - tagW, y: dY + cardH - 19, width: tagW, height: 13,
        color: rgb(240 / 255, 253 / 255, 250 / 255), borderColor: tealAccent, borderWidth: 0.7
      });
      targetPage.drawText(ancTag, {
        x: dX + cardW - 10 - tagW + 6, y: dY + cardH - 15, size: 6.2, font: helveticaBold, color: tealAccent
      });

      targetPage.drawText(isEs ? (d.themeEs || d.themeEn) : d.themeEn, {
        x: dX + 10, y: dY + cardH - 29, size: 7.2, font: helveticaBold, color: tealAccent, maxWidth: cardW - 20
      });

      let mealY = dY + cardH - 52;
      const mealBlocks = [
        { label: isEs ? 'DESAYUNO' : 'BREAKFAST', text: (isEs && d.breakfastEs) ? d.breakfastEs : d.breakfast, maxLines: 4 },
        { label: isEs ? 'ALMUERZO (ORDEN DEL PLATO 1-2-3)' : 'LUNCH (1-2-3 PLATE SEQUENCING)', text: (isEs && d.lunchEs) ? d.lunchEs : d.lunch, maxLines: 5 },
        { label: isEs ? 'CENA' : 'DINNER', text: (isEs && d.dinnerEs) ? d.dinnerEs : d.dinner, maxLines: 4 }
      ];
      mealBlocks.forEach((mb) => {
        targetPage.drawText(mb.label, {
          x: dX + 10, y: mealY, size: 6.8, font: helveticaBold, color: mutedSlate
        });
        mealY -= 11;
        mealY = drawWrappedBlock(targetPage, mb.text, {
          x: dX + 10, y: mealY, size: 7.9, font: helvetica, color: darkSlate,
          maxWidth: cardW - 20, lineHeight: 10.6, maxLines: mb.maxLines
        });
        mealY -= 10;
      });
    };

    plan.sevenDayMealPlan.slice(0, 4).forEach((d, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const dX = 36 + col * (planColW + 14);
      const dY = y2 - (row * (dayBoxH + 14)) - dayBoxH;
      renderDayCard(page2, d, dX, dY, planColW, dayBoxH, dayAncestryTags[idx] || '24Genomics');
    });

    page2.drawText(
      isEs
        ? 'Página 10 de 16 · Atlas Health Services · Menú de Precisión de 7 Días (Lun-Jue)'
        : 'Page 10 of 16 · Atlas Health Services · Precision 7-Day Meal Plan (Mon-Thu) · www.atlashealthservices.com',
      { x: 36, y: 18, size: 7.0, font: helvetica, color: mutedSlate }
    );

    // PAGE 9: DAYS 5 TO 7 (FRIDAY TO SUNDAY) + KITCHEN PREP NOTE
    const page2b = pdfDoc.addPage([595.28, 841.89]);
    page2b.drawRectangle({ x: 0, y: p2Height - 8, width: p2Width, height: 8, color: tealAccent });

    let y2b = p2Height - 28;
    page2b.drawText(
      isEs ? 'ATLAS HEALTH SERVICES · PLATAFORMA DE NUTRICIÓN DE PRECISIÓN' : 'ATLAS HEALTH SERVICES · PRECISION NUTRITION PLATFORM',
      { x: 36, y: y2b, size: 9.0, font: helveticaBold, color: navyPrimary }
    );
    const badge2b = isEs ? 'PÁGINA 11 DE 16 · MENÚ 7 DÍAS (VIE-DOM)' : 'PAGE 11 OF 16 · 7-DAY MEAL PLAN (FRI-SUN)';
    const badge2bW = helveticaBold.widthOfTextAtSize(badge2b, 7.2) + 16;
    page2b.drawRectangle({
      x: p2Width - 36 - badge2bW, y: y2b - 4, width: badge2bW, height: 18,
      color: rgb(240 / 255, 253 / 255, 250 / 255), borderColor: tealAccent, borderWidth: 1.0
    });
    page2b.drawText(badge2b, {
      x: p2Width - 36 - badge2bW + 8, y: y2b + 1, size: 7.2, font: helveticaBold, color: tealAccent
    });

    y2b -= 20;
    page2b.drawText(
      isEs ? 'MENÚ NUTRIGENÓMICO DE 7 DÍAS · PARTE 2 (VIE A DOM)' : '7-DAY NUTRIGENOMIC MEAL PLAN · PART 2 (FRI TO SUN)',
      { x: 36, y: y2b, size: 14.0, font: helveticaBold, color: darkSlate }
    );
    y2b -= 14;
    page2b.drawText(
      isEs
        ? 'Comidas de fin de semana, confort digestivo A2 y descanso circadiano del domingo'
        : 'Weekend meals, A2 dairy comfort, and Sunday circadian gut reset',
      { x: 36, y: y2b, size: 8.5, font: helvetica, color: mutedSlate }
    );
    y2b -= 10;
    page2b.drawLine({ start: { x: 36, y: y2b }, end: { x: p2Width - 36, y: y2b }, thickness: 1.0, color: cardBorder });

    y2b -= 18;
    plan.sevenDayMealPlan.slice(4, 6).forEach((d, idx) => {
      const dX = 36 + idx * (planColW + 14);
      const dY = y2b - dayBoxH;
      renderDayCard(page2b, d, dX, dY, planColW, dayBoxH, dayAncestryTags[4 + idx] || '24Genomics');
    });

    y2b -= (dayBoxH + 18);

    const d7 = plan.sevenDayMealPlan[6] || {
      day: 7,
      dayName: 'Sunday',
      dayNameEs: 'Domingo',
      themeEn: 'Circadian Fasting & Gastrointestinal Rest',
      themeEs: 'Ayuno Circadiano y Descanso Gastrointestinal',
      breakfast: 'Fasting friendly morning: Filtered water with Celtic salt, then 2 soft-boiled eggs with arugula.',
      breakfastEs: 'Mañana suave: Agua filtrada con sal marina y luego 2 huevos pasados por agua con rúcula.',
      lunch: 'Plate Sequencing: Massaged kale salad -> 180g wild tuna steak -> 1/3 cup brown rice.',
      lunchEs: 'Orden 1-2-3: Ensalada de kale -> 180g atún salvaje -> 1/3 taza arroz integral enfriado.',
      dinner: 'Mineral-rich vegetable broth with poached cod fillet and steamed zucchini.',
      dinnerEs: 'Caldo mineral de verduras con bacalao al vapor y calabacín.'
    };
    const d7H = 196;

    page2b.drawRectangle({
      x: 36, y: y2b - d7H, width: p2Width - 72, height: d7H,
      color: lightBg, borderColor: cardBorder, borderWidth: 1.0
    });
    page2b.drawRectangle({
      x: 36, y: y2b - 32, width: p2Width - 72, height: 32,
      color: rgb(241 / 255, 245 / 255, 249 / 255)
    });
    page2b.drawText(
      isEs
        ? 'DÍA 7 | DOMINGO: AYUNO CIRCADIANO Y DESCANSO GASTROINTESTINAL'
        : 'DAY 7 | SUNDAY: CIRCADIAN FASTING & DEEP GASTROINTESTINAL REST',
      { x: 48, y: y2b - 20, size: 9.0, font: helveticaBold, color: navyPrimary }
    );
    const sunTag = dayAncestryTags[6];
    const sunTagW = helveticaBold.widthOfTextAtSize(sunTag, 6.6) + 12;
    page2b.drawRectangle({
      x: p2Width - 48 - sunTagW, y: y2b - 23, width: sunTagW, height: 15,
      color: rgb(240 / 255, 253 / 255, 250 / 255), borderColor: tealAccent, borderWidth: 0.8
    });
    page2b.drawText(sunTag, {
      x: p2Width - 48 - sunTagW + 6, y: y2b - 18, size: 6.6, font: helveticaBold, color: tealAccent
    });

    const d7ColW = (p2Width - 72 - 40) / 3;
    const d7Meals = [
      { label: isEs ? 'DESAYUNO (DESPERTAR SUAVE)' : 'BREAKFAST (GENTLE AWAKENING)', desc: (isEs && d7.breakfastEs) ? d7.breakfastEs : d7.breakfast },
      { label: isEs ? 'ALMUERZO (NUTRICIÓN METABÓLICA)' : 'LUNCH (METABOLIC NOURISHMENT)', desc: (isEs && d7.lunchEs) ? d7.lunchEs : d7.lunch },
      { label: isEs ? 'CENA (DESCANSO CELULAR)' : 'DINNER (CELLULAR REST)', desc: (isEs && d7.dinnerEs) ? d7.dinnerEs : d7.dinner }
    ];

    d7Meals.forEach((m, mIdx) => {
      const colX = 48 + mIdx * (d7ColW + 14);
      const colTopY = y2b - 48;
      page2b.drawText(m.label, { x: colX, y: colTopY, size: 7.0, font: helveticaBold, color: mutedSlate });
      drawWrappedBlock(page2b, m.desc, {
        x: colX, y: colTopY - 14, size: 8.0, font: helvetica, color: darkSlate,
        maxWidth: d7ColW, lineHeight: 10.8, maxLines: 7
      });
    });

    y2b -= (d7H + 16);
    page2b.drawRectangle({
      x: 36, y: y2b - 58, width: p2Width - 72, height: 58,
      color: rgb(232 / 255, 240 / 255, 254 / 255), borderColor: rgb(191 / 255, 219 / 255, 254 / 255), borderWidth: 1.0
    });
    page2b.drawText(isEs ? 'NOTA PARA COCINA Y CATERING:' : 'CHEF & CATERING PREP NOTE:', { x: 48, y: y2b - 18, size: 8.2, font: helveticaBold, color: navyPrimary });
    drawWrappedBlock(
      page2b,
      isEs
        ? 'Cocinar exclusivamente con Aceite de Oliva Virgen Extra (AOVE) o ghee de pasto. Priorizar lácteos A2 de cabra/oveja (evitar leche de vaca si MCM6). Servir verduras primero, proteína segundo y cereales al final.'
        : 'Cook exclusively with Extra Virgin Olive Oil (EVOO) or grass-fed ghee. Use A2 goat/sheep dairy only (never cow milk if MCM6 sensitive). Serve salad first, protein second, and grains last.',
      { x: 48, y: y2b - 32, size: 7.8, font: helvetica, color: darkSlate, maxWidth: p2Width - 96, lineHeight: 10.6, maxLines: 2 }
    );

    page2b.drawText(
      isEs
        ? 'Página 11 de 16 · Atlas Health Services · Menú de Precisión de 7 Días (Vie-Dom)'
        : 'Page 11 of 16 · Atlas Health Services · Precision 7-Day Meal Plan (Fri-Sun) · www.atlashealthservices.com',
      { x: 36, y: 18, size: 7.0, font: helvetica, color: mutedSlate }
    );

    // =========================================================================
    // PAGES 10 & 11: COMPLETE 17-FAMILY FOOD MATRIX (SPACIOUS 2-PAGE SPLIT)
    // Covers 100% of the 4 Macro-Groups & 17 Sub-Families (116 Foods)
    // =========================================================================
    const allMatrixRows = plan.fagron17SubfamilyMatrix || [];
    const splitIdx = Math.ceil(allMatrixRows.length / 2); // 9 on Page 10, 8 on Page 11
    const matrixChunks = [
      {
        rows: allMatrixRows.slice(0, splitIdx),
        badge: isEs ? 'PÁGINA 12 DE 16 · ALIMENTOS (1 DE 2)' : 'PAGE 12 OF 16 · FOOD LIST (PART 1 OF 2)',
        title: isEs ? 'LISTA COMPLETA DE ALIMENTOS · CARBO+ Y PROTEIN+' : 'COMPLETE PERSONALIZED FOOD LIST · CARBO+ & PROTEIN+',
        subtitle: isEs
          ? `Familias 1-${splitIdx} de ${allMatrixRows.length}: Cereales, verduras, frutas, pescados, aves y lácteos según tu ADN 24Genomics`
          : `Families 1-${splitIdx} of ${allMatrixRows.length}: Whole grains, vegetables, fruits, fish, poultry & dairy tailored to your DNA`,
        rowH: 68,
        includeSwaps: false,
        footer: isEs
          ? 'Página 12 de 16 · Matriz Completa de 17 Familias de Alimentos (Parte 1 de 2) · Atlas Health Services'
          : 'Page 12 of 16 · Complete 17-Family Personalized Food Matrix (Part 1 of 2) · Atlas Health Services'
      },
      {
        rows: allMatrixRows.slice(splitIdx),
        badge: isEs ? 'PÁGINA 13 DE 16 · ALIMENTOS (2 DE 2)' : 'PAGE 13 OF 16 · FOOD LIST (PART 2 OF 2)',
        title: isEs ? 'LISTA COMPLETA DE ALIMENTOS · LIPID+, EXTRAS Y CAMBIOS' : 'COMPLETE PERSONALIZED FOOD LIST · LIPID+, EXTRAS & SWAPS',
        subtitle: isEs
          ? `Familias ${splitIdx + 1}-${allMatrixRows.length} de ${allMatrixRows.length}: Grasas saludables, frutos secos, bebidas y 4 cambios esenciales`
          : `Families ${splitIdx + 1}-${allMatrixRows.length} of ${allMatrixRows.length}: Healthy fats, nuts, beverages, herbs & 4 essential kitchen swaps`,
        rowH: 60,
        includeSwaps: true,
        footer: isEs
          ? 'Página 13 de 16 · Matriz Completa de 17 Familias de Alimentos (Parte 2 de 2) · Atlas Health Services'
          : 'Page 13 of 16 · Complete 17-Family Personalized Food Matrix (Part 2 of 2) · Atlas Health Services'
      }
    ];

    if (!compactMode) matrixChunks.forEach((chunk) => {
      const pageGrocery = pdfDoc.addPage([595.28, 841.89]);
      const { width: pgWidth, height: pgHeight } = pageGrocery.getSize();

      pageGrocery.drawRectangle({ x: 0, y: pgHeight - 8, width: pgWidth, height: 8, color: tealAccent });
      let yg = pgHeight - 28;

      pageGrocery.drawText(
        isEs ? 'ATLAS HEALTH SERVICES · PLATAFORMA DE NUTRICIÓN DE PRECISIÓN' : 'ATLAS HEALTH SERVICES · PRECISION NUTRITION PLATFORM',
        { x: 36, y: yg, size: 8.8, font: helveticaBold, color: navyPrimary }
      );

      const badgeGW = helveticaBold.widthOfTextAtSize(chunk.badge, 7.0) + 14;
      pageGrocery.drawRectangle({
        x: pgWidth - 36 - badgeGW, y: yg - 3, width: badgeGW, height: 17,
        color: rgb(240 / 255, 253 / 255, 250 / 255), borderColor: tealAccent, borderWidth: 1.0
      });
      pageGrocery.drawText(chunk.badge, {
        x: pgWidth - 36 - badgeGW + 7, y: yg + 2, size: 7.0, font: helveticaBold, color: tealAccent
      });

      yg -= 18;
      pageGrocery.drawText(chunk.title, {
        x: 36, y: yg, size: 13.5, font: helveticaBold, color: darkSlate
      });

      yg -= 13;
      pageGrocery.drawText(chunk.subtitle, {
        x: 36, y: yg, size: 8.2, font: helvetica, color: mutedSlate
      });

      yg -= 10;
      pageGrocery.drawLine({ start: { x: 36, y: yg }, end: { x: pgWidth - 36, y: yg }, thickness: 1.0, color: cardBorder });

      yg -= 10;
      const tableW = pgWidth - 72;
      const col1W = 112;
      const col2W = 148;
      const col3W = 136;
      const col4W = tableW - col1W - col2W - col3W;
      const col1X = 36;
      const col2X = col1X + col1W;
      const col3X = col2X + col2W;
      const col4X = col3X + col3W;

      const thH = 22;
      const headers = [
        { x: col1X, w: col1W, color: navyPrimary, label: isEs ? 'FAMILIA DE ALIMENTOS' : 'FOOD FAMILY' },
        { x: col2X, w: col2W, color: gcpGreen, label: isEs ? 'VERDE · COMER LIBRE' : 'GREEN · EAT FREELY' },
        { x: col3X, w: col3W, color: gcpAmber, label: isEs ? 'ÁMBAR · MODERAR' : 'AMBER · MODERATE / RULE' },
        { x: col4X, w: col4W, color: gcpRed, label: isEs ? 'ROJO · EVITAR' : 'RED · AVOID STRICTLY' }
      ];
      headers.forEach((hd) => {
        pageGrocery.drawRectangle({ x: hd.x, y: yg - thH, width: hd.w, height: thH, color: hd.color });
        pageGrocery.drawText(hd.label, { x: hd.x + 6, y: yg - 14, size: 6.8, font: helveticaBold, color: white });
      });

      yg -= thH;
      const rowH = chunk.rowH;

      chunk.rows.forEach((sub, rIdx) => {
        const rY = yg - rowH;
        const isEven = rIdx % 2 === 0;

        pageGrocery.drawRectangle({ x: col1X, y: rY, width: col1W, height: rowH, color: isEven ? rgb(248 / 255, 250 / 255, 252 / 255) : white, borderColor: cardBorder, borderWidth: 0.6 });
        pageGrocery.drawRectangle({ x: col2X, y: rY, width: col2W, height: rowH, color: isEven ? rgb(244 / 255, 253 / 255, 247 / 255) : white, borderColor: cardBorder, borderWidth: 0.6 });
        pageGrocery.drawRectangle({ x: col3X, y: rY, width: col3W, height: rowH, color: isEven ? rgb(255 / 255, 252 / 255, 240 / 255) : white, borderColor: cardBorder, borderWidth: 0.6 });
        pageGrocery.drawRectangle({ x: col4X, y: rY, width: col4W, height: rowH, color: isEven ? rgb(254 / 255, 246 / 255, 246 / 255) : white, borderColor: cardBorder, borderWidth: 0.6 });

        const grpColor =
          sub.group === 'CARBO+' ? tealAccent :
          sub.group === 'PROTEIN+' ? googleBlue :
          sub.group === 'LIPID+' ? gcpAmber : navyPrimary;

        pageGrocery.drawText(`${sub.group} · ${sub.code}`, {
          x: col1X + 6, y: rY + rowH - 13, size: 6.4, font: helveticaBold, color: grpColor
        });

        const cleanSubName = (isEs && sub.familyEs) ? sub.familyEs : sub.labelEn.replace(/^\d+\.\d+\.\d+\s*/, '');
        drawWrappedBlock(pageGrocery, cleanSubName, {
          x: col1X + 6, y: rY + rowH - 25, size: 7.4, font: helveticaBold, color: darkSlate,
          maxWidth: col1W - 12, lineHeight: 9.4, maxLines: 3
        });

        drawWrappedBlock(pageGrocery, (isEs && sub.greenSummaryEs) ? sub.greenSummaryEs : sub.greenSummaryEn, {
          x: col2X + 6, y: rY + rowH - 13, size: 7.1, font: helvetica, color: darkSlate,
          maxWidth: col2W - 12, lineHeight: 9.2, maxLines: 5
        });

        drawWrappedBlock(pageGrocery, (isEs && sub.yellowSummaryEs) ? sub.yellowSummaryEs : sub.yellowSummaryEn, {
          x: col3X + 6, y: rY + rowH - 13, size: 7.1, font: helvetica, color: darkSlate,
          maxWidth: col3W - 12, lineHeight: 9.2, maxLines: 5
        });

        drawWrappedBlock(pageGrocery, (isEs && sub.redSummaryEs) ? sub.redSummaryEs : sub.redSummaryEn, {
          x: col4X + 6, y: rY + rowH - 13, size: 7.1, font: helvetica, color: redText,
          maxWidth: col4W - 12, lineHeight: 9.2, maxLines: 5
        });

        yg -= rowH;
      });

      if (chunk.includeSwaps) {
        yg -= 14;
        const swapBoxH = 110;
        pageGrocery.drawRectangle({
          x: 36, y: yg - swapBoxH, width: pgWidth - 72, height: swapBoxH,
          color: lightBg, borderColor: cardBorder, borderWidth: 1.0
        });
        pageGrocery.drawText(
          isEs ? '4 CAMBIOS ESENCIALES EN COCINA PARA TU ADN (QUITAR -> SUSTITUIR):' : '4 ESSENTIAL KITCHEN SWAPS FOR YOUR GENES (REMOVE -> REPLACE):',
          { x: 48, y: yg - 18, size: 8.6, font: helveticaBold, color: navyPrimary }
        );

        const quickSwaps = isEs
          ? [
              '1. Aceites: Sustituye girasol/maíz/colza -> por Aceite de Oliva Virgen Extra (AOVE) o Ghee.',
              '2. Pan y Cereales: Sustituye pan blanco y cereales enriquecidos -> por quinoa, trigo sarraceno, lentejas o centeno masa madre.',
              '3. Lácteos (MCM6): Sustituye leche de vaca y quesos frescos -> por kéfir de cabra/oveja, feta A2 o bebida de almendra.',
              '4. Bebidas (ADORA2A): Sustituye café de tarde y refrescos -> por matcha matinal (antes de 11:00), agua con gas y manzanilla.'
            ]
          : [
              '1. Cooking Oils: Replace sunflower/corn/canola oil -> with Cold-Pressed Extra Virgin Olive Oil (EVOO) or Ghee.',
              '2. Bread & Grains: Replace white bread & fortified cereals -> with quinoa, buckwheat, lentils or 1 slice rye sourdough.',
              '3. Dairy (MCM6): Replace cow milk & soft cream cheese -> with fermented goat/sheep kefir, sheep feta or almond milk.',
              '4. Drinks (ADORA2A): Replace afternoon coffee & sodas -> with morning matcha (before 11 AM), sparkling water & chamomile.'
            ];

        const swColW = (pgWidth - 72 - 36) / 2;
        quickSwaps.forEach((sw, sIdx) => {
          const sCol = sIdx % 2;
          const sRow = Math.floor(sIdx / 2);
          drawWrappedBlock(pageGrocery, sw, {
            x: 48 + sCol * (swColW + 14),
            y: yg - 36 - sRow * 34,
            size: 7.6,
            font: helvetica,
            color: darkSlate,
            maxWidth: swColW,
            lineHeight: 10.2,
            maxLines: 3
          });
        });
      }

      pageGrocery.drawText(chunk.footer, {
        x: 36, y: 18, size: 7.0, font: helvetica, color: mutedSlate
      });
    });

    // =========================================================================
    // PAGE 8: YOUR 5 TARGETED NUTRIENTS EXPLAINED SIMPLY
    // =========================================================================
    if (!compactMode) {
    const suppPage1 = pdfDoc.addPage([595.28, 841.89]);
    const { width: sp1Width, height: sp1Height } = suppPage1.getSize();

    suppPage1.drawRectangle({ x: 0, y: sp1Height - 8, width: sp1Width, height: 8, color: navyPrimary });
    let ys1 = sp1Height - 28;

    suppPage1.drawText(
      isEs ? 'ATLAS HEALTH SERVICES · PLATAFORMA DE NUTRICIÓN DE PRECISIÓN' : 'ATLAS HEALTH SERVICES · PRECISION NUTRITION PLATFORM',
      { x: 36, y: ys1, size: 8.8, font: helveticaBold, color: navyPrimary }
    );

    const badge8 = isEs ? 'PÁGINA 14 DE 16 · TUS 5 NUTRIENTES DIRIGIDOS' : 'PAGE 14 OF 16 · YOUR 5 TARGETED NUTRIENTS';
    const badge8W = helveticaBold.widthOfTextAtSize(badge8, 7.0) + 14;
    suppPage1.drawRectangle({
      x: sp1Width - 36 - badge8W, y: ys1 - 3, width: badge8W, height: 17,
      color: rgb(239 / 255, 246 / 255, 255 / 255), borderColor: navyPrimary, borderWidth: 1.0
    });
    suppPage1.drawText(badge8, {
      x: sp1Width - 36 - badge8W + 7, y: ys1 + 2, size: 7.0, font: helveticaBold, color: navyPrimary
    });

    ys1 -= 18;
    suppPage1.drawText(
      isEs ? 'TUS 5 NUTRIENTES DIRIGIDOS EXPLICADOS CON CLARIDAD' : 'YOUR 5 TARGETED NUTRIENTS EXPLAINED SIMPLY',
      { x: 36, y: ys1, size: 14.0, font: helveticaBold, color: darkSlate }
    );

    ys1 -= 13;
    suppPage1.drawText(
      isEs
        ? 'La alimentación va primero. Estos 5 nutrientes cubren las necesidades detectadas en tu ADN 24Genomics.'
        : 'Food comes first. These 5 targeted nutrients fill the exact gaps identified in your Ancestry + Nutrition DNA.',
      { x: 36, y: ys1, size: 8.4, font: helvetica, color: mutedSlate }
    );

    ys1 -= 10;
    suppPage1.drawLine({ start: { x: 36, y: ys1 }, end: { x: sp1Width - 36, y: ys1 }, thickness: 1.0, color: cardBorder });

    // SECTION 1: THE 5 SUPPLEMENTS EXPLAINED BY BENEFIT (SPACIOUS 112pt CARDS)
    ys1 -= 20;
    suppPage1.drawText(
      isEs ? '1. QUÉ HACE CADA NUTRIENTE POR TU ORGANISMO (LENGUAJE CLARO)' : '1. WHAT EACH NUTRIENT DOES FOR YOUR BODY (PLAIN LANGUAGE)',
      { x: 36, y: ys1, size: 10.5, font: helveticaBold, color: navyPrimary }
    );

    const gEval = plan.genotypesEvaluated || {};
    const ancMeta = plan.ancestralMetabolicProfile || {};
    const hasMthfrRisk = gEval.MTHFR === 'TT' || gEval.MTHFR === 'CT';
    const hasLactoseRisk = gEval.MCM6 === 'AG' || gEval.MCM6 === 'GG';
    const humanSupplements = [
      {
        benefit: isEs ? '[1] INMUNIDAD Y DENSIDAD ÓSEA' : '[1] IMMUNITY & BONE STRENGTH',
        nutrient: 'Vitamin D3 + K2 (MK-7)',
        ancTag: `24G · GC (${gEval.GC || 'TC'})`,
        why: isEs
          ? 'Apoya niveles óptimos de 25(OH)D y el transporte vía proteína GC junto a K2 (MK-7) para dirigir el calcio al hueso.'
          : 'Supports optimal 25(OH)D levels and GC Vitamin D carrier transport paired with K2 (MK-7) to direct calcium safely into bones.',
        timing: isEs
          ? 'Dosis 2 (Desayuno): Tomar con desayuno rico en grasas saludables (huevos, AOVE o aguacate).'
          : 'Dose 2 (Breakfast): Take with breakfast containing healthy fats (eggs, olive oil, or avocado).',
        priority: isEs ? 'PRIORIDAD 1 · ESENCIAL' : 'PRIORITY 1 · ESSENTIAL',
        pColor: redText,
        pBg: redBg
      },
      {
        benefit: isEs ? '[2] VITAMINAS ACTIVAS Y VITALIDAD' : '[2] ACTIVE VITAMINS & VITALITY',
        nutrient: isEs ? 'Folato Natural Activo (L-5-MTHF)' : 'Active Natural Folate (L-5-MTHF)',
        ancTag: `24G · MTHFR (${gEval.MTHFR || 'TT'})`,
        why: hasMthfrRisk
          ? (isEs
              ? 'Tu variante MTHFR reduce la activación del ácido fólico sintético. El folato activo aporta energía celular directa y apoya el reciclaje de homocisteína.'
              : 'Your MTHFR variant reduces synthetic folic acid activation. Active L-5-MTHF provides direct bioavailable folate for homocysteine clearance.')
          : (isEs
              ? 'Tu vía MTHFR funciona con normalidad; prioriza hojas verdes naturales y ajusta suplementación según homocisteína sérica.'
              : 'Your MTHFR pathway functions normally; prioritize natural leafy-green folate and calibrate supplementation via serum homocysteine.'),
        timing: isEs ? 'Dosis 2 (Desayuno): Tomar por la mañana con tu desayuno.' : 'Dose 2 (Breakfast): Take in the morning with your breakfast.',
        priority: hasMthfrRisk ? (isEs ? 'PRIORIDAD 1 · ESENCIAL' : 'PRIORITY 1 · ESSENTIAL') : (isEs ? 'PRIORIDAD 2 · SOPORTE' : 'PRIORITY 2 · SUPPORT'),
        pColor: hasMthfrRisk ? redText : blueBorder,
        pBg: hasMthfrRisk ? redBg : blueBg
      },
      {
        benefit: isEs ? '[3] SUEÑO PROFUNDO Y RECUPERACIÓN MUSCULAR' : '[3] DEEP SLEEP & MUSCLE RECOVERY',
        nutrient: isEs ? 'Bisglicinato de Magnesio + L-Teanina' : 'Magnesium Bisglycinate + L-Theanine',
        ancTag: `24G · ADORA2A (${gEval.ADORA2A || 'TC'}) / SHROOM3`,
        why: isEs
          ? 'Calma la activación nerviosa vespertina (ADORA2A), apoya el metabolismo del magnesio (SHROOM3/MUC1) y favorece sueño profundo.'
          : 'Calms evening nerve tension (ADORA2A), supports cellular magnesium homeostasis (SHROOM3/MUC1), and promotes deep restorative sleep.',
        timing: isEs ? 'Dosis 3 (Noche): Tomar 2 cápsulas 30-60 min antes de dormir con agua.' : 'Dose 3 (Bedtime): Take 2 capsules 30-60 min before sleep with water.',
        priority: isEs ? 'PRIORIDAD 2 · RECOMENDADO' : 'PRIORITY 2 · RECOMMENDED',
        pColor: blueBorder,
        pBg: blueBg
      },
      {
        benefit: isEs ? '[4] METABOLISMO Y ENFOQUE MENTAL' : '[4] METABOLISM & MENTAL FOCUS',
        nutrient: isEs ? 'Complejo B Activo (Metil-B12 + B6 P-5-P)' : 'Active B-Complex (Methyl-B12 + Active B6)',
        ancTag: `24G · MTHFR / NBPF3`,
        why: isEs
          ? 'Trabaja junto al folato activo y la vía B6 (NBPF3) para reciclar homocisteína, proteger el sistema nervioso y mantener energía estable.'
          : 'Works alongside Active Folate and the B6 pathway (NBPF3) to clear homocysteine, protect nerves, and keep daytime energy steady.',
        timing: isEs ? 'Dosis 2 (Desayuno): Tomar por la mañana con el desayuno.' : 'Dose 2 (Breakfast): Take in the morning with breakfast.',
        priority: isEs ? 'PRIORIDAD 2 · RECOMENDADO' : 'PRIORITY 2 · RECOMMENDED',
        pColor: blueBorder,
        pBg: blueBg
      },
      {
        benefit: isEs ? '[5] CONFORT DIGESTIVO Y ESCUDO LÁCTEO' : '[5] GUT COMFORT & DAIRY SHIELD',
        nutrient: isEs ? 'Probióticos en Cápsula Vegetal Gastrorresistente' : 'Probiotics in Acid-Resistant Vegetable Capsule',
        ancTag: `${ancMeta.primaryRegion ? ancMeta.primaryRegion.split(' ')[0] : '24G'} · MCM6 (${gEval.MCM6 || 'AG'}) / AOC1`,
        why: hasLactoseRisk
          ? (isEs
              ? 'Bacterias vivas (LGG + BB-12) en cápsula gastrorresistente para apoyar la barrera mucosa ante la sensibilidad a lactosa (MCM6).'
              : 'Live beneficial bacteria (LGG + BB-12) in a delayed-release vegetable capsule to support gut comfort with MCM6 lactose sensitivity.')
          : (isEs
              ? 'Soporte opcional de microbiota intestinal con cepas clínicas LGG + BB-12 para confort digestivo.'
              : 'Optional clinical microbiome support (LGG + BB-12) for mucosal resilience and digestive balance.'),
        timing: isEs ? 'Dosis 1 (Al Despertar): Tomar 15-30 min antes del desayuno en ayunas con agua.' : 'Dose 1 (Upon Waking): Take 15-30 min before breakfast on an empty stomach with water.',
        priority: isEs ? 'PRIORIDAD 3 · OPCIONAL' : 'PRIORITY 3 · OPTIONAL',
        pColor: amberText,
        pBg: amberBg
      }
    ];

    ys1 -= 12;
    humanSupplements.forEach((s) => {
      const cardH = 112;
      ys1 -= cardH;

      suppPage1.drawRectangle({
        x: 36, y: ys1, width: sp1Width - 72, height: cardH,
        color: white, borderColor: cardBorder, borderWidth: 1.0
      });
      suppPage1.drawRectangle({ x: 36, y: ys1, width: 5, height: cardH, color: s.pColor });
      suppPage1.drawRectangle({
        x: 41, y: ys1 + cardH - 28, width: sp1Width - 77, height: 28,
        color: rgb(248 / 255, 250 / 255, 252 / 255)
      });

      suppPage1.drawText(s.benefit, {
        x: 50, y: ys1 + cardH - 18, size: 8.8, font: helveticaBold, color: navyPrimary
      });
      suppPage1.drawText(`· ${s.nutrient}`, {
        x: 50 + helveticaBold.widthOfTextAtSize(s.benefit, 8.8) + 6,
        y: ys1 + cardH - 18, size: 8.4, font: helveticaBold, color: tealAccent
      });

      const pillW = helveticaBold.widthOfTextAtSize(s.priority, 6.4) + 12;
      suppPage1.drawRectangle({
        x: sp1Width - 46 - pillW, y: ys1 + cardH - 21, width: pillW, height: 14,
        color: s.pBg, borderColor: s.pColor, borderWidth: 0.8
      });
      suppPage1.drawText(s.priority, {
        x: sp1Width - 46 - pillW + 6, y: ys1 + cardH - 17, size: 6.4, font: helveticaBold, color: s.pColor
      });

      drawWrappedBlock(suppPage1, `${isEs ? 'Por qué te ayuda:' : 'Why it helps you:'} ${s.why}`, {
        x: 50, y: ys1 + cardH - 44, size: 8.1, font: helvetica, color: darkSlate,
        maxWidth: sp1Width - 102, lineHeight: 11.4, maxLines: 3
      });

      suppPage1.drawLine({
        start: { x: 50, y: ys1 + 28 }, end: { x: sp1Width - 48, y: ys1 + 28 },
        thickness: 0.6, color: cardBorder
      });
      suppPage1.drawText(`${isEs ? 'Cuándo tomarlo:' : 'When to take:'} ${s.timing}`, {
        x: 50, y: ys1 + 12, size: 7.5, font: helveticaBold, color: tealAccent
      });
      if (s.ancTag) {
        const ancTagW = helveticaBold.widthOfTextAtSize(s.ancTag, 6.4) + 10;
        suppPage1.drawRectangle({
          x: sp1Width - 48 - ancTagW, y: ys1 + 8, width: ancTagW, height: 14,
          color: rgb(240 / 255, 253 / 255, 250 / 255), borderColor: tealAccent, borderWidth: 0.7
        });
        suppPage1.drawText(s.ancTag, {
          x: sp1Width - 48 - ancTagW + 5, y: ys1 + 12, size: 6.4, font: helveticaBold, color: tealAccent
        });
      }

      ys1 -= 12;
    });

    suppPage1.drawText(
      isEs
        ? 'Página 14 de 16 · Tus 5 Nutrientes Dirigidos Explicados con Claridad · Atlas Health Services'
        : 'Page 14 of 16 · Your 5 Targeted Nutrients Explained Simply · Atlas Health Services · www.atlashealthservices.com',
      { x: 36, y: 18, size: 7.0, font: helvetica, color: mutedSlate }
    );

    // =========================================================================
    // PAGE 13: CHOOSE YOUR PACK & DISPENSING OPTIONS
    // =========================================================================
    const page3 = pdfDoc.addPage([595.28, 841.89]);
    const { width: p3Width, height: p3Height } = page3.getSize();

    page3.drawRectangle({ x: 0, y: p3Height - 8, width: p3Width, height: 8, color: navyPrimary });
    let y3 = p3Height - 28;

    page3.drawText(
      isEs ? 'ATLAS HEALTH SERVICES · PLATAFORMA DE NUTRICIÓN DE PRECISIÓN' : 'ATLAS HEALTH SERVICES · PRECISION NUTRITION PLATFORM',
      { x: 36, y: y3, size: 8.8, font: helveticaBold, color: navyPrimary }
    );

    const badge3 = isEs ? 'PÁGINA 15 DE 16 · PACKS Y DISPENSACIÓN' : 'PAGE 15 OF 16 · PACKS & DISPENSING OPTIONS';
    const badge3W = helveticaBold.widthOfTextAtSize(badge3, 7.0) + 14;
    page3.drawRectangle({
      x: p3Width - 36 - badge3W, y: y3 - 3, width: badge3W, height: 17,
      color: rgb(239 / 255, 246 / 255, 255 / 255), borderColor: navyPrimary, borderWidth: 1.0
    });
    page3.drawText(badge3, {
      x: p3Width - 36 - badge3W + 7, y: y3 + 2, size: 7.0, font: helveticaBold, color: navyPrimary
    });

    y3 -= 18;
    page3.drawText(
      isEs ? 'ELIGE TU PACK Y OPCIONES DE DISPENSACIÓN EN FARMACIA' : 'CHOOSE YOUR PACK & PHARMACY DISPENSING OPTIONS',
      { x: 36, y: y3, size: 14.0, font: helveticaBold, color: darkSlate }
    );

    y3 -= 13;
    page3.drawText(
      isEs
        ? 'Selecciona Pack 1, 2 o 3 según tus objetivos, y elige Farmacia Local (Opción A) o 3 Cápsulas Magistrales (Opción B)'
        : 'Pick Pack 1, 2, or 3 based on your goals, then choose either Local Pharmacy (Option A) or 3 Daily Capsules (Option B)',
      { x: 36, y: y3, size: 8.2, font: helvetica, color: mutedSlate }
    );

    y3 -= 10;
    page3.drawLine({ start: { x: 36, y: y3 }, end: { x: p3Width - 36, y: y3 }, thickness: 1.0, color: cardBorder });

    // -------------------------------------------------------------------------
    // #5: 3-PHASE DYNAMIC SUPPLEMENT STATUS STRIP (REQUIRED / OPTIONAL / NOT NEEDED)
    // -------------------------------------------------------------------------
    const pdfPhases = overview24g?.supplementPhases24g || [];
    if (pdfPhases.length === 3) {
      y3 -= 12;
      page3.drawText(
        isEs
          ? 'HOJA DE RUTA EN 3 FASES (60 DÍAS) · QUÉ NECESITAS Y QUÉ NO SEGÚN TU ADN 24GENOMICS'
          : '3-PHASE DNA SUPPLEMENT ROADMAP (60 DAYS) · REQUIRED VS. NOT REQUIRED BY YOUR DNA',
        { x: 36, y: y3, size: 8.6, font: helveticaBold, color: navyPrimary }
      );
      y3 -= 8;
      const phW = (p3Width - 72 - 16) / 3;
      const phH = 58;
      pdfPhases.forEach((ph, phIdx) => {
        const phX = 36 + phIdx * (phW + 8);
        const phCol = ph.status === 'required' ? gcpGreen : ph.status === 'optional' ? googleBlue : mutedSlate;
        const phBg = ph.status === 'required' ? gcpGreenBg : ph.status === 'optional' ? googleBlueBg : gcpPillBg;
        page3.drawRectangle({ x: phX, y: y3 - phH, width: phW, height: phH, color: phBg, borderColor: phCol, borderWidth: 0.8 });
        page3.drawText(`${isEs ? ph.badgeEs : ph.badge}`, { x: phX + 7, y: y3 - 13, size: 5.8, font: helveticaBold, color: phCol });
        page3.drawText(fitSingleLineByWord(String((isEs ? ph.titleEs : ph.title) || ''), helveticaBold, 6.6, phW - 14), { x: phX + 7, y: y3 - 25, size: 6.6, font: helveticaBold, color: darkSlate });
        drawWrappedBlock(page3, String((isEs ? ph.nutrientsEs : ph.nutrients) || ''), {
          x: phX + 7, y: y3 - 37, size: 6.0, font: helvetica, color: darkSlate, maxWidth: phW - 14, lineHeight: 8.0, maxLines: 2
        });
      });
      y3 -= (phH + 10);
    } else {
      y3 -= 12;
    }

    // -------------------------------------------------------------------------
    // SECTION 1: CHOOSE YOUR LEVEL (3 SIMPLE DECISION PACKS - ZERO OVERLAP)
    // -------------------------------------------------------------------------
    y3 -= 7;
    page3.drawText(
      isEs ? '1. ELIGE TU NIVEL: 3 PACKS CLAROS (COMPRA SOLO LO QUE NECESITAS)' : '1. CHOOSE YOUR LEVEL: 3 SIMPLE DECISION PACKS (BUY ONLY WHAT YOU NEED)',
      { x: 36, y: y3, size: 10.0, font: helveticaBold, color: navyPrimary }
    );

    y3 -= 12;
    const pkW = (p3Width - 72 - 16) / 3;
    const packs = isEs
      ? [
          {
            badge: 'ESENCIAL · BASE',
            badgeColor: mutedSlate, badgeBg: gcpPillBg, badgeBorder: gcpBorder,
            name: 'PACK 1 · NÚCLEO ESENCIAL',
            subtitle: '2 Nutrientes · Soporte ADN Base',
            items: ['• [1] Vitamina D3 + K2 (MK-7)', '• [2] Folato Activo (L-5-MTHF)'],
            note: 'Cubre el 80% de las necesidades clave.',
            isFeatured: false
          },
          {
            badge: 'RECOMENDADO · POPULAR',
            badgeColor: googleBlue, badgeBg: googleBlueBg, badgeBorder: googleBlueBorder,
            name: 'PACK 2 · ENERGÍA Y SUEÑO',
            subtitle: '4 Nutrientes · Día + Descanso',
            items: ['+ Incluye Pack 1 ([1] + [2])', '• [3] Bisglicinato de Magnesio', '• [4] Complejo B Activo (B12+B6)'],
            note: 'Energía estable y sueño profundo.',
            isFeatured: true
          },
          {
            badge: 'AVANZADO · COMPLETO',
            badgeColor: gcpGreen, badgeBg: gcpGreenBg, badgeBorder: gcpGreenBorder,
            name: 'PACK 3 · COMPLETO + DIGESTIVO',
            subtitle: '5 Nutrientes · Programa Integral',
            items: ['+ Incluye Pack 2 ([1]..[4])', '• [5] Probióticos (Cápsula Vegetal)'],
            note: 'Protección intestinal y lactosa.',
            isFeatured: false
          }
        ]
      : [
          {
            badge: 'ESSENTIAL · BASELINE',
            badgeColor: mutedSlate, badgeBg: gcpPillBg, badgeBorder: gcpBorder,
            name: 'PACK 1 · ESSENTIAL CORE',
            subtitle: '2 Nutrients · Core DNA Support',
            items: ['• [1] Vitamin D3 + K2 (MK-7)', '• [2] Active Folate (L-5-MTHF)'],
            note: 'Covers 80% of core DNA needs.',
            isFeatured: false
          },
          {
            badge: 'RECOMMENDED · POPULAR',
            badgeColor: googleBlue, badgeBg: googleBlueBg, badgeBorder: googleBlueBorder,
            name: 'PACK 2 · ENERGY & DEEP SLEEP',
            subtitle: '4 Nutrients · Day Focus + Night Rest',
            items: ['+ Includes All Pack 1 ([1] + [2])', '• [3] Magnesium Bisglycinate', '• [4] Active B-Complex (B12+B6)'],
            note: 'Steady energy & deep REM sleep.',
            isFeatured: true
          },
          {
            badge: 'ADVANCED · FULL PROGRAM',
            badgeColor: gcpGreen, badgeBg: gcpGreenBg, badgeBorder: gcpGreenBorder,
            name: 'PACK 3 · COMPLETE + GUT SHIELD',
            subtitle: '5 Nutrients · Full Program',
            items: ['+ Includes All Pack 2 ([1]..[4])', '• [5] Probiotics (Veg Capsule)'],
            note: 'Full gut & lactose protection.',
            isFeatured: false
          }
        ];

    const pkH = 186;

    packs.forEach((pk, pIdx) => {
      const pkX = 36 + pIdx * (pkW + 8);

      page3.drawRectangle({
        x: pkX, y: y3 - pkH, width: pkW, height: pkH,
        color: white, borderColor: pk.isFeatured ? googleBlue : gcpBorder, borderWidth: pk.isFeatured ? 1.6 : 1.0
      });

      page3.drawRectangle({
        x: pkX + (pk.isFeatured ? 1.5 : 1), y: y3 - 28, width: pkW - (pk.isFeatured ? 3 : 2), height: 27,
        color: pk.isFeatured ? rgb(248 / 255, 251 / 255, 255 / 255) : rgb(250 / 255, 251 / 255, 252 / 255)
      });

      const bW = helveticaBold.widthOfTextAtSize(pk.badge, 6.2) + 12;
      page3.drawRectangle({
        x: pkX + 10, y: y3 - 20, width: bW, height: 14,
        color: pk.badgeBg, borderColor: pk.badgeBorder, borderWidth: 0.8
      });
      page3.drawText(pk.badge, {
        x: pkX + 16, y: y3 - 16, size: 6.2, font: helveticaBold, color: pk.badgeColor
      });

      drawWrappedBlock(page3, pk.name, {
        x: pkX + 10, y: y3 - 42, size: 8.2, font: helveticaBold,
        color: pk.isFeatured ? googleBlue : darkSlate, maxWidth: pkW - 20, lineHeight: 10.2, maxLines: 2
      });

      page3.drawText(pk.subtitle, {
        x: pkX + 10, y: y3 - 66, size: 7.2, font: helveticaBold, color: mutedSlate, maxWidth: pkW - 20
      });

      page3.drawLine({
        start: { x: pkX + 10, y: y3 - 74 }, end: { x: pkX + pkW - 10, y: y3 - 74 },
        thickness: 0.7, color: gcpBorder
      });

      let itemY = y3 - 90;
      pk.items.forEach((it) => {
        const isIncludes = it.startsWith('+ ');
        const nextY = drawWrappedBlock(page3, it, {
          x: pkX + 10, y: itemY, size: 7.5, font: isIncludes ? helveticaBold : helvetica,
          color: isIncludes ? (pk.isFeatured ? googleBlue : darkSlate) : darkSlate,
          maxWidth: pkW - 20, lineHeight: 10.0, maxLines: 2
        });
        itemY = nextY - 6;
      });

      // Keep a strict minimum vertical clearance below the last item so "Why / Clave" can never overlap
      const whyY = Math.min(itemY - 4, y3 - pkH + 26);
      page3.drawLine({
        start: { x: pkX + 10, y: whyY + 11 }, end: { x: pkX + pkW - 10, y: whyY + 11 },
        thickness: 0.5, color: rgb(232 / 255, 234 / 255, 237 / 255)
      });
      drawWrappedBlock(page3, `${isEs ? 'Clave:' : 'Why:'} ${pk.note}`, {
        x: pkX + 10, y: whyY, size: 7.2, font: helveticaOblique,
        color: mutedSlate, maxWidth: pkW - 20, lineHeight: 9.6, maxLines: 2
      });
    });

    y3 -= (pkH + 22);

    // -------------------------------------------------------------------------
    // SECTION 2: HOW DO YOU PREFER TO TAKE IT? (PHARMACY VS COMPOUNDING)
    // -------------------------------------------------------------------------
    page3.drawText(
      isEs ? '2. ¿CÓMO PREFIERES TOMARLO? (DOS OPCIONES SENCILLAS)' : '2. HOW DO YOU PREFER TO TAKE IT? (TWO SIMPLE WAYS TO GET YOUR PACK)',
      { x: 36, y: y3, size: 10.5, font: helveticaBold, color: navyPrimary }
    );

    y3 -= 12;
    const pathwayW = (p3Width - 72 - 14) / 2;

    const pathwayOptions = isEs
      ? [
          {
            pill: 'OPCIÓN A · FARMACIA LOCAL',
            title: 'OPCIÓN A: COMPRAR FRASCOS COMERCIALES EN FARMACIA',
            bullets: [
              'Qué es: Comprar 2 a 5 suplementos comerciales por separado en tu farmacia habitual.',
              'Ventaja: Disponibilidad inmediata el mismo día sin esperar preparación de laboratorio.',
              'Cómo pedirlo: Muestra los 5 nutrientes activos de la Página 14 a tu farmacéutico.'
            ]
          },
          {
            pill: 'OPCIÓN B · FÓRMULA MAGISTRAL',
            title: 'OPCIÓN B: TODO EN 3 CÁPSULAS DIARIAS (LABORATORIO)',
            bullets: [
              'Qué es: Tu protocolo formulado en exactamente 3 cápsulas diarias (Ayunas, Desayuno, Noche).',
              'Ventaja: Menos pastillas, cápsulas vegetales 100% sin lactosa, dosis genéticas exactas.',
              'Cómo solicitarlo: Comparte tu orden del portal digital con tu médico o farmacia formuladora.'
            ]
          }
        ]
      : [
          {
            pill: 'OPTION A · LOCAL PHARMACY',
            title: 'OPTION A: BUY COMMERCIAL BOTTLES AT A PHARMACY',
            bullets: [
              'What it is: Buy 2 to 5 separate commercial bottles at any local pharmacy.',
              'Advantage: Immediate same-day purchase without waiting for lab preparation.',
              'How to buy: Show the 5 active nutrients on Page 14 to your local pharmacist.'
            ]
          },
          {
            pill: 'OPTION B · CUSTOM COMPOUNDED',
            title: 'OPTION B: ALL-IN-ONE 3 DAILY CAPSULES (PHARMACY LAB)',
            bullets: [
              'What it is: Your pack custom-made into 3 daily capsules (Waking, Breakfast, Bedtime).',
              'Advantage: Fewer pills, 100% lactose-free vegetable capsules, exact DNA doses.',
              'How to order: Share your digital portal order with your doctor or compounding pharmacy.'
            ]
          }
        ];

    const pathwayH = 154;

    pathwayOptions.forEach((opt, optIdx) => {
      const pX = 36 + optIdx * (pathwayW + 14);

      page3.drawRectangle({
        x: pX, y: y3 - pathwayH, width: pathwayW, height: pathwayH,
        color: white, borderColor: gcpBorder, borderWidth: 1.0
      });

      const pillW = helveticaBold.widthOfTextAtSize(opt.pill, 6.4) + 12;
      page3.drawRectangle({
        x: pX + 12, y: y3 - 22, width: pillW, height: 14,
        color: gcpPillBg, borderColor: gcpBorder, borderWidth: 0.8
      });
      page3.drawText(opt.pill, {
        x: pX + 18, y: y3 - 18, size: 6.4, font: helveticaBold, color: gcpPillText
      });

      const titleEndY = drawWrappedBlock(page3, opt.title, {
        x: pX + 12, y: y3 - 40, size: 8.2, font: helveticaBold, color: navyPrimary,
        maxWidth: pathwayW - 24, lineHeight: 10.6, maxLines: 2
      });

      let bY = Math.min(y3 - 66, titleEndY - 8);
      opt.bullets.forEach((b) => {
        page3.drawText('•', { x: pX + 12, y: bY, size: 8.0, font: helveticaBold, color: tealAccent });
        bY = drawWrappedBlock(page3, b, {
          x: pX + 22, y: bY, size: 7.6, font: helvetica, color: darkSlate,
          maxWidth: pathwayW - 34, lineHeight: 10.0, maxLines: 3
        });
        bY -= 6.0;
      });
    });

    y3 -= (pathwayH + 18);

    // Safety Alert
    const safeH = 56;
    page3.drawRectangle({
      x: 36, y: y3 - safeH, width: p3Width - 72, height: safeH,
      color: redBg, borderColor: redBorder, borderWidth: 0.9
    });

    page3.drawText(
      isEs
        ? 'REGLA DE SEGURIDAD: ELIGE OPCIÓN A O OPCIÓN B (NUNCA AMBAS A LA VEZ)'
        : 'IMPORTANT SAFETY RULE: CHOOSE EITHER OPTION A OR OPTION B (NEVER BOTH AT ONCE)',
      { x: 48, y: y3 - 18, size: 8.0, font: helveticaBold, color: redText }
    );
    drawWrappedBlock(
      page3,
      isEs
        ? 'La Opción A y la Opción B contienen exactamente los mismos nutrientes. Elige solo una vía para evitar duplicar dosis de Vitamina D o minerales.'
        : 'Option A and Option B contain the exact same nutrients. Pick one track only to avoid taking a double dose of Vitamin D or minerals.',
      { x: 48, y: y3 - 33, size: 7.6, font: helvetica, color: darkSlate, maxWidth: p3Width - 96, lineHeight: 10.5, maxLines: 2 }
    );

    // Page 15 Footer
    page3.drawText(
      isEs
        ? 'Página 15 de 16 · Atlas Health Services · Guía Personalizada de Suplementación y Farmacia'
        : 'Page 15 of 16 · Atlas Health Services · Personalized Supplement Guide · Designed for clarity & adherence · www.atlashealthservices.com',
      { x: 36, y: 18, size: 7.0, font: helvetica, color: mutedSlate }
    );
    }

    // =========================================================================
    // PAGE 14: ONE-PAGE FRIDGE CHEAT SHEET (PRINT & STICK ON YOUR FRIDGE)
    // =========================================================================
    const fridgePage = pdfDoc.addPage([595.28, 841.89]);
    const { width: fW, height: fH } = fridgePage.getSize();
    fridgePage.drawRectangle({ x: 0, y: fH - 8, width: fW, height: 8, color: gcpGreen });

    let yf = fH - 28;
    fridgePage.drawText(
      isEs ? 'ATLAS HEALTH SERVICES · GUÍA RÁPIDA DE COCINA' : 'ATLAS HEALTH SERVICES · KITCHEN CHEAT SHEET',
      { x: 36, y: yf, size: 9.0, font: helveticaBold, color: navyPrimary }
    );
    const badgeF = isEs ? 'PÁGINA 16 DE 16 · IMPRIMIR PARA LA NEVERA' : 'PAGE 16 OF 16 · PRINT FOR YOUR FRIDGE';
    const badgeFW = helveticaBold.widthOfTextAtSize(badgeF, 7.2) + 16;
    fridgePage.drawRectangle({
      x: fW - 36 - badgeFW, y: yf - 4, width: badgeFW, height: 18,
      color: gcpGreenBg, borderColor: gcpGreen, borderWidth: 1.0
    });
    fridgePage.drawText(badgeF, {
      x: fW - 36 - badgeFW + 8, y: yf + 1, size: 7.2, font: helveticaBold, color: gcpGreen
    });

    yf -= 20;
    fridgePage.drawText(
      isEs
        ? `LISTA DIARIA DE NEVERA PARA ${(resolvedPatient || patientName).toUpperCase()}`
        : `DAILY FRIDGE CHECKLIST FOR ${(resolvedPatient || patientName).toUpperCase()}`,
      { x: 36, y: yf, size: 15.0, font: helveticaBold, color: darkSlate }
    );
    yf -= 14;
    fridgePage.drawText(
      isEs
        ? 'Todo de un vistazo: Orden del Plato 1-2-3 + 3 Momentos de Suplementación + 4 Cambios de Despensa'
        : 'Everything you need at a glance: Plate Order + 3 Supplement Moments + 4 Kitchen Swaps',
      { x: 36, y: yf, size: 8.6, font: helvetica, color: mutedSlate }
    );
    yf -= 12;
    fridgePage.drawLine({ start: { x: 36, y: yf }, end: { x: fW - 36, y: yf }, thickness: 1.0, color: cardBorder });

    // 1. 1-2-3 PLATE RULE BANNER
    yf -= 22;
    fridgePage.drawText(
      isEs ? '1. COME CADA PLATO EN ESTE ORDEN 1-2-3' : '1. EAT EVERY PLATE IN THIS 1-2-3 ORDER',
      { x: 36, y: yf, size: 10.5, font: helveticaBold, color: navyPrimary }
    );
    yf -= 12;
    const fPlateSteps = isEs
      ? [
          { num: '1', pct: '50%', label: 'Verduras Primero', sub: 'Ensalada, rúcula, brócoli', bg: gcpGreenBg, fg: gcpGreen },
          { num: '2', pct: '30%', label: 'Proteína + AOVE', sub: 'Pescado, huevos, pollo, kéfir A2', bg: rgb(219 / 255, 234 / 255, 254 / 255), fg: navyPrimary },
          { num: '3', pct: '20%', label: 'Carbos al Final', sub: 'Máx 1 puño quinoa / mijo', bg: gcpAmberBg, fg: gcpAmber }
        ]
      : [
          { num: '1', pct: '50%', label: 'Greens First', sub: 'Salad, arugula, broccoli', bg: gcpGreenBg, fg: gcpGreen },
          { num: '2', pct: '30%', label: 'Protein + EVOO', sub: 'Fish, eggs, chicken, A2 yogurt', bg: rgb(219 / 255, 234 / 255, 254 / 255), fg: navyPrimary },
          { num: '3', pct: '20%', label: 'Ancient Carbs Last', sub: 'Max 1 fist quinoa / millet', bg: gcpAmberBg, fg: gcpAmber }
        ];
    const fpW = (fW - 72 - 24) / 3;
    const fpH = 82;
    fPlateSteps.forEach((st, idx) => {
      const sx = 36 + idx * (fpW + 12);
      fridgePage.drawRectangle({ x: sx, y: yf - fpH, width: fpW, height: fpH, color: st.bg, borderColor: st.fg, borderWidth: 1.1 });
      fridgePage.drawCircle({ x: sx + 18, y: yf - 20, size: 10, color: st.fg });
      fridgePage.drawText(st.num, { x: sx + 15.2, y: yf - 23.5, size: 9.5, font: helveticaBold, color: white });
      fridgePage.drawText(`${st.pct} · ${st.label}`, { x: sx + 34, y: yf - 22, size: 8.2, font: helveticaBold, color: st.fg });
      drawWrappedBlock(fridgePage, st.sub, {
        x: sx + 12, y: yf - 44, size: 7.9, font: helvetica, color: darkSlate, maxWidth: fpW - 24, lineHeight: 10.6, maxLines: 2
      });
      if (idx < 2) {
        fridgePage.drawText('->', { x: sx + fpW + 2, y: yf - 42, size: 10, font: helveticaBold, color: navyPrimary });
      }
    });
    yf -= (fpH + 26);

    // 2. 3 DAILY SUPPLEMENT MOMENTS
    fridgePage.drawText(
      isEs ? '2. TUS 3 MOMENTOS DIARIOS DE SUPLEMENTACIÓN' : '2. YOUR 3 DAILY SUPPLEMENT MOMENTS',
      { x: 36, y: yf, size: 10.5, font: helveticaBold, color: navyPrimary }
    );
    yf -= 12;
    const fMoments = isEs
      ? [
          { badge: 'MAÑANA · 07:30', title: 'Al Despertar (En Ayunas)', desc: '[ ] Agua + Nutriente [5] Probiótico (15-30 min antes de comer).', accent: tealAccent },
          { badge: 'DESAYUNO · 08:30', title: 'Con Huevos, Aguacate o AOVE', desc: '[ ] Nutrientes [1] Vit D3/K2 + [2] Folato Activo (+ [4] Complejo B).', accent: googleBlue },
          { badge: 'NOCHE · 22:00', title: '45 Min Antes de Dormir', desc: '[ ] Nutriente [3] Bisglicinato de Magnesio + manzanilla.', accent: navyPrimary }
        ]
      : [
          { badge: 'MORNING · 07:30', title: 'Upon Waking (Empty Stomach)', desc: '[ ] Water + Nutrient [5] Probiotic (15-30 min before food).', accent: tealAccent },
          { badge: 'BREAKFAST · 08:30', title: 'With Eggs, Avocado or EVOO', desc: '[ ] Nutrients [1] Vit D3/K2 + [2] Active Folate (+ [4] B-Complex).', accent: googleBlue },
          { badge: 'BEDTIME · 22:00', title: '45 Min Before Sleep', desc: '[ ] Nutrient [3] Magnesium Bisglycinate + chamomile tea.', accent: navyPrimary }
        ];
    const fmW = (fW - 72 - 20) / 3;
    const fmH = 112;
    fMoments.forEach((fm, idx) => {
      const fx = 36 + idx * (fmW + 10);
      fridgePage.drawRectangle({ x: fx, y: yf - fmH, width: fmW, height: fmH, color: white, borderColor: cardBorder, borderWidth: 1.0 });
      fridgePage.drawRectangle({ x: fx, y: yf - 4, width: fmW, height: 4, color: fm.accent });
      fridgePage.drawText(fm.badge, { x: fx + 10, y: yf - 20, size: 7.4, font: helveticaBold, color: fm.accent });
      drawWrappedBlock(fridgePage, fm.title, {
        x: fx + 10, y: yf - 36, size: 8.6, font: helveticaBold, color: darkSlate, maxWidth: fmW - 20, lineHeight: 11.0, maxLines: 2
      });
      drawWrappedBlock(fridgePage, fm.desc, {
        x: fx + 10, y: yf - 68, size: 7.8, font: helvetica, color: darkSlate, maxWidth: fmW - 20, lineHeight: 10.8, maxLines: 3
      });
    });
    yf -= (fmH + 26);

    // 3. 4 ESSENTIAL PANTRY SWAPS (CHECKLIST)
    fridgePage.drawText(
      isEs ? '3. TUS 4 CAMBIOS ESENCIALES DE DESPENSA (ADN 24GENOMICS)' : '3. YOUR 4 HERITAGE & DNA PANTRY SWAPS',
      { x: 36, y: yf, size: 10.5, font: helveticaBold, color: navyPrimary }
    );
    yf -= 12;
    const fSwaps = isEs
      ? [
          '[ ] Aceites: Aceite de Oliva Virgen Extra (AOVE) o Ghee  (Nunca girasol, maíz, soja ni colza)',
          '[ ] Lácteos: Kéfir de Cabra/Oveja, Labneh y Feta A2  (Evitar leche de vaca si MCM6 sensible)',
          '[ ] Cereales: Quinoa, Mijo, Trigo Sarraceno y Lentejas  (Nunca pan blanco ni cereales enriquecidos)',
          '[ ] Cafeína y Descanso: Café estrictamente antes de las 12:00  ·  12h de ayuno nocturno'
        ]
      : [
          '[ ] Oils: Extra Virgin Olive Oil (EVOO) or Ghee  (Never sunflower, corn, soy or canola)',
          '[ ] Dairy: Goat/Sheep Kefir, Labneh & Aged Feta  (Never cow milk or soft cream cheese)',
          '[ ] Grains: Quinoa, Millet, Buckwheat & Lentils  (Never white bread or fortified cereals)',
          '[ ] Caffeine & Night Rest: Coffee strictly before 12:00 PM  ·  12h overnight kitchen rest'
        ];
    const fsH = 148;
    fridgePage.drawRectangle({ x: 36, y: yf - fsH, width: fW - 72, height: fsH, color: lightBg, borderColor: cardBorder, borderWidth: 1.0 });
    let fsy = yf - 22;
    fSwaps.forEach((sw) => {
      fridgePage.drawText(sw, { x: 50, y: fsy, size: 8.6, font: helveticaBold, color: darkSlate, maxWidth: fW - 100 });
      fsy -= 31;
    });
    yf -= (fsH + 22);

    // 4. QR PORTAL BANNER
    const qrBoxH = 88;
    fridgePage.drawRectangle({
      x: 36, y: yf - qrBoxH, width: fW - 72, height: qrBoxH,
      color: rgb(232 / 255, 240 / 255, 254 / 255), borderColor: rgb(191 / 255, 219 / 255, 254 / 255), borderWidth: 1.0
    });
    if (qrImage) {
      fridgePage.drawImage(qrImage, { x: 48, y: yf - qrBoxH + 12, width: 64, height: 64 });
    }
    fridgePage.drawText(
      isEs ? 'ESCANEA PARA ABRIR TU MENÚ Y BUSCADOR DE ALIMENTOS' : 'SCAN FOR YOUR INTERACTIVE MENU & FOOD SEARCH',
      { x: 126, y: yf - 26, size: 10.0, font: helveticaBold, color: navyPrimary }
    );
    drawWrappedBlock(
      fridgePage,
      isEs
        ? 'Abre tu guía digital interactiva en tu móvil para buscar cualquier alimento (Verde / Ámbar / Rojo), consultar tus 7 días de menú o compartirla con tu cocina.'
        : 'Open your live digital guide anytime on your phone to search any food (Green / Amber / Red), view your 7-day meals, or share with your chef.',
      { x: 126, y: yf - 44, size: 8.2, font: helvetica, color: darkSlate, maxWidth: fW - 180, lineHeight: 11.4, maxLines: 2 }
    );

    fridgePage.drawText(
      isEs
        ? 'Página 16 de 16 · Hoja Rápida para Nevera · Atlas Health Services'
        : 'Page 16 of 16 · One-Page Fridge Cheat Sheet · Atlas Health Services · www.atlashealthservices.com',
      { x: 36, y: 18, size: 7.0, font: helvetica, color: mutedSlate }
    );

    // =========================================================================
    // SECTION II: MERGE ORIGINAL 24GENETICS LABORATORY REPORT (IF REQUESTED)
    // =========================================================================
    if (effectiveIncludeOriginal) {
      let originalBytes = null;
      const candidateOriginalPath = path.join(process.cwd(), `public/reports/24genetics/${sampleId}_Nutrition.pdf`);
      const originalPdfPath = fs.existsSync(candidateOriginalPath) ? candidateOriginalPath : null;
      if (originalPdfPath) {
        try { originalBytes = fs.readFileSync(originalPdfPath); } catch { /* fallback CDN */ }
      }
      if (!originalBytes) {
        const candidateNutritionUrls = [
          storedReport?.nutritionPdfUrl || storedReport?.originalPdfUrl,
          `https://www.atlashealth-services.com/reports/24genetics/${encodeURIComponent(sampleId)}_Nutrition.pdf`,
          `https://med-peptides-app-27a3a.web.app/reports/24genetics/${encodeURIComponent(sampleId)}_Nutrition.pdf`,
        ].filter(Boolean);
        for (const cdnUrl of candidateNutritionUrls) {
          try {
            const res = await fetch(cdnUrl, { cache: 'force-cache' });
            if (res.ok) {
              originalBytes = Buffer.from(await res.arrayBuffer());
              break;
            }
          } catch { /* ignore */ }
        }
      }
      if (originalBytes) {
        // Divider Page (Section II Cover)
        const dividerPage = pdfDoc.addPage([595.28, 841.89]);
        const { width: dWidth, height: dHeight } = dividerPage.getSize();

        // Top Brand Accent Strip
        dividerPage.drawRectangle({
          x: 0,
          y: dHeight - 8,
          width: dWidth,
          height: 8,
          color: navyPrimary
        });
        dividerPage.drawRectangle({
          x: 0,
          y: dHeight - 12,
          width: dWidth,
          height: 4,
          color: tealAccent
        });

        // Background Border Card
        dividerPage.drawRectangle({
          x: 36,
          y: 48,
          width: dWidth - 72,
          height: dHeight - 96,
          color: lightBg,
          borderColor: cardBorder,
          borderWidth: 1.2
        });

        // Center Content Box (Section Overview)
        const boxTop = dHeight - 340;
        dividerPage.drawRectangle({
          x: 56,
          y: boxTop,
          width: dWidth - 112,
          height: 270,
          color: white,
          borderColor: tealAccent,
          borderWidth: 1.4
        });

        // Badge
        dividerPage.drawRectangle({
          x: 76,
          y: boxTop + 232,
          width: 320,
          height: 22,
          color: blueBg,
          borderColor: blueBorder,
          borderWidth: 0.8
        });
        dividerPage.drawText('SECTION II · 24GENETICS LABORATORY REPORT', {
          x: 88,
          y: boxTop + 238,
          size: 8.5,
          font: helveticaBold,
          color: navyPrimary
        });

        dividerPage.drawText('24Genetics DNA Nutrition Analysis', {
          x: 76,
          y: boxTop + 200,
          size: 19,
          font: helveticaBold,
          color: navyPrimary
        });

        dividerPage.drawText('Complete 55-Page Laboratory Report', {
          x: 76,
          y: boxTop + 180,
          size: 11,
          font: helveticaOblique,
          color: tealAccent
        });

        // Thin Separator
        dividerPage.drawLine({
          start: { x: 76, y: boxTop + 168 },
          end: { x: dWidth - 76, y: boxTop + 168 },
          thickness: 1,
          color: cardBorder
        });

        // Metadata grid
        dividerPage.drawText(`Patient: ${patientName}`, { x: 76, y: boxTop + 148, size: 9.5, font: helveticaBold, color: darkSlate });
        dividerPage.drawText(`${isEs ? 'ID de Muestra' : 'Specimen ID'}: ${sampleId}`, { x: 76, y: boxTop + 132, size: 9, font: helvetica, color: mutedSlate });
        dividerPage.drawText('Sequencing Technology: Illumina NGS Microarray Platform', { x: 76, y: boxTop + 116, size: 8.5, font: helvetica, color: mutedSlate });
        dividerPage.drawText('Laboratory Source: 24Genetics SL · Madrid, Spain', { x: 76, y: boxTop + 100, size: 8.5, font: helvetica, color: mutedSlate });

        // Generic Document Overview Box (without validation claims)
        dividerPage.drawRectangle({
          x: 76,
          y: boxTop + 12,
          width: dWidth - 152,
          height: 76,
          color: lightBg,
          borderColor: cardBorder,
          borderWidth: 0.8
        });

        dividerPage.drawText('DOCUMENT STRUCTURE & GENERAL OVERVIEW:', {
          x: 88,
          y: boxTop + 70,
          size: 8.0,
          font: helveticaBold,
          color: navyPrimary
        });
        dividerPage.drawText('• Section I: Personalized meal plan recommendations, daily routine & dietary selections.', {
          x: 88,
          y: boxTop + 54,
          size: 7.2,
          font: helvetica,
          color: darkSlate
        });
        dividerPage.drawText('• Section II: Full 55-page DNA Nutrition laboratory report issued by 24Genetics.', {
          x: 88,
          y: boxTop + 38,
          size: 7.2,
          font: helvetica,
          color: darkSlate
        });
        dividerPage.drawText('• Nutrition Scope: Complete nutritional predispositions, metabolic profiles & cofactors.', {
          x: 88,
          y: boxTop + 22,
          size: 7.2,
          font: helvetica,
          color: mutedSlate
        });

        // ---------------------------------------------------------------------
        // Quick Navigation Index Directory (Section II Key Pages)
        // ---------------------------------------------------------------------
        const dirTop = boxTop - 180;
        dividerPage.drawRectangle({
          x: 56,
          y: dirTop,
          width: dWidth - 112,
          height: 165,
          color: white,
          borderColor: cardBorder,
          borderWidth: 1.2
        });

        dividerPage.drawRectangle({
          x: 56,
          y: dirTop + 140,
          width: dWidth - 112,
          height: 25,
          color: rgb(241 / 255, 245 / 255, 249 / 255)
        });
        dividerPage.drawText('LABORATORY REPORT DIRECTORY · KEY FINDING SECTIONS', {
          x: 72,
          y: dirTop + 148,
          size: 8.0,
          font: helveticaBold,
          color: navyPrimary
        });

        const tocItems = [
          {
            title: '1. Dietary Effectiveness & Weight Control (Mediterranean vs Low-Carb)',
            sub: 'Low-carb responsiveness, fat/carb energy efficiency, satiety index and BMI predispositions',
            page: 'PDF P. 16-29',
            orig: '(Doc P. 11-24)'
          },
          {
            title: '2. Nutrigenomic Sensitivities & Food Intolerances (Lactose, Gluten, Salt, DAO)',
            sub: 'Lactose intolerance, salt-sensitive hypertension, DAO histamine metabolism & coeliac risk',
            page: 'PDF P. 30-38',
            orig: '(Doc P. 25-33)'
          },
          {
            title: '3. Micronutrient Metabolism & Co-Factors (Folate B9, D, B6, Iron, Calcium, Zn)',
            sub: 'MTHFR methylation, GC vitamin D carrier, B-complex and essential cellular minerals',
            page: 'PDF P. 39-51',
            orig: '(Doc P. 34-46)'
          },
          {
            title: '4. Lipids, Cardiovascular & Caffeine Metabolism (Cholesterol, Triglycerides, Coffee)',
            sub: 'LDL cholesterol regulation, hepatic triglyceride clearance, omega-6 and caffeine half-life',
            page: 'PDF P. 52-59',
            orig: '(Doc P. 47-54)'
          }
        ];

        let tocY = dirTop + 115;
        tocItems.forEach((item) => {
          dividerPage.drawText(item.title, {
            x: 72,
            y: tocY,
            size: 7.6,
            font: helveticaBold,
            color: darkSlate
          });

          // Page Badge on Right (Showing Real PDF page + Original 24Genetics report page)
          const pBadgeW = 100;
          dividerPage.drawRectangle({
            x: dWidth - 56 - pBadgeW - 16,
            y: tocY - 3,
            width: pBadgeW,
            height: 14,
            color: rgb(240 / 255, 253 / 255, 250 / 255),
            borderColor: tealAccent,
            borderWidth: 0.8
          });
          dividerPage.drawText(`${item.page} ${item.orig}`, {
            x: dWidth - 56 - pBadgeW - 10,
            y: tocY + 1,
            size: 6.2,
            font: helveticaBold,
            color: tealAccent
          });

          dividerPage.drawText(item.sub, {
            x: 72,
            y: tocY - 11,
            size: 6.6,
            font: helvetica,
            color: mutedSlate
          });

          tocY -= 28;
        });

        // Bottom QR & Footer on Divider Page
        if (qrImage) {
          dividerPage.drawImage(qrImage, {
            x: dWidth - 56 - 42,
            y: 58,
            width: 38,
            height: 38
          });
          dividerPage.drawText('Scan to open online portal', {
            x: dWidth - 56 - 150,
            y: 72,
            size: 6.2,
            font: helveticaOblique,
            color: mutedSlate
          });
        }

        dividerPage.drawText('Personalized Genomic Dossier · 24Genetics Laboratory Report begins on next page', {
          x: 56,
          y: 65,
          size: 7.5,
          font: helveticaOblique,
          color: mutedSlate
        });

        // Append 55 Original Nutrition Pages
        const originalPdf = await PDFDocument.load(originalBytes);
        const copiedPages = await pdfDoc.copyPages(originalPdf, originalPdf.getPageIndices());
        copiedPages.forEach((page) => pdfDoc.addPage(page));

        // Append Original 24Genetics Ancestry PDF Pages dynamically when available for this sample
        {
          let ancestryBytes = null;
          const ancestryPdfPath = path.join(process.cwd(), `public/reports/24genetics/${sampleId}_Ancestry.pdf`);
          if (fs.existsSync(ancestryPdfPath)) {
            try { ancestryBytes = fs.readFileSync(ancestryPdfPath); } catch { /* fallback CDN */ }
          }
          if (!ancestryBytes) {
            const candidateAncestryUrls = [
              storedReport?.ancestryPdfUrl,
              `https://www.atlashealth-services.com/reports/24genetics/${encodeURIComponent(sampleId)}_Ancestry.pdf`,
              `https://med-peptides-app-27a3a.web.app/reports/24genetics/${encodeURIComponent(sampleId)}_Ancestry.pdf`,
            ].filter(Boolean);
            for (const cdnUrl of candidateAncestryUrls) {
              try {
                const ancRes = await fetch(cdnUrl, { cache: 'force-cache' });
                if (ancRes.ok) {
                  ancestryBytes = Buffer.from(await ancRes.arrayBuffer());
                  break;
                }
              } catch { /* ignore */ }
            }
          }
          if (ancestryBytes) {
            const ancPdf = await PDFDocument.load(ancestryBytes);
            const ancPages = await pdfDoc.copyPages(ancPdf, ancPdf.getPageIndices());
            ancPages.forEach((p) => pdfDoc.addPage(p));
          }
        }
      }
    }

    const pdfBytes = await pdfDoc.save();
  return pdfBytes;
}
