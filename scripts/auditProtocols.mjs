/**
 * scripts/auditProtocols.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Automated mathematical & clinical audit for Firestore protocols.
 * Verifies every phase compound's reconstitution math (unitsPerDose vs dose/conc),
 * vial capacity (<= 3.0 mL for standard vials), syringe overflow (<= 100 U),
 * and deduplicated contraindications.
 *
 * Usage:
 *   node --env-file=.env.local scripts/auditProtocols.mjs
 *   node --env-file=.env.local scripts/auditProtocols.mjs --ids=u0b4lq4Ol664bfv2BscE,wm_001,wm_004,ySUC6ZnnJ48K2IWDNnls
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

function auditProtocol(id, data) {
  const errors = [];
  const warnings = [];
  const name = data.name || data.title || id;

  // Check duplicate contraindications
  const contras = Array.isArray(data.contraindications) ? data.contraindications : [];
  const lowerContras = contras.map(c => String(c).trim().toLowerCase());
  if (new Set(lowerContras).size !== lowerContras.length) {
    warnings.push('Duplicate entries found in contraindications[]');
  }

  for (const ph of (data.phases || [])) {
    for (const c of (ph.compounds || [])) {
      const recon = c.reconstitution;
      if (!recon || !recon.vialStrengthMg || !recon.diluentMl) continue;
      const unitLower = String(c.doseUnit || 'mg').toLowerCase();
      const doseAmt = Number(c.doseAmount) || 0;
      const doseMg = (unitLower === 'mcg' || unitLower === 'µg') ? doseAmt / 1000 : doseAmt;
      const vialMg = Number(recon.vialStrengthMg);
      const dilMl = Number(recon.diluentMl);
      const expectedUnits = Number(((doseMg / (vialMg / dilMl)) * 100).toFixed(1));
      const storedUnits = Number(recon.unitsPerDose);

      if (vialMg < 100 && dilMl > 3.0) {
        errors.push(`Phase ${ph.phase_number || ph.id} ${c.name}: diluent ${dilMl} mL exceeds 3.0 mL vial capacity`);
      }
      if (Number.isFinite(storedUnits) && Math.abs(storedUnits - expectedUnits) > 1.5) {
        errors.push(`Phase ${ph.phase_number || ph.id} ${c.name} (${doseAmt} ${c.doseUnit}): stored unitsPerDose=${storedUnits} U != expected ${expectedUnits} U (vial ${vialMg} mg / ${dilMl} mL)`);
      }
      if (expectedUnits > 100) {
        errors.push(`Phase ${ph.phase_number || ph.id} ${c.name}: draw ${expectedUnits} U overflows 1.0 mL U-100 syringe`);
      }
    }
  }

  return { id, name, errors, warnings };
}

async function main() {
  const args = process.argv.slice(2);
  const idsArg = args.find(a => a.startsWith('--ids='))?.split('=')[1];
  const db = initDb();
  const docs = [];

  if (idsArg) {
    for (const id of idsArg.split(',').map(s => s.trim()).filter(Boolean)) {
      const snap = await db.collection('protocols').doc(id).get();
      if (snap.exists) docs.push({ id: snap.id, data: snap.data() });
    }
  } else {
    // Paginated scan (50 docs per batch)
    let lastDoc = null;
    while (true) {
      let q = db.collection('protocols').orderBy('__name__').limit(50);
      if (lastDoc) q = q.startAfter(lastDoc);
      const snap = await q.get();
      if (snap.empty) break;
      snap.forEach(d => docs.push({ id: d.id, data: d.data() }));
      if (snap.size < 50) break;
      lastDoc = snap.docs[snap.docs.length - 1];
    }
  }

  let totalErrors = 0;
  let totalWarnings = 0;
  console.log(`\n📋 Protocol Clinical & Math Audit (${docs.length} protocol(s))\n`);
  for (const d of docs) {
    const res = auditProtocol(d.id, d.data);
    totalErrors += res.errors.length;
    totalWarnings += res.warnings.length;
    const icon = res.errors.length > 0 ? '❌' : res.warnings.length > 0 ? '⚠️' : '✅';
    console.log(`${icon} ${res.name} (${res.id}) | Errors: ${res.errors.length} | Warnings: ${res.warnings.length}`);
    for (const e of res.errors) console.log(`   ❌ ERROR: ${e}`);
    for (const w of res.warnings) console.log(`   ⚠️  WARN:  ${w}`);
  }
  console.log(`\nSummary: ${docs.length} audited · ${totalErrors} error(s) · ${totalWarnings} warning(s)\n`);
  process.exit(totalErrors > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('Protocol audit failed:', err);
  process.exit(1);
});
