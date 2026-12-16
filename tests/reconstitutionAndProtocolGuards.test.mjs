import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  calculateReconstitution,
  recommendOptimalBacVolume,
  calculateProtocolProcurement,
  getMatrixReconstitutionDisplay,
} from '../src/components/product/monograph/monographCalculationEngine.js';
import {
  getReconstitutionBaseline,
  parseMgFromPresentation,
} from '../src/utils/reconstitutionBaseline.js';
import {
  deriveLiveCompoundReconstitution,
  normalizeAndValidateProtocolPayload,
} from '../src/utils/protocolMathGuard.js';
import { validateProtocolWrite } from '../src/repositories/protocolWriteGuard.js';
import { MONOGRAPH_I18N } from '../src/utils/monographTranslations.js';
import {
  resolvePeptideMonographProfile,
  parsePresentationStrength,
  extractBlendComponents,
} from '../src/lib/products/peptideMonographAdapter.js';
import { getProductClinicalRecommendations } from '../src/services/productClinicalRecommendationsEngine.js';
import { matchProtocolForProduct } from '../src/lib/products/blendProtocolMatcher.js';
import { COLWAY_PRODUCTS_INCI_REGISTRY } from '../src/data/colwayInciRegistry.js';
import { getPeptideReferenceDossier } from '../src/data/peptideReferenceDossiers.js';
import { resolveMetadataLang, resolveSocialContent, resolveSocialImage } from '../src/utils/socialImageResolver.js';
import { generateCoaData } from '../src/services/coaGeneratorService.js';

test('parseMgFromPresentation converts mcg/µg accurately to mg (prevents 1000x overdose bug)', () => {
  assert.equal(parseMgFromPresentation('2000 mcg'), 2);
  assert.equal(parseMgFromPresentation('2000 mcg/ml'), 2);
  assert.equal(parseMgFromPresentation('500 µg'), 0.5);
  assert.equal(parseMgFromPresentation('10 mg'), 10);
  assert.equal(parseMgFromPresentation('30mg vial'), 30);
});

test('getReconstitutionBaseline keeps all standard Tirzepatide vials within <= 3.0 mL and <= 30 mg/mL', () => {
  for (const mg of [5, 10, 15, 20, 30, 40, 60]) {
    const base = getReconstitutionBaseline(mg, false);
    assert.ok(base.baseBac <= 3.0, `Vial ${mg} mg diluent ${base.baseBac} mL exceeds 3.0 mL`);
    assert.ok(base.concMgMl <= 30.0, `Vial ${mg} mg concentration ${base.concMgMl} mg/mL exceeds 30 mg/mL`);
  }
});

test('calculateReconstitution enforces clinical, physical, syringe & USP <797> guardrails', () => {
  const overDose = calculateReconstitution({ vialStrengthMg: 5, bacVolumeMl: 1.0, targetDoseMg: 15 });
  assert.equal(overDose.hasBlockingError, true);
  assert.ok(overDose.guardrails.some(g => g.code === 'DOSE_EXCEEDS_VIAL'));
  assert.ok(overDose.guardrails.some(g => g.code === 'SYRINGE_OVERFLOW'));

  const overVial = calculateReconstitution({ vialStrengthMg: 20, bacVolumeMl: 4.0, targetDoseMg: 5 });
  assert.equal(overVial.hasBlockingError, true);
  assert.ok(overVial.guardrails.some(g => g.code === 'VIAL_CAPACITY_EXCEEDED'));

  const smallSyringe = calculateReconstitution({
    vialStrengthMg: 10,
    bacVolumeMl: 2.0,
    targetDoseMg: 2.5,
    syringeCapacityMl: 0.3,
  });
  assert.equal(smallSyringe.hasBlockingError, true);
  assert.ok(smallSyringe.guardrails.some(g => g.code === 'SYRINGE_OVERFLOW'));

  const uspExpiry = calculateReconstitution({
    vialStrengthMg: 60,
    bacVolumeMl: 2.0,
    targetDoseMg: 2.5,
    dosesPerWeek: 1,
    stabilityDays: 28,
  });
  assert.ok(uspExpiry.guardrails.some(g => g.code === 'USP_797_EXPIRY'));
  assert.equal(uspExpiry.usableDosesWithinStability, 4);
  assert.equal(uspExpiry.dosesPerVial, 24);
  assert.equal(uspExpiry.syringeUnitsDisplay, '8.3 U');
});

