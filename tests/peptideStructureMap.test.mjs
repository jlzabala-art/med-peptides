import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePeptideStructure } from '../src/constants/peptideStructureMap.js';

test('resolvePeptideStructure resolves flagship peptides by slug or name', () => {
  const bpc = resolvePeptideStructure({ slug: 'bpc-157', name: 'BPC-157' });
  assert.ok(bpc, 'BPC-157 must resolve');
  assert.ok(bpc.smiles && bpc.smiles.length > 10, 'BPC-157 must include SMILES');
  assert.equal(bpc.molecularFormula, 'C62H98N16O22');

  const tirz = resolvePeptideStructure({ slug: 'tirzepatide-10mg', name: 'Tirzepatide' });
  assert.ok(tirz, 'Tirzepatide must resolve');
  assert.equal(tirz.pdbId, '7FIM');

  const ghk = resolvePeptideStructure({ name: 'GHK-Cu Copper Peptide' });
  assert.ok(ghk, 'GHK-Cu must resolve');
  assert.ok(ghk.smiles.includes('[Cu]'));
});

test('resolvePeptideStructure prefers explicit Firestore scientificData fields', () => {
  const custom = resolvePeptideStructure({
    slug: 'bpc-157',
    name: 'Custom Peptide',
    smiles: 'NCC(=O)O',
    pdbId: '1ABC',
    scientificData: {
      molecularFormula: 'C2H5NO2',
      molecularWeight: '75.07',
    },
  });
  assert.equal(custom.smiles, 'NCC(=O)O');
  assert.equal(custom.pdbId, '1ABC');
  assert.equal(custom.molecularFormula, 'C2H5NO2');
  assert.equal(custom.molecularWeight, '75.07 g/mol');
});

test('resolvePeptideStructure returns null for non-peptide products', () => {
  assert.equal(resolvePeptideStructure({ slug: 'telstar-lyobeta-mini', name: 'Telstar Freeze Dryer' }), null);
  assert.equal(resolvePeptideStructure(null), null);
});
