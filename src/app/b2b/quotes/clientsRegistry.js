/**
 * Centralized B2B quotation client registry for Screen 1 (/b2b/quotes).
 * Internal/Admin only — never imported or linked from client-shared routes.
 */
import { buildUnifiedRecords } from './magenta/magentaQuotesData';

export function buildQuotesClientsDirectory() {
  const magentaRecords = buildUnifiedRecords();
  const activeQuotes = magentaRecords.filter((r) => r.recordType === 'active_quote').length;
  const historicalQuotes = magentaRecords.filter((r) => r.recordType === 'historical_quote').length;
  const purchasedInvoices = magentaRecords.filter((r) => r.recordType === 'purchased_invoice').length;
  const totalValueUSD = magentaRecords.reduce((acc, r) => acc + Number(r.grandTotalUSD || 0), 0);
  const suppliers = [...new Set(magentaRecords.map((r) => r.supplierName).filter(Boolean))];
  const lastActivity = magentaRecords[0]?.date || '—';

  return [
    {
      slug: 'magenta',
      customerId: 'bioblend-compounding-pharmacy',
      clientName: 'Magenta Pharma Medicine Trading LLC',
      contactName: 'Lynn Iglesia',
      country: 'Dubai, UAE',
      trn: '100574948400003',
      linkedUsersCount: 8,
      suppliers: suppliers.join(', ') || 'Lotusland Limited',
      activeQuotes,
      historicalQuotes,
      purchasedInvoices,
      totalRecords: magentaRecords.length,
      lastActivity,
      latestQuoteId: magentaRecords[0]?.recordId || 'QT-MAG-20261224',
      totalValueUSD,
      status: activeQuotes > 0 ? 'active' : 'archived',
      statusLabel: activeQuotes > 0 ? `${activeQuotes} Active` : 'Historical',
    },
  ].sort((a, b) => String(b.lastActivity).localeCompare(String(a.lastActivity)));
}