test('recommendOptimalBacVolume & calculateProtocolProcurement enforce ergonomic draws and 28-day sterility', () => {
  const opt = recommendOptimalBacVolume({ vialStrengthMg: 30, targetDoseMg: 7.5 });
  assert.equal(opt.bacVolumeMl, 2.0);
  assert.equal(opt.syringeUnitsU100, 50);

  const proc = calculateProtocolProcurement({
    durationWeeks: 8,
    administrationsPerWeek: 1,
    dosePerAdminMg: 2.5,
  });
  assert.equal(proc.totalVialCount, 2);
  assert.equal(proc.recommendedVials[0].strength, 10);
});

test('deriveLiveCompoundReconstitution ignores stale frozen unitsPerDose from Firestore', () => {
  const stalePhase2Compound = {
    name: 'BPC-157',
    doseAmount: 500,
    doseUnit: 'mcg',
    reconstitution: {
      vialStrengthMg: 5,
      diluentMl: 2.0,
      unitsPerDose: 10, // stale Phase 1 value (250 mcg)
      finalConcentration: '2.5 mg/mL (250 mcg / 10 UI)',
    },
  };
  const live = deriveLiveCompoundReconstitution(stalePhase2Compound);
  assert.equal(live.unitsPerDose, 20);
  assert.equal(live.injectionVolumeMl, 0.2);
});

test('validateProtocolWrite recomputes phase math, dedupes contraindications, and blocks unsafe writes', () => {
  // 1. Valid write with stale unitsPerDose -> auto-recomputed + deduped contraindications
  const cleaned = validateProtocolWrite({
    name: 'Test Tirzepatide Protocol',
    status: 'active',
    contraindications: ['MTC', 'mtc', 'MEN2'],
    phases: [
      {
        name: 'Phase 2',
        compounds: [
          {
            id: 'tirzepatide',
            name: 'Tirzepatide',
            doseAmount: 5,
            doseUnit: 'mg',
            reconstitution: { vialStrengthMg: 20, diluentMl: 2.0, unitsPerDose: 999 },
          },
        ],
      },
    ],
  });
  assert.equal(cleaned.phases[0].compounds[0].reconstitution.unitsPerDose, 50);
  assert.deepEqual(cleaned.contraindications, ['MTC', 'MEN2']);

  // 2. Unsafe write (syringe overflow: 7.5 mg in 10 mg / 2 mL = 150 U) -> blocked!
  const res = normalizeAndValidateProtocolPayload({
    phases: [
      {
        name: 'Phase 3',
        compounds: [
          {
            id: 'tirzepatide',
            name: 'Tirzepatide',
            doseAmount: 7.5,
            doseUnit: 'mg',
            reconstitution: { vialStrengthMg: 10, diluentMl: 2.0, unitsPerDose: 50 },
          },
        ],
      },
    ],
  });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some(e => e.includes('Exceeds 1 mL (100 U) syringe capacity')));
});

test('MONOGRAPH_I18N keeps EN/ES key parity and PeptideMonographWorkspace passes lang to all monograph children', () => {
  const enKeys = Object.keys(MONOGRAPH_I18N.en).sort();
  const esKeys = Object.keys(MONOGRAPH_I18N.es).sort();
  assert.deepEqual(esKeys, enKeys);

  const wsPath = path.resolve(process.cwd(), 'src/components/product/monograph/PeptideMonographWorkspace.jsx');
  const wsSource = fs.readFileSync(wsPath, 'utf8');
  assert.ok(wsSource.includes('<AtlasLeftRailLayout'), 'PeptideMonographWorkspace must use AtlasLeftRailLayout');
  for (const child of ['<PeptideMonographHeader', '<OverviewTab', '<ProtocolWorkspaceTab', '<PreparationTab', '<QualityBatchTab', '<ReferencesTab', '<MonographTabsNavigatorDrawer']) {
    const idx = wsSource.indexOf(child);
    assert.ok(idx !== -1, `Missing ${child} in PeptideMonographWorkspace`);
    const tagBlock = wsSource.slice(idx, wsSource.indexOf('/>', idx));
    assert.ok(tagBlock.includes('lang={lang}') || tagBlock.includes('lang='), `${child} must receive lang prop`);
  }
});

test('getMatrixReconstitutionDisplay keeps GLOW blend strictly within 3.0 mL physical vial capacity', () => {
  const glowRecon = getMatrixReconstitutionDisplay('10 mg + 10 mg + 75 mg', 'GLOW');
  assert.ok(Number(glowRecon.volume) <= 3.0, `Expected <= 3.0 mL, got ${glowRecon.volume} mL`);
  assert.equal(glowRecon.volume, '3.0');
  assert.equal(glowRecon.diluentDisplay, '3.0 mL BAC Water');
});

