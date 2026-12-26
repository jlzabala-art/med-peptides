import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
} from '@react-pdf/renderer';

export const atlasPdfStyles = StyleSheet.create({
  page: {
    paddingTop: 56,
    paddingBottom: 48,
    paddingHorizontal: 38,
    fontFamily: 'Helvetica',
    fontSize: 9.5,
    color: '#202124',
    backgroundColor: '#ffffff',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 30,
    backgroundColor: '#003666',
    paddingHorizontal: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBarBrand: {
    color: '#ffffff',
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    letterSpacing: 0.8,
  },
  topBarMeta: {
    color: '#cbd5e1',
    fontSize: 7.5,
    fontFamily: 'Helvetica',
  },
  headerBlock: {
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#dadce0',
  },
  eyebrow: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#1a73e8',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  title: {
    fontSize: 17,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    lineHeight: 1.25,
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 10,
    color: '#5f6368',
    lineHeight: 1.45,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  badge: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: '#1d4ed8',
  },
  section: {
    marginBottom: 12,
  },
  sectionHeading: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: '#003666',
    marginBottom: 5,
    paddingBottom: 3,
    borderBottomWidth: 0.75,
    borderBottomColor: '#e2e8f0',
  },
  paragraph: {
    fontSize: 9.5,
    lineHeight: 1.5,
    color: '#334155',
    marginBottom: 6,
  },
  callout: {
    backgroundColor: '#f8fafc',
    borderLeftWidth: 3,
    borderLeftColor: '#1a73e8',
    borderTopWidth: 0.75,
    borderRightWidth: 0.75,
    borderBottomWidth: 0.75,
    borderColor: '#dadce0',
    borderRadius: 4,
    padding: 10,
    marginBottom: 12,
  },
  calloutTitle: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: '#003666',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 5,
  },
  bulletRow: {
    flexDirection: 'row',
    marginBottom: 3.5,
    paddingRight: 8,
  },
  bulletDot: {
    width: 10,
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#1a73e8',
  },
  bulletText: {
    flex: 1,
    fontSize: 9,
    lineHeight: 1.4,
    color: '#202124',
  },
  table: {
    borderWidth: 0.75,
    borderColor: '#dadce0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f1f3f4',
    borderBottomWidth: 0.75,
    borderBottomColor: '#dadce0',
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  tableHeaderCell: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#202124',
    paddingRight: 8,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: '#e2e8f0',
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  tableRowAlt: {
    backgroundColor: '#f8f9fa',
  },
  tableCell: {
    fontSize: 8,
    color: '#334155',
    lineHeight: 1.38,
    paddingRight: 8,
  },
  footer: {
    position: 'absolute',
    bottom: 16,
    left: 38,
    right: 38,
    paddingTop: 6,
    borderTopWidth: 0.75,
    borderTopColor: '#dadce0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 7.5,
    color: '#64748b',
  },
});

export function AtlasPdfBadge({ label }) {
  if (!label) return null;
  return <Text style={atlasPdfStyles.badge}>{label}</Text>;
}

