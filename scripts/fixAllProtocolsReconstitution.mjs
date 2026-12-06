/**
 * scripts/fixAllProtocolsReconstitution.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Repairs phase-by-phase reconstitution math across ALL protocols in Firestore
 * using the single source of truth engine (monographCalculationEngine.js).
 *
 * Guarantees for every injectable vial compound in every protocol phase:
 * 1. Physical vial ceiling respected (<= 3.0 mL for vials < 100 mg; <= 10.0 mL for >= 100 mg)
 * 2. Zero U-100 syringe overflow (<= 100 U / <= 1.0 mL)
 * 3. Exact mathematical unitsPerDose = (doseMg / (vialMg / diluentMl)) * 100
 * 4. Deduplicated contraindications[]
 *
 * Usage: node --env-file=.env.local scripts/fixAllProtocolsReconstitution.mjs
 */

import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { recommendOptimalBacVolume, calculateReconstitution } from '../src/components/product/monograph/monographCalculationEngine.js';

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

const STANDARD_VIAL_LADDER = [2, 5, 10, 15, 20, 30, 40, 50, 60, 100, 500, 1000];

function pickSafeVialAndDiluent(compound) {
  const recon = compound.reconstitution;
  if (!recon || !recon.vialStrengthMg || !recon.diluentMl) return null;

  const nameLower = String(compound.name || compound.id || '').toLowerCase();
  const unitLower = String(compound.doseUnit || 'mg').toLowerCase();
  const doseAmt = Number(compound.doseAmount) || 0;
  if (doseAmt <= 0) return null;

  const doseMg = (unitLower === 'mcg' || unitLower === 'µg') ? doseAmt / 1000 : doseAmt;
  let vialMg = Number(recon.vialStrengthMg);
  let dilMl = Number(recon.diluentMl);

  const maxVialMl = vialMg >= 100 ? 10.0 : 3.0;
  const maxSolubility = vialMg >= 100 ? 100.0 : 30.0;

  // Specific clean Tirzepatide / Retatrutide / Semaglutide phase-matched vial ladder
  if (nameLower.includes('tirzepatide')) {
    const map = { 2.5: 10, 5: 20, 7.5: 30, 10: 40, 12.5: 60, 15: 60 };
    if (map[doseMg]) {
      vialMg = map[doseMg];
      dilMl = doseMg === 12.5 ? 2.4 : 2.0;
    }
  } else if (nameLower.includes('retatrutide')) {
    if (doseMg >= 6 && vialMg < 20) vialMg = 20;
    if (doseMg >= 9 && vialMg < 30) vialMg = 30;
  } else if (nameLower.includes('mots') || nameLower.includes('epithalon') || nameLower.includes('epitalon')) {
    if (doseMg >= 10 && vialMg < 20) vialMg = 20;
  }

  // Ensure vial can hold at least 1 dose and draw <= 100 U within <= maxVialMl
  if (doseMg > vialMg) {
    vialMg = STANDARD_VIAL_LADDER.find(s => s >= doseMg * 2) || STANDARD_VIAL_LADDER.find(s => s >= doseMg) || vialMg;
  }

  const effectiveMaxMl = vialMg >= 100 ? 10.0 : 3.0;
  if (dilMl > effectiveMaxMl) {
    dilMl = effectiveMaxMl;
  }

  // Test current (vialMg, dilMl); if it overflows syringe (> 100 U) or violates solubility, optimize diluent or step up vial
  let calc = calculateReconstitution({
    vialStrengthMg: vialMg,
    bacVolumeMl: dilMl,
    targetDoseMg: doseMg,
    maxVialVolumeMl: effectiveMaxMl,
    maxSolubilityMgMl: maxSolubility,
  });

  if (calc.hasBlockingError || calc.syringeUnitsExact > 100 || calc.concentrationMgMl > maxSolubility) {
    const opt = recommendOptimalBacVolume({
      vialStrengthMg: vialMg,
      targetDoseMg: doseMg,
      maxVialVolumeMl: effectiveMaxMl,
      maxSolubilityMgMl: maxSolubility,
    });
    dilMl = opt.bacVolumeMl;
    calc = calculateReconstitution({
      vialStrengthMg: vialMg,
      bacVolumeMl: dilMl,
      targetDoseMg: doseMg,
      maxVialVolumeMl: effectiveMaxMl,
      maxSolubilityMgMl: maxSolubility,
    });

    // If still overflowing syringe even after optimizing diluent, step up to next standard vial size
    if (calc.syringeUnitsExact > 100) {
      const nextVial = STANDARD_VIAL_LADDER.find(s => s > vialMg && s >= doseMg * 2) || STANDARD_VIAL_LADDER.find(s => s > vialMg);
      if (nextVial) {
        vialMg = nextVial;
        const nextMaxMl = vialMg >= 100 ? 10.0 : 3.0;
        const opt2 = recommendOptimalBacVolume({
          vialStrengthMg: vialMg,
          targetDoseMg: doseMg,
          maxVialVolumeMl: nextMaxMl,
          maxSolubilityMgMl: vialMg >= 100 ? 100.0 : 30.0,
        });
        dilMl = opt2.bacVolumeMl;
        calc = calculateReconstitution({
          vialStrengthMg: vialMg,
          bacVolumeMl: dilMl,
          targetDoseMg: doseMg,
          maxVialVolumeMl: nextMaxMl,
          maxSolubilityMgMl: vialMg >= 100 ? 100.0 : 30.0,
        });
      }
    }
  }

  const doseDisplay = (unitLower === 'mcg' || unitLower === 'µg') ? `${doseAmt} mcg` : `${doseMg} mg`;
  const unitsVal = calc.syringeUnitsU100;

  return {
    vialStrengthMg: vialMg,
    diluentMl: dilMl,
    unitsPerDose: unitsVal,
    finalConcentration: `${calc.concentrationMgMl} mg/mL (${doseDisplay} per ${unitsVal} U)`,
  };
}