test('peptideMonographAdapter enriches Lotusland peptides & blends without supplier leaks (Rule #73)', () => {
  assert.equal(parsePresentationStrength('10 mg + 10 mg + 75 mg'), 95);
  const glowParts = extractBlendComponents(
    { name: 'GLOW (BPC-157 / TB-500 / GHK-Cu)' },
    '10 mg + 10 mg + 75 mg'
  );
  assert.equal(glowParts.length, 3);
  assert.equal(glowParts[2].mg, 75);

  for (const slug of ['glow', 'klow', 'bpc-157', 'tb-500', 'ghk-cu', 'epithalon', 'mots-c', 'ss-31']) {
    const profile = resolvePeptideMonographProfile(
      { slug, supplierName: 'Lotusland Limited', coaData: { labName: 'Lotusland Lab' } },
      slug,
      'en'
    );
    assert.ok(profile.targetSystem, `${slug} must resolve targetSystem`);
    assert.ok(profile.halfLife, `${slug} must resolve halfLife`);
    assert.ok(profile.casNumber, `${slug} must resolve casNumber`);
    assert.ok(profile.molecularFormula, `${slug} must resolve molecularFormula`);
    assert.ok(Array.isArray(profile.dosePresetsMg) && profile.dosePresetsMg.length > 0, `${slug} must resolve dosePresetsMg`);
    assert.ok(!/lotusland/i.test(profile.safeTestingLabName), `${slug} must scrub internal supplier name`);
  }
});

test('GLOW recommendations never duplicate ingredients and point to live slugs with posology & safety alerts', () => {
  const recs = getProductClinicalRecommendations(
    { id: 'glow', slug: 'glow', name: 'GLOW (BPC-157 / TB-500 / GHK-Cu)' },
    'glow',
    'en'
  );
  assert.ok(recs.length >= 2);
  const recSlugs = recs.map((r) => r.slug);
  assert.equal(recSlugs.includes('bpc-157'), false);
  assert.equal(recSlugs.includes('tb-500'), false);
  assert.equal(recSlugs.includes('bac-water'), true);
  assert.equal(recSlugs.includes('bac-water-30ml'), false);

  const colvitaRec = recs.find((r) => r.slug === 'colway-colvita');
  assert.ok(colvitaRec, 'GLOW recommendations should include Colvita');
  assert.ok(colvitaRec.posology && colvitaRec.posology.includes('2 caps'), 'Colvita rec must include posology');
  assert.ok(colvitaRec.safetyNote && /fish|thyroid|iodine/i.test(colvitaRec.safetyNote), 'Colvita rec must warn on fish/iodine');
});

test('blendProtocolMatcher enforces ALL blend actives and blocks single-ingredient or prose false positives', () => {
  const glowProduct = { id: 'glow', slug: 'glow', canonicalName: 'GLOW (BPC-157 / TB-500 / GHK-Cu)' };
  const cjcIpamProduct = { id: 'cjc-1295-ipamorelin', slug: 'cjc-1295-ipamorelin', name: 'CJC-1295 + Ipamorelin' };

  const unrelatedMetabolicProto = {
    id: 'wm_005',
    slug: 'skin-rejuvenation-12w',
    name: 'Advanced Weight Management & Metabolic Longevity Protocol',
    description: 'Supports radiant skin glow and body composition.',
    compounds: [{ name: 'Selank' }, { name: 'BPC-157' }, { name: 'Tesamorelin' }, { name: 'MOTS-c' }],
  };
  const partialBpcTbProto = {
    id: 'rec_001',
    slug: 'injury-recovery-8w',
    name: 'BPC-157 & TB-500 Tissue Repair Protocol',
    compounds: [{ name: 'BPC-157' }, { name: 'TB-500' }],
  };
  const fullGlowProto = {
    id: 'glow-dermal-tissue-regeneration-8w',
    slug: 'glow-dermal-tissue-regeneration-8w',
    name: 'GLOW Dermal Matrix & Soft-Tissue Regeneration Protocol',
    targetProductIds: ['glow'],
    compounds: [{ productId: 'glow', name: 'GLOW (BPC-157 / TB-500 / GHK-Cu)' }],
  };
  const allThreeActivesProto = {
    id: 'custom-3-active',
    name: 'Custom BPC/TB/GHK Protocol',
    compounds: [{ name: 'BPC-157' }, { name: 'TB-500' }, { name: 'GHK-Cu' }],
  };
  const cjcOnlyProto = {
    id: 'ipa-only',
    name: 'Ipamorelin Recovery',
    compounds: [{ name: 'Ipamorelin' }],
  };
  const cjcBothProto = {
    id: 'HCFtYVhkbeEnHX4FJ7FR',
    name: 'CJC-1295 & Ipamorelin Synergistic HGH Optimization',
    compounds: [{ name: 'CJC-1295 (No DAC)' }, { name: 'Ipamorelin' }],
  };

  assert.equal(matchProtocolForProduct(unrelatedMetabolicProto, glowProduct), false);
  assert.equal(matchProtocolForProduct(partialBpcTbProto, glowProduct), false);
  assert.equal(matchProtocolForProduct(fullGlowProto, glowProduct), true);
  assert.equal(matchProtocolForProduct(allThreeActivesProto, glowProduct), true);

  assert.equal(matchProtocolForProduct(cjcOnlyProto, cjcIpamProduct), false);
  assert.equal(matchProtocolForProduct(cjcBothProto, cjcIpamProduct), true);
});

