import React from 'react';
import { AtlasPriceScheduleDocument, renderReactPdfBlob } from '../../pdf/index.js';

/**
 * Generates a PDF blob for the Wholesaler Catalog Creator using AtlasPdfKit.
 */
export async function generateCatalogPdf(catalogData, publishOptions = {}, tenantInfo = {}, callbacks = {}) {
  const { onProgress = () => {} } = callbacks;
  onProgress({ step: 'init', progress: 15, message: 'Initializing AtlasPdfKit...' });

  const products = catalogData?.cartProductsSnapshot || catalogData?.selectedProducts || [];
  const showPrices = publishOptions?.showPrices !== false;
  const currency = publishOptions?.currency || 'EUR';
  const dateStr = new Date().toISOString().slice(0, 10);

  const columns = showPrices
    ? [
        { key: 'sku', label: 'SKU', flex: 1 },
        { key: 'name', label: 'Product', flex: 2.2 },
        { key: 'dosage', label: 'Dosage', flex: 1 },
        { key: 'presentation', label: 'Format', flex: 1 },
        { key: 'price', label: `Price (${currency})`, flex: 1 },
      ]
    : [
        { key: 'sku', label: 'SKU', flex: 1 },
        { key: 'name', label: 'Product', flex: 2.5 },
        { key: 'dosage', label: 'Dosage', flex: 1.1 },
        { key: 'presentation', label: 'Format', flex: 1.2 },
      ];

  const rows = products.map((p, idx) => ({
    sku: String(p.sku || p.id || `SKU-${idx + 1}`),
    name: String(p.name || p.displayName || 'Peptide'),
    dosage: String(p.dosage || p.dose || '—'),
    presentation: String(p.presentation || p.format || 'Vial'),
    price: p.price != null ? `${p.price} ${currency}` : 'On Request',
  }));

  onProgress({ step: 'render', progress: 75, message: 'Rendering PDF pages...' });

  const docEl = React.createElement(AtlasPriceScheduleDocument, {
    title: catalogData?.title || `${tenantInfo?.name || 'Atlas Health'} — Product Catalog`,
    subtitle: catalogData?.description || 'Custom B2B Product Catalog',
    documentRef: `CAT-${dateStr}`,
    issuedDate: dateStr,
    tierLabel: publishOptions?.pdfTemplate ? `${String(publishOptions.pdfTemplate).toUpperCase()} EDITION` : 'STANDARD EDITION',
    currency,
    scopeNote: `${rows.length} SKUs`,
    supplier: tenantInfo?.name || 'Atlas Verified Network',
    columns,
    rows,
    isGuest: !showPrices,
  });

  const blob = await renderReactPdfBlob(docEl);
  onProgress({ step: 'complete', progress: 100, message: 'Done!' });
  return blob;
}

export function downloadPdfBlob(blob, filename = 'catalog.pdf') {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export { generateCatalogExcel, downloadExcelBlob } from './excelRenderer.js';
