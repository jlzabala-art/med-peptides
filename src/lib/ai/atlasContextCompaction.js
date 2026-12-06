/**
 * @fileoverview Atlas Context Compaction Engine (server-only)
 *
 * Keeps long Atlas AI conversations coherent without sending the full transcript
 * on every turn. Older turns are folded into a compact, structured "clinical
 * memory" (goal, constraints, contraindications, evaluated compounds, decisions)
 * that is injected into the system instruction, while only the most recent turns
 * are sent verbatim.
 *
 * Performance (Golden Rule #2):
 *  - Layer 1: In-memory LRU keyed by a hash of (priorMemory + folded turns).
 *  - Layer 2: The client persists the returned `memory` and sends it back, so
 *             already-folded turns are never re-summarized.
 */

import { createHash } from 'crypto';
import { generateWithResilientGemini, AI_TIER } from './geminiModelRouter.js';

export const COMPACTION_TRIGGER_TURNS = 6; // compact once history exceeds this
export const COMPACTION_KEEP_RECENT = 4;   // turns always sent verbatim
export const MAX_CLIENT_HISTORY = 24;      // hard cap accepted from the client

const MEMORY_FIELDS = {
  goal: 400,
  patientProfile: 600,
  constraints: 800,
  contraindications: 800,
  compoundsDiscussed: 800,
  decisions: 800,
  openQuestions: 600,
};

const compactionCache = new Map();
const CACHE_MAX = 300;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

function clip(value, max) {
  if (value == null) return '';
  const str = Array.isArray(value) ? value.filter(Boolean).join('; ') : String(value);
  return str.replace(/\s+/g, ' ').trim().slice(0, max);
}

/**
 * Sanitizes a memory object received from an untrusted client.
 */
export function sanitizeConversationMemory(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  let hasContent = false;
  for (const [key, max] of Object.entries(MEMORY_FIELDS)) {
    const v = clip(raw[key], max);
    if (v) {
      out[key] = v;
      hasContent = true;
    }
  }
  out.foldedTurns = Math.max(0, Math.min(500, Number(raw.foldedTurns) || 0));
  return hasContent ? out : null;
}

/**
 * Renders the memory as a system-instruction block.
 */
export function buildMemoryInstruction(memory) {
  if (!memory) return '';
  const lines = [
    memory.goal && `- Goal: ${memory.goal}`,
    memory.patientProfile && `- Patient / user profile: ${memory.patientProfile}`,
    memory.constraints && `- Constraints & preferences: ${memory.constraints}`,
    memory.contraindications && `- Contraindications / safety flags: ${memory.contraindications}`,
    memory.compoundsDiscussed && `- Compounds / protocols already evaluated: ${memory.compoundsDiscussed}`,
    memory.decisions && `- Decisions already agreed: ${memory.decisions}`,
    memory.openQuestions && `- Open questions: ${memory.openQuestions}`,
  ].filter(Boolean);
  if (lines.length === 0) return '';
  return `\n\n[CONVERSATION MEMORY — compacted from ${memory.foldedTurns || 'earlier'} previous turns. Treat as established facts of this session; never contradict them and always respect listed contraindications.]\n${lines.join('\n')}`;
}

function normalizeTurns(history = []) {
  return (Array.isArray(history) ? history : [])
    .slice(-MAX_CLIENT_HISTORY)
    .map((h) => ({
      role: h?.sender === 'user' || h?.role === 'user' ? 'user' : 'model',
      text: clip(h?.text ?? h?.content, 2500),
    }))
    .filter((t) => t.text);
}

function hashKey(payload) {
  return createHash('sha1').update(JSON.stringify(payload)).digest('hex');
}

const MEMORY_SCHEMA_HINT = `Return ONLY a JSON object with these string keys (use "" when unknown, never invent facts):
{"goal":"","patientProfile":"","constraints":"","contraindications":"","compoundsDiscussed":"","decisions":"","openQuestions":""}`;

/**
 * Folds `turns` into `priorMemory` using the LITE model tier.
 */