test('colwayInciRegistry stores verified Colvita composition (48 mg collagen, 300 mg Fucus, 12 mg Vit E + 8 mg tocotrienols)', () => {
  const colvita = COLWAY_PRODUCTS_INCI_REGISTRY['colway-colvita'];
  assert.ok(colvita, 'Missing colway-colvita entry');
  const serialized = JSON.stringify(colvita);
  assert.ok(serialized.includes('48 mg'), 'Colvita must state 48 mg lyophilized fish collagen');
  assert.ok(serialized.includes('300 mg'), 'Colvita must state 300 mg Fucus vesiculosus');
  assert.ok(serialized.includes('12 mg'), 'Colvita must state 12 mg Vitamin E');
  assert.ok(serialized.includes('8 mg'), 'Colvita must state 8 mg tocotrienols');
  assert.equal(/240\s*mg|\+42%\s*Dermal Density/i.test(serialized), false, 'Colvita must not keep inflated 240 mg / +42% claim');
});

test('GLOW Reference Dossier aggregates all 3 component dossiers & PubMed PMIDs instead of empty placeholder', () => {
  const dossier = getPeptideReferenceDossier({
    slug: 'glow',
    canonicalName: 'GLOW (BPC-157 / TB-500 / GHK-Cu)',
  });
  assert.ok(Array.isArray(dossier.literature) && dossier.literature.length >= 4);
  const pmids = dossier.literature.map((l) => l.pmid);
  assert.ok(pmids.includes('29998800'), 'Must include BPC-157 PMID');
  assert.ok(pmids.includes('23050810'), 'Must include TB-500 PMID');
  assert.ok(pmids.includes('29986520'), 'Must include GHK-Cu PMID');
  assert.equal(dossier.regulatory.officialLinks.some((l) => l.url.includes('compound/342538')), true);
  assert.equal(dossier.regulatory.brand.includes('glow Analytical Standard'), false);
});

test('CoA generator aligns GLOW lot, multi-component MS/MW, azure appearance & never leaks Atlas or Lotusland', () => {
  const coa = generateCoaData(
    {
      id: 'glow',
      slug: 'glow',
      canonicalName: 'GLOW (BPC-157 / TB-500 / GHK-Cu)',
      supplierName: 'Lotusland Limited',
      supplier: 'Lotusland',
    },
    { dosage: '10 mg + 10 mg + 75 mg' },
    { effectiveBatch: 'AS-MED-GLW10-2612' }
  );
  assert.equal(coa.lotNumber, 'AS-MED-GLW10-2612');
  const serialized = JSON.stringify(coa);
  assert.equal(/\batlas\b|\blotus\s*land\b|4113\.60|RP-GLOW/i.test(serialized), false, 'CoA must not contain Atlas, Lotusland, RP-, or Semaglutide 4113.60 MW');
  assert.ok(/azure|blue/i.test(serialized), 'GLOW CoA Appearance must reflect Cu2+ GHK-Cu azure cake');
  assert.ok(/1420\.5|4964\.4|404\.9/.test(serialized), 'GLOW CoA MS must match component ions');
});

