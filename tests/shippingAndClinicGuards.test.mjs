import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  getCustomsFriendlySuggestions,
  getCustomsFriendlyDefault,
  isDeprecatedBotanicalShippingTitle,
} from '../src/utils/labels/customsNaming.js';
import { getLegacyLabelSuggestions } from '../src/utils/legacyLabels.js';
import {
  normalizeClinicName,
  normalizeClinicTuple,
  sanitizeNovaClinicText,
  isNovaClinicVariant,
  CANONICAL_NOVA_CLINIC_ID,
  CANONICAL_NOVA_CLINIC_NAME,
} from '../src/utils/clinicNormalizer.js';
import { normalizePrescriptionWritePayload } from '../src/utils/firestoreModelGuard.js';
import { computeDynamicVialReconstitution } from '../src/utils/vialReconstitutionMath.js';

test('Shipping labels: Nadeen Progesterone 300 mg (60 Capsules) defaults strictly to Hair Vitamins 60 caps', () => {
  const item = {
    patientName: 'Nadeen A A M Albahar',
    productTitle: 'Oral supplement P 300 mg',
    formula: 'Micronized Progesterone 300 mg capsules',
    volume: '60 Capsules',
    courseDurationDays: 60,
  };
  const suggestions = getCustomsFriendlySuggestions(item);
  assert.equal(suggestions[0], 'Hair Vitamins 60 caps');
  assert.equal(getCustomsFriendlyDefault(item), 'Hair Vitamins 60 caps');
  assert.equal(getLegacyLabelSuggestions(item)[0], 'Hair Vitamins 60 caps');
  for (const s of suggestions) {
    assert.equal(isDeprecatedBotanicalShippingTitle(s), false, `Deprecated botanical name leaked: ${s}`);
  }
});

test('Shipping labels: Nadeen Testosterone 0.75 mg Pentravan (60 mL) defaults strictly to Hair Mask 60ml', () => {
  const item = {
    patientName: 'Nadeen A A M Albahar',
    productTitle: 'Morning T Cream',
    formula: 'Bioidentical Testosterone 0.75 mg',
    vehicle: 'Pentravan Transdermal Base',
    volume: '60 mL',
    courseDurationDays: 60,
  };
  const suggestions = getCustomsFriendlySuggestions(item);
  assert.equal(suggestions[0], 'Hair Mask 60ml');
  assert.equal(getCustomsFriendlyDefault(item), 'Hair Mask 60ml');
  for (const s of suggestions) {
    assert.equal(isDeprecatedBotanicalShippingTitle(s), false, `Deprecated botanical name leaked: ${s}`);
  }
});

test('Shipping labels: Zero botanical/nutricosmetic names across all dosage forms', () => {
  const cases = [
    { productTitle: 'Phase 1 Compounded Protocol', volume: '90 Capsules (3 Months)', formula: 'Saw Palmetto + Pumpkin Seed Oil' },
    { productTitle: 'Topical Wash', volume: '250 mL' },
    { productTitle: 'TrichoSol 100ml', volume: '100 mL' },
    { productTitle: 'TrichoOil 30ml', volume: '30 mL' },
    { productTitle: 'TrichoFoam 100ml', volume: '100 mL' },
    { productTitle: 'BPC-157 Lyophilized Vial', volume: '10 mL' },
    { productTitle: 'Semaglutide Pen', volume: '3 mL' },
    { productTitle: 'Intranasal Spray', volume: '10 mL' },
    { productTitle: 'Glycolic Dermpeel Solution', volume: '60 mL' },
  ];

  for (const item of cases) {
    const suggestions = getCustomsFriendlySuggestions(item);
    assert.ok(suggestions.length > 0, `No suggestions for ${item.productTitle}`);
    for (const s of suggestions) {
      assert.equal(
        isDeprecatedBotanicalShippingTitle(s),
        false,
        `Forbidden botanical shipping name "${s}" returned for "${item.productTitle}"`
      );
      assert.match(s, /\bHair\b/i, `Shipping suggestion "${s}" must belong to Hair family`);
    }
  }
});

