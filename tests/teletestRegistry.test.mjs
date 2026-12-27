import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getTeletestCatalog, getTeletestProductBySlug } from '../src/data/teletestRegistry.js';

const ROOT = process.cwd();

test('teletest-celiac-gluten-hla resolves to Celiac Disease panel (never generic HLA)', () => {
  const celiac = getTeletestProductBySlug('teletest-celiac-gluten-hla');
  assert.ok(celiac);
  assert.equal(celiac.id, 'teletest-estudio-genetico-celiaca');
  assert.match(celiac.name, /Celiac Disease/i);

  const hla = getTeletestProductBySlug('teletest-gnt-hla-autoinmunidad');
  assert.ok(hla);
  assert.equal(hla.id, 'teletest-gnt-hla-autoinmunidad');
  assert.match(hla.name, /HLA Autoimmunity/i);
});

test('all TeleTest catalog entries have existing sampleReportUrl PDFs and English-only SVG assets', () => {
  const catalog = getTeletestCatalog();
  assert.equal(catalog.length, 5);
  const spanishTokens = /\b(GENÉTICA|CELIAQUÍA|Muestra|Sangre|Frotis|Validez|Mineralograma|Ácidos|Farmacogenómica|Tipificación|Susceptibilidad|Elementos)\b/i;
  for (const item of catalog) {
    assert.ok(item.sampleReportUrl, `${item.id} missing sampleReportUrl`);
    assert.ok(fs.existsSync(path.join(ROOT, 'public', item.sampleReportUrl.replace(/^\//, ''))), `Missing PDF: ${item.sampleReportUrl}`);
    assert.ok(item.image, `${item.id} missing image`);
    const svgPath = path.join(ROOT, 'public', item.image.replace(/^\//, ''));
    assert.ok(fs.existsSync(svgPath), `Missing image: ${item.image}`);
    const svgText = fs.readFileSync(svgPath, 'utf8');
    assert.equal(spanishTokens.test(svgText), false, `Spanish text detected in ${item.image}`);
  }
});
