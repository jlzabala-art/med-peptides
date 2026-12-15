/**
 * pdfmeLabelRenderer.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Exact-millimeter declarative thermal/A4 label generator powered by @pdfme/generator.
 * Replaces manual coordinate drawing with JSON schemas in mm (text + native QR).
 */

export function buildPdfmeLabelTemplate({
  widthMm = 75,
  heightMm = 45,
  paddingMm = 3,
} = {}) {
  const safeW = Math.max(20, Number(widthMm) || 75);
  const safeH = Math.max(15, Number(heightMm) || 45);
  const pad = Math.max(1, Number(paddingMm) || 3);
  const qrSize = Math.min(18, Math.max(10, safeH - pad * 2 - 12));
  const textWidth = Math.max(12, safeW - pad * 2 - qrSize - 4);

  return {
    basePdf: {
      width: safeW,
      height: safeH,
      padding: [pad, pad, pad, pad],
    },
    schemas: [
      [
        {
          name: 'title',
          type: 'text',
          position: { x: pad, y: pad },
          width: textWidth,
          height: 6,
          fontSize: 9,
          fontColor: '#003666',
        },
        {
          name: 'patient',
          type: 'text',
          position: { x: pad, y: pad + 7 },
          width: textWidth,
          height: 5,
          fontSize: 8,
          fontColor: '#202124',
        },
        {
          name: 'meta',
          type: 'text',
          position: { x: pad, y: pad + 13 },
          width: textWidth,
          height: Math.max(8, safeH - pad * 2 - 14),
          fontSize: 7,
          fontColor: '#475569',
        },
        {
          name: 'qr',
          type: 'qrcode',
          position: { x: safeW - pad - qrSize, y: pad },
          width: qrSize,
          height: qrSize,
        },
      ],
    ],
  };
}

export async function renderPdfmeLabelBlob(labelData = {}, dimensions = {}) {
  const [{ generate }, { text, qrcode }] = await Promise.all([
    import('@pdfme/generator'),
    import('@pdfme/schemas'),
  ]);

  const template = buildPdfmeLabelTemplate(dimensions);
  const inputs = [
    {
      title: String(labelData.productName || labelData.title || 'Compounded Formulation'),
      patient: String(labelData.patientName || 'Patient'),
      meta: [
        labelData.rxCode ? `Rx #${labelData.rxCode}` : '',
        labelData.batchNumber ? `Lot: ${labelData.batchNumber}` : '',
        labelData.expiryDate ? `BUD: ${labelData.expiryDate}` : '',
        labelData.storage ? `Storage: ${labelData.storage}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
      qr: String(labelData.qrUrl || labelData.verifyUrl || 'https://www.atlashealth-services.com'),
    },
  ];

  const pdfBytes = await generate({
    template,
    inputs,
    plugins: { text, qrcode },
  });
  return new Blob([pdfBytes], { type: 'application/pdf' });
}
