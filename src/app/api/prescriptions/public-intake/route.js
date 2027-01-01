import { NextResponse } from 'next/server';
import { publicIntakeRepo } from '@/repositories/publicIntakeRepository.server';
import { checkRateLimit, rateLimitExceededResponse } from '@/utils/rateLimiter';
import { invalidateRxCache } from '@/app/rx/[code]/page';
import { syncPrescriptionToAlgolia } from '@/services/algoliaSyncService';
import { resolveOrCreateCanonicalPatient } from '@/lib/patients/resolveCanonicalPatient.server';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  // Rate-limiting for public prescription intake
  const rateInfo = checkRateLimit(request, { limit: 20, windowMs: 60 * 1000, tier: 'public-rx-intake' });
  if (!rateInfo.allowed) {
    return rateLimitExceededResponse(rateInfo);
  }

  try {
    if (!publicIntakeRepo.isReady()) {
      return NextResponse.json(
        { error: 'Database service is temporarily unavailable.' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { 
      prescriptions, 
      createPatientRecord = true, 
      source = 'public_rx_intake', 
      allowDuplicateOverride = false,
      accountManager = null,
      uploadedBy = null
    } = body || {};

    if (!Array.isArray(prescriptions) || prescriptions.length === 0) {
      return NextResponse.json(
        { error: 'No prescription records provided in payload.' },
        { status: 400 }
      );
    }

    // ── DEDUPLICATION VERIFICATION ─────────────────────────────────────────────
    // If not explicitly overridden, detect existing records by Box ID or Patient + Date
    if (!allowDuplicateOverride) {
      for (const rx of prescriptions) {
        const boxId = rx.fagron?.boxId ? String(rx.fagron.boxId).trim() : null;
        const patientName = String(rx.patient?.name || rx.patientName || '').trim();
        const dateVal = String(rx.fagron?.reportDate || rx.prescriptionDate || rx.date || '').trim();

        let existingDoc = null;
        let matchReason = null;

        // 1. Check Fagron Box ID
        if (boxId) {
          const snap = await publicIntakeRepo.prescriptions()
            .where('fagron.boxId', '==', boxId)
            .limit(1)
            .get()
            .catch(() => null);
          if (snap && !snap.empty) {
            existingDoc = snap.docs[0];
            matchReason = `Fagron Box ID: ${boxId}`;
          }
        }

        // 2. Check Patient Name + Date
        if (!existingDoc && patientName && dateVal) {
          const snapDate = await publicIntakeRepo.prescriptions()
            .where('patient.name', '==', patientName)
            .where('prescriptionDate', '==', dateVal)
            .limit(1)
            .get()
            .catch(() => null);
          if (snapDate && !snapDate.empty) {
            existingDoc = snapDate.docs[0];
            matchReason = `Paciente "${patientName}" con fecha ${dateVal}`;
          } else {
            const snapFagron = await publicIntakeRepo.prescriptions()
              .where('patient.name', '==', patientName)
              .where('fagron.reportDate', '==', dateVal)
              .limit(1)
              .get()
              .catch(() => null);
            if (snapFagron && !snapFagron.empty) {
              existingDoc = snapFagron.docs[0];
              matchReason = `Paciente "${patientName}" con fecha ${dateVal}`;
            }
          }
        }

        if (existingDoc) {
          const existingData = existingDoc.data();
          const existingCode = existingData.prescriptionNumber || existingDoc.id;
          const isOfficiallyRegistered = existingData.isAtlasRegistered === true || (existingData.status && existingData.status !== 'draft');

          // If the previous record was only an unconfirmed in-memory/draft scan, update it in-place
          if (!isOfficiallyRegistered) {
            rx.id = existingDoc.id;
            rx.prescriptionNumber = existingCode;
            continue;
          }

          return NextResponse.json({
            success: false,
            duplicateDetected: true,
            isOfficiallyRegistered: true,
            matchReason,
            existingPrescription: {
              id: existingDoc.id,
              prescriptionNumber: existingCode,
              patientName: existingData.patientName || existingData.patient?.name || patientName,
              doctorName: existingData.doctorName || existingData.doctor?.name || 'Physician',
              prescriptionDate: existingData.prescriptionDate || existingData.fagron?.reportDate || dateVal,
              boxId: existingData.fagron?.boxId || boxId,
              treatmentType: existingData.treatmentType || 'Compounded Formula',
              status: existingData.status || 'approved',
              isAtlasRegistered: Boolean(existingData.isAtlasRegistered),
              intakeState: existingData.intakeState || (existingData.isAtlasRegistered ? 'registered' : 'scanned'),
              createdAt: existingData.createdAt,
              rxUrl: `/rx/${existingCode}`,
              fullUrl: `https://www.atlashealth-services.com/rx/${existingCode}`,
              rxData: { id: existingDoc.id, ...existingData }
            },
            message: `Esta prescripción ya está oficialmente registrada en Atlas (${matchReason}). Código oficial: ${existingCode}`
          });
        }
      }
    }

    const savedPrescriptions = [];
    const errors = [];

    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');

    for (let i = 0; i < prescriptions.length; i++) {
      const rx = prescriptions[i];
      try {
        let patientId = rx.patientId || null;

        // Auto-create or link patient in CRM if provided
        if (createPatientRecord && rx.patient?.name && !patientId) {
          try {
            const patientNameClean = String(rx.patient.name).trim();
            // Check if patient exists by name
            const existingPatientSnap = await publicIntakeRepo.patients()
              .where('name', '==', patientNameClean)
              .limit(1)
              .get()
              .catch(() => null);

            if (existingPatientSnap && !existingPatientSnap.empty) {
              patientId = existingPatientSnap.docs[0].id;
              if (accountManager?.email || uploadedBy?.email) {
                const existingPData = existingPatientSnap.docs[0].data();
                if (!existingPData.accountManagerEmail) {
                  await publicIntakeRepo.patients().doc(patientId).update({
                    accountManager: {
                      email: accountManager?.email || uploadedBy?.email,
                      name: accountManager?.name || uploadedBy?.name || '',
                      id: accountManager?.id || uploadedBy?.id || null
                    },
                    accountManagerEmail: accountManager?.email || uploadedBy?.email,
                    updatedAt: new Date().toISOString()
                  }).catch(() => null);
                }
              }
            } else {
              const newPatientDoc = {
                name: patientNameClean,
                dob: rx.patient.dob || '',
                gender: rx.patient.gender || '',
                email: rx.patient.email || '',
                phone: rx.patient.phone || '',
                source: rx.fagron ? 'fagron_public_import' : 'prescription_public_import',
                status: 'unverified',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              };

              if (accountManager?.email || uploadedBy?.email) {
                newPatientDoc.accountManager = {
                  email: accountManager?.email || uploadedBy?.email,
                  name: accountManager?.name || uploadedBy?.name || '',
                  id: accountManager?.id || uploadedBy?.id || null
                };
                newPatientDoc.accountManagerEmail = accountManager?.email || uploadedBy?.email;
              }

              const newPatientRef = await publicIntakeRepo.patients().add(newPatientDoc);
              patientId = newPatientRef.id;
            }
          } catch (pErr) {
            console.warn('[public-intake] Could not link or create patient:', pErr.message);
          }
        }

        // Generate canonical prescriptionNumber if missing
        const randomHex = Math.random().toString(36).substring(2, 6).toUpperCase();
        const officialNumber = rx.prescriptionNumber || `RX-${dateStr}-${randomHex}`;
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';
        const canonicalUrl = `${baseUrl}/rx/${officialNumber}`;
        const rxPath = `/rx/${officialNumber}`;

        const payload = {
          ...rx,
          prescriptionNumber: officialNumber,
          publicUrl: canonicalUrl,
          canonicalUrl: canonicalUrl,
          shareUrl: canonicalUrl,
          rxUrl: rxPath,
          rxPath: rxPath,
          patientId: patientId || rx.patientId || null,
          status: rx.status || 'pending',
          isPublicIntake: true,
          publicIntakeSource: source,
          shareWithPatient: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        // Schedule Default Refill (Clinical Requirement for imported prescriptions)
        const intakeCycleDays = Number(rx.refillCycleDays) || (rx.duration ? (parseInt(rx.duration, 10) || 60) : 60);
        const intakeBaseDate = rx.fagron?.reportDate || rx.prescriptionDate || rx.date ? new Date(rx.fagron?.reportDate || rx.prescriptionDate || rx.date) : new Date();
        const validIntakeBaseDate = isNaN(intakeBaseDate.getTime()) ? new Date() : intakeBaseDate;
        const autoNextRefillDate = new Date(validIntakeBaseDate);
        autoNextRefillDate.setDate(autoNextRefillDate.getDate() + intakeCycleDays);

        payload.refillCycleDays = rx.refillCycleDays || intakeCycleDays;
        payload.nextRefillDate = rx.nextRefillDate || autoNextRefillDate.toISOString();
        payload.refillsRemaining = rx.refillsRemaining ?? 3;
        payload.refillStatus = rx.refillStatus || 'scheduled';
        payload.isRefillScheduled = true;

        // Two-Doctor Architecture (Strict Segregation):
        // 1) productionDoctor: Always Dr. Miguel Ángel López Aranda (internal production order, no DHA).
        // 2) treatingDoctor: The physician who examined the patient. Only one displayed on QR & label.
        const defaultProductionDoctor = {
          name: 'Dr. Miguel Ángel López Aranda',
          license: '282869584',
          specialty: 'Cirujano Capilar & Médico Prescriptor',
          clinic: 'Clínica Capilar Dr. López Aranda',
          country: 'España',
          hasDHA: false,
          isInternalOnly: true,
          purpose: 'compounding_production_order'
        };

        const incomingDoctorName = String(rx.treatingDoctor?.name || rx.doctor?.name || rx.doctorName || '').trim();
        const isIncomingMiguelAngel = incomingDoctorName.toLowerCase().includes('miguel ángel') || incomingDoctorName.toLowerCase().includes('miguel angel');

        payload.productionDoctor = rx.productionDoctor || defaultProductionDoctor;
        payload.hasInternalProductionDoctor = true;

        if (rx.treatingDoctor && !String(rx.treatingDoctor.name).toLowerCase().includes('miguel angel')) {
          payload.treatingDoctor = rx.treatingDoctor;
          payload.doctor = rx.treatingDoctor;
          payload.doctorName = rx.treatingDoctor.name;
          payload.doctorLicense = rx.treatingDoctor.license || '';
          payload.hasTreatingDoctor = true;
        } else if (!isIncomingMiguelAngel && incomingDoctorName) {
          const treatingDocObj = {
            name: incomingDoctorName,
            license: rx.doctor?.license || rx.doctorLicense || '',
            clinic: rx.doctor?.clinic || rx.clinicName || '',
            specialty: rx.doctor?.specialty || rx.doctorTitle || 'Physician Specialist',
            address: rx.doctor?.address || rx.doctorOfficeAddress || '',
            phone: rx.doctor?.phone || rx.doctorPhone || '',
            role: 'treating_physician'
          };
          payload.treatingDoctor = treatingDocObj;
          payload.doctor = treatingDocObj;
          payload.doctorName = incomingDoctorName;
          payload.doctorLicense = treatingDocObj.license;
          payload.hasTreatingDoctor = true;
        } else {
          payload.treatingDoctor = null;
          payload.hasTreatingDoctor = false;
          payload.doctor = null;
          payload.doctorName = null;
          payload.doctorLicense = null;
        }

        // Compounding Laboratory Specification (EU GMP Facility Readiness)
        payload.compoundingLab = rx.compoundingLab || {
          name: 'Atlas European Compounding Center',
          facilityCode: 'EU-GMP-MAG-01',
          country: 'European Union',
          city: 'EU GMP Facility',
          contactEmail: 'lab@atlashealth-services.com',
          certification: 'EU-GMP / ISO 22716 & ISO 9001:2015',
          isCertified: true,
          status: 'ready_for_production',
          batchId: rx.batchId || `BAT-${dateStr}`
        };

        if (accountManager?.email || uploadedBy?.email) {
          const amEmail = accountManager?.email || uploadedBy?.email;
          const amName = accountManager?.name || uploadedBy?.name || (amEmail ? amEmail.split('@')[0] : '');
          const amId = accountManager?.id || uploadedBy?.id || null;

          payload.accountManager = {
            email: amEmail,
            name: amName,
            id: amId
          };
          payload.accountManagerEmail = amEmail;
          payload.accountManagerName = amName;
          payload.accountManagerId = amId;
          payload.isAccountManagerAssigned = true;
          payload.uploadedBy = uploadedBy || { email: amEmail, name: amName, id: amId };
        }

        if (allowDuplicateOverride) {
          payload.duplicateOverride = true;
          payload.duplicateOverrideAt = new Date().toISOString();
        }

        // Clean internal UI helper fields
        delete payload._dupStatus;
        delete payload._existingId;
        delete payload._existingData;
        delete payload._duplicateReason;
        delete payload._isManuallyMapped;

        // Resolve/create canonical patient document before writing prescription
        const resolvedPatient = await resolveOrCreateCanonicalPatient(publicIntakeRepo.rawDb(), {
          patientId: payload.patientId || payload.patient?.id,
          patientName: payload.patientName || payload.patient?.name,
          patientEmail: payload.patientEmail || payload.patient?.email,
          patientPhone: payload.patientPhone || payload.patient?.phone,
          doctorId: payload.doctorId || null,
          doctorName: payload.doctorName || null,
          clinicId: payload.clinicId || null,
          clinicName: payload.clinicName || null,
          rxCode: officialNumber,
          source: 'public_intake',
        });
        payload.patientId = resolvedPatient.patientId;
        payload.patientName = resolvedPatient.patientName;
        payload.needsPatientAssignment = resolvedPatient.needsPatientAssignment;
        payload.patient = {
          ...(typeof payload.patient === 'object' && payload.patient ? payload.patient : {}),
          id: resolvedPatient.patientId,
          name: resolvedPatient.patientName,
        };

        // Save to Firestore
        const docRef = await publicIntakeRepo.createIntakePrescription(payload);
        const directIdUrl = `${baseUrl}/rx/${docRef.id}`;
        await docRef.update({ directIdUrl }).catch(() => null);
        payload.directIdUrl = directIdUrl;

        // In-process atomic Algolia synchronization (Zero manual sync needed)
        await syncPrescriptionToAlgolia(docRef.id, { ...payload, id: docRef.id });

        // Invalidate server cache if needed
        try {
          invalidateRxCache(officialNumber);
          invalidateRxCache(docRef.id);
        } catch (_e) { /* non-critical cache invalidation */ }

        savedPrescriptions.push({
          id: docRef.id,
          prescriptionNumber: officialNumber,
          patientName: payload.patientName || payload.patient?.name || 'Patient',
          treatmentType: payload.treatmentType || 'Medical Formulation',
          lineCount: (payload.prescriptionLines || payload.items || []).length,
          rxUrl: rxPath,
          fullUrl: canonicalUrl,
          publicUrl: canonicalUrl,
          canonicalUrl: canonicalUrl,
          shareUrl: canonicalUrl,
          directIdUrl: directIdUrl,
          rxData: { id: docRef.id, ...payload },
        });
      } catch (err) {
        console.error('[public-intake] Error saving item:', err);
        errors.push(`Error on prescription ${i + 1}: ${err.message}`);
      }
    }

    return NextResponse.json({
      success: true,
      savedCount: savedPrescriptions.length,
      savedPrescriptions,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('[public-intake] Global route error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process and save public prescription intake.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    if (!publicIntakeRepo.isReady()) {
      return NextResponse.json({ error: 'Database service is temporarily unavailable.' }, { status: 503 });
    }

    const body = await request.json().catch(() => ({}));
    const { id } = body || {};

    if (!id) {
      return NextResponse.json({ error: 'Missing prescription ID in request.' }, { status: 400 });
    }

    const docRef = publicIntakeRepo.prescriptions().doc(id);
    const snap = await docRef.get();

    if (snap.exists) {
      const data = snap.data();
      const rxNumber = data.prescriptionNumber || data.code;
      await docRef.delete();
      if (rxNumber) {
        try { invalidateRxCache(rxNumber); } catch (_e) { /* non-critical */ }
      }
      try { invalidateRxCache(id); } catch (_e) { /* non-critical */ }
    }

    return NextResponse.json({ success: true, message: 'Prescription cancelled and discarded successfully.' });
  } catch (error) {
    console.error('[public-intake] DELETE error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to cancel and discard prescription.' },
      { status: 500 }
    );
  }
}
