/**
 * @fileoverview Cross-Provider AI Failover Router
 *
 * Wraps `generateWithResilientGemini` (primary) with transparent, zero-dependency
 * HTTP fallbacks to Groq (`GROQ_API_KEY`), OpenAI (`OPENAI_API_KEY`), and
 * Anthropic (`ANTHROPIC_API_KEY`) whenever all Gemini models are saturated or down.
 */

import { AI_TIER, generateWithResilientGemini } from './geminiModelRouter.js';

function extractTextFromParts(parts) {
  if (!Array.isArray(parts)) return '';
  return parts
    .map((p) => (typeof p === 'string' ? p : p?.text || ''))
    .filter(Boolean)
    .join('\n')
    .trim();
}

export function contentsToChatMessages(contents, systemInstruction = '') {
  const messages = [];
  const sysText =
    typeof systemInstruction === 'string'
      ? systemInstruction.trim()
      : extractTextFromParts(systemInstruction?.parts || []);

  if (sysText) {
    messages.push({ role: 'system', content: sysText });
  }

  if (typeof contents === 'string') {
    if (contents.trim()) messages.push({ role: 'user', content: contents.trim() });
    return messages;
  }

  if (Array.isArray(contents)) {
    for (const item of contents) {
      if (typeof item === 'string') {
        if (item.trim()) messages.push({ role: 'user', content: item.trim() });
        continue;
      }
      if (item && typeof item === 'object') {
        const role = item.role === 'model' || item.role === 'assistant' ? 'assistant' : 'user';
        const text =
          typeof item.content === 'string'
            ? item.content.trim()
            : typeof item.text === 'string'
              ? item.text.trim()
              : extractTextFromParts(item.parts || []);
        if (text) messages.push({ role, content: text });
      }
    }
  }
  return messages;
}

async function callOpenAiCompatibleProvider({
  provider,
  endpoint,
  apiKey,
  model,
  messages,
  temperature = 0.3,
  maxTokens = 1400,
  timeoutMs = 12000,
  fetchImpl = fetch,
}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const msg = errJson?.error?.message || `HTTP ${res.status}`;
      const err = new Error(`${provider} (${res.status}): ${msg}`);
      err.status = res.status;
      throw err;
    }
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content?.trim() || '';
    if (!text) {
      throw new Error(`${provider} returned empty content`);
    }
    return { text, modelUsed: model, providerUsed: provider };
  } finally {
    clearTimeout(timer);
  }
}

async function callAnthropicProvider({
  apiKey,
  model,
  messages,
  temperature = 0.3,
  maxTokens = 1400,
  timeoutMs = 12000,
  fetchImpl = fetch,
}) {
  const systemMsgs = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
  const chatMsgs = messages.filter((m) => m.role !== 'system');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        ...(systemMsgs ? { system: systemMsgs } : {}),
        messages: chatMsgs.length > 0 ? chatMsgs : [{ role: 'user', content: 'Hello' }],
        temperature,
        max_tokens: maxTokens,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const msg = errJson?.error?.message || `HTTP ${res.status}`;
      const err = new Error(`anthropic (${res.status}): ${msg}`);
      err.status = res.status;
      throw err;
    }
    const json = await res.json();
    const text = Array.isArray(json?.content)
      ? json.content.map((c) => c?.text || '').filter(Boolean).join('\n').trim()
      : '';
    if (!text) {
      throw new Error('anthropic returned empty content');
    }
    return { text, modelUsed: model, providerUsed: 'anthropic' };
  } finally {
    clearTimeout(timer);
  }
}

