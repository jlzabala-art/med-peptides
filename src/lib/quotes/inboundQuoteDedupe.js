import crypto from 'crypto';

/**
 * Pure, deterministic 4-layer deduplication helpers for inbound quote/RFQ emails.
 * Used by both server ingestion (`quotationRepository.server.js`) and unit tests.
 */

export const INBOUND_FORWARD_EMAIL = 'jose+quotes@mediluxeme.com';

export function normalizeQuoteItemKey(rawName = '') {
  return String(rawName || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ') // strip parenthetical aliases e.g. "(Glu-Trp)"
    .replace(/\b\d+(\.\d+)?\s*(g|gr|grams|mg|mcg|kg|ml)\b/gi, ' ')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

export function normalizeEntityKey(rawEntity = '') {
  return String(rawEntity || '')
    .toLowerCase()
    .replace(/\b(llc|ltd|limited|inc|s\.a\.|sa|fze|trading|medicine|pharma|health|solutions)\b/gi, ' ')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

export function computeInboundMessageIdHash(messageId = '', fallbackPayload = '') {
  const seed = String(messageId || '').trim() || String(fallbackPayload || '').trim();
  return crypto.createHash('sha256').update(seed).digest('hex').slice(0, 32);
}

export function computeSemanticFingerprint({ direction = 'unknown', entityKey = '', items = [] } = {}) {
  const normalizedItems = (Array.isArray(items) ? items : [])
    .map((it) => {
      const key = normalizeQuoteItemKey(it?.rawName || it?.name || it?.apiName || '');
      const qty = Number(it?.quantityGrams || it?.quantity || 0);
      return `${key}:${Number.isFinite(qty) ? qty.toFixed(2) : '0.00'}`;
    })
    .filter((entry) => !entry.startsWith(':'))
    .sort();

  const raw = `${String(direction).toLowerCase()}|${normalizeEntityKey(entityKey)}|${normalizedItems.join(',')}`;
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 32);
}

export function computeItemOverlapScore(incomingItems = [], existingItems = []) {
  const incomingSet = new Set(
    (Array.isArray(incomingItems) ? incomingItems : [])
      .map((it) => normalizeQuoteItemKey(it?.rawName || it?.name || it?.apiName || ''))
      .filter(Boolean)
  );
  const existingSet = new Set(
    (Array.isArray(existingItems) ? existingItems : [])
      .map((it) => normalizeQuoteItemKey(it?.rawName || it?.name || it?.apiName || ''))
      .filter(Boolean)
  );

  if (incomingSet.size === 0 || existingSet.size === 0) return 0;
  let shared = 0;
  for (const k of incomingSet) {
    if (existingSet.has(k)) shared += 1;
  }
  const union = new Set([...incomingSet, ...existingSet]).size;
  return union > 0 ? shared / union : 0;
}

/**
 * Resolves the exact deduplication action across the 4 layers.
 * Layers:
 *   1. Exact technical Message-ID / payload hash -> skip_duplicate
 *   2. Thread / explicit QT-/SQ- reference -> merge_quoted (if new prices) or attach_thread
 *   3. Exact semantic fingerprint within window -> merge_quoted (if supplier quote brings prices) or skip_duplicate
 *   4. Partial overlap (>= 0.70) or low AI confidence (< 0.75) -> needs_review
 *   Otherwise -> create_new
 */
export function classifyInboundDecision({
  messageExists = false,
  threadMatch = null,
  fingerprintMatch = null,
  hasIncomingPrices = false,
  overlapMatch = null,
  confidence = 0.85,
  direction = 'unknown',
} = {}) {
  if (messageExists) {
    return { action: 'skip_duplicate', reason: 'Exact Message-ID already processed', matchedId: null };
  }

  if (threadMatch?.id) {
    if (direction === 'supplier_quote' && hasIncomingPrices && threadMatch.status !== 'published') {
      return { action: 'merge_quoted', reason: 'Matched existing RFQ thread/ref with new supplier prices', matchedId: threadMatch.id };
    }
    return { action: 'attach_thread', reason: 'Matched existing email thread or reference', matchedId: threadMatch.id };
  }

  if (fingerprintMatch?.id) {
    if (direction === 'supplier_quote' && hasIncomingPrices && fingerprintMatch.status !== 'published') {
      return { action: 'merge_quoted', reason: 'Matched existing supplier RFQ fingerprint with new prices', matchedId: fingerprintMatch.id };
    }
    return { action: 'skip_duplicate', reason: 'Identical items & quantities already recorded in the last 14 days', matchedId: fingerprintMatch.id };
  }

  if (overlapMatch?.id && overlapMatch.score >= 0.7) {
    return {
      action: 'needs_review',
      reason: `Partial match (${Math.round(overlapMatch.score * 100)}% item overlap) with ${overlapMatch.id}`,
      matchedId: overlapMatch.id,
    };
  }

  if (direction === 'unknown' || Number(confidence) < 0.75) {
    return { action: 'needs_review', reason: 'Low AI classification confidence — requires Admin review', matchedId: null };
  }

  return { action: 'create_new', reason: 'New unique quote/RFQ email', matchedId: null };
}
