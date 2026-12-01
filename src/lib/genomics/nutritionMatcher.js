import { translateFoodNameAr } from '../../data/genomics/i18n/arClinicalCatalog.js';

export const ALLOWED_SCAN_MODES = [
  'auto',
  'product_label',
  'restaurant_menu',
  'dish_photo',
  'text_ingredients',
];

/**
 * Resolves normalized 'GREEN' | 'AMBER' | 'RED' status from masterFoodCatalog item keys.
 */
export function resolveCatalogTrafficLight(item = {}) {
  const direct = String(item?.trafficLight || '').toUpperCase();
  if (direct === 'GREEN' || direct === 'AMBER' || direct === 'RED') return direct;

  const color = String(item?.trafficColor || '').toLowerCase();
  if (color === 'green') return 'GREEN';
  if (color === 'red') return 'RED';
  if (color === 'amber' || color === 'yellow' || color === 'orange') return 'AMBER';

  const level = String(item?.trafficLevel || item?.defaultLevel || '').toUpperCase();
  if (level.startsWith('GREEN')) return 'GREEN';
  if (level.startsWith('RED')) return 'RED';
  return 'AMBER';
}

const GENERIC_MODIFIER_WORDS = new Set([
  'with', 'without', 'fresh', 'wild', 'organic', 'raw', 'boiled', 'steamed', 'grilled',
  'baked', 'roasted', 'cooked', 'cooled', 'fridge', 'hours', 'portion', 'high', 'small',
  'normal', 'cold', 'pressed', 'pure', 'whole', 'skin', 'free', 'extra', 'virgin',
  'max', 'daily', 'week', 'weeks', 'handful', 'brine', 'soaked', 'home', 'homemade',
  'fried', 'deep', 'sweet', 'commercial', 'flavored', 'large', 'lean', 'fatty', 'aged',
  'soaked', 'long', 'fermented', 'savory', 'natural', 'zero', 'plus', 'and', 'the',
  // Spanish modifiers
  'con', 'sin', 'fresco', 'fresca', 'frescos', 'salvaje', 'organico', 'ecologico',
  'crudo', 'hervido', 'cocido', 'asado', 'tostado', 'frio', 'puro', 'pura', 'entero',
  'virgen', 'extra', 'frito', 'dulce', 'comercial', 'natural', 'largo', 'fermentado',
  'para', 'del', 'las', 'los', 'una', 'uno', 'pero',
  // Arabic modifiers (after stripping leading ال and diacritics)
  'طازج', 'طازجه', 'بري', 'بريه', 'عضوي', 'عضويه', 'نيء', 'مسلوق', 'مسلوقه', 'مشوي',
  'مشويه', 'مطبوخ', 'مبرد', 'مقلي', 'مقليه', 'محمص', 'مملح', 'طبيعي', 'نقي', 'نقيه',
  'كامل', 'كامله', 'بكر', 'ممتاز', 'معصور', 'بارد', 'صافي', 'صافيه', 'حره', 'حر',
  'ساعه', 'اسبوعيا', 'يوميا', 'مره', 'حفنه', 'صغيره', 'كبيره', 'بدون', 'خالي', 'خاليه',
  'قليل', 'قليله', 'كثير', 'كثيره', 'تجاري', 'تجاريه', 'مصنع', 'مصنعه', 'محلى', 'محلاه',
]);

