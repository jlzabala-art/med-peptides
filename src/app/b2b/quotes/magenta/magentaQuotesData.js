/**
 * Shared data normalization helpers for Magenta's two-screen quotation portal:
 *   - Screen 1: /b2b/quotes/magenta (Summary tables & product price history)
 *   - Screen 2: /b2b/quotes/magenta/[quoteId] (Individual shareable quote/invoice)
 */
import {
  LOTUSLAND_INVOICES_REGISTRY,
  MAGENTA_OFFICIAL_QUOTATION_202611,
  MAGENTA_OFFICIAL_QUOTATION_20261127,
  MAGENTA_OFFICIAL_QUOTATION_20261224,
} from '@/services/lotuslandProcurementService';

export const TODAY_ISO = '2026-12-24';

export const MAGENTA_RECIPIENTS = [
  {
    id: 'lynn-iglesia',
    role: 'to',
    name: 'Lynn Iglesia',
    title: 'Purchase Executive',
    email: 'liglesia@magenta-investments.com',
    secondaryEmail: 'procurement@magenta-health.ae',
    phone: '+971 50 521 4903',
    biginContactId: '7006116000000960040',
  },
  {
    id: 'jan-alomia',
    role: 'cc',
    name: 'Jan Alomia',
    title: 'Technical Chief of Pharmacy (RX Head)',
    email: 'rxhead@magenta-health.ae',
    phone: '+971 50 616 7657',
    biginContactId: '7006116000000613306',
  },
  {
    id: 'noriel-punzalan',
    role: 'cc',
    name: 'Noriel Punzalan',
    title: 'Coordinator',
    email: 'sc@rx-plus.ae',
    phone: '+971 50 490 4371',
    biginContactId: '7006116000001024105',
  },
];