test('Clinic normalizer: collapses all Nova variants to The Nova Clinic and preserves unrelated clinics', () => {
  const novaVariants = [
    'NOVA Clinic',
    'Nova Clinic',
    'The Nova Clinic',
    'The Nova Clinic Dubai',
    'Nova Clinic Dubai',
    'NOVA Plastic Surgery Clinic',
    'Nova Plastic Surgery Clinic',
    'NOVA Plastic Surgery Clinic, Dubai',
    'NOVA PLASTIC SURGERY CLINIC - Dubai',
    'NOVA Clinic · Dubai Healthcare City, Dubai, UAE',
    'NOVA Clinic Day Surgery Center, Dubai',
    'NOVA Aesthetics & Wellness',
    'NOVA Aesthetics & Wellness / NOVA PLASTIC SURGERY CLINIC',
    'NOVA Clinic / NOVA Plastic Surgery Clinic',
    'nova_clinic',
    'the-nova-clinic',
  ];

  for (const v of novaVariants) {
    assert.equal(isNovaClinicVariant(v), true, `Expected Nova variant match for "${v}"`);
    assert.equal(normalizeClinicName(v), CANONICAL_NOVA_CLINIC_NAME, `Failed canonicalizing "${v}"`);
    const tuple = normalizeClinicTuple({ clinicName: v });
    assert.equal(tuple.clinicId, CANONICAL_NOVA_CLINIC_ID);
    assert.equal(tuple.clinicName, CANONICAL_NOVA_CLINIC_NAME);
  }

  const nonNova = [
    'Shamma Clinic by Novomed LLC',
    'Novomed Integrative Medicine',
    'My London Skin Clinic',
    'The Masters Medical Center',
    'Arthregen Clinic',
  ];
  for (const other of nonNova) {
    assert.equal(isNovaClinicVariant(other), false, `False positive on non-Nova clinic "${other}"`);
    assert.equal(normalizeClinicName(other), other);
  }
});

test('Firestore write guard & markdown sanitizer strip Nova Plastic Surgery Clinic everywhere', () => {
  const guarded = normalizePrescriptionWritePayload({
    status: 'approved',
    clinicName: 'Nova Plastic Surgery Clinic',
    clinic: 'NOVA Clinic · Dubai Healthcare City, Dubai, UAE',
    doctor: { name: 'Dr. Marina Cordeiro Fernandes', clinicName: 'NOVA Plastic Surgery Clinic, Dubai' },
    pharmacyLabels: [
      {
        productTitle: 'Morning T Cream',
        clinicName: 'Nova Plastic Surgery Clinic',
        labelMarkdown: 'Rx: Dr. Marina Cordeiro Fernandes · Nova Plastic Surgery Clinic · Certified Doctor',
      },
    ],
  });

  assert.equal(guarded.clinicName, CANONICAL_NOVA_CLINIC_NAME);
  assert.equal(guarded.clinic, CANONICAL_NOVA_CLINIC_NAME);
  assert.equal(guarded.clinicId, CANONICAL_NOVA_CLINIC_ID);
  assert.equal(guarded.doctor.clinicName, CANONICAL_NOVA_CLINIC_NAME);
  assert.equal(guarded.pharmacyLabels[0].clinicName, CANONICAL_NOVA_CLINIC_NAME);
  assert.equal(guarded.pharmacyLabels[0].clinicId, CANONICAL_NOVA_CLINIC_ID);
  assert.ok(!guarded.pharmacyLabels[0].labelMarkdown.includes('Plastic Surgery'));
  assert.ok(guarded.pharmacyLabels[0].labelMarkdown.includes(CANONICAL_NOVA_CLINIC_NAME));
  assert.equal(
    sanitizeNovaClinicText('Dr. Marina · NOVA Plastic Surgery Clinic, Dubai'),
    'Dr. Marina · The Nova Clinic'
  );
});

