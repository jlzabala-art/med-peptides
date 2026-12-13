import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import test from 'node:test';
import { PDFDocument, rgb } from 'pdf-lib';
import {
  ALLOWED_24GENOMICS_DIET_GENES,
  normalize24gGenotypes,
  evaluate24gDietEffectiveness,
  evaluate24gWeightReboundRisk,
} from '../src/data/genomics/dietReboundEngine24g.js';
import {
  DEFAULT_HOSSAM_GENOTYPES,
  WAFA_BURUD_GENOTYPES,
  ARSHIYA_GENOTYPES,
  evaluateNutrigenomicProfile,
} from '../src/data/genomics/clinicalNutrigenomicEngine.js';
import {
  registerArabicFonts,
  shapeArabicForPdf,
  drawRtlText,
  drawRtlWrappedBlock,
} from '../src/lib/pdf/arabicPdfHelper.js';
import {
  AR_17_FAMILIES,
  AR_PLATE_STEPS,
  translateFoodNameAr,
} from '../src/data/genomics/i18n/arClinicalCatalog.js';
import {
  isRtlLanguage,
  resolvePatientMarketContext,
  tDna,
} from '../src/utils/genomics/dnaPortalI18n.js';
import {
  ALLOWED_SCAN_MODES,
  matchTextAgainstMasterCatalog,
  reconcileReplyWithCatalog,
  resolveCatalogTrafficLight,
} from '../src/lib/genomics/nutritionMatcher.js';

const FAGRON_EXCLUSIVE_GENES = [
  'ADIPOQ',
  'KCTD10',
  'MMAB',
  'APOA2',
  'LEPR',
  'ACSL5',
  'ADRB2',
  'GHSR',
  'SH2B1',
];

test('24Genomics panel outputs exclude markers supplied only by optional raw data', () => {
  const normalized = normalize24gGenotypes({
    FTO_rs9939609: 'AC',
    IRS1_rs1801278: 'TT',
    PPARG_rs1801282: 'CC',
    ADIPOQ: 'GG',
    LEPR: 'AA',
  });
  assert.deepEqual(Object.keys(normalized).sort(), [...ALLOWED_24GENOMICS_DIET_GENES].sort());
  for (const gene of FAGRON_EXCLUSIVE_GENES) {
    assert.equal(gene in normalized, false);
  }
  const diet = evaluate24gDietEffectiveness(normalized);
  const rebound = evaluate24gWeightReboundRisk(normalized);
  const panelMarkers = diet.diets.flatMap((item) => item.markers.map((marker) => marker.gene));
  for (const gene of FAGRON_EXCLUSIVE_GENES) {
    assert.equal(panelMarkers.includes(gene), false);
    assert.doesNotMatch(rebound.summaryClinical, new RegExp(`\\b${gene}\\b`));
  }
  const rawGsa24Snps = { rs17300539: 'GG', rs5082: 'CC' };
  const enhancedDiet = evaluate24gDietEffectiveness(normalized, { rawGsa24Snps });
  const enhancedRebound = evaluate24gWeightReboundRisk(normalized, { rawGsa24Snps });
  assert.match(enhancedRebound.summaryClinical, /ADIPOQ/);
  assert.ok(enhancedDiet.diets.some((item) => item.markers.some((marker) => marker.gene === 'APOA2')));
});

test('Hossam G000943554: produces expected Mediterranean > High-Protein > Low-Carb > Low-Calorie > Low-Fat ranking and High Rebound Risk', () => {
  const diet = evaluate24gDietEffectiveness(DEFAULT_HOSSAM_GENOTYPES);
  const rebound = evaluate24gWeightReboundRisk(DEFAULT_HOSSAM_GENOTYPES);

  assert.equal(diet.byId.mediterranean.scorePercent, 90);
  assert.equal(diet.byId.highProtein.scorePercent, 78);
  assert.equal(diet.byId.lowCarb.scorePercent, 72);
  assert.equal(diet.byId.lowCalorie.scorePercent, 62);
  assert.equal(diet.byId.lowFat.scorePercent, 36);
  assert.equal(diet.recommendedDiet.primary.id, 'mediterranean');
  assert.equal(diet.recommendedDiet.bestRestrictive.id, 'highProtein');
  assert.equal(diet.recommendedDiet.avoidedDiet.id, 'lowFat');

  assert.equal(rebound.riskPercent, 88);
  assert.equal(rebound.tier, 'high');
});

