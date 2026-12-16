import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PDFME_PRESET_TEMPLATES, getPdfmeTemplateById } from '../src/utils/labels/pdfmeDefaultTemplates.js';

const ROOT = process.cwd();

test('AtlasPdfKit and pdf index exist and export declarative components', () => {
  const kitPath = path.join(ROOT, 'src/pdf/AtlasPdfKit.jsx');
  const indexPath = path.join(ROOT, 'src/pdf/index.js');
  const apiPath = path.join(ROOT, 'src/app/api/pdf/clinical-brief/route.js');

  assert.ok(fs.existsSync(kitPath), 'src/pdf/AtlasPdfKit.jsx must exist');
  assert.ok(fs.existsSync(indexPath), 'src/pdf/index.js must exist');
  assert.ok(fs.existsSync(apiPath), 'src/app/api/pdf/clinical-brief/route.js must exist');

  const kitSrc = fs.readFileSync(kitPath, 'utf8');
  for (const symbol of [
    'AtlasPdfDocument',
    'AtlasPdfHeader',
    'AtlasPdfTable',
    'AtlasPdfCallout',
    'AtlasClinicalBriefDocument',
    'AtlasProductMonographDocument',
  ]) {
    assert.ok(kitSrc.includes(symbol), `Missing PDF kit component: ${symbol}`);
  }

  const sheetRouteSrc = fs.readFileSync(
    path.join(ROOT, 'src/app/api/product-sheet/[id]/route.js'),
    'utf8'
  );
  assert.ok(sheetRouteSrc.includes('AtlasProductMonographDocument'));
  assert.ok(sheetRouteSrc.includes('renderReactPdfBuffer') || sheetRouteSrc.includes('renderToBuffer'));
  assert.equal(/pdf-lib/.test(sheetRouteSrc), false);
});

test('exportBlogBriefPdf uses declarative React-PDF without jsPDF', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/utils/exportBlogBriefPdf.js'), 'utf8');
  assert.ok(src.includes('AtlasClinicalBriefDocument'));
  assert.ok(src.includes('downloadReactPdfBlob'));
  assert.equal(/jspdf/i.test(src), false);
});

test('pdfme preset templates have valid basePdf dimensions and schemas', () => {
  for (const key of ['vial_50x25', 'pharmacy_80x50', 'coa_certificate_a4']) {
    const preset = PDFME_PRESET_TEMPLATES[key];
    assert.ok(preset, `Missing preset ${key}`);
    assert.ok(preset.template?.basePdf?.width > 0);
    assert.ok(preset.template?.basePdf?.height > 0);
    assert.ok(Array.isArray(preset.template?.schemas?.[0]) && preset.template.schemas[0].length > 0);
  }
  assert.equal(getPdfmeTemplateById('unknown_id').id, 'vial_50x25');
});
