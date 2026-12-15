import { adminDb } from '../src/lib/firebaseAdmin.js';

const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
const isBulkOrKit = (s) => /billing|dna|panel|bulk|subscription|kit/i.test(String(s || ''));

function extractNums(s) {
  return (String(s || '').match(/\d+(?:\.\d+)?/g) || []).join(',');
}

async function main() {
  const snap = await adminDb.collection('products').get();
  let repairedProducts = 0;
  let repairedVariants = 0;
  let preferredSetCount = 0;

  for (const doc of snap.docs) {
    const data = doc.data();
    const subSnap = await doc.ref.collection('variants').get();
    if (subSnap.empty) continue;

    const subDocs = subSnap.docs;
    const subVars = subDocs.map((d) => ({ id: d.id, ...d.data() }));
    const embVars = Array.isArray(data.variants) ? data.variants : [];
    let productDirty = false;
    const updatedMap = new Map();

    // 1. Reconcile internal variant dosage vs dose mismatches
    for (const v of subVars) {
      const updates = {};

      // Explicit fix for GLOW's corrupted legacy bioniq variant
      if (doc.id === 'glow' && v.id === 'bioniq_glow_stack_bundle-default') {
        if (v.dosage !== '50 mg + 10 mg + 10 mg' || v.dose !== '50 mg + 10 mg + 10 mg') {
          updates.dosage = '50 mg + 10 mg + 10 mg';
          updates.dose = '50 mg + 10 mg + 10 mg';
        }
      } else if (
        v.dosage &&
        v.dose &&
        !isBulkOrKit(v.dosage) &&
        !isBulkOrKit(v.dose) &&
        !isBulkOrKit(v.id) &&
        norm(v.dosage) !== norm(v.dose)
      ) {
        const idNums = extractNums(v.id);
        const dosageNums = extractNums(v.dosage);
        const doseNums = extractNums(v.dose);
        const canonical =
          idNums && dosageNums && idNums.includes(dosageNums)
            ? v.dosage
            : v.dose;
        updates.dosage = canonical;
        updates.dose = canonical;
      }

      if (Object.keys(updates).length > 0) {
        updatedMap.set(v.id, { ...v, ...updates });
        repairedVariants++;
        productDirty = true;
      } else {
        updatedMap.set(v.id, v);
      }
    }

    // 2. Ensure published non-bulk vial is marked isPreferred when legacy variants precede it
    const currentList = Array.from(updatedMap.values());
    const hasPreferred = currentList.some((v) => v.isPreferred === true);
    const hasLegacyPrefix = currentList.some((v) => /^(?:bioniq_|europeptides-)/i.test(v.id));
    if (!hasPreferred && (doc.id === 'glow' || hasLegacyPrefix)) {
      const topNums = extractNums(data.dosage);
      const publishedCandidates = currentList.filter(
        (v) => v.status === 'published' && !isBulkOrKit(v.id) && !isBulkOrKit(v.dosage)
      );
      const bestPreferred =
        publishedCandidates.find((v) => topNums && extractNums(v.dosage) === topNums) ||
        publishedCandidates[0];

      if (bestPreferred) {
        updatedMap.set(bestPreferred.id, { ...bestPreferred, isPreferred: true });
        preferredSetCount++;
        productDirty = true;
      }
    }

    // 3. Check if embedded variants[] drifted from subcollection
    const repairedList = Array.from(updatedMap.values());
    const embMap = new Map(embVars.map((ev) => [ev.id, ev]));
    let embeddedDrifted = embVars.length !== repairedList.length;
    if (!embeddedDrifted) {
      for (const rv of repairedList) {
        const ev = embMap.get(rv.id);
        if (
          !ev ||
          norm(ev.dosage || ev.dose) !== norm(rv.dosage || rv.dose) ||
          Boolean(ev.isPreferred) !== Boolean(rv.isPreferred)
        ) {
          embeddedDrifted = true;
          break;
        }
      }
    }

    if (productDirty || embeddedDrifted) {
      const batch = adminDb.batch();
      for (const rv of repairedList) {
        const orig = subVars.find((s) => s.id === rv.id);
        if (
          orig &&
          (orig.dosage !== rv.dosage ||
            orig.dose !== rv.dose ||
            Boolean(orig.isPreferred) !== Boolean(rv.isPreferred))
        ) {
          const ref = doc.ref.collection('variants').doc(rv.id);
          const patch = { dosage: rv.dosage ?? null, dose: rv.dose ?? null };
          if (rv.isPreferred !== undefined) patch.isPreferred = rv.isPreferred;
          batch.update(ref, patch);
        }
      }
      batch.update(doc.ref, { variants: repairedList });
      await batch.commit();
      repairedProducts++;
    }
  }

  console.log(
    JSON.stringify({
      scannedProducts: snap.size,
      repairedProducts,
      repairedVariants,
      preferredSetCount,
    })
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