test('Arshiya G001321423 & Wafa G000943568 & protective baseline remain deterministic within [12, 95]', () => {
  const arshiyaDiet = evaluate24gDietEffectiveness(ARSHIYA_GENOTYPES);
  const arshiyaRebound = evaluate24gWeightReboundRisk(ARSHIYA_GENOTYPES);
  assert.ok(arshiyaDiet.byId.lowFat.scorePercent >= 75, 'Arshiya IRS1 CC should show high Low-Fat efficacy');
  assert.ok(arshiyaDiet.byId.lowCarb.scorePercent < arshiyaDiet.byId.lowFat.scorePercent);
  assert.equal(arshiyaRebound.tier, 'medium_high');

  const wafaRebound = evaluate24gWeightReboundRisk(WAFA_BURUD_GENOTYPES);
  assert.ok(wafaRebound.riskPercent >= 55 && wafaRebound.riskPercent <= 74);
  assert.equal(wafaRebound.tier, 'medium_high');

  const lowRisk = evaluate24gWeightReboundRisk({
    FTO: 'TT',
    MC4R: 'TT',
    CLOCK: 'GG',
    TAS2R38: 'AA',
    FUT1: 'GG',
    IRS1: 'CC',
    PPARG: 'CC',
  });
  assert.ok(lowRisk.riskPercent < 35);
  assert.equal(lowRisk.tier, 'low');
});

test('evaluateNutrigenomicProfile integrates 24Genomics Diet Effectiveness & Weight Rebound Risk cleanly', () => {
  const plan = evaluateNutrigenomicProfile({ sampleCode: 'G000943554' });
  assert.ok(plan.dietEffectivenessProfile);
  assert.ok(plan.weightReboundProfile);
  assert.equal(plan.dietEffectivenessProfile.diets.length, 5);
  for (const d of plan.dietEffectivenessProfile.diets) {
    assert.ok(d.scorePercent >= 15 && d.scorePercent <= 95);
  }
  assert.ok(plan.weightReboundProfile.riskPercent >= 12 && plan.weightReboundProfile.riskPercent <= 95);
});

test('DNA Patient Portal & Labels Rail GCP UX guards: zero colliding TopBar switchers, zero OS emoji nav icons, symmetric 4-col roadmap', () => {
  const dnaPortalSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/patient/dna-report/PatientDnaPortalClient.jsx'),
    'utf8'
  );
  assert.equal(dnaPortalSrc.includes('<PortalContextSwitcher'), false);
  assert.equal(dnaPortalSrc.includes('<NominalWelcomeBanner'), false);
  const chaptersBlock = dnaPortalSrc.match(/const CHAPTERS = \[[\s\S]*?\];/)?.[0] || '';
  assert.ok(chaptersBlock.length > 0, 'CHAPTERS array must exist');
  for (const emoji of ['🧬', '🌍', '🥗', '📅', '🛒', '💊', '📥']) {
    assert.equal(chaptersBlock.includes(emoji), false, `CHAPTERS must not use OS emoji ${emoji}`);
  }

  const roadmapSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaReportRoadmap.jsx'),
    'utf8'
  );
  assert.equal(roadmapSrc.includes('dna-roadmap-grid'), true);
  assert.equal(roadmapSrc.includes("onSelectSection?.('priorities')"), true);
  for (const emoji of ['👤', '🛒', '👨‍🍳', '💊']) {
    assert.equal(roadmapSrc.includes(emoji), false, `Roadmap must not use OS emoji ${emoji}`);
  }

  const b2bMenuSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/shared/B2BUniversalMenu.jsx'),
    'utf8'
  );
  assert.equal(b2bMenuSrc.includes("!pathname.startsWith('/labels')"), true);

  const labelsClientSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/labels/LabelsPageClient.jsx'),
    'utf8'
  );
  assert.equal(labelsClientSrc.includes('pls-rail-facet-btn'), false);
  assert.equal(labelsClientSrc.includes('returnToWorklistIfOpen'), true);
});