// Category heads that are too ambiguous alone (e.g. "oil" matches EVOO GREEN & Sunflower RED)
const AMBIGUOUS_HEAD_WORDS = new Set([
  'oil', 'oils', 'cheese', 'milk', 'bread', 'sugar', 'butter', 'flour', 'tea', 'coffee',
  'rice', 'meat', 'fish', 'beans', 'nuts', 'seeds', 'yogurt', 'chocolate', 'sauce', 'juice',
  'water', 'wine', 'beer', 'pasta', 'eggs', 'egg',
  'aceite', 'aceites', 'queso', 'leche', 'pan', 'azucar', 'mantequilla', 'harina', 'te',
  'cafe', 'arroz', 'carne', 'pescado', 'frijoles', 'frutos', 'semillas', 'yogur', 'salsa',
  'zumo', 'jugo', 'agua', 'vino', 'cerveza', 'huevos', 'huevo',
  'زيت', 'زيوت', 'جبن', 'جبنه', 'حليب', 'لبن', 'خبز', 'سكر', 'زبده', 'دقيق', 'شاي',
  'قهوه', 'ارز', 'لحم', 'سمك', 'فاصولياء', 'مكسرات', 'بذور', 'زبادي', 'شوكولاته', 'صلصه',
  'عصير', 'مياه', 'نبيذ', 'بيره', 'بيض', 'بياض', 'فواكه', 'خضار', 'خضروات',
]);

/**
 * Normalizes English, Spanish, and Arabic strings for deterministic matching.
 */
export function normalizeFoodToken(text = '') {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^a-z0-9\u0600-\u06FF\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripArabicDefiniteArticle(word) {
  if (/^[\u0600-\u06FF]+$/.test(word) && word.startsWith('ال') && word.length >= 4) {
    return word.slice(2);
  }
  return word;
}

function tokenizeNormalized(normStr) {
  if (!normStr) return [];
  return normStr
    .split(' ')
    .map((w) => stripArabicDefiniteArticle(w))
    .filter((w) => w.length >= 2);
}

function isSubsequenceMatch(needleTokens, haystackSet, haystackNormalized) {
  if (!needleTokens.length) return false;
  if (needleTokens.length >= 2) {
    // Check if phrase tokens appear in haystack
    return needleTokens.every((t) => haystackSet.has(t) || haystackNormalized.includes(t));
  }
  const single = needleTokens[0];
  if (single.length < 4) return false;
  return haystackSet.has(single);
}

function extractCandidatePhrases(rawLabel) {
  const str = String(rawLabel || '').trim();
  if (!str) return [];

  // Split by punctuation and conjunctions across EN / ES / AR
  const segments = str
    .replace(/\([^)]*\)/g, ' , ')
    .split(/[,/&–—+\-:]+|\b(?:and|or|with|con|sin|y|o)\b|\s+(?:و|أو|او|مع)\s+/i)
    .map((s) => normalizeFoodToken(s))
    .filter(Boolean);

  const phrases = [];
  for (const seg of segments) {
    const words = tokenizeNormalized(seg);
    const coreWords = words.filter((w) => !GENERIC_MODIFIER_WORDS.has(w) && w.length >= 3);
    if (!coreWords.length) continue;

    // 1. Full core phrase (higher specificity)
    if (coreWords.length >= 2) {
      phrases.push({ tokens: coreWords, weight: coreWords.length * 10 });
    }

    // 2. Adjacent bigrams inside coreWords (e.g. ["olive", "oil"], ["زيت", "الزيتون"])
    for (let i = 0; i < coreWords.length - 1; i++) {
      phrases.push({ tokens: [coreWords[i], coreWords[i + 1]], weight: 18 });
    }

    // 3. Single unambiguous food nouns
    for (const word of coreWords) {
      if (word.length >= 4 && !AMBIGUOUS_HEAD_WORDS.has(word)) {
        phrases.push({ tokens: [word], weight: word.length >= 6 ? 9 : 7 });
      }
    }
  }

  return phrases;
}

/**
 * Matches free text (EN / ES / AR) against the 116-item masterFoodCatalog.
 * Returns internal scored entries when keepScore is true.
 */
