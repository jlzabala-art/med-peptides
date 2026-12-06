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
import { buildPreferencesPromptBlock } from '@/data/genomics/dnaPreferencesCatalog';

const RATE_LIMIT_OPTIONS = {
  limit: 40,
  windowMs: 24 * 60 * 60 * 1000,
  tier: 'dna-patient-ai',
};

const SAFE_SAMPLE_PATTERN = /^[a-zA-Z0-9_-]{3,64}$/;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BASE64_CHARS = 5_600_000; // ~4 MB binary image max
const MAX_IMAGES_PER_SCAN = 4;

// ── Layer 1 In-Memory Verdict Cache (30 min TTL, 0 tokens on repeat barcodes/queries) ──
const VERDICT_CACHE = new Map();
const VERDICT_CACHE_TTL_MS = 30 * 60 * 1000;
function getCachedVerdict(key) {
  if (!key) return null;
  const hit = VERDICT_CACHE.get(key);
  if (!hit) return null;
  if (Date.now() - hit.ts > VERDICT_CACHE_TTL_MS) {
    VERDICT_CACHE.delete(key);
    return null;
  }
  return hit.reply;
}
function setCachedVerdict(key, reply) {
  if (!key || !reply) return;
  if (VERDICT_CACHE.size > 300) {
    const oldest = VERDICT_CACHE.keys().next().value;
    VERDICT_CACHE.delete(oldest);
  }
  VERDICT_CACHE.set(key, { reply, ts: Date.now() });
}

/**
 * Safely fetches public HTTPS restaurant menu URLs (QR menu links) with strict
 * SSRF protection (blocks localhost, private RFC1918 IPs, metadata hosts).
 */