test('DNA Patient Portal Mobile-First UX guards: 56px non-wrapping TopBar, iOS safe-area dock, cards mobileView, 16px mobile inputs', () => {
  const dnaPortalSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/patient/dna-report/PatientDnaPortalClient.jsx'),
    'utf8'
  );
  assert.equal(dnaPortalSrc.includes('env(safe-area-inset-bottom'), true);
  assert.equal(dnaPortalSrc.includes('Patient PDF (11p)'), true);
  assert.equal(/\.dna-topbar-inner\s*\{[^}]*flex-wrap:\s*wrap/.test(dnaPortalSrc), false);
  assert.equal(dnaPortalSrc.includes('font-size: 16px !important'), true);

  const rxSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaCompoundingPrescription.jsx'),
    'utf8'
  );
  assert.equal(rxSrc.includes('mobileView="cards"'), true);
  assert.equal(rxSrc.includes('mobileView="scroll"'), false);
  assert.equal(rxSrc.includes("gridTemplateColumns: '1.2fr 1fr'"), false);

  const grocerySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaGroceryChecklist.jsx'),
    'utf8'
  );
  assert.equal(grocerySrc.includes("minHeight: '44px'"), true);

  const foodMatrixSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaFoodMatrixSection.jsx'),
    'utf8'
  );
  assert.equal(foodMatrixSrc.includes('checkGroceryItem(food.nameEn)'), true);
  assert.equal(foodMatrixSrc.includes('!!checkedGroceryItems'), false);
});

test('DNA Patient Portal Zero-Hardcode, Arabic RTL & Atlas AI Pro guards', async () => {
  const pageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/patient/dna-report/page.jsx'),
    'utf8'
  );
  assert.equal(pageSrc.includes('isWafa'), false);
  assert.equal(pageSrc.includes('Ms. Wafa Burud'), false);

  const ancestrySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaAncestryHeritageSection.jsx'),
    'utf8'
  );
  assert.equal(ancestrySrc.includes('80.61% Indian Subcontinent'), false);
  assert.equal(ancestrySrc.includes('Andhra Pradesh'), false);
  assert.equal(ancestrySrc.includes('Harappan & Indus Valley (32.8%)'), false);
  assert.equal(ancestrySrc.includes("|| \"M2a'b\""), false);

  const dnaPortalSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/patient/dna-report/PatientDnaPortalClient.jsx'),
    'utf8'
  );
  assert.equal(dnaPortalSrc.includes('Transcend Healthcare'), false);
  assert.equal(dnaPortalSrc.includes('Dr. Sajid Burud'), false);
  assert.equal(dnaPortalSrc.includes('Monoprix'), false);
  assert.equal(dnaPortalSrc.includes('dynamic('), true);
  assert.equal(dnaPortalSrc.includes('dir={isRtl ?'), true);
  assert.equal(dnaPortalSrc.includes('masterFoodCatalog'), true);
  assert.equal(dnaPortalSrc.includes('useDnaGroceryList'), true);
  assert.equal(dnaPortalSrc.includes('DnaAtlasAiDrawer'), true);

  const helpSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaHelpDrawer.jsx'),
    'utf8'
  );
  assert.equal(helpSrc.includes('Transcend Healthcare'), false);
  assert.equal(helpSrc.includes('Dr. Sajid Burud'), false);

  const foodMatrixSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaFoodMatrixSection.jsx'),
    'utf8'
  );
  assert.equal(foodMatrixSrc.includes('MCM6 GG (Dairy-Free)'), false);

  const mealPdfRouteSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/api/reports/24genomics-mealplan-pdf/route.js'),
    'utf8'
  );
  const patientPdfRouteSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/api/reports/24genomics-patient-pdf/route.js'),
    'utf8'
  );
  assert.equal(mealPdfRouteSrc.includes('isWafa'), false);
  assert.equal(mealPdfRouteSrc.includes('generateArabicDnaPdf'), true);
  assert.equal(patientPdfRouteSrc.includes('isWafa'), false);
  assert.equal(patientPdfRouteSrc.includes('generateArabicDnaPdf'), true);

  // Verify i18n, RTL detection, Arabic catalog coverage & dynamic market helper
  assert.equal(isRtlLanguage('ar'), true);
  assert.equal(isRtlLanguage('en'), false);
  assert.equal(Object.keys(AR_17_FAMILIES).length, 17);
  assert.equal(AR_PLATE_STEPS.length, 3);
  assert.ok(translateFoodNameAr('Cold-Pressed Extra Virgin Olive Oil (EVOO)').includes('زيت الزيتون'));
  assert.equal(tDna('ar', 'eatFreely'), 'تناول بحرية');
  assert.equal(resolvePatientMarketContext({ clinic: 'Custom Regional Clinic' }).regionLabel, 'Personalized Region');

  // Real Arabic BiDi shaping + IBM Plex Sans Arabic TTF PDF embedding test
  const shaped = shapeArabicForPdf('المغنيسيوم 300 mg · MCM6 GG');
  assert.ok(shaped.includes('300 mg'), `Expected LTR clinical dose preserved in RTL visual run, got: ${shaped}`);

  const pdfDoc = await PDFDocument.create();
  const { arRegular, arBold } = await registerArabicFonts(pdfDoc);
  const pg = pdfDoc.addPage([595.28, 841.89]);
  drawRtlText(pg, 'تقرير التغذية الدقيقة المبني على الحمض النووي', {
    rightX: 555,
    y: 780,
    size: 14,
    font: arBold,
    color: rgb(0.1, 0.45, 0.91),
  });
  drawRtlWrappedBlock(pg, 'المغنيسيوم 300 mg يومياً مع زيت الزيتون البكر الممتاز (1-2-3).', {
    rightX: 555,
    y: 750,
    size: 10,
    font: arRegular,
    color: rgb(0.2, 0.2, 0.2),
    maxWidth: 480,
    lineHeight: 14,
  });
  const pdfBytes = await pdfDoc.save();
  assert.ok(pdfBytes instanceof Uint8Array && pdfBytes.length > 15000);
  assert.equal(String.fromCharCode(...pdfBytes.slice(0, 5)), '%PDF-');
});

