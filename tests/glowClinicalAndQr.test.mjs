import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { resolvePeptideStructure } from '../src/constants/peptideStructureMap.js';

const ROOT = process.cwd();

test('LotuslandSyncDashboard and PublicAtlasAIDrawer map GLOW to canonical slug glow', () => {
  const lotusSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/admin/catalog/LotuslandSyncDashboard.jsx'),
    'utf8'
  );
  assert.ok(
    lotusSrc.includes("'GLOW (BPC-157 / TB-500 / GHK)':               'glow'"),
    'LotuslandSyncDashboard must map GLOW to canonical slug glow'
  );
  assert.equal(
    lotusSrc.includes('glow-bpc-157-tb-500-ghk-cu'),
    false,
    'Must not reference non-existent glow-bpc-157-tb-500-ghk-cu doc ID'
  );

  const aiDrawerSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/shared/PublicAtlasAIDrawer.jsx'),
    'utf8'
  );
  assert.ok(
    aiDrawerSrc.includes("{ id: 'glow', match: /\\bglow\\b/i }"),
    'PublicAtlasAIDrawer must route GLOW queries to /p/glow'
  );
});

test('resolvePeptideStructure resolves GLOW triple blend with GHK-Cu SMILES', () => {
  const glow = resolvePeptideStructure({ slug: 'glow', name: 'GLOW' });
  assert.ok(glow, 'GLOW must resolve in peptideStructureMap');
  assert.ok(glow.smiles && glow.smiles.includes('[Cu]'));
  assert.equal(glow.pubchemCid, 342538);
  assert.ok(glow.sequenceNote.includes('BPC-157'));
  assert.ok(glow.sequenceNote.includes('TB-500'));
  assert.ok(glow.sequenceNote.includes('GHK-Cu'));
});

test('Vial label API generates QR URL pointing to /p/${cleanSlug}', () => {
  const routeSrc = fs.readFileSync(
    path.join(ROOT, 'src/app/api/vial-label/[id]/route.js'),
    'utf8'
  );
  assert.ok(routeSrc.includes("import QRCode from 'qrcode'"));
  assert.ok(routeSrc.includes('${BASE_URL}/p/${cleanSlug}'));
  assert.ok(routeSrc.includes('QRCode.toBuffer('));
});
