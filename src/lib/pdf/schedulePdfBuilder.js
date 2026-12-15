import React from 'react';
import { AtlasPriceScheduleDocument, renderReactPdfBlob } from '../../pdf/index.js';

/**
 * Generates an A4 PDF Blob for any price schedule / catalog table using
 * declarative @react-pdf/renderer (AtlasPriceScheduleDocument).
 */
export async function buildSchedulePdfBlob({
  title = 'ATLAS HEALTH SERVICES — PRICE SCHEDULE',
  subtitle = '',
  metaLine = '',
  documentRef = '',
  currency = '',
  tierLabel = '',
  marketLabel = '',
  isGuest = false,
  accountLabel = null,
  head = [],
  body = [],
}) {
  const issuedDate = new Date().toISOString().slice(0, 10);
  const resolvedTierLabel =
    tierLabel || (isGuest ? 'Wholeseller Schedule (15%+15%)' : 'Authorized Partner Schedule');
  const fullTierBadge = marketLabel ? `${resolvedTierLabel} · ${marketLabel}` : resolvedTierLabel;

  const columns = (Array.isArray(head) ? head : []).map((label, idx) => ({
    key: `col_${idx}`,
    label: String(label ?? ''),
    flex: idx === 1 ? 2.2 : 1,
  }));

  const rows = (Array.isArray(body) ? body : []).map((row) => {
    const obj = {};
    const arr = Array.isArray(row) ? row : [];
    columns.forEach((col, idx) => {
      obj[col.key] = arr[idx] != null ? String(arr[idx]) : '—';
    });
    return obj;
  });

  const docEl = React.createElement(AtlasPriceScheduleDocument, {
    title,
    subtitle: subtitle || metaLine,
    documentRef,
    issuedDate,
    tierLabel: fullTierBadge,
    currency: currency || '—',
    scopeNote: `${rows.length} SKUs`,
    supplier: 'Atlas Verified Network',
    accountLabel,
    columns,
    rows,
    isGuest,
  });

  return renderReactPdfBlob(docEl);
}
