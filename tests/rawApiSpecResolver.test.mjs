import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveRawApiSpecs } from '../src/lib/rawApiSpecResolver.js';

test('Virgin Olive Oil (5L Fagron excipient) shows zero fabricated Sodium Selenite / GHS06 / IV data', () => {
  const specs = resolveRawApiSpecs({
    id: 'virgin-olive-oil',
    name: 'Virgin Olive Oil',
    casNumber: '8001-25-0',
    packSize: '5 l',
    subcategory: 'Compounding Base / Vehicle',
    routeSuggestion: 'Topical / compounding vehicle',
  });

  const serialized = JSON.stringify(specs);
  assert.equal(/Na2SeO3/i.test(serialized), false);
  assert.equal(/172\.94/i.test(serialized), false);
  assert.equal(/28429090/i.test(serialized), false);
  assert.equal(/Fine White Crystalline Powder/i.test(serialized), false);
  assert.equal(/Essential Trace Element/i.test(serialized), false);
  assert.equal(/GHS06/i.test(serialized), false);
  assert.equal(/intravenous/i.test(serialized), false);
  assert.equal(/85 g\/100 mL/i.test(serialized), false);

  assert.equal(specs.isExcipientOrVehicle, true);
  assert.equal(specs.isLiquid, true);
  assert.equal(specs.casNumber, '8001-25-0');
  assert.match(specs.physicalAppearance, /Liquid Oil/i);
  assert.match(specs.substanceClass, /Excipient \/ Compounding Vehicle/i);
  assert.ok(specs.packOptions.includes('5 l'));
});

test('Generic non-peptide API without molecular metadata never fabricates Na2SeO3 or 10102-18-8', () => {
  const specs = resolveRawApiSpecs({
    id: '5-htp',
    name: '5-HTP',
    type: 'raw_material',
  });

  assert.equal(specs.casNumber, null);
  assert.equal(specs.molecularFormula, null);
  assert.equal(specs.molecularWeight, null);
  assert.equal(specs.hsnCode, null);
  assert.equal(/Na2SeO3|172\.94|10102-18-8|GHS06|intravenous/i.test(JSON.stringify(specs)), false);
});

test('Generic peptide API without molecular metadata never fabricates Retatrutide constants', () => {
  const specs = resolveRawApiSpecs({
    id: 'custom-peptide-x',
    name: 'Custom Peptide X',
    type: 'peptide',
  });

  assert.equal(specs.isPeptide, true);
  assert.equal(specs.casNumber, null);
  assert.equal(specs.molecularFormula, null);
  assert.equal(specs.molecularWeight, null);
  assert.equal(/C221H342N46O68|4731\.33|2381089-83-2/i.test(JSON.stringify(specs)), false);
});

test('Explicit Sodium Selenite product preserves its real Firestore metadata', () => {
  const specs = resolveRawApiSpecs({
    id: 'sodium-selenite',
    name: 'Sodium Selenite',
    casNumber: '10102-18-8',
    molecularFormula: 'Na2SeO3',
    molecularWeight: '172.94 g/mol',
    hsnCode: '28429090',
  });

  assert.equal(specs.casNumber, '10102-18-8');
  assert.equal(specs.molecularFormula, 'Na2SeO3');
  assert.equal(specs.molecularWeight, '172.94 g/mol');
  assert.equal(specs.hsnCode, '28429090');
});
