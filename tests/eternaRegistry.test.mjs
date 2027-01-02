import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ETERNA_CATALOG,
  ETERNA_AGESCAN_BIOMARKERS,
  ETERNA_HUB_MODULES,
  ETERNA_LEGAL_ENTITY,
  resolveEternaProduct,
  resolveEternaHubTarget,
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

test('resolveEternaHubTarget maps all 10 slugs to unified /eterna hub URLs', () => {
  assert.equal(ETERNA_HUB_MODULES.length, 7);
  assert.equal(resolveEternaHubTarget('eterna-gen-age-dna-test')?.href, '/eterna?module=dna&variant=gen-age');
  assert.equal(resolveEternaHubTarget('eterna-whole-exome-b2b')?.href, '/eterna?module=dna&variant=exome');
  assert.equal(resolveEternaHubTarget('eterna-agescan-blood-panel')?.href, '/eterna?module=agescan&variant=35');
  assert.equal(resolveEternaHubTarget('eterna-agescan-advanced-panel')?.href, '/eterna?module=agescan&variant=48');
  assert.equal(resolveEternaHubTarget('eterna-gut-microbiota-test')?.href, '/eterna?module=microbiota');
  assert.equal(resolveEternaHubTarget('eterna-ring-eternai')?.href, '/eterna?module=rings&variant=mic');
  assert.equal(resolveEternaHubTarget('eterna-ring-health')?.href, '/eterna?module=rings&variant=health');
  assert.equal(resolveEternaHubTarget('eterna-eternai-360-program')?.href, '/eterna?module=360');
  assert.equal(resolveEternaHubTarget('eterna-b2b-platform')?.href, '/eterna?module=b2b');
});

test('productRepositoryServer.listProductsBySupplierServer always serializes Firestore timestamps', () => {
  const repoSrc = fs.readFileSync('src/repositories/productRepository.server.js', 'utf8');
  assert.ok(repoSrc.includes('serializeFirestoreData'), 'must serialize Firestore docs before crossing RSC boundary');
  const hubSrc = fs.readFileSync('src/components/product/layouts/EternaEcosystemHub.jsx', 'utf8');
  const detailSrc = fs.readFileSync('src/components/product/layouts/EternaUnifiedProductDetail.jsx', 'utf8');
  assert.ok(!/\{\s*lang[^}]*\}\s*=\s*useSyncedLanguage/.test(hubSrc), 'useSyncedLanguage returns [lang, setLang] tuple');
  assert.ok(!/\{\s*lang[^}]*\}\s*=\s*useSyncedLanguage/.test(detailSrc), 'useSyncedLanguage returns [lang, setLang] tuple');
});

