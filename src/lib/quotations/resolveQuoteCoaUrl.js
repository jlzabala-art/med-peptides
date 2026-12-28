/**
 * src/lib/quotations/resolveQuoteCoaUrl.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Canonical CoA resolver & QA metadata validator for quotation items
 * (past, present, and future).
 *
 * Keeps third-party lab CoA PDFs untouched while exposing deterministic QA
 * checks (Re-test Date vs. Mfg. Date, expiry window, analysis gap, sequence
 * match, and purity threshold) across UI, WhatsApp, and commercial PDFs.
 */

const BASE = 'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/public-coas/lotusland';

export const ALLOWED_COA_HOSTS = Object.freeze([
  'storage.googleapis.com',
  'firebasestorage.googleapis.com',
]);

export const CANONICAL_QUOTE_COAS = Object.freeze([
  {
    key: 'cartalax',
    label: 'Cartalax',
    terms: ['cartalax', '85806-95-7'],
    url: `${BASE}/cartalax-coa.pdf`,
    batchNumber: '202582863947',
    mfgDate: '2025-08-28',
    analysisDate: '2025-09-01',
    retestDate: '2027-08-27',
    purityPct: 99.9,
    mw: 332.8,
    sequence: 'Ala-Glu-Asp',
    expectedSequence: 'Ala-Glu-Asp',
    issuer: 'Hangzhou Hotide Biotech Co.,Ltd',
    qaStatus: 'verified',
    qaNote: null,
  },
  {
    key: 'thymogen',
    label: 'Thymogen',
    terms: ['thymogen', '122933-59-9'],
    url: `${BASE}/thymogen-coa.pdf`,
    batchNumber: '2025103052863',
    mfgDate: '2025-10-30',
    analysisDate: '2025-10-30',
    retestDate: '2027-10-29',
    purityPct: 99.1,
    mw: 333.0,
    sequence: 'Glu-Trp',
    expectedSequence: 'Glu-Trp',
    issuer: 'Hangzhou Hotide Biotech Co.,Ltd',
    qaStatus: 'verified',
    qaNote: 'Standard 5-test panel; full panel (KF/endotoxins/acetic acid) available upon request.',
  },
  {
    key: 'testagen',
    label: 'Testagen',
    terms: ['testagen', '1026993-38-3'],
    url: `${BASE}/testagen-coa.pdf`,
    batchNumber: '2026020473852',
    mfgDate: '2026-02-04',
    analysisDate: '2026-02-12',
    retestDate: '2028-02-03',
    purityPct: 99.7,
    mw: 447.2,
    sequence: 'Lys-Glu-Asp-Gly',
    expectedSequence: 'Lys-Glu-Asp-Gly',
    issuer: 'Hangzhou Hotide Biotech Co.,Ltd',
    qaStatus: 'verified',
    qaNote: null,
  },
  {
    key: 'cardiogen',
    label: 'Cardiogen',
    terms: ['cardiogen', '857267-11-9'],
    url: `${BASE}/cardiogen-coa.pdf`,
    batchNumber: '2025110574938',
    mfgDate: '2025-11-05',
    analysisDate: '2026-02-12',
    retestDate: '2027-11-04',
    purityPct: 99.1,
    mw: 489.1,
    sequence: 'Ala-Glu-Asp-Arg',
    expectedSequence: 'Ala-Glu-Asp-Arg',
    issuer: 'Hangzhou Hotide Biotech Co.,Ltd',
    qaStatus: 'pending_confirmation',
    qaNote: 'Analysis date (2026-02-12) is 99 days post-manufacturing; manufacturer confirmation requested.',
  },
  {
    key: 'thymulin',
    label: 'Thymulin',
    terms: ['thymulin', '63958-90-7'],
    url: `${BASE}/thymulin-coa.pdf`,
    batchNumber: '2025121646827',
    mfgDate: '2025-12-16',
    analysisDate: '2025-12-16',
    retestDate: '2025-12-15',
    purityPct: 99.3,
    mw: 858.3,
    sequence: 'Glu-Asp-Arg',
    expectedSequence: 'Pyr-Ala-Lys-Ser-Gln-Gly-Gly-Ser-Asn',
    issuer: 'Hangzhou Hotide Biotech Co.,Ltd',
    qaStatus: 'pending_reissue',
    qaNote: 'Re-issue requested: Re-test Date printed as 2025-12-15 (pre-mfg typo) and Sequence field mismatch.',
  },
  {
    key: 'peg-mgf',
    label: 'PEG-MGF',
    terms: ['peg-mgf', 'pegmgf', '108174-48-7'],
    url: `${BASE}/peg-mgf-coa.pdf`,
    batchNumber: '2026031939286',
    mfgDate: '2026-03-19',
    analysisDate: '2026-03-26',
    retestDate: '2028-03-18',
    purityPct: 99.3,
    mw: 4861.5,
    sequence: 'PEG-Suc-Tyr-Gln-Pro-Pro-Ser-Thr-Asn-Lys-Asn-Thr-Lys-Ser-Gln-Arg-Arg-Lys-Gly-Ser-Thr-Phe-Glu-Glu-Arg-Lys-NH2',
    expectedSequence: null,
    issuer: 'Hangzhou Hotide Biotech Co.,Ltd',
    qaStatus: 'verified',
    qaNote: null,
  },
  {
    key: 'snap-8',
    label: 'SNAP-8',
    terms: ['snap-8', 'snap8', 'octapeptide-3', '868844-74-0'],
    url: `${BASE}/snap-8-coa.pdf`,
    batchNumber: '2026010985743',
    mfgDate: '2026-01-09',
    analysisDate: '2026-01-13',
    retestDate: '2028-01-08',
    purityPct: 99.0,
    mw: 1074.6,
    sequence: 'N/A',
    expectedSequence: null,
    issuer: 'Hangzhou Hotide Biotech Co.,Ltd',
    qaStatus: 'verified',
    qaNote: null,
  },
]);

