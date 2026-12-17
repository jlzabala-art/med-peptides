/**
 * @fileoverview Atlas Resilient Gemini Model Router & Auto-Fallback Engine
 *
 * Protects the entire platform against Google Gemini model deprecations,
 * regional availability shifts, rate limits (429/503), hanging requests,
 * and SDK/REST changes.
 *
 * Architecture (Golden Rule #2 compliant):
 *  - Layer 1: In-Memory Circuit Breaker & Health Registry (0ms overhead).
 *             Memorizes which model is currently healthy and quarantines
 *             deprecated (404), rate-limited (429/503), or timed-out models.
 *  - Layer 2: Environment Variable Overrides (`GEMINI_PRIMARY_MODEL`,
 *             `GEMINI_MODEL_FAST`, `GEMINI_MODEL_REASONING`, `GEMINI_MODEL_LITE`).
 *  - Layer 3: Firestore Dynamic Configuration (`_config/ai_models`) cached in
 *             RAM for 30 minutes so models can be hot-swapped without redeploying.
 *  - Layer 4: Live Model Discovery (`GET /v1beta/models`, cached 6h) to filter out
 *             retired versions automatically and append newly released stable models.
 *  - Layer 5: Multi-Model Waterfall + Rolling Google Aliases (`gemini-flash-latest`,
 *             `gemini-pro-latest`, `gemini-flash-lite-latest`) + per-attempt timeout
 *             & total time budget + direct REST API fallback.
 */

import { GoogleGenAI } from '@google/genai';

export const AI_TIER = {
  FAST: 'fast',
  REASONING: 'reasoning',
  VISION: 'vision',
  LITE: 'lite'
};

/**
 * Default ordered waterfall per semantic tier.
 * Prioritizes active, lower-congestion models and includes Google's official
 * rolling `-latest` aliases so numbered version retirements never break production.
 */
const DEFAULT_TIER_WATERFALLS = {
  [AI_TIER.FAST]: [
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-flash-lite-latest',
    'gemini-3.5-flash',
    'gemini-3.6-flash',
    'gemini-3.7-flash',
    'gemini-3.8-flash',
    'gemini-flash-latest'
  ],
  [AI_TIER.REASONING]: [
    'gemini-3.5-flash',
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-3.6-flash',
    'gemini-3.7-flash',
    'gemini-3.8-flash',
    'gemini-flash-latest',
    'gemini-pro-latest'
  ],
  [AI_TIER.VISION]: [
    'gemini-3.5-flash',
    'gemini-3.6-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.7-flash',
    'gemini-flash-latest',
    'gemini-3.1-flash-lite'
  ],
  [AI_TIER.LITE]: [
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-flash-lite-latest',
    'gemini-3.5-flash',
    'gemini-flash-latest'
  ]
};

// ── Layer 1: In-Memory Circuit Breaker & Dynamic Config Cache ───────────────
const MODEL_HEALTH_MAP = new Map(); // modelName -> { unhealthyUntil: number, reason: string, code: string }
const LAST_WORKING_MODEL_BY_TIER = new Map(); // tier -> modelName

let cachedFirestoreConfig = null;
let cachedFirestoreConfigAt = 0;
const FIRESTORE_CONFIG_TTL_MS = 15 * 60 * 1000; // 15 minutes (shared health + config TTL)
let lastHealthPersistAt = 0;
const HEALTH_PERSIST_MIN_INTERVAL_MS = 30 * 1000; // Throttle Firestore writes to max 1 per 30s

let cachedDiscoveredModels = null; // Set<string> | null
let cachedDiscoveredAt = 0;
const DISCOVERY_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const DISCOVERY_TIMEOUT_MS = 3500;

const DEPRECATION_QUARANTINE_MS = 60 * 60 * 1000; // 1 hour quarantine for 404 / retired models
const QUOTA_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes cooldown for 429 quota exhaustion
const CAPACITY_COOLDOWN_MS = 90 * 1000; // 90 seconds cooldown for 503 overload / timeout

const DEFAULT_PER_ATTEMPT_TIMEOUT_MS = 25 * 1000;
const DEFAULT_TOTAL_BUDGET_MS = 54 * 1000;

/**
 * Invalidates the in-memory AI model configuration, live discovery, and circuit breaker cache.
 * Exposed per Golden Rule #2 so Admin Panel updates apply immediately.
 */
