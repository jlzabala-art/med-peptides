import { createReference } from '@medplum/core';

const ATLAS_SYSTEM_URL = 'https://www.atlashealth-services.com/fhir';

const RX_STATUS_MAP = Object.freeze({
  draft: 'draft',
  pending: 'on-hold',
  approved: 'active',
  processing: 'active',
  'en tránsito': 'active',
  completed: 'completed',
  cancelled: 'cancelled',
});

/**
 * Converts an Atlas Health patient record into an HL7 FHIR R4 Patient resource.
 */
export function toFhirPatient(atlasPatient = {}) {
  const id = String(atlasPatient.id || atlasPatient.uid || 'unknown-patient');
  const fullName = String(atlasPatient.fullName || atlasPatient.name || '').trim();
  const parts = fullName ? fullName.split(/\s+/) : [];
  const given = parts.length > 1 ? parts.slice(0, -1) : parts;
  const family = parts.length > 1 ? parts[parts.length - 1] : undefined;

  const telecom = [];
  if (atlasPatient.email) {
    telecom.push({ system: 'email', value: String(atlasPatient.email) });
  }
  if (atlasPatient.phone) {
    telecom.push({ system: 'phone', value: String(atlasPatient.phone) });
  }

  return {
    resourceType: 'Patient',
    id,
    identifier: [
      {
        system: `${ATLAS_SYSTEM_URL}/patient-id`,
        value: id,
      },
    ],
    active: atlasPatient.status !== 'archived' && atlasPatient.status !== 'suspended',
    name: fullName
      ? [
          {
            use: 'official',
            text: fullName,
            ...(given.length ? { given } : {}),
            ...(family ? { family } : {}),
          },
        ]
      : undefined,
    telecom: telecom.length ? telecom : undefined,
    gender: ['male', 'female', 'other', 'unknown'].includes(String(atlasPatient.gender || '').toLowerCase())
      ? String(atlasPatient.gender).toLowerCase()
      : undefined,
    birthDate: atlasPatient.birthDate || atlasPatient.dob || undefined,
  };
}

/**
 * Converts an Atlas Health prescription into an HL7 FHIR R4 MedicationRequest resource.
 */
export function toFhirMedicationRequest(atlasRx = {}, patientResource = null) {
  const id = String(atlasRx.code || atlasRx.id || 'unknown-rx');
  const normalizedStatus = String(atlasRx.status || 'active').toLowerCase().trim();
  const status = RX_STATUS_MAP[normalizedStatus] || 'active';

  const subject = patientResource
    ? createReference(patientResource)
    : { reference: `Patient/${atlasRx.patientId || 'unknown-patient'}` };

  const items = Array.isArray(atlasRx.items) && atlasRx.items.length > 0
    ? atlasRx.items
    : [{ name: atlasRx.compoundName || atlasRx.title || 'Compounded Formulation', dosage: atlasRx.posology || '' }];

  const primaryItem = items[0];

  return {
    resourceType: 'MedicationRequest',
    id,
    identifier: [
      {
        system: `${ATLAS_SYSTEM_URL}/rx-code`,
        value: id,
      },
    ],
    status,
    intent: 'order',
    medicationCodeableConcept: {
      text: String(primaryItem.name || primaryItem.productName || 'Compounded Formulation'),
    },
    subject,
    authoredOn: atlasRx.createdAt || atlasRx.authoredOn || undefined,
    requester: atlasRx.doctorName
      ? { display: String(atlasRx.doctorName) }
      : undefined,
    dosageInstruction: items
      .filter((it) => it?.posology || it?.dosage || it?.instructions)
      .map((it) => ({
        text: String(it.posology || it.dosage || it.instructions),
      })),
  };
}

/**
 * Converts a Bloodo DBS biomarker result into an HL7 FHIR R4 Observation resource.
 */
