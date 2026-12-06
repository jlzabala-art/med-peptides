/**
 * scripts/auditDatasheets.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Automated Scientific & Reconstitution Quality Gate for Peptide Datasheets.
 *
 * Usage:
 *   node --env-file=.env.local scripts/auditDatasheets.mjs --slug=tirzepatide
 *   node --env-file=.env.local scripts/auditDatasheets.mjs --limit=30
 */

import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getReconstitutionBaseline, parseMgFromPresentation } from '../src/utils/reconstitutionBaseline.js';
import { calculateReconstitution } from '../src/components/product/monograph/monographCalculationEngine.js';

function initDb() {
  if (!getApps().length) {
    let rawPk = process.env.FIREBASE_PRIVATE_KEY || '';
    if (rawPk.startsWith('"') && rawPk.endsWith('"')) rawPk = rawPk.slice(1, -1);
    const privateKey = rawPk.replace(/\\n/g, '\n');
    initializeApp({
      credential: cert({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || 'med-peptides-app',
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey,
      }),
    });
  }
  return getFirestore();
}

function auditProductDoc(docId, data) {
  const errors = [];
  const warnings = [];
  const name = data.canonicalName || data.name || docId;

  // 1. Chemical & Molecular Identity
  const cas = data.casNumber || data.cas || data.molecular?.casNumber;
  const formula = data.molecularFormula || data.formula || data.molecular?.molecularFormula;
  const mw = data.molecularWeight || data.molecular?.molecularWeight;
  const sequence = data.sequence || data.molecular?.sequence;
  const halfLife = data.eliminationHalfLife || data.halfLife || data.pharmacokinetics?.half_life || data.molecular?.halfLife;

  if (!cas) errors.push('Missing CAS number');
  if (!formula) errors.push('Missing molecularFormula');
  if (!mw) errors.push('Missing molecularWeight');
  if (!sequence) warnings.push('Missing amino acid sequence');
  if (!halfLife) warnings.push('Missing half-life (halfLife / eliminationHalfLife)');

  // 2. Clinical & Safety Completeness
  if (!data.pharmacokinetics && !data.pharmacokineticsSummary) {
    warnings.push('Missing structured pharmacokinetics / pharmacokineticsSummary');
  }
  if (!Array.isArray(data.mechanisms) || data.mechanisms.length === 0) {
    warnings.push('Missing mechanisms[] array');
  }
  if (!Array.isArray(data.contraindications) || data.contraindications.length === 0) {
    warnings.push('Missing contraindications[] in Firestore (relying on static fallback)');
  }
  if (!Array.isArray(data.drugInteractions) || data.drugInteractions.length === 0) {
    warnings.push('Missing drugInteractions[]');
  }
  if (!Array.isArray(data.reference_pmids) || data.reference_pmids.length === 0) {
    warnings.push('Missing reference_pmids[]');
  }

  // 3. Salt form / TFA check
  const counterIon = String(data.reconstitutionSpec?.saltForm || data.apiSpecs?.counterIon || '');
  if (/\btrifluoroacetate\b|\btfa\b/i.test(counterIon) && !/tfa[-\s]?free/i.test(counterIon)) {
    errors.push(`Unsuitable clinical counter-ion specified: "${counterIon}" (must be TFA-free acetate/sodium salt)`);
  }

  // 4. CoA linkage status (informational warning)
  if (!data.coaUrl && !data.coaData) {
    warnings.push('No batch CoA linked (coaUrl/coaData null — UI will honestly display Pending CoA Link)');
  }

  // 5. Vial Reconstitution Physical & Mathematical Check
  const variants = Array.isArray(data.variants) ? data.variants : [];
  const vialVariants = variants.filter(v => {
    const fmt = String(v.format || v.presentation || v.presentationName || '').toLowerCase();
    return fmt.includes('vial') && !fmt.includes('bulk') && !fmt.includes('api');
  });

  const maxVialMl = data.reconstitutionSpec?.maxVialVolumeMl || 3.0;
  const maxSolubility = data.reconstitutionSpec?.maxSolubilityMgMl || 30.0;
  const seenMg = new Set();

  for (const v of vialVariants) {
    const doseLabel = String(v.dosage || v.dose || v.strength || '');
    if (!doseLabel || /\bg\b/i.test(doseLabel)) continue;
    const mg = parseMgFromPresentation(doseLabel);
    if (!mg || seenMg.has(mg)) continue;
    seenMg.add(mg);

    const baseline = getReconstitutionBaseline(mg, Boolean(data.isBlend));
    const effectiveMaxMl = mg >= 100 ? Math.max(5.0, maxVialMl) : maxVialMl;
    if (baseline.baseBac > effectiveMaxMl) {
      errors.push(`Vial ${mg} mg baseline BAC (${baseline.baseBac} mL) exceeds physical vial ceiling (${effectiveMaxMl} mL)`);
    }

    const sampleDose = mg >= 30 ? Math.min(mg / 4, 15) : Math.min(mg / 4, 2.5);
    const calc = calculateReconstitution({
      vialStrengthMg: mg,
      bacVolumeMl: baseline.baseBac,
      targetDoseMg: sampleDose,
      maxVialVolumeMl: effectiveMaxMl,
      maxSolubilityMgMl: maxSolubility,
    });
    if (calc.hasBlockingError) {
      errors.push(`Vial ${mg} mg failed reconstitution guardrail: ${calc.guardrails.filter(g => g.level === 'error').map(g => g.code).join(', ')}`);
    }
  }

  return { docId, name, vialStrengthsChecked: [...seenMg].sort((a, b) => a - b), errors, warnings };
}

async function main() {
  const args = process.argv.slice(2);
  const slugArg = args.find(a => a.startsWith('--slug='))?.split('=')[1];
  const limitArg = Number(args.find(a => a.startsWith('--limit='))?.split('=')[1] || 25);

  const db = initDb();
  const docsToAudit = [];

  if (slugArg) {
    const snap = await db.collection('products').doc(slugArg).get();
    if (!snap.exists) {
      console.error(`❌ Product "${slugArg}" not found in Firestore.`);
      process.exit(1);
    }
    docsToAudit.push({ id: snap.id, data: snap.data() });
  } else {
    const snap = await db
      .collection('products')
      .where('categoryId', '==', 'peptide')
      .limit(Math.min(limitArg, 50))
      .get();
    snap.forEach(d => docsToAudit.push({ id: d.id, data: d.data() }));
  }

  let totalErrors = 0;
  let totalWarnings = 0;

  console.log(`\n🔬 Datasheet Scientific & Reconstitution Audit (${docsToAudit.length} product(s))\n`);
  for (const item of docsToAudit) {
    const res = auditProductDoc(item.id, item.data);
    totalErrors += res.errors.length;
    totalWarnings += res.warnings.length;
    const statusIcon = res.errors.length > 0 ? '❌' : res.warnings.length > 0 ? '⚠️' : '✅';
    console.log(`${statusIcon} ${res.name} (${res.docId}) | Vials checked: [${res.vialStrengthsChecked.join(', ')}] mg | Errors: ${res.errors.length} | Warnings: ${res.warnings.length}`);
    for (const e of res.errors) console.log(`   ❌ ERROR: ${e}`);
    for (const w of res.warnings) console.log(`   ⚠️  WARN:  ${w}`);
  }

  console.log(`\nSummary: ${docsToAudit.length} audited · ${totalErrors} error(s) · ${totalWarnings} warning(s)\n`);
  process.exit(totalErrors > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('Audit script failed:', err);
  process.exit(1);
});