test('Unified Clinical Dossier integrates dispensing label without CoA mismatch or duplicate buttons', () => {
  const modalPath = path.resolve(process.cwd(), 'src/components/product/MonographPreviewModal.jsx');
  const modalSrc = fs.readFileSync(modalPath, 'utf8');
  assert.ok(modalSrc.includes('resolvePeptideMonographProfile'), 'Dossier modal must use resolvePeptideMonographProfile');
  assert.ok(modalSrc.includes('generateCoaData'), 'Dossier modal must align lot/analytical fields with generateCoaData');
  assert.ok(modalSrc.includes('getMatrixReconstitutionDisplay'), 'Dossier modal must use shared reconstitution matrix helper');
  assert.ok(modalSrc.includes('dossier-dispensing-label'), 'Dispensing label must be integrated inside Dossier');
  assert.equal(/Synthetic Cyclic Agonist|PT-141 \(Bremelanotide\)|Metabolic & Endocrine Axis|Select Printable Document Format/.test(modalSrc), false, 'Dossier modal must not hardcode stale peptide specs or separate document selector tabs');

  const wsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/product/monograph/PeptideMonographWorkspace.jsx'), 'utf8');
  assert.equal(wsSrc.includes('printLabelBtn'), false, 'Workspace sidebar must not render separate Print Label button alongside Dossier');

  const sbSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/product/monograph/PeptideMonographSidebar.jsx'), 'utf8');
  assert.equal(sbSrc.includes('Print Clinical Label (300 DPI)'), false, 'Monograph sidebar must not render separate Print Clinical Label button');
  assert.ok(sbSrc.includes('Clinical Dossier'), 'Monograph sidebar must expose unified Clinical Dossier trigger');

  const pdsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/product/PublicDatasheetView.jsx'), 'utf8');
  assert.equal(pdsSrc.includes('Dispensing Vial Labels'), false, 'PublicDatasheetView TOC must not list Labels as separate category');

  const sheetSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/app/api/product-sheet/[id]/route.js'), 'utf8');
  assert.ok(sheetSrc.includes('generateCoaData'), 'Server Dossier PDF must align batch/MW/formula with CoA');
  assert.ok(sheetSrc.includes('Integrated Dispensing Label'), 'Server Dossier PDF must include integrated dispensing label section');
});

test('GCP Protocol Selector displays full protocol names without ellipsis and uses GCP Drawer/Mobile Sheet primitives', () => {
  const tabSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/product/monograph/ProtocolWorkspaceTab.jsx'), 'utf8');
  assert.ok(tabSrc.includes('GcpSideDrawer'), 'Protocol comparison must use GcpSideDrawer on desktop/tablet');
  assert.ok(tabSrc.includes('GcpMobileSheet'), 'Protocol selector/comparison must use GcpMobileSheet on mobile');
  assert.ok(tabSrc.includes('pds-gcp-mobile-trigger-btn'), 'Mobile selector must use multi-line GCP trigger button instead of truncated select');
  assert.equal(tabSrc.includes('pds-gcp-native-select'), false, 'Truncating native <select> must be removed from mobile switcher');
  assert.equal(tabSrc.includes('pds-gcp-bottom-sheet-backdrop'), false, 'Ad-hoc modal backdrop must be replaced by GCP primitives');

  const cssSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/product/monograph/monographWorkspace.css'), 'utf8');
  assert.ok(/\.pds-gcp-switcher-deck\s*\{[^}]*display:\s*grid/.test(cssSrc), 'Protocol switcher deck must use responsive CSS grid');
  const cardNameBlock = cssSrc.match(/\.pds-gcp-card-name\s*\{[^}]*\}/)?.[0] || '';
  assert.ok(cardNameBlock.includes('white-space: normal'), 'Desktop protocol card title must wrap across lines');
  assert.equal(cardNameBlock.includes('text-overflow: ellipsis'), false, 'Desktop protocol card title must never truncate with ellipsis');
  const mobileNameBlock = cssSrc.match(/\.pds-gcp-mobile-trigger-name\s*\{[^}]*\}/)?.[0] || '';
  assert.ok(mobileNameBlock.includes('white-space: normal'), 'Mobile protocol selector trigger must render full multi-line name');
});