test('Labels Studio UX & Architecture Guards: edit tab bug fixed, clear Edit buttons, static CSS, and post-import edit mode', () => {
  const modalSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/prescription/PharmacyLabelsModal.jsx'),
    'utf8'
  );
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/prescription/labels/LabelsPreviewColumn.jsx'),
    'utf8'
  );
  const pageClientSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/labels/LabelsPageClient.jsx'),
    'utf8'
  );

  // 1. Critical modal edit tab bug must stay fixed
  assert.ok(
    modalSrc.includes("(modalMainTab === 'label' || modalMainTab === 'edit')"),
    'PharmacyLabelsModal must render body for both label and edit tabs'
  );

  // 2. Modular decomposition & zero inline <style> block
  assert.ok(modalSrc.includes("import '@/styles/labels-studio.css';"), 'Static labels-studio.css must be imported');
  assert.ok(!modalSrc.includes('<style>{`'), 'Inline <style> monolith must stay extracted');
  assert.ok(modalSrc.includes('<LabelsPreviewColumn'), 'Must use unified LabelsPreviewColumn');
  assert.ok(modalSrc.includes('<LabelEditorStickyBar'), 'Must render sticky editor action bar');
  assert.ok(modalSrc.includes('<LabelActionFooter'), 'Must render modular LabelActionFooter');
  assert.ok(modalSrc.includes('useLabelExporters('), 'Must use extracted useLabelExporters hook');

  // 3. Clear Edit buttons + inline Hair selector on preview cards
  assert.ok(previewSrc.includes('data-testid="edit-delivery-btn"'), 'Delivery card must expose explicit Edit Delivery button');
  assert.ok(previewSrc.includes('data-testid="edit-shipping-btn"'), 'Shipping card must expose explicit Edit Shipping button');
  assert.ok(previewSrc.includes('gcp-shipping-quick-bar'), 'Shipping card must include 1-click inline Hair selector');

  // 4. Bidirectional edit sync + post-import edit mode in LabelsPageClient
  assert.ok(pageClientSrc.includes('onEditModeChange='), 'LabelsPageClient must pass onEditModeChange to PharmacyLabelsModal');
  assert.ok(
    /onImported=[\s\S]{0,260}setIsEditing\(true\)/.test(pageClientSrc),
    'Importing a prescription in /labels must open directly into edit mode for immediate review'
  );

  // 5. Orphaned DeliveryLabelControls removed
  assert.equal(
    fs.existsSync(path.resolve(process.cwd(), 'src/components/prescription/labels/DeliveryLabelControls.jsx')),
    false,
    'Dead orphan DeliveryLabelControls.jsx must not exist'
  );
});

test('Peptides Pricing Spanish i18n sync: header, filters hook, footer, and page stay 100% aligned with workspace.lang', () => {
  const headerSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/shared/PublicUnifiedHeader.jsx'),
    'utf8'
  );
  const filtersSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/hooks/pricing/usePeptidesFilters.js'),
    'utf8'
  );
  const footerSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/shared/PublicUnifiedFooter.jsx'),
    'utf8'
  );
  const peptidesSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/pricing/peptides/PeptidesPriceListClient.jsx'),
    'utf8'
  );

  assert.ok(
    headerSrc.includes("const effectiveLang = workspace?.lang || lang || 'en';\n  const isSpanish = effectiveLang === 'es';"),
    'PublicUnifiedHeader must derive isSpanish from effectiveLang (workspace?.lang || lang)'
  );
  assert.ok(
    filtersSrc.includes('usePublicWorkspace') && filtersSrc.includes("atlas-language-changed"),
    'usePeptidesFilters must sync with PublicWorkspaceContext and atlas-language-changed'
  );
  assert.ok(
    footerSrc.includes('usePublicWorkspace') && footerSrc.includes("atlas-language-changed"),
    'PublicUnifiedFooter must reactively sync with PublicWorkspaceContext and atlas-language-changed'
  );
  assert.ok(
    peptidesSrc.includes('footerProps={{ lang }}'),
    'PeptidesPriceListClient must pass footerProps={{ lang }} to PricingScheduleShell'
  );
});

