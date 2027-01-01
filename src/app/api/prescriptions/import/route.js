import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getStorage } from 'firebase-admin/storage';
import { admin } from '@/lib/firebaseAdmin';
import { rxImportRepo } from '@/repositories/rxImportRepository.server';
import { getServerSessionUser, isAdminServerSession } from '@/lib/serverAdminAuth';
import { checkRateLimit, rateLimitExceededResponse } from '@/utils/rateLimiter';
import { invalidateRxCache } from '@/lib/rxCache';
import { syncBatchPrescriptionsToAlgolia } from '@/services/algoliaSyncService';
import { processPrescriptionZohoOnImport } from '@/actions/zohoAutoIngestMatcher';
import { notifyPrescriptionImported } from '@/lib/prescriptionImportNotifier';
import { normalizePrescriptionWritePayload } from '@/utils/firestoreModelGuard';
import { normalizeClinicTuple } from '@/utils/clinicNormalizer';
import { resolveDoctorProfile } from '@/services/doctorDirectoryService';

export const dynamic = 'force-dynamic';

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_ROLES = new Set([
  'admin',
  'superadmin',
  'account_manager',
  'doctor',
  'medical_director',
  'pharmacist',
]);

async function resolveImportActor() {
  if (await isAdminServerSession()) {
    const user = await getServerSessionUser().catch(() => null);
    return {
      authorized: true,
      role: 'admin',
      uid: user?.uid || 'admin',
      email: user?.email || 'admin@atlashealth-services.com',
    };
  }
  const user = await getServerSessionUser().catch(() => null);
  if (!user) return { authorized: false, status: 401 };

  let role = String(user.role || user.customClaims?.role || '').toLowerCase().trim();
  if (!role && rxImportRepo.isReady() && user.uid) {
    const userSnap = await rxImportRepo.users().doc(user.uid).get().catch(() => null);
    if (userSnap?.exists) {
      role = String(userSnap.data()?.role || '').toLowerCase().trim();
    }
  }
  if (!ALLOWED_ROLES.has(role)) {
    return { authorized: false, status: 403, role };
  }
  return { authorized: true, role, uid: user.uid, email: user.email || role };
}

function isValidSha256(val) {
  return typeof val === 'string' && /^[a-f0-9]{64}$/i.test(val.trim());
}

function sanitizeFileExt(fileName = '', mimeType = '') {
  const extFromName = String(fileName).split('.').pop()?.toLowerCase()?.replace(/[^a-z0-9]/g, '');
  if (extFromName && ['pdf', 'png', 'jpg', 'jpeg', 'webp'].includes(extFromName)) {
    return extFromName;
  }
  if (mimeType.includes('pdf')) return 'pdf';
  if (mimeType.includes('png')) return 'png';
  if (mimeType.includes('webp')) return 'webp';
  return 'jpg';
}