test('DNA Nutrition Scanner matcher, verdict reconciliation & discoverability guards', () => {
  assert.deepEqual(ALLOWED_SCAN_MODES, [
    'auto',
    'product_label',
    'restaurant_menu',
    'dish_photo',
    'text_ingredients',
  ]);

  const profile = evaluateNutrigenomicProfile({
    sampleCode: 'G000943554',
    genotypes: DEFAULT_HOSSAM_GENOTYPES,
  });
  const catalog = profile.masterFoodCatalog || [];
  assert.ok(catalog.length >= 100);

  // English, Spanish, and Arabic deterministic catalog matching
  const enHits = matchTextAgainstMasterCatalog('grilled wild salmon with extra virgin olive oil', catalog);
  assert.ok(enHits.some((h) => h.nameEn.includes('Salmon') && h.trafficLight === 'GREEN'));
  assert.ok(enHits.some((h) => h.nameEn.includes('Olive Oil') && h.trafficLight === 'GREEN'));

  const esHits = matchTextAgainstMasterCatalog('salmón a la plancha con aguacate y aceite de oliva', catalog);
  assert.ok(esHits.some((h) => h.nameEn.includes('Salmon')));
  assert.ok(esHits.some((h) => h.nameEn.includes('Olive Oil') || h.nameEn.includes('Avocado')));

  const arHits = matchTextAgainstMasterCatalog('السلمون المشوي مع زيت الزيتون', catalog);
  assert.ok(arHits.some((h) => h.nameEn.includes('Salmon')));
  assert.ok(arHits.some((h) => h.nameEn.includes('Olive Oil')));

  // Contradiction check: if AI mistakenly labels a RED catalog item as GREEN, reconciliation restores RED
  const redItem =
    catalog.find((f) => resolveCatalogTrafficLight(f) === 'RED' && /Sunflower/i.test(f.nameEn)) ||
    catalog.find((f) => resolveCatalogTrafficLight(f) === 'RED');
  assert.ok(redItem);

  const reconciled = reconcileReplyWithCatalog(
    {
      answer: 'Test verdict',
      foodBadges: [{ name: redItem.nameEn, status: 'GREEN', note: 'wrong status from model' }],
      nutritionVerdict: {
        mode: 'product_label',
        itemTitle: 'Test Packaged Snack',
        verdict: 'GREEN',
        suitabilityScore: 145,
        headline: 'Check triggers',
        flaggedTriggers: ['Refined seed oil'],
        detectedItems: [{ name: redItem.nameEn, status: 'GREEN', reason: 'Model mistake' }],
        betterSwaps: ['Cold-Pressed Extra Virgin Olive Oil (EVOO)'],
      },
    },
    catalog
  );

  assert.equal(reconciled.foodBadges[0].status, 'RED');
  assert.equal(reconciled.foodBadges[0].verifiedFromCatalog, true);
  assert.equal(reconciled.nutritionVerdict.suitabilityScore, 100);
  assert.equal(reconciled.nutritionVerdict.detectedItems[0].status, 'RED');
  assert.equal(reconciled.nutritionVerdict.detectedItems[0].verifiedFromCatalog, true);
  // Single verified RED item forces top-level verdict RED
  assert.equal(reconciled.nutritionVerdict.verdict, 'RED');

  // Static guards across backend, drawer, verdict card, strip, food matrix & client
  const routeSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/api/genomics/dna-ai/route.js'),
    'utf8'
  );
  const drawerSrc = [
    'src/components/patient/dna/DnaAtlasAiDrawer.jsx',
    'src/components/patient/dna/ai/DnaAtlasAiWorkspace.jsx',
    'src/components/patient/dna/ai/DnaAiComposer.jsx',
  ]
    .map((p) => {
      const full = path.resolve(process.cwd(), p);
      return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
    })
    .join('\n');
  const verdictCardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaNutritionVerdictCard.jsx'),
    'utf8'
  );
  const stripSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaNutritionScannerStrip.jsx'),
    'utf8'
  );
  const clientSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/patient/dna-report/PatientDnaPortalClient.jsx'),
    'utf8'
  );
  const foodMatrixSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaFoodMatrixSection.jsx'),
    'utf8'
  );

  assert.equal(routeSrc.includes('reconcileReplyWithCatalog'), true);
  assert.equal(routeSrc.includes('nutritionVerdict'), true);
  assert.equal(drawerSrc.includes('DnaNutritionVerdictCard'), true);
  assert.equal(drawerSrc.includes('capture="environment"'), true);
  assert.equal(drawerSrc.includes('galleryInputRef'), true);
  assert.equal(verdictCardSrc.includes('onAddGroceryItem'), true);
  assert.equal(stripSrc.includes('product_label'), true);
  assert.equal(stripSrc.includes('restaurant_menu'), true);
  assert.equal(clientSrc.includes('DnaNutritionScannerStrip'), true);
  assert.equal(clientSrc.includes('analyzeWithAiCta'), true);
  assert.equal(foodMatrixSrc.includes('onAnalyzeWithAi'), true);
});

