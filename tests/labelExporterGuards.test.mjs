import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setPngDpi } from '../src/utils/pngDpi.js';

const ROOT = process.cwd();

test('useLabelExporters guarantees offscreen SVG fallback, DOM-attached downloads, and gcpToast feedback', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/hooks/labels/useLabelExporters.js'), 'utf8');

  assert.match(
    src,
    /from '@\/components\/ui\/primitives\/GcpToaster'/,
    'useLabelExporters must use gcpToast from GcpToaster (never react-hot-toast)'
  );
  assert.doesNotMatch(src, /react-hot-toast/, 'Must not import react-hot-toast');

  // Reliable cross-browser download helper
  assert.match(src, /function triggerBrowserDownload\(blob, filename\)/);
  assert.match(src, /document\.body\.appendChild\(a\)/);
  assert.match(src, /setTimeout\(\(\) => URL\.revokeObjectURL\(url\), 3000\)/);

  // No detached download anchor .click() calls left behind
  assert.doesNotMatch(src, /downloadLink\.click\(/);
  assert.doesNotMatch(src, /a\.download\s*=\s*`\$\{folder\}_LABELS\.zip`;\s*a\.click\(\)/);

  // PNG and PDF exporters must resolve SVG with offscreen fallback (never silent return when preview unmounted)
  assert.match(src, /async function renderLabelSvgOffscreen\(/);
  assert.match(src, /async function resolveLabelSvgElement\(/);

  const pngStart = src.indexOf('const handleDownloadPng = async');
  const pdfStart = src.indexOf('const handleDownloadPdf = async');
  const zipStart = src.indexOf('const handleDownloadZipPackage = async');
  assert.ok(pngStart > -1 && pdfStart > pngStart && zipStart > pdfStart);

  const pngBody = src.slice(pngStart, pdfStart);
  const pdfBody = src.slice(pdfStart, zipStart);

  assert.match(pngBody, /await resolveLabelSvgElement\(/);
  assert.match(pngBody, /await svgElementToPngCanvas\(/);
  assert.match(pngBody, /triggerBrowserDownload\(pngBlob/);
  assert.match(pngBody, /finally\s*\{[\s\S]*cleanup\(\);[\s\S]*setIsGeneratingPng\(false\);/);
  assert.doesNotMatch(pngBody, /img\.onload\s*=/, 'handleDownloadPng must await svgElementToPngCanvas cleanly');

  assert.match(pdfBody, /await resolveLabelSvgElement\(/);
  assert.match(pdfBody, /triggerBrowserDownload\(blob/);
  assert.match(pdfBody, /finally\s*\{[\s\S]*cleanup\(\);[\s\S]*setIsGeneratingPdf\(false\);/);
});

test('setPngDpi injects a valid pHYs chunk for 300 DPI after IHDR', () => {
  // Minimal 1x1 PNG: 8-byte signature + 25-byte IHDR + 12-byte IEND
  const minimalPng = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
    0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44,
    0xae, 0x42, 0x60, 0x82,
  ]);

  const out = setPngDpi(minimalPng, 300);
  // IHDR ends at 8 + 25 = 33; pHYs chunk starts at offset 33
  const type = String.fromCharCode(out[37], out[38], out[39], out[40]);
  assert.equal(type, 'pHYs');

  const view = new DataView(out.buffer, out.byteOffset, out.byteLength);
  const expectedPpm = Math.round(300 / 0.0254);
  assert.equal(view.getUint32(41), expectedPpm);
  assert.equal(view.getUint32(45), expectedPpm);
  assert.equal(out[49], 1); // unit = metre
});

test('Labels Studio loader prevents stale 404 caching, supports rxCode/#-prefix/numeric codes, and auto-retries', () => {
  const fetcherSrc = fs.readFileSync(path.join(ROOT, 'src/lib/prescriptionFetcher.js'), 'utf8');
  const rxRepoSrc = fs.readFileSync(path.join(ROOT, 'src/repositories/prescriptionServerRepository.server.js'), 'utf8');
  const routeSrc = fs.readFileSync(path.join(ROOT, 'src/app/api/labels/load/route.js'), 'utf8');
  const queueSrc = fs.readFileSync(path.join(ROOT, 'src/app/labels/hooks/useLabelsQueue.js'), 'utf8');

  assert.match(fetcherSrc, /replace\(\/\^#\+\//);
  assert.match(fetcherSrc, /findPrescriptionByFieldIn\('rxCode',\s*codesToSearch,\s*1\)/);
  assert.match(rxRepoSrc, /where\(field,\s*'in',\s*values\.slice\(0,\s*10\)\)/);
  assert.match(fetcherSrc, /typeof cleanRx\.clinic === 'string'/);

  assert.match(routeSrc, /Cache-Control':\s*'no-store/);
  assert.match(routeSrc, /invalidateRxCache/);

  assert.match(queueSrc, /fresh:\s*true/);
  assert.match(queueSrc, /loadPrescriptionLabels/);
});

test('Labels Studio Phase 1-3: invalidateRxAliases, labelsRepository, AI_TIER.VISION, no-store APIs, and quickManualRxSchema', async () => {
  const { RX_RAM_CACHE, invalidateRxAliases } = await import('../src/lib/rxCache.js');
  const { quickManualRxSchema } = await import('../src/app/labels/utils/quickManualRxSchema.js');

  RX_RAM_CACHE.set('AGLWG8ISUNBN1X5PMNBU', { data: { id: 'Aglwg8isuNbn1x5pmNBu' }, expiresAt: Date.now() + 60000 });
  RX_RAM_CACHE.set('50928', { data: { code: '50928' }, expiresAt: Date.now() + 60000 });
  RX_RAM_CACHE.set('RX-50928', { data: { code: '50928' }, expiresAt: Date.now() + 60000 });
  invalidateRxAliases({ id: 'Aglwg8isuNbn1x5pmNBu', code: '50928', rxCode: '50928', prescriptionNumber: '50928' });
  assert.equal(RX_RAM_CACHE.has('AGLWG8ISUNBN1X5PMNBU'), false);
  assert.equal(RX_RAM_CACHE.has('50928'), false);
  assert.equal(RX_RAM_CACHE.has('RX-50928'), false);

  const repoSrc = fs.readFileSync(path.join(ROOT, 'src/repositories/labelsRepository.js'), 'utf8');
  assert.match(repoSrc, /fetchJson/);
  assert.match(repoSrc, /cache:\s*'no-store'/);
  for (const fn of ['fetchLabelsKpis', 'searchLabelsWorklist', 'loadPrescriptionLabels', 'removeLabelPart', 'restoreLabelPart']) {
    assert.match(repoSrc, new RegExp(`export async function ${fn}\\(`));
  }

  const parseSrc = fs.readFileSync(path.join(ROOT, 'src/app/api/labels/parse-plan-pdf/route.js'), 'utf8');
  assert.match(parseSrc, /generateWithMultiProviderFallback/);
  assert.match(parseSrc, /AI_TIER\.VISION/);
  assert.equal(/AI_TIER\.FLASH/.test(parseSrc), false, 'parse-plan-pdf must use AI_TIER.VISION, never undefined AI_TIER.FLASH');

  for (const routeFile of ['import', 'save', 'remove-part']) {
    const src = fs.readFileSync(path.join(ROOT, `src/app/api/labels/${routeFile}/route.js`), 'utf8');
    assert.match(src, /invalidateRxAliases/, `${routeFile}/route.js must invalidate all Rx aliases`);
  }

  const valid = quickManualRxSchema.safeParse({
    patientName: 'Reem F M Alghanim',
    parts: [{ formulaQuery: 'Micronized Progesterone 75 mg', volume: '60 Capsules' }],
  });
  assert.equal(valid.success, true);

  const invalid = quickManualRxSchema.safeParse({ patientName: '', parts: [] });
  assert.equal(invalid.success, false);
});