async function resolveDoctorAndClinicServer(rx = {}) {
  let doctorName = String(rx.doctorName || rx.doctor?.name || '').trim();
  let doctorId = rx.doctorId || rx.doctor?.id || null;
  let doctorSlug = rx.doctorSlug || doctorId || null;
  let doctorLicense = String(rx.doctorLicense || rx.doctor?.license || '').trim() || null;
  let clinicName = String(rx.clinicName || rx.clinic || rx.doctor?.clinicName || '').trim() || null;
  let clinicId = rx.clinicId || null;

  // 1. Check authoritative Atlas Doctor Directory first (covers Dr. Sobia, Dr. Sezgin, Dr. Haytham, etc.)
  const dirMatch = resolveDoctorProfile(doctorLicense || doctorName);
  if (dirMatch) {
    doctorId = doctorId || dirMatch.id;
    doctorSlug = doctorSlug || dirMatch.id;
    doctorName = dirMatch.name || doctorName;
    doctorLicense = doctorLicense || dirMatch.license || dirMatch.licenseNumber || null;
    clinicName = clinicName || dirMatch.clinicName || dirMatch.clinic || null;
    clinicId = clinicId || dirMatch.clinicId || null;
  }

  // 2. Cross-reference Firestore `users` (role == 'doctor') by license -> email
  if (rxImportRepo.isReady() && !doctorId) {
    const cleanLic = String(doctorLicense || '').trim();
    if (cleanLic) {
      const snapLic = await rxImportRepo.users()
        .where('role', '==', 'doctor')
        .where('licenseNumber', '==', cleanLic)
        .limit(1)
        .get()
        .catch(() => null);
      if (snapLic && !snapLic.empty) {
        const d = snapLic.docs[0];
        const data = d.data() || {};
        doctorId = d.id;
        doctorSlug = data.slug || d.id;
        doctorName = data.name || data.displayName || doctorName;
        clinicName = clinicName || data.clinicName || data.practiceName || null;
        clinicId = clinicId || data.clinicId || null;
      }
    }

    const docEmail = String(rx.doctor?.email || '').trim().toLowerCase();
    if (!doctorId && docEmail) {
      const snapEmail = await rxImportRepo.users()
        .where('email', '==', docEmail)
        .limit(1)
        .get()
        .catch(() => null);
      if (snapEmail && !snapEmail.empty) {
        const d = snapEmail.docs[0];
        const data = d.data() || {};
        doctorId = d.id;
        doctorSlug = data.slug || d.id;
        doctorName = data.name || data.displayName || doctorName;
        doctorLicense = doctorLicense || data.licenseNumber || null;
        clinicName = clinicName || data.clinicName || null;
        clinicId = clinicId || data.clinicId || null;
      }
    }
  }

  const normClinic = normalizeClinicTuple({ clinicId, clinicName });
  return {
    doctorId: doctorId || null,
    doctorSlug: doctorSlug || null,
    doctorName: doctorName || 'Unknown Doctor',
    doctorLicense: doctorLicense || null,
    clinicId: normClinic.clinicId || clinicId || null,
    clinicName: normClinic.clinicName || clinicName || null,
  };
}

async function resolvePatientDocRefServer(rx = {}, patientName = '') {
  const cleanName = String(patientName || '').trim();
  const idNumber = String(rx.patient?.idNumber || '').trim();
  const email = String(rx.patient?.email || '').trim().toLowerCase();
  const phone = String(rx.patient?.phone || '').trim();
  const dob = String(rx.patient?.dob || '').trim();

  if (rxImportRepo.isReady()) {
    if (idNumber) {
      const snapId = await rxImportRepo.patients().where('idNumber', '==', idNumber).limit(1).get().catch(() => null);
      if (snapId && !snapId.empty) return { ref: snapId.docs[0].ref, matchedBy: 'idNumber' };
    }
    if (email) {
      const snapEm = await rxImportRepo.patients().where('email', '==', email).limit(1).get().catch(() => null);
      if (snapEm && !snapEm.empty) return { ref: snapEm.docs[0].ref, matchedBy: 'email' };
    }
    if (phone && phone.length >= 7) {
      const snapPh = await rxImportRepo.patients().where('phone', '==', phone).limit(1).get().catch(() => null);
      if (snapPh && !snapPh.empty) return { ref: snapPh.docs[0].ref, matchedBy: 'phone' };
    }
    if (cleanName && dob) {
      const snapDob = await rxImportRepo.patients()
        .where('name', '==', cleanName)
        .where('dob', '==', dob)
        .limit(1)
        .get()
        .catch(() => null);
      if (snapDob && !snapDob.empty) return { ref: snapDob.docs[0].ref, matchedBy: 'name_dob' };
    }
  }

  const patientSlug = `patient-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || Date.now()}`;
  return { ref: rxImportRepo.patients().doc(patientSlug), matchedBy: 'slug' };
}

/**
 * GET /api/prescriptions/import?sha256=<64-hex>
 * Instant zero-AI SHA-256 preflight deduplication check before Gemini invocation.
 */
