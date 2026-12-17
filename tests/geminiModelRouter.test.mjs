import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { runHedgedWaterfall } from '../src/lib/ai/geminiModelRouter.js';
import { generateWithMultiProviderFallback } from '../src/lib/ai/multiProviderRouter.js';

const ROOT = process.cwd();

test('runHedgedWaterfall races fast candidate #2 when candidate #1 hangs', async () => {
  const t0 = Date.now();
  const res = await runHedgedWaterfall({
    candidates: ['slow-model', 'fast-lite-model', 'backup-model'],
    hedgeDelayMs: 60,
    perAttemptTimeoutMs: 1000,
    totalBudgetMs: 1500,
    maxHedgedAttempts: 3,
    invokeModel: async (model) => {
      if (model === 'slow-model') {
        await new Promise((r) => setTimeout(r, 450));
        return { text: 'late response' };
      }
      if (model === 'fast-lite-model') {
        await new Promise((r) => setTimeout(r, 15));
        return { text: 'fast lite answer' };
      }
      return { text: 'backup' };
    },
  });
  const elapsed = Date.now() - t0;
  assert.equal(res.winner?.modelName, 'fast-lite-model');
  assert.equal(res.winner?.text, 'fast lite answer');
  assert.equal(res.winner?.winnerIndex, 1);
  assert.ok(elapsed < 280, `Expected <280ms hedged completion, got ${elapsed}ms`);
});

test('runHedgedWaterfall advances immediately on 503 error without waiting hedgeDelayMs', async () => {
  const t0 = Date.now();
  const res = await runHedgedWaterfall({
    candidates: ['saturated-model', 'healthy-model'],
    hedgeDelayMs: 500,
    perAttemptTimeoutMs: 1000,
    totalBudgetMs: 1500,
    maxHedgedAttempts: 2,
    invokeModel: async (model) => {
      if (model === 'saturated-model') {
        const err = new Error('503 UNAVAILABLE');
        err.status = 503;
        throw err;
      }
      return { text: 'healthy answer' };
    },
  });
  const elapsed = Date.now() - t0;
  assert.equal(res.winner?.modelName, 'healthy-model');
  assert.equal(res.winner?.text, 'healthy answer');
  assert.ok(elapsed < 250, `Expected immediate failover <250ms, got ${elapsed}ms`);
});

test('generateWithMultiProviderFallback transparently fails over to secondary provider when Gemini is down', async () => {
  const prevOpenAi = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = 'test-openai-key';
  try {
    const mockFetch = async (url) => {
      assert.match(String(url), /api\.openai\.com\/v1\/chat\/completions/);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { content: 'GLOW combines BPC-157, TB-500, and GHK-Cu.' } }],
        }),
      };
    };

    const out = await generateWithMultiProviderFallback({
      contents: [{ role: 'user', parts: [{ text: 'Explain GLOW' }] }],
      config: { systemInstruction: 'Clinical assistant' },
      geminiRunner: async () => {
        const err = new Error('503 UNAVAILABLE');
        err.status = 503;
        err.attemptedModels = ['gemini-3.1-flash-lite', 'gemini-3.5-flash'];
        throw err;
      },
      fetchImpl: mockFetch,
    });

    assert.equal(out.providerUsed, 'openai');
    assert.equal(out.fallbackProviderUsed, true);
    assert.match(out.text, /BPC-157/);
  } finally {
    if (prevOpenAi === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = prevOpenAi;
  }
});

test('ai-chat route uses peekRateLimit before inference and generateWithMultiProviderFallback', () => {
  const routeSrc = fs.readFileSync(path.join(ROOT, 'src/app/api/ai-chat/route.js'), 'utf8');
  assert.match(routeSrc, /peekRateLimit\(/);
  assert.match(routeSrc, /generateWithMultiProviderFallback/);
  assert.match(routeSrc, /buildContextualFallbackReply/);
});
