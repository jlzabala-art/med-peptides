/**
 * Canonical pdfme JSON label & certificate templates for Atlas Health Services.
 * Compatible with @pdfme/common@4.5.2, @pdfme/generator@4.5.2, @pdfme/ui@4.5.2.
 */

export const PDFME_PRESET_TEMPLATES = Object.freeze({
  vial_50x25: {
    id: 'vial_50x25',
    name: 'Vial Label (50 x 25 mm)',
    description: 'Lyophilized peptide / sterile vial label with compound, strength, lot, expiry, and QR.',
    sampleInput: {
      compound: 'BPC-157 Lyophilized',
      strength: '5 mg / vial · Sterile',
      lotExp: 'LOT AT-2612 · EXP 12/2027',
      storage: 'Store 2-8 C · Protect from light',
      qr: 'https://www.atlashealth-services.com/verify/AT-2612',
    },
    template: {
      basePdf: { width: 50, height: 25, padding: [2, 2, 2, 2] },
      schemas: [
        [
          {
            name: 'compound',
            type: 'text',
            position: { x: 2, y: 2 },
            width: 31,
            height: 6,
            fontSize: 9,
            fontColor: '#003666',
          },
          {
            name: 'strength',
            type: 'text',
            position: { x: 2, y: 8.5 },
            width: 31,
            height: 4.5,
            fontSize: 7,
            fontColor: '#202124',
          },
          {
            name: 'lotExp',
            type: 'text',
            position: { x: 2, y: 13.5 },
            width: 31,
            height: 4.5,
            fontSize: 6.5,
            fontColor: '#5f6368',
          },
          {
            name: 'storage',
            type: 'text',
            position: { x: 2, y: 18.5 },
            width: 31,
            height: 4,
            fontSize: 6,
            fontColor: '#1a73e8',
          },
          {
            name: 'qr',
            type: 'qrcode',
            position: { x: 34, y: 4 },
            width: 14,
            height: 14,
          },
        ],
      ],
    },
  },

  pharmacy_80x50: {
    id: 'pharmacy_80x50',
    name: 'Pharmacy Dispensing Label (80 x 50 mm)',
    description: 'Compounding pharmacy dispensing label with patient, Rx code, physician, posology, and QR.',
    sampleInput: {
      clinicBrand: 'ATLAS HEALTH SERVICES · FORMULATION LABEL',
      rxCode: 'RX-261201',
      patient: 'Patient: Elena Vance',
      doctor: 'Prescriber: Dr. M. Laurent',
      posology: 'Dosage: 250 mcg SC once daily in the evening for 30 days.',
      lotExp: 'LOT CMP-884 · BUD 03/2027 · Refrigerate 2-8 C',
      qr: 'https://www.atlashealth-services.com/rx/RX-261201',
    },
    template: {
      basePdf: { width: 80, height: 50, padding: [3, 3, 3, 3] },
      schemas: [
        [
          {
            name: 'clinicBrand',
            type: 'text',
            position: { x: 3, y: 3 },
            width: 56,
            height: 5,
            fontSize: 7.5,
            fontColor: '#003666',
          },
          {
            name: 'rxCode',
            type: 'text',
            position: { x: 3, y: 8.5 },
            width: 40,
            height: 6,
            fontSize: 10,
            fontColor: '#1a73e8',
          },
          {
            name: 'patient',
            type: 'text',
            position: { x: 3, y: 15.5 },
            width: 54,
            height: 5.5,
            fontSize: 8.5,
            fontColor: '#202124',
          },
          {
            name: 'doctor',
            type: 'text',
            position: { x: 3, y: 21.5 },
            width: 54,
            height: 5,
            fontSize: 7.5,
            fontColor: '#5f6368',
          },
          {
            name: 'posology',
            type: 'text',
            position: { x: 3, y: 27.5 },
            width: 54,
            height: 12,
            fontSize: 7.5,
            fontColor: '#202124',
          },
          {
            name: 'lotExp',
            type: 'text',
            position: { x: 3, y: 41 },
            width: 74,
            height: 5,
            fontSize: 6.5,
            fontColor: '#5f6368',
          },
          {
            name: 'qr',
            type: 'qrcode',
            position: { x: 60, y: 10 },
            width: 17,
            height: 17,
          },
        ],
      ],
    },
  },

  coa_certificate_a4: {
    id: 'coa_certificate_a4',
    name: 'Certificate of Analysis (A4)',
    description: 'A4 batch verification & HPLC purity summary certificate.',
    sampleInput: {
      header: 'ATLAS HEALTH SERVICES · CERTIFICATE OF ANALYSIS',
      batchId: 'Batch ID: AT-HPLC-2026-12',
      compound: 'Compound: BPC-157 (Acetate Salt) · 5 mg Lyophilized',
      purity: 'HPLC Purity: 99.4% · Endotoxin: < 0.5 EU/mg · Sterility: Pass',
      notes: 'Analytical batch verification · ISO 17025 methodology.',
      qr: 'https://www.atlashealth-services.com/verify/AT-HPLC-2026-12',
    },
    template: {
      basePdf: { width: 210, height: 297, padding: [15, 15, 15, 15] },
      schemas: [
        [
          {
            name: 'header',
            type: 'text',
            position: { x: 15, y: 18 },
            width: 145,
            height: 10,
            fontSize: 13,
            fontColor: '#003666',
          },
          {
            name: 'batchId',
            type: 'text',
            position: { x: 15, y: 34 },
            width: 140,
            height: 8,
            fontSize: 11,
            fontColor: '#1a73e8',
          },
          {
            name: 'compound',
            type: 'text',
            position: { x: 15, y: 46 },
            width: 175,
            height: 10,
            fontSize: 10.5,
            fontColor: '#202124',
          },
          {
            name: 'purity',
            type: 'text',
            position: { x: 15, y: 60 },
            width: 175,
            height: 12,
            fontSize: 10,
            fontColor: '#16a34a',
          },
          {
            name: 'notes',
            type: 'text',
            position: { x: 15, y: 76 },
            width: 175,
            height: 20,
            fontSize: 9.5,
            fontColor: '#5f6368',
          },
          {
            name: 'qr',
            type: 'qrcode',
            position: { x: 165, y: 18 },
            width: 28,
            height: 28,
          },
        ],
      ],
    },
  },
});

export function getPdfmeTemplateById(id) {
  return PDFME_PRESET_TEMPLATES[id] || PDFME_PRESET_TEMPLATES.vial_50x25;
}

/**
 * Generates a PDF Blob from any pdfme template + input array on the client.
 */
export async function generatePdfmeLabelBlob(template, inputs = []) {
  const [{ generate }, { text, barcodes, line, rectangle }] = await Promise.all([
    import('@pdfme/generator'),
    import('@pdfme/schemas'),
  ]);

  const pdfBytes = await generate({
    template,
    inputs: inputs.length > 0 ? inputs : [{}],
    plugins: {
      text,
      qrcode: barcodes.qrcode,
      line,
      rectangle,
    },
  });

  return new Blob([pdfBytes.buffer], { type: 'application/pdf' });
}
