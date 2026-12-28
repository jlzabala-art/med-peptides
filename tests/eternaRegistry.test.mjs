import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ETERNA_CATALOG,
  ETERNA_AGESCAN_BIOMARKERS,
  ETERNA_LEGAL_ENTITY,
  resolveEternaProduct,
  listEternaCategories,
} from '../src/data/eternaRegistry.js';

test('ETERNA catalog contains all 10 verified real products with EN/ES parity', () => {
  assert.equal(ETERNA_CATALOG.length, 10);
  for (const item of ETERNA_CATALOG) {
    assert.ok(item.slug.startsWith('eterna-'), `slug must start with eterna-: ${item.slug}`);
    assert.ok(item.canonicalName.length > 5);
    assert.ok(item.summaryEn && item.summaryEs, `missing EN/ES summary on ${item.slug}`);
    assert.ok(item.sampleTypeEn && item.sampleTypeEs);
    assert.ok(item.turnaroundEn && item.turnaroundEs);
    assert.ok(Array.isArray(item.stepsEn) && item.stepsEn.length === 3);
    assert.ok(Array.isArray(item.stepsEs) && item.stepsEs.length === 3);
  }
});

test('resolveEternaProduct maps legacy ProAge/ProGen/AgeScan aliases cleanly', () => {
  assert.equal(resolveEternaProduct('progen')?.slug, 'eterna-gen-age-dna-test');
  assert.equal(resolveEternaProduct('proage')?.slug, 'eterna-proage-biological-age');
  assert.equal(resolveEternaProduct('agescan-advanced')?.slug, 'eterna-agescan-advanced-panel');
  assert.equal(resolveEternaProduct('microbiota')?.slug, 'eterna-gut-microbiota-test');
  assert.equal(resolveEternaProduct('anillo-eterna')?.slug, 'eterna-ring-eternai');
  assert.equal(resolveEternaProduct('anillo-eterna-salud')?.slug, 'eterna-ring-health');
  assert.equal(resolveEternaProduct('eternai-completo')?.slug, 'eterna-eternai-360-program');
});

test('AgeScan biomarker breakdown totals exactly 35 base + 13 advanced = 48 biomarkers', () => {
  let baseCount = 0;
  let advCount = 0;
  for (const g of ETERNA_AGESCAN_BIOMARKERS) {
    baseCount += g.markers.length;
    advCount += (g.advancedMarkers || []).length;
  }
  assert.equal(baseCount, 35);
  assert.equal(advCount, 13);
  assert.equal(baseCount + advCount, 48);
  assert.equal(ETERNA_LEGAL_ENTITY.taxId, 'B16802118');
  assert.equal(listEternaCategories('en').length, 8);
});

test('No CAP/CLIA references or hardcoded client PII in Eterna registry/sidebar/cohort', () => {
  const brandReg = fs.readFileSync('src/data/brandCollectionRegistry.js', 'utf8');
  const sidebar = fs.readFileSync('src/components/diagnostic/EternaCollectionSidebar.jsx', 'utf8');
  const cohort = fs.readFileSync('src/components/product/EternaProAgeProGenSection.jsx', 'utf8');

  assert.ok(!/CAP\s*[/&]\s*CLIA/i.test(brandReg), 'brandCollectionRegistry must not claim CAP/CLIA for Eterna');
  assert.ok(!/CAP\s*[/&]\s*CLIA/i.test(sidebar), 'EternaCollectionSidebar must not claim CAP/CLIA');
  assert.ok(!/mylondonskinclinic\.com|ydl-me\.com|drozonedubai\.com|trnscnd\.health/i.test(cohort), 'EternaProAgeProGenSection must not bundle hardcoded client emails');
});