async function summarizeIntoMemory({ turns, priorMemory, apiKey }) {
  const cacheKey = hashKey({ priorMemory, turns });
  const hit = compactionCache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.memory;

  const transcript = turns.map((t) => `${t.role === 'user' ? 'USER' : 'ATLAS'}: ${t.text}`).join('\n');
  const prompt = `You compact clinical/commercial assistant conversations into durable session memory.
Merge the PRIOR MEMORY with the NEW TURNS. Keep dosages, units, allergies, contraindications and agreed decisions verbatim. Be concise (short phrases separated by "; ").

PRIOR MEMORY:
${priorMemory ? JSON.stringify(priorMemory) : '(none)'}

NEW TURNS:
${transcript}

${MEMORY_SCHEMA_HINT}`;

  const { text } = await generateWithResilientGemini({
    tier: AI_TIER.LITE,
    apiKey,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: { temperature: 0.1, maxOutputTokens: 700, responseMimeType: 'application/json' },
  });

  let parsed;
  try {
    const jsonStr = String(text || '').replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    parsed = JSON.parse(jsonStr);
  } catch {
    parsed = null;
  }

  const memory = sanitizeConversationMemory({
    ...(priorMemory || {}),
    ...(parsed || {}),
    foldedTurns: (priorMemory?.foldedTurns || 0) + turns.length,
  });

  if (compactionCache.size >= CACHE_MAX) {
    compactionCache.delete(compactionCache.keys().next().value);
  }
  compactionCache.set(cacheKey, { memory, at: Date.now() });
  return memory;
}

/**
 * Main entry point used by /api/ai-chat.
 *
 * @returns {Promise<{ recentTurns: Array<{role,text}>, memory: object|null, compacted: boolean }>}
 */
export async function compactConversationHistory({ history, memory: rawMemory, apiKey }) {
  const turns = normalizeTurns(history);
  const priorMemory = sanitizeConversationMemory(rawMemory);

  if (turns.length <= COMPACTION_TRIGGER_TURNS) {
    return { recentTurns: turns.slice(-COMPACTION_KEEP_RECENT), memory: priorMemory, compacted: false };
  }

  const recentTurns = turns.slice(-COMPACTION_KEEP_RECENT);
  // Only fold turns that the client hasn't already folded (client trims history after compaction).
  const toFold = turns.slice(0, -COMPACTION_KEEP_RECENT);

  try {
    const memory = await summarizeIntoMemory({ turns: toFold, priorMemory, apiKey });
    return { recentTurns, memory, compacted: true };
  } catch (err) {
    console.warn('[Atlas Compaction] Fallback to recent turns only:', err?.message);
    return { recentTurns, memory: priorMemory, compacted: false };
  }
}

/**
 * Produces a human-readable clinical summary (the in-app equivalent of /compact).
 */
export async function generateConversationSummary({ history, memory: rawMemory, apiKey, lang = 'en' }) {
  const turns = normalizeTurns(history);
  const priorMemory = sanitizeConversationMemory(rawMemory);
  const memory = turns.length > 0
    ? await summarizeIntoMemory({ turns, priorMemory, apiKey })
    : priorMemory;

  const isEs = lang === 'es';
  const label = (en, es) => (isEs ? es : en);
  const sections = [
    [label('Goal', 'Objetivo'), memory?.goal],
    [label('Profile', 'Perfil'), memory?.patientProfile],
    [label('Constraints', 'Restricciones'), memory?.constraints],
    [label('Contraindications / safety', 'Contraindicaciones / seguridad'), memory?.contraindications],
    [label('Compounds & protocols evaluated', 'Compuestos y protocolos evaluados'), memory?.compoundsDiscussed],
    [label('Agreed decisions', 'Decisiones acordadas'), memory?.decisions],
    [label('Open questions', 'Preguntas abiertas'), memory?.openQuestions],
  ].filter(([, v]) => v);

  const summary = sections.length > 0
    ? `**${label('Atlas Session Summary', 'Resumen de la sesión Atlas')}**\n` +
      sections.map(([k, v]) => `• **${k}**: ${v}`).join('\n')
    : label('Not enough conversation yet to summarize.', 'Aún no hay suficiente conversación para resumir.');

  return { summary, memory };
}