function scoreMatchesAgainstMasterCatalog(text = '', masterFoodCatalog = [], { limit = 20 } = {}) {
  const normQuery = normalizeFoodToken(text);
  if (!normQuery || !Array.isArray(masterFoodCatalog) || masterFoodCatalog.length === 0) {
    return [];
  }

  const queryTokens = tokenizeNormalized(normQuery);
  const queryTokenSet = new Set(queryTokens);
  // Also add stem without trailing 's'/'es' for simple English/Spanish plural matching
  for (const tok of queryTokens) {
    if (/^[a-z]{5,}$/.test(tok)) {
      if (tok.endsWith('es')) queryTokenSet.add(tok.slice(0, -2));
      if (tok.endsWith('s')) queryTokenSet.add(tok.slice(0, -1));
    }
  }
  const normalizedHaystackWords = Array.from(queryTokenSet).join(' ');

  const scored = [];
  for (const item of masterFoodCatalog) {
    if (!item || !item.nameEn) continue;
    const nameAr = translateFoodNameAr(item.nameEn);

    const exactMatch =
      normalizeFoodToken(item.nameEn) === normQuery ||
      normalizeFoodToken(item.nameEs) === normQuery ||
      normalizeFoodToken(nameAr) === normQuery;

    const candidates = [
      ...extractCandidatePhrases(item.nameEn),
      ...extractCandidatePhrases(item.nameEs),
      ...extractCandidatePhrases(nameAr),
    ];

    let bestScore = exactMatch ? 1000 : 0;
    for (const cand of candidates) {
      if (isSubsequenceMatch(cand.tokens, queryTokenSet, normalizedHaystackWords)) {
        if (cand.weight > bestScore) {
          bestScore = cand.weight;
        }
      }
    }

    if (bestScore > 0) {
      scored.push({
        id: item.id || item.nameEn,
        nameEn: item.nameEn,
        nameEs: item.nameEs || item.nameEn,
        nameAr,
        trafficLight: resolveCatalogTrafficLight(item),
        portionRuleEn: item.rationaleEn || item.portionRuleEn || '',
        fagronSubfamily: item.categoryFamily || item.fagronSubfamily || '',
        _score: bestScore,
      });
    }
  }

  scored.sort((a, b) => b._score - a._score);
  return scored.slice(0, limit);
}

/**
 * Matches free text (EN / ES / AR) against the 116-item masterFoodCatalog.
 * Returns top catalog items ranked by match specificity.
 */
export function matchTextAgainstMasterCatalog(text = '', masterFoodCatalog = [], { limit = 20 } = {}) {
  return scoreMatchesAgainstMasterCatalog(text, masterFoodCatalog, { limit }).map((entry) => {
    const clean = { ...entry };
    delete clean._score;
    return clean;
  });
}

const VALID_VERDICT_LEVELS = new Set(['GREEN', 'AMBER', 'RED']);

function resolveAuthoritativeStatus(itemName, masterFoodCatalog) {
  const scored = scoreMatchesAgainstMasterCatalog(itemName, masterFoodCatalog, { limit: 4 });
  if (!scored.length) return null;
  if (scored.length === 1) return scored[0].trafficLight;
  if (scored[0]._score >= 1000 || scored[0]._score >= scored[1]._score * 1.4) {
    return scored[0].trafficLight;
  }
  const distinctLights = new Set(scored.map((m) => m.trafficLight));
  if (distinctLights.size === 1) return scored[0].trafficLight;
  return null;
}

/**
 * Reconciles AI-returned foodBadges and nutritionVerdict items deterministically
 * against the patient's masterFoodCatalog to eliminate contradictions with Chapter 3.
 */