async function fetchSafePublicMenuUrl(rawUrl = '') {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;
  let parsed;
  try {
    parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/.test(host)
  ) {
    return null;
  }

  try {
    const res = await fetch(parsed.toString(), {
      headers: {
        'User-Agent': 'AtlasHealthMenuScanner/1.0 (+https://www.atlashealth-services.com)',
        Accept: 'text/html,text/plain,application/xhtml+xml;q=0.9',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('text/html') && !ct.includes('text/plain') && !ct.includes('application/json')) {
      return null;
    }
    const raw = await res.text();
    const cleaned = raw
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<[^>]+>/g, '\n')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .slice(0, 14000);
    return cleaned.length >= 30 ? cleaned : null;
  } catch {
    return null;
  }
}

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

  const rawProto = profile.threeCapsuleProtocol;
  const capsList = Array.isArray(rawProto) ? rawProto : (rawProto?.capsules || []);
  const capsules = capsList.map((c, idx) => ({
    capsule: `${c.formulationNumber || c.capsuleNumber || idx + 1}. ${c.nameEn} (${c.timingEn})`,
    actives: (c.ingredients || []).map((i) => `${i.apiEn} ${i.dose}`),
  }));

  const otcSupplements = (profile.commercialLocalSupplements || []).map(
    (s) => `${s.nutrientEn || s.productName} (${s.doseDaily || s.dose}, ${s.timingEn || s.timing})`
  );

  const overview24gSummary = (profile.nutrigenOverview24g?.overviewDomains || []).map((d) => ({
    domain: `${d.number}. ${d.title}`,
    scorePercent: d.scorePercent,
    tier: d.tierLabel,
    summary: isNutritionistView ? d.summaryClinical : d.summaryPatient,
    subTraits: (d.subTraits || [])
      .filter((st) => isNutritionistView || !st.notTested)
      .map((st) => `${st.label}: ${st.notTested ? 'Pending GSA-24 RAW' : `${st.scorePercent}% (${st.tierLabel})`}`),
  }));

  return {
    patient: profile.patient,
    audienceMode: isNutritionistView ? 'nutritionist' : 'patient',
    dataSource: profile.nutrigenOverview24g?.dataSourceLabel || '24Genomics Nutrition 2.0',
    geneticOverview24g: overview24gSummary,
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

function buildScanModeDirective(scanMode, { compareMode = false, hasMenuUrl = false, hasBarcode = false, action = '' } = {}) {
  if (action === 'eat_now') {
    return `ACTIVE ACTION: EAT_NOW (1-TAP INSTANT MEAL DECISION)
- The user wants to know what to eat RIGHT NOW based on their exact local clock, circadian rules, weekly plan, personal preferences, and what is on their grocery list.
- Give 3 crisp, ready-to-eat GREEN options inside "detectedItems" (all GREEN):
  1. "At Home (10 min)" — fast meal using their Green foods / grocery list items
  2. "Best Delivery / Takeout Order" — exact dish + waiter/delivery note in "orderTip"
  3. "Craving-Proof DNA Snack" — instant anti-rebound option
- Populate "plateOrderTip", "timingNote" (referencing their EXACT current clock), "betterSwaps" / "suggestedGroceryItems", and a ready WhatsApp note in "chefShareText".`;
  }
  if (action === 'fridge_scan') {
    return `ACTIVE ACTION: FRIDGE_SCAN (COOK WITH WHAT I HAVE)
- Inspect EVERY food item visible in the fridge / pantry photo(s).
- Ignore or flag any RED items in "flaggedTriggers".
- Create 2 practical, delicious, 100% DNA-compatible recipes using ONLY the GREEN/AMBER ingredients spotted in the photo + basic staples (EVOO, herbs, lemon).
- Put the 2 complete recipes inside "detectedItems" (status: GREEN, reason: brief prep steps & timing, orderTip: 1-2-3 plate order) and include a clean summary in "answer" + optional missing staple in "suggestedGroceryItems".`;
  }
  if (action === 'swap_meal') {
    return `ACTIVE ACTION: SWAP_MEAL (1-CLICK WEEKLY MEAL PLAN REPLACEMENT)
- The user wants to replace a specific meal from their 7-Day Meal Plan with a new 100% GREEN alternative matching the exact same meal slot, protein/satiety profile, circadian window, and their dislikes/preferences.
- Return 2 distinct, appetizing GREEN replacement meals inside "detectedItems" (each "name" should be the complete, ready-to-display meal description, status="GREEN", "reason"=why it matches their DNA & slot, "orderTip"=prep time or key tip).
- Put the key buyable grocery ingredients for Option 1 in "suggestedGroceryItems".`;
  }
  if (compareMode) {
    return `ACTIVE SCAN MODE: product_label (COMPARE A vs B MODE)
- The user wants a head-to-head supermarket comparison between 2 products (Image 1 = Product A vs Image 2 = Product B, or two products described in text).
- Inspect ALL visible packaging, ingredients, oils, sugars, dairy type, and nutrition facts for BOTH options.
- Clearly crown the WINNER in "headline" (e.g. "Winner: Product A (88/100) vs Product B (32/100)").
- List BOTH products as the top entries in "detectedItems" with individual GREEN/AMBER/RED status and exact reason why one wins for this patient's DNA.
- Populate "flaggedTriggers" with risky ingredients found in the loser, and put the winning product in "betterSwaps" & "suggestedGroceryItems".`;
  }
  switch (scanMode) {
    case 'product_label':
      return `ACTIVE SCAN MODE: product_label${hasBarcode ? ' (VERIFIED BARCODE LOOKUP)' : ''}
- ${hasBarcode ? 'Use the official barcode product ingredient list & nutrition profile provided below (verified from Open Food Facts).' : 'Perform accurate OCR on ALL visible product packaging, front-of-pack claims, full ingredient list, and nutrition facts panel across the attached image(s).'}
- Flag hidden DNA triggers strictly against this patient's profile: refined seed oils (sunflower, corn, soybean, canola, rapeseed), A1 cow dairy / casein / lactose (when restricted), added sugars / syrups / maltodextrin / artificial sweeteners, refined white flours, high sodium, or late caffeine.
- Populate nutritionVerdict with mode="product_label", suitabilityScore (0-100), verdict (GREEN/AMBER/RED), flaggedTriggers listing risky ingredients, and betterSwaps + suggestedGroceryItems with buyable GREEN supermarket alternatives.`;
    case 'restaurant_menu':
      return `ACTIVE SCAN MODE: restaurant_menu${hasMenuUrl ? ' (LIVE QR/WEB MENU EXTRACTED)' : ''}
- Read EVERY visible dish / text menu item across all uploaded photos${hasMenuUrl ? ' and the extracted restaurant menu URL content' : ''} and rank them clinically for this patient's DNA profile.
- Group and return detectedItems ranked best-to-worst: top GREEN picks first, AMBER adaptable dishes next with exact waiter modification phrasing inside "orderTip" (e.g. "Ask for olive oil on the side, no cream sauce"), and RED items to avoid with a 1-line genomic rationale.
- Populate nutritionVerdict (mode="restaurant_menu") and include a concise waiter/chef ordering note in chefShareText if swaps are needed.`;
    case 'dish_photo':
      return `ACTIVE SCAN MODE: dish_photo
- Identify every visible component of the prepared meal in the photo.
- Evaluate compatibility against the patient's winning diet strategy and foodTrafficLightMatrix, check 1-2-3 Plate Sequencing (Fiber/Greens -> Protein/Fat -> Complex Carbs) in plateOrderTip, and ALWAYS check the patient's REAL CURRENT LOCAL CLOCK below against their circadian / caffeine / fasting rules in timingNote.
- Suggest 1 immediate practical tweak (portion order, sauce swap, or starter salad) in nutritionVerdict.`;
    case 'text_ingredients':
      return `ACTIVE SCAN MODE: text_ingredients
- Parse every ingredient, delivery menu description, WhatsApp dish list, or recipe item provided in text.
- Cross-check each ingredient against foodTrafficLightMatrix and clinicalAxes, populate nutritionVerdict (mode="text_ingredients") with detectedItems, flaggedTriggers, betterSwaps, and optional chefShareText for preparing an optimized version.`;
    default:
      return `ACTIVE SCAN MODE: auto (SMART VISUAL & TEXT AUTO-DETECTION)
- Automatically detect what the user sent without asking them to pick a mode:
  1. If the photo shows a PACKAGED PRODUCT / NUTRITION LABEL / INGREDIENT LIST: perform OCR, flag refined seed oils, added sugars, or restricted dairy, set nutritionVerdict.mode="product_label", and propose buyable GREEN swaps.
  2. If the photo or URL shows a RESTAURANT MENU / PRINTED LIST OF DISHES: rank the best GREEN dishes first and AMBER dishes with exact waiter modification phrasing in "orderTip", set nutritionVerdict.mode="restaurant_menu", and populate chefShareText.
  3. If the photo shows an OPEN FRIDGE / PANTRY / RAW INGREDIENTS: propose 2 practical 100% GREEN recipes using those ingredients, set nutritionVerdict.mode="dish_photo".
  4. If the photo shows a PREPARED DISH OR DRINK: evaluate DNA fit, give 1-2-3 plate sequencing in "plateOrderTip", and check their exact current local clock in "timingNote", set nutritionVerdict.mode="dish_photo".
  5. If text only: evaluate every mentioned food/ingredient against foodTrafficLightMatrix and populate nutritionVerdict (mode="text_ingredients").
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
    const action = ['eat_now', 'fridge_scan', 'swap_meal'].includes(body?.action) ? body.action : '';
    const compareMode = Boolean(body?.compareMode);
    const clientLocalTime = sanitizeText(body?.clientLocalTime || '', 60);
    const clientTimeZone = sanitizeText(body?.clientTimeZone || '', 60);
    const rawMenuUrl = typeof body?.menuUrl === 'string' ? body.menuUrl.trim().slice(0, 600) : '';
    const barcodeProduct = body?.barcodeProduct && typeof body.barcodeProduct === 'object' ? body.barcodeProduct : null;
    const patientPreferences = body?.patientPreferences && typeof body.patientPreferences === 'object' ? body.patientPreferences : null;
    const checkedGroceryItems = Array.isArray(body?.checkedGroceryItems) ? body.checkedGroceryItems.slice(0, 25).map(String) : [];
    const history = Array.isArray(body?.history) ? body.history.slice(-8) : [];

    // Support up to 4 images via `images: [{ base64, mimeType }]`, plus backward-compatible single `imageBase64`
    let attachedImages = [];
    if (Array.isArray(body?.images) && body.images.length > 0) {
      if (body.images.length > MAX_IMAGES_PER_SCAN) {
        return NextResponse.json({ ok: false, error: `Maximum ${MAX_IMAGES_PER_SCAN} photos allowed per scan` }, { status: 400 });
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
    if (!message && attachedImages.length === 0 && !rawMenuUrl && !barcodeProduct) {
      return NextResponse.json({ ok: false, error: 'Message, food image, barcode, or menu URL is required' }, { status: 400 });
    }
    for (const img of attachedImages) {
      if (!img.base64 || !ALLOWED_IMAGE_TYPES.has(img.mimeType)) {
        return NextResponse.json({ ok: false, error: 'Unsupported image format (JPEG/PNG/WEBP only)' }, { status: 400 });
      }
      if (img.base64.length > MAX_IMAGE_BASE64_CHARS) {
        return NextResponse.json({ ok: false, error: 'Image size must be under 4 MB' }, { status: 400 });
      }
    }

    const extractedMenuText = rawMenuUrl ? await fetchSafePublicMenuUrl(rawMenuUrl) : null;
    if (rawMenuUrl && !extractedMenuText && attachedImages.length === 0 && !message) {
      return NextResponse.json(
        {
          ok: false,
          error:
            language === 'es'
              ? 'No pudimos leer esa URL de carta (puede requerir JavaScript o estar bloqueada). Sube una captura de pantalla del menú.'
              : language === 'ar'
                ? 'تعذر قراءة رابط القائمة تلقائياً. يرجى رفع لقطة شاشة للقائمة.'
                : 'Could not read that menu link directly (it may be JS-rendered or protected). Please upload a screenshot instead.',
        },
        { status: 422 }
      );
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
      nativeTraits: storedReport?.nativeTraits,
      rawGsa24Snps: storedReport?.rawGsa24Snps,
      anthropometrics: storedReport?.anthropometrics,
      ancestry: storedReport?.ancestry,
    });

    const masterCatalog = clinicalProfile.masterFoodCatalog || [];
    const matchSourceText = [
      message,
      barcodeProduct?.productName,
      barcodeProduct?.ingredientsText,
      extractedMenuText ? extractedMenuText.slice(0, 2500) : '',
    ]
      .filter(Boolean)
      .join(' ');
    const preMatchedFoods = matchTextAgainstMasterCatalog(matchSourceText, masterCatalog, { limit: 20 });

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

    const modeDirective = buildScanModeDirective(scanMode, {
      compareMode,
      hasMenuUrl: Boolean(extractedMenuText),
      hasBarcode: Boolean(barcodeProduct),
      action,
    });

    // Check fast in-memory cache for deterministic repeat barcode scans or static questions (0 tokens, <50ms)
    const cacheKey =
      attachedImages.length === 0 && !action && !rawMenuUrl && history.length === 0
        ? barcodeProduct?.barcode
          ? `ean:${sampleCode}:${language}:${barcodeProduct.barcode}:${effectiveNutritionist ? 'n' : 'p'}`
          : message && message.length <= 160
            ? `txt:${sampleCode}:${language}:${scanMode}:${message.toLowerCase().trim()}:${effectiveNutritionist ? 'n' : 'p'}`
            : null
        : null;

    if (cacheKey) {
      const cachedReply = getCachedVerdict(cacheKey);
      if (cachedReply) {
        const cachedRes = NextResponse.json({
          ok: true,
          cached: true,
          modelUsed: 'cache',
          remaining: rateInfo.remaining,
          reply: cachedReply,
        });
        return applyRateLimitHeaders(cachedRes, rateInfo);
      }
    }

    const liveClockDirective = clientLocalTime
      ? `CURRENT PATIENT LOCAL CLOCK: ${clientLocalTime}${clientTimeZone ? ` (${clientTimeZone})` : ''}.
- ALWAYS evaluate caffeine cutoff, fasting window, and late-evening carb/sugar timing specifically against this exact current local time inside "timingNote" whenever food or drink is scanned.`
      : '';

    const prefsDirective = buildPreferencesPromptBlock(patientPreferences);

    const groceryDirective =
      checkedGroceryItems.length > 0
        ? `ITEMS ALREADY IN PATIENT'S GROCERY LIST: ${checkedGroceryItems.join(', ')}`
        : '';

    const menaCulinaryDirective =
      language === 'ar'
        ? `GULF / MENA CULINARY & SUPERMARKET CALIBRATION:
- Recognize Middle Eastern & GCC dishes/products natively (e.g., مجبوس، شاورما، لبنة، حلوم، طحينة، حمص، متبل، فتوش، تبولة، تمر، قهوة عربية، كرك، خبز عربي، سمبوسة، مندي، مناقيش).
- Offer realistic, appetizing GREEN swaps commonly found in UAE/GCC supermarkets and restaurants (e.g., زيت زيتون بكر ممتاز، لبنة ماعز/غنم، سمك أو دجاج مشوي على الفحم، سلطة فتوش بدون خبز مقلي، قهوة عربية بدون سكر قبل الظهر).
- Keep all numbers, dosages, percentages, and times in Western digits (0-9) cleanly embedded inside natural Modern Standard Arabic.`
        : '';

    const systemInstruction = `You are "Atlas DNA Copilot & Nutrition Scanner", a specialized precision nutrigenomics assistant helping ${clinicalProfile.patient?.name || 'the patient'} make real-time food, packaged product, restaurant menu, delivery order, grocery, supplement, and circadian routine decisions based ONLY on their verified genomic report below.

${langDirective}
${menaCulinaryDirective}
${safetyDirective}
Current UI Chapter: ${activeChapter}
${liveClockDirective}
${prefsDirective}
${groceryDirective}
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

    const barcodeBlock = barcodeProduct
      ? `\nVERIFIED BARCODE PRODUCT (EAN ${barcodeProduct.barcode}):\n- Product: ${barcodeProduct.productName}${barcodeProduct.brand ? ` (${barcodeProduct.brand})` : ''}\n- Ingredients: ${barcodeProduct.ingredientsText || 'Not listed'}\n- Allergens: ${barcodeProduct.allergens || 'None declared'}\n- NOVA Group: ${barcodeProduct.novaGroup || 'Unknown'}\n- Nutriments per 100g: ${JSON.stringify(barcodeProduct.nutriments || {})}\n`
      : '';

    const menuUrlBlock = extractedMenuText
      ? `\nEXTRACTED RESTAURANT MENU CONTENT (from ${rawMenuUrl}):\n${extractedMenuText}\n`
      : '';

    const promptText = [
      conversationHistoryText ? `Previous conversation:\n${conversationHistoryText}\n` : '',
      `Scan mode: ${scanMode}${compareMode ? ' (COMPARE_A_VS_B)' : ''}`,
      barcodeBlock,
      menuUrlBlock,
      `User question: ${message || (compareMode ? 'Compare Product A vs Product B strictly against my DNA report and declare the winner.' : 'Please analyze all attached food/product/menu content strictly against my DNA report and return the structured nutritionVerdict.')}`,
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

    const selectedTier =
      attachedImages.length > 0
        ? AI_TIER.VISION
        : compareMode || Boolean(extractedMenuText) || scanMode === 'restaurant_menu' || message.length > 220
          ? AI_TIER.REASONING
          : AI_TIER.FAST;

    const { text, modelUsed } = await generateWithResilientGemini({
      tier: selectedTier,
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
    if (cacheKey) {
      setCachedVerdict(cacheKey, cleanReply);
    }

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
