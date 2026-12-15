import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveProductDomain } from '../src/lib/products/productTypeResolver.js';

test('Fagron excipients, carrier oils, and Custom / Magistral raw APIs resolve to raw_api (never peptide)', () => {
  const cases = [
    {
      slug: 'virgin-olive-oil',
      product: {
        name: 'Virgin Olive Oil',
        supplierItemId: 'Fagron__33116-09',
        subcategory: 'Compounding Base / Vehicle',
        type: 'finished_product',
        variants: [{ dosage: 'Custom / Magistral', presentation: 'Vial' }],
      },
    },
    {
      slug: 'ammonia-solution',
      product: {
        name: 'Ammonia Solution',
        type: 'finished_product',
        variants: [{ dosage: 'Custom / Magistral', presentation: 'Vial' }],
      },
    },
    {
      slug: 'anhydrous-lanolin',
      product: {
        name: 'Anhydrous Lanolin',
        importBatch: 'Fagron Expiry-Aware API & Compounding Inventory',
        type: 'finished_product',
      },
    },
    {
      slug: '5-htp',
      product: {
        name: '5-HTP',
        type: 'raw_material',
        variants: [{ dosage: 'Custom / Magistral', presentation: 'Lyophilized Vial' }],
      },
    },
    {
      slug: 'alpha-lipoic-acid',
      product: {
        name: 'Alpha-Lipoic Acid (ALA Pure API)',
        atlasGoalTags: ['Compounding Operations'],
      },
    },
  ];

  for (const tc of cases) {
    const resolved = resolveProductDomain(tc.product, tc.slug);
    assert.equal(resolved.domain, 'raw_api', `Expected ${tc.slug} to resolve to raw_api, got ${resolved.domain}`);
    assert.equal(resolved.isRawApi, true, `Expected ${tc.slug} isRawApi === true`);
  }
});

test('Genuine peptide vials continue resolving to peptide domain', () => {
  const peptides = [
    { slug: 'glow', product: { name: 'GLOW', dosage: 'BPC-157 10 mg + TB-500 10 mg + GHK-Cu 75 mg', variants: [{ dosage: '10 mg + 10 mg + 75 mg', status: 'published' }] } },
    { slug: 'bpc-157', product: { name: 'BPC-157', dosage: '10 mg', variants: [{ dosage: '10 mg', status: 'published' }] } },
    { slug: 'tirzepatide', product: { name: 'Tirzepatide', dosage: '30 mg', variants: [{ dosage: '30 mg', status: 'published' }] } },
  ];

  for (const tc of peptides) {
    const resolved = resolveProductDomain(tc.product, tc.slug);
    assert.equal(resolved.domain, 'peptide', `Expected ${tc.slug} to remain peptide, got ${resolved.domain}`);
    assert.equal(resolved.isRawApi, false);
  }
});
