/**
 * Kuwait & Qatar Customs Pack PDF Generators (AtlasPdfKit)
 * -----------------------------------------------------------------------------
 * Generates:
 *  1. Customs Product Datasheet PDF
 *  2. Pro-Forma Invoice PDF (PFI-YYYYMMDD-XX for personal use / customs clearance)
 */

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
  const React = (await import('react')).default;
  const { AtlasCustomsPackDocument, downloadReactPdfBlob } = await import('../../pdf/index.js');

  const invNo = invoiceNumber || buildDefaultProFormaNumber();
  const invDateStr = invoiceDate || formatLongDate(new Date());

  const normalizedItems = (Array.isArray(items) && items.length > 0 ? items : [{}]).map((it, idx) => {
    const qty = Number(it.qty) > 0 ? Number(it.qty) : 1;
    const weight = Number(it.weightKg) >= 0 ? Number(it.weightKg) : 0.2;
    const unitVal = Number(it.unitValue) >= 0 ? Number(it.unitValue) : 15;
    const lineVal = qty * unitVal;
    return {
      idx: idx + 1,
      description: `${it.description || it.shippingTitle || 'Topical Skin Care Cream (60 mL)'} (HS ${it.hsCode || '3304.99'} · ${it.origin || 'Bulgaria'} · ${weight.toFixed(1)} kg)`,
      qty: String(qty),
      unitPrice: `${currencySymbol}${unitVal.toFixed(2)}`,
      total: `${currencySymbol}${lineVal.toFixed(2)}`,
      rawWeight: qty * weight,
      rawLineVal: lineVal,
    };
  });

  const totalWeight = normalizedItems.reduce((acc, r) => acc + r.rawWeight, 0);
  const subtotal = normalizedItems.reduce((acc, r) => acc + r.rawLineVal, 0);
  const freightNum = Number(freight) || 0;
  const declaredTotal = subtotal + freightNum;

  const sections = [
    {
      title: 'Shipment & Parties',
      rows: [
        { field: 'Invoice / Date', value: `${invNo} · ${invDateStr}` },
        {
          field: 'Shipper (From)',
          value: [shipper.name || 'Mediluxe / Atlas Dispatch', shipper.address || 'Dubai, UAE', shipper.phone || '', shipper.email || ''].filter(Boolean).join(' · '),
        },
        {
          field: 'Consignee (To)',
          value: [consignee.name || '[Recipient Name]', consignee.address || destinationCountry, consignee.phone ? `Tel: ${consignee.phone}` : '', consignee.civilId ? `Civil ID: ${consignee.civilId}` : ''].filter(Boolean).join(' · '),
        },
        { field: 'Carrier & Route', value: `${carrier} · From ${shippingFrom} to ${destinationCountry}` },
      ],
    },
  ];

  const totals = [
    `Total Net Weight: ${totalWeight.toFixed(1)} kg`,
    `Subtotal: ${currencySymbol}${subtotal.toFixed(2)} · Freight: ${currencySymbol}${freightNum.toFixed(2)} · Declared Total: ${currencySymbol}${declaredTotal.toFixed(2)}`,
    'Customs Declaration: Contents intended for personal use only and not for commercial resale.',
  ];

  const outFile = fileName || `${invNo}_${destinationCountry}.pdf`;
  const docEl = React.createElement(AtlasCustomsPackDocument, {
    mode: 'proforma',
    title: `PRO-FORMA INVOICE · ${invNo}`,
    subtitle: `${destinationCountry} Customs Clearance · ${invDateStr}`,
    documentCode: invNo,
    sections,
    items: normalizedItems,
    totals,
  });

  await downloadReactPdfBlob(docEl, outFile);
  return { fileName: outFile, invoiceNumber: invNo, declaredTotal, totalWeight };
}
