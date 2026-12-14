import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  slugifyPatientId,
  isValidPatientName,
  resolveOrCreateCanonicalPatient,
} from '../src/lib/patients/resolveCanonicalPatient.server.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function createMockDb(seed = { patients: {}, users: {} }) {
  const store = {
    patients: { ...(seed.patients || {}) },
    users: { ...(seed.users || {}) },
  };
  return {
    store,
    collection(colName) {
      const col = store[colName] || (store[colName] = {});
      return {
        doc(id) {
          return {
            async get() {
              const data = col[id];
              return { exists: Boolean(data), id, data: () => data };
            },
            async set(payload, opts = {}) {
              col[id] = opts.merge ? { ...(col[id] || {}), ...payload } : payload;
            },
          };
        },
        where(field, _op, val) {
          return {
            limit() {
              return {
                async get() {
                  const hits = Object.entries(col)
                    .filter(([, data]) => data?.[field] === val)
                    .map(([id, data]) => ({ id, data: () => data }));
                  return { empty: hits.length === 0, docs: hits };
                },
              };
            },
          };
        },
      };
    },
  };
}

test('slugifyPatientId and isValidPatientName normalize names safely', () => {
  assert.equal(slugifyPatientId('Mila Mortada'), 'patient-mila-mortada');
  assert.equal(slugifyPatientId('José García'), 'patient-jose-garcia');
  assert.equal(isValidPatientName('Mila Mortada'), true);
  assert.equal(isValidPatientName('Unknown Patient'), false);
  assert.equal(isValidPatientName('Sin Paciente'), false);
  assert.equal(isValidPatientName(''), false);
});

test('resolveOrCreateCanonicalPatient resolves by existing ID, email, name, or creates new canonical doc', async () => {
  const db = createMockDb({
    patients: {
      'patient-mila-mortada': { id: 'patient-mila-mortada', name: 'Mila Mortada', email: 'mila@example.com' },
    },
    users: {
      pat_tena_brown: { name: 'Tena Brown', email: 'tena@example.com', role: 'patient' },
    },
  });

  // 1. Existing users ID
  const byId = await resolveOrCreateCanonicalPatient(db, { patientId: 'pat_tena_brown', patientName: 'Tena Brown' });
  assert.equal(byId.patientId, 'pat_tena_brown');
  assert.equal(byId.matchedBy, 'id');
  assert.equal(byId.needsPatientAssignment, false);

  // 2. Existing patients email
  const byEmail = await resolveOrCreateCanonicalPatient(db, { patientEmail: 'MILA@example.com', patientName: 'Mila' });
  assert.equal(byEmail.patientId, 'patient-mila-mortada');
  assert.equal(byEmail.matchedBy, 'email');

  // 3. New named patient never returns null patientId
  const created = await resolveOrCreateCanonicalPatient(db, {
    patientName: 'Tausifuzzaman Khaleequzza',
    doctorName: 'Dr. Sezgin Cagatay',
  });
  assert.equal(created.patientId, 'patient-tausifuzzaman-khaleequzza');
  assert.equal(created.matchedBy, 'created');
  assert.equal(created.needsPatientAssignment, false);
  assert.equal(db.store.patients['patient-tausifuzzaman-khaleequzza'].name, 'Tausifuzzaman Khaleequzza');

  // 4. Unnamed patient marks needsPatientAssignment
  const unresolved = await resolveOrCreateCanonicalPatient(db, { patientName: 'Unknown Patient' });
  assert.equal(unresolved.patientId, null);
  assert.equal(unresolved.needsPatientAssignment, true);
});

test('assign-patient route uses withApiHandler without destructuring request & writers use resolver', () => {
  const assignSrc = readFileSync(path.join(root, 'src/app/api/prescriptions/assign-patient/route.js'), 'utf8');
  assert.match(assignSrc, /withApiHandler\(/);
  assert.ok(!/async\s*\(\s*\{[^}]*\brequest\b[^}]*\}\s*\)/.test(assignSrc));

  const intakeSrc = readFileSync(path.join(root, 'src/app/api/prescriptions/public-intake/route.js'), 'utf8');
  const compSrc = readFileSync(path.join(root, 'src/app/api/prescriptions/create-compounded/route.js'), 'utf8');
  assert.match(intakeSrc, /resolveOrCreateCanonicalPatient/);
  assert.match(compSrc, /resolveOrCreateCanonicalPatient/);
});
