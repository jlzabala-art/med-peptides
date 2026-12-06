/**
 * scripts/fixTirzepatideProtocols.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Repairs phase-by-phase reconstitution math (vialStrengthMg, diluentMl,
 * finalConcentration, unitsPerDose), storage instructions, and deduplicated
 * clinical contraindications across all Tirzepatide protocols in Firestore
 * (plus the PT-141 protocol that had Tirzepatide contraindications & wrong Phase 2 UI).
 *
 * Usage: node --env-file=.env.local scripts/fixTirzepatideProtocols.mjs
 */

import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

function initDb() {
  if (!getApps().length) {
    let rawPk = process.env.FIREBASE_PRIVATE_KEY || '';
    if (rawPk.startsWith('"') && rawPk.endsWith('"')) rawPk = rawPk.slice(1, -1);
    initializeApp({
      credential: cert({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || 'med-peptides-app',
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: rawPk.replace(/\\n/g, '\n'),
      }),
    });
  }
  return getFirestore();
}

const STANDARD_STORAGE = 'Lyophilized vial: -20°C (long-term) or 2–8°C. Reconstituted solution: refrigerate at 2°C–8°C protected from light; discard 28 days after first puncture (USP <797>).';

const TIRZ_CONTRAINDICATIONS = [
  'Personal or family history of medullary thyroid carcinoma (MTC)',
  'Multiple Endocrine Neoplasia syndrome type 2 (MEN2)',
  'Active or history of severe acute pancreatitis',
  'Pregnancy or breastfeeding',
  'Severe gastrointestinal disease (including severe gastroparesis)',
  'Type 1 diabetes mellitus or diabetic ketoacidosis',
  'Known serious hypersensitivity to tirzepatide or any excipient',
  'Concurrent use with other GLP-1 or GIP/GLP-1 receptor agonists'
];

const PT141_CONTRAINDICATIONS = [
  'Uncontrolled hypertension',
  'Known cardiovascular disease or high cardiovascular risk',
  'Pregnancy or breastfeeding',
  'Concurrent oral naltrexone (significantly reduced naltrexone bioavailability)',
  'Known hypersensitivity to bremelanotide or excipients'
];