function parseIsoDate(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const normalized = raw.trim().replace(/[./]/g, '-');
  const m = normalized.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) ? null : d;
}

function daysBetween(startDate, endDate) {
  if (!startDate || !endDate) return null;
  return Math.round((endDate.getTime() - startDate.getTime()) / 86_400_000);
}

function normalizeSeq(seq) {
  return String(seq || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Finds the canonical CoA record matching a quotation line item (supports live Firestore registry override). */
export function findCanonicalQuoteCoa(item, coaRecords = null) {
  if (!item || typeof item !== 'object') return null;
  const hay = `${item.apiName || ''} ${item.name || ''} ${item.productName || ''} ${item.peptide || ''} ${item.compound || ''} ${item.casNumber || ''} ${item.cas || ''} ${item.sku || ''} ${item.coaUrl || ''}`.toLowerCase();
  if (!hay.trim()) return null;
  const list = Array.isArray(coaRecords) && coaRecords.length > 0 ? coaRecords : CANONICAL_QUOTE_COAS;
  return list.find((entry) => Array.isArray(entry?.terms) && entry.terms.some((t) => hay.includes(t))) || null;
}

export function resolveQuoteCoaUrl(item, coaRecords = null) {
  if (!item || typeof item !== 'object') return null;
  const hit = findCanonicalQuoteCoa(item, coaRecords);
  if (Array.isArray(coaRecords) && coaRecords.length > 0 && hit?.url) {
    return hit.url;
  }
  if (typeof item.coaUrl === 'string' && /^https?:\/\//i.test(item.coaUrl)) {
    return item.coaUrl;
  }
  return hit ? hit.url : null;
}

/**
 * Deterministic pharmaceutical QA validator for CoA metadata.
 * Detects date inversions, expired/expiring re-test dates, wide analysis gaps,
 * sequence mismatches, and HPLC purity below specification.
 */
export function validateCoaMetadata(coa = {}, { referenceDate = new Date(), minPurityPct = 98.0 } = {}) {
  const issues = [];
  const ref = referenceDate instanceof Date ? referenceDate : parseIsoDate(String(referenceDate)) || new Date();
  const mfg = parseIsoDate(coa.mfgDate);
  const analysis = parseIsoDate(coa.analysisDate);
  const retest = parseIsoDate(coa.retestDate);

  if (mfg && retest && retest.getTime() <= mfg.getTime()) {
    issues.push({
      code: 'retest_before_mfg',
      severity: 'critical',
      message: `Re-test Date (${coa.retestDate}) is on or before Mfg. Date (${coa.mfgDate}).`,
    });
  } else if (retest) {
    const daysToRetest = daysBetween(ref, retest);
    if (daysToRetest !== null && daysToRetest < 0) {
      issues.push({
        code: 'retest_expired',
        severity: 'critical',
        message: `Re-test Date (${coa.retestDate}) expired ${Math.abs(daysToRetest)} days ago.`,
      });
    } else if (daysToRetest !== null && daysToRetest <= 90) {
      issues.push({
        code: 'retest_expiring_soon',
        severity: 'warning',
        message: `Re-test Date (${coa.retestDate}) expires in ${daysToRetest} days.`,
      });
    }
  }

  if (mfg && analysis) {
    const gapDays = daysBetween(mfg, analysis);
    if (gapDays !== null && gapDays < 0) {
      issues.push({
        code: 'analysis_before_mfg',
        severity: 'critical',
        message: `Analysis Date (${coa.analysisDate}) is before Mfg. Date (${coa.mfgDate}).`,
      });
    } else if (gapDays !== null && gapDays > 30) {
      issues.push({
        code: 'analysis_gap_gt_30d',
        severity: 'warning',
        message: `Analysis Date (${coa.analysisDate}) is ${gapDays} days after Mfg. Date (${coa.mfgDate}).`,
      });
    }
  }

  if (coa.expectedSequence && coa.sequence && coa.sequence !== 'N/A') {
    if (normalizeSeq(coa.expectedSequence) !== normalizeSeq(coa.sequence)) {
      issues.push({
        code: 'sequence_mismatch',
        severity: 'critical',
        message: `Sequence mismatch: CoA lists "${coa.sequence}", expected "${coa.expectedSequence}".`,
      });
    }
  }

  if (coa.purityPct !== null && coa.purityPct !== undefined && Number(coa.purityPct) < Number(minPurityPct)) {
    issues.push({
      code: 'purity_below_spec',
      severity: 'warning',
      message: `HPLC Purity (${coa.purityPct}%) is below threshold (${minPurityPct}%).`,
    });
  }

  const hasCritical = issues.some((i) => i.severity === 'critical');
  const hasWarning = issues.some((i) => i.severity === 'warning');
  const hasExpired = issues.some((i) => i.code === 'retest_expired');
  const hasExpiring = issues.some((i) => i.code === 'retest_expiring_soon');

  let status = coa.qaStatus || 'verified';
  if (hasCritical && (issues.some((i) => i.code === 'retest_before_mfg' || i.code === 'sequence_mismatch'))) {
    status = 'pending_reissue';
  } else if (hasExpired) {
    status = 'expired';
  } else if (hasWarning && status === 'verified') {
    status = hasExpiring ? 'expiring_soon' : 'pending_confirmation';
  }

  return {
    status,
    isValid: !hasCritical,
    hasWarnings: hasWarning,
    issues,
  };
}

/**
 * Returns enriched display metadata & QA state for a quotation line item's CoA badge.
 */
export function getCoaBadgeMeta(item, { referenceDate = new Date(), coaRecords = null } = {}) {
  const url = resolveQuoteCoaUrl(item, coaRecords);
  if (!url) return null;
  const canonical = findCanonicalQuoteCoa(item, coaRecords);
  const useLive = Array.isArray(coaRecords) && coaRecords.length > 0 && canonical;
  const merged = {
    url,
    batchNumber: (useLive ? canonical.batchNumber : null) || item?.coaBatch || item?.batchNumber || canonical?.batchNumber || null,
    mfgDate: (useLive ? canonical.mfgDate : null) || item?.coaMfgDate || canonical?.mfgDate || null,
    analysisDate: (useLive ? canonical.analysisDate : null) || item?.coaAnalysisDate || canonical?.analysisDate || null,
    retestDate: (useLive ? canonical.retestDate : null) || item?.coaRetestDate || canonical?.retestDate || null,
    purityPct: (useLive ? canonical.purityPct : null) ?? item?.coaPurityPct ?? item?.purityPct ?? canonical?.purityPct ?? null,
    mw: canonical?.mw ?? null,
    sequence: (useLive ? canonical.sequence : null) || item?.coaSequence || canonical?.sequence || null,
    expectedSequence: canonical?.expectedSequence || null,
    issuer: canonical?.issuer || null,
    qaStatus: (useLive ? canonical.qaStatus : null) || item?.coaStatus || canonical?.qaStatus || 'verified',
    qaNote: useLive ? (canonical.qaNote ?? null) : (item?.coaQaNote ?? canonical?.qaNote ?? null),
    version: canonical?.version || 1,
  };

  const validation = validateCoaMetadata(merged, { referenceDate });
  const qaStatus = validation.status;

  let label = merged.purityPct ? `CoA · ${merged.purityPct}% HPLC ↗` : 'CoA PDF ↗';
  let shortStatus = 'Verified';
  let tone = { color: '#0d9488', bg: '#f0fdfa', border: '#99f6e4' };

  if (qaStatus === 'pending_reissue') {
    label = 'CoA · Re-issue req. ↗';
    shortStatus = 'Re-issue Req.';
    tone = { color: '#b45309', bg: '#fffbeb', border: '#fcd34d' };
  } else if (qaStatus === 'expired') {
    label = 'CoA · Expired ↗';
    shortStatus = 'Expired';
    tone = { color: '#dc2626', bg: '#fef2f2', border: '#fca5a5' };
  } else if (qaStatus === 'pending_confirmation') {
    label = merged.purityPct ? `CoA · ${merged.purityPct}% (Confirm) ↗` : 'CoA · Confirm date ↗';
    shortStatus = 'Confirm Date';
    tone = { color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' };
  } else if (qaStatus === 'expiring_soon') {
    label = merged.purityPct ? `CoA · ${merged.purityPct}% (Retest <90d) ↗` : 'CoA · Retest <90d ↗';
    shortStatus = 'Retest <90d';
    tone = { color: '#b45309', bg: '#fffbeb', border: '#fcd34d' };
  }

  return {
    ...merged,
    qaStatus,
    shortStatus,
    label,
    tone,
    lot: merged.batchNumber,
    purity: merged.purityPct,
    isReference: qaStatus !== 'verified',
    validation,
  };
}

/**
 * Computes CoA documentation coverage & QA status breakdown across a quotation's line items.
 */
export function getQuoteCoaCoverage(items = [], { referenceDate = new Date(), coaRecords = null } = {}) {
  const list = Array.isArray(items) ? items : [];
  const total = list.length;
  const itemsWithCoa = list
    .map((it) => ({
      item: it,
      coaUrl: resolveQuoteCoaUrl(it, coaRecords),
      meta: getCoaBadgeMeta(it, { referenceDate, coaRecords }),
    }))
    .filter((entry) => Boolean(entry.coaUrl));

  const available = itemsWithCoa.length;
  const missing = Math.max(0, total - available);
  const percent = total > 0 ? Math.round((available / total) * 100) : 0;

  let verifiedCount = 0;
  let pendingCount = 0;
  let expiringCount = 0;
  let expiredCount = 0;
  const flaggedItems = [];

  for (const entry of itemsWithCoa) {
    const st = entry.meta?.qaStatus || 'verified';
    if (st === 'verified') verifiedCount += 1;
    else if (st === 'expired') expiredCount += 1;
    else if (st === 'expiring_soon') expiringCount += 1;
    else pendingCount += 1;

    if (st !== 'verified' || (entry.meta?.validation?.issues?.length || 0) > 0) {
      flaggedItems.push({
        name: entry.item?.apiName || entry.item?.name || 'API',
        batchNumber: entry.meta?.batchNumber || '—',
        qaStatus: st,
        shortStatus: entry.meta?.shortStatus || st,
        note: entry.meta?.qaNote || entry.meta?.validation?.issues?.[0]?.message || '',
        issues: entry.meta?.validation?.issues || [],
      });
    }
  }

  return {
    total,
    available,
    missing,
    percent,
    allReady: total > 0 && missing === 0,
    verifiedCount,
    pendingCount,
    expiringCount,
    expiredCount,
    allVerified: total > 0 && missing === 0 && verifiedCount === total,
    flaggedItems,
    itemsWithCoa,
  };
}

/**
 * Builds a shareable quotation URL with a deterministic `?v=` cache-busting tag
 * so WhatsApp / Meta scrapers always fetch fresh OpenGraph metadata whenever a
 * quotation or its CoA QA Pack is updated.
 */
export function buildQuoteShareUrl(record, { baseUrl = 'https://www.atlashealth-services.com', defaultVersion = '2' } = {}) {
  const origin = String(baseUrl || 'https://www.atlashealth-services.com').replace(/\/+$/, '');
  const slug = encodeURIComponent(record?.clientSlug || 'magenta');
  const quoteId = encodeURIComponent(record?.recordId || '');
  if (record?.clientSlug === 'sample') {
    return `${origin}/b2b/quotes/sample?v=${defaultVersion}`;
  }
  const rawVer = String(record?.ogVersion || record?.coaUpdatedAt || record?.updatedAt || defaultVersion)
    .slice(0, 10)
    .replace(/[^a-zA-Z0-9]/g, '');
  const ver = rawVer || defaultVersion;
  return `${origin}/b2b/quotes/${slug}/${quoteId}?v=${ver}`;
}