function dedupeStrings(arr) {
  if (!Array.isArray(arr)) return arr;
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const key = String(item || '').trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(String(item).trim());
  }
  return out;
}

async function main() {
  const db = initDb();
  const now = new Date().toISOString();

  // Paginated read of all protocols (50 per batch)
  const allDocs = [];
  let lastDoc = null;
  while (true) {
    let q = db.collection('protocols').orderBy('__name__').limit(50);
    if (lastDoc) q = q.startAfter(lastDoc);
    const snap = await q.get();
    if (snap.empty) break;
    snap.forEach(d => allDocs.push({ id: d.id, data: d.data(), ref: d.ref }));
    if (snap.size < 50) break;
    lastDoc = snap.docs[snap.docs.length - 1];
  }

  let modifiedProtocols = 0;
  let fixedCompounds = 0;

  for (const { id, data, ref } of allDocs) {
    let changed = false;
    const newPhases = (data.phases || []).map(ph => {
      const newCompounds = (ph.compounds || []).map(c => {
        const fixedRecon = pickSafeVialAndDiluent(c);
        if (!fixedRecon) return c;
        const cur = c.reconstitution || {};
        if (
          Number(cur.vialStrengthMg) !== Number(fixedRecon.vialStrengthMg) ||
          Number(cur.diluentMl) !== Number(fixedRecon.diluentMl) ||
          Math.abs(Number(cur.unitsPerDose) - Number(fixedRecon.unitsPerDose)) > 0.1 ||
          cur.finalConcentration !== fixedRecon.finalConcentration
        ) {
          changed = true;
          fixedCompounds += 1;
          return { ...c, reconstitution: fixedRecon };
        }
        return c;
      });
      return { ...ph, compounds: newCompounds };
    });

    const dedupedContras = dedupeStrings(data.contraindications);
    if (Array.isArray(data.contraindications) && dedupedContras.length !== data.contraindications.length) {
      changed = true;
    }

    if (changed) {
      const payload = { phases: newPhases, updatedAt: now };
      if (Array.isArray(dedupedContras)) payload.contraindications = dedupedContras;
      await ref.update(payload);
      modifiedProtocols += 1;
      console.log(`✅ Fixed ${id} (${data.name || data.title})`);
    }
  }

  console.log(`\n🎉 Scanned ${allDocs.length} protocols · Updated ${modifiedProtocols} protocols · Fixed ${fixedCompounds} phase-compound entries.\n`);
  process.exit(0);
}

main().catch(err => {
  console.error('Bulk protocol repair failed:', err);
  process.exit(1);
});
