import React from 'react';

/**
 * Generates and downloads an official B2B Price Schedule PDF using AtlasPdfKit.
 */
export async function exportPriceSchedulePdf({
  group,
  products = [],
  tier = 'wholesale',
  priceFor,
  formatPrice,
  brandFilter = 'all',
  isSelection = false,
  isGuest = false,
  accountLabel = null,
  returnBlob = false,
}) {
  const currency = group?.currency || 'EUR';
  const showAdminColumns = !isGuest && tier === 'admin';
  const dateStr = new Date().toISOString().slice(0, 10);

  const tierDisplay = isGuest
    ? 'Public Wholeseller Schedule'
    : tier === 'admin'
      ? 'Internal Admin (Full Waterfall)'
      : tier === 'clinic'
        ? 'Clinic / Doctor Tier (+45%)'
        : 'Wholesale / Distributor Tier (×1.3225)';

  const scopeNote = isSelection
    ? `Selected Quote (${products.length} SKUs)`
    : `${products.length} SKUs${brandFilter !== 'all' ? ` · ${brandFilter}` : ''}`;

  const {
    AtlasPriceScheduleDocument,
    renderReactPdfBlob,
    downloadReactPdfBlob,
  } = await import('../pdf/index.js');

  const pdfColumns = showAdminColumns
    ? [
        { key: 'sku', label: 'SKU', flex: 1 },
        { key: 'name', label: 'Product & Presentation', flex: 2.2 },
        { key: 'brand', label: 'Brand', flex: 1 },
        { key: 'status', label: 'Status', flex: 0.9 },
        { key: 'cost', label: 'Cost', flex: 0.8 },
        { key: 'mediluxe', label: 'Mediluxe', flex: 0.8 },
        { key: 'wholesale', label: 'Wholesale', flex: 0.8 },
        { key: 'clinic', label: 'Clinic', flex: 0.8 },
      ]
    : [
        { key: 'sku', label: 'SKU', flex: 1.1 },
        { key: 'name', label: 'Product & Presentation', flex: 2.5 },
        { key: 'brand', label: 'Brand', flex: 1.1 },
        { key: 'availability', label: 'Availability', flex: 1 },
        { key: 'price', label: isGuest ? `Wholeseller (${currency})` : `Price (${currency})`, flex: 1.1 },
      ];

  const pdfRows = products.map((p) => {
    const sku = p.sku || p.id || '—';
    const name = `${p.name || 'Unnamed'}${p.presentation ? ` (${p.presentation})` : ''}`;
    const brand = p.brand || group?.supplier || '—';
    if (showAdminColumns) {
      return {
        sku,
        name,
        brand,
        status: p.stockStatus || 'active',
        cost: p.cost != null ? formatPrice(p.cost, currency) : '—',
        mediluxe: p.mediluxe != null ? formatPrice(p.mediluxe, currency) : '—',
        wholesale: p.wholesale != null ? formatPrice(p.wholesale, currency) : '—',
        clinic: p.clinic != null ? formatPrice(p.clinic, currency) : '—',
      };
    }
    const price = priceFor(p);
    return {
      sku,
      name,
      brand,
      availability: p.stockStatus === 'out_of_stock' ? 'Backorder' : 'In Stock',
      price: price != null ? formatPrice(price, currency) : 'Contact',
    };
  });

  const docEl = React.createElement(AtlasPriceScheduleDocument, {
    title: `ATLAS HEALTH SERVICES — ${group?.label || 'Price Schedule'}`,
    subtitle: group?.description || 'Official B2B Clinical Price Schedule',
    documentRef: group?.documentRef || (group?.id ? String(group.id).toUpperCase() : ''),
    issuedDate: dateStr,
    tierLabel: tierDisplay,
    currency,
    scopeNote,
    supplier: group?.supplier || 'Atlas Verified Network',
    accountLabel,
    columns: pdfColumns,
    rows: pdfRows,
    isGuest,
  });

  if (returnBlob) {
    return renderReactPdfBlob(docEl);
  }
  const safeId = (group?.id || 'schedule').replace(/[^a-z0-9-_]/gi, '_');
  const filename = `${safeId}_${isGuest ? 'wholeseller' : tier}_${dateStr}.pdf`;
  return downloadReactPdfBlob(docEl, filename);
}
