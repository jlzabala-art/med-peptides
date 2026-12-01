/**
 * cleanupNovaAndShippingLabels.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Idempotent Firestore + Algolia cleanup script for:
 *  1. Canonicalizing all Nova Clinic variants ("Nova Plastic Surgery Clinic",
 *     "NOVA Clinic · Dubai Healthcare City, Dubai, UAE", etc.) -> "The Nova Clinic"
 *     (clinicId: "the-nova-clinic", city: "Dubai") across clinics, doctors, users,
 *     patients, prescriptions, and prescriptions/labels subcollections.
 *  2. Migrating deprecated botanical/nutricosmetic shipping titles
 *     ("Botanical Nutrient Complex", "Essential Nutrient Scalp Blend",
 *     "Lipid Balancing Dermal Emulsion", etc.) -> Hair-only shipping titles
 *     ("Hair Vitamins 60 caps", "Hair Mask 60ml", "Hair Shampoo 250ml", etc.).
 *
 * STRICT SAFETY GUARANTEE:
 *  - Creates a full JSON backup BEFORE writing anything.
 *  - NEVER modifies Delivery Label clinical fields (`productTitle`, `productName`, `apis`, `dose`, `directions`).
 *
 * Usage:
 *   node --env-file=.env.local scripts/cleanupNovaAndShippingLabels.mjs --dry-run
 *   node --env-file=.env.local scripts/cleanupNovaAndShippingLabels.mjs --apply
 */

import { mkdirSync, writeFileSync } from 'fs';
import { adminDb } from '../src/lib/firebaseAdmin.js';
import { syncPrescriptionToAlgolia } from '../src/services/algoliaSyncService.js';
import {
  CANONICAL_NOVA_CLINIC_ID,
  CANONICAL_NOVA_CLINIC_NAME,
  CANONICAL_NOVA_CITY,
  CANONICAL_NOVA_COUNTRY,
  isNovaClinicVariant,
  normalizeClinicName,
  sanitizeNovaClinicText,
} from '../src/utils/clinicNormalizer.js';
import {
  isDeprecatedBotanicalShippingTitle,
  getCustomsFriendlySuggestions,
} from '../src/utils/labels/customsNaming.js';

const isApply = process.argv.includes('--apply');
const BACKUP_DIR =
  '/Users/joseluiszabala/.gemini/antigravity/brain/6f5b490d-3a5b-48fd-ada2-1a16d5939828/scratch';

function cleanSimpleClinicFields(data) {
  const patch = {};
  let changed = false;

  const clinicNameVal = String(data.clinicName || '').trim();
  const clinicVal = String(data.clinic || '').trim();

  // Never overwrite a valid non-Nova clinicName (e.g. My London Skin Clinic)
  if (clinicNameVal && !isNovaClinicVariant(clinicNameVal)) {
    if (isNovaClinicVariant(clinicVal)) {
      patch.clinic = clinicNameVal;
      changed = true;
    }
    return { changed, patch };
  }

  const hasNova =
    isNovaClinicVariant(clinicVal) ||
    isNovaClinicVariant(clinicNameVal) ||
    isNovaClinicVariant(data.clinicId) ||
    isNovaClinicVariant(data.assignedClinicName);

  if (!hasNova) return { changed: false, patch };

  if (data.clinic !== CANONICAL_NOVA_CLINIC_NAME) {
    patch.clinic = CANONICAL_NOVA_CLINIC_NAME;
    changed = true;
  }
  if (data.clinicName !== CANONICAL_NOVA_CLINIC_NAME) {
    patch.clinicName = CANONICAL_NOVA_CLINIC_NAME;
    changed = true;
  }
  if (data.clinicId !== CANONICAL_NOVA_CLINIC_ID) {
    patch.clinicId = CANONICAL_NOVA_CLINIC_ID;
    changed = true;
  }
  if (data.assignedClinicName && data.assignedClinicName !== CANONICAL_NOVA_CLINIC_NAME) {
    patch.assignedClinicName = CANONICAL_NOVA_CLINIC_NAME;
    changed = true;
  }

  return { changed, patch };
}

