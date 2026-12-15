import { adminDb } from '../src/lib/firebaseAdmin.js';
import { resolveProductDomain } from '../src/lib/products/productTypeResolver.js';

const LIQUID_OR_BASE_RE = /\b(oil|solution|water|alcohol|glycerin|liquid|cream|ointment|lotion|gel|butter|wax)\b|\b\d+(?:\.\d+)?\s*(?:ml|l)\b/i;
const VIAL_PRES_RE = /vial|lyophilized/i;
const CUSTOM_MAG_RE = /custom\s*\/\s*magistral/i;

function fixPresentation(variant, name, packSize) {
  const pres = String(variant?.presentation || variant?.presentationName || '');
  const dose = String(variant?.dosage || variant?.dose || '');
  if (!VIAL_PRES_RE.test(pres)) return null;
  if (!CUSTOM_MAG_RE.test(dose) && !LIQUID_OR_BASE_RE.test(`${name} ${packSize}`)) return null;
  return LIQUID_OR_BASE_RE.test(`${name} ${packSize}`)
    ? 'Compounding Liquid / Base'
    : 'Bulk Compounding API / Powder';
}

async function main() {
  const snap = await adminDb.collection('products').get();
  let repairedDocs = 0;
  let fakePeptideDescriptionsFixed = 0;
  let vialPresentationsFixed = 0;

  for (const doc of snap.docs) {
    const data = doc.data();
    const { isRawApi } = resolveProductDomain({ id: doc.id, ...data }, doc.id);
    if (!isRawApi) continue;

    const name = String(data.name || data.displayName || doc.id);
    const packSize = String(data.packSize || '');
    const patch = {};

    if (data.type !== 'raw_material') patch.type = 'raw_material';
    if (data.is_raw_api !== true) patch.is_raw_api = true;

    if (
      typeof data.description === 'string' &&
      /is a premium-grade research peptide/i.test(data.description)
    ) {
      patch.description = `${name} — Pharmaceutical-grade ${data.subcategory || 'compounding raw material / excipient'}${packSize ? ` (${packSize})` : ''}${data.routeSuggestion ? ` · ${data.routeSuggestion}` : ''}.`;
      fakePeptideDescriptionsFixed++;
    }

    if (
      data.storage_conditions?.dry &&
      /-20\s*°?\s*C\s*\(Freezer\)/i.test(String(data.storage_conditions.dry))
    ) {
      patch.storage_conditions = {
        dry: 'Store in a cool, dry place (<25 °C), protected from light and moisture',
      };
    }

    // Repair embedded variants[]
    const embVars = Array.isArray(data.variants) ? data.variants : [];
    let embChanged = false;
    const nextEmbVars = embVars.map((v) => {
      const nextPres = fixPresentation(v, name, packSize);
      if (!nextPres) return v;
      embChanged = true;
      vialPresentationsFixed++;
      return { ...v, presentation: nextPres, presentationName: nextPres };
    });
    if (embChanged) patch.variants = nextEmbVars;

    // Repair subcollection variants/
    const subSnap = await doc.ref.collection('variants').get();
    const batch = adminDb.batch();
    let batchHasWrites = false;

    for (const vDoc of subSnap.docs) {
      const v = vDoc.data();
      const nextPres = fixPresentation(v, name, packSize);
      if (nextPres) {
        batch.update(vDoc.ref, { presentation: nextPres, presentationName: nextPres });
        batchHasWrites = true;
      }
    }

    if (Object.keys(patch).length > 0) {
      batch.update(doc.ref, patch);
      batchHasWrites = true;
    }

    if (batchHasWrites) {
      await batch.commit();
      repairedDocs++;
    }
  }

  console.log(
    JSON.stringify({
      scanned: snap.size,
      repairedDocs,
      fakePeptideDescriptionsFixed,
      vialPresentationsFixed,
    })
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
