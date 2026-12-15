import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { generateDiscreetBatchCode } from '../src/utils/discreetBatchHelper.js';

test('generateDiscreetBatchCode never emits double hyphens for masked or eu-gmp suppliers', () => {
  for (const supplier of ['supplier-eu-gmp-1', 'eu-gmp', 'atlas', 'supplier-lotusland', '', null]) {
    const code = generateDiscreetBatchCode({ slug: 'glow', dose: '10 mg', supplier });
    assert.equal(code.includes('--'), false, `Double hyphen found in ${code} for supplier=${supplier}`);
    assert.match(code, /^[A-Z0-9]+-MED-GLW10-\d{4}$/);
  }
});

test('MonographPreviewModal uses live @pdfme PDF iframe preview instead of legacy HTML label mockups', () => {
  const src = fs.readFileSync(
    path.join(process.cwd(), 'src/components/product/MonographPreviewModal.jsx'),
    'utf8'
  );
  assert.equal(src.includes('ATLAS CLINICAL LAB'), false);
  assert.equal(src.includes('For Research &amp; Clinical Administration'), false);
  assert.equal(src.includes('Reconstitute: 2.0 mL BAC Water'), false);
  assert.match(src, /<iframe[\s\S]*clientPreviewUrl/);
  assert.match(src, /<iframe[\s\S]*shippingPreviewUrl/);
  assert.match(src, /canSeeShippingLabel/);
});
