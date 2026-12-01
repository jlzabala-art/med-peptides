import { PDFDocument, rgb } from 'pdf-lib';
import QRCode from 'qrcode';
import {
  evaluateNutrigenomicProfile,
  COMMERCIAL_LOCAL_SUPPLEMENTS,
  THREE_CAPSULE_PROTOCOL,
} from '@/data/genomics/clinicalNutrigenomicEngine';
import { getGenomicReport } from '@/services/genomicsRepository';
import { getOrTranslateArabicReport } from '@/lib/genomics/translateGenomicReportAr';
import {
  AR_17_FAMILIES,
  AR_DAYS_OF_WEEK,
  AR_PLATE_STEPS,
  translateDietTitleAr,
  translateFoodNameAr,
  translateTierLabelAr,
} from '@/data/genomics/i18n/arClinicalCatalog';
import {
  registerArabicFonts,
  drawRtlText,
  drawRtlWrappedBlock,
} from '@/lib/pdf/arabicPdfHelper';

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN = 36;
const CONTENT_WIDTH = A4_WIDTH - MARGIN * 2;
const RIGHT_X = A4_WIDTH - MARGIN;

const GCP_BLUE = rgb(26 / 255, 115 / 255, 232 / 255);
const GCP_DARK = rgb(32 / 255, 33 / 255, 36 / 255);
const GCP_BODY = rgb(60 / 255, 64 / 255, 67 / 255);
const GCP_MUTED = rgb(95 / 255, 99 / 255, 104 / 255);
const GCP_BORDER = rgb(218 / 255, 220 / 255, 224 / 255);
const GCP_SURFACE = rgb(248 / 255, 249 / 255, 250 / 255);
const GCP_BLUE_SOFT = rgb(232 / 255, 240 / 255, 254 / 255);
const GCP_GREEN = rgb(19 / 255, 115 / 255, 51 / 255);
const GCP_GREEN_BG = rgb(230 / 255, 244 / 255, 234 / 255);
const GCP_AMBER = rgb(176 / 255, 96 / 255, 0 / 255);
const GCP_RED = rgb(197 / 255, 34 / 255, 31 / 255);
const WHITE = rgb(1, 1, 1);

function drawRtlHeaderBanner(page, { kicker, title, patientName, sampleId, pageNum, totalPages, arBold, arRegular }) {
  page.drawRectangle({
    x: 0,
    y: A4_HEIGHT - 64,
    width: A4_WIDTH,
    height: 64,
    color: GCP_SURFACE,
  });
  page.drawLine({
    start: { x: 0, y: A4_HEIGHT - 64 },
    end: { x: A4_WIDTH, y: A4_HEIGHT - 64 },
    thickness: 1,
    color: GCP_BORDER,
  });
  // Right vertical Google Blue accent strip
  page.drawRectangle({
    x: A4_WIDTH - 6,
    y: A4_HEIGHT - 64,
    width: 6,
    height: 64,
    color: GCP_BLUE,
  });

  drawRtlText(page, kicker, {
    rightX: RIGHT_X,
    y: A4_HEIGHT - 22,
    size: 8.5,
    font: arBold,
    color: GCP_BLUE,
  });
  drawRtlText(page, title, {
    rightX: RIGHT_X,
    y: A4_HEIGHT - 42,
    size: 14,
    font: arBold,
    color: GCP_DARK,
  });

  // Top-left compact badge
  page.drawText(`#${sampleId} · ${pageNum}/${totalPages}`, {
    x: MARGIN,
    y: A4_HEIGHT - 24,
    size: 8.5,
    font: arRegular,
    color: GCP_MUTED,
  });
  drawRtlText(page, patientName || 'المريض', {
    rightX: MARGIN + 150,
    y: A4_HEIGHT - 42,
    size: 9.5,
    font: arBold,
    color: GCP_BODY,
  });

  // Footer
  page.drawLine({
    start: { x: MARGIN, y: 32 },
    end: { x: RIGHT_X, y: 32 },
    thickness: 0.6,
    color: GCP_BORDER,
  });
  drawRtlText(
    page,
    `Atlas Health Services · تقرير التغذية الجينية الدقيق (${sampleId}) · صفحة ${pageNum} من ${totalPages}`,
    {
      rightX: RIGHT_X,
      y: 18,
      size: 7.5,
      font: arRegular,
      color: GCP_MUTED,
    }
  );
}

