import { NextResponse } from 'next/server';
import { checkRateLimit, rateLimitExceededResponse, applyRateLimitHeaders } from '@/utils/rateLimiter';
import { sanitizeText } from '@/utils/apiValidator';
import { getGenomicReport } from '@/services/genomicsRepository';
import { evaluateNutrigenomicProfile } from '@/data/genomics/clinicalNutrigenomicEngine';
import { verifyNutritionistToken } from '@/utils/genomics/nutritionistAccess';
import { isAdminServerSession } from '@/lib/serverAdminAuth';
import { generateWithResilientGemini, AI_TIER } from '@/lib/ai/geminiModelRouter';
import {
  ALLOWED_SCAN_MODES,
  matchTextAgainstMasterCatalog,
  reconcileReplyWithCatalog,
  resolveCatalogTrafficLight,
} from '@/lib/genomics/nutritionMatcher';

const RATE_LIMIT_OPTIONS = {
  limit: 40,
  windowMs: 24 * 60 * 60 * 1000,
  tier: 'dna-patient-ai',
};

const SAFE_SAMPLE_PATTERN = /^[a-zA-Z0-9_-]{3,64}$/;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BASE64_CHARS = 5_600_000; // ~4 MB binary image max

function buildDnaGroundingContext(profile, { isNutritionistView = false } = {}) {
  const ancestry = profile.ancestralMetabolicProfile || {};
  const dietRec = profile.dietEffectivenessProfile?.recommendedDiet || {};
  const diets = (profile.dietEffectivenessProfile?.diets || []).map(
    (d) => `${d.title}: ${d.scorePercent}% (${d.tierLabel})`
  );
  const rebound = profile.weightReboundProfile || {};

  const axesSummary = (profile.fiveClinicalAxes || []).map((ax) => ({
    number: ax.number,
    title: ax.titleEn,
    risk: `${ax.riskLevel} (${ax.score}/100)`,
    finding: ax.clinicalFindingEn,
    target: ax.proteinTargetEn || null,
    warning: ax.criticalWarningEn || ax.criticalToxicityAlertEn || ax.caffeineCutoffEn || null,
    ...(isNutritionistView ? { keyGenes: ax.keyGenes } : {}),
  }));

  const catalog = profile.masterFoodCatalog || [];
  const foodsGrouped = {
    GREEN_EAT_FREELY: catalog
      .filter((f) => resolveCatalogTrafficLight(f) === 'GREEN')
      .map((f) => `${f.nameEn}${f.rationaleEn || f.portionRuleEn ? ` (${f.rationaleEn || f.portionRuleEn})` : ''}`),
    AMBER_MODERATE: catalog
      .filter((f) => resolveCatalogTrafficLight(f) === 'AMBER')
      .map((f) => `${f.nameEn}${f.rationaleEn || f.portionRuleEn ? ` (${f.rationaleEn || f.portionRuleEn})` : ''}`),
    RED_AVOID: catalog
      .filter((f) => resolveCatalogTrafficLight(f) === 'RED')
      .map((f) => `${f.nameEn}${f.rationaleEn ? ` (${f.rationaleEn})` : ''}`),
  };

  const mealPlan = (profile.sevenDayMealPlan || []).map((d) => ({
    day: d.day,
    dayName: d.dayName,
    theme: d.themeEn,
    breakfast: d.breakfast,
    lunch: d.lunch,
    snack: d.snack,
    dinner: d.dinner,
    bedtimeTea: d.bedtimeTea,
  }));

  const circadian = (profile.circadianChronoSchedule || []).map(
    (c) => `${c.time} (${c.target}): ${c.phaseEn} -> ${c.actionEn}`
  );

  const capsules = (profile.threeCapsuleProtocol?.capsules || []).map((c) => ({
    capsule: `${c.capsuleNumber}. ${c.nameEn} (${c.timingEn})`,
    actives: (c.ingredients || []).map((i) => `${i.apiEn} ${i.dose}`),
  }));

  const otcSupplements = (profile.commercialLocalSupplements || []).map(
    (s) => `${s.productName} (${s.dose}, ${s.timing})`
  );

  return {
    patient: profile.patient,
    audienceMode: isNutritionistView ? 'nutritionist' : 'patient',
    ancestry: {
      primaryRegion: ancestry.primaryRegion,
      primaryPercent: ancestry.primaryPercent,
      maternalHaplogroup: ancestry.maternalHaplogroup,
      dairyAdaptation: ancestry.dairyAdaptation?.status,
      dairyRules: ancestry.dairyAdaptation?.dietaryProtocolEn,
      carbAdaptation: ancestry.carbohydrateAdaptation?.status,
      carbRules: ancestry.carbohydrateAdaptation?.dietaryProtocolEn,
    },
    dietRanking: diets,
    bestDietHeadline: dietRec.headline,
    reboundRisk: `${rebound.tierLabel} (${rebound.riskPercent}%) — ${rebound.summaryPatient || ''}`,
    plateSequencing: profile.plateSequencing?.steps?.map((s) => `${s.step}. ${s.titleEn}: ${s.examplesEn}`),
    clinicalAxes: axesSummary,
    foodTrafficLightMatrix: foodsGrouped,
    sevenDayMealPlan: mealPlan,
    circadianRoutine: circadian,
    supplements: {
      optionB_CompoundedCapsules: capsules,
      optionA_LocalOTC: otcSupplements,
    },
  };
}

