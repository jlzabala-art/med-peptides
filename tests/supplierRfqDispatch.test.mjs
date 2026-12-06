import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { _internals } = require('../functions/src/http/supplier_rfq_dispatch.js');
const {
  isDeliverableEmail,
  resolveSupplierPrimaryEmail,
  resolveSupplierContactName,
  resolveSupplierLanguage,
  buildDeterministicDraft,
} = _internals;
import { normalizeSupplierRecord, recommendSuppliersForItems } from '../src/utils/supplierRfqHelpers.js';

test('normalizeSupplierRecord and recommendSuppliersForItems prioritize EU pharma wholesalers for hospital injectables', () => {
  const ilapo = normalizeSupplierRecord('supplier-ilapo-germany', {
    companyName: 'ilapo — Internationale Ludwigs-Arzneimittel GmbH & Co. KG',
    email: 'info@ilapo.de',
    country: 'Germany',
    type: 'PHARMA_WHOLESALER_EU',
    category: 'Pharmaceutical Wholesale & Import/Export (§73.3 AMG)',
    customerReferenceCode: '66796',
  });
  const runge = normalizeSupplierRecord('supplier-runge-pharma', {
    companyName: 'Runge Pharma GmbH & Co. KG',
    email: 'info@rungepharma.de',
    country: 'Germany',
    type: 'Pharmaceutical Wholesaler',
    category: 'International Pharmaceutical Distributor',
  });
  const pharmamedic = normalizeSupplierRecord('supplier-pharmamedic', {
    companyName: 'PHARMAMEDIC EXPORT, S.L.',
    email: 'admin@pharmaspain.net',
    country: 'Spain',
    type: 'distributor',
  });
  const jymed = normalizeSupplierRecord('jymed-peptide', {
    companyName: 'JYMed Peptide',
    email: 'sales@jymedtech.com',
    country: 'China',
    type: 'peptide_api',
  });

  const lorenzoItems = [
    { name: 'Ephedrine 50 mg', unit: 'Ampoule', quantity: 20 },
    { name: 'Cisatracurium 20 mg', unit: 'Ampoule', quantity: 50, coldChain: true },
    { name: 'Perfalgan (Paracetamol 1 g)', unit: 'IV Infusion', quantity: 100 },
  ];

  const { recommendedIds } = recommendSuppliersForItems(lorenzoItems, [ilapo, runge, pharmamedic, jymed]);
  assert.ok(recommendedIds.includes('supplier-ilapo-germany'));
  assert.ok(recommendedIds.includes('supplier-runge-pharma'));
  assert.ok(!recommendedIds.includes('supplier-pharmamedic'));
  assert.ok(!recommendedIds.includes('jymed-peptide'));
});

test('isDeliverableEmail rejects test/synthetic domains and accepts valid emails', () => {
  assert.equal(isDeliverableEmail('info@ilapo.de'), true);
  assert.equal(isDeliverableEmail('jose@mediluxeme.com'), true);
  assert.equal(isDeliverableEmail('admin@regenpept.test'), false);
  assert.equal(isDeliverableEmail('foo@example.com'), false);
  assert.equal(isDeliverableEmail('not-an-email'), false);
  assert.equal(isDeliverableEmail(''), false);
});

test('resolveSupplierPrimaryEmail & resolveSupplierContactName extract nested contacts', () => {
  const ilapo = {
    companyName: 'ilapo — Internationale Ludwigs-Arzneimittel GmbH & Co. KG',
    email: 'info@ilapo.de',
    contacts: [{ name: 'Jan-Luca Bade', email: 'info@ilapo.de', isPrimary: true }],
  };
  assert.equal(resolveSupplierPrimaryEmail(ilapo), 'info@ilapo.de');
  assert.equal(resolveSupplierContactName(ilapo), 'Jan-Luca Bade');

  const fallbackSup = {
    contact_email: 'export@supplier.es',
    contact_name: 'Carlos',
  };
  assert.equal(resolveSupplierPrimaryEmail(fallbackSup), 'export@supplier.es');
  assert.equal(resolveSupplierContactName(fallbackSup), 'Carlos');
});

test('resolveSupplierLanguage picks es for Spain and en for Germany', () => {
  assert.equal(resolveSupplierLanguage({ country: 'Spain' }), 'es');
  assert.equal(resolveSupplierLanguage({ country: 'Germany' }), 'en');
  assert.equal(resolveSupplierLanguage({ country: 'Germany' }, 'es'), 'es');
});

test('buildDeterministicDraft includes customer ref, cold chain warning, and portal URL', () => {
  const draft = buildDeterministicDraft({
    supplier: {
      companyName: 'ilapo — Internationale Ludwigs-Arzneimittel GmbH & Co. KG',
      country: 'Germany',
      customerReferenceCode: '66796',
      contacts: [{ name: 'Jan-Luca Bade', email: 'info@ilapo.de' }],
      commercialTerms: { incoterm: 'FCA Munich', currency: 'EUR' },
    },
    items: [
      { name: 'Ephedrine 50 mg', strength: '50 mg', unit: 'Ampoule', quantity: 20, coldChain: false },
      { name: 'Cisatracurium 20 mg', strength: '20 mg', unit: 'Ampoule', quantity: 50, coldChain: true },
    ],
    deliveryDestination: 'Madrid, Spain (EU)',
    customInstructions: 'Quote pack sizes.',
    prfqId: 'PRFQ-ABC123',
    publicUrl: 'https://www.atlashealth-services.com/rfq/rfq_test_123',
  });

  assert.equal(draft.language, 'en');
  assert.match(draft.subject, /PRFQ-ABC123/);
  assert.match(draft.subject, /66796/);
  assert.match(draft.textBody, /Dear Jan-Luca Bade/);
  assert.match(draft.textBody, /Cold Chain 2–8 °C/);
  assert.match(draft.htmlBody, /https:\/\/www\.atlashealth-services\.com\/rfq\/rfq_test_123/);
  assert.match(draft.htmlBody, /jose@mediluxeme\.com/);
});