/**
 * Generates native RTL Modern Standard Arabic PDF reports (Meal Plan or Formulation Dossier)
 * using IBM Plex Sans Arabic TTF + BiDi visual shaping (zero Chromium required).
 */
export async function generateArabicDnaPdf({
  mode = 'mealplan',
  sampleId = '24G-QA-90421',
  patientName,
  doctorName,
  clinicName,
  isOptionA = false,
  audience = 'patient',
  nutritionistToken = null,
} = {}) {
  const isNutritionist = audience === 'nutritionist';
  const storedReport = await getGenomicReport(sampleId).catch(() => null);

  const resolvedPatient = patientName || storedReport?.patientName;
  const resolvedDoctor = doctorName || storedReport?.doctor;
  const resolvedClinic = clinicName || storedReport?.clinic;

  const plan = evaluateNutrigenomicProfile({
    patientName: resolvedPatient,
    sampleCode: sampleId,
    clinic: resolvedClinic,
    doctor: resolvedDoctor,
    genotypes: storedReport?.snps,
    ancestry: storedReport?.ancestry,
  });

  const { data: arData } = await getOrTranslateArabicReport({
    sampleCode: sampleId,
    clinicalProfile: plan,
  });

  const pdfDoc = await PDFDocument.create();
  const { arRegular, arBold } = await registerArabicFonts(pdfDoc);

  const portalUrl = `https://www.atlashealth-services.com/patient/dna-report?patient=${encodeURIComponent(
    plan.patient?.name || ''
  )}&sample=${encodeURIComponent(sampleId)}&lang=ar${
    isNutritionist && nutritionistToken ? `&view=nutritionist&nt=${encodeURIComponent(nutritionistToken)}` : ''
  }`;
  const qrDataUrl = await QRCode.toDataURL(portalUrl, { margin: 1, width: 140 });
  const qrImage = await pdfDoc.embedPng(Buffer.from(qrDataUrl.split(',')[1], 'base64'));

  const totalPages = 4;

  // ── PAGE 1: Cover Summary + Diet Ranking + 5 Body Priorities ──────────────────
  const p1 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  drawRtlHeaderBanner(p1, {
    kicker: mode === 'mealplan' ? 'خطة الوجبات والأطعمة الجينية (RTL)' : 'ملف التغذية والمكملات الجيني (RTL)',
    title: 'تقرير التغذية الدقيقة المبني على الحمض النووي',
    patientName: plan.patient?.name,
    sampleId,
    pageNum: 1,
    totalPages,
    arBold,
    arRegular,
  });

  let curY = A4_HEIGHT - 82;

  // Top Summary Card + QR Code on Left
  p1.drawRectangle({
    x: MARGIN,
    y: curY - 94,
    width: CONTENT_WIDTH,
    height: 94,
    color: WHITE,
    borderColor: GCP_BORDER,
    borderWidth: 1,
  });
  p1.drawRectangle({
    x: RIGHT_X - 4,
    y: curY - 94,
    width: 4,
    height: 94,
    color: GCP_BLUE,
  });
  p1.drawImage(qrImage, {
    x: MARGIN + 10,
    y: curY - 84,
    width: 74,
    height: 74,
  });
  drawRtlText(p1, 'بوابة المريض التفاعلية', {
    rightX: MARGIN + 86,
    y: curY - 91,
    size: 6.5,
    font: arRegular,
    color: GCP_MUTED,
  });

  drawRtlText(p1, `الاسم: ${plan.patient?.name || ''}  |  العيادة: ${plan.patient?.clinic || ''}`, {
    rightX: RIGHT_X - 14,
    y: curY - 20,
    size: 10,
    font: arBold,
    color: GCP_DARK,
  });
  drawRtlWrappedBlock(p1, arData?.clinicalSynthesisAr || plan.ancestralMetabolicProfile?.clinicalSynthesisEn || '', {
    rightX: RIGHT_X - 14,
    y: curY - 38,
    size: 8.5,
    font: arRegular,
    color: GCP_BODY,
    maxWidth: CONTENT_WIDTH - 115,
    lineHeight: 13,
    maxLines: 4,
  });

  curY -= 110;

  // Recommended Diet + Rebound Risk Strip
  const recDiet = plan.dietEffectivenessProfile?.recommendedDiet;
  const rebound = plan.weightReboundProfile;
  p1.drawRectangle({
    x: MARGIN,
    y: curY - 68,
    width: CONTENT_WIDTH,
    height: 68,
    color: GCP_GREEN_BG,
    borderColor: GCP_BORDER,
    borderWidth: 1,
  });
  drawRtlText(
    p1,
    `الاستراتيجية الغذائية المثلى: ${translateDietTitleAr(recDiet?.id, recDiet?.headline)} (${recDiet?.scorePercent || 85}%)`,
    {
      rightX: RIGHT_X - 12,
      y: curY - 20,
      size: 10.5,
      font: arBold,
      color: GCP_GREEN,
    }
  );
  drawRtlText(
    p1,
    `مؤشر استعادة الوزن: ${translateTierLabelAr(rebound?.tierLabel)} (${rebound?.riskPercent || 65}%)`,
    {
      rightX: RIGHT_X - 12,
      y: curY - 38,
      size: 9,
      font: arBold,
      color: GCP_DARK,
    }
  );
  drawRtlWrappedBlock(p1, arData?.recommendedDietRationaleAr || recDiet?.rationalePatient || '', {
    rightX: RIGHT_X - 12,
    y: curY - 54,
    size: 8,
    font: arRegular,
    color: GCP_BODY,
    maxWidth: CONTENT_WIDTH - 24,
    lineHeight: 11.5,
    maxLines: 1,
  });

  curY -= 86;

  // 5 Key Body Priorities
  drawRtlText(p1, 'الأولويات الخمس الرئيسية لجسمك', {
    rightX: RIGHT_X,
    y: curY,
    size: 12,
    font: arBold,
    color: GCP_BLUE,
  });
  curY -= 18;

  for (const ax of (plan.fiveClinicalAxes || []).slice(0, 5)) {
    const arAx = arData?.axes?.find((a) => a.id === ax.id);
    const cardH = 74;
    p1.drawRectangle({
      x: MARGIN,
      y: curY - cardH,
      width: CONTENT_WIDTH,
      height: cardH,
      color: WHITE,
      borderColor: GCP_BORDER,
      borderWidth: 0.8,
    });
    const isHigh = ax.riskLevel?.includes('HIGH') || ax.riskLevel?.includes('SAFETY');
    const accent = isHigh ? GCP_RED : ax.riskLevel?.includes('MODERATE') ? GCP_AMBER : GCP_GREEN;
    p1.drawRectangle({
      x: RIGHT_X - 3.5,
      y: curY - cardH,
      width: 3.5,
      height: cardH,
      color: accent,
    });

    drawRtlText(p1, `${ax.number}. ${arAx?.titleAr || ax.titleEn}`, {
      rightX: RIGHT_X - 12,
      y: curY - 17,
      size: 9.5,
      font: arBold,
      color: GCP_DARK,
    });
    p1.drawText(`${ax.riskLevel} (${ax.score}/100)`, {
      x: MARGIN + 10,
      y: curY - 17,
      size: 8,
      font: arBold,
      color: accent,
    });
    drawRtlWrappedBlock(p1, arAx?.clinicalFindingAr || ax.clinicalFindingEn || '', {
      rightX: RIGHT_X - 12,
      y: curY - 33,
      size: 8,
      font: arRegular,
      color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 24,
      lineHeight: 11.5,
      maxLines: 2,
    });
    if (arAx?.targetAr || ax.proteinTargetEn) {
      drawRtlWrappedBlock(p1, `التوصية: ${arAx?.targetAr || ax.proteinTargetEn}`, {
        rightX: RIGHT_X - 12,
        y: curY - 59,
        size: 7.8,
        font: arBold,
        color: GCP_GREEN,
        maxWidth: CONTENT_WIDTH - 24,
        lineHeight: 10.5,
        maxLines: 1,
      });
    }
    curY -= cardH + 8;
  }

  // ── PAGE 2: 1-2-3 Plate Rule + 7-Day Meal Plan ───────────────────────────────
  const p2 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  drawRtlHeaderBanner(p2, {
    kicker: 'الفصل 4 · التغذية العملية اليومية',
    title: 'قاعدة الطبق 1-2-3 وخطة الوجبات لمدة 7 أيام',
    patientName: plan.patient?.name,
    sampleId,
    pageNum: 2,
    totalPages,
    arBold,
    arRegular,
  });

  curY = A4_HEIGHT - 82;
  drawRtlText(p2, 'قاعدة ترتيب الطبق 1-2-3 (لخفض ذروة السكر بعد الوجبة بنسبة 45%)', {
    rightX: RIGHT_X,
    y: curY,
    size: 11,
    font: arBold,
    color: GCP_BLUE,
  });
  curY -= 14;

  for (const st of AR_PLATE_STEPS) {
    p2.drawRectangle({
      x: MARGIN,
      y: curY - 32,
      width: CONTENT_WIDTH,
      height: 32,
      color: GCP_SURFACE,
      borderColor: GCP_BORDER,
      borderWidth: 0.7,
    });
    drawRtlText(p2, st.titleAr, {
      rightX: RIGHT_X - 10,
      y: curY - 13,
      size: 8.5,
      font: arBold,
      color: GCP_DARK,
    });
    drawRtlWrappedBlock(p2, `${st.examplesAr}`, {
      rightX: RIGHT_X - 10,
      y: curY - 25,
      size: 7.5,
      font: arRegular,
      color: GCP_MUTED,
      maxWidth: CONTENT_WIDTH - 20,
      lineHeight: 10,
      maxLines: 1,
    });
    curY -= 38;
  }

  curY -= 8;
  drawRtlText(p2, 'جدول الوجبات الأسبوعي الدقيق (7 أيام)', {
    rightX: RIGHT_X,
    y: curY,
    size: 11.5,
    font: arBold,
    color: GCP_BLUE,
  });
  curY -= 16;

  for (const d of (plan.sevenDayMealPlan || []).slice(0, 7)) {
    const arD = arData?.sevenDayMealPlan?.find((x) => x.day === d.day);
    const dayLabel = AR_DAYS_OF_WEEK[d.day]?.label || d.dayName;
    const rowH = 74;
    p2.drawRectangle({
      x: MARGIN,
      y: curY - rowH,
      width: CONTENT_WIDTH,
      height: rowH,
      color: WHITE,
      borderColor: GCP_BORDER,
      borderWidth: 0.7,
    });
    p2.drawRectangle({
      x: RIGHT_X - 3.5,
      y: curY - rowH,
      width: 3.5,
      height: rowH,
      color: GCP_BLUE,
    });
    drawRtlText(p2, `اليوم ${d.day} (${dayLabel}) · ${arD?.themeAr || d.themeEn}`, {
      rightX: RIGHT_X - 10,
      y: curY - 14,
      size: 8.8,
      font: arBold,
      color: GCP_BLUE,
    });
    drawRtlWrappedBlock(p2, `الإفطار: ${arD?.breakfastAr || d.breakfast}`, {
      rightX: RIGHT_X - 10,
      y: curY - 28,
      size: 7.6,
      font: arRegular,
      color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 20,
      lineHeight: 10.5,
      maxLines: 1,
    });
    drawRtlWrappedBlock(p2, `الغداء: ${arD?.lunchAr || d.lunch}`, {
      rightX: RIGHT_X - 10,
      y: curY - 41,
      size: 7.6,
      font: arRegular,
      color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 20,
      lineHeight: 10.5,
      maxLines: 1,
    });
    drawRtlWrappedBlock(p2, `السناك: ${arD?.snackAr || d.snack} | العشاء: ${arD?.dinnerAr || d.dinner}`, {
      rightX: RIGHT_X - 10,
      y: curY - 54,
      size: 7.6,
      font: arRegular,
      color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 20,
      lineHeight: 10.5,
      maxLines: 2,
    });
    curY -= rowH + 6;
  }

  // ── PAGE 3: 17-Family Traffic Light Food Matrix ───────────────────────────────
  const p3 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  drawRtlHeaderBanner(p3, {
    kicker: 'الفصل 3 · دليل السوبرماركت والمطبخ',
    title: 'الإشارة الضوئية لـ 17 عائلة غذائية',
    patientName: plan.patient?.name,
    sampleId,
    pageNum: 3,
    totalPages,
    arBold,
    arRegular,
  });

  curY = A4_HEIGHT - 82;
  drawRtlText(p3, 'الأخضر: تناول بحرية  |  الأصفر: حصة معتدلة (1-2 مرة/أسبوع)  |  الأحمر: تجنب لسلامة جيناتك', {
    rightX: RIGHT_X,
    y: curY,
    size: 8.5,
    font: arBold,
    color: GCP_DARK,
  });
  curY -= 16;

  for (const fam of (plan.fagron17SubfamilyMatrix || []).slice(0, 17)) {
    const famAr = AR_17_FAMILIES[fam.code] || fam.familyEn;
    const rowH = 38;
    p3.drawRectangle({
      x: MARGIN,
      y: curY - rowH,
      width: CONTENT_WIDTH,
      height: rowH,
      color: WHITE,
      borderColor: GCP_BORDER,
      borderWidth: 0.6,
    });
    drawRtlText(p3, `${fam.code} ${famAr}  [مسموح: ${fam.greenFoods.length} | معتدل: ${fam.amberFoods.length} | تجنب: ${fam.redFoods.length}]`, {
      rightX: RIGHT_X - 8,
      y: curY - 13,
      size: 8.2,
      font: arBold,
      color: GCP_BLUE,
    });
    const previewFoods = (fam.greenFoods.length > 0 ? fam.greenFoods : fam.amberFoods)
      .slice(0, 4)
      .map((f) => translateFoodNameAr(f.nameEn).split(' (')[0])
      .join(' · ');
    drawRtlWrappedBlock(p3, previewFoods || 'راجع القائمة التفصيلية في البوابة التفاعلية', {
      rightX: RIGHT_X - 8,
      y: curY - 26,
      size: 7.4,
      font: arRegular,
      color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 16,
      lineHeight: 10,
      maxLines: 1,
    });
    curY -= rowH + 4;
  }

  // ── PAGE 4: Grocery Checklist + Pharmacy Supplement Protocol ──────────────────
  const p4 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  drawRtlHeaderBanner(p4, {
    kicker: 'الفصلان 5 و 6 · التطبيق العملي والمكملات',
    title: 'قائمة التسوق وبروتوكول المكملات الدقيق',
    patientName: plan.patient?.name,
    sampleId,
    pageNum: 4,
    totalPages,
    arBold,
    arRegular,
  });

  curY = A4_HEIGHT - 84;
  drawRtlText(p4, 'قائمة مشتريات السوبرماركت المخصصة لبصمتك الجينية', {
    rightX: RIGHT_X,
    y: curY,
    size: 11.5,
    font: arBold,
    color: GCP_BLUE,
  });
  curY -= 16;

  for (const cat of (plan.supermarketGroceryList || []).slice(0, 4)) {
    const itemsAr = (cat.items || [])
      .slice(0, 7)
      .map((item) => translateFoodNameAr(item))
      .join(' · ');
    p4.drawRectangle({
      x: MARGIN,
      y: curY - 46,
      width: CONTENT_WIDTH,
      height: 46,
      color: GCP_SURFACE,
      borderColor: GCP_BORDER,
      borderWidth: 0.7,
    });
    drawRtlText(p4, cat.category, {
      rightX: RIGHT_X - 10,
      y: curY - 14,
      size: 8.8,
      font: arBold,
      color: GCP_DARK,
    });
    drawRtlWrappedBlock(p4, itemsAr, {
      rightX: RIGHT_X - 10,
      y: curY - 28,
      size: 7.6,
      font: arRegular,
      color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 20,
      lineHeight: 10.5,
      maxLines: 2,
    });
    curY -= 52;
  }

  curY -= 12;
  drawRtlText(
    p4,
    isOptionA
      ? 'خطة المكملات التجارية من الصيدلية المحلية (الخيار أ)'
      : 'خطة المكملات الدقيقة المركبة في 3 كبسولات يومية (الخيار ب)',
    {
      rightX: RIGHT_X,
      y: curY,
      size: 11.5,
      font: arBold,
      color: GCP_BLUE,
    }
  );
  curY -= 16;

  if (isOptionA) {
    const supps = plan.commercialLocalSupplements || COMMERCIAL_LOCAL_SUPPLEMENTS || [];
    for (const s of supps.slice(0, 5)) {
      p4.drawRectangle({
        x: MARGIN,
        y: curY - 54,
        width: CONTENT_WIDTH,
        height: 54,
        color: WHITE,
        borderColor: GCP_BORDER,
        borderWidth: 0.7,
      });
      drawRtlText(p4, `${s.productName} · ${s.dose} (${s.timing})`, {
        rightX: RIGHT_X - 10,
        y: curY - 16,
        size: 8.8,
        font: arBold,
        color: GCP_DARK,
      });
      drawRtlWrappedBlock(p4, s.description || '', {
        rightX: RIGHT_X - 10,
        y: curY - 32,
        size: 7.6,
        font: arRegular,
        color: GCP_BODY,
        maxWidth: CONTENT_WIDTH - 20,
        lineHeight: 11,
        maxLines: 2,
      });
      curY -= 60;
    }
  } else {
    const caps = (plan.threeCapsuleProtocol || THREE_CAPSULE_PROTOCOL)?.capsules || [];
    for (const cap of caps) {
      const capIngs = (cap.ingredients || [])
        .map((ing) => `${ing.apiEn} (${ing.dose})`)
        .join(' · ');
      p4.drawRectangle({
        x: MARGIN,
        y: curY - 82,
        width: CONTENT_WIDTH,
        height: 82,
        color: WHITE,
        borderColor: GCP_BORDER,
        borderWidth: 0.8,
      });
      p4.drawRectangle({
        x: RIGHT_X - 4,
        y: curY - 82,
        width: 4,
        height: 82,
        color: GCP_BLUE,
      });
      drawRtlText(p4, `الكبسولة ${cap.capsuleNumber}: ${cap.nameEn} · ${cap.timingEn}`, {
        rightX: RIGHT_X - 12,
        y: curY - 18,
        size: 9.2,
        font: arBold,
        color: GCP_BLUE,
      });
      drawRtlWrappedBlock(p4, capIngs, {
        rightX: RIGHT_X - 12,
        y: curY - 36,
        size: 7.8,
        font: arRegular,
        color: GCP_DARK,
        maxWidth: CONTENT_WIDTH - 24,
        lineHeight: 12,
        maxLines: 3,
      });
      curY -= 90;
    }
  }

  // Disclaimer banner at bottom of Page 4
  p4.drawRectangle({
    x: MARGIN,
    y: 48,
    width: CONTENT_WIDTH,
    height: 36,
    color: GCP_BLUE_SOFT,
    borderColor: GCP_BORDER,
    borderWidth: 0.7,
  });
  drawRtlText(
    p4,
    'ملاحظة طبية: لا تجمع بين المكملات المركبة والمكملات التجارية معاً. استشر طبيبك عند تناول أي أدوية مزمنة.',
    {
      rightX: RIGHT_X - 10,
      y: 62,
      size: 8.2,
      font: arBold,
      color: GCP_BLUE,
    }
  );

  return pdfDoc.save();
}
