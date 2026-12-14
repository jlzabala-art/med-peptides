import { FieldValue } from 'firebase-admin/firestore';

const INVALID_PATIENT_NAMES = new Set([
  '',
  'unknown',
  'unknown patient',
  'unassigned',
  'sin paciente',
  'sin asignar',
  'patient',
  'n/a',
]);

export function slugifyPatientId(name = '') {
  const clean = String(name || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return clean ? `patient-${clean}` : null;
}

export function isValidPatientName(name = '') {
  const normalized = String(name || '').trim().toLowerCase();
  return Boolean(normalized) && !INVALID_PATIENT_NAMES.has(normalized);
}

/**
 * Resolves an existing canonical patient (`patients` or `users`) by ID -> email -> slug/name,
 * or creates/upserts a canonical document in `patients/{id}` when a valid patient name exists.
 * Prevents orphan `patientId: null` or dangling synthetic `pt_*` links.
 */
export async function resolveOrCreateCanonicalPatient(db, input = {}) {
  const rawId = String(input.patientId || '').trim();
  const cleanName = String(input.patientName || '').trim();
  const validName = isValidPatientName(cleanName);
  const emailLower = String(input.patientEmail || '').trim().toLowerCase();
  const phone = String(input.patientPhone || '').trim() || null;
  const rxId = String(input.rxId || '').trim() || null;
  const nowIso = new Date().toISOString();

  async function attachRx(colName, docId) {
    if (!rxId || colName !== 'patients' || !docId) return;
    await db
      .collection('patients')
      .doc(docId)
      .set(
        {
          prescriptions: FieldValue.arrayUnion(rxId),
          updatedAt: nowIso,
        },
        { merge: true }
      )
      .catch(() => null);
  }

  // 1. Direct ID lookup in `patients` then `users`
  if (rawId) {
    const [pSnap, uSnap] = await Promise.all([
      db.collection('patients').doc(rawId).get(),
      db.collection('users').doc(rawId).get(),
    ]);
    if (pSnap.exists) {
      const d = pSnap.data() || {};
      await attachRx('patients', pSnap.id);
      return {
        patientId: pSnap.id,
        patientName: d.fullName || d.name || (validName ? cleanName : 'Patient'),
        collection: 'patients',
        matchedBy: 'id',
        needsPatientAssignment: false,
      };
    }
    if (uSnap.exists) {
      const d = uSnap.data() || {};
      return {
        patientId: uSnap.id,
        patientName: d.name || d.displayName || (validName ? cleanName : 'Patient'),
        collection: 'users',
        matchedBy: 'id',
        needsPatientAssignment: false,
      };
    }
  }

  // 2. Email lookup across `patients` then `users`
  if (emailLower) {
    const [pEmailSnap, uEmailSnap] = await Promise.all([
      db.collection('patients').where('email', '==', emailLower).limit(1).get(),
      db.collection('users').where('email', '==', emailLower).limit(1).get(),
    ]);
    if (!pEmailSnap.empty) {
      const doc = pEmailSnap.docs[0];
      const d = doc.data() || {};
      await attachRx('patients', doc.id);
      return {
        patientId: doc.id,
        patientName: d.fullName || d.name || (validName ? cleanName : 'Patient'),
        collection: 'patients',
        matchedBy: 'email',
        needsPatientAssignment: false,
      };
    }
    if (!uEmailSnap.empty) {
      const doc = uEmailSnap.docs[0];
      const d = doc.data() || {};
      return {
        patientId: doc.id,
        patientName: d.name || d.displayName || (validName ? cleanName : 'Patient'),
        collection: 'users',
        matchedBy: 'email',
        needsPatientAssignment: false,
      };
    }
  }

  // 3. Slug & exact name lookup in `patients`
  if (validName) {
    const slugId = slugifyPatientId(cleanName);
    if (slugId) {
      const slugSnap = await db.collection('patients').doc(slugId).get();
      if (slugSnap.exists) {
        const d = slugSnap.data() || {};
        await attachRx('patients', slugSnap.id);
        return {
          patientId: slugSnap.id,
          patientName: d.fullName || d.name || cleanName,
          collection: 'patients',
          matchedBy: 'slug',
          needsPatientAssignment: false,
        };
      }
    }

    const nameSnap = await db.collection('patients').where('name', '==', cleanName).limit(1).get();
    if (!nameSnap.empty) {
      const doc = nameSnap.docs[0];
      const d = doc.data() || {};
      await attachRx('patients', doc.id);
      return {
        patientId: doc.id,
        patientName: d.fullName || d.name || cleanName,
        collection: 'patients',
        matchedBy: 'name',
        needsPatientAssignment: false,
      };
    }

    // 4. Upsert canonical patient document so no prescription ever stays orphaned or dangling
    const targetId = rawId || slugId;
    if (targetId) {
      const payload = {
        id: targetId,
        name: cleanName,
        fullName: cleanName,
        status: 'active',
        email: emailLower || null,
        phone,
        doctorId: input.doctorId || null,
        doctorName: input.doctorName || null,
        clinicId: input.clinicId || null,
        clinicName: input.clinicName || null,
        source: input.source || 'canonical_patient_resolver',
        ...(rxId ? { prescriptions: FieldValue.arrayUnion(rxId) } : {}),
        createdAt: new Date(),
        updatedAt: nowIso,
      };
      await db.collection('patients').doc(targetId).set(payload, { merge: true });
      return {
        patientId: targetId,
        patientName: cleanName,
        collection: 'patients',
        matchedBy: 'created',
        needsPatientAssignment: false,
      };
    }
  }

  return {
    patientId: null,
    patientName: cleanName || 'Unknown Patient',
    collection: null,
    matchedBy: 'unresolved',
    needsPatientAssignment: true,
  };
}