function buildScanModeDirective(scanMode) {
  switch (scanMode) {
    case 'product_label':
      return `ACTIVE SCAN MODE: product_label
- Perform accurate OCR on ALL visible product packaging, front-of-pack claims, full ingredient list, and nutrition facts panel across the attached image(s).
- Flag hidden DNA triggers strictly against this patient's profile: refined seed oils (sunflower, corn, soybean, canola, rapeseed), A1 cow dairy / casein / lactose (when restricted), added sugars / syrups / maltodextrin / artificial sweeteners, refined white flours, high sodium, or late caffeine.
- Populate nutritionVerdict with mode="product_label", suitabilityScore (0-100), verdict (GREEN/AMBER/RED), flaggedTriggers listing risky ingredients, and betterSwaps + suggestedGroceryItems with buyable GREEN supermarket alternatives.`;
    case 'restaurant_menu':
      return `ACTIVE SCAN MODE: restaurant_menu
- Read EVERY visible dish / text menu item and rank them clinically for this patient's DNA profile.
- Group and return detectedItems ranked best-to-worst: top GREEN picks first, AMBER adaptable dishes next with exact waiter modification phrasing inside "orderTip" (e.g. "Ask for olive oil on the side, no cream sauce"), and RED items to avoid with a 1-line genomic rationale.
- Populate nutritionVerdict (mode="restaurant_menu") and include a concise waiter/chef ordering note in chefShareText if swaps are needed.`;
    case 'dish_photo':
      return `ACTIVE SCAN MODE: dish_photo
- Identify every visible component of the prepared meal in the photo.
- Evaluate compatibility against the patient's winning diet strategy and foodTrafficLightMatrix, check 1-2-3 Plate Sequencing (Fiber/Greens -> Protein/Fat -> Complex Carbs) in plateOrderTip, and check circadian / caffeine timing in timingNote.
- Suggest 1 immediate practical tweak (portion order, sauce swap, or starter salad) in nutritionVerdict.`;
    case 'text_ingredients':
      return `ACTIVE SCAN MODE: text_ingredients
- Parse every ingredient, delivery menu description, WhatsApp dish list, or recipe item provided in text.
- Cross-check each ingredient against foodTrafficLightMatrix and clinicalAxes, populate nutritionVerdict (mode="text_ingredients") with detectedItems, flaggedTriggers, betterSwaps, and optional chefShareText for preparing an optimized version.`;
    default:
      return `ACTIVE SCAN MODE: auto
- Determine automatically if the user is asking to evaluate a packaged product label, a restaurant/delivery menu, a prepared dish photo, or pasted food/recipe text.
- Whenever food suitability is evaluated (image or food/menu/product text), ALWAYS populate nutritionVerdict accurately. Only set nutritionVerdict to null for purely non-food questions (e.g., capsule protocol mechanics, blood biomarkers, lifestyle schedule).`;
  }
}

/**
 * POST /api/genomics/dna-ai
 * Dedicated server-grounded DNA Patient AI Copilot with multi-image food label / menu / dish scanner.
 */
