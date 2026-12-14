import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { resolveOrCreateCanonicalPatient } from '@/lib/patients/resolveCanonicalPatient.server';
import { invalidateRxCache } from '@/lib/rxCache';
import { syncPrescriptionToAlgolia } from '@/services/algoliaSyncService';

function normalizeName(u = {}) {
  return String(
    u.fullName ||
      u.name ||
      u.displayName ||
      [u.firstName, u.lastName].filter(Boolean).join(' ') ||
      ''
  ).trim();
}

function tokenMatchScore(candidateName = '', query = '') {
  const c = candidateName.toLowerCase().trim();
  const q = query.toLowerCase().trim();
  if (!c || !q) return 0;
  if (c === q) return 100;
  if (c.includes(q) || q.includes(c)) return 75;
  const qTokens = q.split(/\s+/).filter((t) => t.length > 1);
  if (qTokens.length === 0) return 0;
  const matched = qTokens.filter((t) => c.includes(t)).length;
  return matched > 0 ? Math.round((matched / qTokens.length) * 60) : 0;
}

export const GET = withApiHandler(
  async ({ searchParams, db }) => {
    const wantsUnassigned = searchParams.get('unassigned') === '1';

    if (wantsUnassigned) {
      const [nullSnap, flagSnap] = await Promise.all([
        db.collection('prescriptions').where('patientId', '==', null).limit(100).get(),
        db.collection('prescriptions').where('needsPatientAssignment', '==', true).limit(100).get(),
      ]);

      const byId = new Map();
      for (const doc of [...nullSnap.docs, ...flagSnap.docs]) {
        const d = doc.data() || {};
        if (d.isDeleted || d.deletedAt) continue;
        byId.set(doc.id, {
          ...d,
          id: doc.id,
          createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : d.createdAt || null,
          updatedAt: d.updatedAt?.toDate ? d.updatedAt.toDate().toISOString() : d.updatedAt || null,
        });
      }

      return NextResponse.json({
        ok: true,
        prescriptions: Array.from(byId.values()),
      });
    }

    const q = (searchParams.get('q') || '').trim().toLowerCase();
    const suggestedName = (searchParams.get('suggestedName') || '').trim().toLowerCase();

    const [patientsSnap, usersSnap] = await Promise.all([
      db.collection('patients').limit(200).get(),
      db.collection('users').where('role', '==', 'patient').limit(200).get(),
    ]);

    const seen = new Map();

    for (const doc of patientsSnap.docs) {
      const d = doc.data() || {};
      const name = normalizeName(d);
      if (!name) continue;
      seen.set(doc.id, {
        id: doc.id,
        collection: 'patients',
        name,
        email: d.email || null,
        phone: d.phone || null,
        clinicName: d.clinicName || d.clinic || null,
        doctorName: d.doctorName || null,
      });
    }

    for (const doc of usersSnap.docs) {
      if (seen.has(doc.id)) continue;
      const d = doc.data() || {};
      const name = normalizeName(d);
      if (!name) continue;
      seen.set(doc.id, {
        id: doc.id,
        collection: 'users',
        name,
        email: d.email || null,
        phone: d.phone || null,
        clinicName: d.clinicName || null,
        doctorName: d.doctorName || null,
      });
    }

    const all = Array.from(seen.values());
    const suggested = suggestedName
      ? all
          .map((p) => ({ ...p, _score: tokenMatchScore(p.name, suggestedName) }))
          .filter((p) => p._score >= 30)
          .sort((a, b) => b._score - a._score)
          .slice(0, 3)
      : [];

    const filtered = (q
      ? all.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            String(p.email || '').toLowerCase().includes(q) ||
            String(p.clinicName || '').toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q)
        )
      : all
    )
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 25);

    return NextResponse.json({
      ok: true,
      suggested,
      patients: filtered,
    });
  },
  { auth: 'admin', requireDb: true }
);

export const POST = withApiHandler(
  async ({ body, db }) => {
    const {
      prescriptionId,
      patientId: rawPatientId,
      patientName: rawPatientName,
      createNew = false,
      email,
      phone,
      doctorId,
      doctorName,
      clinicName,
    } = body || {};

    if (!prescriptionId || typeof prescriptionId !== 'string') {
      return NextResponse.json({ ok: false, error: 'Missing prescriptionId' }, { status: 400 });
    }

    const rxRef = db.collection('prescriptions').doc(prescriptionId);
    const rxSnap = await rxRef.get();
    if (!rxSnap.exists) {
      return NextResponse.json({ ok: false, error: 'Prescription not found' }, { status: 404 });
    }
    const rxData = rxSnap.data() || {};
    const nowIso = new Date().toISOString();

    let resolved;
    if (createNew) {
      resolved = await resolveOrCreateCanonicalPatient(db, {
        patientName: rawPatientName || rxData.patientName || rxData.patient?.name,
        patientEmail: email || rxData.patientEmail,
        patientPhone: phone || rxData.patientPhone,
        doctorId: doctorId || rxData.doctorId,
        doctorName: doctorName || rxData.doctorName,
        clinicId: rxData.clinicId,
        clinicName: clinicName || rxData.clinicName,
        rxId: prescriptionId,
        source: 'admin_assign_patient_popover',
      });
    } else {
      if (!rawPatientId) {
        return NextResponse.json({ ok: false, error: 'Missing patientId' }, { status: 400 });
      }
      resolved = await resolveOrCreateCanonicalPatient(db, {
        patientId: rawPatientId,
        patientName: rawPatientName || rxData.patientName,
        rxId: prescriptionId,
      });
    }

    if (!resolved?.patientId) {
      return NextResponse.json({ ok: false, error: 'Could not resolve a canonical patient record' }, { status: 400 });
    }

    const finalName = resolved.patientName || rawPatientName || rxData.patientName || 'Patient';
    const updates = {
      patientId: resolved.patientId,
      patientName: finalName,
      patient: {
        ...(typeof rxData.patient === 'object' && rxData.patient ? rxData.patient : {}),
        id: resolved.patientId,
        name: finalName,
      },
      needsPatientAssignment: false,
      patientAssignedAt: nowIso,
      updatedAt: nowIso,
    };

    await rxRef.set(updates, { merge: true });

    if (resolved.collection === 'patients') {
      await db
        .collection('patients')
        .doc(resolved.patientId)
        .set({ prescriptions: FieldValue.arrayUnion(prescriptionId), updatedAt: nowIso }, { merge: true })
        .catch(() => null);
    }

    try {
      invalidateRxCache(prescriptionId);
      if (rxData.rxCode) invalidateRxCache(rxData.rxCode);
      if (rxData.prescriptionNumber) invalidateRxCache(rxData.prescriptionNumber);
    } catch { /* non-fatal */ }

    syncPrescriptionToAlgolia(prescriptionId, { ...rxData, ...updates, id: prescriptionId }).catch(() => null);

    return NextResponse.json({
      ok: true,
      prescriptionId,
      patientId: resolved.patientId,
      patientName: finalName,
      matchedBy: resolved.matchedBy,
    });
  },
  { auth: 'admin', requireDb: true }
);
