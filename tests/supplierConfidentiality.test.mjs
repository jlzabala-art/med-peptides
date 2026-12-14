import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  sanitizePublicProductForViewer,
  scrubSupplierText,
  isNpLabsExclusiveRecord,
  stripNpLabsFromProduct,
  filterActivePublicPellets,
} from '../src/lib/supplierSanitizer.js';
import { buildPelletComparisonRows } from '../src/utils/pelletComparison.js';
import { enrichAndOrderPellets } from '../src/lib/pdf/hormonePelletClinicalResolver.js';

const ROOT = process.cwd();

test('NP LABS Pellet Exclusion & Comparison Benchmarking Rules', () => {
  const nplabPellet = {
    id: 'nplab-testosterone-100mg-pellet',
    sku: 'SKU-NPLAB-PEL-T-100',
    name: 'NP LABS Testosterone 100 mg Pellet',
    supplierId: 'supplier-nplabs',
    brand: 'NP LABS',
    type: 'pellet',
  };

  const pharmapolisPellet = {
    id: 'testosterone-100mg-pellet',
    sku: 'SKU-PHARM-PEL-T-100',
    name: '17β-Testosterone 100 mg Pellet',
    supplierId: 'supplier-pharmapolis',
    type: 'pellet',
    variants: [
      { id: 'v1', sku: 'SKU-PHARM-PEL-T-100-V1', supplierId: 'supplier-pharmapolis' },
      { id: 'nplab-v2', sku: 'SKU-NPLAB-PEL-T-100-V2', supplierId: 'supplier-nplabs' },
    ],
  };

  // 1. Exclusive NP LABS detection
  assert.equal(isNpLabsExclusiveRecord(nplabPellet), true);
  assert.equal(isNpLabsExclusiveRecord(pharmapolisPellet), false);

  // 2. Active public pellet filtering
  const filtered = filterActivePublicPellets([nplabPellet, pharmapolisPellet]);
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'testosterone-100mg-pellet');
  assert.equal(filtered[0].variants.length, 1);
  assert.equal(filtered[0].variants[0].id, 'v1');

  // 3. PDF enricher defaults to excluding NP LABS pellets
  const enriched = enrichAndOrderPellets([nplabPellet, pharmapolisPellet]);
  assert.equal(enriched.length, 1);
  assert.equal(enriched[0].id, 'testosterone-100mg-pellet');

  // 4. Pellet comparison helper preserves NP LABS for supplier cost benchmarking
  const comparisonRows = buildPelletComparisonRows([
    {
      ...pharmapolisPellet,
      variants: undefined,
      canonicalKey: 'testosterone-100mg-pellet',
      costEur: 50,
      isPellet: true,
    },
    {
      ...nplabPellet,
      canonicalKey: 'testosterone-100mg-pellet',
      costEur: 55,
      isPellet: true,
    },
  ]);
  assert.ok(comparisonRows.length > 0);
  const row100 = comparisonRows.find((r) => r.canonicalKey === 'testosterone-100mg-pellet');
  assert.ok(row100);
  assert.equal(row100.nplabsCostEur, 55);
});

test('Rule #73: sanitizePublicProductForViewer strips all supplier leaks for non-admin viewers', () => {
  const rawPellet = {
    id: 'estradiol-25mg',
    sku: 'SKU-PHARM-PEL-E2-25',
    name: '17β-Estradiol 25 mg Pellet',
    canonicalName: 'Pharmapolis Compounding Pharmacy 17β-Estradiol 25 mg',
    shortDescription: 'Manufactured in Bulgaria by Pharmapolis EU GMP.',
    supplier: 'Pharmapolis',
    supplierName: 'Pharmapolis (Bulgaria)',
    manufacturer: 'Pharmapolis Compounding Pharmacy',
    originCountry: 'Bulgaria',
    costPriceEur: 14.5,
    pricing: {
      costPriceEur: 14.5,
      wholesalePriceEur: 29.0,
    },
  };

  const publicView = sanitizePublicProductForViewer(rawPellet, { isAdmin: false });
  const serialized = JSON.stringify(publicView).toLowerCase();

  assert.equal(publicView.supplier, undefined);
  assert.equal(publicView.supplierName, undefined);
  assert.equal(publicView.manufacturer, undefined);
  assert.equal(publicView.originCountry, undefined);
  assert.equal(publicView.costPriceEur, undefined);
  assert.equal(publicView.pricing.costPriceEur, undefined);
  assert.equal(publicView.pricing.wholesalePriceEur, 29.0);
  assert.equal(publicView.sku, 'SKU-EU-PEL-E2-25');
  assert.equal(serialized.includes('pharmapolis'), false);
  assert.equal(serialized.includes('bulgaria'), false);

  const adminView = sanitizePublicProductForViewer(rawPellet, { isAdmin: true });
  assert.equal(adminView.adminSupplierLabel, 'Pharmapolis (Bulgaria)');
  assert.equal(adminView.sku, 'SKU-PHARM-PEL-E2-25');

  assert.equal(
    scrubSupplierText('Compounded by Pharmapolis Bulgaria (NP Labs)').toLowerCase().includes('pharmapolis'),
    false
  );
});

