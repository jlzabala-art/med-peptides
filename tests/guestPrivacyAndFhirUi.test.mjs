import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { sanitizePublicProductForViewer } from '../src/lib/supplierSanitizer.js';

test('sanitizePublicProductForViewer scrubs Lotusland leaks from processedHierarchy and availableSuppliers', () => {
  const rawProduct = {
    id: 'glow',
    name: 'GLOW Blend · Lotusland',
    supplier: 'lotusland',
    supplierName: 'Lotusland',
    availableSuppliers: [{ id: 'supplier-lotusland', name: 'Lotusland' }],
    variants: [
      {
        id: 'v1',
        sku: 'SKU-PHARM-GLOW',
        supplier: 'lotusland',
        supplierName: 'Lotusland',
        supplierId: 'supplier-lotusland',
        supplierSku: 'LL-GLOW-70',
        netTransferPriceEur: 42,
        distributorDiscountPct: 15,
        pricing: { master: { cost: 42 }, patient: 120 },
      },
    ],
    processedHierarchy: {
      defaultSupplierId: 'supplier-lotusland',
      suppliers: [
        { id: 'supplier-lotusland', name: 'Lotusland', originCountry: 'Bulgaria' },
      ],
      availablePresentations: ['vial'],
      variantIndex: {
        'supplier-lotusland::vial::70mg': {
          id: 'v1',
          sku: 'SKU-PHARM-GLOW',
          supplier: 'lotusland',
          supplierName: 'Lotusland',
          supplierId: 'supplier-lotusland',
          supplierSku: 'LL-GLOW-70',
          netTransferPriceEur: 42,
          distributorDiscountPct: 15,
          pricing: { master: { cost: 42 }, patient: 120 },
        },
      },
    },
  };

  const sanitized = sanitizePublicProductForViewer(rawProduct, { isAdmin: false });
  const serialized = JSON.stringify(sanitized).toLowerCase();

  assert.equal(sanitized.availableSuppliers, undefined);
  assert.equal(sanitized.processedHierarchy.defaultSupplierId, undefined);
  assert.equal(serialized.includes('lotusland'), false, 'Serialized output must not contain lotusland');
  assert.equal(serialized.includes('pharmapolis'), false, 'Serialized output must not contain pharmapolis');
  assert.equal(serialized.includes('nettransferpriceeur'), false, 'Serialized output must not contain netTransferPriceEur');
  assert.equal(serialized.includes('distributordiscountpct'), false, 'Serialized output must not contain distributorDiscountPct');
  assert.equal(sanitized.processedHierarchy.suppliers[0].id, 'supplier-eu-gmp-1');
  assert.equal(sanitized.processedHierarchy.suppliers[0].name, 'Atlas Verified Network');
  assert.deepEqual(sanitized.processedHierarchy.availablePresentations, ['vial']);

  const indexEntries = Object.entries(sanitized.processedHierarchy.variantIndex);
  assert.equal(indexEntries.length, 1);
  const [cleanKey, cleanVariant] = indexEntries[0];
  assert.equal(cleanKey, 'supplier-eu-gmp-1::vial::70mg');
  assert.equal(cleanVariant.supplierName, undefined);
  assert.equal(cleanVariant.pricing.master, undefined);
  assert.equal(cleanVariant.pricing.patient, 120);
});

test('ExportFhirButton component follows Atlas UI primitive and FHIR export conventions', () => {
  const filePath = path.join(process.cwd(), 'src/components/prescription/ExportFhirButton.jsx');
  const source = fs.readFileSync(filePath, 'utf8');

  assert.match(source, /^['"]use client['"];/);
  assert.match(source, /\/api\/fhir\/export/);
  assert.match(source, /gcp-btn-secondary gcp-primitive/);
  assert.match(source, /gcpToast\.(success|error)/);
  assert.match(source, /atlas-clinical-bundle\.fhir\.json/);
});
