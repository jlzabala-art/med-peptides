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
  translateGroceryCategoryAr,
  translateRiskLevelAr,
  translateApiNameAr,
  compactClinicalDoseAr,
  translateTierLabelAr,
} from '@/data/genomics/i18n/arClinicalCatalog';
import {
  registerArabicFonts,
  drawRtlText,
  drawRtlWrappedBlock,
} from '@/lib/pdf/arabicPdfHelper';
import { drawPdfDonutGauge } from '@/lib/pdf/clinicalPdfKit';
import { drawGeneBitesAssociation } from '@/lib/pdf/drawGeneBitesAssociation';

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
    maxWidth: CONTENT_WIDTH - 150,
  });
  drawRtlText(page, title, {
    rightX: RIGHT_X,
    y: A4_HEIGHT - 42,
    size: 13.5,
    font: arBold,
    color: GCP_DARK,
    maxWidth: CONTENT_WIDTH - 165,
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
    maxWidth: 150,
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
      maxWidth: CONTENT_WIDTH,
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
  anthropometricsOverride = null,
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
    nativeTraits: storedReport?.nativeTraits,
    rawGsa24Snps: storedReport?.rawGsa24Snps,
    anthropometrics: anthropometricsOverride || storedReport?.anthropometrics,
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

  const totalPages = 8;

  // ── PAGE 1: Cover Summary + Diet Ranking + 5 Body Priorities ──────────────────
  const p1 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  await drawGeneBitesAssociation(pdfDoc, p1, {
    font: arRegular,
    color: GCP_MUTED,
    y: 14,
    rightMargin: 36,
  });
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
    rightX: RIGHT_X - 16,
    y: curY - 20,
    size: 10,
    font: arBold,
    color: GCP_DARK,
    maxWidth: CONTENT_WIDTH - 122,
  });
  drawRtlWrappedBlock(p1, arData?.clinicalSynthesisAr || plan.ancestralMetabolicProfile?.clinicalSynthesisEn || '', {
    rightX: RIGHT_X - 16,
    y: curY - 38,
    size: 8.5,
    font: arRegular,
    color: GCP_BODY,
    maxWidth: CONTENT_WIDTH - 122,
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
      rightX: RIGHT_X - 16,
      y: curY - 20,
      size: 10.2,
      font: arBold,
      color: GCP_GREEN,
      maxWidth: CONTENT_WIDTH - 32,
    }
  );
  drawRtlText(
    p1,
    `مؤشر استعادة الوزن: ${translateTierLabelAr(rebound?.tierLabel)} (${rebound?.riskPercent || 65}%)`,
    {
      rightX: RIGHT_X - 16,
      y: curY - 38,
      size: 9,
      font: arBold,
      color: GCP_DARK,
      maxWidth: CONTENT_WIDTH - 32,
    }
  );
  drawRtlWrappedBlock(p1, arData?.recommendedDietRationaleAr || recDiet?.rationalePatient || '', {
    rightX: RIGHT_X - 16,
    y: curY - 54,
    size: 8,
    font: arRegular,
    color: GCP_BODY,
    maxWidth: CONTENT_WIDTH - 32,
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
      rightX: RIGHT_X - 16,
      y: curY - 17,
      size: 9.5,
      font: arBold,
      color: GCP_DARK,
      maxWidth: CONTENT_WIDTH - 145,
    });
    drawRtlText(p1, `${translateRiskLevelAr(ax.riskLevel)} (${ax.score}/100)`, {
      rightX: MARGIN + 125,
      y: curY - 17,
      size: 8,
      font: arBold,
      color: accent,
      maxWidth: 118,
    });
    drawRtlWrappedBlock(p1, arAx?.clinicalFindingAr || ax.clinicalFindingEn || '', {
      rightX: RIGHT_X - 16,
      y: curY - 33,
      size: 8,
      font: arRegular,
      color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 32,
      lineHeight: 11.5,
      maxLines: 2,
    });
    if (arAx?.targetAr || ax.proteinTargetEn) {
      drawRtlWrappedBlock(p1, `التوصية: ${arAx?.targetAr || ax.proteinTargetEn}`, {
        rightX: RIGHT_X - 16,
        y: curY - 59,
        size: 7.8,
        font: arBold,
        color: GCP_GREEN,
        maxWidth: CONTENT_WIDTH - 32,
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
      rightX: RIGHT_X - 16,
      y: curY - 14,
      size: 8.8,
      font: arBold,
      color: GCP_BLUE,
      maxWidth: CONTENT_WIDTH - 32,
    });
    drawRtlWrappedBlock(p2, `الإفطار: ${arD?.breakfastAr || d.breakfast}`, {
      rightX: RIGHT_X - 16,
      y: curY - 28,
      size: 7.6,
      font: arRegular,
      color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 32,
      lineHeight: 10.5,
      maxLines: 1,
    });
    drawRtlWrappedBlock(p2, `الغداء: ${arD?.lunchAr || d.lunch}`, {
      rightX: RIGHT_X - 16,
      y: curY - 41,
      size: 7.6,
      font: arRegular,
      color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 32,
      lineHeight: 10.5,
      maxLines: 1,
    });
    drawRtlWrappedBlock(p2, `السناك: ${arD?.snackAr || d.snack} | العشاء: ${arD?.dinnerAr || d.dinner}`, {
      rightX: RIGHT_X - 16,
      y: curY - 54,
      size: 7.6,
      font: arRegular,
      color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 32,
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
    drawRtlText(p3, `${fam.code} ${famAr}  ·  مسموح: ${fam.greenFoods.length} | معتدل: ${fam.amberFoods.length} | تجنب: ${fam.redFoods.length}`, {
      rightX: RIGHT_X - 14,
      y: curY - 13,
      size: 8.2,
      font: arBold,
      color: GCP_BLUE,
      maxWidth: CONTENT_WIDTH - 28,
    });
    const previewFoods = (fam.greenFoods.length > 0 ? fam.greenFoods : fam.amberFoods)
      .slice(0, 4)
      .map((f) => translateFoodNameAr(f.nameEn).split(' (')[0])
      .join(' · ');
    drawRtlWrappedBlock(p3, previewFoods || 'راجع القائمة التفصيلية في البوابة التفاعلية', {
      rightX: RIGHT_X - 14,
      y: curY - 26,
      size: 7.4,
      font: arRegular,
      color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 28,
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
    drawRtlText(p4, translateGroceryCategoryAr(cat.category), {
      rightX: RIGHT_X - 14,
      y: curY - 14,
      size: 8.8,
      font: arBold,
      color: GCP_DARK,
      maxWidth: CONTENT_WIDTH - 28,
    });
    drawRtlWrappedBlock(p4, itemsAr, {
      rightX: RIGHT_X - 14,
      y: curY - 28,
      size: 7.6,
      font: arRegular,
      color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 28,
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
      maxWidth: CONTENT_WIDTH,
    }
  );
  curY -= 16;

  if (isOptionA) {
    const supps = plan.commercialLocalSupplements || COMMERCIAL_LOCAL_SUPPLEMENTS || [];
    for (const s of supps.slice(0, 5)) {
      const sName = translateApiNameAr(s.nutrientEn || s.productName || 'مغذٍ مخصص');
      const sDose = compactClinicalDoseAr(s.doseDaily || s.dose || '');
      const sTime = s.timingAr || (s.timingEn?.toLowerCase().includes('morning') || s.timingEn?.toLowerCase().includes('breakfast')
        ? 'مع وجبة الإفطار'
        : s.timingEn?.toLowerCase().includes('bedtime') || s.timingEn?.toLowerCase().includes('evening')
          ? 'مساءً قبل النوم'
          : 'مع الوجبة الرئيسية');
      p4.drawRectangle({
        x: MARGIN,
        y: curY - 54,
        width: CONTENT_WIDTH,
        height: 54,
        color: WHITE,
        borderColor: GCP_BORDER,
        borderWidth: 0.7,
      });
      drawRtlText(p4, `${sName}${sDose ? ` (${sDose})` : ''}`, {
        rightX: RIGHT_X - 14,
        y: curY - 16,
        size: 8.8,
        font: arBold,
        color: GCP_DARK,
        maxWidth: CONTENT_WIDTH - 28,
      });
      drawRtlWrappedBlock(p4, `التوقيت المقترح: ${sTime}`, {
        rightX: RIGHT_X - 14,
        y: curY - 32,
        size: 7.5,
        font: arRegular,
        color: GCP_BODY,
        maxWidth: CONTENT_WIDTH - 28,
        lineHeight: 10.8,
        maxLines: 2,
      });
      curY -= 60;
    }
  } else {
    const rawProtocol = plan.threeCapsuleProtocol || THREE_CAPSULE_PROTOCOL;
    const caps = Array.isArray(rawProtocol) ? rawProtocol : (rawProtocol?.capsules || []);
    const defaultCapNamesAr = [
      'الكبسولة A · حماية الميكروبيوم والمعدة صباحاً',
      'الكبسولة B · المثيلة النشطة والعوامل المساعدة وفيتامين D',
      'الكبسولة C · التهدئة العصبية العضلية ودعم النوم مساءً',
    ];
    const defaultCapTimingsAr = [
      'قبل الإفطار بـ 15–30 دقيقة على معدة فارغة',
      'مع وجبة الإفطار (تحتوي على دهون صحية مثل زيت الزيتون)',
      'قبل النوم بـ 30–60 دقيقة مع كوب ماء',
    ];
    for (let cIdx = 0; cIdx < caps.length; cIdx += 1) {
      const cap = caps[cIdx];
      const arCap = arData?.capsules?.[cIdx];
      const capTitleAr = arCap?.nameAr || defaultCapNamesAr[cIdx] || `الكبسولة ${cIdx + 1}`;
      const capTimingAr = arCap?.timingAr || defaultCapTimingsAr[cIdx] || '';
      const capIngs = (cap.ingredients || [])
        .map((ing) => {
          const arName = translateApiNameAr(ing.apiEn);
          const cleanDose = compactClinicalDoseAr(ing.dose);
          return cleanDose ? `${arName} (${cleanDose})` : arName;
        })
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
      drawRtlText(p4, capTitleAr, {
        rightX: RIGHT_X - 16,
        y: curY - 17,
        size: 9.2,
        font: arBold,
        color: GCP_BLUE,
        maxWidth: CONTENT_WIDTH - 32,
      });
      if (capTimingAr) {
        drawRtlText(p4, `التوقيت: ${capTimingAr}`, {
          rightX: RIGHT_X - 16,
          y: curY - 31,
          size: 7.5,
          font: arBold,
          color: GCP_MUTED,
          maxWidth: CONTENT_WIDTH - 32,
        });
      }
      drawRtlWrappedBlock(p4, capIngs, {
        rightX: RIGHT_X - 16,
        y: curY - 46,
        size: 7.7,
        font: arRegular,
        color: GCP_DARK,
        maxWidth: CONTENT_WIDTH - 32,
        lineHeight: 11.5,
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

  // ── PAGE 5: 24Genomics 9-Domain Genetic Results Overview (RTL) ───────────────
  const p5 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  drawRtlHeaderBanner(p5, {
    kicker: '24Genomics Nutrition 2.0 · نظرة شاملة على 9 مجالات جينية',
    title: 'ملخص النتائج الجينية الشامل والاستعدادات الأيضية',
    patientName: plan.patient?.name,
    sampleId,
    pageNum: 5,
    totalPages,
    arBold,
    arRegular,
  });

  const ovAr = plan.nutrigenOverview24g;
  let y5 = A4_HEIGHT - 84;
  drawRtlText(p5, ovAr?.dataSourceLabelAr || '24Genomics Nutrition 2.0 (تقرير PDF · جاهز لملف RAW GSA-24)', {
    rightX: RIGHT_X,
    y: y5,
    size: 8.2,
    font: arBold,
    color: GCP_BLUE,
  });
  y5 -= 16;

  for (const dom of (ovAr?.domains || []).slice(0, 9)) {
    const cardH = 68;
    const isGood = dom.tier === 'positive';
    const isWarn = dom.tier === 'medium_negative';
    const isBad = dom.tier === 'negative';
    const dAccent = isBad ? GCP_RED : isWarn ? GCP_AMBER : isGood ? GCP_GREEN : GCP_BLUE;

    p5.drawRectangle({
      x: MARGIN,
      y: y5 - cardH,
      width: CONTENT_WIDTH,
      height: cardH,
      color: WHITE,
      borderColor: GCP_BORDER,
      borderWidth: 0.8,
    });
    p5.drawRectangle({
      x: RIGHT_X - 4,
      y: y5 - cardH,
      width: 4,
      height: cardH,
      color: dAccent,
    });

    drawRtlText(p5, `${dom.number}. ${dom.titleAr || dom.title}  —  ${dom.tierLabelAr || dom.tierLabel} (${dom.scorePercent}%)`, {
      rightX: RIGHT_X - 12,
      y: y5 - 18,
      size: 9.0,
      font: arBold,
      color: dAccent,
      maxWidth: CONTENT_WIDTH - 170,
    });
    drawRtlText(
      p5,
      `${dom.evidenceLabelAr || 'أدلة علمية'} · ~${dom.geneticsWeightPct ?? 40}% جينات / ${dom.lifestyleWeightPct ?? 60}% نمط حياة`,
      {
        rightX: MARGIN + 158,
        y: y5 - 18,
        size: 6.4,
        font: arBold,
        color: GCP_MUTED,
        maxWidth: 152,
      }
    );

    const visibleSub = (dom.subTraits || [])
      .filter((st) => isNutritionist || !st.notTested)
      .slice(0, 4)
      .map((st) => `${st.labelAr || st.label}${st.notTested ? '' : ` (${st.scorePercent}%)`}`)
      .join('  ·  ');

    drawRtlWrappedBlock(p5, dom.summaryPatientAr || visibleSub, {
      rightX: RIGHT_X - 12,
      y: y5 - 33,
      size: 7.3,
      font: arRegular,
      color: GCP_DARK,
      maxWidth: CONTENT_WIDTH - 24,
      lineHeight: 10.5,
      maxLines: 2,
    });
    if (visibleSub) {
      drawRtlWrappedBlock(p5, visibleSub, {
        rightX: RIGHT_X - 12,
        y: y5 - 55,
        size: 6.8,
        font: arBold,
        color: GCP_MUTED,
        maxWidth: CONTENT_WIDTH - 24,
        lineHeight: 9.5,
        maxLines: 1,
      });
    }

    y5 -= cardH + 6;
  }

  p5.drawRectangle({
    x: MARGIN,
    y: 34,
    width: CONTENT_WIDTH,
    height: 30,
    color: GCP_BLUE_SOFT,
    borderColor: GCP_BORDER,
    borderWidth: 0.7,
  });
  drawRtlText(
    p5,
    'جميع النتائج مستخلصة حصرياً من تحاليل 24Genomics Nutrition 2.0 · تقييم السيلياك متعدد الجينات (غير HLA) ويتطلب تأكيداً طبياً عند وجود أعراض.',
    {
      rightX: RIGHT_X - 10,
      y: 46,
      size: 7.4,
      font: arBold,
      color: GCP_BLUE,
    }
  );

  // ── PAGE 6: 5-Diet Effectiveness (%) & Anti-Rebound Protocol (RTL) ───────────
  const p6 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  drawRtlHeaderBanner(p6, {
    kicker: '24Genomics Nutrition 2.0 · فعالية الحميات ومؤشر الارتداد',
    title: 'فعالية 5 أنظمة غذائية (%) وبروتوكول منع استعادة الوزن',
    patientName: plan.patient?.name,
    sampleId,
    pageNum: 6,
    totalPages,
    arBold,
    arRegular,
  });

  let y6 = A4_HEIGHT - 84;
  drawRtlText(p6, '1. مقارنة فعالية الأنظمة الغذائية الخمسة حسب جيناتك (24Genomics)', {
    rightX: RIGHT_X,
    y: y6,
    size: 11.2,
    font: arBold,
    color: GCP_BLUE,
  });
  y6 -= 16;

  for (const diet of (plan.dietEffectivenessProfile?.diets || []).slice(0, 5)) {
    const dH = 62;
    const isGood = diet.tier === 'positive';
    const isMedPos = diet.tier === 'medium_positive';
    const isWarn = diet.tier === 'medium_negative';
    const dCol = isGood ? GCP_GREEN : isMedPos ? GCP_BLUE : isWarn ? GCP_AMBER : GCP_RED;

    p6.drawRectangle({
      x: MARGIN, y: y6 - dH, width: CONTENT_WIDTH, height: dH,
      color: WHITE, borderColor: GCP_BORDER, borderWidth: 0.8,
    });
    p6.drawRectangle({
      x: RIGHT_X - 4, y: y6 - dH, width: 4, height: dH, color: dCol,
    });

    const dTitleAr = diet.titleAr || translateDietTitleAr(diet.id, diet.title);
    const dTierAr = diet.tierLabelAr || translateTierLabelAr(diet.tierLabel);
    drawRtlText(p6, `${dTitleAr}  —  ${dTierAr}`, {
      rightX: RIGHT_X - 16, y: y6 - 17, size: 9.4, font: arBold, color: GCP_DARK, maxWidth: CONTENT_WIDTH - 88,
    });
    drawPdfDonutGauge(p6, {
      cx: MARGIN + 28,
      cy: y6 - dH / 2,
      r: 17,
      thickness: 3.4,
      percent: diet.scorePercent,
      color: dCol,
      trackColor: GCP_BORDER,
      font: arBold,
      fontSize: 7.5,
      textColor: GCP_DARK,
    });
    drawRtlWrappedBlock(p6, diet.patientSummaryAr || diet.patientSummary || '', {
      rightX: RIGHT_X - 16, y: y6 - 34, size: 7.7, font: arRegular, color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 88, lineHeight: 11.2, maxLines: 2,
    });
    y6 -= dH + 7;
  }

  y6 -= 10;
  drawRtlText(
    p6,
    `2. مؤشر خطر استعادة الوزن بعد الحمية: ${rebound?.riskPercent ?? 50}% (${rebound?.tierLabelAr || translateTierLabelAr(rebound?.tierLabel)})`,
    { rightX: RIGHT_X, y: y6, size: 10.8, font: arBold, color: GCP_BLUE, maxWidth: CONTENT_WIDTH }
  );
  y6 -= 16;

  p6.drawRectangle({
    x: MARGIN, y: y6 - 52, width: CONTENT_WIDTH, height: 52,
    color: GCP_SURFACE, borderColor: GCP_BORDER, borderWidth: 0.8,
  });
  drawRtlWrappedBlock(p6, rebound?.summaryPatientAr || rebound?.summaryPatient || '', {
    rightX: RIGHT_X - 14, y: y6 - 16, size: 8.0, font: arRegular, color: GCP_DARK,
    maxWidth: CONTENT_WIDTH - 28, lineHeight: 12.0, maxLines: 3,
  });
  y6 -= 64;

  drawRtlText(p6, 'بروتوكول التثبيت ومنع الارتداد في 4 خطوات عملية:', {
    rightX: RIGHT_X, y: y6, size: 10.2, font: arBold, color: GCP_GREEN,
  });
  y6 -= 14;

  for (let i = 0; i < Math.min(4, (rebound?.antiReboundProtocol || []).length); i += 1) {
    const st = rebound.antiReboundProtocol[i];
    const stH = 44;
    p6.drawRectangle({
      x: MARGIN, y: y6 - stH, width: CONTENT_WIDTH, height: stH,
      color: WHITE, borderColor: GCP_BORDER, borderWidth: 0.7,
    });
    drawRtlText(p6, `${i + 1}. ${st.titleAr || st.title}`, {
      rightX: RIGHT_X - 10, y: y6 - 14, size: 8.8, font: arBold, color: GCP_DARK,
    });
    drawRtlWrappedBlock(p6, st.detailAr || st.detail || '', {
      rightX: RIGHT_X - 10, y: y6 - 28, size: 7.5, font: arRegular, color: GCP_BODY,
      maxWidth: CONTENT_WIDTH - 20, lineHeight: 10.5, maxLines: 1,
    });
    y6 -= stH + 6;
  }

  // ── PAGE 7: RTL Visual Board (10 Micronutrients + Top 3 + 3 Phases + Exercise + Macros) ──
  const p7 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  drawRtlHeaderBanner(p7, {
    kicker: '24Genomics Nutrition 2.0 · لوحة المغذيات الدقيقة والتمارين',
    title: 'لوحة 10 فيتامينات ومعادن · مراحل المكملات · خطة التمارين',
    patientName: plan.patient?.name,
    sampleId,
    pageNum: 7,
    totalPages,
    arBold,
    arRegular,
  });

  let y7 = A4_HEIGHT - 84;

  // 1. Top 3 Strengths vs Top 3 Priorities (Side-by-side RTL)
  const hlAr = ovAr?.executiveHighlights24g || {};
  const halfW7 = (CONTENT_WIDTH - 10) / 2;
  const hlH7 = 96;

  // Right Box: Top 3 Strengths
  p7.drawRectangle({ x: MARGIN + halfW7 + 10, y: y7 - hlH7, width: halfW7, height: hlH7, color: GCP_GREEN_BG, borderColor: GCP_BORDER, borderWidth: 0.8 });
  drawRtlText(p7, 'أقوى 3 مزاياك الجينية (24Genomics)', { rightX: RIGHT_X - 12, y: y7 - 15, size: 8.4, font: arBold, color: GCP_GREEN, maxWidth: halfW7 - 24 });
  (hlAr.topStrengths || []).slice(0, 3).forEach((s, idx) => {
    drawRtlText(p7, `${idx + 1}. ${s.titleAr || s.title} (${s.scorePercent}%)`, {
      rightX: RIGHT_X - 12, y: y7 - 34 - idx * 20, size: 7.5, font: arBold, color: GCP_DARK, maxWidth: halfW7 - 24,
    });
  });

  // Left Box: Top 3 Priorities
  p7.drawRectangle({ x: MARGIN, y: y7 - hlH7, width: halfW7, height: hlH7, color: GCP_SURFACE, borderColor: GCP_AMBER, borderWidth: 0.8 });
  drawRtlText(p7, 'أهم 3 أولويات للتدخل اليومي', { rightX: MARGIN + halfW7 - 12, y: y7 - 15, size: 8.4, font: arBold, color: GCP_AMBER, maxWidth: halfW7 - 24 });
  (hlAr.topPriorities || []).slice(0, 3).forEach((pr, idx) => {
    drawRtlText(p7, `${idx + 1}. ${pr.titleAr || pr.title} (${pr.scorePercent}%)`, {
      rightX: MARGIN + halfW7 - 12, y: y7 - 34 - idx * 20, size: 7.5, font: arBold, color: GCP_DARK, maxWidth: halfW7 - 24,
    });
  });
  y7 -= hlH7 + 14;

  // 2. 10-Micronutrient 24Genomics Visual Board (5 cols x 2 rows)
  drawRtlText(p7, 'لوحة 10 فيتامينات ومعادن أصلية من 24Genomics (A, B6, B9, D, E, K, Ca, Fe, Mg, Zn)', {
    rightX: RIGHT_X, y: y7, size: 9.2, font: arBold, color: GCP_BLUE,
  });
  y7 -= 12;

  const microAr = ovAr?.micronutrientBoard24g || [];
  const mcW = (CONTENT_WIDTH - 4 * 6) / 5;
  const mcH = 66;
  microAr.slice(0, 10).forEach((mc, idx) => {
    const col = idx % 5;
    const row = Math.floor(idx / 5);
    const mx = RIGHT_X - (col + 1) * mcW - col * 6;
    const my = y7 - row * (mcH + 6) - mcH;
    const mCol = mc.tier === 'positive' ? GCP_GREEN : mc.tier === 'medium_positive' ? GCP_BLUE : mc.tier === 'medium_negative' ? GCP_AMBER : GCP_RED;
    p7.drawRectangle({ x: mx, y: my, width: mcW, height: mcH, color: WHITE, borderColor: mc.isAlert ? GCP_RED : GCP_BORDER, borderWidth: mc.isAlert ? 1.1 : 0.7 });
    drawPdfDonutGauge(p7, {
      cx: mx + 20, cy: my + mcH - 21, r: 12, thickness: 2.6, percent: mc.scorePercent, color: mCol, trackColor: GCP_BORDER, font: arBold, fontSize: 6.0, textColor: GCP_DARK,
    });
    p7.drawText(mc.symbol, { x: mx + mcW - 22, y: my + mcH - 17, size: 8.8, font: arBold, color: mCol });
    drawRtlText(p7, mc.nameAr || mc.name, { rightX: mx + mcW - 6, y: my + mcH - 32, size: 7.0, font: arBold, color: GCP_DARK });
    drawRtlWrappedBlock(p7, mc.foodSourcesAr || '', {
      rightX: mx + mcW - 6, y: my + 18, size: 5.8, font: arRegular, color: GCP_MUTED, maxWidth: mcW - 12, lineHeight: 8.0, maxLines: 2,
    });
  });
  y7 -= 2 * (mcH + 6) + 14;

  // 3. 3-Phase Dynamic Supplement Status (Required / Optional / Not Needed)
  drawRtlText(p7, 'خريطة المكملات على 3 مراحل (60 يوماً) — المطلوب مقابل غير المطلوب لجيناتك', {
    rightX: RIGHT_X, y: y7, size: 9.2, font: arBold, color: GCP_BLUE,
  });
  y7 -= 12;

  const phasesAr = ovAr?.supplementPhases24g || [];
  const phW7 = (CONTENT_WIDTH - 12) / 3;
  const phH7 = 74;
  phasesAr.slice(0, 3).forEach((ph, idx) => {
    const px = RIGHT_X - (idx + 1) * phW7 - idx * 6;
    const pc = ph.status === 'required' ? GCP_GREEN : ph.status === 'optional' ? GCP_BLUE : GCP_MUTED;
    p7.drawRectangle({ x: px, y: y7 - phH7, width: phW7, height: phH7, color: ph.status === 'not_needed' ? GCP_SURFACE : WHITE, borderColor: pc, borderWidth: 0.9 });
    drawRtlText(p7, ph.badgeAr || ph.badge, { rightX: px + phW7 - 7, y: y7 - 14, size: 6.8, font: arBold, color: pc });
    drawRtlWrappedBlock(p7, ph.titleAr || ph.title, { rightX: px + phW7 - 7, y: y7 - 27, size: 7.2, font: arBold, color: GCP_DARK, maxWidth: phW7 - 14, lineHeight: 9.5, maxLines: 2 });
    drawRtlWrappedBlock(p7, ph.nutrientsAr || ph.nutrients, { rightX: px + phW7 - 7, y: y7 - 50, size: 6.4, font: arRegular, color: GCP_BODY, maxWidth: phW7 - 14, lineHeight: 8.8, maxLines: 2 });
  });
  y7 -= phH7 + 14;

  // 4. Weekly DNA Exercise Plan + Anthropometrics & Macros Strip
  const exAr = ovAr?.exerciseBlueprint24g || {};
  const anAr = ovAr?.anthropometrics;
  const botH7 = 148;
  p7.drawRectangle({ x: MARGIN, y: y7 - botH7, width: CONTENT_WIDTH, height: botH7, color: GCP_SURFACE, borderColor: GCP_BORDER, borderWidth: 0.8 });
  drawRtlText(p7, `وصفة التمارين الأسبوعية (${exAr.efficacyScore ?? 72}%) — ${exAr.headlineAr || ''}`, {
    rightX: RIGHT_X - 10, y: y7 - 16, size: 8.8, font: arBold, color: GCP_BLUE,
  });
  (exAr.pillars || []).slice(0, 3).forEach((pl, i) => {
    drawRtlText(p7, `${i + 1}. ${pl.titleAr || pl.title}`, {
      rightX: RIGHT_X - 10, y: y7 - 34 - i * 22, size: 7.6, font: arBold, color: GCP_DARK,
    });
    drawRtlWrappedBlock(p7, pl.detailAr || '', {
      rightX: RIGHT_X - 18, y: y7 - 44 - i * 22, size: 6.6, font: arRegular, color: GCP_MUTED, maxWidth: CONTENT_WIDTH - 32, lineHeight: 8.5, maxLines: 1,
    });
  });

  if (anAr) {
    drawRtlText(
      p7,
      `الأهداف اليومية المعايرة: BMI ${anAr.bmi} (${anAr.bmiCategoryAr}) · الهدف ${anAr.targetKcal} سعرة · بروتين ${anAr.macros.proteinG}غ · كربوهيدرات ${anAr.macros.carbsG}غ · دهون ${anAr.macros.fatsG}غ`,
      { rightX: RIGHT_X - 10, y: y7 - botH7 + 18, size: 7.4, font: arBold, color: GCP_GREEN }
    );
  } else {
    drawRtlText(
      p7,
      'افتح البوابة التفاعلية (رمز QR في الصفحة 1) لإدخال وزنك وطولك وحساب السعرات وغرامات البروتين والكربوهيدرات والدهون تلقائياً.',
      { rightX: RIGHT_X - 10, y: y7 - botH7 + 18, size: 7.2, font: arBold, color: GCP_MUTED }
    );
  }

  // ── PAGE 8: Precision Clinical Action Guide (RTL) ─────────────────────────────
  // DNA × Blood Biomarkers + Habit Impact + 24h Integrated Day + Dining + Safety Red Lines
  const p8 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  drawRtlHeaderBanner(p8, {
    kicker: '24Genomics Nutrition 2.0 · دليل الدقة السريرية',
    title: 'تحاليل الدم الموصى بها · يومك 24 ساعة · المطاعم والخطوط الحمراء',
    patientName: plan.patient?.name,
    sampleId,
    pageNum: 8,
    totalPages,
    arBold,
    arRegular,
  });

  let y8 = A4_HEIGHT - 82;

  // 1. DNA × Blood Biomarker Cross-Check Table
  drawRtlText(p8, '1. تحاليل الدم الموصى بمشاركتها مع طبيبك للتحقق من تعبير جيناتك', {
    rightX: RIGHT_X, y: y8, size: 9.4, font: arBold, color: GCP_BLUE,
  });
  y8 -= 13;

  // Table header (RTL columns: Right = Biomarker, Mid-Right = Optimal, Mid-Left = Why, Left = Your Lab box)
  p8.drawRectangle({ x: MARGIN, y: y8 - 16, width: CONTENT_WIDTH, height: 16, color: GCP_BLUE });
  drawRtlText(p8, 'المؤشر الحيوي', { rightX: RIGHT_X - 6, y: y8 - 11.5, size: 6.8, font: arBold, color: WHITE });
  drawRtlText(p8, 'النطاق المثالي', { rightX: RIGHT_X - 148, y: y8 - 11.5, size: 6.8, font: arBold, color: WHITE });
  drawRtlText(p8, 'السبب الجيني (24Genomics)', { rightX: RIGHT_X - 224, y: y8 - 11.5, size: 6.8, font: arBold, color: WHITE });
  drawRtlText(p8, 'نتيجتك', { rightX: MARGIN + 48, y: y8 - 11.5, size: 6.8, font: arBold, color: WHITE });
  y8 -= 16;

  const labsAr = ovAr?.recommendedBloodTests24g || [];
  labsAr.slice(0, 5).forEach((lt, idx) => {
    const rh = 22;
    p8.drawRectangle({
      x: MARGIN,
      y: y8 - rh,
      width: CONTENT_WIDTH,
      height: rh,
      color: idx % 2 === 0 ? GCP_SURFACE : WHITE,
      borderColor: GCP_BORDER,
      borderWidth: 0.6,
    });
    drawRtlText(p8, lt.nameAr || lt.name || '', {
      rightX: RIGHT_X - 6, y: y8 - 13.5, size: 6.8, font: arBold, color: GCP_DARK, maxWidth: 136,
    });
    p8.drawText(String(lt.optimalRange || ''), {
      x: RIGHT_X - 214, y: y8 - 13.5, size: 6.5, font: arBold, color: GCP_GREEN,
    });
    drawRtlWrappedBlock(p8, lt.whyAr || lt.why || '', {
      rightX: RIGHT_X - 224, y: y8 - 12.5, size: 6.2, font: arRegular, color: GCP_BODY, maxWidth: 235, lineHeight: 8.5, maxLines: 2,
    });
    p8.drawRectangle({
      x: MARGIN + 8, y: y8 - rh + 4, width: 44, height: 14, color: WHITE, borderColor: GCP_BORDER, borderWidth: 0.6,
    });
    y8 -= rh;
  });

  y8 -= 12;

  // 2. Habit Risk Reduction Comparison (DNA Alone vs Active Protocol)
  const simAr = ovAr?.habitRiskReductionModel24g || {};
  const baseRiskAr = simAr.geneticBaselineRiskPct ?? 50;
  const effRiskAr = simAr.fullProtocolEffectiveRiskPct ?? 20;
  const simH8 = 62;
  p8.drawRectangle({
    x: MARGIN, y: y8 - simH8, width: CONTENT_WIDTH, height: simH8, color: GCP_GREEN_BG, borderColor: GCP_GREEN, borderWidth: 0.8,
  });
  drawRtlText(p8, '2. الحمض النووي ليس قدراً محتوماً: أثر العادات الأربع على تقليل خطر استعادة الوزن', {
    rightX: RIGHT_X - 10, y: y8 - 14, size: 8.4, font: arBold, color: GCP_GREEN,
  });

  const barW8 = 260;
  drawRtlText(p8, `الجينات وحدها (بدون خطة): ${baseRiskAr}%`, {
    rightX: RIGHT_X - 10, y: y8 - 31, size: 7.0, font: arBold, color: GCP_RED,
  });
  p8.drawRectangle({ x: MARGIN + 12, y: y8 - 34, width: barW8, height: 8, color: WHITE, borderColor: GCP_BORDER, borderWidth: 0.5 });
  const baseFillW = Math.max(8, (barW8 * baseRiskAr) / 100);
  p8.drawRectangle({ x: MARGIN + 12 + (barW8 - baseFillW), y: y8 - 34, width: baseFillW, height: 8, color: GCP_RED });

  drawRtlText(p8, `مع البروتوكول النشط (4 عادات): ~${effRiskAr}%`, {
    rightX: RIGHT_X - 10, y: y8 - 47, size: 7.0, font: arBold, color: GCP_GREEN,
  });
  p8.drawRectangle({ x: MARGIN + 12, y: y8 - 50, width: barW8, height: 8, color: WHITE, borderColor: GCP_BORDER, borderWidth: 0.5 });
  const effFillW = Math.max(8, (barW8 * effRiskAr) / 100);
  p8.drawRectangle({ x: MARGIN + 12 + (barW8 - effFillW), y: y8 - 50, width: effFillW, height: 8, color: GCP_GREEN });

  y8 -= simH8 + 12;

  // 3. One Real Day in Your Life (24h Integrated Master Timeline)
  drawRtlText(p8, '3. يومك الكامل على مدار 24 ساعة (الوجبات + المكملات + الكافيين + التمارين)', {
    rightX: RIGHT_X, y: y8, size: 9.2, font: arBold, color: GCP_BLUE,
  });
  y8 -= 13;

  const tlAr = ovAr?.dailyMasterTimeline24g || [];
  tlAr.slice(0, 7).forEach((sl, idx) => {
    const sH = 21;
    p8.drawRectangle({
      x: MARGIN, y: y8 - sH, width: CONTENT_WIDTH, height: sH,
      color: idx % 2 === 0 ? GCP_SURFACE : WHITE, borderColor: GCP_BORDER, borderWidth: 0.5,
    });
    p8.drawRectangle({ x: RIGHT_X - 42, y: y8 - sH, width: 42, height: sH, color: GCP_BLUE_SOFT });
    p8.drawText(String(sl.timeLabel || ''), {
      x: RIGHT_X - 34, y: y8 - 13.5, size: 7.0, font: arBold, color: GCP_BLUE,
    });
    drawRtlText(p8, sl.titleAr || sl.title || '', {
      rightX: RIGHT_X - 48, y: y8 - 13.5, size: 7.0, font: arBold, color: GCP_DARK, maxWidth: 165,
    });
    drawRtlWrappedBlock(p8, sl.detailAr || sl.detail || '', {
      rightX: RIGHT_X - 220, y: y8 - 13.5, size: 6.2, font: arRegular, color: GCP_BODY, maxWidth: CONTENT_WIDTH - 228, lineHeight: 8.5, maxLines: 1,
    });
    y8 -= sH;
  });

  y8 -= 12;

  // 4. Bottom Split (RTL): Right = Restaurant & Travel Guide | Left = Clinical Safety Red Lines
  const half8W = (CONTENT_WIDTH - 10) / 2;
  const b8H = 264;
  const dinAr = ovAr?.diningOutGuide24g || {};
  const redAr = ovAr?.clinicalSafetyRedLines24g || [];

  // Right Box: Dining Out & Travel Guide
  const rightBoxX = MARGIN + half8W + 10;
  p8.drawRectangle({ x: rightBoxX, y: y8 - b8H, width: half8W, height: b8H, color: WHITE, borderColor: GCP_BORDER, borderWidth: 0.8 });
  p8.drawRectangle({ x: rightBoxX, y: y8 - 4, width: half8W, height: 4, color: GCP_BLUE });
  drawRtlText(p8, '4. دليل المطاعم والسفر المخصص لجيناتك', {
    rightX: RIGHT_X - 8, y: y8 - 18, size: 8.4, font: arBold, color: GCP_BLUE, maxWidth: half8W - 16,
  });

  let dy8 = y8 - 34;
  (dinAr.waiterRules || []).slice(0, 4).forEach((w, i) => {
    drawRtlWrappedBlock(p8, `${i + 1}. ${w.ruleAr || w.rule || ''}`, {
      rightX: RIGHT_X - 8, y: dy8, size: 6.7, font: arRegular, color: GCP_DARK, maxWidth: half8W - 16, lineHeight: 9.5, maxLines: 3,
    });
    dy8 -= 37;
  });

  if (dinAr.safeOrderFormula) {
    p8.drawRectangle({
      x: rightBoxX + 8, y: y8 - b8H + 8, width: half8W - 16, height: 64,
      color: GCP_BLUE_SOFT, borderColor: GCP_BLUE, borderWidth: 0.6,
    });
    drawRtlText(p8, 'الطلب الآمن في أي مطعم:', {
      rightX: RIGHT_X - 14, y: y8 - b8H + 59, size: 7.0, font: arBold, color: GCP_BLUE,
    });
    drawRtlWrappedBlock(p8, `1) ${dinAr.safeOrderFormula.starterAr || ''}`, {
      rightX: RIGHT_X - 14, y: y8 - b8H + 46, size: 6.2, font: arRegular, color: GCP_DARK, maxWidth: half8W - 28, lineHeight: 8.5, maxLines: 1,
    });
    drawRtlWrappedBlock(p8, `2) ${dinAr.safeOrderFormula.mainAr || ''}`, {
      rightX: RIGHT_X - 14, y: y8 - b8H + 33, size: 6.2, font: arRegular, color: GCP_DARK, maxWidth: half8W - 28, lineHeight: 8.5, maxLines: 1,
    });
    drawRtlWrappedBlock(p8, `3) ${dinAr.safeOrderFormula.drinkAr || ''}`, {
      rightX: RIGHT_X - 14, y: y8 - b8H + 20, size: 6.2, font: arRegular, color: GCP_DARK, maxWidth: half8W - 28, lineHeight: 8.5, maxLines: 1,
    });
  }

  // Left Box: Clinical Safety Red Lines
  p8.drawRectangle({
    x: MARGIN, y: y8 - b8H, width: half8W, height: b8H,
    color: rgb(254 / 255, 242 / 255, 242 / 255), borderColor: GCP_RED, borderWidth: 0.8,
  });
  p8.drawRectangle({ x: MARGIN, y: y8 - 4, width: half8W, height: 4, color: GCP_RED });
  drawRtlText(p8, '5. الخطوط الحمراء السريرية (ممنوعات هامة)', {
    rightX: MARGIN + half8W - 8, y: y8 - 18, size: 8.4, font: arBold, color: GCP_RED, maxWidth: half8W - 16,
  });

  let ry8 = y8 - 34;
  redAr.slice(0, 4).forEach((rl, i) => {
    const cardR = 52;
    p8.drawRectangle({
      x: MARGIN + 8, y: ry8 - cardR + 9, width: half8W - 16, height: cardR,
      color: WHITE, borderColor: GCP_RED, borderWidth: 0.6,
    });
    drawRtlText(p8, `${i + 1}. ${rl.titleAr || rl.title || ''}`, {
      rightX: MARGIN + half8W - 14, y: ry8 - 3, size: 6.9, font: arBold, color: GCP_RED, maxWidth: half8W - 28,
    });
    drawRtlWrappedBlock(p8, rl.detailAr || rl.detail || '', {
      rightX: MARGIN + half8W - 14, y: ry8 - 17, size: 6.2, font: arRegular, color: GCP_DARK, maxWidth: half8W - 28, lineHeight: 9.0, maxLines: 3,
    });
    ry8 -= cardR + 5;
  });

  return pdfDoc.save();
}
