---
name: atlas-ai-resilience
description: >-
  Enforces resilient LLM calls in Atlas: every AI route must use
  generateWithMultiProviderFallback (Hedged Racing across Gemini models +
  optional Groq/OpenAI/Anthropic failover), never call a single model directly,
  and never consume guest quota when the model is unavailable.
  (ES: IA, Atlas AI, Gemini, modelo saturado, 429, 503, fallback, cuota gratuita).
---

# Atlas AI Resilience Standard

Use this skill whenever creating or editing an API route / service that calls Gemini or any LLM.

## 1. Mandatory entry point
- Import `generateWithMultiProviderFallback` from `@/lib/ai/multiProviderRouter` (primary Gemini via `generateWithResilientGemini` in `@/lib/ai/geminiModelRouter`).
- **Never** instantiate `GoogleGenAI` and call a hard-coded model in a route. Choose a semantic tier (`AI_TIER.FAST | REASONING | VISION | LITE`).
- Interactive tiers (`FAST`, `LITE`) use **Hedged Racing**: candidate #1 at t=0, #2 after `hedgeDelayMs` (3.5 s), #3 after 2x; the first non-empty answer wins; an immediate error advances at once.
- Order low-congestion `*-lite` models first in `DEFAULT_TIER_WATERFALLS`; verify live with `GET /v1beta/models` before pinning model names (retired models return 404).

## 2. Secondary providers (transparent to the user)
- Activated only when the env var exists: `GROQ_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` (optional `*_FALLBACK_MODEL`).
- Same prompt, same output contract, same `scrubSupplierText` pass (Rule #73). Never mention the provider switch in the UI.

## 3. Guest quota & graceful degradation
- Check quota with `peekRateLimit` **before** inference; consume a credit (`checkRateLimit`) only on a cache hit or a successful reply.
- If every provider fails, return verified on-page context (`buildContextualFallbackReply`) with `serviceUnavailable: true` and **do not** deduct quota.

## 4. Verification
- Unit tests live in `tests/geminiModelRouter.test.mjs` (`runHedgedWaterfall`, provider failover, route guards). Add a case for any new routing behaviour.
- Probe live: `POST /api/ai-chat` with a context-bound question; the reply must not carry `serviceUnavailable`.

## 5. Unified Response UI (Google Cloud UX Standard)
- **Never** render raw AI text (`{msg.text}`) with literal markdown asterisks (`**...**`) in any Atlas AI drawer, modal, or workspace.
- Always render assistant answers with **`AtlasAiResponseCard`** and loading states with **`AtlasAiShimmer`** from `@/components/shared/ai/AtlasAiResponseCard`:
  - Safe React markdown parsing (`**bold**`, `` `code` ``, headings, bullet & numbered lists) with **no `dangerouslySetInnerHTML`** and stray-asterisk cleanup.
  - `Sparkles` avatar badge, optional `sourceLabel` attribution, **Copy** button (`gcpToast` confirmation), and optional contextual `followUps` chips.
  - Keyboard `Esc` close, `44×44px` close touch target, and **New chat** reset action in the drawer header.
