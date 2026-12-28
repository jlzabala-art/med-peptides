/**
 * src/lib/quotations/resolveQuoteCoaUrl.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Canonical CoA resolver for quotation items (past, present, and future).
 * Returns `item.coaUrl` when stored on Firestore, or resolves verified public
 * batch CoA PDFs by peptide name / CAS number so every matching quotation item
 * automatically exposes a CoA link online and in the commercial PDF.
 */

const BASE = 'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/public-coas/lotusland';

export const CANONICAL_QUOTE_COAS = Object.freeze([
  { key: 'cartalax', terms: ['cartalax', '85806-95-7'], url: `${BASE}/cartalax-coa.pdf` },
  { key: 'thymogen', terms: ['thymogen', '122933-59-9'], url: `${BASE}/thymogen-coa.pdf` },
  { key: 'testagen', terms: ['testagen', '1026993-38-3'], url: `${BASE}/testagen-coa.pdf` },
  { key: 'cardiogen', terms: ['cardiogen', '857267-11-9'], url: `${BASE}/cardiogen-coa.pdf` },
  { key: 'thymulin', terms: ['thymulin', '63958-90-7'], url: `${BASE}/thymulin-coa.pdf` },
  { key: 'peg-mgf', terms: ['peg-mgf', 'pegmgf', '108174-48-7'], url: `${BASE}/peg-mgf-coa.pdf` },
  { key: 'snap-8', terms: ['snap-8', 'snap8', 'octapeptide-3', '868844-74-0'], url: `${BASE}/snap-8-coa.pdf` },
]);

export function resolveQuoteCoaUrl(item) {
  if (!item || typeof item !== 'object') return null;
  if (typeof item.coaUrl === 'string' && /^https?:\/\//i.test(item.coaUrl)) {
    return item.coaUrl;
  }
  const hay = `${item.apiName || ''} ${item.name || ''} ${item.productName || ''} ${item.peptide || ''} ${item.compound || ''} ${item.casNumber || ''} ${item.cas || ''} ${item.sku || ''}`.toLowerCase();
  if (!hay.trim()) return null;
  const hit = CANONICAL_QUOTE_COAS.find((entry) => entry.terms.some((t) => hay.includes(t)));
  return hit ? hit.url : null;
}

/**
 * Computes CoA documentation coverage across a quotation's line items.
 */
export function getQuoteCoaCoverage(items = []) {
  const list = Array.isArray(items) ? items : [];
  const total = list.length;
  const itemsWithCoa = list
    .map((it) => ({ item: it, coaUrl: resolveQuoteCoaUrl(it) }))
    .filter((entry) => Boolean(entry.coaUrl));
  const available = itemsWithCoa.length;
  const missing = Math.max(0, total - available);
  const percent = total > 0 ? Math.round((available / total) * 100) : 0;
  return { total, available, missing, percent, allReady: total > 0 && missing === 0, itemsWithCoa };
}

/**
 * Returns display metadata for a quotation line item's CoA badge.
 */
export function getCoaBadgeMeta(item) {
  const url = resolveQuoteCoaUrl(item);
  if (!url) return null;
  const status = String(item?.coaStatus || '').toLowerCase();
  const purity = item?.coaPurityPct || item?.purityPct || null;
  const lot = item?.coaBatch || item?.batchNumber || null;
  const label = purity
    ? `CoA · ${purity}% HPLC ↗`
    : status === 'review_pending'
      ? 'CoA (Ref.) ↗'
      : 'CoA PDF ↗';
  return { url, label, lot, purity, isReference: status === 'review_pending' };
}
