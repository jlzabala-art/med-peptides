import { adminDb } from '@/lib/firebaseAdmin';
import { generateWithResilientGemini, AI_TIER } from '@/lib/ai/geminiModelRouter';
import {
  translateDietTitleAr,
  translateTierLabelAr,
  AR_PLATE_STEPS,
} from '@/data/genomics/i18n/arClinicalCatalog';

const AR_SCHEMA_VERSION = 'v2';

function extractCapsulesArray(profile) {
  const raw = profile?.threeCapsuleProtocol;
  if (Array.isArray(raw) && raw.length > 0) return raw;
  if (Array.isArray(raw?.capsules) && raw.capsules.length > 0) return raw.capsules;
  return [];
}

/**
 * Builds deterministic fallback Arabic structure from static catalog rules so
 * UI and PDFs never fail even if Gemini API quota/key is unavailable.
 */
export function buildDeterministicArabicFallback(clinicalProfile) {
  if (!clinicalProfile) return null;
  const ancestry = clinicalProfile.ancestralMetabolicProfile || {};
  const primaryRegion = ancestry.primaryRegion || '';
  const primaryPercent = ancestry.primaryPercent ?? '';
  const maternal = ancestry.maternalHaplogroup || '';
  const caps = extractCapsulesArray(clinicalProfile);

  return {
    version: AR_SCHEMA_VERSION,
    clinicalSynthesisAr: `تجمع بصمتك الوراثية (${primaryPercent ? `${primaryPercent}% ` : ''}${primaryRegion}${maternal ? ` · سلالة ${maternal}` : ''}) بين إرثك الأيضي التطوري واستجابتك الجينية الدقيقة لتخصيص الغذاء والمكملات بدقة.`,
    dietHeadlineAr: translateDietTitleAr(
      clinicalProfile.dietEffectivenessProfile?.recommendedDiet?.id,
      clinicalProfile.dietEffectivenessProfile?.recommendedDiet?.headline
    ),
    reboundTierAr: translateTierLabelAr(clinicalProfile.weightReboundProfile?.tierLabel),
    plateSequencingAr: AR_PLATE_STEPS,
    dairyStatusAr: ancestry.dairyAdaptation?.status?.includes('Persistence')
      ? 'تحمل وراثي لهضم اللاكتوز'
      : 'تفضيل الألبان المخمرة والماعز/الغنم A2 الخالية من كازين البقر A1',
    carbStatusAr: ancestry.carbohydrateAdaptation?.status?.includes('Thrifty')
      ? 'حساسية أعلى للكربوهيدرات المكررة — يُنصح بالبقوليات والحبوب الكاملة وتسلسل الطبق 1-2-3'
      : 'مرونة متوازنة تجاه الكربوهيدرات المعقدة',
    axes: (clinicalProfile.fiveClinicalAxes || []).map((ax) => ({
      id: ax.id,
      titleAr: ax.titleEs ? ax.titleEn : ax.titleEn,
      riskLevelAr: ax.riskLevel,
      clinicalFindingAr: ax.clinicalFindingEn,
      targetAr: ax.proteinTargetEn || '',
    })),
    sevenDayMealPlan: (clinicalProfile.sevenDayMealPlan || []).map((day) => ({
      day: day.day,
      themeAr: day.themeEn,
      breakfastAr: day.breakfast,
      lunchAr: day.lunch,
      snackAr: day.snack,
      dinnerAr: day.dinner,
      bedtimeTeaAr: day.bedtimeTea,
    })),
    capsules: caps.map((c, idx) => ({
      index: idx,
      nameAr: idx === 0 ? 'الكبسولة 1 · استقلاب الصباح والطاقة' : idx === 1 ? 'الكبسولة 2 · التوازن الأيضي والهضم' : 'الكبسولة 3 · التهدئة المسائية والتجديد',
      timingAr: idx === 0 ? 'مع وجبة الإفطار' : idx === 1 ? 'مع وجبة الغداء' : 'قبل النوم بـ 30–60 دقيقة',
      roleAr: c.roleEn || c.subtitleEn || '',
      ingredientsAr: (c.ingredients || []).map((ing) => ({
        apiEn: ing.apiEn || '',
        purposeAr: ing.purposeEn || '',
      })),
    })),
  };
}