export function AtlasPdfHeader({
  eyebrow,
  title,
  subtitle,
  badges = [],
}) {
  return (
    <View style={atlasPdfStyles.headerBlock}>
      {eyebrow ? <Text style={atlasPdfStyles.eyebrow}>{eyebrow}</Text> : null}
      {title ? <Text style={atlasPdfStyles.title}>{title}</Text> : null}
      {subtitle ? <Text style={atlasPdfStyles.subtitle}>{subtitle}</Text> : null}
      {badges.length > 0 ? (
        <View style={atlasPdfStyles.badgeRow}>
          {badges.filter(Boolean).map((badge, idx) => (
            <AtlasPdfBadge key={idx} label={badge} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function AtlasPdfCallout({ title = 'Key Takeaways', items = [] }) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <View style={atlasPdfStyles.callout} wrap={false}>
      <Text style={atlasPdfStyles.calloutTitle}>{title}</Text>
      {items.map((item, idx) => (
        <View key={idx} style={atlasPdfStyles.bulletRow}>
          <Text style={atlasPdfStyles.bulletDot}>•</Text>
          <Text style={atlasPdfStyles.bulletText}>{String(item)}</Text>
        </View>
      ))}
    </View>
  );
}

export function AtlasPdfSection({ title, children, wrap = true }) {
  return (
    <View style={atlasPdfStyles.section} wrap={wrap}>
      {title ? <Text style={atlasPdfStyles.sectionHeading}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function AtlasPdfTable({ columns = [], rows = [] }) {
  if (!columns.length) return null;
  return (
    <View style={atlasPdfStyles.table}>
      <View style={atlasPdfStyles.tableHeader} fixed>
        {columns.map((col) => (
          <Text
            key={col.key}
            style={[atlasPdfStyles.tableHeaderCell, { flex: col.flex ?? 1 }]}
          >
            {col.label}
          </Text>
        ))}
      </View>
      {rows.map((row, rIdx) => (
        <View
          key={rIdx}
          style={[atlasPdfStyles.tableRow, rIdx % 2 === 1 && atlasPdfStyles.tableRowAlt]}
          wrap={false}
        >
          {columns.map((col) => (
            <Text
              key={col.key}
              style={[atlasPdfStyles.tableCell, { flex: col.flex ?? 1 }]}
            >
              {row?.[col.key] ?? '—'}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

export function AtlasPdfDocument({
  title = 'Atlas Health Services Document',
  brandHeader = 'ATLAS HEALTH SERVICES  ·  CLINICAL INTELLIGENCE',
  documentCode = '',
  footerLeft = 'https://www.atlashealth-services.com  ·  Institutional Clinical Reference',
  children,
}) {
  return (
    <Document title={title} author="Atlas Health Services">
      <Page size="A4" style={atlasPdfStyles.page}>
        <View style={atlasPdfStyles.topBar} fixed>
          <Text style={atlasPdfStyles.topBarBrand}>{brandHeader}</Text>
          {documentCode ? (
            <Text style={atlasPdfStyles.topBarMeta}>{documentCode}</Text>
          ) : null}
        </View>

        {children}

        <View style={atlasPdfStyles.footer} fixed>
          <Text style={atlasPdfStyles.footerText}>{footerLeft}</Text>
          <Text
            style={atlasPdfStyles.footerText}
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );
}

/**
 * Declarative Clinical Brief Document (used by exportBlogBriefPdf & /api/pdf/clinical-brief)
 */
export function AtlasClinicalBriefDocument({
  title = 'Clinical Brief',
  category = 'Clinical Research',
  publishDate = '',
  excerpt = '',
  takeaways = [],
  body = [],
  documentCode = '',
}) {
  const dateLabel = publishDate ? new Date(publishDate).toLocaleDateString('en-US') : '';
  const eyebrow = `${String(category).toUpperCase()}${dateLabel ? `  ·  ${dateLabel}` : ''}`;

  return (
    <AtlasPdfDocument
      title={title}
      brandHeader="ATLAS HEALTH SERVICES  ·  CLINICAL JOURNAL"
      documentCode={documentCode}
    >
      <AtlasPdfHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={excerpt}
        badges={['Evidence-Based Brief', 'Atlas Clinical Advisory']}
      />

      <AtlasPdfCallout title="Key Clinical Takeaways" items={takeaways} />

      <View>
        {(Array.isArray(body) ? body : []).map((block, idx) => {
          if (!block) return null;
          if (block.type === 'heading' && block.content) {
            return (
              <Text key={idx} style={atlasPdfStyles.sectionHeading}>
                {String(block.content)}
              </Text>
            );
          }
          if (block.type === 'paragraph' && block.content) {
            return (
              <Text key={idx} style={atlasPdfStyles.paragraph}>
                {String(block.content)}
              </Text>
            );
          }
          if (block.type === 'list' && Array.isArray(block.items)) {
            return (
              <View key={idx} style={{ marginBottom: 6 }}>
                {block.items.map((li, lIdx) => (
                  <View key={lIdx} style={atlasPdfStyles.bulletRow}>
                    <Text style={atlasPdfStyles.bulletDot}>•</Text>
                    <Text style={atlasPdfStyles.bulletText}>{String(li)}</Text>
                  </View>
                ))}
              </View>
            );
          }
          return null;
        })}
      </View>
    </AtlasPdfDocument>
  );
}

/**
 * Declarative Order Confirmation / Invoice Document
 */
export function AtlasInvoiceDocument({
  orderId = '',
  customer = {},
  items = [],
  subtotal = 0,
  shippingLabel = 'Standard',
  shippingCost = 0,
  total = 0,
  paymentMethod = 'Credit Card',
  dateLabel = '',
}) {
  const columns = [
    { key: 'product', label: 'Product', flex: 3 },
    { key: 'qty', label: 'Qty.', flex: 0.7 },
    { key: 'unitPrice', label: 'Unit Price', flex: 1 },
    { key: 'lineTotal', label: 'Total', flex: 1 },
  ];

  const rows = (Array.isArray(items) ? items : []).map((it) => ({
    product: `${it.namePart || it.name || 'Item'}${it.dosagePart ? ` (${it.dosagePart})` : ''}`,
    qty: String(it.qty ?? 1),
    unitPrice: `$${Number(it.unitPrice || 0).toFixed(2)}`,
    lineTotal: `$${Number(it.lineTotal || 0).toFixed(2)}`,
  }));

  return (
    <AtlasPdfDocument
      title={`Order Confirmation ${orderId}`}
      brandHeader="ATLAS HEALTH SERVICES  ·  ORDER CONFIRMATION"
      documentCode={orderId ? `ORDER ${orderId}` : ''}
    >
      <AtlasPdfHeader
        eyebrow={`ORDER CONFIRMATION${dateLabel ? `  ·  ${dateLabel}` : ''}`}
        title={`Order #${orderId || 'CONFIRMATION'}`}
        subtitle={`${customer.firstName || ''} ${customer.lastName || ''}`.trim() || 'Institutional Customer'}
        badges={[paymentMethod, shippingLabel]}
      />

      <AtlasPdfSection title="Customer Information" wrap={false}>
        <Text style={atlasPdfStyles.paragraph}>
          {`Email: ${customer.email || '—'}  ·  Phone: ${customer.phone || '—'}`}
          {customer.clinic ? `  ·  Institution: ${customer.clinic}` : ''}
          {customer.country?.value ? `  ·  Country: ${customer.country.value}` : ''}
        </Text>
      </AtlasPdfSection>

      <AtlasPdfSection title="Order Summary">
        <AtlasPdfTable columns={columns} rows={rows} />
      </AtlasPdfSection>

      <AtlasPdfCallout
        title="Totals"
        items={[
          `Subtotal: $${Number(subtotal || 0).toFixed(2)}`,
          `Shipping (${shippingLabel}): $${Number(shippingCost || 0).toFixed(2)}`,
          `Total: $${Number(total || 0).toFixed(2)}`,
          '*Final price subject to professional review and approval.',
        ]}
      />
    </AtlasPdfDocument>
  );
}

/**
 * Declarative EU GMP Batch Picking & Verification Packing List Document
 */
export function AtlasPackingListDocument({
  isEs = false,
  operatorName = 'Pharmacy Staff',
  generatedAt = '',
  patientCount = 0,
  rows = [],
}) {
  const columns = [
    { key: 'idx', label: '#', flex: 0.4 },
    { key: 'patient', label: isEs ? 'Paciente' : 'Patient', flex: 1.5 },
    { key: 'rx', label: 'RX', flex: 0.9 },
    { key: 'formula', label: isEs ? 'Parte / Fórmula' : 'Part / Formula', flex: 2.2 },
    { key: 'size', label: isEs ? 'Formato' : 'Size', flex: 0.9 },
    { key: 'batchBud', label: 'Batch / BUD', flex: 1.3 },
    { key: 'status', label: isEs ? 'Estado' : 'Status', flex: 0.8 },
    { key: 'check', label: isEs ? 'Verif.' : 'Check', flex: 0.6 },
  ];

  return (
    <AtlasPdfDocument
      title={isEs ? 'Hoja de Picking y Verificación de Lote' : 'Batch Picking & Verification List'}
      brandHeader="PHARMAPOLIS  ·  EU GMP BATCH PACKING LIST"
      documentCode={generatedAt ? `BATCH ${generatedAt.slice(0, 10)}` : ''}
    >
      <AtlasPdfHeader
        eyebrow="PHARMAPOLIS COMPOUNDING OPERATIONS"
        title={isEs ? 'Hoja de Picking y Verificación de Lote' : 'Batch Picking & Verification List'}
        subtitle={`${isEs ? 'Generado' : 'Generated'}: ${generatedAt || '—'}  ·  ${isEs ? 'Operador' : 'Operator'}: ${operatorName}  ·  ${isEs ? 'Pacientes' : 'Patients'}: ${patientCount}`}
      />
      <AtlasPdfSection title={isEs ? 'Cola de Dispensación' : 'Dispensing Queue'}>
        <AtlasPdfTable columns={columns} rows={rows} />
      </AtlasPdfSection>
    </AtlasPdfDocument>
  );
}

/**
 * Declarative Customs Pack Document (Datasheet or Pro-Forma Invoice)
 */
export function AtlasCustomsPackDocument({
  mode = 'datasheet',
  title = 'Customs Documentation',
  subtitle = '',
  documentCode = '',
  sections = [],
  items = [],
  totals = [],
}) {
  return (
    <AtlasPdfDocument
      title={title}
      brandHeader={`ATLAS HEALTH SERVICES  ·  ${mode === 'proforma' ? 'PRO-FORMA INVOICE' : 'CUSTOMS DATASHEET'}`}
      documentCode={documentCode}
    >
      <AtlasPdfHeader
        eyebrow={mode === 'proforma' ? 'CUSTOMS CLEARANCE · PRO-FORMA INVOICE' : 'CUSTOMS PRODUCT DATASHEET'}
        title={title}
        subtitle={subtitle}
      />
      {sections.map((sec, idx) => (
        <AtlasPdfSection key={idx} title={sec.title} wrap={false}>
          <AtlasPdfTable
            columns={[
              { key: 'field', label: 'Field', flex: 1.2 },
              { key: 'value', label: 'Specification', flex: 3 },
            ]}
            rows={sec.rows || []}
          />
        </AtlasPdfSection>
      ))}
      {items.length > 0 && (
        <AtlasPdfSection title="Shipment Line Items">
          <AtlasPdfTable
            columns={[
              { key: 'description', label: 'Description', flex: 3 },
              { key: 'qty', label: 'Qty', flex: 0.6 },
              { key: 'unitPrice', label: 'Unit', flex: 1 },
              { key: 'total', label: 'Total', flex: 1 },
            ]}
            rows={items}
          />
        </AtlasPdfSection>
      )}
      {totals.length > 0 && <AtlasPdfCallout title="Declaration & Totals" items={totals} />}
    </AtlasPdfDocument>
  );
}

/**
 * Declarative B2B Price Schedule Document
 */
export function AtlasPriceScheduleDocument({
  title = 'Price Schedule',
  subtitle = 'Official B2B Clinical Price Schedule',
  documentRef = '',
  issuedDate = '',
  tierLabel = '',
  currency = 'EUR',
  scopeNote = '',
  supplier = 'Atlas Verified Network',
  accountLabel = null,
  columns = [],
  rows = [],
  isGuest = false,
}) {
  const summaryItems = [
    `Currency: ${currency}`,
    `Catalog Scope: ${scopeNote}`,
    `Supplier: ${supplier}`,
  ];
  if (!isGuest && accountLabel) {
    summaryItems.push(`Prepared For: ${accountLabel}`);
  }

  return (
    <AtlasPdfDocument
      title={title}
      brandHeader="ATLAS HEALTH SERVICES  ·  OFFICIAL PRICE SCHEDULE"
      documentCode={documentRef || issuedDate}
    >
      <AtlasPdfHeader
        eyebrow={`ISSUED ${issuedDate}${tierLabel ? `  ·  ${tierLabel}` : ''}`}
        title={title}
        subtitle={subtitle}
        badges={[currency, scopeNote].filter(Boolean)}
      />
      <AtlasPdfCallout title="Schedule Metadata" items={summaryItems} />
      <AtlasPdfSection title="Formulations & Pricing">
        <AtlasPdfTable columns={columns} rows={rows} />
      </AtlasPdfSection>
    </AtlasPdfDocument>
  );
}

/**
 * Declarative Doctor Clinical Protocol Dossier Document
 */
export function AtlasDoctorProtocolDocument({
  protocol = {},
}) {
  const title = protocol.title || protocol.name || protocol.protocol_slug || 'Clinical Protocol';
  const code = protocol.protocol_id || protocol.metadata?.shortCode || '';
  const summary = protocol.clinical_summary || protocol.description || protocol.overview || '';
  const phases = Array.isArray(protocol.phases) ? protocol.phases : [];
  const compounds = Array.isArray(protocol.compounds)
    ? protocol.compounds
    : (Array.isArray(protocol.medications) ? protocol.medications : []);

  const phaseRows = phases.map((ph, idx) => ({
    phase: ph.name || ph.title || `Phase ${idx + 1}`,
    duration: ph.duration || (ph.weeks ? `${ph.weeks} weeks` : '—'),
    goal: ph.goal || ph.objective || ph.notes || '—',
  }));

  const compoundRows = compounds.map((c) => ({
    name: c.name || c.productName || c.canonicalName || 'Compound',
    dose: c.dose || c.dosage || 'Per protocol',
    route: c.route || 'Subcutaneous',
  }));

  return (
    <AtlasPdfDocument
      title={`${title} — Doctor Review`}
      brandHeader="ATLAS HEALTH SERVICES  ·  PHYSICIAN CLINICAL DOSSIER"
      documentCode={code}
    >
      <AtlasPdfHeader
        eyebrow="CLINICAL PROTOCOL DOSSIER"
        title={title}
        subtitle={summary || 'Evidence-based clinical protocol framework for licensed physician review.'}
        badges={[
          protocol.category || protocol.goal || '',
          protocol.duration_weeks ? `${protocol.duration_weeks} Weeks` : '',
        ].filter(Boolean)}
      />

      {phaseRows.length > 0 && (
        <AtlasPdfSection title="Protocol Phases">
          <AtlasPdfTable
            columns={[
              { key: 'phase', label: 'Phase', flex: 1.5 },
              { key: 'duration', label: 'Duration', flex: 1 },
              { key: 'goal', label: 'Clinical Objective', flex: 2.5 },
            ]}
            rows={phaseRows}
          />
        </AtlasPdfSection>
      )}

      {compoundRows.length > 0 && (
        <AtlasPdfSection title="Formulations & Dosing">
          <AtlasPdfTable
            columns={[
              { key: 'name', label: 'Compound', flex: 2 },
              { key: 'dose', label: 'Dose / Schedule', flex: 1.8 },
              { key: 'route', label: 'Route', flex: 1 },
            ]}
            rows={compoundRows}
          />
        </AtlasPdfSection>
      )}
    </AtlasPdfDocument>
  );
}

/**
 * Declarative Patient Welcome & Onboarding Sheet Document (supports A6 & 4xA6 A4 QR cards)
 */
export function AtlasPatientWelcomeDocument({
  patientName = 'Patient',
  rxCode = '',
  doctorName = 'Treating Physician',
  clinicName = 'Atlas Certified Clinic',
  treatmentName = '',
  posologyLine = '',
  storageLine = '',
  lotVal = '',
  budVal = '',
  qrDataUrl = '',
  layout = 'a4', // 'a4' | 'a6' | 'a4_4up'
  instructions = [],
}) {
  if (layout === 'a6' || layout === 'a4_4up') {
    const renderCard = (key = 0) => (
      <View
        key={key}
        style={{
          width: layout === 'a4_4up' ? '50%' : '100%',
          height: layout === 'a4_4up' ? '50%' : '100%',
          padding: 14,
          borderWidth: layout === 'a4_4up' ? 0.5 : 0,
          borderColor: '#cbd5e1',
          justifyContent: 'space-between',
        }}
      >
        <View>
          <Text style={{ fontSize: 7, fontFamily: 'Helvetica-Bold', color: '#1a73e8', marginBottom: 3 }}>
            ATLAS HEALTH SERVICES · PATIENT CARE CARD
          </Text>
          <Text style={{ fontSize: 12, fontFamily: 'Helvetica-Bold', color: '#003666', marginBottom: 2 }}>
            {patientName}
          </Text>
          <Text style={{ fontSize: 8, color: '#475569', marginBottom: 6 }}>
            {`${doctorName}${rxCode ? ` · Rx #${rxCode}` : ''}`}
          </Text>
          {treatmentName ? (
            <Text style={{ fontSize: 8.5, fontFamily: 'Helvetica-Bold', color: '#0f172a', marginBottom: 2 }}>
              {treatmentName}
            </Text>
          ) : null}
          {posologyLine ? <Text style={{ fontSize: 7.5, color: '#334155', marginBottom: 2 }}>{posologyLine}</Text> : null}
          {storageLine ? <Text style={{ fontSize: 7.5, color: '#334155', marginBottom: 2 }}>{storageLine}</Text> : null}
          {(lotVal || budVal) ? (
            <Text style={{ fontSize: 7, color: '#64748b' }}>
              {[lotVal ? `Lot: ${lotVal}` : '', budVal ? `BUD: ${budVal}` : ''].filter(Boolean).join(' · ')}
            </Text>
          ) : null}
        </View>
        {qrDataUrl ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
            <Image src={qrDataUrl} style={{ width: 54, height: 54 }} />
            <Text style={{ fontSize: 7, color: '#475569', flex: 1 }}>
              Scan QR to open your interactive dosing guide, COA verification, and refill portal.
            </Text>
          </View>
        ) : null}
      </View>
    );

    return (
      <Document title={`Welcome Card · ${rxCode || patientName}`}>
        <Page
          size={layout === 'a4_4up' ? 'A4' : 'A6'}
          style={{ flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#ffffff', fontFamily: 'Helvetica' }}
        >
          {layout === 'a4_4up' ? [0, 1, 2, 3].map((idx) => renderCard(idx)) : renderCard(0)}
        </Page>
      </Document>
    );
  }

  return (
    <AtlasPdfDocument
      title={`Welcome Guide · ${rxCode || patientName}`}
      brandHeader="ATLAS HEALTH SERVICES  ·  PATIENT ONBOARDING"
      documentCode={rxCode ? `RX ${rxCode}` : ''}
    >
      <AtlasPdfHeader
        eyebrow="PATIENT WELCOME & DISPENSING GUIDE"
        title={`Hello, ${patientName}`}
        subtitle={`Prepared by ${doctorName} · ${clinicName}`}
        badges={rxCode ? [`Rx #${rxCode}`] : []}
      />
      <AtlasPdfCallout
        title="Next Steps & Care Instructions"
        items={
          instructions.length > 0
            ? instructions
            : [
                'Review your personalized formulation schedule and storage instructions.',
                'Follow the prescribed administration timing and cold-chain guidance.',
                'Contact your treating clinic for any clinical questions or refill requests.',
              ]
        }
      />
    </AtlasPdfDocument>
  );
}

/**
 * Declarative Institutional Report Document (Clinics, Finance, Physicians, Dispensing, Protocols)
 */
export function AtlasGenericReportDocument({
  title = 'Clinical Report',
  eyebrow = 'ATLAS HEALTH SERVICES · INSTITUTIONAL REPORT',
  subtitle = '',
  brandHeader = 'ATLAS HEALTH SERVICES  ·  INSTITUTIONAL DOSSIER',
  documentCode = '',
  badges = [],
  summaryItems = [],
  sections = [], // [{ title, paragraphs: [], columns: [], rows: [] }]
}) {
  return (
    <AtlasPdfDocument
      title={title}
      brandHeader={brandHeader}
      documentCode={documentCode}
    >
      <AtlasPdfHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        badges={badges}
      />
      {summaryItems.length > 0 && (
        <AtlasPdfCallout title="Key Metrics & Metadata" items={summaryItems} />
      )}
      {sections.map((sec, idx) => (
        <AtlasPdfSection key={idx} title={sec.title || `Section ${idx + 1}`}>
          {(sec.paragraphs || []).map((p, pIdx) => (
            <Text key={pIdx} style={atlasPdfStyles.paragraph}>
              {String(p)}
            </Text>
          ))}
          {Array.isArray(sec.columns) && sec.columns.length > 0 && (
            <AtlasPdfTable columns={sec.columns} rows={sec.rows || []} />
          )}
        </AtlasPdfSection>
      ))}
    </AtlasPdfDocument>
  );
}

/**
 * Declarative Genetic Testing & Clinical Informed Consent Document
 */
export function AtlasGeneticConsentDocument({
  patientName = 'Patient',
  patientEmail = '',
  testName = 'ETERNA® Multi-Omics / DNA Panel',
  signedAt = '',
  clauses = [],
  signatureLabel = '',
}) {
  return (
    <AtlasPdfDocument
      title={`Informed Consent · ${patientName}`}
      brandHeader="ATLAS HEALTH SERVICES  ·  CLINICAL GENOMICS CONSENT"
      documentCode={signedAt ? signedAt.slice(0, 10) : ''}
    >
      <AtlasPdfHeader
        eyebrow="INFORMED CONSENT & GDPR / HIPAA AUTHORIZATION"
        title={testName}
        subtitle={`Patient: ${patientName}${patientEmail ? ` (${patientEmail})` : ''}`}
        badges={signedAt ? [`Signed: ${signedAt}`] : []}
      />
      <AtlasPdfCallout
        title="Consent Declarations"
        items={
          clauses.length > 0
            ? clauses
            : [
                'I authorize Atlas Health Services and its accredited ISO 15189 partner laboratory to process my biological sample and genomic data.',
                'I understand that genomic insights are intended for clinical decision support under licensed physician supervision.',
              ]
        }
      />
      <AtlasPdfSection title="Electronic Signature Record" wrap={false}>
        <Text style={atlasPdfStyles.paragraph}>
          {signatureLabel || `Digitally acknowledged by ${patientName} on ${signedAt || new Date().toISOString()}.`}
        </Text>
      </AtlasPdfSection>
    </AtlasPdfDocument>
  );
}

/**
 * Declarative Product Technical Monograph / Datasheet Document (`/api/product-sheet/[id]`)
 */
export function AtlasProductMonographDocument({
  title = 'Clinical Dossier',
  eyebrow = 'CLINICAL SPECIFICATION & TECHNICAL DOSSIER',
  subtitle = '',
  documentCode = '',
  version = 'v2.4',
  updatedAt = '',
  brandHeader = 'ISO/IEC 17025 ANALYTICAL & CLINICAL DOSSIER',
  footerNote = null,
  badges = [],
  identityCallout = [],
  sections = [], // [{ title, calloutItems?, paragraphs?, bullets?, columns?, rows? }]
  warningTitle = 'CLINICAL PRECAUTIONS & REGULATORY WARNINGS',
  warningText = '',
  publicUrl = '',
}) {
  return (
    <AtlasPdfDocument
      title={`${title} — Clinical Dossier`}
      brandHeader={brandHeader}
      documentCode={[documentCode, version].filter(Boolean).join(' · ')}
      footerNote={footerNote || `Clinical Technical Dossier ${version}${updatedAt ? ` (${updatedAt})` : ''}  ·  For Authorized Medical Use Only`}
    >
      <AtlasPdfHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        badges={badges}
      />

      {identityCallout.length > 0 && (
        <AtlasPdfCallout title="Key Technical Specifications" items={identityCallout} />
      )}

      {sections.map((sec, idx) => (
        <AtlasPdfSection key={idx} title={sec.title || `Section ${idx + 1}`}>
          {Array.isArray(sec.calloutItems) && sec.calloutItems.length > 0 && (
            <AtlasPdfCallout title={sec.calloutTitle || 'Clinical Summary'} items={sec.calloutItems} />
          )}
          {(sec.paragraphs || []).map((p, pIdx) => (
            <Text key={pIdx} style={atlasPdfStyles.paragraph}>
              {String(p)}
            </Text>
          ))}
          {Array.isArray(sec.bullets) &&
            sec.bullets.map((b, bIdx) => (
              <View key={bIdx} style={atlasPdfStyles.bulletRow}>
                <Text style={atlasPdfStyles.bulletDot}>•</Text>
                <Text style={atlasPdfStyles.bulletText}>{String(b)}</Text>
              </View>
            ))}
          {Array.isArray(sec.columns) && sec.columns.length > 0 && (
            <AtlasPdfTable columns={sec.columns} rows={sec.rows || []} />
          )}
        </AtlasPdfSection>
      ))}

      {warningText ? (
        <AtlasPdfCallout title={warningTitle} items={[warningText]} />
      ) : null}

      {publicUrl ? (
        <AtlasPdfSection title="Digital Verification & Regulatory Notice" wrap={false}>
          <Text style={atlasPdfStyles.paragraph}>
            {`Authorized clinical specification intended exclusively for licensed healthcare practitioners. Verify live monograph & CoA status at: ${publicUrl}`}
          </Text>
        </AtlasPdfSection>
      ) : null}
    </AtlasPdfDocument>
  );
}