export function invalidateAiModelConfigCache() {
  cachedFirestoreConfig = null;
  cachedFirestoreConfigAt = 0;
  cachedDiscoveredModels = null;
  cachedDiscoveredAt = 0;
  MODEL_HEALTH_MAP.clear();
  LAST_WORKING_MODEL_BY_TIER.clear();
}

/**
 * Loads optional hot-swappable model configuration from Firestore `_config/ai_models`.
 * Non-blocking and safe if Firestore Admin is not initialized in the current context.
 */
async function getDynamicFirestoreModelConfig() {
  if (typeof window !== 'undefined') {
    return null;
  }
  const now = Date.now();
  if (cachedFirestoreConfig && now - cachedFirestoreConfigAt < FIRESTORE_CONFIG_TTL_MS) {
    return cachedFirestoreConfig;
  }

  try {
    const { adminDb } = await import(/* webpackIgnore: true */ '@/lib/firebaseAdmin');
    if (!adminDb) return null;
    const [configSnap, healthSnap] = await Promise.all([
      adminDb.collection('_config').doc('ai_models').get(),
      adminDb.collection('_config').doc('ai_models_health').get().catch(() => null),
    ]);
    cachedFirestoreConfig = configSnap.exists ? (configSnap.data() || {}) : {};
    cachedFirestoreConfigAt = now;

    // Hydrate cross-instance circuit breaker & last known healthy model per tier
    if (healthSnap && healthSnap.exists) {
      const healthData = healthSnap.data() || {};
      const lastWorking = healthData.lastWorkingByTier || {};
      for (const [t, model] of Object.entries(lastWorking)) {
        if (model && !LAST_WORKING_MODEL_BY_TIER.has(t)) {
          LAST_WORKING_MODEL_BY_TIER.set(t, String(model));
        }
      }
      const quarantined = healthData.quarantinedModels || {};
      for (const [model, info] of Object.entries(quarantined)) {
        const until = Number(info?.unhealthyUntil || 0);
        if (until > now && !MODEL_HEALTH_MAP.has(model)) {
          MODEL_HEALTH_MAP.set(model, {
            unhealthyUntil: until,
            reason: String(info?.reason || ''),
            code: String(info?.code || 'REMOTE_QUARANTINE'),
          });
        }
      }
    }
    return cachedFirestoreConfig;
  } catch {
    cachedFirestoreConfig = {};
    cachedFirestoreConfigAt = now;
    return null;
  }
}

/**
 * Fire-and-forget persistence of healthy/quarantined models to `_config/ai_models_health`
 * so new Cloud Run instances inherit the circuit breaker immediately on cold start.
 */
function persistRouterHealthToFirestore() {
  if (typeof window !== 'undefined') return;
  const now = Date.now();
  if (now - lastHealthPersistAt < HEALTH_PERSIST_MIN_INTERVAL_MS) return;
  lastHealthPersistAt = now;

  import(/* webpackIgnore: true */ '@/lib/firebaseAdmin')
    .then(({ adminDb }) => {
      if (!adminDb) return;
      const activeQuarantine = {};
      for (const [model, info] of MODEL_HEALTH_MAP.entries()) {
        if (info.unhealthyUntil > now) {
          activeQuarantine[model] = {
            unhealthyUntil: info.unhealthyUntil,
            code: info.code || 'UNKNOWN',
            reason: info.reason || '',
          };
        }
      }
      return adminDb.collection('_config').doc('ai_models_health').set(
        {
          lastWorkingByTier: Object.fromEntries(LAST_WORKING_MODEL_BY_TIER.entries()),
          quarantinedModels: activeQuarantine,
          updatedAt: new Date(now).toISOString(),
        },
        { merge: true }
      );
    })
    .catch(() => {
      // Non-blocking: ignore in local/test environments without Admin credentials
    });
}

/**
 * Discovers live `generateContent`-capable Gemini models from Google's Models API.
 * Cached for 6 hours. Non-fatal: returns null if offline or timed out so static
 * waterfalls and rolling `-latest` aliases continue working seamlessly.
 */