export function normalizeProductKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/\bbulk api\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function fmtUsd(val) {
  return `$${Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function buildUnifiedRecords() {
  const official = [
    MAGENTA_OFFICIAL_QUOTATION_20261224,
    MAGENTA_OFFICIAL_QUOTATION_20261127,
    MAGENTA_OFFICIAL_QUOTATION_202611,
  ].map((q) => {
    const expired = Boolean(q.validUntil && q.validUntil < TODAY_ISO);
    return {
      recordId: q.quoteId,
      recordType: expired ? 'historical_quote' : 'active_quote',
      typeLabel: expired ? 'Historical Quote' : 'Active Quote',
      status: expired ? 'archived' : 'active',
      statusLabel: expired ? 'Historical' : 'Active Quote',
      date: q.date,
      validUntil: q.validUntil,
      supplierName: q.supplier?.companyName || 'Lotusland Limited',
      client: q.client,
      commercialTerms: q.commercialTerms,
      currency: q.totals?.currency || 'USD',
      totalQuantityGrams: Number(q.totals?.totalQuantityGrams || 0),
      grandTotalUSD: Number(q.totals?.grandTotalUSD || 0),
      lotuslandNetCostUSD: Number(q.totals?.lotuslandNetCostUSD || 0),
      mediluxeGrossMarginUSD: Number(q.totals?.mediluxeGrossMarginUSD || 0),
      isOfficialQuote: true,
      items: (q.items || []).map((it, idx) => ({
        itemNumber: it.itemNumber || idx + 1,
        apiName: it.apiName,
        casNumber: it.casNumber || 'Available on CoA',
        therapeuticClass: it.therapeuticClass || 'Bulk API',
        grade: it.grade || 'Compounding Reference Grade',
        quantityGrams: Number(it.quantityGrams || 0),
        lotuslandUnitCostUSD: Number(it.lotuslandUnitCostUSD || 0),
        unitPriceUSD: Number(it.unitPriceUSD || 0),
        lineTotalUSD: Number(it.lineTotalUSD || 0),
      })),
    };
  });

  const invoices = (LOTUSLAND_INVOICES_REGISTRY || []).map((inv) => {
    const rate = Number(inv.rateToUSD || 1);
    const items = (inv.items || []).map((it, idx) => {
      const qty = Number(it.quantityGrams || it.quantity || 0);
      const unitUsd = Number((Number(it.unitPrice || 0) * rate).toFixed(2));
      const lineUsd = Number((Number(it.lineTotal || unitUsd * qty) * rate).toFixed(2));
      return {
        itemNumber: idx + 1,
        apiName: it.name || it.apiName || 'API Principle',
        casNumber: it.casNumber || 'On Invoice / CoA',
        therapeuticClass:
          it.category === 'api_raw_materials' ? 'Bulk API Raw Material' : (it.category || 'Bulk API'),
        grade:
          inv.currency && inv.currency !== 'USD'
            ? `Converted from ${inv.currency}`
            : 'Verified Supply Invoice',
        quantityGrams: qty,
        lotuslandUnitCostUSD: unitUsd,
        unitPriceUSD: unitUsd,
        lineTotalUSD: lineUsd,
      };
    });
    const totalGrams = Number(
      items.reduce((acc, it) => acc + (Number(it.quantityGrams) || 0), 0).toFixed(2)
    );
    return {
      recordId: inv.invoiceNumber,
      recordType: 'purchased_invoice',
      typeLabel: 'Purchased',
      status: 'completed',
      statusLabel: 'Purchased',
      date: inv.date,
      validUntil: null,
      supplierName: 'Lotusland Limited',
      client: {
        companyName: inv.buyer || 'Magenta Pharma Medicine Trading LLC',
        trn: '100574948400003',
        paymentTerms: 'Completed Allocation',
      },
      commercialTerms: {
        incoterm: inv.notes || 'Historical Lotusland Allocation',
      },
      currency: 'USD',
      totalQuantityGrams: totalGrams,
      grandTotalUSD: Number(inv.grandTotalUSD || inv.grandTotal || 0),
      lotuslandNetCostUSD: Number(inv.grandTotalUSD || inv.grandTotal || 0),
      mediluxeGrossMarginUSD: 0,
      isOfficialQuote: false,
      items,
    };
  });

  return [...official, ...invoices].sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export function getMagentaRecordById(recordId) {
  if (!recordId) return null;
  const target = decodeURIComponent(String(recordId)).trim();
  return buildUnifiedRecords().find((r) => r.recordId === target) || null;
}

export function buildProductPriceHistory(records) {
  const map = new Map();
  for (const rec of records) {
    for (const it of rec.items) {
      const key = normalizeProductKey(it.apiName);
      if (!key) continue;
      if (!map.has(key)) {
        map.set(key, {
          productKey: key,
          productName: it.apiName,
          entries: [],
        });
      }
      map.get(key).entries.push({
        ref: rec.recordId,
        date: rec.date,
        typeLabel: rec.typeLabel,
        status: rec.status,
        quantityGrams: it.quantityGrams,
        unitPriceUSD: it.unitPriceUSD,
        lineTotalUSD: it.lineTotalUSD,
      });
    }
  }

  return [...map.values()]
    .map((p) => {
      const sorted = [...p.entries].sort((a, b) => String(b.date).localeCompare(String(a.date)));
      const prices = sorted.map((e) => e.unitPriceUSD).filter((n) => Number.isFinite(n) && n > 0);
      const latest = sorted[0];
      return {
        ...p,
        entries: sorted,
        lastDate: latest?.date || '—',
        lastRef: latest?.ref || '—',
        lastTypeLabel: latest?.typeLabel || '—',
        lastStatus: latest?.status || 'archived',
        lastQty: latest?.quantityGrams || 0,
        lastUnitPriceUSD: latest?.unitPriceUSD || 0,
        minPriceUSD: prices.length ? Math.min(...prices) : 0,
        maxPriceUSD: prices.length ? Math.max(...prices) : 0,
        occurrences: sorted.length,
      };
    })
    .sort((a, b) => String(b.lastDate).localeCompare(String(a.lastDate)));
}
