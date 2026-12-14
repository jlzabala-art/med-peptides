import test from 'node:test';
import assert from 'node:assert/strict';
import {
  toFhirPatient,
  toFhirMedicationRequest,
  toFhirBiomarkerObservation,
  toFhirGenomicsReport,
  toFhirClinicalBundle,
} from '../src/lib/fhir/atlasFhirMapper.js';

test('toFhirPatient maps Atlas patient into valid FHIR R4 Patient', () => {
  const pt = toFhirPatient({
    id: 'pat-101',
    fullName: 'Elena Vance',
    email: 'elena@example.com',
    gender: 'female',
    status: 'active',
  });
  assert.equal(pt.resourceType, 'Patient');
  assert.equal(pt.id, 'pat-101');
  assert.equal(pt.active, true);
  assert.equal(pt.name[0].family, 'Vance');
  assert.deepEqual(pt.name[0].given, ['Elena']);
});

test('toFhirMedicationRequest maps Atlas Rx statuses into FHIR R4 statuses', () => {
  const pt = toFhirPatient({ id: 'pat-101', fullName: 'Elena Vance' });
  const rx = toFhirMedicationRequest(
    {
      code: 'RX-261201',
      status: 'pending',
      doctorName: 'Dr. M. Laurent',
      items: [{ name: 'BPC-157 5mg', posology: '250 mcg SC daily' }],
    },
    pt
  );
  assert.equal(rx.resourceType, 'MedicationRequest');
  assert.equal(rx.status, 'on-hold');
  assert.equal(rx.intent, 'order');
  assert.equal(rx.subject.reference, 'Patient/pat-101');
  assert.equal(rx.dosageInstruction[0].text, '250 mcg SC daily');
});

test('toFhirClinicalBundle packages Patient, MedicationRequest, Observation, and DiagnosticReport', () => {
  const bundle = toFhirClinicalBundle({
    patient: { id: 'pat-101', fullName: 'Elena Vance' },
    prescriptions: [{ code: 'RX-1', status: 'approved', items: [{ name: 'Semax' }] }],
    biomarkers: [{ id: 'bm-1', name: 'Vitamin D 25-OH', value: 48, unit: 'ng/mL' }],
    genomics: [{ id: 'gen-1', panelName: '24Genomics Health', summary: 'Normal metabolism' }],
  });

  assert.equal(bundle.resourceType, 'Bundle');
  assert.equal(bundle.type, 'collection');
  assert.equal(bundle.total, 4);
  assert.deepEqual(
    bundle.entry.map((e) => e.resource.resourceType),
    ['Patient', 'MedicationRequest', 'Observation', 'DiagnosticReport']
  );

  const obs = toFhirBiomarkerObservation({ id: 'bm-1', name: 'NAD+', value: 32, unit: 'uM' });
  assert.equal(obs.valueQuantity.value, 32);

  const rep = toFhirGenomicsReport({ id: 'gen-1', panelName: '24Genomics Sport' });
  assert.equal(rep.resourceType, 'DiagnosticReport');
});
