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

test('Ola 1-3 integrations are wired into production routes and UI primitives', () => {
  const quotesRoute = fs.readFileSync(path.join(ROOT, 'src/app/api/quotes/create/route.js'), 'utf8');
  assert.ok(quotesRoute.includes('renderB2BQuoteReadyEmail'));

  const refillRoute = fs.readFileSync(path.join(ROOT, 'src/app/api/prescriptions/[code]/request-refill/route.js'), 'utf8');
  assert.ok(refillRoute.includes('renderPrescriptionStatusEmail'));

  const labClient = fs.readFileSync(path.join(ROOT, 'src/app/lab/[code]/PublicLabResultClient.jsx'), 'utf8');
  assert.ok(labClient.includes('ClinicalBiomarkerRangeChart'));

  const blogPost = fs.readFileSync(path.join(ROOT, 'src/templates/BlogPostPage.jsx'), 'utf8');
  assert.ok(!blogPost.includes("from '@/components/blog/AtlasMdxRenderer'"));
  assert.ok(blogPost.includes("case 'peptide_structure':"));
  assert.ok(blogPost.includes("case 'biomarker_chart':"));

  const blogSlugPage = fs.readFileSync(path.join(ROOT, 'src/app/blog/[slug]/page.jsx'), 'utf8');
  assert.ok(blogSlugPage.includes('AtlasMdxRenderer'));

  const filtersDrawer = fs.readFileSync(path.join(ROOT, 'src/components/ui/UnifiedFiltersDrawer.jsx'), 'utf8');
  assert.ok(filtersDrawer.includes('GcpMobileSheet'));

  const tooltipWrapper = fs.readFileSync(path.join(ROOT, 'src/components/ui/TooltipWrapper.jsx'), 'utf8');
  assert.ok(tooltipWrapper.includes('GcpTooltip'));

  const notifSvc = fs.readFileSync(path.join(ROOT, 'src/services/NotificationService.jsx'), 'utf8');
  assert.ok(notifSvc.includes("from 'sonner'"));

  const pdfIndexSrc = fs.readFileSync(path.join(ROOT, 'src/pdf/index.js'), 'utf8');
  assert.ok(pdfIndexSrc.includes('AtlasGenericReportDocument'));
  assert.ok(pdfIndexSrc.includes('AtlasGeneticConsentDocument'));
  assert.ok(pdfIndexSrc.includes('buildPdfmeLabelTemplate'));
  assert.ok(pdfIndexSrc.includes('renderPdfmeLabelBlob'));

  for (const formRel of [
    'src/components/shared/PublicInstitutionalInquiryDrawer.jsx',
    'src/components/admin/UserFormDrawer.jsx',
    'src/templates/Checkout.jsx',
  ]) {
    const formSrc = fs.readFileSync(path.join(ROOT, formRel), 'utf8');
    assert.ok(formSrc.includes('canonicalFormResolver'), `${formRel} missing canonicalFormResolver`);
  }

  const adminMkt = fs.readFileSync(path.join(ROOT, 'src/components/admin/AdminMarketingTab.jsx'), 'utf8');
  assert.ok(adminMkt.includes('AtlasBlogEditor'));
  assert.ok(adminMkt.includes('setDocByPath'));

  const rxPreview = fs.readFileSync(path.join(ROOT, 'src/components/prescription/preview/PrescriptionPreview.jsx'), 'utf8');
  assert.ok(rxPreview.includes('/api/fhir/export'));

  const smokeSpec = fs.readFileSync(path.join(ROOT, 'e2e/smoke.spec.mjs'), 'utf8');
  assert.ok(smokeSpec.includes('#public-unified-footer'));
  assert.ok(smokeSpec.includes('pageerror'));

  const panelShell = fs.readFileSync(path.join(ROOT, 'src/components/shell/PanelShell.jsx'), 'utf8');
  assert.ok(panelShell.includes('GcpCommandPalette'));

  const otpRoute = fs.readFileSync(path.join(ROOT, 'src/app/api/payables/[token]/otp/route.js'), 'utf8');
  assert.ok(otpRoute.includes('renderPayablesOtpEmail'));

  const toastAdapter = fs.readFileSync(path.join(ROOT, 'src/lib/toast.js'), 'utf8');
  assert.ok(toastAdapter.includes("from 'sonner'"));
});

test('pdfmeLabelRenderer builds exact-millimeter label template with QR schema', async () => {
  const { buildPdfmeLabelTemplate } = await import('../src/pdf/pdfmeLabelRenderer.js');
  const tpl = buildPdfmeLabelTemplate({ widthMm: 75, heightMm: 45, paddingMm: 3 });
  assert.equal(tpl.basePdf.width, 75);
  assert.equal(tpl.basePdf.height, 45);
  assert.deepEqual(tpl.basePdf.padding, [3, 3, 3, 3]);
  const schemaNames = tpl.schemas[0].map((s) => s.name);
  assert.ok(schemaNames.includes('title'));
  assert.ok(schemaNames.includes('qr'));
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

test('normalizeReadTimeMinutes normalizes strings, numbers, and fallback text', async () => {
  const { normalizeReadTimeMinutes } = await import('../src/lib/blog/mdxClinicalUtils.js');
  assert.equal(normalizeReadTimeMinutes('6 min read'), 6);
  assert.equal(normalizeReadTimeMinutes(8), 8);
  assert.equal(normalizeReadTimeMinutes(undefined, 'word '.repeat(450)), 3);
});