function computeCompoundRecon(compound) {
  const nameLower = String(compound.name || compound.id || '').toLowerCase();
  const unitLower = String(compound.doseUnit || 'mg').toLowerCase();
  const doseAmt = Number(compound.doseAmount) || 0;
  const doseMg = (unitLower === 'mcg' || unitLower === 'µg') ? doseAmt / 1000 : doseAmt;

  // Tirzepatide: phase-matched vial sizing so every weekly step draws a clean 50 U (0.50 mL) and lasts 4 weeks (USP <797>)
  if (nameLower.includes('tirzepatide')) {
    const map = {
      2.5:  { vialStrengthMg: 10, diluentMl: 2.0, sku: 'RP-TIRZ-10MG' },
      5:    { vialStrengthMg: 20, diluentMl: 2.0, sku: 'RP-TIRZ-20MG' },
      7.5:  { vialStrengthMg: 30, diluentMl: 2.0, sku: 'RP-TIRZ-30MG' },
      10:   { vialStrengthMg: 40, diluentMl: 2.0, sku: 'RP-TIRZ-40MG' },
      12.5: { vialStrengthMg: 60, diluentMl: 2.4, sku: 'RP-TIRZ-60MG' },
      15:   { vialStrengthMg: 60, diluentMl: 2.0, sku: 'RP-TIRZ-60MG' },
    };
    const cfg = map[doseMg] || { vialStrengthMg: 10, diluentMl: 2.0, sku: 'RP-TIRZ-10MG' };
    const conc = Number((cfg.vialStrengthMg / cfg.diluentMl).toFixed(2));
    const units = Math.round((doseMg / conc) * 100);
    return {
      ...compound,
      storage: STANDARD_STORAGE,
      reconstitution: {
        vialStrengthMg: cfg.vialStrengthMg,
        diluentMl: cfg.diluentMl,
        unitsPerDose: units,
        finalConcentration: `${conc} mg/mL (${doseMg} mg per ${units} U)`,
      },
      clinicalNotes: `Dual GIP/GLP-1 receptor agonist. Reconstitute ${cfg.vialStrengthMg} mg vial with ${cfg.diluentMl} mL BAC Water (${conc} mg/mL) → draw ${units} U (${(units / 100).toFixed(2)} mL) once weekly. Rotate SubQ sites; discard 28 days after puncture.`,
      catalogRef: {
        ...(compound.catalogRef || { productId: 'tirzepatide' }),
        sku: cfg.sku,
      },
    };
  }

  // MOTS-c: ensure 10 mg dose fits within <= 100 U and <= 3.0 mL vial
  if (nameLower.includes('mots')) {
    const vialMg = doseMg >= 10 ? 20 : 10;
    const dilMl = 2.0;
    const conc = Number((vialMg / dilMl).toFixed(2));
    const units = Math.round((doseMg / conc) * 100);
    return {
      ...compound,
      storage: STANDARD_STORAGE,
      reconstitution: {
        vialStrengthMg: vialMg,
        diluentMl: dilMl,
        unitsPerDose: units,
        finalConcentration: `${conc} mg/mL (${doseMg} mg per ${units} U)`,
      },
    };
  }

  // AOD-9604 / BPC-157 / PT-141: keep vial & diluent, recalculate exact unitsPerDose & concentration label
  const curVial = Number(compound.reconstitution?.vialStrengthMg) || (nameLower.includes('pt-141') ? 10 : 5);
  const curDil = Math.min(3.0, Number(compound.reconstitution?.diluentMl) || 2.0);
  const conc = Number((curVial / curDil).toFixed(2));
  const units = Math.round((doseMg / conc) * 100);
  const doseDisplay = (unitLower === 'mcg' || unitLower === 'µg') ? `${doseAmt} mcg` : `${doseMg} mg`;

  return {
    ...compound,
    storage: STANDARD_STORAGE,
    reconstitution: {
      vialStrengthMg: curVial,
      diluentMl: curDil,
      unitsPerDose: units,
      finalConcentration: `${conc} mg/mL (${doseDisplay} per ${units} U)`,
    },
  };
}

async function main() {
  const db = initDb();
  const now = new Date().toISOString();
  const targetIds = ['u0b4lq4Ol664bfv2BscE', 'wm_001', 'wm_004', 'ySUC6ZnnJ48K2IWDNnls'];

  for (const id of targetIds) {
    const ref = db.collection('protocols').doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      console.log(`⏭️  Protocol ${id} not found`);
      continue;
    }
    const data = snap.data();
    const fixedPhases = (data.phases || []).map(ph => ({
      ...ph,
      compounds: (ph.compounds || []).map(computeCompoundRecon),
    }));

    const isPt141 = id === 'ySUC6ZnnJ48K2IWDNnls';
    const isStackWithBpc = id === 'wm_004';
    const cleanContraindications = isPt141
      ? PT141_CONTRAINDICATIONS
      : isStackWithBpc
        ? [...TIRZ_CONTRAINDICATIONS, 'Active malignancy or recent oncology history (adjunctive BPC-157 pro-angiogenic caution)']
        : TIRZ_CONTRAINDICATIONS;

    const updatePayload = {
      phases: fixedPhases,
      contraindications: cleanContraindications,
      updatedAt: now,
    };

    if (!isPt141) {
      updatePayload.missedDoseRule = 'Tirzepatide: administer within 4 days (96 h) of scheduled day; if >4 days have elapsed, skip and resume regular weekly schedule.';
      updatePayload.drugInteractions = [
        'Oral contraceptives: use non-oral or backup barrier contraception for 4 weeks at initiation and after each dose escalation.',
        'Insulin / sulfonylureas: monitor glycemia and adjust secretagogue/insulin dose to prevent hypoglycemia.',
        'General anesthesia / deep sedation: inform anesthesiologist (delayed gastric emptying / aspiration risk).'
      ];
    }

    await ref.update(updatePayload);
    console.log(`✅ Fixed protocol ${id} (${data.name || data.title})`);
  }

  process.exit(0);
}

main().catch(err => {
  console.error('Protocol fix failed:', err);
  process.exit(1);
});
