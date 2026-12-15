import React from 'react';
import {
  NORMA_HELLAS_METADATA,
  NORMA_HELLAS_IMPORTS,
  getNormaHellasProcurementStats,
} from '@/services/normaHellasProcurementService';
import { AtlasGenericReportDocument, renderReactPdfBlob } from '../../pdf/index.js';

/**
 * Institutional A4 PDF statement generator for Norma Hellas S.A. imports
 * reconciled for Magenta Pharma Medicine Trading LLC (AtlasPdfKit).
 */
export async function buildNormaHellasStatementPdfBlob({ isEs = false } = {}) {
  const stats = getNormaHellasProcurementStats();
  const title = isEs
    ? 'Conciliación Oficial de Importaciones: Norma Hellas ➔ Magenta Pharma'
    : 'Official Procurement Statement: Norma Hellas ➔ Magenta Pharma';
  const subtitle = isEs
    ? 'Producto: Testosterone Enanthate / Norma 250mg/mL (Ampollas 1 mL) · Historial Órdenes 1 al 7'
    : 'Product: Testosterone Enanthate / Norma 250mg/mL (1 mL Ampoules) · Historical Orders 1 to 7';

  const sections = [
    {
      title: isEs ? 'Consignatario y Corredor Logístico' : 'Consignee & Corridor Details',
      columns: [
        { key: 'role', label: isEs ? 'Entidad' : 'Entity', flex: 1 },
        { key: 'details', label: isEs ? 'Detalles' : 'Details', flex: 2.5 },
      ],
      rows: [
        {
          role: isEs ? 'Receptor / Cliente' : 'Consignee / Client',
          details: `${NORMA_HELLAS_METADATA.buyer.name} · TRN: ${NORMA_HELLAS_METADATA.buyer.trn} · ${NORMA_HELLAS_METADATA.buyer.address}`,
        },
        {
          role: isEs ? 'Proveedor / Fabricante' : 'Supplier / Manufacturer',
          details: `${NORMA_HELLAS_METADATA.supplierName} (${NORMA_HELLAS_METADATA.supplierAddress}) · ${NORMA_HELLAS_METADATA.manufacturer}`,
        },
        {
          role: isEs ? 'Corredor' : 'Fulfillment Corridor',
          details: `${NORMA_HELLAS_METADATA.importerCorridor.name} (TRN: ${NORMA_HELLAS_METADATA.importerCorridor.trn})`,
        },
      ],
    },
    {
      title: isEs ? 'Historial de Órdenes (1 al 7)' : 'Import Order History (1–7)',
      columns: [
        { key: 'order', label: 'Order #', flex: 0.8 },
        { key: 'date', label: isEs ? 'Fecha' : 'Date', flex: 1 },
        { key: 'qty', label: isEs ? 'Cantidad' : 'Quantity', flex: 1 },
        { key: 'batch', label: isEs ? 'Lote' : 'Batch', flex: 1.2 },
        { key: 'status', label: isEs ? 'Estado' : 'Status', flex: 1 },
      ],
      rows: (Array.isArray(NORMA_HELLAS_IMPORTS) ? NORMA_HELLAS_IMPORTS : []).map((ord, idx) => ({
        order: String(ord.orderNumber || ord.id || idx + 1),
        date: String(ord.date || ord.orderDate || '—'),
        qty: String(ord.quantity || ord.units || ord.packs || '—'),
        batch: String(ord.batch || ord.batchNumber || '—'),
        status: String(ord.status || 'reconciled'),
      })),
    },
  ];

  const calloutItems = [
    `Total Orders: ${stats.totalOrders ?? NORMA_HELLAS_IMPORTS?.length ?? 7}`,
    `Total Units / Packs: ${stats.totalUnits ?? stats.totalPacks ?? '—'}`,
    `Corridor: ${NORMA_HELLAS_METADATA.importerCorridor.name}`,
  ];

  const docEl = React.createElement(AtlasGenericReportDocument, {
    eyebrow: 'ATLAS HEALTH SERVICES · B2B PROCUREMENT & RECONCILIATION',
    title,
    subtitle,
    documentCode: 'DOC-NORMA-MAGENTA',
    badges: ['Testosterone Enanthate 250mg/mL', 'UAE MOH Import Control'],
    calloutTitle: isEs ? 'Resumen de Conciliación' : 'Reconciliation Summary',
    calloutItems,
    sections,
  });

  return renderReactPdfBlob(docEl);
}
