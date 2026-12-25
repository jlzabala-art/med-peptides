/**
 * Pure B2B quotation & agency pricing calculations extracted from lotuslandProcurementService.js.
 * Zero network or Firestore dependencies — safe for both client and server routes + unit tests.
 */

export function computeAgencyPricingBreakdown(listTotalUSD, discountPct = 25, commissionPct = 6) {
  const safeList = Number(listTotalUSD || 0);
  const safeDiscount = Math.min(Math.max(Number(discountPct) || 0, 0), 90);
  const safeCommission = Math.min(Math.max(Number(commissionPct) || 0, 0), 100);

  const supplierNetUSD = Number((safeList * (1 - safeDiscount / 100)).toFixed(2));
  const commissionUSD = Number((supplierNetUSD * (safeCommission / 100)).toFixed(2));
  const clientTotalUSD = Number((supplierNetUSD + commissionUSD).toFixed(2));

  return {
    listTotalUSD: Number(safeList.toFixed(2)),
    discountPct: safeDiscount,
    supplierNetUSD,
    commissionPct: safeCommission,
    commissionUSD,
    clientTotalUSD,
  };
}

export function computePriceDeltaPct(currentUnitPrice, previousUnitPrice) {
  const curr = Number(currentUnitPrice || 0);
  const prev = Number(previousUnitPrice || 0);
  if (!Number.isFinite(curr) || !Number.isFinite(prev) || prev <= 0) return null;
  return Number((((curr - prev) / prev) * 100).toFixed(2));
}