export async function GET(request) {
  const rateInfo = checkRateLimit(request, { limit: 60, windowMs: 60 * 1000, tier: 'rx-import-hash' });
  if (!rateInfo.allowed) return rateLimitExceededResponse(rateInfo);

  const actor = await resolveImportActor();
  if (!actor.authorized) {
    return NextResponse.json({ found: false, error: 'Unauthorized' }, { status: actor.status });
  }
  if (!rxImportRepo.isReady()) {
    return NextResponse.json({ found: false }, { status: 200 });
  }

  const { searchParams } = new URL(request.url);
  const sha256 = String(searchParams.get('sha256') || '').trim().toLowerCase();
  if (!isValidSha256(sha256)) {
    return NextResponse.json({ found: false, error: 'Invalid sha256' }, { status: 400 });
  }

  const snap = await rxImportRepo.prescriptions()
    .where('sourceFileHash', '==', sha256)
    .limit(1)
    .get()
    .catch(() => null);

  if (!snap || snap.empty) {
    return NextResponse.json({ found: false });
  }

  const doc = snap.docs[0];
  const d = doc.data() || {};
  return NextResponse.json({
    found: true,
    existingPrescription: {
      id: doc.id,
      code: d.code || d.rxCode || doc.id,
      patientName: d.patientName || d.patient?.name || 'Patient',
      doctorName: d.doctorName || d.doctor?.name || 'Physician',
      prescriptionDate: d.prescriptionDate || d.mfgDate || null,
      status: d.status || 'pending',
      cloudStoragePath: d.cloudStoragePath || null,
      createdAt: d.createdAt || null,
    },
  });
}

/**
 * POST /api/prescriptions/import
 * Transactional, idempotent prescription persistence with:
 *   1. Import idempotency key (`importIdempotencyKey`)
 *   2. SHA-256 exact file deduplication
 *   3. Google Cloud Storage custody of the original PDF/image
 *   4. Firestore Doctor + Patient entity resolution
 *   5. Atomic batch write + Algolia + Zoho + Email dispatch
 */