function buildReplacementShippingTitle(item = {}, siblingItems = [], rxRoot = {}) {
  const enrichedItem = {
    ...item,
    patientName: item.patientName || rxRoot.patientName || rxRoot.patient?.name || '',
    volume: item.volume || item.netContent || item.quantity || rxRoot.volume || '',
    courseDurationDays: item.courseDurationDays || rxRoot.courseDurationDays || rxRoot.durationDays,
    dispensingForm: item.dispensingForm || rxRoot.dispensingForm,
  };
  return getCustomsFriendlySuggestions(enrichedItem, siblingItems)[0] || 'Hair Vitamins 60 caps';
}

async function main() {
  if (!adminDb) {
    console.error('❌ adminDb is not initialized. Pass --env-file=.env.local');
    process.exit(1);
  }

  console.log(`\n🧹 Nova Clinic & Hair-Only Shipping Cleanup (${isApply ? 'APPLY' : 'DRY-RUN'})\n`);

  const backups = {
    createdAt: new Date().toISOString(),
    clinics: [],
    doctors: [],
    users: [],
    patients: [],
    prescriptions: [],
    subLabels: [],
  };

  const pendingOps = [];
  const modifiedRxForAlgolia = [];

  // 1. Canonical clinic doc
  const novaClinicRef = adminDb.collection('clinics').doc(CANONICAL_NOVA_CLINIC_ID);
  const novaClinicSnap = await novaClinicRef.get();
  if (novaClinicSnap.exists) {
    const d = novaClinicSnap.data();
    const patch = {};
    if (d.name !== CANONICAL_NOVA_CLINIC_NAME) patch.name = CANONICAL_NOVA_CLINIC_NAME;
    if (d.city !== CANONICAL_NOVA_CITY) patch.city = CANONICAL_NOVA_CITY;
    if (d.country !== CANONICAL_NOVA_COUNTRY) patch.country = CANONICAL_NOVA_COUNTRY;
    if (d.status !== 'active') patch.status = 'active';
    if (Object.keys(patch).length > 0) {
      backups.clinics.push({ id: novaClinicSnap.id, data: d });
      pendingOps.push({ ref: novaClinicRef, patch, desc: `clinics/${novaClinicSnap.id}` });
    }
  }

  // 2. doctors, users, patients
  for (const colName of ['doctors', 'users', 'patients']) {
    const snap = await adminDb.collection(colName).get();
    for (const docSnap of snap.docs) {
      const data = docSnap.data();
      const { changed, patch } = cleanSimpleClinicFields(data);
      if (changed) {
        backups[colName].push({ id: docSnap.id, data });
        pendingOps.push({
          ref: docSnap.ref,
          patch,
          desc: `${colName}/${docSnap.id} (${data.name || data.displayName || data.patientName || ''})`,
        });
      }
    }
  }

  // 3. prescriptions
  const rxSnap = await adminDb.collection('prescriptions').get();
  const rxSummaryLogs = [];

  for (const docSnap of rxSnap.docs) {
    const data = docSnap.data();
    const patch = {};
    const changes = [];

    // 3a. Root clinic fields (NEVER overwrite a valid non-Nova clinicName such as My London Skin Clinic)
    const clinicNameVal = String(data.clinicName || '').trim();
    const clinicVal = String(data.clinic || '').trim();
    const docClinicNameVal = String(data.doctor?.clinicName || '').trim();
    const docClinicVal = String(data.doctor?.clinic || '').trim();

    const clinicNameIsOtherValid = Boolean(clinicNameVal && !isNovaClinicVariant(clinicNameVal));

    if (clinicNameIsOtherValid) {
      // Fix stale Nova string leaked into secondary `clinic` field while preserving authoritative `clinicName`
      if (isNovaClinicVariant(clinicVal)) {
        patch.clinic = clinicNameVal;
        changes.push(`clinic (stale Nova fixed to authoritative clinicName): "${clinicVal}" -> "${clinicNameVal}"`);
      }
    } else {
      const rootHasNova =
        isNovaClinicVariant(clinicVal) ||
        isNovaClinicVariant(clinicNameVal) ||
        isNovaClinicVariant(data.clinicId) ||
        isNovaClinicVariant(docClinicVal) ||
        isNovaClinicVariant(docClinicNameVal);

      if (rootHasNova) {
        if (data.clinicName !== CANONICAL_NOVA_CLINIC_NAME) {
          patch.clinicName = CANONICAL_NOVA_CLINIC_NAME;
          changes.push(`clinicName: "${data.clinicName}" -> "${CANONICAL_NOVA_CLINIC_NAME}"`);
        }
        if (data.clinic !== CANONICAL_NOVA_CLINIC_NAME) {
          patch.clinic = CANONICAL_NOVA_CLINIC_NAME;
          changes.push(`clinic: "${data.clinic}" -> "${CANONICAL_NOVA_CLINIC_NAME}"`);
        }
        if (data.clinicId !== CANONICAL_NOVA_CLINIC_ID) {
          patch.clinicId = CANONICAL_NOVA_CLINIC_ID;
        }
        if (data.doctor && typeof data.doctor === 'object') {
          const nextDoc = { ...data.doctor };
          let docChanged = false;
          if (nextDoc.clinicName && isNovaClinicVariant(nextDoc.clinicName) && nextDoc.clinicName !== CANONICAL_NOVA_CLINIC_NAME) {
            nextDoc.clinicName = CANONICAL_NOVA_CLINIC_NAME;
            docChanged = true;
          }
          if (nextDoc.clinic && isNovaClinicVariant(nextDoc.clinic) && nextDoc.clinic !== CANONICAL_NOVA_CLINIC_NAME) {
            nextDoc.clinic = CANONICAL_NOVA_CLINIC_NAME;
            docChanged = true;
          }
          if (docChanged) {
            nextDoc.clinicId = CANONICAL_NOVA_CLINIC_ID;
            patch.doctor = nextDoc;
            changes.push('doctor.clinicName -> canonical');
          }
        }
      }
    }

    // 3b. Sanitize root text fields containing legacy Nova Plastic Surgery
    for (const txtField of ['labelMarkdown', 'doctorDisplay', 'prescribingDoctorDisplay', 'doctorFull', 'clinicLocation']) {
      if (typeof data[txtField] === 'string') {
        const cleaned = sanitizeNovaClinicText(data[txtField]);
        if (cleaned !== data[txtField]) {
          patch[txtField] = cleaned;
          changes.push(`${txtField} sanitized`);
        }
      }
    }

    // 3b2. Nested treatingDoctor object and _sessionMembers array
    if (data.treatingDoctor && typeof data.treatingDoctor === 'object') {
      const nextTd = { ...data.treatingDoctor };
      let tdChanged = false;
      for (const k of ['clinicName', 'clinic']) {
        if (nextTd[k] && isNovaClinicVariant(nextTd[k]) && nextTd[k] !== CANONICAL_NOVA_CLINIC_NAME) {
          nextTd[k] = CANONICAL_NOVA_CLINIC_NAME;
          tdChanged = true;
        }
      }
      if (tdChanged) {
        nextTd.clinicId = CANONICAL_NOVA_CLINIC_ID;
        patch.treatingDoctor = nextTd;
        changes.push('treatingDoctor.clinicName -> canonical');
      }
    }
    if (Array.isArray(data._sessionMembers) && data._sessionMembers.length > 0) {
      let smChanged = false;
      const nextSm = data._sessionMembers.map((m) => {
        if (!m || typeof m !== 'object') return m;
        const copy = { ...m };
        for (const k of ['clinicName', 'clinic']) {
          if (copy[k] && isNovaClinicVariant(copy[k]) && copy[k] !== CANONICAL_NOVA_CLINIC_NAME) {
            copy[k] = CANONICAL_NOVA_CLINIC_NAME;
            smChanged = true;
          }
        }
        if (copy.doctor && typeof copy.doctor === 'object') {
          const docCopy = { ...copy.doctor };
          for (const k of ['clinicName', 'clinic']) {
            if (docCopy[k] && isNovaClinicVariant(docCopy[k]) && docCopy[k] !== CANONICAL_NOVA_CLINIC_NAME) {
              docCopy[k] = CANONICAL_NOVA_CLINIC_NAME;
              smChanged = true;
            }
          }
          copy.doctor = docCopy;
        }
        return copy;
      });
      if (smChanged) {
        patch._sessionMembers = nextSm;
        changes.push('_sessionMembers clinicName -> canonical');
      }
    }

    // 3c. pharmacyLabels array
    if (Array.isArray(data.pharmacyLabels) && data.pharmacyLabels.length > 0) {
      let labelsChanged = false;
      const nextLabels = [];
      for (let i = 0; i < data.pharmacyLabels.length; i++) {
        const lbl = data.pharmacyLabels[i];
        if (!lbl || typeof lbl !== 'object') {
          nextLabels.push(lbl);
          continue;
        }
        const nextLbl = { ...lbl };
        if (nextLbl.clinicName && isNovaClinicVariant(nextLbl.clinicName) && nextLbl.clinicName !== CANONICAL_NOVA_CLINIC_NAME) {
          changes.push(`pharmacyLabels[${i}].clinicName: "${nextLbl.clinicName}" -> "${CANONICAL_NOVA_CLINIC_NAME}"`);
          nextLbl.clinicName = CANONICAL_NOVA_CLINIC_NAME;
          nextLbl.clinicId = CANONICAL_NOVA_CLINIC_ID;
          labelsChanged = true;
        }
        if (nextLbl.clinic && isNovaClinicVariant(nextLbl.clinic) && nextLbl.clinic !== CANONICAL_NOVA_CLINIC_NAME) {
          nextLbl.clinic = CANONICAL_NOVA_CLINIC_NAME;
          nextLbl.clinicId = CANONICAL_NOVA_CLINIC_ID;
          labelsChanged = true;
        }
        if (typeof nextLbl.labelMarkdown === 'string') {
          const cleanedMd = sanitizeNovaClinicText(nextLbl.labelMarkdown);
          if (cleanedMd !== nextLbl.labelMarkdown) {
            nextLbl.labelMarkdown = cleanedMd;
            labelsChanged = true;
          }
        }
        if (nextLbl.shippingTitle && isDeprecatedBotanicalShippingTitle(nextLbl.shippingTitle)) {
          const replacement = buildReplacementShippingTitle(nextLbl, nextLabels, data);
          changes.push(`pharmacyLabels[${i}].shippingTitle: "${nextLbl.shippingTitle}" -> "${replacement}"`);
          nextLbl.shippingTitle = replacement;
          labelsChanged = true;
        }
        if (
          nextLbl.deliveryLabels?.customsDiscreet?.title &&
          isDeprecatedBotanicalShippingTitle(nextLbl.deliveryLabels.customsDiscreet.title)
        ) {
          const replacement =
            (nextLbl.shippingTitle && !isDeprecatedBotanicalShippingTitle(nextLbl.shippingTitle))
              ? nextLbl.shippingTitle
              : buildReplacementShippingTitle(nextLbl, nextLabels, data);
          nextLbl.deliveryLabels = {
            ...nextLbl.deliveryLabels,
            customsDiscreet: {
              ...nextLbl.deliveryLabels.customsDiscreet,
              title: replacement,
            },
          };
          labelsChanged = true;
        }
        nextLabels.push(nextLbl);
      }
      if (labelsChanged) {
        patch.pharmacyLabels = nextLabels;
      }
    }

    // 3d. Root shippingTitle & labelsMeta.shippingTitle & deliveryLabels.*.customsDiscreet.title
    const effectiveLabels = patch.pharmacyLabels || data.pharmacyLabels || [];
    if (data.shippingTitle && isDeprecatedBotanicalShippingTitle(data.shippingTitle)) {
      const replacement =
        effectiveLabels[0]?.shippingTitle ||
        buildReplacementShippingTitle(data, [], data);
      patch.shippingTitle = replacement;
      changes.push(`shippingTitle: "${data.shippingTitle}" -> "${replacement}"`);
    }
    if (data.labelsMeta?.shippingTitle && isDeprecatedBotanicalShippingTitle(data.labelsMeta.shippingTitle)) {
      const activeIdx = Math.max(0, (Number(data.labelsMeta.activePart) || 1) - 1);
      const replacement =
        effectiveLabels[activeIdx]?.shippingTitle ||
        effectiveLabels[0]?.shippingTitle ||
        buildReplacementShippingTitle(data, [], data);
      patch.labelsMeta = {
        ...data.labelsMeta,
        shippingTitle: replacement,
      };
      changes.push(`labelsMeta.shippingTitle: "${data.labelsMeta.shippingTitle}" -> "${replacement}"`);
    }
    if (data.deliveryLabels && typeof data.deliveryLabels === 'object') {
      let dlChanged = false;
      const nextDl = { ...data.deliveryLabels };
      for (const [partKey, partVal] of Object.entries(nextDl)) {
        const oldTitle = partVal?.customsDiscreet?.title;
        if (oldTitle && isDeprecatedBotanicalShippingTitle(oldTitle)) {
          const partNumMatch = partKey.match(/part_(\d+)/);
          const idx = partNumMatch ? Math.max(0, Number(partNumMatch[1]) - 1) : 0;
          const replacement =
            effectiveLabels[idx]?.shippingTitle ||
            buildReplacementShippingTitle(
              { ...data, productTitle: partVal?.clinical?.title || data.productTitle || data.title },
              [],
              data
            );
          nextDl[partKey] = {
            ...partVal,
            customsDiscreet: {
              ...partVal.customsDiscreet,
              title: replacement,
            },
          };
          dlChanged = true;
          changes.push(`deliveryLabels.${partKey}.customsDiscreet.title: "${oldTitle}" -> "${replacement}"`);
        }
      }
      if (dlChanged) {
        patch.deliveryLabels = nextDl;
      }
    }

    if (Object.keys(patch).length > 0) {
      backups.prescriptions.push({ id: docSnap.id, data });
      pendingOps.push({
        ref: docSnap.ref,
        patch,
        desc: `prescriptions/${docSnap.id} (${data.patientName || data.patient?.name || data.code || ''})`,
      });
      modifiedRxForAlgolia.push({ id: docSnap.id, merged: { ...data, ...patch, id: docSnap.id } });
      rxSummaryLogs.push({ id: docSnap.id, patient: data.patientName || data.patient?.name || '', changes });
    }
  }

  // 4. Subcollection prescriptions/*/labels/*
  const subSnap = await adminDb.collectionGroup('labels').get();
  for (const docSnap of subSnap.docs) {
    const data = docSnap.data();
    const patch = {};
    const changes = [];

    if (data.clinicName && isNovaClinicVariant(data.clinicName) && data.clinicName !== CANONICAL_NOVA_CLINIC_NAME) {
      patch.clinicName = CANONICAL_NOVA_CLINIC_NAME;
      patch.clinicId = CANONICAL_NOVA_CLINIC_ID;
      changes.push(`clinicName -> "${CANONICAL_NOVA_CLINIC_NAME}"`);
    }
    if (data.clinic && isNovaClinicVariant(data.clinic) && data.clinic !== CANONICAL_NOVA_CLINIC_NAME) {
      patch.clinic = CANONICAL_NOVA_CLINIC_NAME;
      patch.clinicId = CANONICAL_NOVA_CLINIC_ID;
    }
    if (typeof data.labelMarkdown === 'string') {
      const cleanedMd = sanitizeNovaClinicText(data.labelMarkdown);
      if (cleanedMd !== data.labelMarkdown) {
        patch.labelMarkdown = cleanedMd;
      }
    }
    if (data.shippingTitle && isDeprecatedBotanicalShippingTitle(data.shippingTitle)) {
      const replacement = buildReplacementShippingTitle(data, [], data);
      patch.shippingTitle = replacement;
      changes.push(`shippingTitle: "${data.shippingTitle}" -> "${replacement}"`);
    }
    if (
      data.deliveryLabels?.customsDiscreet?.title &&
      isDeprecatedBotanicalShippingTitle(data.deliveryLabels.customsDiscreet.title)
    ) {
      const replacement =
        patch.shippingTitle ||
        (data.shippingTitle && !isDeprecatedBotanicalShippingTitle(data.shippingTitle)
          ? data.shippingTitle
          : buildReplacementShippingTitle(data, [], data));
      patch.deliveryLabels = {
        ...data.deliveryLabels,
        customsDiscreet: {
          ...data.deliveryLabels.customsDiscreet,
          title: replacement,
        },
      };
      changes.push(`customsDiscreet.title -> "${replacement}"`);
    }

    if (Object.keys(patch).length > 0) {
      backups.subLabels.push({ path: docSnap.ref.path, data });
      pendingOps.push({ ref: docSnap.ref, patch, desc: docSnap.ref.path });
    }
  }

  console.log('📊 Cleanup Plan Summary:');
  console.log(`  • clinics:       ${backups.clinics.length}`);
  console.log(`  • doctors:       ${backups.doctors.length}`);
  console.log(`  • users:         ${backups.users.length}`);
  console.log(`  • patients:      ${backups.patients.length}`);
  console.log(`  • prescriptions: ${backups.prescriptions.length}`);
  console.log(`  • subLabels:     ${backups.subLabels.length}`);
  console.log(`  • TOTAL OPS:     ${pendingOps.length}\n`);

  console.log('🔍 Sample prescription changes (first 15):');
  rxSummaryLogs.slice(0, 15).forEach((entry) => {
    console.log(`  [${entry.id}] ${entry.patient}:`);
    entry.changes.forEach((c) => console.log(`      - ${c}`));
  });

  if (!isApply) {
    console.log('\nℹ️ Dry-run complete. Re-run with --apply to write backup and execute updates.\n');
    process.exit(0);
  }

  // Save full backup first
  mkdirSync(BACKUP_DIR, { recursive: true });
  const backupPath = `${BACKUP_DIR}/cleanup_nova_shipping_backup_${Date.now()}.json`;
  writeFileSync(backupPath, JSON.stringify(backups, null, 2), 'utf8');
  console.log(`\n💾 Backup written safely to: ${backupPath}`);

  // Commit in batches of 400
  let committed = 0;
  for (let i = 0; i < pendingOps.length; i += 400) {
    const chunk = pendingOps.slice(i, i + 400);
    const batch = adminDb.batch();
    for (const op of chunk) {
      batch.update(op.ref, op.patch);
    }
    await batch.commit();
    committed += chunk.length;
    console.log(`  ✅ Committed ${committed}/${pendingOps.length} Firestore updates...`);
  }

  // Re-sync modified prescriptions to Algolia
  console.log(`\n🔄 Re-syncing ${modifiedRxForAlgolia.length} prescriptions to Algolia...`);
  let algoliaOk = 0;
  for (const item of modifiedRxForAlgolia) {
    try {
      await syncPrescriptionToAlgolia(item.id, item.merged);
      algoliaOk += 1;
    } catch (err) {
      console.warn(`  ⚠️ Algolia sync warning for ${item.id}:`, err.message);
    }
  }
  console.log(`✅ Algolia re-synced: ${algoliaOk}/${modifiedRxForAlgolia.length}\n`);
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