test('Dynamic per-vial reconstitution math accurately scales BPC-157 2mg/5mg/10mg and guards blends', () => {
  // BPC-157 2 mg (EN & ES) — fixes static 5 mg dosing bug
  const bpc2En = computeDynamicVialReconstitution('bpc157', '2 mg', 'BPC-157', false);
  assert.equal(bpc2En.isBlend, false);
  assert.equal(bpc2En.computedForVialMg, 2);
  assert.equal(bpc2En.bacMl, 1);
  assert.equal(bpc2En.concMgPerMl, 2);
  assert.equal(bpc2En.drawIu, 12.5);
  assert.equal(bpc2En.dosesPerVial, 8);
  assert.ok(bpc2En.recon.includes('1 mL BAC Water → 2 mg/mL (2 mg vial)'));
  assert.ok(bpc2En.syringeCalc.includes('12.5 IU (0.125 mL) = 250 mcg'));
  assert.ok(bpc2En.vialYield.includes('8 doses @ 250 mcg'));

  const bpc2Es = computeDynamicVialReconstitution('bpc157', '2 mg', 'BPC-157', true);
  assert.ok(bpc2Es.recon.includes('1 mL Agua BAC → 2 mg/mL (vial 2 mg)'));
  assert.ok(bpc2Es.syringeCalc.includes('12.5 UI (0.125 mL) = 250 mcg'));
  assert.ok(bpc2Es.vialYield.includes('8 dosis de 250 mcg'));

  // BPC-157 5 mg
  const bpc5 = computeDynamicVialReconstitution('bpc157', '5 mg', 'BPC-157', false);
  assert.equal(bpc5.bacMl, 2);
  assert.equal(bpc5.concMgPerMl, 2.5);
  assert.equal(bpc5.drawIu, 10);
  assert.equal(bpc5.dosesPerVial, 20);

  // BPC-157 10 mg
  const bpc10 = computeDynamicVialReconstitution('bpc157', '10 mg', 'BPC-157', false);
  assert.equal(bpc10.bacMl, 2);
  assert.equal(bpc10.concMgPerMl, 5);
  assert.equal(bpc10.drawIu, 5);
  assert.equal(bpc10.dosesPerVial, 40);

  // Multi-peptide blends must NOT compute single-molecule math
  const blend = computeDynamicVialReconstitution('bpc157', '10 mg Total', 'BPC-157 + TB-500', true);
  assert.equal(blend.isBlend, true);
  assert.equal(blend.computedForVialMg, null);
  assert.ok(blend.syringeCalc.includes('Fórmula combinada'));
});

test('Unified GCP PeptideClinicalDetailPanel guards: shared by Laptop & Mobile, zero inline <style>, bilingual actions', () => {
  const columnsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/pricing/peptides/PeptidesTableColumns.jsx'),
    'utf8'
  );
  const mobileCardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/pricing/peptides/PeptideMobileCard.jsx'),
    'utf8'
  );
  const panelSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/pricing/peptides/PeptideClinicalDetailPanel.jsx'),
    'utf8'
  );
  const actionsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/pricing/shared/PriceScheduleExpandedActions.jsx'),
    'utf8'
  );

  assert.ok(columnsSrc.includes('<PeptideClinicalDetailPanel'), 'Desktop PeptidesTableColumns must render unified PeptideClinicalDetailPanel');
  assert.ok(!columnsSrc.includes('<style>{`'), 'PeptidesTableColumns must not contain inline <style> blocks');
  assert.ok(mobileCardSrc.includes('<PeptideClinicalDetailPanel'), 'Mobile PeptideMobileCard must render unified PeptideClinicalDetailPanel');
  assert.ok(panelSrc.includes("import './PeptideClinicalDetailPanel.css';"), 'PeptideClinicalDetailPanel must use static CSS');
  assert.ok(panelSrc.includes('noTopBorder={true}'), 'PeptideClinicalDetailPanel must prevent double footer divider borders');
  assert.ok(actionsSrc.includes('Copiar Resumen B2B') && actionsSrc.includes('Abrir Monografía Completa') && actionsSrc.includes('Calculadora U-100'), 'PriceScheduleExpandedActions must provide full Spanish translations');
});
