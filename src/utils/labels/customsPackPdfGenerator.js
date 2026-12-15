/**
 * Kuwait & Qatar Customs Pack PDF Generators
 * -----------------------------------------------------------------------------
 * Generates:
 *  1. Customs Product Datasheet PDF (matching Pharmapolis / Atlas customs format)
 *  2. Pro-Forma Invoice PDF (PFI-YYYYMMDD-XX for personal use / customs clearance)
 */

const NAVY = [0, 54, 102]; // #003666
const SLATE_TEXT = [30, 41, 59];
const MUTED_TEXT = [100, 116, 139];
const BORDER_COLOR = [203, 213, 225];
const LIGHT_BG = [248, 250, 252];

function formatLongDate(date = new Date()) {
  try {
    return new Date(date).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function buildDefaultProFormaNumber(date = new Date(), seq = 1) {
  const d = new Date(date);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `PFI-${yyyy}${mm}${dd}-${String(seq).padStart(2, '0')}`;
}

/**
 * 1. Generates the Customs Product Datasheet PDF (one clean numbered table per item).
 */
export async function generateCustomsDatasheetPdf(items = [], options = {}) {
  const list = Array.isArray(items) && items.length > 0 ? items : [{}];
  const fileName = options.fileName || `Customs_Datasheet_${options.rxCode || 'Shipment'}.pdf`;

  try {
    const React = (await import('react')).default;
    const { AtlasCustomsPackDocument, downloadReactPdfBlob } = await import('../../pdf/index.js');
    const sections = list.map((item, idx) => {
      const title = item.shortTitle || item.shippingTitle || item.name || `Item ${idx + 1}`;
      const fullProductName =
        item.fullProductName ||
        item.shippingTitle ||
        `${title}${item.volume ? ` — ${item.volume}` : ''}`;
      const manufacturer =
        item.manufacturer ||
        'Pharmapolis Compounding Pharmacy, 1A Arhimandrit Evlogi Street, 4013 Plovdiv, Bulgaria';
      const ingredients =
        item.ingredients ||
        'Aqua (Water), Glycerin, Caprylic/Capric Triglyceride, Glyceryl Stearate, Butyrospermum Parkii (Shea) Butter, Dimethicone, Tocopherol (Vitamin E), Ethylhexylglycerin. (Alcohol-Free)';
      const directions =
        item.directions || 'Apply as directed topically to clean, dry skin.';
      const storage =
        item.storage || 'Protect from direct light and moisture.';

      return {
        title: `${idx + 1}. ${title}`,
        rows: [
          { field: 'Product Name', value: fullProductName },
          { field: 'Manufacturer', value: manufacturer },
          { field: 'Ingredients', value: ingredients },
          { field: 'Directions / Posology', value: `${directions} · Storage: ${storage}` },
        ],
      };
    });

    const docEl = React.createElement(AtlasCustomsPackDocument, {
      mode: 'datasheet',
      title: `Customs Product Datasheet${options.rxCode ? ` · #${options.rxCode}` : ''}`,
      subtitle: `${list.length} item${list.length === 1 ? '' : 's'} · Personal Use / Customs Clearance`,
      documentCode: options.rxCode ? `RX ${options.rxCode}` : '',
      sections,
    });
    await downloadReactPdfBlob(docEl, fileName);
    return fileName;
  } catch (err) {
    console.warn('[generateCustomsDatasheetPdf] React-PDF fallback to jsPDF:', err);
  }

  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let cursorY = 18;

  list.forEach((item, idx) => {
    if (cursorY > 230) {
      doc.addPage();
      cursorY = 18;
    }

    const title = item.shortTitle || item.shippingTitle || item.name || `Item ${idx + 1}`;
    const fullProductName =
      item.fullProductName ||
      item.shippingTitle ||
      `${title}${item.volume ? ` — ${item.volume}` : ''}`;
    const manufacturer =
      item.manufacturer ||
      'Pharmapolis Compounding Pharmacy, 1A Arhimandrit Evlogi Street, 4013 Plovdiv, Bulgaria';
    const ingredients =
      item.ingredients ||
      'Aqua (Water), Glycerin, Caprylic/Capric Triglyceride, Glyceryl Stearate, Butyrospermum Parkii (Shea) Butter, Dimethicone, Tocopherol (Vitamin E), Ethylhexylglycerin. (Alcohol-Free)';
    const directions =
      item.directions || 'Apply as directed topically to clean, dry skin.';
    const storage =
      item.storage || 'Protect from direct light and moisture.';

    // Left accent bar + Section heading
    doc.setFillColor(...NAVY);
    doc.rect(14, cursorY - 4.5, 1.5, 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...NAVY);
    doc.text(`${idx + 1}. ${title}`, 18, cursorY);

    autoTable(doc, {
      startY: cursorY + 4,
      margin: { left: 14, right: 14 },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 9.5,
        textColor: SLATE_TEXT,
        lineColor: BORDER_COLOR,
        lineWidth: 0.25,
        cellPadding: 3.5,
        valign: 'top',
      },
      columnStyles: {
        0: { cellWidth: 44, fontStyle: 'bold', fillColor: LIGHT_BG, textColor: NAVY },
        1: { cellWidth: 'auto', fillColor: [255, 255, 255] },
      },
      body: [
        ['Product Name', fullProductName],
        ['Manufacturer', manufacturer],
        ['Ingredients', ingredients],
        ['Directions / Posology', `• ${directions}\n• Storage: ${storage}`],
      ],
    });

    cursorY = (doc.lastAutoTable?.finalY || cursorY + 60) + 12;
  });

  doc.save(fileName);
  return fileName;
}

/**
 * 2. Generates the Pro-Forma Invoice PDF for Customs Clearance (Kuwait / Qatar).
 */
export async function generateProFormaInvoicePdf({
  invoiceNumber,
  invoiceDate,
  shipper = {},
  consignee = {},
  items = [],
  freight = 0,
  currencySymbol = '€',
  carrier = 'FedEx Express',
  shippingFrom = 'Dubai, UAE',
  destinationCountry = 'Kuwait',
  fileName,
} = {}) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const invNo = invoiceNumber || buildDefaultProFormaNumber();
  const invDateStr = invoiceDate || formatLongDate(new Date());

  // Header Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...NAVY);
  doc.text('PRO-FORMA INVOICE', 14, 22);

  // Invoice Meta Box (Top Right)
  autoTable(doc, {
    startY: 13,
    margin: { left: 128, right: 14 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.5,
      lineColor: BORDER_COLOR,
      lineWidth: 0.25,
      textColor: SLATE_TEXT,
    },
    columnStyles: {
      0: { cellWidth: 28, fontStyle: 'bold', fillColor: LIGHT_BG, textColor: MUTED_TEXT },
      1: { cellWidth: 40, fillColor: [255, 255, 255] },
    },
    body: [
      ['INVOICE NO:', invNo],
      ['DATE:', invDateStr],
    ],
  });

  // Shipper vs Consignee Box
  const shipperLines = [
    shipper.name || 'Mediluxe / Atlas Dispatch',
    shipper.address || 'Dubai, United Arab Emirates',
    shipper.country || 'United Arab Emirates',
    shipper.phone ? `Phone: ${shipper.phone}` : '',
    shipper.email ? `Email: ${shipper.email}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const consigneeLines = [
    consignee.name || '[Recipient Name]',
    consignee.address || `[Recipient Address, ${destinationCountry}]`,
    consignee.country || destinationCountry,
    `Phone: ${consignee.phone || '[Recipient Phone]'}`,
    `Civil ID #: ${consignee.civilId || '[Recipient Civil ID #]'}`,
  ]
    .filter(Boolean)
    .join('\n');

  autoTable(doc, {
    startY: 34,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      cellPadding: 2.8,
    },
    bodyStyles: {
      fontSize: 9,
      textColor: SLATE_TEXT,
      cellPadding: 3.5,
      lineColor: BORDER_COLOR,
      lineWidth: 0.25,
    },
    head: [['SHIPPER (FROM)', 'CONSIGNEE / RECIPIENT (TO)']],
    body: [[shipperLines, consigneeLines]],
  });

  const normalizedItems = (Array.isArray(items) && items.length > 0 ? items : [{}]).map((it, idx) => {
    const qty = Number(it.qty) > 0 ? Number(it.qty) : 1;
    const weight = Number(it.weightKg) >= 0 ? Number(it.weightKg) : 0.2;
    const unitVal = Number(it.unitValue) >= 0 ? Number(it.unitValue) : 15;
    const lineVal = qty * unitVal;
    return {
      idx: idx + 1,
      description: it.description || it.shippingTitle || 'Topical Skin Care Cream (60 mL)',
      hsCode: it.hsCode || '3304.99',
      origin: it.origin || 'Bulgaria',
      qty,
      weight,
      unitVal,
      lineVal,
    };
  });

  const totalWeight = normalizedItems.reduce((acc, r) => acc + r.qty * r.weight, 0);
  const subtotal = normalizedItems.reduce((acc, r) => acc + r.lineVal, 0);
  const freightNum = Number(freight) || 0;
  const declaredTotal = subtotal + freightNum;

  autoTable(doc, {
    startY: (doc.lastAutoTable?.finalY || 72) + 6,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      cellPadding: 2.6,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: SLATE_TEXT,
      cellPadding: 2.8,
      lineColor: BORDER_COLOR,
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 20, halign: 'center' },
      3: { cellWidth: 22, halign: 'center' },
      4: { cellWidth: 12, halign: 'center' },
      5: { cellWidth: 18, halign: 'center' },
      6: { cellWidth: 20, halign: 'right' },
      7: { cellWidth: 22, halign: 'right' },
    },
    head: [['#', 'FULL ITEM DESCRIPTION', 'HS CODE', 'ORIGIN', 'QTY', 'WEIGHT', 'UNIT VALUE', 'TOTAL VALUE']],
    body: [
      ...normalizedItems.map((r) => [
        String(r.idx),
        r.description,
        r.hsCode,
        r.origin,
        String(r.qty),
        `${r.weight.toFixed(1)} kg`,
        `${currencySymbol}${r.unitVal.toFixed(2)}`,
        `${currencySymbol}${r.lineVal.toFixed(2)}`,
      ]),
      [{ content: 'Total Net Weight:', colSpan: 7, styles: { halign: 'right', fontStyle: 'bold' } }, { content: `${totalWeight.toFixed(1)} kg`, styles: { halign: 'right', fontStyle: 'bold' } }],
      [{ content: 'Subtotal:', colSpan: 7, styles: { halign: 'right', fontStyle: 'bold' } }, { content: `${currencySymbol}${subtotal.toFixed(2)}`, styles: { halign: 'right', fontStyle: 'bold' } }],
      [{ content: 'Freight / Shipping:', colSpan: 7, styles: { halign: 'right', fontStyle: 'bold' } }, { content: `${currencySymbol}${freightNum.toFixed(2)}`, styles: { halign: 'right', fontStyle: 'bold' } }],
      [{ content: 'Declared Total:', colSpan: 7, styles: { halign: 'right', fontStyle: 'bold', fillColor: LIGHT_BG } }, { content: `${currencySymbol}${declaredTotal.toFixed(2)}`, styles: { halign: 'right', fontStyle: 'bold', fillColor: LIGHT_BG } }],
    ],
  });

  const afterTableY = (doc.lastAutoTable?.finalY || 140) + 8;

  // Customs Declaration Box
  autoTable(doc, {
    startY: afterTableY,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 3.5,
      fillColor: LIGHT_BG,
      lineColor: BORDER_COLOR,
      lineWidth: 0.25,
      textColor: SLATE_TEXT,
    },
    body: [
      [
        'Customs Declaration:\nI declare that the information contained in this pro-forma invoice is true and correct. The contents of this shipment are intended for personal use only and not for commercial resale.',
      ],
    ],
  });

  // Carrier & Export Reason Box
  autoTable(doc, {
    startY: (doc.lastAutoTable?.finalY || afterTableY + 20) + 4,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    styles: {
      fontSize: 8.2,
      cellPadding: 3,
      fillColor: [255, 255, 255],
      lineColor: BORDER_COLOR,
      lineWidth: 0.25,
      textColor: NAVY,
      fontStyle: 'bold',
    },
    body: [
      [
        `Carrier: ${carrier}  |  Shipping From: ${shippingFrom}  |  Destination: ${destinationCountry}\nFOR CUSTOMS CLEARANCE / PERSONAL SHIPMENT ONLY  |  EXPORT REASON: PERSONAL USE ONLY`,
      ],
    ],
  });

  const sigY = (doc.lastAutoTable?.finalY || 210) + 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...NAVY);
  doc.text('SHIPPER SIGNATURE & DATE:', 14, sigY);
  doc.setDrawColor(...SLATE_TEXT);
  doc.line(62, sigY, 128, sigY);

  // Page footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED_TEXT);
  doc.text('Pro-Forma Invoice - Personal Shipment', 14, 286);
  doc.text('Page 1 of 1', 196, 286, { align: 'right' });

  const outFile = fileName || `${invNo}_${destinationCountry}.pdf`;
  doc.save(outFile);
  return { fileName: outFile, invoiceNumber: invNo, declaredTotal, totalWeight };
}