export async function generateWithMultiProviderFallback({
  tier = AI_TIER.FAST,
  contents,
  config = {},
  apiKey,
  preferredModels = [],
  perAttemptTimeoutMs = 11000,
  totalBudgetMs = 28000,
  hedgeDelayMs = 3500,
  maxHedgedAttempts = 3,
  geminiRunner = null,
  fetchImpl = fetch,
} = {}) {
  const startedAt = Date.now();
  const hasSecondaryProviders = Boolean(
    process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY
  );
  const geminiBudgetMs = hasSecondaryProviders
    ? Math.max(8000, Math.min(totalBudgetMs - 10000, 18000))
    : totalBudgetMs;

  const attemptedProviders = ['gemini'];
  let attemptedModels = [];
  let lastError = null;

  // 1. Primary provider: Resilient Gemini (with Hedged Racing)
  try {
    const runGemini = geminiRunner || generateWithResilientGemini;
    const gemRes = await runGemini({
      tier,
      contents,
      config,
      apiKey,
      preferredModels,
      perAttemptTimeoutMs,
      totalBudgetMs: geminiBudgetMs,
      hedgeDelayMs,
      maxHedgedAttempts,
    });
    if (gemRes?.text) {
      return {
        ...gemRes,
        providerUsed: 'gemini',
        fallbackProviderUsed: false,
        attemptedProviders,
      };
    }
  } catch (gemErr) {
    lastError = gemErr;
    if (Array.isArray(gemErr?.attemptedModels)) {
      attemptedModels = gemErr.attemptedModels;
    }
    console.warn(`[MultiProviderRouter] Gemini exhausted (${gemErr?.message || gemErr}). Checking secondary providers...`);
  }

  // 2. Secondary providers (only those configured in environment)
  const messages = contentsToChatMessages(contents, config?.systemInstruction);
  const temperature = config?.temperature ?? 0.3;
  const maxTokens = config?.maxOutputTokens ?? 1400;

  const secondaryChain = [];
  if (process.env.GROQ_API_KEY) {
    secondaryChain.push({
      provider: 'groq',
      run: (timeoutMs) =>
        callOpenAiCompatibleProvider({
          provider: 'groq',
          endpoint: 'https://api.groq.com/openai/v1/chat/completions',
          apiKey: process.env.GROQ_API_KEY,
          model: process.env.GROQ_FALLBACK_MODEL || 'llama-3.3-70b-versatile',
          messages,
          temperature,
          maxTokens,
          timeoutMs,
          fetchImpl,
        }),
    });
  }
  if (process.env.OPENAI_API_KEY) {
    secondaryChain.push({
      provider: 'openai',
      run: (timeoutMs) =>
        callOpenAiCompatibleProvider({
          provider: 'openai',
          endpoint: 'https://api.openai.com/v1/chat/completions',
          apiKey: process.env.OPENAI_API_KEY,
          model: process.env.OPENAI_FALLBACK_MODEL || 'gpt-4.1-mini',
          messages,
          temperature,
          maxTokens,
          timeoutMs,
          fetchImpl,
        }),
    });
  }
  if (process.env.ANTHROPIC_API_KEY) {
    secondaryChain.push({
      provider: 'anthropic',
      run: (timeoutMs) =>
        callAnthropicProvider({
          apiKey: process.env.ANTHROPIC_API_KEY,
          model: process.env.ANTHROPIC_FALLBACK_MODEL || 'claude-haiku-4-5',
          messages,
          temperature,
          maxTokens,
          timeoutMs,
          fetchImpl,
        }),
    });
  }

  for (const candidate of secondaryChain) {
    const remainingMs = Math.max(0, totalBudgetMs - (Date.now() - startedAt));
    if (remainingMs < 2500) break;
    const timeoutMs = Math.min(12000, remainingMs);
    attemptedProviders.push(candidate.provider);
    try {
      const secRes = await candidate.run(timeoutMs);
      if (secRes?.text) {
        return {
          text: secRes.text,
          modelUsed: secRes.modelUsed,
          providerUsed: secRes.providerUsed,
          durationMs: Date.now() - startedAt,
          attemptedModels: [...attemptedModels, `${secRes.providerUsed}:${secRes.modelUsed}`],
          attemptedProviders,
          fallbackProviderUsed: true,
        };
      }
    } catch (secErr) {
      lastError = secErr;
      console.warn(`[MultiProviderRouter] Secondary provider "${candidate.provider}" failed: ${secErr?.message || secErr}`);
    }
  }

  const finalError = lastError || new Error('All configured AI providers failed');
  finalError.attemptedModels = attemptedModels;
  finalError.attemptedProviders = attemptedProviders;
  throw finalError;
}