test('/eterna uses dynamic 16:9 OG metadata (never square og-eterna.jpg or dead /b2b/*.jpg refs)', () => {
  const pageSrc = fs.readFileSync('src/app/eterna/page.jsx', 'utf8');
  const hubSrc = fs.readFileSync('src/components/product/layouts/EternaEcosystemHub.jsx', 'utf8');
  assert.ok(pageSrc.includes('export async function generateMetadata'), '/eterna must use dynamic generateMetadata');
  assert.ok(!pageSrc.includes('og-eterna.jpg'), '/eterna must not revert to square Spanish-text og-eterna.jpg');
  assert.ok(!pageSrc.includes('/images/og-'), '/eterna must not use blocked /images/og-* prefix');
  assert.ok(pageSrc.includes('initialB2bStep'), '/eterna must support ?b2bStep= deep-linking');
  assert.ok(!hubSrc.includes('/images/products/eterna/b2b/'), 'EternaEcosystemHub must not keep dead dark bitmap refs');
  const progenCount = (hubSrc.match(/<EternaProGenShowcase/g) || []).length;
  const proageCount = (hubSrc.match(/<EternaProAgeShowcase/g) || []).length;
  assert.equal(progenCount, 1, 'EternaProGenShowcase must mount exactly once in EternaEcosystemHub');
  assert.equal(proageCount, 1, 'EternaProAgeShowcase must mount exactly once in EternaEcosystemHub');
  const progenSrc = fs.readFileSync('src/components/product/layouts/EternaProGenShowcase.jsx', 'utf8');
  const proageSrc = fs.readFileSync('src/components/product/layouts/EternaProAgeShowcase.jsx', 'utf8');
  assert.ok(progenSrc.includes('eterna-progen-sample-report.pdf'), 'ProGen showcase must link sample PDF');
  assert.ok(progenSrc.includes('raw data'), 'ProGen showcase must advertise raw DNA data import');
  assert.ok(proageSrc.includes('eterna-proage-sample-report.pdf'), 'ProAge showcase must link sample PDF');
  const pricingSrc = fs.readFileSync('src/components/product/layouts/EternaPricingSection.jsx', 'utf8');
  assert.ok(pricingSrc.includes('FX_RATES_FROM_EUR'), 'Pricing must use canonical FX_RATES_FROM_EUR SSOT');
  assert.ok(pricingSrc.includes('ETERNAi 360'), 'Pricing must include ETERNAi 360 mode');
  const langHookSrc = fs.readFileSync('src/hooks/useSyncedLanguage.js', 'utf8');
  assert.ok(langHookSrc.includes('lastSyncedExplicitRef'), 'useSyncedLanguage must guard URL->workspace sync with ref');
  assert.ok(!/window\.history\.replaceState\s*\(\s*null/.test(hubSrc), 'EternaEcosystemHub must never call replaceState(null, ...)');
  assert.ok(hubSrc.includes('safeReplaceState('), 'EternaEcosystemHub must use safeReplaceState()');
});

test('ETERNA Inquiry Drawer is strictly isolated from peptides/Arthregen and Spanish OG passes lang', () => {
  const drawerSrc = fs.readFileSync('src/components/shared/PublicInstitutionalInquiryDrawer.jsx', 'utf8');
  assert.ok(drawerSrc.includes('INQUIRY_TOPICS_ETERNA'), 'PublicInstitutionalInquiryDrawer must define INQUIRY_TOPICS_ETERNA');
  assert.ok(!drawerSrc.includes("|| 'Dr. Haytham Salem'"), 'Inquiry drawer must not silently default to Dr. Haytham Salem');
  assert.ok(!drawerSrc.includes("|| 'Arthregen Clinic'"), 'Inquiry drawer must not silently default to Arthregen Clinic');

  for (const file of [
    'src/components/product/layouts/EternaEcosystemHub.jsx',
    'src/components/product/layouts/EternaUnifiedProductDetail.jsx',
    'src/components/product/layouts/EternaGenomicsDetail.jsx',
  ]) {
    const src = fs.readFileSync(file, 'utf8');
    assert.ok(src.includes('contextType="eterna"'), `${file} must pass contextType="eterna" to inquiry drawer`);
    assert.ok(src.includes('brandType="eterna"'), `${file} must pass brandType="eterna" to inquiry drawer`);
  }

  const pageSrc = fs.readFileSync('src/app/eterna/page.jsx', 'utf8');
  assert.ok(pageSrc.includes('lang: reqLang'), '/eterna generateMetadata must pass lang: reqLang for og:locale es_ES');
  assert.ok(pageSrc.includes("mod === 'proage'"), '/eterna generateMetadata must include dedicated proage branch');

  const aiRouteSrc = fs.readFileSync('src/app/api/eterna/ai/route.js', 'utf8');
  assert.ok(aiRouteSrc.includes('31 January 2027'), 'Eterna AI prompt must document Free Clinic Beta deadline');
  assert.ok(aiRouteSrc.includes('Starter €39/mo'), 'Eterna AI prompt must document Starter pricing tier');
  assert.ok(aiRouteSrc.includes('23andMe'), 'Eterna AI prompt must document raw DNA file import providers');
});

test('No Eterna layout component uses orphan-prone repeat(auto-fit/auto-fill) CSS grids', () => {
  const dir = 'src/components/product/layouts';
  const eternaFiles = fs.readdirSync(dir).filter((f) => f.startsWith('Eterna') && f.endsWith('.jsx'));
  const offenders = [];
  for (const file of eternaFiles) {
    const src = fs.readFileSync(`${dir}/${file}`, 'utf8');
    if (/repeat\(auto-fi(t|ll)/.test(src)) offenders.push(file);
  }
  assert.deepEqual(offenders, [], `Orphan-prone repeat(auto-fit/auto-fill) found in: ${offenders.join(', ')}`);
});