test('DNA Patient Portal Native Arabic & RTL Excellence guards', () => {
  const layoutSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/patient/dna-report/layout.jsx'),
    'utf8'
  );
  const arPageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/patient/dna-report/ar/page.jsx'),
    'utf8'
  );
  const loaderSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/patient/dna-report/dnaReportServerLoader.jsx'),
    'utf8'
  );
  const sidebarCss = fs.readFileSync(
    path.resolve(process.cwd(), 'src/styles/gcp-sidebar.css'),
    'utf8'
  );
  const todayHubSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaLivingTodayHub.jsx'),
    'utf8'
  );
  const translatorSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/lib/genomics/translateGenomicReportAr.js'),
    'utf8'
  );

  assert.equal(layoutSrc.includes('ibm-plex-sans-arabic'), true);
  assert.equal(layoutSrc.includes('--font-ibm-arabic'), true);
  assert.equal(arPageSrc.includes("forcedLanguage: 'ar'"), true);
  assert.equal(loaderSrc.includes('initialLanguage'), true);
  assert.equal(loaderSrc.includes('buildDeterministicArabicFallback'), true);
  assert.equal(sidebarCss.includes('.dna-rtl-root[dir="rtl"] *'), true);
  assert.equal(sidebarCss.includes('letter-spacing: 0 !important'), true);
  assert.equal(todayHubSrc.includes('`${currentSlot}Ar`'), true);
  assert.equal(todayHubSrc.includes('dna-rtl-flip'), true);
  assert.equal(todayHubSrc.includes('<bdi dir="ltr">'), true);
  assert.equal(translatorSrc.includes("AR_SCHEMA_VERSION = 'v2'"), true);
  assert.equal(translatorSrc.includes('capsules:'), true);

  // Guard against Arabic PDF double-reversal (fontkit vs arabic-reshaper) & width under-measurement
  const pdfHelperSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/lib/pdf/arabicPdfHelper.js'),
    'utf8'
  );
  assert.equal(pdfHelperSrc.includes('splitRtlVisualRuns'), true);
  assert.equal(pdfHelperSrc.includes('measureRunWidth'), true);
  assert.equal(pdfHelperSrc.includes('arabic-reshaper'), false);

  // Guard 100% Arabic translation for prefixed grocery items, categories, and pharmaceutical APIs
  assert.equal(translateFoodNameAr('[Superfood] Wild Rocket / Arugula').includes('الجرجير'), true);
  assert.equal(translateFoodNameAr('[Moderate] 24-Month Aged Parmigiano Reggiano').includes('باعتدال:'), true);
});
