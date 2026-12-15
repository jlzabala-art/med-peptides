import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { resolvePeptideStructure } from '../src/constants/peptideStructureMap.js';

const ROOT = process.cwd();

const ALL_47_LOTUSLAND_PEPTIDE_SLUGS = [
  '5-amino-1mq',
  'acetyl-glycyl-beta-alanine',
  'aod-9604',
  'api-curcumin-1kg',
  'ara-290',
  'benzocaine-usp',
  'bpc-157',
  'cagrilintide',
  'cardiogen',
  'cartalax',
  'cjc-1295-dac',
  'dsip',
  'epithalon',
  'fox-04',
  'glow',
  'gw501516',
  'hgh',
  'igf-lr3',
  'kisspeptin-10',
  'klow-peptide',
  'kpv',
  'lidocaine-usp',
  'll-37',
  'lotus-calcitonin-raw-api',
  'lotus-fezolinetant-raw-api',
  'methylene-blue',
  'mk-677',
  'nad',
  'nad-plus',
  'oxytocin',
  'pe-22-28',
  'peg-mgf',
  'pinealon',
  'pnc-27',
  'prostamax',
  'retatrutide',
  'selank',
  'semaglutide',
  'semax',
  'snap-8',
  'ss-31',
  'tb-500',
  'testagen',
  'thymosin-alpha-1',
  'thymosin-alpha-1-thymalin',
  'thymulin',
  'tirzepatide',
];

test('All 47 LotusLand peptide/active slugs resolve 2D or 3D structure metadata', () => {
  const missing = ALL_47_LOTUSLAND_PEPTIDE_SLUGS.filter(
    (slug) => !resolvePeptideStructure({ slug, name: slug })
  );
  assert.deepEqual(missing, [], `Missing 2D/3D structure for slugs: ${missing.join(', ')}`);
});

test('LotuslandSyncDashboard maps all 16 previously broken entries to canonical slugs', () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'src/components/admin/catalog/LotuslandSyncDashboard.jsx'),
    'utf8'
  );
  const expected = [
    "'bpc-157'",
    "'tb-500'",
    "'aod-9604'",
    "'thymosin-alpha-1'",
    "'thymosin-alpha-1-thymalin'",
    "'epithalon'",
    "'kpv'",
    "'dsip'",
    "'igf-lr3'",
    "'cjc-1295-dac'",
    "'5-amino-1mq'",
    "'gw501516'",
    "'mk-677'",
    "'glow'",
    "'klow-peptide'",
    "'ll-37'",
    "'fox-04'",
  ];
  for (const slug of expected) {
    assert.ok(src.includes(slug), `LotuslandSyncDashboard missing canonical slug ${slug}`);
  }
});

test('PeptideStructureViewer implements Google Cloud UX primitives (GcpTabs, GcpDialog, CopyableId)', () => {
  const viewerSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/product/PeptideStructureViewer.jsx'),
    'utf8'
  );
  assert.ok(viewerSrc.includes('GcpTabs'));
  assert.ok(viewerSrc.includes('GcpDialog'));
  assert.ok(viewerSrc.includes('CopyableId'));
  assert.ok(viewerSrc.includes('gcp-card'));
  assert.ok(viewerSrc.includes('gcp-header'));
});