export async function POST(request) {
  const rateInfo = checkRateLimit(request, RATE_LIMIT_OPTIONS);
  if (!rateInfo.allowed) {
    return rateLimitExceededResponse(rateInfo);
  }

  try {
    const body = await request.json().catch(() => ({}));
    const sampleCode = String(body?.sampleCode || '').trim();
    const message = sanitizeText(body?.message || '', 3000);
    const language = ['en', 'es', 'ar'].includes(body?.language) ? body.language : 'en';
    const activeChapter = sanitizeText(body?.activeChapter || 'priorities', 40);
    const scanMode = ALLOWED_SCAN_MODES.includes(body?.scanMode) ? body.scanMode : 'auto';
    const history = Array.isArray(body?.history) ? body.history.slice(-8) : [];

    // Support up to 2 images via `images: [{ base64, mimeType }]`, plus backward-compatible single `imageBase64`
    let attachedImages = [];
    if (Array.isArray(body?.images) && body.images.length > 0) {
      if (body.images.length > 2) {
        return NextResponse.json({ ok: false, error: 'Maximum 2 photos allowed per scan' }, { status: 400 });
      }
      attachedImages = body.images.map((img) => ({
        base64: typeof img?.base64 === 'string' ? img.base64.trim() : '',
        mimeType: typeof img?.mimeType === 'string' ? img.mimeType.trim() : '',
      }));
    } else if (typeof body?.imageBase64 === 'string' && body.imageBase64.trim()) {
      attachedImages = [
        {
          base64: body.imageBase64.trim(),
          mimeType: typeof body?.imageMimeType === 'string' ? body.imageMimeType.trim() : '',
        },
      ];
    }

    if (!sampleCode || !SAFE_SAMPLE_PATTERN.test(sampleCode)) {
      return NextResponse.json({ ok: false, error: 'Valid sampleCode is required' }, { status: 400 });
    }
    if (!message && attachedImages.length === 0) {
      return NextResponse.json({ ok: false, error: 'Message or food image is required' }, { status: 400 });
    }
    for (const img of attachedImages) {
      if (!img.base64 || !ALLOWED_IMAGE_TYPES.has(img.mimeType)) {
        return NextResponse.json({ ok: false, error: 'Unsupported image format (JPEG/PNG/WEBP only)' }, { status: 400 });
      }
      if (img.base64.length > MAX_IMAGE_BASE64_CHARS) {
        return NextResponse.json({ ok: false, error: 'Image size must be under 4 MB' }, { status: 400 });
      }
    }

    const isAdmin = await isAdminServerSession().catch(() => false);
    const requestedNutritionist = body?.audienceMode === 'nutritionist';
    const hasValidToken = verifyNutritionistToken(sampleCode, body?.nutritionistToken);
    const effectiveNutritionist = requestedNutritionist && (isAdmin || hasValidToken);

    const storedReport = await getGenomicReport(sampleCode).catch(() => null);
    const clinicalProfile = evaluateNutrigenomicProfile({
      sampleCode,
      patientName: storedReport?.patientName || body?.patientName,
      clinic: storedReport?.clinic || body?.clinic,
      doctor: storedReport?.doctor || body?.doctor,
      genotypes: storedReport?.snps,
      ancestry: storedReport?.ancestry,
    });

    const masterCatalog = clinicalProfile.masterFoodCatalog || [];
    const preMatchedFoods = matchTextAgainstMasterCatalog(message, masterCatalog, { limit: 15 });

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY || '';
    if (!apiKey) {
      return NextResponse.json(
        {
          ok: true,
          remaining: rateInfo.remaining,
          reply: {
            answer:
              language === 'ar'
                ? 'خدمة الذكاء الاصطناعي غير مفعلة حالياً على الخادم. يرجى مراجعة مصفوفة الطعام المخصصة في الفصل 3.'
                : language === 'es'
                  ? 'El servicio de IA no está configurado en el servidor. Consulta directamente tu Matriz de 17 Familias en el Capítulo 3.'
                  : 'AI service key is not configured. Please review your 17-Family Traffic Light in Chapter 3.',
            foodBadges: [],
            suggestedGroceryItems: [],
            suggestedChapter: 'foods',
            chefShareText: null,
            followUps: [],
            nutritionVerdict: null,
          },
        },
        { status: 200 }
      );
    }

    const grounding = buildDnaGroundingContext(clinicalProfile, {
      isNutritionistView: effectiveNutritionist,
    });

    const langDirective =
      language === 'ar'
        ? 'Respond strictly in clear, natural Modern Standard Arabic (using Western digits 0-9 for dosages, scores, percentages, and times).'
        : language === 'es'
          ? 'Respond strictly in clear, practical clinical Spanish.'
          : 'Respond strictly in clear, warm, actionable English.';

    const safetyDirective = effectiveNutritionist
      ? 'Audience mode is NUTRITIONIST (specialist verified): include exact SNP/gene pathways where clinically relevant.'
      : 'Audience mode is PATIENT: explain biology clearly in plain everyday language WITHOUT raw rsID jargon unless helpful.';

    const modeDirective = buildScanModeDirective(scanMode);

    const systemInstruction = `You are "Atlas DNA Copilot & Nutrition Scanner", a specialized precision nutrigenomics assistant helping ${clinicalProfile.patient?.name || 'the patient'} make real-time food, packaged product, restaurant menu, delivery order, grocery, supplement, and circadian routine decisions based ONLY on their verified genomic report below.

${langDirective}
${safetyDirective}
Current UI Chapter: ${activeChapter}
${modeDirective}

STRICT CLINICAL GUARDRAILS:
1. Ground every food recommendation strictly in foodTrafficLightMatrix (GREEN/AMBER/RED), preMatchedCatalogFoods (authoritative catalog items already detected in the user's text), dairyRules, carbRules, 1-2-3 Plate Sequencing, caffeine/circadian timing, and supplements below. Never contradict a food's GREEN/AMBER/RED status in foodTrafficLightMatrix.
2. NEVER invent medical diagnoses, alter prescribed dosages, or tell the patient to stop prescription medication. If they ask about pregnancy, chronic kidney/liver disease, or prescription medications, advise checking with ${clinicalProfile.patient?.doctor || 'their physician'}.
3. Return ONLY valid JSON matching these exact keys:
{
  "answer": "Concise, practical summary response (use '-' bullet lines when helpful; no HTML)",
  "nutritionVerdict": {
    "mode": "product_label | restaurant_menu | dish_photo | text_ingredients",
    "itemTitle": "Name of product, restaurant menu, or dish analyzed",
    "verdict": "GREEN | AMBER | RED",
    "suitabilityScore": 84,
    "headline": "Short 1-line clinical verdict",
    "flaggedTriggers": ["Hidden DNA trigger ingredient found (e.g. Refined sunflower oil, A1 cow milk, Added sugar)"],
    "detectedItems": [
      { "name": "Item or dish name", "status": "GREEN | AMBER | RED", "reason": "1-line reason", "orderTip": "Optional waiter swap / prep adjustment or null" }
    ],
    "plateOrderTip": "Optional 1-2-3 Plate Sequencing tip for this meal or null",
    "timingNote": "Optional circadian / caffeine / fasting timing tip or null",
    "betterSwaps": ["Exact GREEN buyable swap item name"]
  } | null,
  "foodBadges": [{ "name": "Food name", "status": "GREEN | AMBER | RED", "note": "short reason or portion" }],
  "suggestedGroceryItems": ["Exact buyable item name to add to supermarket list"],
  "suggestedChapter": "priorities" | "ancestry" | "foods" | "mealplan" | "grocery" | "prescription" | "downloads" | null,
  "chefShareText": "Optional WhatsApp-ready recipe/swap message for the chef or restaurant waiter, or null",
  "followUps": ["2 short relevant next questions the user might tap next"]
}

PRE-MATCHED AUTHORITATIVE CATALOG ITEMS FROM USER QUERY:
${JSON.stringify(preMatchedFoods)}

PATIENT VERIFIED GENOMIC DOSSIER (JSON):
${JSON.stringify(grounding)}`;

    const conversationHistoryText = history
      .filter((m) => m && typeof m.text === 'string' && m.text.trim())
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${sanitizeText(m.text, 600)}`)
      .join('\n');

    const promptText = [
      conversationHistoryText ? `Previous conversation:\n${conversationHistoryText}\n` : '',
      `Scan mode: ${scanMode}`,
      `User question: ${message || 'Please analyze all attached food/product/menu photos strictly against my DNA report and return the structured nutritionVerdict.'}`,
    ]
      .filter(Boolean)
      .join('\n');

    const contents =
      attachedImages.length > 0
        ? [
            {
              role: 'user',
              parts: [
                { text: promptText },
                ...attachedImages.map((img) => ({
                  inlineData: {
                    mimeType: img.mimeType,
                    data: img.base64,
                  },
                })),
              ],
            },
          ]
        : promptText;

    const needsReasoning =
      attachedImages.length > 0 ||
      scanMode === 'product_label' ||
      scanMode === 'restaurant_menu' ||
      message.length > 220;

    const { text, modelUsed } = await generateWithResilientGemini({
      tier: needsReasoning ? AI_TIER.REASONING : AI_TIER.FAST,
      apiKey,
      contents,
      config: {
        systemInstruction,
        temperature: 0.25,
        responseMimeType: 'application/json',
      },
    });

    let parsedReply = null;
    try {
      parsedReply = JSON.parse(text);
    } catch {
      parsedReply = {
        answer: String(text || '').trim(),
        foodBadges: [],
        suggestedGroceryItems: [],
        suggestedChapter: null,
        chefShareText: null,
        followUps: [],
        nutritionVerdict: null,
      };
    }

    const cleanReply = reconcileReplyWithCatalog(parsedReply, masterCatalog);

    const res = NextResponse.json({
      ok: true,
      modelUsed,
      remaining: rateInfo.remaining,
      reply: cleanReply,
    });
    return applyRateLimitHeaders(res, rateInfo);
  } catch (error) {
    console.error('[API /api/genomics/dna-ai] Error:', error);
    return NextResponse.json(
      { ok: false, error: 'Unable to process DNA Copilot inquiry right now' },
      { status: 500 }
    );
  }
}