/**
 * Translates patient-specific clinical narratives to Modern Standard Arabic (MSA)
 * once and caches inside Firestore `/genomic_reports/{sampleCode}.translations.ar`.
 */
export async function getOrTranslateArabicReport({ sampleCode, clinicalProfile, forceRefresh = false } = {}) {
  if (!clinicalProfile) return { data: null, cached: false };

  // 1. Check Firestore cache
  if (!forceRefresh && adminDb && sampleCode) {
    try {
      const snap = await adminDb.collection('genomic_reports').doc(sampleCode).get();
      const cachedAr = snap.exists ? snap.data()?.translations?.ar : null;
      if (cachedAr?.version === AR_SCHEMA_VERSION && cachedAr?.data) {
        return { data: cachedAr.data, cached: true };
      }
    } catch (err) {
      console.warn('[translateGenomicReportAr] Cache lookup skipped:', err?.message || err);
    }
  }

  const fallback = buildDeterministicArabicFallback(clinicalProfile);
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY || '';
  if (!apiKey) {
    return { data: fallback, cached: false, source: 'deterministic_fallback' };
  }

  const ancestry = clinicalProfile.ancestralMetabolicProfile || {};
  const payloadToTranslate = {
    clinicalSynthesis: ancestry.clinicalSynthesisEn || '',
    recommendedDietRationale:
      clinicalProfile.dietEffectivenessProfile?.recommendedDiet?.rationalePatient || '',
    reboundSummary: clinicalProfile.weightReboundProfile?.summaryPatient || '',
    dairyEvolutionContext: ancestry.dairyAdaptation?.evolutionaryContextEn || '',
    dairyProtocol: ancestry.dairyAdaptation?.dietaryProtocolEn || [],
    carbEvolutionContext: ancestry.carbohydrateAdaptation?.evolutionaryContextEn || '',
    carbProtocol: ancestry.carbohydrateAdaptation?.dietaryProtocolEn || [],
    mitoRelevance: ancestry.mitochondrialProfile?.clinicalRelevanceEn || '',
    axes: (clinicalProfile.fiveClinicalAxes || []).map((ax) => ({
      id: ax.id,
      title: ax.titleEn,
      finding: ax.clinicalFindingEn,
      target: ax.proteinTargetEn || '',
      warning: ax.criticalWarningEn || ax.criticalToxicityAlertEn || ax.caffeineCutoffEn || '',
    })),
    sevenDayMealPlan: (clinicalProfile.sevenDayMealPlan || []).map((d) => ({
      day: d.day,
      theme: d.themeEn,
      breakfast: d.breakfast,
      lunch: d.lunch,
      snack: d.snack,
      dinner: d.dinner,
      bedtimeTea: d.bedtimeTea,
    })),
    circadian: (clinicalProfile.circadianChronoSchedule || []).map((c) => ({
      time: c.time,
      phase: c.phaseEn,
      action: c.actionEn,
    })),
    capsules: extractCapsulesArray(clinicalProfile).map((c, idx) => ({
      index: idx,
      name: c.nameEn || `Formula ${idx + 1}`,
      timing: c.timingEn || '',
      role: c.roleEn || c.subtitleEn || '',
      ingredients: (c.ingredients || []).map((ing) => ({
        apiEn: ing.apiEn || '',
        purpose: ing.purposeEn || '',
      })),
    })),
  };

  const prompt = `You are a board-certified clinical nutrigenomics medical translator (Modern Standard Arabic, Gulf/MENA clinical standard).
Translate every string field of the JSON payload below into clear, warm, natural Modern Standard Arabic for a patient reading their precision nutrition report on mobile or printable PDF.

CRITICAL RULES:
1. Keep all scientific gene symbols, dosages, percentages, units, and times in Western/Latin script with Western digits 0-9 (e.g., MCM6 GG, MTHFR CT, EVOO, 300 mg, 1-2-3, 11:00 AM) embedded cleanly inside Arabic sentences.
2. Do NOT omit any day or axis item; keep exact array lengths and preserve all "id", "day", and "time" keys untouched.
3. Return ONLY valid JSON matching the exact schema keys with "Ar" clarity.

PAYLOAD:
${JSON.stringify(payloadToTranslate)}`;

  try {
    const { text } = await generateWithResilientGemini({
      tier: AI_TIER.FAST,
      apiKey,
      contents: prompt,
      config: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    });

    if (text) {
      const parsed = JSON.parse(text);
      const merged = {
        version: AR_SCHEMA_VERSION,
        clinicalSynthesisAr: parsed.clinicalSynthesis || fallback.clinicalSynthesisAr,
        recommendedDietRationaleAr: parsed.recommendedDietRationale || '',
        reboundSummaryAr: parsed.reboundSummary || '',
        dietHeadlineAr: fallback.dietHeadlineAr,
        reboundTierAr: fallback.reboundTierAr,
        plateSequencingAr: AR_PLATE_STEPS,
        dairyEvolutionContextAr: parsed.dairyEvolutionContext || '',
        dairyProtocolAr: Array.isArray(parsed.dairyProtocol) ? parsed.dairyProtocol : [],
        carbEvolutionContextAr: parsed.carbEvolutionContext || '',
        carbProtocolAr: Array.isArray(parsed.carbProtocol) ? parsed.carbProtocol : [],
        mitoRelevanceAr: parsed.mitoRelevance || '',
        axes: Array.isArray(parsed.axes)
          ? parsed.axes.map((a) => ({
              id: a.id,
              titleAr: a.title || '',
              clinicalFindingAr: a.finding || '',
              targetAr: a.target || '',
              warningAr: a.warning || '',
            }))
          : fallback.axes,
        sevenDayMealPlan: Array.isArray(parsed.sevenDayMealPlan)
          ? parsed.sevenDayMealPlan.map((d) => ({
              day: d.day,
              themeAr: d.theme || '',
              breakfastAr: d.breakfast || '',
              lunchAr: d.lunch || '',
              snackAr: d.snack || '',
              dinnerAr: d.dinner || '',
              bedtimeTeaAr: d.bedtimeTea || '',
            }))
          : fallback.sevenDayMealPlan,
        circadian: Array.isArray(parsed.circadian)
          ? parsed.circadian.map((c) => ({
              time: c.time,
              phaseAr: c.phase || '',
              actionAr: c.action || '',
            }))
          : [],
        capsules: Array.isArray(parsed.capsules)
          ? parsed.capsules.map((c, idx) => ({
              index: typeof c.index === 'number' ? c.index : idx,
              nameAr: c.name || fallback.capsules?.[idx]?.nameAr || '',
              timingAr: c.timing || fallback.capsules?.[idx]?.timingAr || '',
              roleAr: c.role || '',
              ingredientsAr: Array.isArray(c.ingredients)
                ? c.ingredients.map((ing) => ({
                    apiEn: ing.apiEn || '',
                    purposeAr: ing.purpose || '',
                  }))
                : [],
            }))
          : fallback.capsules || [],
      };

      if (adminDb && sampleCode) {
        try {
          await adminDb
            .collection('genomic_reports')
            .doc(sampleCode)
            .set(
              {
                translations: {
                  ar: {
                    version: AR_SCHEMA_VERSION,
                    updatedAt: new Date().toISOString(),
                    data: merged,
                  },
                },
              },
              { merge: true }
            );
        } catch (writeErr) {
          console.warn('[translateGenomicReportAr] Firestore cache write warning:', writeErr?.message || writeErr);
        }
      }

      return { data: merged, cached: false, source: 'gemini_cached' };
    }
  } catch (err) {
    console.warn('[translateGenomicReportAr] Translation fallback triggered:', err?.message || err);
  }

  return { data: fallback, cached: false, source: 'deterministic_fallback' };
}
