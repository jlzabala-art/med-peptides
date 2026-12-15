import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  resolveCanonicalDefaultVariant,
  resolveCanonicalVariantDosage,
} from '../src/lib/canonicalVariantResolver.js';
import { buildVialLabelFields } from '../src/pdf/pdfmeLabelRenderer.js';

test('GLOW default variant resolution ignores legacy bioniq_ at index 0 and selects published 75 mg GHK-Cu vial', () => {
  const glowProduct = {
    id: 'glow',
    slug: 'glow',
    name: 'GLOW',
    dosage: 'BPC-157 10 mg + TB-500 10 mg + GHK-Cu 75 mg (95 mg Total / Vial)',
    variants: [
      {
        id: 'bioniq_glow_stack_bundle-default',
        dosage: '50 mg + 10 mg + 10 mg',
        dose: '50 mg + 10 mg + 10 mg',
        status: 'active',
        presentation: 'vial',
      },
      {
        id: 'lotusland-glow-bpc-157-tb-500-ghk-10-mg-10-mg-75-mg',
        dosage: '10 mg + 10 mg + 75 mg',
        dose: '10 mg + 10 mg + 75 mg',
        status: 'published',
        presentation: 'vial',
      },
    ],
  };

  const selected = resolveCanonicalDefaultVariant(glowProduct);
  assert.equal(selected.id, 'lotusland-glow-bpc-157-tb-500-ghk-10-mg-10-mg-75-mg');

  const resolvedDose = resolveCanonicalVariantDosage(selected, glowProduct);
  assert.equal(resolvedDose, 'BPC-157 10 mg + TB-500 10 mg + GHK-Cu 75 mg');

  const fields = buildVialLabelFields(glowProduct, {
    targetVariant: selected,
    targetDose: resolvedDose,
  });
  assert.equal(fields.doseLine, 'Dose: BPC-157 10 mg + TB-500 10 mg + GHK-Cu 75 mg');
  assert.equal(fields.doseLine.includes('100 mg'), false);
});

test('resolveCanonicalDefaultVariant always honors explicit isPreferred: true', () => {
  const product = {
    id: 'cjc-1295-no-dac',
    dosage: '10 mg',
    variants: [
      { id: 'bioniq_cjc_30mg', dosage: '30 mg', status: 'active', presentation: 'vial' },
      { id: 'lotusland-cjc-10mg', dosage: '10 mg', status: 'published', isPreferred: true, presentation: 'vial' },
    ],
  };
  const selected = resolveCanonicalDefaultVariant(product);
  assert.equal(selected.id, 'lotusland-cjc-10mg');
});

test('vial-label API route uses resolveCanonicalDefaultVariant and resolveCanonicalVariantDosage', () => {
  const routeSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/app/api/vial-label/[id]/route.js'),
    'utf8'
  );
  assert.match(routeSrc, /resolveCanonicalDefaultVariant/);
  assert.match(routeSrc, /resolveCanonicalVariantDosage/);
});