export function reconcileReplyWithCatalog(reply = {}, masterFoodCatalog = []) {
  const safeReply = {
    answer: String(reply?.answer || '').trim(),
    foodBadges: Array.isArray(reply?.foodBadges) ? reply.foodBadges.slice(0, 8) : [],
    suggestedGroceryItems: Array.isArray(reply?.suggestedGroceryItems)
      ? reply.suggestedGroceryItems.slice(0, 6).map(String).filter(Boolean)
      : [],
    suggestedChapter: reply?.suggestedChapter || null,
    chefShareText: reply?.chefShareText ? String(reply.chefShareText) : null,
    followUps: Array.isArray(reply?.followUps)
      ? reply.followUps.slice(0, 3).map(String).filter(Boolean)
      : [],
    nutritionVerdict: null,
  };

  safeReply.foodBadges = safeReply.foodBadges
    .filter((fb) => fb && fb.name)
    .map((fb) => {
      const authStatus = resolveAuthoritativeStatus(fb.name, masterFoodCatalog);
      const fallbackStatus = VALID_VERDICT_LEVELS.has(fb.status) ? fb.status : 'AMBER';
      return {
        name: String(fb.name).slice(0, 120),
        status: authStatus || fallbackStatus,
        note: fb.note ? String(fb.note).slice(0, 140) : '',
        verifiedFromCatalog: Boolean(authStatus),
      };
    });

  const rawVerdict = reply?.nutritionVerdict;
  if (rawVerdict && typeof rawVerdict === 'object') {
    const rawScore = Number(rawVerdict.suitabilityScore);
    const clampedScore = Number.isFinite(rawScore)
      ? Math.max(0, Math.min(100, Math.round(rawScore)))
      : 50;

    let cleanDetected = Array.isArray(rawVerdict.detectedItems)
      ? rawVerdict.detectedItems
          .filter((d) => d && d.name)
          .slice(0, 15)
          .map((d) => {
            const authStatus = resolveAuthoritativeStatus(d.name, masterFoodCatalog);
            const fallbackStatus = VALID_VERDICT_LEVELS.has(d.status) ? d.status : 'AMBER';
            return {
              name: String(d.name).slice(0, 140),
              status: authStatus || fallbackStatus,
              reason: d.reason ? String(d.reason).slice(0, 180) : '',
              orderTip: d.orderTip ? String(d.orderTip).slice(0, 160) : null,
              verifiedFromCatalog: Boolean(authStatus),
            };
          })
      : [];

    // Also try catalog matching directly on itemTitle for single-ingredient product queries
    let cleanVerdictLevel = VALID_VERDICT_LEVELS.has(rawVerdict.verdict) ? rawVerdict.verdict : null;
    if (!cleanVerdictLevel) {
      cleanVerdictLevel = clampedScore >= 70 ? 'GREEN' : clampedScore >= 40 ? 'AMBER' : 'RED';
    }

    if (cleanDetected.length === 1 && cleanDetected[0].verifiedFromCatalog) {
      cleanVerdictLevel = cleanDetected[0].status;
    }

    // Sort detected items GREEN -> AMBER -> RED for fast menu scanning
    const rankOrder = { GREEN: 0, AMBER: 1, RED: 2 };
    cleanDetected = cleanDetected.sort(
      (a, b) => (rankOrder[a.status] ?? 1) - (rankOrder[b.status] ?? 1)
    );

    const safeMode = ALLOWED_SCAN_MODES.includes(rawVerdict.mode)
      ? rawVerdict.mode
      : 'text_ingredients';

    safeReply.nutritionVerdict = {
      mode: safeMode,
      itemTitle: String(rawVerdict.itemTitle || '').slice(0, 160),
      verdict: cleanVerdictLevel,
      suitabilityScore: clampedScore,
      headline: String(rawVerdict.headline || '').slice(0, 200),
      flaggedTriggers: Array.isArray(rawVerdict.flaggedTriggers)
        ? rawVerdict.flaggedTriggers.slice(0, 8).map(String).filter(Boolean)
        : [],
      detectedItems: cleanDetected,
      plateOrderTip: rawVerdict.plateOrderTip ? String(rawVerdict.plateOrderTip).slice(0, 220) : null,
      timingNote: rawVerdict.timingNote ? String(rawVerdict.timingNote).slice(0, 200) : null,
      betterSwaps: Array.isArray(rawVerdict.betterSwaps)
        ? rawVerdict.betterSwaps.slice(0, 5).map(String).filter(Boolean)
        : [],
    };
  }

  return safeReply;
}
