import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getRoleHome } from '../src/utils/roleHome.js';
import { buildBlogWelcomeMessage, ATLAS_CATALOG_TOPICS, resolvePublicAtlasLink } from '../src/components/shared/atlasDrawerHelpers.js';

test('getRoleHome resolves every portal role consistently', () => {
  assert.equal(getRoleHome({ role: 'admin' }).href, '/admin');
  assert.equal(getRoleHome({ role: 'doctor' }).href, '/doctor');
  assert.equal(getRoleHome({ role: 'patient' }).href, '/patient');
  assert.equal(getRoleHome({ role: 'wholeseller' }).href, '/wholesaler');
  assert.equal(getRoleHome({ role: 'account_manager' }).href, '/admin/prescriptions');
  assert.equal(getRoleHome(null, 'medical_director').href, '/doctor');
  assert.equal(getRoleHome(null, 'fagron_doctor').href, '/doctor');
  assert.equal(getRoleHome(null, 'clinic').href, '/clinic');
  assert.equal(getRoleHome(null, 'compounding_pharmacy').href, '/pharmacy');
  assert.equal(getRoleHome(null, 'pending').href, '/auth?tab=register');
  assert.equal(getRoleHome(null).href, '/');
  assert.equal(getRoleHome(null).isPortal, false);
});

test('Atlas AI inline links stay on public platform routes', () => {
  assert.equal(resolvePublicAtlasLink('/blog/article?lang=es#evidence'), '/blog/article?lang=es#evidence');
  assert.equal(resolvePublicAtlasLink('/pricing/24genetics'), '/pricing/24genetics');
  for (const href of ['//example.com', '/blog/../admin', '/blog/%2e%2e/admin', '/blog/%2fadmin', 'https://example.com']) {
    assert.equal(resolvePublicAtlasLink(href), null);
  }
});

test('buildBlogWelcomeMessage formats editorial summary cleanly without raw body truncation', () => {
  const msg = buildBlogWelcomeMessage({
    sectionTitle: 'Celiac Disease & 24Genomics',
    excerpt: 'HLA-DQ2 and HLA-DQ8 screening guide.',
    takeaways: ['Point 1', 'Point 2', 'Point 3', 'Point 4'],
  }, 'es');
  assert.match(msg, /Celiac Disease & 24Genomics/);
  assert.match(msg, /Ideas Clave del Artículo/);
  assert.ok(!msg.includes('Point 4'));
  assert.ok(ATLAS_CATALOG_TOPICS.length >= 4);
});

test('Bounded API routes enforce limit() on collection reads', () => {
  const convertSrc = fs.readFileSync('src/app/api/catalog/convert-quotation-to-client/route.js', 'utf8');
  const statsSrc = fs.readFileSync('src/app/api/suppliers/stats/route.js', 'utf8');
  assert.match(convertSrc, /\.collection\('users'\)\.limit\(/);
  assert.match(statsSrc, /\.collection\('products'\)\.limit\(/);
});

test('Embedded Label Studio gates standalone chrome and delegates header/footer to PanelShell', () => {
  const labelsSrc = fs.readFileSync('src/app/labels/LabelsPageClient.jsx', 'utf8');
  const homeSrc = fs.readFileSync('src/app/labels/components/LabelsHomeView.jsx', 'utf8');
  assert.match(labelsSrc, /!embedded\s*&&\s*!isStudioFocus\s*&&\s*<PharmacyOpsWorkspaceBar/);
  assert.match(labelsSrc, /<LabelsHeader[\s\S]*hideTopChrome=\{true\}/);
  assert.match(labelsSrc, /\{!embedded\s*&&\s*<PublicUnifiedFooter/);
  assert.match(homeSrc, /embedded\s*&&\s*\([\s\S]*<PageHeader/);
});
