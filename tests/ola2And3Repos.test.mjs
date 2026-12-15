import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import {
  renderPrescriptionStatusEmail,
  renderB2BQuoteReadyEmail,
  renderWelcomeUserEmail,
  renderAdminNewUserAlertEmail,
  renderClientConfirmationEmail,
  renderOrderNotificationEmail,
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

  const welcomeEmail = await renderWelcomeUserEmail({
    firstName: 'Dr. Sofia',
  });
  assert.ok(welcomeEmail.html.includes('ATLAS HEALTH SERVICES'));
  assert.ok(welcomeEmail.html.includes('Dr. Sofia'));
  assert.ok(welcomeEmail.text.includes('Dr. Sofia'));

  const adminAlert = await renderAdminNewUserAlertEmail({
    fullName: 'Dr. Marco Rossi',
    roleBadge: 'DOCTOR',
  });
  assert.ok(adminAlert.html.includes('Dr. Marco Rossi'));
  assert.ok(adminAlert.text.includes('DOCTOR'));

  const clientConf = await renderClientConfirmationEmail({
    orderId: 'ORD-7712',
    customerName: 'Apex Clinic',
    totalLabel: '€1,250.00',
  });
  assert.ok(clientConf.html.includes('ORD-7712'));
  assert.ok(clientConf.text.includes('Apex Clinic'));

  const orderNotif = await renderOrderNotificationEmail({
    orderId: 'ORD-7712',
    statusLabel: 'Processing',
    totalLabel: '€1,250.00',
  });
  assert.ok(orderNotif.html.includes('ORD-7712'));
  assert.ok(orderNotif.text.includes('Processing'));
});

test('AtlasPdfKit and pdf index export newly migrated declarative PDF documents', () => {
  const pdfIndexSrc = fs.readFileSync(path.join(ROOT, 'src/pdf/index.js'), 'utf8');
  const pdfKitSrc = fs.readFileSync(path.join(ROOT, 'src/pdf/AtlasPdfKit.jsx'), 'utf8');
  for (const sym of [
    'AtlasPackingListDocument',
    'AtlasCustomsPackDocument',
    'AtlasPriceScheduleDocument',
    'AtlasDoctorProtocolDocument',
    'AtlasPatientWelcomeDocument',
    'renderReactPdfBlob',
  ]) {
    assert.ok(pdfIndexSrc.includes(sym), `src/pdf/index.js missing ${sym}`);
  }
  for (const sym of [
    'export function AtlasPackingListDocument',
    'export function AtlasCustomsPackDocument',
    'export function AtlasPriceScheduleDocument',
    'export function AtlasDoctorProtocolDocument',
    'export function AtlasPatientWelcomeDocument',
  ]) {
    assert.ok(pdfKitSrc.includes(sym), `src/pdf/AtlasPdfKit.jsx missing ${sym}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'src/repositories/uiDataRepository.js')));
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