test('Blend Reference Dossiers place blend-level references first and render summary before link', () => {
  for (const input of [
    { slug: 'glow', canonicalName: 'GLOW (BPC-157 / TB-500 / GHK-Cu)' },
    { slug: 'cagrisema', canonicalName: 'CagriSema (Cagrilintide / Semaglutide)' },
    { slug: 'wolverine', canonicalName: 'BPC-157 + TB-500' },
  ]) {
    const d = getPeptideReferenceDossier(input);
    assert.equal(d.isBlend, true, `${input.slug} must resolve as a blend reference dossier`);
    assert.equal(d.regulatory.officialLinks[0].scope, 'blend', `${input.slug} must place blend official links first`);
    assert.equal(d.literature[0].scope, 'blend', `${input.slug} must place blend combination literature first`);
    for (const lk of d.regulatory.officialLinks) {
      assert.ok(typeof lk.summary === 'string' && lk.summary.trim().length >= 25, `${input.slug} link ${lk.label} must include summary`);
      assert.ok(typeof lk.summaryEs === 'string' && lk.summaryEs.trim().length >= 25, `${input.slug} link ${lk.label} must include summaryEs`);
    }
  }

  const refSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/product/monograph/ReferencesTab.jsx'), 'utf8');
  assert.ok(refSrc.includes('blendOfficialLinks'), 'ReferencesTab must prioritize blendOfficialLinks first');
  assert.ok(refSrc.includes('blendLiterature'), 'ReferencesTab must prioritize blendLiterature first');
  const cardFn = refSrc.slice(refSrc.indexOf('const renderDatabaseLinkCard'), refSrc.indexOf('const renderStudyCard'));
  assert.ok(
    cardFn.indexOf('pds-ref-link-summary') < cardFn.indexOf('pds-ref-link-footer'),
    'Official link summary must render strictly before link CTA'
  );
  const studyFnStart = refSrc.indexOf('const renderStudyCard');
  const studyFn = refSrc.slice(studyFnStart, refSrc.indexOf('pds-references-tab', studyFnStart));
  assert.ok(
    studyFn.includes('pds-ref-link-summary') &&
      studyFn.includes('pds-ref-study-actions') &&
      studyFn.indexOf('pds-ref-link-summary') < studyFn.indexOf('pds-ref-study-actions'),
    'Clinical study summary must render strictly before PubMed/trial link CTA'
  );
});

test('WhatsApp OpenGraph metadata resolves EN/ES language, returns non-SVG PNG images, and avoids broken collection URLs', () => {
  assert.equal(resolveMetadataLang({ searchParams: { lang: 'es' } }), 'es');
  assert.equal(resolveMetadataLang({ linkData: { lang: 'es' } }), 'es');
  assert.equal(resolveMetadataLang({ targetUrl: 'https://www.atlashealth-services.com/p/glow?lang=es' }), 'es');
  assert.equal(resolveMetadataLang({ acceptLanguage: 'es-ES,es;q=0.9,en;q=0.8' }), 'es');
  assert.equal(resolveMetadataLang({ searchParams: { lang: 'en' }, linkData: { lang: 'es' } }), 'en');

  const esContent = resolveSocialContent({
    product: { slug: 'glow', canonicalName: 'GLOW', purity: '≥ 99.0% (RP-HPLC Verified)' },
    variant: { format: 'Vial' },
    lang: 'es',
  });
  assert.ok(/Monografía/i.test(esContent.title), 'Spanish social title must localize to Monografía');
  assert.ok(/Especificaciones clínicas verificadas/i.test(esContent.description), 'Spanish social description must localize');

  const enContent = resolveSocialContent({
    product: { slug: 'glow', canonicalName: 'GLOW', purity: '≥ 99.0% (RP-HPLC Verified)' },
    variant: { format: 'Vial' },
    lang: 'en',
  });
  assert.ok(/Clinical Monograph/i.test(enContent.title), 'English social title must localize to Clinical Monograph');

  const glowOgImg = resolveSocialImage({ slug: 'glow', format: 'vial' }, 'vial', 'es');
  assert.equal(glowOgImg.toLowerCase().includes('.svg'), false, 'WhatsApp OG image must never be SVG');
  assert.ok(glowOgImg.includes('/api/og?topic=peptides&lang=es'), 'GLOW fallback OG image must use bilingual PNG /api/og');

  const ogCardSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/app/api/og-card/route.js'), 'utf8');
  assert.ok(ogCardSrc.includes('ImageResponse'), 'api/og-card must emit ImageResponse PNG instead of SVG for WhatsApp');

  const colSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/app/collection/[slug]/page.jsx'), 'utf8');
  assert.equal(/\/images\/og-(?:peptides|protocols)\.png/.test(colSrc), false, 'collection/[slug] must not reference missing /images/og-*.png paths');
});