export function toFhirBiomarkerObservation(biomarker = {}, patientResource = null) {
  const id = String(biomarker.id || biomarker.code || 'biomarker-obs');
  const subject = patientResource
    ? createReference(patientResource)
    : { reference: `Patient/${biomarker.patientId || 'unknown-patient'}` };

  const numericVal = Number(biomarker.value);
  const hasNumeric = Number.isFinite(numericVal);

  return {
    resourceType: 'Observation',
    id,
    status: 'final',
    category: [
      {
        coding: [
          {
            system: 'http://terminology.hl7.org/CodeSystem/observation-category',
            code: 'laboratory',
            display: 'Laboratory',
          },
        ],
      },
    ],
    code: {
      text: String(biomarker.name || biomarker.label || 'Biomarker'),
      ...(biomarker.loincCode
        ? {
            coding: [
              {
                system: 'http://loinc.org',
                code: String(biomarker.loincCode),
                display: String(biomarker.name || biomarker.label || 'Biomarker'),
              },
            ],
          }
        : {}),
    },
    subject,
    effectiveDateTime: biomarker.effectiveDateTime || biomarker.collectedAt || undefined,
    ...(hasNumeric
      ? {
          valueQuantity: {
            value: numericVal,
            unit: String(biomarker.unit || ''),
          },
        }
      : {
          valueString: String(biomarker.value ?? ''),
        }),
  };
}

/**
 * Converts a 24Genomics panel summary into an HL7 FHIR R4 DiagnosticReport resource.
 */
export function toFhirGenomicsReport(genomicsReport = {}, patientResource = null) {
  const id = String(genomicsReport.id || genomicsReport.reportCode || 'genomics-report');
  const subject = patientResource
    ? createReference(patientResource)
    : { reference: `Patient/${genomicsReport.patientId || 'unknown-patient'}` };

  return {
    resourceType: 'DiagnosticReport',
    id,
    status: 'final',
    category: [
      {
        coding: [
          {
            system: 'http://terminology.hl7.org/CodeSystem/v2-0074',
            code: 'GE',
            display: 'Genetics',
          },
        ],
      },
    ],
    code: {
      text: String(genomicsReport.panelName || '24Genomics Wellness & Clinical Panel'),
    },
    subject,
    effectiveDateTime: genomicsReport.issuedAt || genomicsReport.createdAt || undefined,
    conclusion: genomicsReport.summary ? String(genomicsReport.summary) : undefined,
  };
}

/**
 * Packages patient, prescriptions, biomarkers, and genomics reports into a
 * valid HL7 FHIR R4 Bundle (type: 'collection').
 */
export function toFhirClinicalBundle({
  patient = null,
  prescriptions = [],
  biomarkers = [],
  genomics = [],
} = {}) {
  const entries = [];
  const fhirPatient = patient ? toFhirPatient(patient) : null;

  if (fhirPatient) {
    entries.push({
      fullUrl: `${ATLAS_SYSTEM_URL}/Patient/${fhirPatient.id}`,
      resource: fhirPatient,
    });
  }

  for (const rx of Array.isArray(prescriptions) ? prescriptions : []) {
    const resource = toFhirMedicationRequest(rx, fhirPatient);
    entries.push({
      fullUrl: `${ATLAS_SYSTEM_URL}/MedicationRequest/${resource.id}`,
      resource,
    });
  }

  for (const bm of Array.isArray(biomarkers) ? biomarkers : []) {
    const resource = toFhirBiomarkerObservation(bm, fhirPatient);
    entries.push({
      fullUrl: `${ATLAS_SYSTEM_URL}/Observation/${resource.id}`,
      resource,
    });
  }

  for (const gen of Array.isArray(genomics) ? genomics : []) {
    const resource = toFhirGenomicsReport(gen, fhirPatient);
    entries.push({
      fullUrl: `${ATLAS_SYSTEM_URL}/DiagnosticReport/${resource.id}`,
      resource,
    });
  }

  return {
    resourceType: 'Bundle',
    type: 'collection',
    timestamp: new Date().toISOString(),
    total: entries.length,
    entry: entries,
  };
}
