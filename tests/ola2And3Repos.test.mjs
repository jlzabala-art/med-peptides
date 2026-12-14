import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import {
  renderPrescriptionStatusEmail,
  renderB2BQuoteReadyEmail,
} from '../src/emails/renderAtlasEmail.js';
import {
  normalizeFirestoreTimestamp,
  createZodFirestoreConverter,
  canonicalFormResolver,
} from '../src/schemas/firestoreConverters.js';

const ROOT = process.cwd();

test('Ola 2 & 3 modules and Playwright config exist', () => {
  const expectedFiles = [
    'src/hooks/useAtlasTableEngine.js',
    'src/components/diagnostic/ClinicalBiomarkerRangeChart.jsx',
    'playwright.config.mjs',
    'e2e/smoke.spec.mjs',
    'src/components/ui/primitives/GcpMobileSheet.jsx',
    'src/components/ui/primitives/GcpToaster.jsx',
    'src/schemas/firestoreConverters.js',
    'src/lib/env.js',
    'src/hooks/useFirestoreCanonicalQuery.js',
  ];
  for (const rel of expectedFiles) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing file: ${rel}`);
  }
});

test('React Email templates render valid institutional HTML and plain text', async () => {
  const rxEmail = await renderPrescriptionStatusEmail({
    patientName: 'Elena Vance',
    rxCode: 'RX-261299',
    status: 'approved',
    doctorName: 'Dr. M. Laurent',
  });
  assert.ok(rxEmail.html.includes('ATLAS HEALTH SERVICES'));
  assert.ok(rxEmail.html.includes('RX-261299'));
  assert.ok(rxEmail.text.includes('Elena Vance'));

  const b2bEmail = await renderB2BQuoteReadyEmail({
    recipientName: 'Mediluxe Clinic',
    quoteCode: 'QT-88412',
    totalLabel: 'EUR 4,250.00',
  });
  assert.ok(b2bEmail.html.includes('QT-88412'));
  assert.ok(b2bEmail.text.includes('Mediluxe Clinic'));
});

test('createZodFirestoreConverter normalizes timestamps and validates schemas', () => {
  const PatientMini = z.object({
    id: z.string().optional(),
    name: z.string().min(1),
    status: z.enum(['unverified', 'active', 'suspended', 'archived']),
    createdAt: z.string().nullable().optional(),
  });

  const converter = createZodFirestoreConverter(PatientMini, { strictWrite: true });

  const written = converter.toFirestore({ name: 'Carlos', status: 'active' });
  assert.equal(written.name, 'Carlos');
  assert.throws(() => converter.toFirestore({ name: '', status: 'invalid' }));

  const fakeSnap = {
    id: 'pat-99',
    data: () => ({
      name: 'Carlos',
      status: 'active',
      createdAt: { seconds: 1700000000 },
    }),
  };
  const readBack = converter.fromFirestore(fakeSnap);
  assert.equal(readBack.id, 'pat-99');
  assert.ok(readBack.createdAt.startsWith('2023-'));
  assert.equal(normalizeFirestoreTimestamp(null), null);
  assert.equal(typeof canonicalFormResolver(PatientMini), 'function');
});
