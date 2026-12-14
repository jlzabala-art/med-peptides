import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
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
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: '#e2e8f0',
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  tableRowAlt: {
    backgroundColor: '#f8f9fa',
  },
  tableCell: {
    fontSize: 8.5,
    color: '#334155',
    lineHeight: 1.35,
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