async function discoverLiveGeminiModels(apiKey) {
  if (!apiKey || typeof fetch !== 'function') return null;
  const now = Date.now();
  if (cachedDiscoveredModels && now - cachedDiscoveredAt < DISCOVERY_TTL_MS) {
    return cachedDiscoveredModels;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DISCOVERY_TIMEOUT_MS);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(apiKey)}`,
        { signal: controller.signal }
      );
      if (!res.ok) return cachedDiscoveredModels;
      const json = await res.json();
      const liveSet = new Set(
        (json?.models || [])
          .filter((m) => Array.isArray(m?.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
          .map((m) => String(m?.name || '').replace(/^models\//, '').trim())
          .filter((n) => n.startsWith('gemini-') && !/tts|image|transcribe|computer-use|robotics|omni/i.test(n))
      );
      if (liveSet.size > 0) {
        cachedDiscoveredModels = liveSet;
        cachedDiscoveredAt = now;
      }
      return cachedDiscoveredModels;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return cachedDiscoveredModels;
  }
}

/**
 * Classifies a Gemini error for circuit-breaker quarantine and upstream diagnostics.
 */
function classifyGeminiError(error) {
  const msg = String(error?.message || error || '');
  const status = Number(error?.status || error?.code || 0);

  if (error?.name === 'TimeoutError' || error?.code === 'AI_TIMEOUT' || /timed out|timeout|aborted/i.test(msg)) {
    return { code: 'TIMEOUT', durationMs: CAPACITY_COOLDOWN_MS, retryable: true, skipRest: false };
  }
  if (
    status === 404 ||
    /404|NOT_FOUND|not found|not supported|deprecated|retired|no longer available|does not exist|invalid model/i.test(msg)
  ) {
    return { code: 'DEPRECATED_OR_NOT_FOUND', durationMs: DEPRECATION_QUARANTINE_MS, retryable: false, skipRest: true };
  }
  if (status === 429 || /429|RESOURCE_EXHAUSTED|ResourceExhausted|quota|rate limit/i.test(msg)) {
    return { code: 'QUOTA_EXHAUSTED', durationMs: QUOTA_COOLDOWN_MS, retryable: true, skipRest: true };
  }
  if (status === 503 || status === 502 || status === 504 || /503|UNAVAILABLE|high demand|overloaded|spikes in demand/i.test(msg)) {
    return { code: 'CAPACITY_UNAVAILABLE', durationMs: CAPACITY_COOLDOWN_MS, retryable: true, skipRest: false };
  }
  return { code: 'UNKNOWN', durationMs: 30 * 1000, retryable: false, skipRest: false };
}

/**
 * Checks whether a model is currently healthy according to the circuit breaker.
 */
function isModelHealthy(modelName) {
  const entry = MODEL_HEALTH_MAP.get(modelName);
  if (!entry) return true;
  if (Date.now() >= entry.unhealthyUntil) {
    MODEL_HEALTH_MAP.delete(modelName);
    return true;
  }
  return false;
}

/**
 * Records a model failure and places it in quarantine (404/deprecated) or cooldown (429/503/timeout).
 */
function markModelFailure(modelName, error) {
  const msg = String(error?.message || error || '');
  const classification = classifyGeminiError(error);

  MODEL_HEALTH_MAP.set(modelName, {
    unhealthyUntil: Date.now() + classification.durationMs,
    reason: msg.slice(0, 180),
    code: classification.code
  });
  if (
    classification.code === 'DEPRECATED_OR_NOT_FOUND' ||
    classification.code === 'QUOTA_EXHAUSTED' ||
    classification.code === 'CAPACITY_UNAVAILABLE' ||
    classification.code === 'TIMEOUT'
  ) {
    persistRouterHealthToFirestore();
  }
  return classification;
}

/**
 * Runs a promise with a strict upper-bound timeout so a congested model cannot
 * block the waterfall until the hosting proxy times out.
 */
function runWithTimeout(promiseFactory, timeoutMs, label) {
  if (!timeoutMs || timeoutMs <= 0) {
    return promiseFactory();
  }
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`${label} timed out after ${timeoutMs}ms`);
      err.name = 'TimeoutError';
      err.code = 'AI_TIMEOUT';
      reject(err);
    }, timeoutMs);
  });

  return Promise.race([
    Promise.resolve().then(promiseFactory),
    timeoutPromise
  ]).finally(() => clearTimeout(timer));
}

/**
 * Resolves the ordered list of candidate models to try for a given tier.
 * Automatically filters retired models via live discovery when available and
 * appends newly discovered stable flash/lite models as future-proof tail fallbacks.
 */
export async function resolveCandidateModels({
  tier = AI_TIER.FAST,
  preferredModels = [],
  apiKey = null
} = {}) {
  const normalizedTier = DEFAULT_TIER_WATERFALLS[tier] ? tier : AI_TIER.FAST;
  const resolvedKey = apiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY || '';

  const [fsConfig, liveModels] = await Promise.all([
    getDynamicFirestoreModelConfig(),
    discoverLiveGeminiModels(resolvedKey)
  ]);

  const envPrimary =
    process.env.GEMINI_PRIMARY_MODEL ||
    (normalizedTier === AI_TIER.REASONING
      ? process.env.GEMINI_MODEL_REASONING
      : normalizedTier === AI_TIER.LITE
        ? process.env.GEMINI_MODEL_LITE
        : process.env.GEMINI_MODEL_FAST);

  const fsPrimary =
    fsConfig?.primaryModel ||
    (normalizedTier === AI_TIER.REASONING
      ? fsConfig?.reasoningModel
      : normalizedTier === AI_TIER.LITE
        ? fsConfig?.liteModel
        : fsConfig?.fastModel);

  const fsWaterfall = Array.isArray(fsConfig?.waterfalls?.[normalizedTier])
    ? fsConfig.waterfalls[normalizedTier]
    : [];

  const lastWorking = LAST_WORKING_MODEL_BY_TIER.get(normalizedTier);

  // Merge candidates in priority order without duplicates
  const rawList = [
    ...(fsPrimary ? [fsPrimary] : []),
    ...(envPrimary ? [envPrimary] : []),
    ...(lastWorking ? [lastWorking] : []),
    ...(Array.isArray(preferredModels) ? preferredModels : []),
    ...fsWaterfall,
    ...(DEFAULT_TIER_WATERFALLS[normalizedTier] || DEFAULT_TIER_WATERFALLS[AI_TIER.FAST])
  ]
    .map((m) => String(m || '').trim())
    .filter(Boolean);

  // Append newly released stable flash/lite models discovered from Google's API
  // so future Gemini major versions (e.g. 4.x / 5.x) work without a redeploy.
  if (liveModels && liveModels.size > 0) {
    const discoveredExtras = Array.from(liveModels)
      .filter((m) => !rawList.includes(m))
      .filter((m) =>
        normalizedTier === AI_TIER.LITE
          ? /flash-lite/i.test(m)
          : /flash(?!.*preview)|-latest$/i.test(m)
      )
      .sort()
      .reverse();
    rawList.push(...discoveredExtras.slice(0, 4));
  }

  let uniqueModels = Array.from(new Set(rawList));

  // If live discovery succeeded, drop models that Google no longer lists
  // (keeping rolling `-latest` aliases and explicitly configured overrides safe).
  if (liveModels && liveModels.size > 0) {
    const explicitOverrides = new Set([fsPrimary, envPrimary].filter(Boolean));
    const filtered = uniqueModels.filter(
      (m) => liveModels.has(m) || m.endsWith('-latest') || explicitOverrides.has(m)
    );
    if (filtered.length > 0) {
      uniqueModels = filtered;
    }
  }

  // Place healthy models first, unhealthy models at the end as last-resort
  const healthy = uniqueModels.filter(isModelHealthy);
  const unhealthy = uniqueModels.filter((m) => !isModelHealthy(m));

  return [...healthy, ...unhealthy];
}

/**
 * Normalizes `contents` into a format accepted by the REST v1beta fallback endpoint.
 */
function normalizeContentsForRest(contents) {
  if (typeof contents === 'string') {
    return [{ role: 'user', parts: [{ text: contents }] }];
  }
  if (Array.isArray(contents)) {
    const first = contents[0];
    if (first && typeof first === 'object' && Array.isArray(first.parts)) {
      return contents;
    }
    const parts = contents.map((item) => {
      if (typeof item === 'string') return { text: item };
      return item;
    });
    return [{ role: 'user', parts }];
  }
  if (contents && typeof contents === 'object' && Array.isArray(contents.parts)) {
    return [contents];
  }
  return [{ role: 'user', parts: [{ text: String(contents || '') }] }];
}

/**
 * Executes staggered hedged requests across the top `maxHedgedAttempts` candidates:
 * launches #1 at t=0, #2 at t=hedgeDelayMs if #1 hasn't finished, and #3 at 2*hedgeDelayMs.
 * On any immediate error, advances to the next candidate without waiting for the hedge timer.
 * Whichever candidate resolves first with non-empty text wins immediately.
 */
export function runHedgedWaterfall({
  candidates = [],
  invokeModel,
  hedgeDelayMs = 3500,
  perAttemptTimeoutMs = 12000,
  totalBudgetMs = 28000,
  maxHedgedAttempts = 3,
  onAttemptFailure = null,
} = {}) {
  const startedAt = Date.now();
  const hedgedSlice = candidates.slice(0, Math.min(Math.max(1, maxHedgedAttempts), candidates.length));
  const attemptedModels = [];
  if (hedgedSlice.length === 0) {
    return Promise.resolve({ winner: null, attemptedModels, lastError: null });
  }

  const minSliceMs = Math.min(2000, Math.max(50, perAttemptTimeoutMs));

  return new Promise((resolve) => {
    let nextIdx = 0;
    let activeCount = 0;
    let settled = false;
    let lastError = null;
    let pendingTimer = null;

    const finishIfDone = () => {
      if (!settled && activeCount === 0 && nextIdx >= hedgedSlice.length) {
        settled = true;
        if (pendingTimer) clearTimeout(pendingTimer);
        resolve({ winner: null, attemptedModels, lastError });
      }
    };

    const launchNext = () => {
      if (settled || nextIdx >= hedgedSlice.length) {
        finishIfDone();
        return;
      }
      const remainingMs = Math.max(0, totalBudgetMs - (Date.now() - startedAt));
      if (attemptedModels.length > 0 && remainingMs < minSliceMs) {
        nextIdx = hedgedSlice.length;
        finishIfDone();
        return;
      }

      const idx = nextIdx;
      nextIdx += 1;
      const modelName = hedgedSlice[idx];
      attemptedModels.push(modelName);
      activeCount += 1;

      if (pendingTimer) {
        clearTimeout(pendingTimer);
        pendingTimer = null;
      }
      if (idx + 1 < hedgedSlice.length && hedgeDelayMs > 0) {
        pendingTimer = setTimeout(() => {
          pendingTimer = null;
          if (!settled) launchNext();
        }, hedgeDelayMs);
      }

      const attemptTimeoutMs = Math.min(perAttemptTimeoutMs, Math.max(50, remainingMs));
      Promise.resolve()
        .then(() =>
          runWithTimeout(
            () => invokeModel(modelName),
            attemptTimeoutMs,
            `Gemini SDK (${modelName})`
          )
        )
        .then((res) => {
          activeCount -= 1;
          if (settled) return;
          if (res?.text) {
            settled = true;
            if (pendingTimer) clearTimeout(pendingTimer);
            resolve({
              winner: { ...res, modelName, winnerIndex: idx },
              attemptedModels,
              lastError,
            });
            return;
          }
          if (nextIdx < hedgedSlice.length) {
            if (pendingTimer) clearTimeout(pendingTimer);
            launchNext();
          } else {
            finishIfDone();
          }
        })
        .catch((err) => {
          activeCount -= 1;
          lastError = err;
          onAttemptFailure?.(modelName, err);
          if (settled) return;
          if (nextIdx < hedgedSlice.length) {
            if (pendingTimer) clearTimeout(pendingTimer);
            launchNext();
          } else {
            finishIfDone();
          }
        });
    };

    launchNext();
  });
}

/**
 * Executes a Gemini generation request with automatic multi-model waterfall fallback,
 * staggered hedged racing for interactive tiers, strict per-attempt timeouts, total time budget,
 * live model discovery, circuit-breaker health tracking, and direct REST v1beta backup.
 *
 * Drop-in replacement for `ai.models.generateContent({ model, contents, config })`.
 */
export async function generateWithResilientGemini({
  tier = AI_TIER.FAST,
  contents,
  config = {},
  apiKey,
  aiClient,
  preferredModels = [],
  perAttemptTimeoutMs = DEFAULT_PER_ATTEMPT_TIMEOUT_MS,
  totalBudgetMs = DEFAULT_TOTAL_BUDGET_MS,
  hedgeDelayMs = tier === AI_TIER.FAST || tier === AI_TIER.LITE ? 3500 : 0,
  maxHedgedAttempts = 3,
} = {}) {
  const startedAt = Date.now();
  const resolvedKey =
    apiKey ||
    process.env.GEMINI_API_KEY ||
    process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY;

  if (!resolvedKey && !aiClient) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const ai = aiClient || new GoogleGenAI({ apiKey: resolvedKey });
  const candidates = await resolveCandidateModels({ tier, preferredModels, apiKey: resolvedKey });
  const attemptedModels = [];
  const skipRestForModel = new Set();
  let lastError = null;

  const getRemainingBudgetMs = () => Math.max(0, totalBudgetMs - (Date.now() - startedAt));
  const effectiveAttemptTimeoutMs =
    (tier === AI_TIER.FAST || tier === AI_TIER.LITE) && perAttemptTimeoutMs === DEFAULT_PER_ATTEMPT_TIMEOUT_MS
      ? 12000
      : perAttemptTimeoutMs;
  const minSliceMs = Math.min(3500, Math.max(50, effectiveAttemptTimeoutMs));

  const invokeCandidate = async (modelName) => {
    const response = await ai.models.generateContent({
      model: modelName,
      contents,
      config,
    });
    const extractedText =
      response?.text ||
      response?.candidates?.[0]?.content?.parts?.[0]?.text ||
      '';
    return { response, text: extractedText };
  };

  let sequentialStartIndex = 0;

  // 1a. Interactive staggered Hedged Racing across top candidates
  if (hedgeDelayMs > 0 && candidates.length > 1) {
    const hedgeResult = await runHedgedWaterfall({
      candidates,
      invokeModel: invokeCandidate,
      hedgeDelayMs,
      perAttemptTimeoutMs: effectiveAttemptTimeoutMs,
      totalBudgetMs,
      maxHedgedAttempts,
      onAttemptFailure: (modelName, sdkErr) => {
        const classification = markModelFailure(modelName, sdkErr);
        if (classification.skipRest) {
          skipRestForModel.add(modelName);
        }
        console.warn(
          `[GeminiModelRouter] Hedged model "${modelName}" failed [${classification.code}] (${sdkErr?.message || sdkErr}).`
        );
      },
    });
    attemptedModels.push(...hedgeResult.attemptedModels);
    if (hedgeResult.lastError) lastError = hedgeResult.lastError;
    if (hedgeResult.winner?.text) {
      const { modelName, text, response, winnerIndex } = hedgeResult.winner;
      const changed = LAST_WORKING_MODEL_BY_TIER.get(tier) !== modelName;
      LAST_WORKING_MODEL_BY_TIER.set(tier, modelName);
      if (changed) persistRouterHealthToFirestore();
      return {
        text,
        modelUsed: modelName,
        durationMs: Date.now() - startedAt,
        hedgedFallback: winnerIndex > 0,
        response: {
          ...response,
          text,
          modelUsed: modelName,
        },
        attemptedModels,
      };
    }
    sequentialStartIndex = Math.min(maxHedgedAttempts, candidates.length);
  }

  // 1b. Sequential tail fallback across remaining candidates
  for (const modelName of candidates.slice(sequentialStartIndex)) {
    const remainingMs = getRemainingBudgetMs();
    if (attemptedModels.length > 0 && remainingMs < minSliceMs) {
      console.warn(`[GeminiModelRouter] Total time budget (${totalBudgetMs}ms) reached after ${attemptedModels.length} attempts.`);
      break;
    }

    const attemptTimeoutMs = Math.min(effectiveAttemptTimeoutMs, remainingMs);
    attemptedModels.push(modelName);
    try {
      const { response, text: extractedText } = await runWithTimeout(
        () => invokeCandidate(modelName),
        attemptTimeoutMs,
        `Gemini SDK (${modelName})`
      );

      if (extractedText) {
        const changed = LAST_WORKING_MODEL_BY_TIER.get(tier) !== modelName;
        LAST_WORKING_MODEL_BY_TIER.set(tier, modelName);
        if (changed) persistRouterHealthToFirestore();
        return {
          text: extractedText,
          modelUsed: modelName,
          durationMs: Date.now() - startedAt,
          response: {
            ...response,
            text: extractedText,
            modelUsed: modelName
          },
          attemptedModels
        };
      }
    } catch (sdkErr) {
      lastError = sdkErr;
      const classification = markModelFailure(modelName, sdkErr);
      if (classification.skipRest) {
        skipRestForModel.add(modelName);
      }
      console.warn(
        `[GeminiModelRouter] Model "${modelName}" failed [${classification.code}] (${sdkErr?.message || sdkErr}). Automatic fallback to next candidate...`
      );
    }
  }

  // 2. Secondary path: Direct Google Generative Language REST API fallback
  // Only for models that did not fail with 404/429 and only while budget remains.
  if (resolvedKey && getRemainingBudgetMs() >= minSliceMs) {
    const restFallbackModels = candidates
      .filter((m) => !skipRestForModel.has(m))
      .slice(0, 3);

    for (const restModel of restFallbackModels) {
      const remainingMs = getRemainingBudgetMs();
      if (remainingMs < minSliceMs) break;

      const restTag = `rest:${restModel}`;
      if (!attemptedModels.includes(restTag)) {
        attemptedModels.push(restTag);
      }

      const controller = new AbortController();
      const attemptTimeoutMs = Math.min(perAttemptTimeoutMs, remainingMs);
      const timer = setTimeout(() => controller.abort(), attemptTimeoutMs);

      try {
        const restBody = {
          contents: normalizeContentsForRest(contents),
          generationConfig: {
            ...(config.temperature !== undefined ? { temperature: config.temperature } : {}),
            ...(config.maxOutputTokens !== undefined ? { maxOutputTokens: config.maxOutputTokens } : {}),
            ...(config.responseMimeType ? { responseMimeType: config.responseMimeType } : {}),
            ...(config.responseSchema ? { responseSchema: config.responseSchema } : {})
          }
        };

        if (config.systemInstruction) {
          restBody.systemInstruction =
            typeof config.systemInstruction === 'string'
              ? { parts: [{ text: config.systemInstruction }] }
              : config.systemInstruction;
        }

        const restRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${restModel}:generateContent?key=${encodeURIComponent(resolvedKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(restBody),
            signal: controller.signal
          }
        );

        if (restRes.ok) {
          const restJson = await restRes.json();
          const restText = restJson?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (restText) {
            LAST_WORKING_MODEL_BY_TIER.set(tier, restModel);
            return {
              text: restText,
              modelUsed: restModel,
              durationMs: Date.now() - startedAt,
              response: {
                ...restJson,
                text: restText,
                modelUsed: restModel
              },
              attemptedModels
            };
          }
        } else {
          const errJson = await restRes.json().catch(() => ({}));
          const errMsg = errJson?.error?.message || `HTTP ${restRes.status}`;
          const restErr = new Error(`REST ${restModel} (${restRes.status}): ${errMsg}`);
          restErr.status = restRes.status;
          lastError = restErr;
          markModelFailure(restModel, restErr);
          console.warn(`[GeminiModelRouter] REST fallback "${restModel}" failed (${restRes.status}): ${errMsg}`);
        }
      } catch (restErr) {
        lastError = restErr;
        markModelFailure(restModel, restErr);
        console.warn(`[GeminiModelRouter] REST fallback "${restModel}" exception: ${restErr?.message || restErr}`);
      } finally {
        clearTimeout(timer);
      }
    }
  }

  const finalError =
    lastError ||
    new Error(`All Gemini candidate models failed (${attemptedModels.join(', ')})`);
  finalError.attemptedModels = attemptedModels;
  finalError.durationMs = Date.now() - startedAt;
  throw finalError;
}

/**
 * Returns a live diagnostic snapshot of the AI Model Router health & active waterfalls.
 */
export async function getGeminiRouterHealthSnapshot() {
  const fastCandidates = await resolveCandidateModels({ tier: AI_TIER.FAST });
  const reasoningCandidates = await resolveCandidateModels({ tier: AI_TIER.REASONING });
  const liteCandidates = await resolveCandidateModels({ tier: AI_TIER.LITE });

  const quarantined = {};
  for (const [model, info] of MODEL_HEALTH_MAP.entries()) {
    if (Date.now() < info.unhealthyUntil) {
      quarantined[model] = {
        unhealthyUntil: new Date(info.unhealthyUntil).toISOString(),
        code: info.code || 'UNKNOWN',
        reason: info.reason
      };
    }
  }

  return {
    lastWorkingByTier: Object.fromEntries(LAST_WORKING_MODEL_BY_TIER.entries()),
    discoveredModelCount: cachedDiscoveredModels ? cachedDiscoveredModels.size : 0,
    activeCandidates: {
      [AI_TIER.FAST]: fastCandidates,
      [AI_TIER.REASONING]: reasoningCandidates,
      [AI_TIER.LITE]: liteCandidates
    },
    quarantinedModels: quarantined
  };
}