export async function POST(request) {
  const rateInfo = checkRateLimit(request, { limit: 30, windowMs: 60 * 1000, tier: 'rx-import-write' });
  if (!rateInfo.allowed) return rateLimitExceededResponse(rateInfo);

  const actor = await resolveImportActor();
  if (!actor.authorized) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: actor.status });
  }
  if (!rxImportRepo.isReady()) {
    return NextResponse.json({ success: false, error: 'Database unavailable' }, { status: 503 });
  }

  try {
    const contentType = request.headers.get('content-type') || '';
    let payloadObj = null;
    let uploadedFile = null;
    let allowDuplicateOverride = false;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const rawJson = formData.get('payload');
      payloadObj = JSON.parse(String(rawJson || '{}'));
      uploadedFile = formData.get('file');
      allowDuplicateOverride = formData.get('allowDuplicateOverride') === 'true' || payloadObj?.allowDuplicateOverride === true;
    } else {
      const body = await request.json();
      payloadObj = body?.prescription || body || {};
      allowDuplicateOverride = Boolean(body?.allowDuplicateOverride || payloadObj?.allowDuplicateOverride);
    }

    if (!payloadObj || typeof payloadObj !== 'object' || Object.keys(payloadObj).length === 0) {
      return NextResponse.json({ success: false, error: 'Missing prescription payload' }, { status: 400 });
    }

    // 1. Server Idempotency Check (prevents double-click or network-retry twin records)
    const idempotencyKey = String(payloadObj.importIdempotencyKey || '').trim().slice(0, 128);
    if (idempotencyKey) {
      const idemSnap = await rxImportRepo.prescriptions()
        .where('importIdempotencyKey', '==', idempotencyKey)
        .limit(1)
        .get()
        .catch(() => null);
      if (idemSnap && !idemSnap.empty) {
        const existing = idemSnap.docs[0];
        const ed = existing.data() || {};
        return NextResponse.json({
          success: true,
          deduplicated: true,
          created: [{
            id: existing.id,
            code: ed.code || ed.rxCode || existing.id,
            patientName: ed.patientName || ed.patient?.name || 'Patient',
            status: ed.status || 'pending',
            cloudStoragePath: ed.cloudStoragePath || null,
          }],
        });
      }
    }

    // 2. Compute authoritative SHA-256 (if file supplied) and check duplicate file hash
    let fileBuffer = null;
    let fileHash = isValidSha256(payloadObj.sourceFileHash) ? payloadObj.sourceFileHash.trim().toLowerCase() : null;
    let sourceMimeType = null;
    let sourceFileName = null;
    let sourceFileSize = null;

    if (uploadedFile && typeof uploadedFile.arrayBuffer === 'function') {
      if (uploadedFile.size > MAX_FILE_BYTES) {
        return NextResponse.json({ success: false, error: 'Original file exceeds 15MB limit' }, { status: 413 });
      }
      fileBuffer = Buffer.from(await uploadedFile.arrayBuffer());
      fileHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
      sourceMimeType = uploadedFile.type || 'application/pdf';
      sourceFileName = uploadedFile.name || 'prescription.pdf';
      sourceFileSize = uploadedFile.size;
    }

    if (fileHash && !allowDuplicateOverride) {
      const hashSnap = await rxImportRepo.prescriptions()
        .where('sourceFileHash', '==', fileHash)
        .limit(1)
        .get()
        .catch(() => null);
      if (hashSnap && !hashSnap.empty) {
        const existing = hashSnap.docs[0];
        const ed = existing.data() || {};
        return NextResponse.json(
          {
            success: false,
            duplicateDetected: true,
            existingPrescription: {
              id: existing.id,
              code: ed.code || ed.rxCode || existing.id,
              patientName: ed.patientName || ed.patient?.name || 'Patient',
              status: ed.status || 'pending',
              createdAt: ed.createdAt || null,
            },
          },
          { status: 409 }
        );
      }
    }

    // 3. Entity Resolution (Doctor + Clinic + Patient)
    const {
      id: _ignoreId,
      createdAt: _ignoreCreated,
      updatedAt: _ignoreUpdated,
      allowDuplicateOverride: _ignoreDupFlag,
      ...safe
    } = payloadObj;

    const now = admin.firestore.FieldValue.serverTimestamp();
    const nowIso = new Date().toISOString();
    const rxRef = rxImportRepo.prescriptions().doc();
    const cleanCode = String(safe.code || safe.rxCode || safe.fileNumber || rxRef.id).replace(/^#/, '').trim();
    const cleanPatientName = String(safe.patientName || safe.patient?.name || 'Unknown Patient').trim();

    const resolvedDocClinic = await resolveDoctorAndClinicServer(safe);
    const { ref: patientRef, matchedBy: patientMatchedBy } = await resolvePatientDocRefServer(safe, cleanPatientName);

    // 4. Upload Original File to Google Cloud Storage (best-effort durable custody)
    let cloudStoragePath = safe.cloudStoragePath || null;
    let cloudStorageUri = safe.cloudStorageUri || null;
    if (fileBuffer) {
      try {
        const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'med-peptides-app.firebasestorage.app';
        const ext = sanitizeFileExt(sourceFileName, sourceMimeType);
        const safeCodeSlug = cleanCode.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 48) || rxRef.id;
        const hashTag = (fileHash || rxRef.id).slice(0, 8);
        const targetPath = `prescriptions/original/${safeCodeSlug}_${hashTag}.${ext}`;
        const bucket = getStorage().bucket(bucketName);
        await bucket.file(targetPath).save(fileBuffer, {
          contentType: sourceMimeType || 'application/pdf',
          metadata: {
            metadata: {
              rxCode: cleanCode,
              rxId: rxRef.id,
              sha256: fileHash || '',
              uploadedBy: actor.email || actor.uid || 'portal_import',
            },
          },
        });
        cloudStoragePath = targetPath;
        cloudStorageUri = `gs://${bucketName}/${targetPath}`;
      } catch (storageErr) {
        console.warn('[api/prescriptions/import] Cloud Storage custody warning:', storageErr?.message || storageErr);
      }
    }

    // 5. Build Normalized Canonical Payload & Atomic Batch Commit
    const rxPayload = normalizePrescriptionWritePayload({
      ...safe,
      id: rxRef.id,
      code: cleanCode,
      rxCode: cleanCode,
      prescriptionNumber: String(safe.prescriptionNumber || cleanCode).replace(/^#/, '').trim() || cleanCode,
      patientId: safe.patientId || patientRef.id,
      patientName: cleanPatientName,
      doctorId: resolvedDocClinic.doctorId,
      doctorSlug: resolvedDocClinic.doctorSlug,
      doctorName: resolvedDocClinic.doctorName,
      doctorLicense: resolvedDocClinic.doctorLicense,
      clinicId: resolvedDocClinic.clinicId,
      clinicName: resolvedDocClinic.clinicName,
      clinic: resolvedDocClinic.clinicName,
      doctor: {
        ...(safe.doctor && typeof safe.doctor === 'object' ? safe.doctor : {}),
        id: resolvedDocClinic.doctorId,
        name: resolvedDocClinic.doctorName,
        displayName: resolvedDocClinic.doctorName,
        license: resolvedDocClinic.doctorLicense,
        clinic: resolvedDocClinic.clinicName,
        clinicName: resolvedDocClinic.clinicName,
      },
      ...(fileHash ? { sourceFileHash: fileHash } : {}),
      ...(sourceFileName ? { sourceFileName } : {}),
      ...(sourceFileSize != null ? { sourceFileSize } : {}),
      ...(sourceMimeType ? { sourceMimeType } : {}),
      ...(cloudStoragePath ? { cloudStoragePath } : {}),
      ...(cloudStorageUri ? { cloudStorageUri } : {}),
      ...(idempotencyKey ? { importIdempotencyKey: idempotencyKey } : {}),
      importedBy: {
        uid: actor.uid,
        email: actor.email,
        role: actor.role,
      },
      patientMatchedBy,
      importChannel: safe.importChannel || 'portal_import_modal_v2',
      importedAt: nowIso,
      createdAt: now,
      updatedAt: now,
    });

    const batch = rxImportRepo.batch();
    batch.set(rxRef, rxImportRepo.validateImportPayload(rxPayload), { merge: true });

    if (cleanPatientName && cleanPatientName !== 'Unknown Patient') {
      batch.set(
        patientRef,
        {
          id: patientRef.id,
          name: cleanPatientName,
          fullName: cleanPatientName,
          gender: safe.patient?.gender || null,
          dob: safe.patient?.dob || null,
          ...(safe.patient?.idNumber ? { idNumber: safe.patient.idNumber } : {}),
          ...(safe.patient?.phone ? { phone: safe.patient.phone } : {}),
          ...(safe.patient?.email ? { email: safe.patient.email } : {}),
          doctorName: resolvedDocClinic.doctorName,
          doctorId: resolvedDocClinic.doctorId,
          clinicName: resolvedDocClinic.clinicName,
          clinicId: resolvedDocClinic.clinicId,
          prescriptions: admin.firestore.FieldValue.arrayUnion(rxRef.id),
          activePrescriptions: admin.firestore.FieldValue.arrayUnion(cleanCode),
          sampleCodes: admin.firestore.FieldValue.arrayUnion(cleanCode),
          status: 'active',
          updatedAt: nowIso,
        },
        { merge: true }
      );
    }

    await batch.commit();

    try {
      invalidateRxCache?.(rxRef.id);
      if (cleanCode && cleanCode !== rxRef.id) invalidateRxCache?.(cleanCode);
    } catch {
      // non-fatal
    }

    const syncRecord = {
      ...rxPayload,
      id: rxRef.id,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await syncBatchPrescriptionsToAlgolia([{ id: rxRef.id, record: syncRecord }]).catch((err) => {
      console.warn('[api/prescriptions/import] Algolia sync warning:', err?.message || err);
    });

    processPrescriptionZohoOnImport({
      prescriptionId: rxRef.id,
      rxData: syncRecord,
      userEmail: actor.email || 'import_modal',
    }).catch((err) => {
      console.warn('[api/prescriptions/import] Zoho sync warning:', err?.message || err);
    });

    notifyPrescriptionImported({
      prescriptionId: rxRef.id,
      rxData: syncRecord,
      importChannel: rxPayload.importChannel,
    }).catch((err) => {
      console.warn('[api/prescriptions/import] Email notify warning:', err?.message || err);
    });

    return NextResponse.json({
      success: true,
      created: [
        {
          id: rxRef.id,
          code: cleanCode,
          patientName: cleanPatientName,
          patientId: patientRef.id,
          patientMatchedBy,
          doctorName: resolvedDocClinic.doctorName,
          status: rxPayload.status,
          validationStatus: rxPayload.validationStatus,
          cloudStoragePath,
        },
      ],
    });
  } catch (error) {
    console.error('[api/prescriptions/import] Error:', error);
    return NextResponse.json({ success: false, error: error.message || 'Import failed' }, { status: 500 });
  }
}
