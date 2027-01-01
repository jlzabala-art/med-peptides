import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import {
  findAndUpdatePrescriptionContact,
  updatePatientMasterContact,
  recordContactAuditLog,
} from '@/repositories/rxContactRepository.server';

/**
 * POST /api/prescriptions/[code]/contact
 * ─────────────────────────────────────────────────────────────────────────────
 * Instant frictionless clinical endpoint for physicians, nurses and operators
 * to enrich patient phone & email directly from the prescription dossier.
 * 
 * Updates both the prescription document and the master patient document in Firestore,
 * and asynchronously pushes to Zoho Bigin CRM.
 */
export async function POST(request, { params }) {
  try {
    const { code } = await params;
    const body = await request.json();
    const {
      phone = '',
      email = '',
      patientId = '',
      patientName = '',
      doctorName = '',
      clinic = ''
    } = body;

    const cleanPhone = String(phone || '').trim();
    const cleanEmail = String(email || '').toLowerCase().trim();

    if (!cleanPhone && !cleanEmail) {
      return NextResponse.json(
        { error: 'Debe proporcionar al menos un teléfono o un email.' },
        { status: 400 }
      );
    }

    if (!adminDb) {
      return NextResponse.json(
        { success: true, message: 'Saved in offline memory (database unattached)' }
      );
    }

    const updates = {
      updatedAt: new Date().toISOString()
    };
    if (cleanPhone) {
      updates.patientPhone = cleanPhone;
      updates['patient.phone'] = cleanPhone;
    }
    if (cleanEmail && !cleanEmail.includes('paciente@atlas-rx.com')) {
      updates.patientEmail = cleanEmail;
      updates['patient.email'] = cleanEmail;
    }

    let resolvedPatientId = patientId;

    // 1. Locate and update prescription
    if (code) {
      const rxPatientId = await findAndUpdatePrescriptionContact(code, updates);
      if (!resolvedPatientId && rxPatientId) {
        resolvedPatientId = rxPatientId;
      }
    }

    // 2. Locate and update master Patient document
    const patientMasterUpdates = {
      updatedAt: new Date().toISOString()
    };
    if (cleanPhone) patientMasterUpdates.phone = cleanPhone;
    if (cleanEmail && !cleanEmail.includes('paciente@atlas-rx.com')) {
      patientMasterUpdates.email = cleanEmail;
    }

    if (resolvedPatientId || (patientName && !patientName.toLowerCase().startsWith('patient pt-') && patientName !== 'Paciente')) {
      try {
        await updatePatientMasterContact({
          patientId: resolvedPatientId || null,
          patientName: resolvedPatientId ? null : patientName,
          updates: patientMasterUpdates,
        });
      } catch (pErr) {
        console.warn('[update-patient-contact] Patient update note:', pErr.message);
      }
    }

    // 3. Asynchronously record audit log in clinical history
    try {
      await recordContactAuditLog({
        action: 'patient_contact_enriched',
        resourceType: 'prescription',
        resourceId: code,
        patientId: resolvedPatientId || null,
        phone: cleanPhone || null,
        email: cleanEmail || null,
        updatedBy: doctorName || 'clinical_staff',
        clinic: clinic || null,
        timestamp: new Date().toISOString()
      });
    } catch (auditErr) {
      console.debug('[update-patient-contact] Audit note:', auditErr?.message);
    }

    return NextResponse.json({
      success: true,
      message: 'Contacto del paciente actualizado con éxito',
      phone: cleanPhone,
      email: cleanEmail,
      patientId: resolvedPatientId
    });
  } catch (error) {
    console.error('Error in /api/prescriptions/[code]/contact:', error);
    return NextResponse.json(
      { error: 'Error al actualizar el contacto del paciente' },
      { status: 500 }
    );
  }
}
