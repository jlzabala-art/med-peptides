import test from 'node:test';
import assert from 'node:assert/strict';
import { buildVialLabelFields, renderPdfmeVialLabelBytes } from '../src/pdf/pdfmeLabelRenderer.js';

const ARCHETYPES = [
  {
    label: 'GLOW multi-peptide blend',
    product: {
      id: 'glow',
      slug: 'glow',
      name: 'GLOW · Lotusland',
      casNumber: 'Mixed',
      variants: [
        {
          dosage: 'BPC-157 15 mg + TB-500 15 mg + GHK-Cu 100 mg',
          purity: 'HPLC >= 99.0%',
          presentation: 'Vial',
        },
      ],
    },
    options: { batchNumber: 'AS-BIO-GLW157-2612' },
    expectHeader: 'LYOPHILIZED VIAL',
    checkExtra: (fields) => {
      assert.equal(fields.metaLine.includes('CAS'), false, 'Blend should omit CAS: Mixed');
      assert.equal(fields.metaLine.includes('Vial'), false, 'Should not duplicate Vial in metaLine');
      assert.match(fields.diluentLine, /3\.0 mL BAC Water/);
      assert.equal(fields.diluentLine.includes('mg/mL'), false, 'Blend must not show single-active mg/mL');
    },
  },
  {
    label: 'Tirzepatide 30 mg single high-dose vial',
    product: {
      id: 'tirzepatide',
      slug: 'tirzepatide',
      name: 'Tirzepatide',
      casNumber: '2023788-19-2',
      variants: [{ dosage: '30 mg', purity: 'HPLC >= 99.2%', presentation: 'Lyophilized Powder' }],
    },
    options: { batchNumber: 'RP-LOT-TIRZ-30' },
    expectHeader: 'LYOPHILIZED VIAL',
    checkExtra: (fields) => {
      assert.match(fields.metaLine, /CAS: 2023788-19-2/);
      assert.match(fields.diluentLine, /Ref\. 3\.0 mL BAC \(10 mg\/mL\)/);
      assert.equal(fields.batchLine.includes('LOT'), false);
    },
  },
  {
    label: 'HGH 10 IU vial',
    product: {
      id: 'hgh',
      slug: 'hgh',
      name: 'Somatropin (HGH)',
      casNumber: '12629-01-5',
      variants: [{ dosage: '10 IU', purity: 'HPLC >= 99.0%', presentation: 'Vial' }],
    },
    options: { batchNumber: 'AS-CLIN-HGH10' },
    expectHeader: 'LYOPHILIZED VIAL',
    checkExtra: (fields) => {
      assert.match(fields.diluentLine, /1\.0-2\.0 mL BAC Water/);
      assert.equal(fields.batchLine.includes('CLIN'), false);
    },
  },
  {
    label: 'Semax Nasal Spray',
    product: {
      id: 'semax',
      slug: 'semax',
      name: 'Semax',
      casNumber: '80714-61-0',
      variants: [{ dosage: '30 mg', presentation: 'Nasal Spray' }],
    },
    options: {},
    expectHeader: 'METERED NASAL SPRAY',
    checkExtra: (fields) => {
      assert.match(fields.diluentLine, /intranasal spray/i);
    },
  },
  {
    label: 'Retatrutide Multi-Dose Pen',
    product: {
      id: 'retatrutide',
      slug: 'retatrutide',
      name: 'Retatrutide',
      casNumber: '2381089-83-2',
      variants: [{ dosage: '10 mg', presentation: 'Multi-Dose Pen' }],
    },
    options: {},
    expectHeader: 'MULTI-DOSE PEN',
    checkExtra: (fields) => {
      assert.match(fields.diluentLine, /SubQ pen/i);
    },
  },
];

for (const tc of ARCHETYPES) {
  test(`buildVialLabelFields enforces clean non-clinical content for ${tc.label}`, () => {
    const fields = buildVialLabelFields(tc.product, tc.options);
    const allText = Object.values(fields).join(' | ');

    assert.equal(fields.headerLeft, tc.expectHeader);
    assert.equal(fields.headerRight, '');
    const printableText = Object.entries(fields)
      .filter(([k]) => k !== 'qrUrl')
      .map(([, v]) => v)
      .join(' | ');
    assert.equal(/atlas\s*health/i.test(printableText), false, `Found "Atlas Health" in ${tc.label}: ${printableText}`);
    assert.equal(/\bclinical\b/i.test(allText), false, `Found "clinical" in ${tc.label}: ${allText}`);
    assert.equal(/\beu\s*gmp\b/i.test(allText), false, `Found "EU GMP" in ${tc.label}: ${allText}`);
    assert.equal(/lotusland/i.test(allText), false, `Found "Lotusland" in ${tc.label}`);
    assert.equal(fields.doseLine.toLowerCase().includes('purity'), false, 'doseLine must not duplicate purity');

    const hplcCount = (allText.match(/HPLC|Purity/gi) || []).length;
    assert.ok(hplcCount <= 1, `Expected purity/HPLC at most once, found ${hplcCount} in: ${allText}`);

    tc.checkExtra(fields);
  });
}

test('renderPdfmeVialLabelBytes generates a valid @pdfme PDF for GLOW', async () => {
  const bytes = await renderPdfmeVialLabelBytes(ARCHETYPES[0].product, ARCHETYPES[0].options);
  assert.ok(bytes instanceof Uint8Array);
  assert.ok(bytes.length > 1000, `Expected PDF > 1000 bytes, got ${bytes.length}`);
  const header = Buffer.from(bytes.slice(0, 5)).toString('ascii');
  assert.equal(header, '%PDF-');
});
