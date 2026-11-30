/**
 * Pure Executive Dashboard Aggregation & Formatting Helpers
 * ─────────────────────────────────────────────────────────────────────────────
 * Zero React / Firebase dependencies so both Server Actions and Node tests
 * share the exact same currency-normalized, timestamp-safe KPI math.
 */

export const FX_TO_AED = Object.freeze({
  AED: 1,
  USD: 3.6725,
  EUR: 3.98,
  GBP: 4.65,
  SAR: 0.98,
  QAR: 1.01,
});

const OPEN_ORDER_STATUSES = new Set([
  'pending',
  'processing',
  'shipped',
  'awaiting payment',
  'en tránsito',
  'en transito',
]);

const OPEN_QUOTATION_STATUSES = new Set(['draft', 'sent', 'pending', 'open']);

export function parseFirestoreTimestampMs(raw) {
  if (!raw) return 0;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? 0 : raw.getTime();
  if (typeof raw === 'object') {
    if (typeof raw.toDate === 'function') {
      const dt = raw.toDate();
      return dt instanceof Date && !Number.isNaN(dt.getTime()) ? dt.getTime() : 0;
    }
    const secs = raw._seconds ?? raw.seconds;
    if (typeof secs === 'number' && Number.isFinite(secs)) return secs * 1000;
  }
  const parsed = Date.parse(String(raw));
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function convertAmountToAed(amount, currency = 'AED') {
  const num = Number(amount || 0);
  if (!Number.isFinite(num) || num === 0) return 0;
  const code = String(currency || 'AED').trim().toUpperCase();
  const rate = FX_TO_AED[code] || 1;
  return num * rate;
}

export function aggregateOrdersMetrics(orderDocs = [], cutoffMs = null) {
  let periodRevenueAed = 0;
  let periodOrdersCount = 0;
  let periodPricedCount = 0;
  let periodCostRevenueAed = 0;
  let periodCostTotalAed = 0;
  let periodHasCost = false;

  let allRevenueAed = 0;
  let allOrdersCount = 0;
  let allPricedCount = 0;
  let allCostRevenueAed = 0;
  let allCostTotalAed = 0;
  let allHasCost = false;

  let openOrdersCount = 0;

  for (const d of orderDocs) {
    if (!d || typeof d !== 'object') continue;
    const status = String(d.status || '').trim().toLowerCase();
    if (status === 'cancelled' || status === 'anulada') continue;

    allOrdersCount += 1;
    if (OPEN_ORDER_STATUSES.has(status)) {
      openOrdersCount += 1;
    }

    const currency = d.currency || 'AED';
    const rawTotal = Number(d.total ?? d.grandTotal ?? d.amount ?? 0);
    const totalAed = convertAmountToAed(rawTotal, currency);
    if (totalAed > 0) allPricedCount += 1;
    allRevenueAed += totalAed;

    const rawCost = d.costTotal ?? d.totalCost;
    const costAed = rawCost != null ? convertAmountToAed(rawCost, currency) : null;
    if (costAed != null && Number.isFinite(costAed)) {
      allHasCost = true;
      allCostTotalAed += costAed;
      allCostRevenueAed += totalAed;
    }

    const ts = parseFirestoreTimestampMs(d.createdAt || d.updatedAt || d.date);
    const inPeriod = cutoffMs == null || (ts > 0 && ts >= cutoffMs);
    if (inPeriod) {
      periodOrdersCount += 1;
      if (totalAed > 0) periodPricedCount += 1;
      periodRevenueAed += totalAed;
      if (costAed != null && Number.isFinite(costAed)) {
        periodHasCost = true;
        periodCostTotalAed += costAed;
        periodCostRevenueAed += totalAed;
      }
    }
  }

  return {
    openOrdersCount,
    period: {
      revenueAed: Math.round(periodRevenueAed),
      ordersCount: periodOrdersCount,
      pricedOrdersCount: periodPricedCount,
      hasCostData: periodHasCost,
      grossProfitAed: periodHasCost ? Math.round(periodCostRevenueAed - periodCostTotalAed) : null,
    },
    allTime: {
      revenueAed: Math.round(allRevenueAed),
      ordersCount: allOrdersCount,
      pricedOrdersCount: allPricedCount,
      hasCostData: allHasCost,
      grossProfitAed: allHasCost ? Math.round(allCostRevenueAed - allCostTotalAed) : null,
    },
  };
}

export function aggregateQuotationsMetrics(quotationDocs = [], cutoffMs = null) {
  let periodPipelineAed = 0;
  let periodOpenCount = 0;
  let allPipelineAed = 0;
  let allOpenCount = 0;

  for (const d of quotationDocs) {
    if (!d || typeof d !== 'object') continue;
    const status = String(d.status || '').trim().toLowerCase();
    if (!OPEN_QUOTATION_STATUSES.has(status)) continue;

    const amountAed = convertAmountToAed(d.grandTotal ?? d.total ?? 0, d.currency || 'AED');
    allOpenCount += 1;
    allPipelineAed += amountAed;

    const ts = parseFirestoreTimestampMs(d.createdAt || d.updatedAt);
    if (cutoffMs == null || (ts > 0 && ts >= cutoffMs)) {
      periodOpenCount += 1;
      periodPipelineAed += amountAed;
    }
  }

  return {
    period: {
      pipelineValueAed: Math.round(periodPipelineAed),
      openQuotationsCount: periodOpenCount,
    },
    allTime: {
      pipelineValueAed: Math.round(allPipelineAed),
      openQuotationsCount: allOpenCount,
    },
  };
}

export function resolveUserDisplayName(user = {}) {
  if (!user || typeof user !== 'object') return 'Unnamed Account';
  const combined = [user.firstName, user.lastName]
    .map((v) => String(v || '').trim())
    .filter(Boolean)
    .join(' ');
  const candidate =
    String(user.name || '').trim() ||
    String(user.displayName || '').trim() ||
    String(user.fullName || '').trim() ||
    combined ||
    String(user.email || '').trim();
  return candidate || 'Unnamed Account';
}
