/**
 * assignmentService.js
 * ─────────────────────────────────────────────────────────────────────────────
 * B2B Portal — Phase 2: Assignment Engine
 *
 * Manages doctor-patient relationships stored in the Firestore
 * `doctor_patient_relationships` collection via `assignmentRepository`.
 */

import {
  syncUserRelationshipArrays,
  addRelationshipDoc,
  getRelationshipDoc,
  updateRelationshipDoc,
  findActiveRelationship,
  listRelationshipsForPatient,
  listRelationshipsForDoctor,
  listActivePatientIdsForDoctor,
  listActiveDoctorIdsForPatient,
  listAllRelationshipsBounded,
  findUserByEmailForInvite,
  hasDuplicateInviteOrRelationship,
} from '@/repositories/assignmentRepository';
import { createRelationshipAction, updateRelationshipStatusAction } from '../actions/physiciansActions';

function now() {
  return new Date().toISOString();
}

export async function createRelationship({
  patientId,
  doctorId,
  initiatedBy,
  initiatedByRole,
  notes = '',
  status = 'pending',
}) {
  try {
    const res = await createRelationshipAction({ patientId, doctorId, initiatedBy, initiatedByRole, notes, status });
    if (res?.success) return res.id;
    throw new Error(res?.error || 'createRelationshipAction failed');
  } catch (err) {
    console.warn('[assignmentService] Server action fallback, applying client write:', err.message);
    if (!patientId || !doctorId || !initiatedBy || !initiatedByRole) {
      throw new Error('[assignmentService] Missing required fields for createRelationship.');
    }

    const existing = await findActiveRelationship(patientId, doctorId);
    if (existing) {
      throw new Error('[assignmentService] A relationship between this patient and doctor already exists.');
    }

    const id = await addRelationshipDoc({
      patientId,
      doctorId,
      status,
      initiatedBy,
      initiatedByRole,
      notes,
      createdAt: now(),
      updatedAt: now(),
      activatedAt: null,
    });

    if (status === 'active') {
      await syncUserRelationshipArrays(patientId, doctorId);
    }

    return id;
  }
}

export async function updateRelationshipStatus(relId, newStatus, notes) {
  try {
    const res = await updateRelationshipStatusAction({ relId, newStatus, notes });
    if (res?.success) return;
    throw new Error(res?.error || 'updateRelationshipStatusAction failed');
  } catch (err) {
    console.warn('[assignmentService] Server action fallback, applying client update:', err.message);
    const data = await getRelationshipDoc(relId);
    if (!data) throw new Error(`[assignmentService] Relationship ${relId} not found.`);

    const update = {
      status: newStatus,
      updatedAt: now(),
    };

    if (notes !== undefined) update.notes = notes;
    if (newStatus === 'active' && !data.activatedAt) {
      update.activatedAt = now();
      await syncUserRelationshipArrays(data.patientId, data.doctorId);
    }

    await updateRelationshipDoc(relId, update);
  }
}

export async function getActiveRelationship(patientId, doctorId) {
  return findActiveRelationship(patientId, doctorId);
}

export async function getRelationshipsForPatient(patientId) {
  return listRelationshipsForPatient(patientId);
}

export async function getRelationshipsForDoctor(doctorId) {
  return listRelationshipsForDoctor(doctorId);
}

export async function getActivePatientIds(doctorId) {
  return listActivePatientIdsForDoctor(doctorId);
}

export async function getActiveDoctorIds(patientId) {
  return listActiveDoctorIdsForPatient(patientId);
}

export async function getAllRelationships(maxCount = 200) {
  return listAllRelationshipsBounded(maxCount);
}

export async function invitePatientByEmail(doctorId, email, notes = '') {
  const cleanEmail = email.trim().toLowerCase();
  if (!doctorId || !cleanEmail) {
    throw new Error('[assignmentService] Missing required doctorId or email.');
  }

  const userData = await findUserByEmailForInvite(cleanEmail);
  let patientId = '';
  if (userData) {
    if (userData.role === 'doctor' || userData.role === 'admin') {
      throw new Error('You cannot invite another Doctor or Admin as a patient.');
    }
    patientId = userData.id;
  }

  const exists = await hasDuplicateInviteOrRelationship({ doctorId, patientId, cleanEmail });
  if (exists) {
    throw new Error('A pending or active relationship already exists with this patient.');
  }

  const id = await addRelationshipDoc({
    patientId,
    patientEmail: cleanEmail,
    doctorId,
    status: 'pending',
    initiatedBy: doctorId,
    initiatedByRole: 'doctor',
    notes,
    createdAt: now(),
    updatedAt: now(),
    activatedAt: null,
  });
  return { id, patientExisted: !!patientId };
}