test('Rule #73 CI Guard: public navigation, metadata, guides & PDF generators never expose supplier names', async () => {
  const publicFilesToAudit = [
    'src/constants/pricingTaxonomy.js',
    'src/app/pricing/pellets/page.jsx',
    'src/app/pricing/pellets/PelletsPriceListClient.jsx',
    'src/app/pricing/bhrt/page.jsx',
    'src/app/pricing/hormones/page.jsx',
    'src/app/pricing/pens/page.jsx',
    'src/lib/pdf/pelletsPriceSchedulePdf.js',
    'src/lib/pdf/atlasClinicalCompendiumPdf.js',
    'src/components/product/layouts/HormonePelletDetail.jsx',
    'src/app/guides/hormone-pellets-implantation/PelletImplantationGuideClient.jsx',
    'src/components/shared/GlobalBottomStickyBar.jsx',
  ];

  // Strip JS comments and internal import/identifier names before checking visible strings
  const stripComments = (src) =>
    src
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/^\s*import\s+.*$/gm, '');

  const forbiddenVisiblePattern = /\b(Pharmapolis\s+Bulgaria|Pharmapolis\s+Compounding\s+Pharmacy|Pharmapolis\s+HRT|NP\s+Lab\s+Hormones|NP\s+LABS\s+Hormones|DNLab\s+Pens\s+Schedule|Plovdiv)\b/i;

  for (const relPath of publicFilesToAudit) {
    const absPath = path.join(ROOT, relPath);
    const content = stripComments(fs.readFileSync(absPath, 'utf8'));
    assert.equal(
      forbiddenVisiblePattern.test(content),
      false,
      `Supplier leak detected in ${relPath}`
    );
  }

  for (const regPath of [
    'src/data/pharmapolisPelletsRegistry.js',
    'src/data/pharmapolisHormonesRegistry.js',
    'src/app/api/prescriptions/public-intake/route.js',
    'src/app/api/ultraman/apis/route.js',
  ]) {
    const content = stripComments(fs.readFileSync(path.join(ROOT, regPath), 'utf8'));
    assert.equal(
      /\b(Bulgaria|Plovdiv|Sofia)\b/i.test(content),
      false,
      `Country/city leak detected in ${regPath}`
    );
  }

  const ultramanContent = stripComments(
    fs.readFileSync(path.join(ROOT, 'src/app/compounding/ultraman-study/UltramanStudyClient.jsx'), 'utf8')
  );
  assert.equal(
    /(🇧🇬|Pharmapolis|Plovdiv|Bulgaria \()/i.test(ultramanContent),
    false,
    'Visible origin/supplier leak detected in UltramanStudyClient.jsx'
  );

  const { SUPPLIER_HUBS } = await import('../src/utils/logisticsEstimator.js');
  for (const hubKey of ['pharmapolis', 'europeptides']) {
    const hub = SUPPLIER_HUBS[hubKey];
    const hubStr = JSON.stringify({
      originCity: hub.originCity,
      fullAddress: hub.fullAddress,
      warehouses: hub.warehouses,
      options: hub.options,
    });
    assert.equal(
      /\b(Bulgaria|Plovdiv|Sofia|Bulgarian Posts)\b/i.test(hubStr),
      false,
      `Visible origin/supplier leak detected in SUPPLIER_HUBS.${hubKey}`
    );
  }
});
