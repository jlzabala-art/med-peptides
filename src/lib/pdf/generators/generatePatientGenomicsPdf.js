import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fs from 'fs';
import path from 'path';
import QRCode from 'qrcode';
import {
  GALENIC_COMPATIBILITY_ANALYSIS,
  CLINICAL_PILLARS,
  THREE_CAPSULE_PROTOCOL,
  CONCRETE_DIET_GUIDELINES,
  TREATMENT_CYCLE,
  COMMERCIAL_LOCAL_SUPPLEMENTS,
  PRESCRIPTION_COMPARISON,
  evaluateNutrigenomicProfile
} from '@/data/genomics/clinicalNutrigenomicEngine';
import { getGenomicReport } from '@/services/genomicsRepository';
import {
  patchPdfDoc,
  fitSingleLineByWord,
  drawWrappedBlock,
  drawPdfDonutGauge,
  drawPdfRadarChart,
  pdfColors
} from '@/lib/pdf/clinicalPdfKit';
import { drawGeneBitesAssociation } from '@/lib/pdf/drawGeneBitesAssociation';

export async function generatePatientGenomicsPdf({
  sampleId,
  patientName,
  doctorNameParam,
  clinicName,
  isOptionA,
  includeOriginal = false,
  audience = 'patient',
  nutritionistToken = null,
  lang = 'en',
  anthropometricsOverride = null
}) {
    const isEs = lang === 'es';
    const isNutritionist = audience === 'nutritionist';
    const effectiveIncludeOriginal = isNutritionist && includeOriginal;
    // Canonical repository lookup (Firestore & 4-tier cache cascade)
    const storedReport = await getGenomicReport(sampleId);
    const resolvedPatient = storedReport?.patientName || patientName;
    const resolvedDoctor = storedReport?.doctor || doctorNameParam;
    const resolvedClinic = storedReport?.clinic || clinicName;
    const resolvedSnps = storedReport?.snps;
    const resolvedAncestry = storedReport?.ancestry;

    // Dynamic genotype & ancestry evaluation
    const gProfile = evaluateNutrigenomicProfile({
      patient: resolvedPatient,
      sampleCode: sampleId,
      clinic: resolvedClinic,
      doctor: resolvedDoctor,
      genotypes: resolvedSnps,
      nativeTraits: storedReport?.nativeTraits,
      rawGsa24Snps: storedReport?.rawGsa24Snps,
      anthropometrics: anthropometricsOverride || storedReport?.anthropometrics,
      ancestry: resolvedAncestry
    });
    const gEval = gProfile.genotypesEvaluated;
    const isMthfrRisk = gEval.MTHFR === 'TT' || gEval.MTHFR === 'CT';
    const isMthfrSevere = gEval.MTHFR === 'TT';
    const isGcVitDRisk = gEval.GC === 'CC' || gEval.GC === 'CG';
    const _isVitERisk = gEval.ZPR1 === 'CG' || gEval.ZPR1 === 'GG' || gEval.CYP4F2 === 'TC' || gEval.CYP4F2 === 'CC';
    const isLactoseIntolerant = gEval.MCM6 === 'AG' || gEval.MCM6 === 'GG';
    const doctorName = gProfile.patient.doctor || resolvedDoctor || (isEs ? 'Especialista en Nutrigenómica' : 'Lead Nutrigenomics Specialist');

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
      gcpBorder,
      alertRed,
      badgeRedBg,
      amberDark,
      amberBg,
      blueDark,
      blueBg,
      emeraldDark,
      emeraldBg,
      purpleDark,
      purpleBg,
      white
    } = pdfColors;

    // =========================================================================
    // PAGE 1: PATIENT CLINICAL & NUTRIGENOMIC GUIDE (COPIA PARA EL PACIENTE)
    // =========================================================================
    const page1 = pdfDoc.addPage([595.28, 841.89]); // A4 standard
    const { width: p1Width, height: p1Height } = page1.getSize();

    // Top Brand Accent Strip
    page1.drawRectangle({
      x: 0,
      y: p1Height - 8,
      width: p1Width,
      height: 8,
      color: tealAccent
    });

    // Header Area: Left Title & Right Role Badge
    let y = p1Height - 34;

    page1.drawText('ATLAS HEALTH SERVICES · PRECISION NUTRITION PLATFORM', {
      x: 36,
      y,
      size: 11,
      font: helveticaBold,
      color: navyPrimary
    });

    // Page 1 Role Badge (PATIENT COPY)
    const p1Badge = 'PAGE 1 OF 3 · PATIENT NUTRITION GUIDE';
    const p1BadgeWidth = helveticaBold.widthOfTextAtSize(p1Badge, 7) + 14;
    page1.drawRectangle({
      x: p1Width - 36 - p1BadgeWidth,
      y: y - 3,
      width: p1BadgeWidth,
      height: 16,
      color: rgb(240 / 255, 253 / 255, 250 / 255),
      borderColor: tealAccent,
      borderWidth: 1
    });
    page1.drawText(p1Badge, {
      x: p1Width - 36 - p1BadgeWidth + 7,
      y: y + 2,
      size: 7,
      font: helveticaBold,
      color: tealAccent
    });

    y -= 14;
    page1.drawText('PERSONALIZED GENOMIC HEALTH PLAN · 60-DAY NUTRITION PROTOCOL', {
      x: 36,
      y,
      size: 9.5,
      font: helveticaBold,
      color: darkSlate
    });

    y -= 11;
    page1.drawText('Individualized Translation Based on Your 24Genetics Nutrition Report · 3-Capsule Patient Schedule', {
      x: 36,
      y,
      size: 7.5,
      font: helveticaBold,
      color: tealAccent
    });

    y -= 8;
    page1.drawLine({
      start: { x: 36, y },
      end: { x: p1Width - 36, y },
      thickness: 1,
      color: cardBorder
    });

    // Patient Dossier Mini-Banner (Google Cloud Console Metadata Summary Pattern)
    y -= 42;
    page1.drawRectangle({
      x: 36,
      y,
      width: p1Width - 72,
      height: 38,
      color: lightBg,
      borderColor: gcpBorder,
      borderWidth: 0.8
    });

    // Top subtle strip for labels
    page1.drawRectangle({
      x: 36,
      y: y + 25,
      width: p1Width - 72,
      height: 13,
      color: rgb(241 / 255, 245 / 255, 249 / 255)
    });

    // Vertical column dividers
    [165, 290, 410].forEach(divX => {
      page1.drawLine({
        start: { x: divX, y },
        end: { x: divX, y: y + 38 },
        thickness: 0.6,
        color: gcpBorder
      });
    });

    // Col 1: Patient
    page1.drawText('PATIENT NAME', { x: 44, y: y + 28, size: 5.8, font: helveticaBold, color: mutedSlate });
    page1.drawText(patientName, { x: 44, y: y + 11, size: 8.5, font: helveticaBold, color: darkSlate, maxWidth: 115 });
    page1.drawText('Verified DNA Specimen', { x: 44, y: y + 3, size: 5.6, font: helvetica, color: tealAccent });

    // Col 2: Specimen
    page1.drawText('SPECIMEN / LAB ID', { x: 173, y: y + 28, size: 5.8, font: helveticaBold, color: mutedSlate });
    page1.drawText(sampleId, { x: 173, y: y + 11, size: 8.0, font: helveticaBold, color: darkSlate });
    page1.drawText('24Genetics CE-IVD Lab', { x: 173, y: y + 3, size: 5.6, font: helvetica, color: mutedSlate });

    // Col 3: Protocol Duration
    page1.drawText('PROTOCOL DURATION', { x: 298, y: y + 28, size: 5.8, font: helveticaBold, color: mutedSlate });
    page1.drawText('60-Day Initial Cycle', { x: 298, y: y + 11, size: 8.0, font: helveticaBold, color: tealAccent });
    page1.drawText('Size 0 Regimen (Re-test 60d)', { x: 298, y: y + 3, size: 5.6, font: helvetica, color: mutedSlate });

    // Col 4: Dispensing Standard
    page1.drawText('DISPENSING STANDARD', { x: 418, y: y + 28, size: 5.8, font: helveticaBold, color: mutedSlate });
    page1.drawText('Size 0 Magistral Caps', { x: 418, y: y + 11, size: 8.0, font: helveticaBold, color: navyPrimary });
    page1.drawText('100% Lactose-Free HPMC', { x: 418, y: y + 3, size: 5.6, font: helvetica, color: tealAccent });

    // Section 1: How This Report Is Organized (3-Page Step-by-Step Guide)
    y -= 28;
    const noticeH = 34;
    page1.drawRectangle({
      x: 36,
      y: y - noticeH,
      width: p1Width - 72,
      height: noticeH,
      color: rgb(232 / 255, 240 / 255, 254 / 255), // GCP Blue Tint #e8f0fe
      borderColor: gcpBorder,
      borderWidth: 0.8
    });
    // Left Accent Bar (Google Cloud Console Callout Style)
    page1.drawRectangle({
      x: 36,
      y: y - noticeH,
      width: 3.5,
      height: noticeH,
      color: rgb(26 / 255, 115 / 255, 232 / 255) // #1a73e8
    });
    page1.drawText('HOW THIS REPORT IS ORGANIZED — YOUR 3-PAGE STEP-BY-STEP GUIDE', {
      x: 46,
      y: y - 10,
      size: 6.8,
      font: helveticaBold,
      color: rgb(26 / 255, 115 / 255, 232 / 255)
    });
    const roadmapCols = [
      { step: 'PAGE 1 · YOUR DNA IN PLAIN ENGLISH', desc: 'Your 4 body priorities & daily routine [For You]' },
      { step: 'PAGE 2 · OPTION A: LOCAL PHARMACY', desc: 'Ready-made bottles if you prefer retail [For Pharmacy]' },
      { step: 'PAGE 3 · OPTION B: 3-CAPSULE ORDER', desc: 'All-in-one custom pharmacy formula [For Doctor / Lab]' }
    ];
    const rmColW = (p1Width - 96) / 3;
    roadmapCols.forEach((rm, rIdx) => {
      const rx = 46 + rIdx * rmColW;
      page1.drawText(rm.step, {
        x: rx,
        y: y - 20,
        size: 5.8,
        font: helveticaBold,
        color: navyPrimary
      });
      page1.drawText(rm.desc, {
        x: rx,
        y: y - 29,
        size: 5.5,
        font: helvetica,
        color: darkSlate
      });
    });

    // The 4 Functional DNA Pillars (Circadian 24h Sequence with Visual Efficiency Gauges)
    y -= (noticeH + 10);
    page1.drawText('1. Your DNA Priorities in Plain Language (Morning to Night)', {
      x: 36,
      y,
      size: 9.5,
      font: helveticaBold,
      color: navyPrimary
    });

    const pillarCardDefs = [
      {
        circadianSlot: '08:00 AM · MORNING FASTING',
        circadianBg: rgb(240 / 255, 253 / 255, 250 / 255), // Soft Mint
        pillarTag: 'GUT DIGESTION & LACTOSE (Genes MCM6 / LCT)',
        title: 'Dairy Digestion & Gut Protection',
        status: 'LACTOSE SENSITIVE',
        statusColor: blueDark,
        statusBg: blueBg,
        baselinePct: 0.25,
        why: 'Your body makes less lactase enzyme in adulthood, so regular cow milk can cause bloating; your gut flora benefits from daily support.',
        assignedFormulation: 'Morning Capsule (Dose 1 · Acid-resistant vegetable capsule with 15 Billion live probiotics LGG + BB-12)',
        clinicalGoal: 'Delivers live friendly bacteria safely past stomach acid; swap regular cow milk for sheep/goat A2 dairy or lactose-free options.'
      },
      {
        circadianSlot: '01:30 PM · MIDDAY WITH FOOD',
        circadianBg: rgb(254 / 255, 243 / 255, 199 / 255), // Soft Amber
        pillarTag: 'STEADY BLOOD SUGAR & ENERGY (Genes TCF7L2 / FTO / IRS1)',
        title: 'Steady Blood Sugar & Post-Meal Energy',
        status: 'CARB SENSITIVE',
        statusColor: amberDark,
        statusBg: amberBg,
        baselinePct: 0.40,
        why: 'White bread, rice, and sweets trigger fast blood sugar spikes, leading to afternoon tiredness and easier waist fat storage.',
        assignedFormulation: '1-2-3 Plate Order Rule (Vegetables first -> Protein second -> Whole carbs last)',
        clinicalGoal: 'Reduces post-meal blood sugar spikes by up to 45% naturally through food order, keeping afternoon energy steady.'
      },
      {
        circadianSlot: '01:30 PM · MIDDAY WITH FOOD',
        circadianBg: isMthfrRisk ? rgb(254 / 255, 242 / 255, 242 / 255) : emeraldBg, // Soft Red or Soft Green
        pillarTag: `ACTIVE VITAMINS & VITALITY (Gene MTHFR ${gEval.MTHFR || 'C677T'})`,
        title: isMthfrRisk ? 'Active B-Vitamins & Daily Cellular Energy' : 'Cellular Methylation & Daily Vitality',
        status: isMthfrRisk ? 'ACTIVE FOLATE NEEDED' : 'METHYLATION OPTIMAL',
        statusColor: isMthfrRisk ? alertRed : emeraldDark,
        statusBg: isMthfrRisk ? badgeRedBg : emeraldBg,
        baselinePct: isMthfrSevere ? 0.30 : isMthfrRisk ? 0.65 : 1.0,
        why: isMthfrRisk
          ? 'Your liver converts synthetic "folic acid" slowly (~30% efficiency), so you need natural pre-activated B-vitamins.'
          : 'Your MTHFR gene functions normally (wild-type GG). Natural dietary folates maintain optimal methylation without high-dose synthetic supplements.',
        assignedFormulation: isMthfrRisk
          ? 'Breakfast Capsule (Dose 2 · With healthy fat) — Active Natural Folate (L-5-MTHF) + B2 + Active B12 + B6'
          : 'Standard Diet & Whole Greens (Spinach, arugula, pasture eggs) — Standard daily micronutrient support.',
        clinicalGoal: isMthfrRisk
          ? 'Provides ready-to-use folate and B-vitamins directly to your cells for daily energy and cardiovascular health.'
          : 'Maintains balanced homocysteine and normal cellular vitality through whole-food nutrition.'
      },
      {
        circadianSlot: isEs ? '22:30 · NOCHE ANTES DE DORMIR' : '10:30 PM · EVENING BEDTIME',
        circadianBg: rgb(243 / 255, 232 / 255, 255 / 255), // Soft Purple
        pillarTag: `VITAMIN D, BONES & DEEP SLEEP (24G · GC ${gEval.GC || 'TC'} / ADORA2A ${gEval.ADORA2A})`,
        title: isEs
          ? (isGcVitDRisk ? 'Transporte de Vitamina D y Sueño Reparador' : 'Ritmo Circadiano, Vitamina D y Descanso Nocturno')
          : (isGcVitDRisk ? 'Vitamin D Transport & Restorative Night Sleep' : 'Circadian Rhythm & Neuro-Sleep Architecture'),
        status: isEs
          ? (isGcVitDRisk ? 'VITAMINA D Y SUEÑO' : 'SUEÑO Y ADENOSINA')
          : (isGcVitDRisk ? 'VITAMIN D & SLEEP' : 'SLEEP & ADENOSINE SUPPORT'),
        statusColor: purpleDark,
        statusBg: purpleBg,
        baselinePct: isGcVitDRisk ? 0.35 : 0.85,
        why: isEs
          ? 'Tu proteína transportadora de Vitamina D (GC) y sensibilidad a adenosina (ADORA2A) se benefician de D3 + K2 con desayuno y magnesio suave por la noche.'
          : (isGcVitDRisk
              ? 'Your Vitamin D binding protein (GC) benefits from steady daily D3 + K2 with healthy fats, while gentle evening magnesium calms your nervous system.'
              : 'Your Vitamin D binding protein (GC) baseline is favorable. Gentle evening magnesium & L-Theanine support restorative deep sleep and balance caffeine sensitivity.'),
        assignedFormulation: isEs
          ? 'Cápsula Desayuno (D3 2.000 UI + K2 100µg) y Cápsulas Noche (Magnesio Bisglicinato 150mg + L-Teanina 200mg)'
          : 'Breakfast Capsule (D3 2,000 IU + K2 100µg) & Evening Capsules (Gentle Magnesium 150mg + L-Theanine 200mg)',
        clinicalGoal: isEs
          ? 'Apoya huesos e inmunidad de día y relajación muscular y mental profunda durante la noche.'
          : 'Supports strong bones and immunity by day, and deep, uninterrupted muscle and mental relaxation at night.'
      }
    ];

    y -= 14;
    pillarCardDefs.forEach((p) => {
      const cardHeight = 72;
      page1.drawRectangle({
        x: 36,
        y: y - cardHeight,
        width: p1Width - 72,
        height: cardHeight,
        color: white,
        borderColor: cardBorder,
        borderWidth: 1
      });

      // Left Accent Strip
      page1.drawRectangle({
        x: 36,
        y: y - cardHeight,
        width: 4,
        height: cardHeight,
        color: p.statusColor
      });

      // Circadian Badge (Time & Context)
      const circW = helveticaBold.widthOfTextAtSize(p.circadianSlot, 6.0) + 10;
      page1.drawRectangle({
        x: 46,
        y: y - 13,
        width: circW,
        height: 11,
        color: p.circadianBg,
        borderColor: p.statusColor,
        borderWidth: 0.5
      });
      page1.drawText(p.circadianSlot, {
        x: 51,
        y: y - 9.5,
        size: 5.8,
        font: helveticaBold,
        color: p.statusColor
      });

      // Pillar Tag
      page1.drawText(p.pillarTag, {
        x: 46 + circW + 6,
        y: y - 10,
        size: 7.2,
        font: helveticaBold,
        color: tealAccent
      });

      // Right Side: Status Pill & Visual Genetic Efficiency Gauge
      const pillWidth = helveticaBold.widthOfTextAtSize(p.status, 6.2) + 10;
      page1.drawRectangle({
        x: p1Width - 44 - pillWidth,
        y: y - 14,
        width: pillWidth,
        height: 12,
        color: p.statusBg,
        borderColor: p.statusColor,
        borderWidth: 0.5
      });
      page1.drawText(p.status, {
        x: p1Width - 44 - pillWidth + 5,
        y: y - 10.5,
        size: 6.2,
        font: helveticaBold,
        color: p.statusColor
      });

      // Visual Genetic Efficiency Gauge (Track + Baseline Fill + Corrected Target)
      const gaugeW = 64;
      const gaugeH = 5.5;
      const gaugeX = p1Width - 44 - gaugeW;
      const gaugeY = y - 24;

      // Gauge background track
      page1.drawRectangle({
        x: gaugeX,
        y: gaugeY,
        width: gaugeW,
        height: gaugeH,
        color: rgb(241 / 255, 245 / 255, 249 / 255),
        borderColor: rgb(203 / 255, 213 / 255, 225 / 255),
        borderWidth: 0.6
      });

      // Baseline efficiency fill (Deficiency state)
      const fillW = Math.round(gaugeW * p.baselinePct);
      page1.drawRectangle({
        x: gaugeX,
        y: gaugeY,
        width: fillW,
        height: gaugeH,
        color: p.statusColor
      });

      // Target tick line at 100%
      page1.drawLine({
        start: { x: gaugeX + gaugeW, y: gaugeY - 1 },
        end: { x: gaugeX + gaugeW, y: gaugeY + gaugeH + 1 },
        thickness: 1.2,
        color: emeraldDark
      });

      // Gauge Label Text
      const gaugeLabel = `${Math.round(p.baselinePct * 100)}% Base -> 100% Target`;
      const gLabelW = helveticaBold.widthOfTextAtSize(gaugeLabel, 5.4);
      page1.drawText(gaugeLabel, {
        x: gaugeX - gLabelW - 5,
        y: gaugeY + 1,
        size: 5.4,
        font: helveticaBold,
        color: darkSlate
      });

      // Title
      page1.drawText(p.title, {
        x: 46,
        y: y - 24,
        size: 8.8,
        font: helveticaBold,
        color: darkSlate
      });

      // Safe font-fitting helper
      const fitTextSize = (txt, font, baseSize, maxW) => {
        let s = baseSize;
        while (s > 6.4 && font.widthOfTextAtSize(txt, s) > maxW) {
          s -= 0.1;
        }
        return s;
      };

      const maxCardTextWidth = p1Width - 96;

      // Why Text (DNA Finding in plain language)
      const whyStr = `DNA Finding: ${p.why}`;
      const whySize = fitTextSize(whyStr, helvetica, 7.8, maxCardTextWidth);
      page1.drawText(whyStr, {
        x: 46,
        y: y - 36,
        size: whySize,
        font: helvetica,
        color: darkSlate,
        maxWidth: maxCardTextWidth
      });

      // Galenic Support Cross-Reference
      const supportStr = `Targeted Support: ${p.assignedFormulation}`;
      const supportSize = fitTextSize(supportStr, helveticaBold, 7.6, maxCardTextWidth);
      page1.drawText(supportStr, {
        x: 46,
        y: y - 48,
        size: supportSize,
        font: helveticaBold,
        color: navyPrimary,
        maxWidth: maxCardTextWidth
      });

      // Clinical Objective
      const goalStr = `Wellness Goal: ${p.clinicalGoal}`;
      const goalSize = fitTextSize(goalStr, helveticaOblique, 7.2, maxCardTextWidth);
      page1.drawText(goalStr, {
        x: 46,
        y: y - 60,
        size: goalSize,
        font: helveticaOblique,
        color: mutedSlate,
        maxWidth: maxCardTextWidth
      });

      y -= cardHeight + 8;
    });

    // Section 2: Patient Daily Compounded Schedule (Revised Per Pharmacist Review)
    y -= 6;
    page1.drawText('2. Your Simple Daily Capsule Routine (3 Moments of the Day)', {
      x: 36,
      y,
      size: 9.8,
      font: helveticaBold,
      color: navyPrimary
    });

    y -= 14;
    const scheduleBoxWidth = (p1Width - 72 - 16) / 3;

    const patientIntakeSchedule = [
      {
        capName: 'DOSE 1: UPON WAKING',
        targetPillars: 'Gut Shield · Live Probiotics (LGG + BB-12)',
        time: '15–30 min Before Breakfast (Empty Stomach)',
        rule: 'Take 1 capsule (Dose 1) with a glass of water. Special acid-resistant vegetable capsules protect live bacteria past stomach acid.'
      },
      {
        capName: 'DOSE 2: BREAKFAST',
        targetPillars: 'Morning Vitality · Active Folate + D3 & K2',
        time: 'With Breakfast (Include Healthy Fats)',
        rule: 'Take 1 capsule (Dose 2) with eggs, avocado, or olive oil. Healthy fats help your body absorb Vitamins D3 and K2.'
      },
      {
        capName: 'DOSE 3: BEDTIME (2 Caps)',
        targetPillars: 'Night Calm · Gentle Magnesium + L-Theanine',
        time: '30–60 min Before Bedtime (2 Capsules)',
        rule: 'Take 2 capsules (Dose 3) with water before sleep. Relaxes muscles and calms evening mind activity for deep sleep.'
      }
    ];

    const boxHeight = 84;
    patientIntakeSchedule.forEach((sch, sIdx) => {
      const boxX = 36 + sIdx * (scheduleBoxWidth + 8);

      page1.drawRectangle({
        x: boxX,
        y: y - boxHeight,
        width: scheduleBoxWidth,
        height: boxHeight,
        color: lightBg,
        borderColor: sIdx === 0 ? tealAccent : (sIdx === 1 ? navyPrimary : rgb(30 / 255, 58 / 255, 138 / 255)),
        borderWidth: 0.8
      });

      // Header strip
      page1.drawRectangle({
        x: boxX,
        y: y - 20,
        width: scheduleBoxWidth,
        height: 20,
        color: rgb(241 / 255, 245 / 255, 249 / 255)
      });

      page1.drawText(sch.capName, {
        x: boxX + 8,
        y: y - 14,
        size: 7.2,
        font: helveticaBold,
        color: sIdx === 0 ? tealAccent : navyPrimary
      });

      page1.drawText(sch.targetPillars, {
        x: boxX + 8,
        y: y - 32,
        size: 6.2,
        font: helveticaBold,
        color: tealAccent
      });

      page1.drawText(sch.time, {
        x: boxX + 8,
        y: y - 44,
        size: 6.5,
        font: helveticaBold,
        color: darkSlate
      });

      page1.drawText(sch.rule, {
        x: boxX + 8,
        y: y - 56,
        size: 5.8,
        font: helvetica,
        color: mutedSlate,
        maxWidth: scheduleBoxWidth - 16,
        lineHeight: 7.6
      });
    });

    y -= (boxHeight + 14);

    // Section 3: High-Adherence Patient Dietary Guidelines (Clean GCP Card, Zero Overlap)
    const dietH = 106;
    page1.drawRectangle({
      x: 36,
      y: y - dietH,
      width: p1Width - 72,
      height: dietH,
      color: white,
      borderColor: gcpBorder,
      borderWidth: 1
    });

    // Top Header Strip
    page1.drawRectangle({
      x: 36,
      y: y - 20,
      width: p1Width - 72,
      height: 20,
      color: rgb(248 / 255, 250 / 255, 252 / 255)
    });

    page1.drawText('3. FOUR CORE PATIENT DIETARY RULES (PLAIN-ENGLISH ACTION GUIDE)', {
      x: 48,
      y: y - 14,
      size: 8.5,
      font: helveticaBold,
      color: navyPrimary
    });

    const dietRules = [
      {
        num: '1',
        title: 'Plate Order (Vegetables First):',
        text: 'Eat greens/fiber first -> protein second -> carbs last. Smooths insulin and prevents energy crashes.'
      },
      {
        num: '2',
        title: 'Carb Limit (Under 40g Net):',
        text: 'Keep carbs under 40g per meal. Avoid sugary soft drinks, bottled juices, and white flour pastries.'
      },
      {
        num: '3',
        title: 'Gut Microbiota (Dairy-Free):',
        text: 'Choose coconut kefir, fermented vegetables, and cooled potatoes to nourish your Bifidobacteria.'
      },
      {
        num: '4',
        title: isEs ? 'Corte de Cafeína (Antes de las 12:00):' : 'Caffeine Cut-Off (Before 12 PM):',
        text: isEs
          ? `Sensibilidad ADORA2A (${gEval.ADORA2A}): Limita café, té y estimulantes antes del mediodía para proteger el sueño profundo.`
          : `ADORA2A (${gEval.ADORA2A}) caffeine sensitivity: Stop coffee, tea, and stimulants by 12:00 noon to safeguard deep sleep.`
      }
    ];

    let rY = y - 36;
    dietRules.forEach(r => {
      // Number badge pill
      page1.drawRectangle({
        x: 48,
        y: rY - 2,
        width: 14,
        height: 12,
        color: rgb(240 / 255, 253 / 255, 250 / 255),
        borderColor: tealAccent,
        borderWidth: 0.8
      });
      page1.drawText(r.num, {
        x: 53,
        y: rY + 1,
        size: 7.2,
        font: helveticaBold,
        color: tealAccent
      });

      // Title
      page1.drawText(r.title, {
        x: 68,
        y: rY + 1,
        size: 7.4,
        font: helveticaBold,
        color: darkSlate
      });

      const tWidth = helveticaBold.widthOfTextAtSize(r.title, 7.4);

      // Body text starting cleanly after title with strict maxWidth
      page1.drawText(r.text, {
        x: 68 + tWidth + 6,
        y: rY + 1,
        size: 7.0,
        font: helvetica,
        color: mutedSlate,
        maxWidth: p1Width - (68 + tWidth + 6) - 46
      });

      rY -= 19;
    });

    y -= (dietH + 12);

    // Section 4: Clinical Quality & Laboratory Accreditation Banner
    const accredH = 34;
    page1.drawRectangle({
      x: 36,
      y: y - accredH,
      width: p1Width - 72,
      height: accredH,
      color: lightBg,
      borderColor: cardBorder,
      borderWidth: 0.8
    });

    page1.drawText('ACCREDITED EUROPEAN GENETICS LAB · ILLUMINA INFINIUM GSA-24 PLATFORM', {
      x: 48,
      y: y - 13,
      size: 6.8,
      font: helveticaBold,
      color: navyPrimary
    });

    page1.drawText('Genomic DNA analyzed with laboratory-grade Illumina Infinium Global Screening Array (Madrid, Spain). Verified ISO 15189 and CE-IVD bioinformatic workflow.', {
      x: 48,
      y: y - 25,
      size: 6.0,
      font: helvetica,
      color: mutedSlate,
      maxWidth: p1Width - 96
    });

    // QR Code for Digital Interactive Portal (Asymmetric: Nutritionist QR vs Patient QR)
    const portalBaseUrl = 'https://www.atlashealth-services.com/patient/dna-report';
    const patientPortalUrl = `${portalBaseUrl}?patient=${encodeURIComponent(patientName)}&sample=${encodeURIComponent(sampleId)}`;
    const portalUrl = (isNutritionist && nutritionistToken)
      ? `${patientPortalUrl}&view=nutritionist&nt=${encodeURIComponent(nutritionistToken)}`
      : patientPortalUrl;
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

    // Page 1 Footer
    page1.drawText('Page 1 of 3 · Personalized Nutrition & DNA Guide · Turn to Page 2 for Local OTC & Page 3 for Custom Formula', {
      x: 36,
      y: 18,
      size: 7,
      font: helvetica,
      color: mutedSlate
    });

    if (qrImage) {
      page1.drawImage(qrImage, {
        x: p1Width - 36 - 32,
        y: 8,
        width: 30,
        height: 30
      });
      page1.drawText('Digital Portal', {
        x: p1Width - 36 - 88,
        y: 21,
        size: 5.8,
        font: helveticaBold,
        color: navyPrimary
      });
      page1.drawText('Scan to view online ->', {
        x: p1Width - 36 - 88,
        y: 13,
        size: 5.4,
        font: helvetica,
        color: mutedSlate
      });
    }

    await drawGeneBitesAssociation(pdfDoc, page1, {
      isEs,
      font: helvetica,
      color: mutedSlate,
      y: 14,
      rightMargin: qrImage ? 132 : 36,
    });

    // =========================================================================
    // PAGE 2: PATHWAY 1 · PERSONALIZED COMMERCIAL SUPPLEMENT RECOMMENDATION (OTC)
    // =========================================================================
    const page2 = pdfDoc.addPage([595.28, 841.89]);
    const { width: p2Width, height: p2Height } = page2.getSize();

    // Top Brand Accent Strip (Teal for nutrition & commercial wellness guidance)
    page2.drawRectangle({
      x: 0,
      y: p2Height - 8,
      width: p2Width,
      height: 8,
      color: tealAccent
    });

    let y2 = p2Height - 26;

    // Page 2 Header
    page2.drawText('ATLAS HEALTH SERVICES · PRECISION NUTRITION PLATFORM', {
      x: 36,
      y: y2,
      size: 8.5,
      font: helveticaBold,
      color: navyPrimary
    });

    const p2Badge = 'PAGE 2 OF 3 · PATHWAY 1: COMMERCIAL OTC SUPPLEMENTS';
    const p2BadgeWidth = helveticaBold.widthOfTextAtSize(p2Badge, 6.8) + 14;
    page2.drawRectangle({
      x: p2Width - 36 - p2BadgeWidth,
      y: y2 - 3,
      width: p2BadgeWidth,
      height: 15,
      color: rgb(240 / 255, 253 / 255, 250 / 255),
      borderColor: tealAccent,
      borderWidth: 1
    });
    page2.drawText(p2Badge, {
      x: p2Width - 36 - p2BadgeWidth + 7,
      y: y2 + 2,
      size: 6.8,
      font: helveticaBold,
      color: tealAccent
    });

    y2 -= 16;
    page2.drawText('PERSONALIZED MULTIVITAMIN & SUPPLEMENT RECOMMENDATION', {
      x: 36,
      y: y2,
      size: 11.5,
      font: helveticaBold,
      color: darkSlate
    });

    y2 -= 11;
    page2.drawText('Genetically Matched Over-the-Counter Supplements Available at Licensed Local Pharmacies', {
      x: 36,
      y: y2,
      size: 7.2,
      font: helvetica,
      color: mutedSlate
    });

    y2 -= 8;
    page2.drawLine({
      start: { x: 36, y: y2 },
      end: { x: p2Width - 36, y: y2 },
      thickness: 1,
      color: cardBorder
    });

    // Metadata Ribbon
    y2 -= 12;
    page2.drawText(`PATIENT: ${patientName} (Specimen: ${sampleId})   |   SCOPE: International Clinical OTC Guide   |   PROTOCOL: 60-Day Commercial OTC Regimen`, {
      x: 36,
      y: y2,
      size: 7.2,
      font: helveticaBold,
      color: tealAccent
    });

    y2 -= 8;
    page2.drawLine({
      start: { x: 36, y: y2 },
      end: { x: p2Width - 36, y: y2 },
      thickness: 0.8,
      color: cardBorder
    });

    // Clinical Directive to Patient: Mutual Exclusivity Safety Alert (GCP Callout Pattern)
    y2 -= 66;
    page2.drawRectangle({
      x: 36,
      y: y2,
      width: p2Width - 72,
      height: 58,
      color: rgb(253 / 255, 248 / 255, 248 / 255), // GCP Soft Neutral Rose
      borderColor: rgb(254 / 255, 202 / 255, 202 / 255), // Hairline Border
      borderWidth: 0.8
    });

    // Left Accent Strip (GCP Alert Callout)
    page2.drawRectangle({
      x: 36,
      y: y2,
      width: 3.5,
      height: 58,
      color: alertRed
    });

    page2.drawText('IMPORTANT SAFETY DIRECTIVE · MUTUALLY EXCLUSIVE SUPPLEMENT PATHWAYS', {
      x: 48,
      y: y2 + 42,
      size: 7.2,
      font: helveticaBold,
      color: alertRed
    });
    const otcDirectiveText = 'Pathway 1 (Commercial OTC) and Pathway 2 (Master Compounding) are ALTERNATIVE approaches to resolve your DNA profile.\nNEVER TAKE BOTH TRACKS CONCURRENTLY: If purchasing retail OTC supplements below, DO NOT take the compounded formulation.\nIf your specialist recommends Pathway 2 (Page 3), it fully replaces all standalone OTC vitamins to prevent micronutrient toxicity (hypervitaminosis).';
    page2.drawText(otcDirectiveText, {
      x: 48,
      y: y2 + 28,
      size: 6.2,
      font: helvetica,
      color: darkSlate,
      maxWidth: p2Width - 96,
      lineHeight: 9.5
    });

    // Standardized Titles, Priorities & Gene Targets (100% 24Genomics — Human-Friendly Benefit First)
    const STANDARDIZED_CARD_TITLES = [
      {
        title: isEs ? '[1] INMUNIDAD · VITAMINA D3 + K2' : '[1] IMMUNITY · VITAMIN D3 + K2',
        priorityBadge: isGcVitDRisk ? (isEs ? 'PRIORIDAD 1 · ESENCIAL' : 'PRIORITY 1 · ESSENTIAL') : (isEs ? 'PRIORIDAD 2 · RECOMENDADO' : 'PRIORITY 2 · RECOMMENDED'),
        priorityColor: isGcVitDRisk ? alertRed : blueDark,
        priorityBg: isGcVitDRisk ? badgeRedBg : blueBg,
        shortGene: `24G · GC (${gEval.GC || 'TC'})`,
        dose: isGcVitDRisk ? '4,000 IU + 100 mcg' : '2,000 IU + 75 mcg'
      },
      {
        title: isEs ? '[2] ENERGÍA · FOLATO ACTIVO (B9)' : '[2] ENERGY · ACTIVE FOLATE (B9)',
        priorityBadge: isMthfrRisk ? (isEs ? 'PRIORIDAD 1 · ESENCIAL' : 'PRIORITY 1 · ESSENTIAL') : (isEs ? 'PRIORIDAD 3 · DIETÉTICO' : 'PRIORITY 3 · DIETARY'),
        priorityColor: isMthfrRisk ? alertRed : emeraldDark,
        priorityBg: isMthfrRisk ? badgeRedBg : emeraldBg,
        shortGene: isMthfrRisk ? `MTHFR C677T (${gEval.MTHFR})` : `MTHFR (${gEval.MTHFR}) · OPTIMAL`,
        dose: isMthfrRisk ? '800 mcg' : (isEs ? 'Hojas Verdes' : 'Dietary Greens')
      },
      {
        title: isEs ? '[3] SUEÑO · MAGNESIO QUELADO' : '[3] SLEEP · CHELATED MAGNESIUM',
        priorityBadge: isEs ? 'PRIORIDAD 2 · RECOMENDADO' : 'PRIORITY 2 · RECOMMENDED',
        priorityColor: blueDark,
        priorityBg: blueBg,
        shortGene: `ADORA2A (${gEval.ADORA2A}) / SHROOM3`,
        dose: '300–400 mg'
      },
      {
        title: isEs ? '[4] VITALIDAD · COMPLEJO B (B12+B6)' : '[4] VITALITY · B-COMPLEX (B12+B6)',
        priorityBadge: isEs ? 'PRIORIDAD 2 · RECOMENDADO' : 'PRIORITY 2 · RECOMMENDED',
        priorityColor: blueDark,
        priorityBg: blueBg,
        shortGene: `MTHFR (${gEval.MTHFR}) / NBPF3`,
        dose: 'B12 1,000mcg · B6 25mg'
      },
      {
        title: isEs ? '[5] DIGESTIVO · PROBIÓTICOS' : '[5] GUT SHIELD · PROBIOTICS',
        priorityBadge: isLactoseIntolerant ? (isEs ? 'PRIORIDAD 1 · ALTO BENEFICIO' : 'PRIORITY 1 · HIGH BENEFIT') : (isEs ? 'PRIORIDAD 3 · OPCIONAL' : 'PRIORITY 3 · OPTIONAL'),
        priorityColor: isLactoseIntolerant ? alertRed : amberDark,
        priorityBg: isLactoseIntolerant ? badgeRedBg : amberBg,
        shortGene: `MCM6 (${gEval.MCM6}) / AOC1`,
        dose: '15 Billion CFU'
      }
    ];

    // Render the 5 Supplements from COMMERCIAL_LOCAL_SUPPLEMENTS
    y2 -= 10;
    COMMERCIAL_LOCAL_SUPPLEMENTS.forEach((supp, idx) => {
      const cardH = 72;
      y2 -= cardH;
      const meta = STANDARDIZED_CARD_TITLES[idx] || {
        title: supp.nutrientEn,
        priorityBadge: 'RECOMMENDED',
        priorityColor: tealAccent,
        priorityBg: rgb(240 / 255, 253 / 255, 250 / 255),
        shortGene: supp.targetedGenes,
        dose: supp.doseDaily
      };

      // Card Container
      page2.drawRectangle({
        x: 36,
        y: y2,
        width: p2Width - 72,
        height: cardH,
        color: white,
        borderColor: cardBorder,
        borderWidth: 1
      });

      // Card Header Strip
      page2.drawRectangle({
        x: 36,
        y: y2 + cardH - 18,
        width: p2Width - 72,
        height: 18,
        color: lightBg
      });

      // Left: Standardized Short Title
      page2.drawText(meta.title, {
        x: 46,
        y: y2 + cardH - 14,
        size: 8.2,
        font: helveticaBold,
        color: navyPrimary,
        maxWidth: 160
      });

      // Priority Badge Pill (Distinct visual category)
      const pBadgeW = helveticaBold.widthOfTextAtSize(meta.priorityBadge, 6.2) + 10;
      page2.drawRectangle({
        x: 212,
        y: y2 + cardH - 16,
        width: pBadgeW,
        height: 13,
        color: meta.priorityBg,
        borderColor: meta.priorityColor,
        borderWidth: 0.8
      });
      page2.drawText(meta.priorityBadge, {
        x: 217,
        y: y2 + cardH - 13,
        size: 6.2,
        font: helveticaBold,
        color: meta.priorityColor
      });

      // Right: Target Daily Dose Pill (Clean boxed pill, zero overlap with gene)
      const doseLabel = `Target Dose: ${meta.dose}`;
      const doseBoxW = helveticaBold.widthOfTextAtSize(doseLabel, 7.2) + 14;
      const doseX = p2Width - 46 - doseBoxW;
      page2.drawRectangle({
        x: doseX,
        y: y2 + cardH - 16,
        width: doseBoxW,
        height: 13,
        color: rgb(240 / 255, 253 / 255, 250 / 255),
        borderColor: tealAccent,
        borderWidth: 0.8
      });
      page2.drawText(doseLabel, {
        x: doseX + 7,
        y: y2 + cardH - 13,
        size: 7.2,
        font: helveticaBold,
        color: tealAccent
      });

      // Center: Short Gene Tag (Constrained between Priority Badge and Dose Box with zero collision)
      const geneMaxW = doseX - (212 + pBadgeW + 16);
      page2.drawText(`DNA: ${meta.shortGene}`, {
        x: 212 + pBadgeW + 8,
        y: y2 + cardH - 13,
        size: 6.8,
        font: helvetica,
        color: mutedSlate,
        maxWidth: Math.max(geneMaxW, 40)
      });

      // Unified 2-Column Key-Value Rows (Values strictly aligned at x: 168)
      const labelColX = 46;
      const valueColX = 168;
      const valMaxW = p2Width - valueColX - 46;

      // Line 1: Best Form
      page2.drawText('• Best Active Form:', {
        x: labelColX,
        y: y2 + 40,
        size: 7.2,
        font: helveticaBold,
        color: darkSlate
      });
      page2.drawText(supp.chemicalFormEn, {
        x: valueColX,
        y: y2 + 40,
        size: 7.2,
        font: helveticaBold,
        color: tealAccent,
        maxWidth: valMaxW
      });

      // Line 2: What to Avoid
      page2.drawText('• Strictly Avoid:', {
        x: labelColX,
        y: y2 + 26,
        size: 7.2,
        font: helveticaBold,
        color: alertRed
      });
      page2.drawText(supp.avoidEn, {
        x: valueColX,
        y: y2 + 26,
        size: 7.0,
        font: helvetica,
        color: darkSlate,
        maxWidth: valMaxW
      });

      // Line 3: Posology / Timing
      page2.drawText('• When & How to Take:', {
        x: labelColX,
        y: y2 + 12,
        size: 7.2,
        font: helveticaBold,
        color: mutedSlate
      });
      page2.drawText(supp.timingEn, {
        x: valueColX,
        y: y2 + 12,
        size: 7.0,
        font: helvetica,
        color: darkSlate,
        maxWidth: valMaxW
      });

      // Spacing between cards
      y2 -= 8;
    });

    // Bottom Patient Flexibility & Budget Decision Guide Banner
    y2 -= 66;
    page2.drawRectangle({
      x: 36,
      y: y2,
      width: p2Width - 72,
      height: 60,
      color: rgb(240 / 255, 253 / 255, 250 / 255),
      borderColor: rgb(153 / 255, 246 / 255, 228 / 255),
      borderWidth: 1.2
    });

    page2.drawText('PATIENT FLEXIBILITY & BUDGET GUIDE · CHOOSE THE REGIMEN THAT FITS YOUR GOALS:', {
      x: 46,
      y: y2 + 44,
      size: 7.2,
      font: helveticaBold,
      color: tealAccent
    });
    const comparisonNotice = isEs
      ? '• Núcleo Esencial (Prioridad 1 · 2 frascos): Actúa sobre las vías MTHFR y GC (Vitamina D). Cubre el 80% de la necesidad base.\n• Reset Metabólico y Sueño (Prioridades 1 y 2 · 4 frascos): Añade Magnesio Quelado y Complejo B Activo para energía y descanso.\n• Optimización Completa (Prioridades 1, 2 y 3 · 5 frascos): Añade Probióticos Gastrorresistentes para confort digestivo y lactosa.'
      : '• Minimum Essential Core (Priority 1 only · 2 bottles): Focuses on MTHFR & GC Vitamin D genetic pathways. Covers 80% of critical baseline needs.\n• Metabolic & Sleep Reset (Priorities 1 & 2 · 4 bottles): Adds Chelated Magnesium & Active B-Complex for stress, daytime energy & restorative sleep.\n• Complete Optimization (Priorities 1, 2 & 3 · 5 bottles): Adds Enteric Probiotics. Can be omitted if you maintain a strict 100% dairy-free diet.';
    page2.drawText(comparisonNotice, {
      x: 46,
      y: y2 + 30,
      size: 6.1,
      font: helvetica,
      color: darkSlate,
      maxWidth: p2Width - 92,
      lineHeight: 8.8
    });

    // Additional Bottom Pharmacy Dispensing Quality Strip
    y2 -= 40;
    page2.drawRectangle({
      x: 36,
      y: y2,
      width: p2Width - 72,
      height: 32,
      color: lightBg,
      borderColor: cardBorder,
      borderWidth: 0.8
    });

    page2.drawText('PHARMACY DISPENSING DIRECTIVE · GENUINE GMP CERTIFIED PRODUCTS ONLY', {
      x: 46,
      y: y2 + 19,
      size: 6.6,
      font: helveticaBold,
      color: navyPrimary
    });
    page2.drawText('Ensure all OTC purchases are verified cGMP pharmaceutical-grade formulations. Strictly avoid substituting active L-5-MTHF with synthetic folic acid.', {
      x: 46,
      y: y2 + 8,
      size: 5.8,
      font: helvetica,
      color: mutedSlate,
      maxWidth: p2Width - 92
    });

    // Page 2 Footer
    page2.drawText('Page 2 of 3 · Pathway 1: Commercial OTC Supplements Guide · Turn to Page 3 for Official Compounding Pharmacy Order', {
      x: 36,
      y: 18,
      size: 7,
      font: helvetica,
      color: mutedSlate
    });

    // =========================================================================
    // PAGE 3: PATHWAY 2 · OFFICIAL PHARMACY COMPOUNDING PRESCRIPTION ORDER
    // =========================================================================
    const page3 = pdfDoc.addPage([595.28, 841.89]);
    const { width: p3Width, height: p3Height } = page3.getSize();

    // Top Brand Accent Strip (Navy for medical compounding authority)
    page3.drawRectangle({
      x: 0,
      y: p3Height - 8,
      width: p3Width,
      height: 8,
      color: navyPrimary
    });

    let y3 = p3Height - 26;

    // Page 3 Header (Hierarchical Google Cloud UX layout: Zero horizontal collisions)
    page3.drawText('ATLAS HEALTH SERVICES · PRECISION NUTRITION PLATFORM', {
      x: 36,
      y: y3,
      size: 8.5,
      font: helveticaBold,
      color: navyPrimary
    });

    // Page 3 Role Badge (PHARMACY COPY)
    const p3Badge = 'PAGE 3 OF 3 · PATHWAY 2: COMPOUNDING ORDER';
    const p3BadgeWidth = helveticaBold.widthOfTextAtSize(p3Badge, 6.8) + 14;
    page3.drawRectangle({
      x: p3Width - 36 - p3BadgeWidth,
      y: y3 - 3,
      width: p3BadgeWidth,
      height: 15,
      color: badgeRedBg,
      borderColor: alertRed,
      borderWidth: 1
    });
    page3.drawText(p3Badge, {
      x: p3Width - 36 - p3BadgeWidth + 7,
      y: y3 + 2,
      size: 6.8,
      font: helveticaBold,
      color: alertRed
    });

    // Row 2: Main Document Title (Full Page Width - Unconstrained)
    y3 -= 16;
    page3.drawText('MASTER COMPOUNDING PRESCRIPTION ORDER', {
      x: 36,
      y: y3,
      size: 12,
      font: helveticaBold,
      color: darkSlate
    });

    // Row 3: Subtitle / Authority Scope
    y3 -= 11;
    page3.drawText('Personalized Tailor-Made Compounded Formulation · 3-Capsule Synchronized Regimen (60 Days)', {
      x: 36,
      y: y3,
      size: 7.2,
      font: helvetica,
      color: mutedSlate
    });

    // Row 4: Separator Line
    y3 -= 8;
    page3.drawLine({
      start: { x: 36, y: y3 },
      end: { x: p3Width - 36, y: y3 },
      thickness: 1,
      color: cardBorder
    });

    // Row 5: Metadata Ribbon
    y3 -= 12;
    page3.drawText(`PRESCRIPTION REF: RX-DNA-COMP-8821   |   PATIENT: ${patientName} (Specimen: ${sampleId})   |   SCOPE: International Compounding`, {
      x: 36,
      y: y3,
      size: 7.2,
      font: helveticaBold,
      color: tealAccent
    });

    y3 -= 8;
    page3.drawLine({
      start: { x: 36, y: y3 },
      end: { x: p3Width - 36, y: y3 },
      thickness: 0.8,
      color: cardBorder
    });

    // Technical Compounding Directive to Pharmacist & Modality Selection Checkboxes
    y3 -= 44;
    const modalityH = 40;
    page3.drawRectangle({
      x: 36,
      y: y3,
      width: p3Width - 72,
      height: modalityH,
      color: lightBg,
      borderColor: cardBorder,
      borderWidth: 1
    });

    page3.drawText('PRESCRIPTION MODALITY SELECTION · LICENSED PHYSICIAN DIRECTIVE (CHECK ONE):', {
      x: 44,
      y: y3 + 28,
      size: 6.8,
      font: helveticaBold,
      color: navyPrimary
    });

    // Checkbox 1: Option A (Core 2-Capsule)
    page3.drawRectangle({
      x: 44,
      y: y3 + 15,
      width: 8,
      height: 8,
      color: isOptionA ? navyPrimary : white,
      borderColor: isOptionA ? navyPrimary : darkSlate,
      borderWidth: 1
    });
    if (isOptionA) {
      page3.drawText('X', { x: 45.8, y: y3 + 16.2, size: 6.0, font: helveticaBold, color: white });
    }
    page3.drawText('OPTION A · CORE 2-CAPSULE REGIMEN (CAPSULES B + C · 2 CAPS/DAY)', { x: 56, y: y3 + 16, size: 6.0, font: helveticaBold, color: navyPrimary });
    page3.drawText(
      isEs
        ? 'Actúa sobre MTHFR, GC (Vit D) y Sueño. Reduce el coste ~30% si no hay sensibilidad digestiva activa.'
        : 'Resolves MTHFR, GC Vitamin D & Neuro-Sleep. Lowers cost ~30% for patients without active gut dysbiosis.',
      { x: 305, y: y3 + 16, size: 5.4, font: helvetica, color: mutedSlate, maxWidth: 215 }
    );

    // Checkbox 2: Option B (Full 3-Capsule)
    const isOptionB = !isOptionA;
    page3.drawRectangle({
      x: 44,
      y: y3 + 3,
      width: 8,
      height: 8,
      color: isOptionB ? navyPrimary : white,
      borderColor: isOptionB ? navyPrimary : darkSlate,
      borderWidth: 1
    });
    if (isOptionB) {
      page3.drawText('X', { x: 45.8, y: y3 + 4.2, size: 6.0, font: helveticaBold, color: white });
    }
    page3.drawText('OPTION B · FULL 3-CAPSULE REGIMEN (CAPSULES A + B + C · 3 CAPS/DAY)', { x: 56, y: y3 + 4, size: 6.0, font: helveticaBold, color: navyPrimary });
    page3.drawText('Includes Capsule A (Enteric DRcaps®) for mucosal barrier repair, dairy intolerance & tight junction seal.', { x: 305, y: y3 + 4, size: 5.4, font: helvetica, color: mutedSlate, maxWidth: 215 });

    // Streamlined 3-Capsule Compounding Tables (Revised Per Nikolay / Pharmapolis Pharmacist Review)
    const PHARMACY_CAPSULES = [
      {
        id: 'cap_a',
        num: '1',
        title: isOptionA
          ? 'FORMULATION 1: CAPSULE A · MORNING PROBIOTIC SHIELD  [OPTION B ONLY · MUTED IN OPTION A]'
          : 'FORMULATION 1: CAPSULE A · MORNING ACID-RESISTANT PROBIOTIC SHIELD  [PRIORITY 3 · GUT MICROBIOME]',
        qty: isOptionA ? '60 Capsules (Optional Modality)' : '60 Capsules (60-Day Supply)',
        dnaTarget: 'DNA Target: Pillar 3 (Mucosal Barrier & Gut Microbiome Integrity)',
        vehicle: 'Vehicle: Size 1–2 Acid-Resistant DRcaps® · Excipient: MCC PH-112 (low-moisture) + Desiccant Canister · Lactose-Free',
        timing: 'Posology: 1 capsule 15–30 min before breakfast on an empty stomach with room-temperature water.',
        headerColor: isOptionA ? mutedSlate : tealAccent,
        ingredients: [
          {
            name: 'Lactobacillus rhamnosus GG (ATCC 53103)',
            spec: 'Lyophilized viable culture guaranteed at expiry (Ph. Eur. grade) · Low-moisture vehicle',
            dose: '10 Billion CFU',
            batch60: '600 B. CFU',
            purpose: 'Microbiome Barrier'
          },
          {
            name: 'Bifidobacterium animalis subsp. lactis BB-12',
            spec: 'Lyophilized viable culture guaranteed at expiry · Documented acid/bile resistant strain',
            dose: '5 Billion CFU',
            batch60: '300 B. CFU',
            purpose: 'Colonic Integrity'
          }
        ]
      },
      {
        id: 'cap_b',
        num: '2',
        title: 'FORMULATION 2: CAPSULE B · BREAKFAST METHYLATION & VITAMIN D3/K2  [PRIORITY 1 · ESSENTIAL CORE]',
        qty: '60 Capsules (60-Day Supply)',
        dnaTarget: 'DNA Targets: Pillars 2 & 4 (Cellular Methylation & Vitamin D Receptor Activation)',
        vehicle: 'Vehicle: Size 1–3 Vegetable HPMC Capsule · Excipient: MCC PH-102 · Certified Triturations per Ph. Eur. 2.9.40',
        timing: 'Posology: 1 capsule with breakfast (meal containing dietary fats: avocado, olive oil, eggs for D3/K2 micellar uptake).',
        headerColor: navyPrimary,
        ingredients: [
          {
            name: 'Active L-Methylfolate ([6S]-5-MTHF)',
            spec: 'Active Calcium or Glucosamine Salt (Ph. Eur.) · 400 mcg base (800 mcg if Homocysteine >15)',
            dose: '400–800 mcg',
            batch60: '24–48 mg',
            purpose: 'MTHFR C677T Support'
          },
          {
            name: 'Riboflavin (Vitamin B2)',
            spec: 'Pharmaceutical Grade Ph. Eur. · Essential FAD enzymatic cofactor for MTHFR activation',
            dose: '2.5 mg',
            batch60: '150.00 mg',
            purpose: 'MTHFR FAD Cofactor'
          },
          {
            name: 'Methylcobalamin (Active Coenzyme B12)',
            spec: 'Active Enzymatic Coenzyme B12 (USP/Ph. Eur.) · Essential methionine synthase cofactor',
            dose: '1,000 mcg',
            batch60: '60.00 mg',
            purpose: 'Homocysteine Clear'
          },
          {
            name: 'Pyridoxal-5-Phosphate (Active B6 / P-5-P)',
            spec: 'Active Enzymatic B6 (Ph. Eur.) · Daytime homocysteine & NBPF3 cofactor (Safe below EFSA 12mg UL)',
            dose: '5.0 mg',
            batch60: '300.00 mg',
            purpose: 'NBPF3 / B6 Support'
          },
          {
            name: 'Vitamin D3 (Cholecalciferol)',
            spec: 'Dry Beadlet USP/Ph. Eur. · 2,000 IU default (4,000 IU if 25(OH)D <20 ng/mL; re-test at 8-12 wks)',
            dose: '2,000 IU',
            batch60: '120,000 IU',
            purpose: 'GC Vitamin D Carrier'
          },
          {
            name: 'Vitamin K2 (all-trans Menaquinone-7)',
            spec: 'Microencapsulated all-trans MK-7 (Ph. Eur.) · Synergistic calcium matrix directing (Screen Warfarin)',
            dose: '100 mcg',
            batch60: '6.00 mg',
            purpose: 'Calcium Directing'
          },
          {
            name: '(Conditional) Chromium Picolinate',
            spec: 'Pharmaceutical Chelate (200 mcg elemental Cr) · Include ONLY if HbA1c 5.7–6.4% or HOMA-IR elevated',
            dose: '1.6 mg (200mcg Cr)',
            batch60: '96.00 mg',
            purpose: 'Glycemic Support'
          }
        ]
      },
      {
        id: 'cap_c',
        num: '3',
        title: 'FORMULATION 3: CAPSULE C · EVENING REST & NEUROMUSCULAR ARCHITECTURE  [PRIORITY 2 · ADORA2A & SLEEP]',
        qty: '120 Capsules (60-Day Supply · 2 Caps/Day)',
        dnaTarget: 'DNA Target: Pillar 4 (Cellular Magnesium SHROOM3/MUC1, ADORA2A Calm & Sleep Architecture)',
        vehicle: 'Vehicle: 2 × Size 00 Vegetable HPMC Capsules · Excipient: MCC PH-102 · Non-buffered pure chelate',
        timing: 'Posology: Take 2 capsules with water 30–60 minutes before bedtime (delivers true 150 mg elemental magnesium).',
        headerColor: rgb(30 / 255, 58 / 255, 138 / 255),
        ingredients: [
          {
            name: 'Magnesium Bisglycinate Chelate',
            spec: 'Pure Non-Buffered TRAACS® Glycinate · 150 mg elemental Mg across 2 caps (reduce to 100mg if eGFR <60)',
            dose: '150 mg elemental Mg',
            batch60: '18.00 g (9.0g elem)',
            purpose: 'SHROOM3 / GABA Calm'
          },
          {
            name: 'L-Theanine (Suntheanine® Grade)',
            spec: 'Pure Enzymatic Fermentation (99% L-Isomer) · Promotes alpha brainwave relaxation & sleep architecture',
            dose: '200 mg',
            batch60: '12.00 g',
            purpose: 'Alpha Sleep Wave'
          }
        ]
      }
    ];

    y3 -= 10;

    PHARMACY_CAPSULES.forEach((cap) => {
      const rowCount = cap.ingredients.length;
      const rowH = rowCount > 3 ? 20 : 22;
      const cardHeight = 62 + (rowCount * rowH) + 6;

      y3 -= cardHeight;

      // Card Outline
      page3.drawRectangle({
        x: 36,
        y: y3,
        width: p3Width - 72,
        height: cardHeight,
        color: white,
        borderColor: cardBorder,
        borderWidth: 1
      });

      // Capsule Header Strip
      page3.drawRectangle({
        x: 36,
        y: y3 + cardHeight - 18,
        width: p3Width - 72,
        height: 18,
        color: cap.headerColor
      });

      page3.drawText(cap.title, {
        x: 44,
        y: y3 + cardHeight - 13,
        size: 7.0,
        font: helveticaBold,
        color: white,
        maxWidth: p3Width - 190
      });

      page3.drawText(cap.qty, {
        x: p3Width - 44 - helveticaBold.widthOfTextAtSize(cap.qty, 6.8),
        y: y3 + cardHeight - 13,
        size: 6.8,
        font: helveticaBold,
        color: white
      });

      // 3 Dedicated Metadata Subheader Lines (Strict Golden Rule #32: Zero Overlap)
      // Line 1: Posology & Administration Schedule
      page3.drawText(cap.timing, {
        x: 44,
        y: y3 + cardHeight - 27,
        size: 6.2,
        font: helveticaBold,
        color: darkSlate,
        maxWidth: p3Width - 88
      });

      // Line 2: Vehicle, Size & Excipients Specification
      page3.drawText(cap.vehicle, {
        x: 44,
        y: y3 + cardHeight - 37,
        size: 5.7,
        font: helveticaOblique,
        color: mutedSlate,
        maxWidth: p3Width - 88
      });

      // Line 3: Genomic Indication & DNA Target Rationale (Prominent, dedicated line)
      if (cap.dnaTarget) {
        page3.drawText(`DNA Targets: ${cap.dnaTarget.replace(/^DNA Targets?:\s*/i, '')}`, {
          x: 44,
          y: y3 + cardHeight - 47,
          size: 5.9,
          font: helveticaBold,
          color: tealAccent,
          maxWidth: p3Width - 88
        });
      }

      // Table Header Strip
      const thY = y3 + cardHeight - 60;
      page3.drawRectangle({
        x: 40,
        y: thY - 2,
        width: p3Width - 80,
        height: 11,
        color: lightBg
      });

      page3.drawText('ACTIVE INGREDIENT (API) & PHARMACOPEIA SPECIFICATION', { x: 44, y: thY + 2, size: 5.8, font: helveticaBold, color: mutedSlate });
      page3.drawText('TARGET DOSE', { x: 300, y: thY + 2, size: 5.8, font: helveticaBold, color: mutedSlate });
      page3.drawText('BATCH (60 CAPS)', { x: 380, y: thY + 2, size: 5.8, font: helveticaBold, color: mutedSlate });
      page3.drawText('THERAPEUTIC ROLE', { x: 460, y: thY + 2, size: 5.8, font: helveticaBold, color: mutedSlate });

      // 2-Line Table Rows
      let itemY = thY - 14;
      cap.ingredients.forEach((ing) => {
        page3.drawText(`• ${ing.name}`, { x: 44, y: itemY + 2, size: 6.6, font: helveticaBold, color: darkSlate, maxWidth: 245 });
        page3.drawText(ing.dose, { x: 300, y: itemY + 2, size: 6.4, font: helveticaBold, color: tealAccent });
        page3.drawText(ing.batch60, { x: 380, y: itemY + 2, size: 6.4, font: helveticaBold, color: navyPrimary });
        page3.drawText(ing.purpose, { x: 460, y: itemY + 2, size: 6.0, font: helveticaBold, color: darkSlate, maxWidth: 90 });

        page3.drawText(`Spec: ${ing.spec}`, { x: 50, y: itemY - 7, size: 5.3, font: helveticaOblique, color: mutedSlate, maxWidth: p3Width - 110 });

        page3.drawLine({
          start: { x: 44, y: itemY - 9 },
          end: { x: p3Width - 44, y: itemY - 9 },
          thickness: 0.5,
          color: rgb(241 / 255, 245 / 255, 249 / 255)
        });

        itemY -= rowH;
      });

      y3 -= 6;
    });

    // Optional Module D: Soluble Fiber Sachet Directive
    y3 -= 26;
    page3.drawRectangle({
      x: 36,
      y: y3,
      width: p3Width - 72,
      height: 22,
      color: rgb(240 / 255, 253 / 255, 250 / 255),
      borderColor: rgb(153 / 255, 246 / 255, 228 / 255),
      borderWidth: 0.8
    });
    page3.drawText('OPTIONAL MODULE D · SOLUBLE FIBER SACHET (FOR GLYCEMIC REGULATION):', {
      x: 44,
      y: y3 + 13,
      size: 6.0,
      font: helveticaBold,
      color: tealAccent
    });
    page3.drawText('Psyllium Husk Powder USP (5 g per sachet in water, before largest meal). Take 2 hours apart from capsules. Add only if HbA1c 5.7–6.4% or fasting glucose elevated.', {
      x: 44,
      y: y3 + 4,
      size: 5.4,
      font: helvetica,
      color: darkSlate,
      maxWidth: p3Width - 88
    });

    // Baseline Lab Decision Rules Matrix (Adjusting Formulations to Labs)
    y3 -= 36;
    page3.drawRectangle({
      x: 36,
      y: y3,
      width: p3Width - 72,
      height: 32,
      color: lightBg,
      borderColor: cardBorder,
      borderWidth: 0.8
    });
    page3.drawText('BASELINE LABS DECISION MATRIX (SAFETY ADJUSTMENT RULES):', {
      x: 44,
      y: y3 + 21,
      size: 6.0,
      font: helveticaBold,
      color: navyPrimary
    });
    const labRulesLine1 = '• 25(OH)D <20 ng/mL: Increase D3 to 4,000 IU; re-test at 8–12 wks   • Homocysteine >15 µmol/L: Increase 5-MTHF to 800 mcg   • Warfarin: Contraindicated with Vit K2';
    const labRulesLine2 = '• HbA1c 5.7–6.4%: Add Chromium Picolinate (200 mcg Cr) + Module D   • eGFR <60 mL/min: Reduce elemental Mg to 100 mg & monitor serum magnesium';
    page3.drawText(labRulesLine1, { x: 44, y: y3 + 12, size: 5.4, font: helvetica, color: darkSlate, maxWidth: p3Width - 88 });
    page3.drawText(labRulesLine2, { x: 44, y: y3 + 4, size: 5.4, font: helvetica, color: darkSlate, maxWidth: p3Width - 88 });

    // Co-Administration Restriction & Anti-Duplication Directive
    y3 -= 28;
    page3.drawRectangle({
      x: 36,
      y: y3,
      width: p3Width - 72,
      height: 24,
      color: rgb(254 / 255, 242 / 255, 242 / 255), // alert light red
      borderColor: alertRed,
      borderWidth: 1
    });

    page3.drawText('DISPENSING DIRECTIVE & CO-ADMINISTRATION RESTRICTION (NO DUPLICATE SUPPLEMENTATION):', {
      x: 44,
      y: y3 + 14,
      size: 6.0,
      font: helveticaBold,
      color: alertRed
    });
    page3.drawText('This master compounded protocol provides 100% of required therapeutic micronutrients. Discontinue all separate OTC multivitamins/minerals to prevent duplicate dosing.', {
      x: 44,
      y: y3 + 4,
      size: 5.4,
      font: helveticaBold,
      color: darkSlate,
      maxWidth: p3Width - 88
    });

    // Prescribing Physician Authorization & Medical Signature
    y3 -= 72;
    page3.drawRectangle({
      x: 36,
      y: y3,
      width: p3Width - 72,
      height: 66,
      color: lightBg,
      borderColor: cardBorder,
      borderWidth: 1
    });

    page3.drawText('PRESCRIBING PHYSICIAN AUTHORIZATION & OFFICIAL MEDICAL VALIDATION', {
      x: 44,
      y: y3 + 59,
      size: 7.2,
      font: helveticaBold,
      color: navyPrimary
    });

    page3.drawLine({
      start: { x: 44, y: y3 + 53 },
      end: { x: p3Width - 44, y: y3 + 53 },
      thickness: 0.6,
      color: cardBorder
    });

    // Left Panel: Physician Information
    const physicianDisplay = doctorName ? `Prescribing Physician: ${doctorName}` : 'Prescribing Physician (Full Name): _______________________________________________';
    page3.drawText(physicianDisplay, {
      x: 44,
      y: y3 + 38,
      size: 6.2,
      font: doctorName ? helveticaBold : helvetica,
      color: darkSlate
    });

    const clinicDisplay = clinicName ? `Wellness Center: ${clinicName}` : 'Specialist License / Registry Reg. No.: ____________________________________________';
    page3.drawText(clinicDisplay, {
      x: 44,
      y: y3 + 24,
      size: 6.2,
      font: helvetica,
      color: darkSlate
    });

    page3.drawText('Jurisdiction: International Clinical Practice   ·   Issue Date: ____ / ____ / 2026', {
      x: 44,
      y: y3 + 10,
      size: 6.2,
      font: helvetica,
      color: darkSlate
    });

    // Vertical Panel Divider
    page3.drawLine({
      start: { x: 345, y: y3 + 6 },
      end: { x: 345, y: y3 + 51 },
      thickness: 0.8,
      color: cardBorder
    });

    // Right Panel: Signature & Stamp Box
    page3.drawText('Physician\'s Professional Stamp & Signature:', {
      x: 355,
      y: y3 + 38,
      size: 6.4,
      font: helveticaBold,
      color: darkSlate
    });

    page3.drawLine({
      start: { x: 355, y: y3 + 16 },
      end: { x: p3Width - 46, y: y3 + 16 },
      thickness: 0.8,
      color: rgb(160 / 255, 160 / 255, 160 / 255)
    });

    page3.drawText('Authorized Specialist Signature & Official Seal', {
      x: 355,
      y: y3 + 6,
      size: 5.6,
      font: helveticaOblique,
      color: mutedSlate
    });

    // Page 3 Footer
    page3.drawText('Page 3 of 4 · Official Magistral Compounding Prescription · Dispensing subject to authorized medical prescription', {
      x: 36,
      y: 18,
      size: 7,
      font: helvetica,
      color: mutedSlate
    });

    // =========================================================================
    // PAGE 4: ANCESTRAL & EVOLUTIONARY METABOLIC COMPATIBILITY (NUTRITION + ANCESTRY FUSION)
    // =========================================================================
    const anc = gProfile?.ancestralMetabolicProfile;
    if (anc) {
      const ancPage = pdfDoc.addPage([595.28, 841.89]);
      const { width: aW, height: aH } = ancPage.getSize();
      ancPage.drawRectangle({ x: 0, y: aH - 8, width: aW, height: 8, color: navyPrimary });
      ancPage.drawRectangle({ x: 0, y: aH - 12, width: aW, height: 4, color: tealAccent });

      ancPage.drawText('SECTION I-B · EVOLUTIONARY & ANCESTRAL METABOLIC FUSION', {
        x: 36,
        y: aH - 36,
        size: 8.5,
        font: helveticaBold,
        color: tealAccent,
      });
      ancPage.drawText(`${patientName} — Nutrition × Ancestry Synthesis`, {
        x: 36,
        y: aH - 56,
        size: 14,
        font: helveticaBold,
        color: navyPrimary,
      });

      const metaRows = [
        ['Primary Biogeographic Origin', `${anc.primaryRegion || 'N/A'} (${anc.primaryPercent ?? 0}%)`],
        ['Maternal mtDNA / Paternal Y-DNA', `${anc.maternalHaplogroup || 'N/A'}${anc.paternalHaplogroup ? ` / ${anc.paternalHaplogroup}` : ''}`],
        ['Neanderthal Introgression', `${anc.neanderthalPercent ?? 0}% — ${anc.neanderthalRule?.status || ''}`],
        ['Dairy Evolution (MCM6)', anc.dairyAdaptation?.status || ''],
        ['Carbohydrate Metabolism', anc.carbohydrateAdaptation?.status || ''],
        ['Botanical / Spice Shield', anc.spiceMatrix?.titleEn || ''],
      ];

      let ay = aH - 96;
      for (const [label, val] of metaRows) {
        ancPage.drawRectangle({
          x: 36,
          y: ay - 8,
          width: aW - 72,
          height: 28,
          color: lightBg,
          borderColor: cardBorder,
          borderWidth: 0.8,
        });
        ancPage.drawText(label, { x: 46, y: ay + 2, size: 8.5, font: helveticaBold, color: navyPrimary });
        ancPage.drawText(String(val).slice(0, 68), { x: 230, y: ay + 2, size: 8.5, font: helvetica, color: darkSlate });
        ay -= 34;
      }

      ay -= 14;
      ancPage.drawText('Nutrition & Heritage Synthesis:', {
        x: 36,
        y: ay,
        size: 10,
        font: helveticaBold,
        color: navyPrimary,
      });
      ay -= 16;
      const synthWords = String(anc.clinicalSynthesisEn || '').split(/\s+/);
      let synthLine = '';
      for (const w of synthWords) {
        if ((synthLine + ' ' + w).length > 92) {
          ancPage.drawText(synthLine.trim(), { x: 36, y: ay, size: 8.8, font: helvetica, color: darkSlate });
          ay -= 13;
          synthLine = w;
        } else {
          synthLine += ' ' + w;
        }
      }
      if (synthLine.trim()) {
        ancPage.drawText(synthLine.trim(), { x: 36, y: ay, size: 8.8, font: helvetica, color: darkSlate });
        ay -= 22;
      }

      // 4-Column Ancestry × Nutrition Decision Matrix
      if (ay > 240) {
        ancPage.drawText('ANCESTRY × NUTRITION DECISION MATRIX (CROSS-TEST INTEGRATION)', {
          x: 36,
          y: ay,
          size: 9,
          font: helveticaBold,
          color: navyPrimary,
        });
        ay -= 16;
        ancPage.drawRectangle({ x: 36, y: ay - 6, width: aW - 72, height: 20, color: navyPrimary });
        ancPage.drawText('Ancestry Signal', { x: 42, y: ay + 1, size: 7.2, font: helveticaBold, color: rgb(1, 1, 1) });
        ancPage.drawText(isNutritionist ? 'Nutrition Gene' : 'Priority', { x: 168, y: ay + 1, size: 7.2, font: helveticaBold, color: rgb(1, 1, 1) });
        ancPage.drawText('Combined Effect', { x: 292, y: ay + 1, size: 7.2, font: helveticaBold, color: rgb(1, 1, 1) });
        ancPage.drawText('Action', { x: 428, y: ay + 1, size: 7.2, font: helveticaBold, color: rgb(1, 1, 1) });
        ay -= 24;

        const matrix = [
          [`${anc.primaryRegion || 'Ancestral'} (${anc.primaryPercent ?? 80}%)`, isNutritionist ? 'MCM6 / AOC1' : (isEs ? 'Lácteos' : 'Dairy'), anc.dairyAdaptation?.status || 'A2 fermented tolerance', 'Goat/sheep labneh & feta A2'],
          [isEs ? 'Herencia Carbohidratos' : 'Dietary Heritage', isNutritionist ? 'TCF7L2 / FTO' : (isEs ? 'Glucemia' : 'Glycemia'), anc.carbohydrateAdaptation?.status || 'Refined carb sensitivity', '1-2-3 plate order + whole grains'],
          [`mtDNA ${anc.maternalHaplogroup || 'Lineage'}`, isNutritionist ? 'MTHFR / ZPR1' : (isEs ? 'Vitalidad' : 'Vitality'), 'Folate & antioxidant balance', 'EVOO polyphenols + L-5-MTHF'],
          [isEs ? 'Latitud Solar' : 'Solar Heritage', isNutritionist ? 'GC / ADORA2A' : 'Vitamin D', 'Indoor D3 & circadian care', 'Targeted D3 + K2 (MK-7)'],
        ];
        matrix.forEach((row, idx) => {
          ancPage.drawRectangle({
            x: 36,
            y: ay - 16,
            width: aW - 72,
            height: 24,
            color: idx % 2 === 0 ? lightBg : rgb(1, 1, 1),
            borderColor: cardBorder,
            borderWidth: 0.6,
          });
          ancPage.drawText(String(row[0]).slice(0, 24), { x: 42, y: ay - 7, size: 7.2, font: helveticaBold, color: navyPrimary });
          ancPage.drawText(String(row[1]).slice(0, 22), { x: 168, y: ay - 7, size: 7.2, font: helvetica, color: darkSlate });
          ancPage.drawText(String(row[2]).slice(0, 26), { x: 292, y: ay - 7, size: 7.2, font: helvetica, color: darkSlate });
          ancPage.drawText(String(row[3]).slice(0, 28), { x: 428, y: ay - 7, size: 7.2, font: helveticaBold, color: tealAccent });
          ay -= 26;
        });
      }

      ancPage.drawText(
        isEs
          ? 'Motor de Nutrigenómica Evolutiva y Síntesis Ancestral · Atlas Health Services'
          : 'Evolutionary Nutrigenomics & Ancestry Fusion Engine · Atlas Health Services',
        { x: 36, y: 18, size: 7, font: helvetica, color: mutedSlate }
      );
    }

    // =========================================================================
    // DEDICATED PAGE: 24GENOMICS 9-DOMAIN OVERVIEW + 5 DIETS & WEIGHT REBOUND
    // =========================================================================
    const ov24g = gProfile.nutrigenOverview24g;
    const diets24g = gProfile.dietEffectivenessProfile;
    const rebound24g = gProfile.weightReboundProfile;
    if (ov24g && Array.isArray(ov24g.domains)) {
      const ovPage = pdfDoc.addPage([595.28, 841.89]);
      const { width: oW, height: oH } = ovPage.getSize();
      ovPage.drawRectangle({ x: 0, y: oH - 8, width: oW, height: 8, color: tealAccent });

      let oy = oH - 28;
      ovPage.drawText(
        isEs ? 'ATLAS HEALTH SERVICES · RESUMEN METABÓLICO 24GENOMICS' : 'ATLAS HEALTH SERVICES · 24GENOMICS METABOLIC OVERVIEW',
        { x: 36, y: oy, size: 8.5, font: helveticaBold, color: navyPrimary }
      );
      const ovBadge = isEs ? '9 DOMINIOS · 5 DIETAS · REBOTE' : '9 DOMAINS · 5 DIETS · REBOUND';
      const ovBadgeW = helveticaBold.widthOfTextAtSize(ovBadge, 6.8) + 14;
      ovPage.drawRectangle({
        x: oW - 36 - ovBadgeW, y: oy - 3, width: ovBadgeW, height: 15,
        color: rgb(240 / 255, 253 / 255, 250 / 255), borderColor: tealAccent, borderWidth: 0.9
      });
      ovPage.drawText(ovBadge, {
        x: oW - 36 - ovBadgeW + 7, y: oy + 1.5, size: 6.8, font: helveticaBold, color: tealAccent
      });

      oy -= 18;
      ovPage.drawText(
        isEs ? 'RESUMEN DE 9 DOMINIOS GENÉTICOS, 5 DIETAS Y EFECTO REBOTE (24GENOMICS)' : '24GENOMICS 9-DOMAIN OVERVIEW, 5-DIET EFFICACY & WEIGHT REBOUND',
        { x: 36, y: oy, size: 11.5, font: helveticaBold, color: darkSlate }
      );
      oy -= 12;
      ovPage.drawText(
        `${isEs ? 'Paciente' : 'Patient'}: ${resolvedPatient}  |  ${isEs ? 'Muestra' : 'Specimen'}: ${sampleId}  |  ${isEs ? (ov24g.dataSourceLabelEs || '24Genomics Nutrition 2.0') : (ov24g.dataSourceLabel || '24Genomics Nutrition 2.0')}`,
        { x: 36, y: oy, size: 7.5, font: helveticaBold, color: tealAccent }
      );
      oy -= 8;
      ovPage.drawLine({ start: { x: 36, y: oy }, end: { x: oW - 36, y: oy }, thickness: 0.8, color: cardBorder });

      // 8 Domain Compact Grid (2 cols x 4 rows)
      oy -= 14;
      ovPage.drawText(
        isEs ? '1. PANEL METABÓLICO DE 8 DOMINIOS (PESO, GRASAS, LÍPIDOS, CARBOS, GLUCOSA, EJERCICIO, ANTIOXIDANTES E INTOLERANCIAS)' : '1. 8-DOMAIN METABOLIC PANEL (WEIGHT, FATS, LIPIDS, CARBS, GLUCOSE, EXERCISE, ANTIOXIDANTS & INTOLERANCES)',
        { x: 36, y: oy, size: 7.4, font: helveticaBold, color: navyPrimary }
      );
      oy -= 10;

      const dColW = (oW - 72 - 10) / 2;
      const dCardH = 74;
      const tierCol = (tier) => {
        if (tier === 'positive' || tier === 'low') return { fg: emeraldDark, bg: emeraldBg };
        if (tier === 'medium_positive' || tier === 'medium_low') return { fg: tealAccent, bg: rgb(240 / 255, 253 / 255, 250 / 255) };
        if (tier === 'medium_negative' || tier === 'medium_high') return { fg: amberDark, bg: amberBg };
        return { fg: alertRed, bg: badgeRedBg };
      };

      const ovDomainsList = (ov24g.overviewDomains || ov24g.domains || []).slice(0, 8);
      ovDomainsList.forEach((dom, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = 36 + col * (dColW + 10);
        const cy = oy - row * (dCardH + 7) - dCardH;
        const tc = tierCol(dom.tier);
        ovPage.drawRectangle({ x: cx, y: cy, width: dColW, height: dCardH, color: white, borderColor: cardBorder, borderWidth: 0.8 });
        ovPage.drawRectangle({ x: cx, y: cy, width: 3.5, height: dCardH, color: tc.fg });

        const domTitle = `${dom.number}. ${(isEs ? dom.titleEs : dom.title) || dom.title || ''}`;
        const scTxt = `${dom.scorePercent}% · ${((isEs ? dom.tierLabelEs : dom.tierLabel) || dom.tierLabel || '').toUpperCase()}`;
        const scW = Math.min(92, helveticaBold.widthOfTextAtSize(scTxt, 5.6) + 8);
        ovPage.drawText(fitSingleLineByWord(domTitle, helveticaBold, 7.5, dColW - scW - 22), { x: cx + 9, y: cy + dCardH - 13, size: 7.5, font: helveticaBold, color: navyPrimary });

        ovPage.drawRectangle({ x: cx + dColW - 8 - scW, y: cy + dCardH - 16, width: scW, height: 11, color: tc.bg, borderColor: tc.fg, borderWidth: 0.6 });
        ovPage.drawText(fitSingleLineByWord(scTxt, helveticaBold, 5.6, scW - 6), { x: cx + dColW - 8 - scW + 4, y: cy + dCardH - 12.5, size: 5.6, font: helveticaBold, color: tc.fg });

        const domSummary = (isEs
          ? (isNutritionist ? (dom.summaryClinicalEs || dom.summaryPatientEs) : dom.summaryPatientEs)
          : (isNutritionist ? dom.summaryClinical : dom.summaryPatient)) || '';
        drawWrappedBlock(ovPage, domSummary, {
          x: cx + 9, y: cy + dCardH - 27, size: 6.3, font: helvetica, color: darkSlate, maxWidth: dColW - 18, lineHeight: 8.4, maxLines: 3
        });

        const topTags = (dom.subTraits || [])
          .filter((st) => isNutritionist || !st.notTested)
          .slice(0, 2)
          .map((st) => `${(isEs ? (st.labelEs || st.label) : st.label)}${st.notTested ? '' : ` (${st.scorePercent}%)`}`)
          .join(' · ');
        if (topTags) {
          ovPage.drawText(fitSingleLineByWord(topTags, helveticaBold, 5.7, dColW - 18), { x: cx + 9, y: cy + 7, size: 5.7, font: helveticaBold, color: mutedSlate });
        }
      });

      oy -= (4 * (dCardH + 7) + 14);

      // Section 2: 5 Diets Row (Domain 9)
      ovPage.drawText(
        isEs ? '2. DOMINIO 9 · EFICACIA DE 5 DIETAS (%) — 100% 24GENOMICS' : '2. DOMAIN 9 · 5-DIET EFFECTIVENESS (%) — 100% 24GENOMICS',
        { x: 36, y: oy, size: 8.0, font: helveticaBold, color: navyPrimary }
      );
      oy -= 10;

      const dietList = diets24g?.diets || [];
      const d5W = (oW - 72 - 8 * 4) / Math.max(1, dietList.length);
      const d5H = 74;
      dietList.forEach((d, idx) => {
        const dx = 36 + idx * (d5W + 8);
        const dc = tierCol(d.tier);
        ovPage.drawRectangle({ x: dx, y: oy - d5H, width: d5W, height: d5H, color: lightBg, borderColor: cardBorder, borderWidth: 0.8 });
        ovPage.drawRectangle({ x: dx, y: oy - 3.5, width: d5W, height: 3.5, color: dc.fg });
        ovPage.drawText(fitSingleLineByWord(String((isEs ? d.shortTitleEs : d.shortTitle) || d.shortTitle || ''), helveticaBold, 6.8, d5W - 12), { x: dx + 6, y: oy - 16, size: 6.8, font: helveticaBold, color: navyPrimary });
        ovPage.drawText(`${d.scorePercent}%`, { x: dx + 6, y: oy - 34, size: 13.0, font: helveticaBold, color: dc.fg });
        ovPage.drawText(fitSingleLineByWord(String((isEs ? d.tierLabelEs : d.tierLabel) || d.tierLabel || '').toUpperCase(), helveticaBold, 5.7, d5W - 12), { x: dx + 6, y: oy - 47, size: 5.7, font: helveticaBold, color: dc.fg });
        drawWrappedBlock(ovPage, String((isEs ? d.patientSummaryEs : d.patientSummary) || ''), {
          x: dx + 6, y: oy - 57, size: 5.4, font: helvetica, color: mutedSlate, maxWidth: d5W - 12, lineHeight: 7.0, maxLines: 2
        });
      });

      oy -= (d5H + 16);

      // Section 3: Weight Rebound Risk & 4-Step Anti-Rebound Protocol
      const rc = tierCol(rebound24g?.tier || 'medium_high');
      const rbH = 148;
      ovPage.drawRectangle({ x: 36, y: oy - rbH, width: oW - 72, height: rbH, color: white, borderColor: cardBorder, borderWidth: 0.9 });
      ovPage.drawRectangle({ x: 36, y: oy - rbH, width: 4, height: rbH, color: rc.fg });

      ovPage.drawText(
        isEs
          ? `3. RIESGO DE EFECTO REBOTE POST-DIETA: ${rebound24g?.riskPercent ?? 50}% (${(rebound24g?.tierLabelEs || rebound24g?.tierLabel || '').toUpperCase()})`
          : `3. POST-DIET WEIGHT REBOUND RISK: ${rebound24g?.riskPercent ?? 50}% (${(rebound24g?.tierLabel || '').toUpperCase()})`,
        { x: 48, y: oy - 16, size: 8.6, font: helveticaBold, color: rc.fg }
      );
      drawWrappedBlock(
        ovPage,
        String(isEs ? (rebound24g?.summaryPatientEs || rebound24g?.summaryPatient || '') : (rebound24g?.summaryPatient || '')),
        { x: 48, y: oy - 30, size: 7.1, font: helvetica, color: darkSlate, maxWidth: oW - 96, lineHeight: 9.4, maxLines: 3 }
      );

      let py = oy - 62;
      (rebound24g?.antiReboundProtocol || []).slice(0, 4).forEach((st, sIdx) => {
        const sTitle = (isEs && st.titleEs) ? st.titleEs : st.title;
        const sDet = (isEs && st.detailEs) ? st.detailEs : st.detail;
        drawWrappedBlock(ovPage, `${sIdx + 1}. ${sTitle}: ${sDet}`, {
          x: 48, y: py, size: 6.5, font: helvetica, color: darkSlate, maxWidth: oW - 96, lineHeight: 8.2, maxLines: 2
        });
        py -= 19;
      });

      ovPage.drawText(
        isEs
          ? '100% derivado de genotipos 24Genomics Nutrition 2.0 (preparado para auto-ampliación con RAW Illumina GSA-24) · Atlas Health Services'
          : '100% derived from 24Genomics Nutrition 2.0 genotypes (Illumina GSA-24 RAW auto-upgrade ready) · Atlas Health Services',
        { x: 36, y: 18, size: 6.8, font: helvetica, color: mutedSlate }
      );

      // =========================================================================
      // DEDICATED VISUAL PAGE: RADAR + TOP 3 + 10 VITAMINS/MINERALS + PHASES + EXERCISE
      // =========================================================================
      const visP = pdfDoc.addPage([595.28, 841.89]);
      const { width: vw, height: vh } = visP.getSize();
      visP.drawRectangle({ x: 0, y: vh - 8, width: vw, height: 8, color: blueDark });
      let vy = vh - 26;
      visP.drawText(
        isEs ? 'ATLAS HEALTH SERVICES · PANEL VISUAL 24GENOMICS' : 'ATLAS HEALTH SERVICES · 24GENOMICS VISUAL INTELLIGENCE',
        { x: 36, y: vy, size: 8.5, font: helveticaBold, color: navyPrimary }
      );
      vy -= 17;
      visP.drawText(
        isEs ? 'RADAR METABÓLICO, 10 MICRONUTRIENTES, FASES DE SUPLEMENTACIÓN Y EJERCICIO' : 'METABOLIC RADAR, 10 MICRONUTRIENTS, 3-PHASE SUPPLEMENTS & EXERCISE',
        { x: 36, y: vy, size: 11.0, font: helveticaBold, color: darkSlate }
      );
      vy -= 10;
      visP.drawLine({ start: { x: 36, y: vy }, end: { x: vw - 36, y: vy }, thickness: 0.8, color: cardBorder });
      vy -= 12;

      // Row 1: Radar + Top 3 Strengths / Top 3 Priorities
      const r1H = 166;
      const rW = 195;
      visP.drawRectangle({ x: 36, y: vy - r1H, width: rW, height: r1H, color: lightBg, borderColor: cardBorder, borderWidth: 0.8 });
      drawPdfRadarChart(visP, {
        cx: 36 + rW / 2,
        cy: vy - r1H / 2 - 2,
        radius: 50,
        labels: ovDomainsList.map((d) => String((isEs ? d.titleEs : d.title) || '').split(' ')[0]),
        values: ovDomainsList.map((d) => d.scorePercent),
        vertexColors: ovDomainsList.map((d) => tierCol(d.tier).fg),
        strokeColor: blueDark,
        gridColor: cardBorder,
        font: helveticaBold,
        labelSize: 5.4,
        labelColor: darkSlate,
      });

      const hlX = 36 + rW + 10;
      const hlW = vw - 72 - rW - 10;
      const hl24 = ov24g.executiveHighlights24g || {};
      const halfH = (r1H - 6) / 2;
      visP.drawRectangle({ x: hlX, y: vy - halfH, width: hlW, height: halfH, color: emeraldBg, borderColor: emeraldDark, borderWidth: 0.7 });
      visP.drawText(isEs ? 'TOP 3 VENTAJAS GENÉTICAS' : 'TOP 3 GENETIC ADVANTAGES', { x: hlX + 8, y: vy - 13, size: 7.2, font: helveticaBold, color: emeraldDark });
      (hl24.topStrengths || []).slice(0, 3).forEach((s, i) => {
        visP.drawText(
          fitSingleLineByWord(`${i + 1}. ${String((isEs ? s.titleEs : s.title) || '')} (${s.scorePercent}%)`, helveticaBold, 6.9, hlW - 16),
          { x: hlX + 8, y: vy - 28 - i * 16, size: 6.9, font: helveticaBold, color: darkSlate }
        );
      });

      const prY = vy - halfH - 6;
      visP.drawRectangle({ x: hlX, y: prY - halfH, width: hlW, height: halfH, color: amberBg, borderColor: amberDark, borderWidth: 0.7 });
      visP.drawText(isEs ? 'TOP 3 PRIORIDADES DE ACCIÓN' : 'TOP 3 ACTION PRIORITIES', { x: hlX + 8, y: prY - 13, size: 7.2, font: helveticaBold, color: amberDark });
      (hl24.topPriorities || []).slice(0, 3).forEach((p, i) => {
        visP.drawText(
          fitSingleLineByWord(`${i + 1}. ${String((isEs ? p.titleEs : p.title) || '')} (${p.scorePercent}%)`, helveticaBold, 6.9, hlW - 16),
          { x: hlX + 8, y: prY - 28 - i * 16, size: 6.9, font: helveticaBold, color: darkSlate }
        );
      });
      vy -= (r1H + 12);

      // Row 2: 10 Micronutrients Visual Board (5x2)
      visP.drawText(
        isEs ? 'TABLERO DE 10 VITAMINAS Y MINERALES 24GENOMICS (A, B6, B9, D, E, K, Ca, Fe, Mg, Zn)' : '10 NATIVE 24GENOMICS VITAMINS & MINERALS (A, B6, B9, D, E, K, Ca, Fe, Mg, Zn)',
        { x: 36, y: vy, size: 7.8, font: helveticaBold, color: navyPrimary }
      );
      vy -= 9;
      const mW = (vw - 72 - 6 * 4) / 5;
      const mH = 56;
      (ov24g.micronutrientBoard24g || []).slice(0, 10).forEach((mc, idx) => {
        const col = idx % 5;
        const row = Math.floor(idx / 5);
        const mx = 36 + col * (mW + 6);
        const my = vy - row * (mH + 6) - mH;
        const mcCol = tierCol(mc.tier);
        visP.drawRectangle({ x: mx, y: my, width: mW, height: mH, color: white, borderColor: mc.isAlert ? alertRed : cardBorder, borderWidth: mc.isAlert ? 1.0 : 0.7 });
        drawPdfDonutGauge(visP, {
          cx: mx + 17, cy: my + mH - 18, r: 10, thickness: 2.3, percent: mc.scorePercent, color: mcCol.fg, trackColor: cardBorder, font: helveticaBold, fontSize: 5.5, textColor: darkSlate
        });
        visP.drawText(mc.symbol, { x: mx + 32, y: my + mH - 15, size: 8.2, font: helveticaBold, color: mcCol.fg });
        visP.drawText(fitSingleLineByWord(String((isEs ? mc.nameEs : mc.name) || ''), helveticaBold, 5.9, mW - 36), { x: mx + 32, y: my + mH - 25, size: 5.9, font: helveticaBold, color: darkSlate });
        visP.drawText(fitSingleLineByWord(String((isEs ? mc.foodSourcesEs : mc.foodSources) || ''), helvetica, 5.2, mW - 12), { x: mx + 6, y: my + 7, size: 5.2, font: helvetica, color: mutedSlate });
      });
      vy -= (2 * (mH + 6) + 12);

      // Row 3: 3-Phase Dynamic Supplement Roadmap (#5)
      visP.drawText(
        isEs ? 'HOJA DE RUTA DE SUPLEMENTACIÓN EN 3 FASES (60 DÍAS) · QUÉ NECESITAS Y QUÉ NO' : '3-PHASE DNA SUPPLEMENT ROADMAP (60 DAYS) · REQUIRED VS. NOT REQUIRED',
        { x: 36, y: vy, size: 7.8, font: helveticaBold, color: navyPrimary }
      );
      vy -= 9;
      const phW = (vw - 72 - 16) / 3;
      const phH = 68;
      (ov24g.supplementPhases24g || []).slice(0, 3).forEach((ph, idx) => {
        const px = 36 + idx * (phW + 8);
        const pc = ph.status === 'required' ? emeraldDark : ph.status === 'optional' ? blueDark : mutedSlate;
        const pbg = ph.status === 'required' ? emeraldBg : ph.status === 'optional' ? blueBg : lightBg;
        visP.drawRectangle({ x: px, y: vy - phH, width: phW, height: phH, color: pbg, borderColor: pc, borderWidth: 0.8 });
        visP.drawText(String(isEs ? ph.badgeEs : ph.badge), { x: px + 7, y: vy - 13, size: 5.8, font: helveticaBold, color: pc });
        visP.drawText(fitSingleLineByWord(String((isEs ? ph.titleEs : ph.title) || ''), helveticaBold, 6.6, phW - 14), { x: px + 7, y: vy - 25, size: 6.6, font: helveticaBold, color: darkSlate });
        visP.drawText(fitSingleLineByWord(String((isEs ? ph.nutrientsEs : ph.nutrients) || ''), helveticaBold, 5.9, phW - 14), { x: px + 7, y: vy - 38, size: 5.9, font: helveticaBold, color: navyPrimary });
        drawWrappedBlock(visP, String((isEs ? ph.rationaleEs : ph.rationale) || ''), {
          x: px + 7, y: vy - 49, size: 5.4, font: helvetica, color: darkSlate, maxWidth: phW - 14, lineHeight: 7.2, maxLines: 2
        });
      });
      vy -= (phH + 14);

      // Row 4: Anthropometrics (Left) + Weekly Exercise Blueprint (Right)
      const b4H = 148;
      const l4W = (vw - 72 - 10) * 0.44;
      const r4W = (vw - 72 - 10) * 0.56;
      const r4X = 36 + l4W + 10;

      visP.drawRectangle({ x: 36, y: vy - b4H, width: l4W, height: b4H, color: lightBg, borderColor: cardBorder, borderWidth: 0.8 });
      visP.drawText(isEs ? 'PERFIL ANTROPOMÉTRICO Y MACROS' : 'ANTHROPOMETRIC & MACRO TARGETS', { x: 44, y: vy - 15, size: 7.4, font: helveticaBold, color: navyPrimary });
      const anP = ov24g.anthropometrics;
      if (anP) {
        visP.drawText(`${isEs ? 'IMC' : 'BMI'}: ${anP.bmi} (${isEs ? anP.bmiCategoryEs : anP.bmiCategory}) · ${anP.weightKg}kg`, { x: 44, y: vy - 32, size: 7.2, font: helveticaBold, color: darkSlate });
        visP.drawText(`BMR ${anP.bmr} | TDEE ${anP.dee} | ${isEs ? 'Objetivo' : 'Target'} ${anP.targetKcal} kcal`, { x: 44, y: vy - 48, size: 7.0, font: helveticaBold, color: emeraldDark });
        visP.drawText(`${isEs ? 'Proteína' : 'Protein'}: ${anP.macros.proteinG}g (${anP.macros.proteinPct}%)`, { x: 44, y: vy - 70, size: 7.0, font: helvetica, color: darkSlate });
        visP.drawText(`${isEs ? 'Carbohidratos' : 'Carbs'}: ${anP.macros.carbsG}g (${anP.macros.carbsPct}%)`, { x: 44, y: vy - 86, size: 7.0, font: helvetica, color: darkSlate });
        visP.drawText(`${isEs ? 'Grasas' : 'Healthy Fats'}: ${anP.macros.fatsG}g (${anP.macros.fatsPct}%) · ${isEs ? 'Fibra' : 'Fiber'} ${anP.macros.fiberG}g`, { x: 44, y: vy - 102, size: 7.0, font: helvetica, color: darkSlate });
      } else {
        visP.drawText(
          isEs
            ? 'Introduce edad, peso y altura en tu Portal Digital para ver tus gramos exactos de Proteína, Carbos y Grasas.'
            : 'Enter age, weight & height in your Digital Portal to calculate exact daily kcal & Protein/Carb/Fat gram targets.',
          { x: 44, y: vy - 36, size: 7.0, font: helvetica, color: darkSlate, maxWidth: l4W - 16, lineHeight: 10.0 }
        );
      }

      const exP = ov24g.exerciseBlueprint24g || {};
      visP.drawRectangle({ x: r4X, y: vy - b4H, width: r4W, height: b4H, color: white, borderColor: cardBorder, borderWidth: 0.8 });
      visP.drawText(`${isEs ? 'PLAN SEMANAL DE EJERCICIO' : 'WEEKLY DNA EXERCISE PLAN'} (${exP.efficacyScore ?? 72}%)`, { x: r4X + 8, y: vy - 15, size: 7.4, font: helveticaBold, color: tealAccent });
      (exP.pillars || []).slice(0, 3).forEach((pl, i) => {
        visP.drawText(`${i + 1}. ${String((isEs ? pl.titleEs : pl.title) || '').slice(0, 48)}`, { x: r4X + 8, y: vy - 34 - i * 26, size: 6.8, font: helveticaBold, color: darkSlate });
        visP.drawText(String((isEs ? pl.detailEs : pl.detail) || '').slice(0, 68), { x: r4X + 14, y: vy - 44 - i * 26, size: 6.0, font: helvetica, color: mutedSlate });
      });
      const wkStr = (exP.weeklySchedule || []).map((w) => `${isEs ? w.dayEs : w.day}:${isEs ? w.focusEs : w.focus}`).join(' | ');
      visP.drawText(wkStr.slice(0, 74), { x: r4X + 8, y: vy - b4H + 14, size: 6.0, font: helveticaBold, color: navyPrimary });

      visP.drawText(
        isEs
          ? 'Panel Visual 24Genomics (Radar, 10 Micronutrientes, Fases y Ejercicio) · Atlas Health Services'
          : '24Genomics Visual Intelligence (Radar, 10 Micronutrients, Supplement Phases & Exercise) · Atlas Health Services',
        { x: 36, y: 18, size: 6.8, font: helvetica, color: mutedSlate }
      );

      // =========================================================================
      // DEDICATED PAGE 7: DNA × BLOOD LABS · HABIT IMPACT · 24H DAY · DINING · RED LINES
      // =========================================================================
      const prP = pdfDoc.addPage([595.28, 841.89]);
      const { width: pw, height: ph } = prP.getSize();
      prP.drawRectangle({ x: 0, y: ph - 8, width: pw, height: 8, color: navyPrimary });
      let py7 = ph - 26;
      prP.drawText(
        isEs ? 'ATLAS HEALTH SERVICES · PRECISIÓN CLÍNICA 24GENOMICS' : 'ATLAS HEALTH SERVICES · 24GENOMICS CLINICAL PRECISION',
        { x: 36, y: py7, size: 8.5, font: helveticaBold, color: navyPrimary }
      );
      py7 -= 17;
      prP.drawText(
        isEs ? 'ANALÍTICA RECOMENDADA, IMPACTO DE HÁBITOS, DÍA 24H, RESTAURANTES Y LÍNEAS ROJAS' : 'DNA × BLOOD LABS, HABIT IMPACT, 24H MASTER DAY, DINING OUT & SAFETY RED LINES',
        { x: 36, y: py7, size: 10.4, font: helveticaBold, color: darkSlate }
      );
      py7 -= 9;
      prP.drawLine({ start: { x: 36, y: py7 }, end: { x: pw - 36, y: py7 }, thickness: 0.8, color: cardBorder });
      py7 -= 12;

      const tW = pw - 72;
      prP.drawText(
        isEs ? '1. ANALÍTICA DE SANGRE RECOMENDADA POR TU ADN 24GENOMICS' : '1. RECOMMENDED BLOOD BIOMARKER PANEL BY YOUR 24GENOMICS DNA',
        { x: 36, y: py7, size: 7.6, font: helveticaBold, color: navyPrimary }
      );
      py7 -= 10;
      (ov24g.recommendedBloodTests24g || []).slice(0, 5).forEach((lt, idx) => {
        const rh = 24;
        prP.drawRectangle({ x: 36, y: py7 - rh, width: tW, height: rh, color: idx % 2 === 0 ? lightBg : white, borderColor: cardBorder, borderWidth: 0.6 });
        prP.drawText(String((isEs ? lt.nameEs : lt.name) || '').slice(0, 26), { x: 42, y: py7 - 14, size: 6.8, font: helveticaBold, color: darkSlate });
        prP.drawText(String(lt.optimalRange || ''), { x: 175, y: py7 - 14, size: 6.6, font: helveticaBold, color: emeraldDark });
        prP.drawText(String((isEs ? lt.whyEs : lt.why) || '').slice(0, 68), { x: 252, y: py7 - 14, size: 6.2, font: helvetica, color: darkSlate });
        py7 -= rh;
      });
      py7 -= 12;

      // 2. Habit Risk Reduction Bars
      const hm = ov24g.habitRiskReductionModel24g || {};
      const bR = hm.geneticBaselineRiskPct ?? 65;
      const eR = hm.fullProtocolEffectiveRiskPct ?? 26;
      prP.drawRectangle({ x: 36, y: py7 - 52, width: tW, height: 52, color: emeraldBg, borderColor: emeraldDark, borderWidth: 0.7 });
      prP.drawText(
        isEs ? `2. IMPACTO DE HÁBITOS: RIESGO SOLO ADN (${bR}%) -> CON TU PROTOCOLO ACTIVO (~${eR}%)` : `2. HABIT IMPACT: DNA ALONE (${bR}%) -> WITH ACTIVE 4-HABIT PROTOCOL (~${eR}%)`,
        { x: 44, y: py7 - 14, size: 7.4, font: helveticaBold, color: emeraldDark }
      );
      prP.drawRectangle({ x: 44, y: py7 - 28, width: Math.max(12, ((tW - 100) * bR) / 100), height: 7, color: alertRed });
      prP.drawRectangle({ x: 44, y: py7 - 42, width: Math.max(12, ((tW - 100) * eR) / 100), height: 7, color: emeraldDark });
      py7 -= 64;

      // 3. 24h Integrated Day
      prP.drawText(isEs ? '3. UN DÍA REAL EN TU VIDA (TIMELINE 24H INTEGRADO)' : '3. ONE REAL DAY IN YOUR LIFE (INTEGRATED 24H TIMELINE)', { x: 36, y: py7, size: 7.6, font: helveticaBold, color: navyPrimary });
      py7 -= 10;
      (ov24g.dailyMasterTimeline24g || []).slice(0, 7).forEach((sl, idx) => {
        const rh = 20;
        prP.drawRectangle({ x: 36, y: py7 - rh, width: tW, height: rh, color: idx % 2 === 0 ? lightBg : white, borderColor: cardBorder, borderWidth: 0.5 });
        prP.drawText(sl.timeLabel, { x: 42, y: py7 - 12.5, size: 6.6, font: helveticaBold, color: tealAccent });
        prP.drawText(`${String((isEs ? sl.titleEs : sl.title) || '').slice(0, 34)} — ${String((isEs ? sl.detailEs : sl.detail) || '').slice(0, 62)}`, { x: 82, y: py7 - 12.5, size: 6.2, font: helvetica, color: darkSlate });
        py7 -= rh;
      });
      py7 -= 12;

      // 4 & 5: Dining Out (Left) + Clinical Safety Red Lines (Right)
      const hW = (tW - 10) / 2;
      const bH = 212;
      prP.drawRectangle({ x: 36, y: py7 - bH, width: hW, height: bH, color: white, borderColor: cardBorder, borderWidth: 0.8 });
      prP.drawText(isEs ? '4. GUÍA DE RESTAURANTES Y VIAJES' : '4. RESTAURANT & TRAVEL GUIDE', { x: 44, y: py7 - 15, size: 7.4, font: helveticaBold, color: tealAccent });
      (ov24g.diningOutGuide24g?.waiterRules || []).slice(0, 4).forEach((w, i) => {
        prP.drawText(`${i + 1}. [${w.tag}] ${String((isEs ? w.ruleEs : w.rule) || '').slice(0, 62)}`, { x: 44, y: py7 - 34 - i * 32, size: 6.2, font: helvetica, color: darkSlate, maxWidth: hW - 16, lineHeight: 8.6 });
      });

      const rX = 36 + hW + 10;
      prP.drawRectangle({ x: rX, y: py7 - bH, width: hW, height: bH, color: badgeRedBg, borderColor: alertRed, borderWidth: 0.8 });
      prP.drawText(isEs ? '5. LÍNEAS ROJAS DE SEGURIDAD' : '5. CLINICAL SAFETY RED LINES', { x: rX + 8, y: py7 - 15, size: 7.4, font: helveticaBold, color: alertRed });
      (ov24g.clinicalSafetyRedLines24g || []).slice(0, 4).forEach((rl, i) => {
        prP.drawText(`${i + 1}. ${String((isEs ? rl.titleEs : rl.title) || '').slice(0, 46)}`, { x: rX + 8, y: py7 - 32 - i * 42, size: 6.5, font: helveticaBold, color: alertRed });
        prP.drawText(String((isEs ? rl.detailEs : rl.detail) || '').slice(0, 92), { x: rX + 12, y: py7 - 42 - i * 42, size: 6.0, font: helvetica, color: darkSlate, maxWidth: hW - 22, lineHeight: 8.2 });
      });

      prP.drawText(
        isEs ? 'Precisión Clínica 24Genomics (Analítica, Día 24h, Restaurantes y Seguridad) · Atlas Health Services' : '24Genomics Clinical Precision (Blood Labs, 24h Day, Dining Out & Red Lines) · Atlas Health Services',
        { x: 36, y: 18, size: 6.8, font: helvetica, color: mutedSlate }
      );
    }

    // =========================================================================
    // SECTION II: MERGE ORIGINAL 24GENETICS LABORATORY REPORT (IF REQUESTED)
    // =========================================================================
    if (effectiveIncludeOriginal) {
      let originalBytes = null;
      const candidateOriginalPath = path.join(process.cwd(), `public/reports/24genetics/${sampleId}_Nutrition.pdf`);
      const originalPdfPath = fs.existsSync(candidateOriginalPath) ? candidateOriginalPath : null;
      if (originalPdfPath) {
        try {
          originalBytes = fs.readFileSync(originalPdfPath);
        } catch (e) {
          console.warn('[24Genomics PDF] Local read failed, falling back to CDN fetch:', e.message);
        }
      }

      // In production Cloud Functions / Serverless, resolve original PDF dynamically from Firestore or sample CDN
      if (!originalBytes) {
        const candidateCdnUrls = [
          storedReport?.nutritionPdfUrl || storedReport?.originalPdfUrl,
          `https://www.atlashealth-services.com/reports/24genetics/${encodeURIComponent(sampleId)}_Nutrition.pdf`,
          `https://med-peptides-app-27a3a.web.app/reports/24genetics/${encodeURIComponent(sampleId)}_Nutrition.pdf`,
        ].filter(Boolean);
        for (const cdnUrl of candidateCdnUrls) {
          try {
            const cdnRes = await fetch(cdnUrl, { cache: 'force-cache' });
            if (cdnRes.ok) {
              const arrayBuffer = await cdnRes.arrayBuffer();
              originalBytes = Buffer.from(arrayBuffer);
              break;
            }
          } catch (fetchErr) {
            console.warn(`[24Genomics PDF] CDN fetch failed for ${cdnUrl}:`, fetchErr.message);
          }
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
          borderColor: blueDark,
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
        dividerPage.drawText(`${isEs ? 'Paciente' : 'Patient'}: ${resolvedPatient}`, { x: 76, y: boxTop + 148, size: 9.5, font: helveticaBold, color: darkSlate });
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
        dividerPage.drawText('• Section I: Personalized nutrition guide, compounding formulation & daily posology.', {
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
            page: 'PDF P. 15-28',
            orig: '(Doc P. 11-24)'
          },
          {
            title: '2. Nutrigenomic Sensitivities & Food Intolerances (Lactose, Gluten, Salt, DAO)',
            sub: 'Lactose intolerance, salt-sensitive hypertension, DAO histamine metabolism & coeliac risk',
            page: 'PDF P. 29-37',
            orig: '(Doc P. 25-33)'
          },
          {
            title: '3. Micronutrient Metabolism & Co-Factors (Folate B9, D, B6, Iron, Calcium, Zn)',
            sub: 'MTHFR methylation, GC vitamin D carrier, B-complex and essential cellular minerals',
            page: 'PDF P. 38-50',
            orig: '(Doc P. 34-46)'
          },
          {
            title: '4. Lipids, Cardiovascular & Caffeine Metabolism (Cholesterol, Triglycerides, Coffee)',
            sub: 'LDL cholesterol regulation, hepatic triglyceride clearance, omega-6 and caffeine half-life',
            page: 'PDF P. 51-58',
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

        // Append Ancestry PDF Pages dynamically when available for this sample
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
