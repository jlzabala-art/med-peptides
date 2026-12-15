import React from 'react';
import { Section, Text } from '@react-email/components';
import { AtlasEmailLayout } from './AtlasEmailLayout.js';

const h = React.createElement;

export function OrderNotificationEmail({
  orderId = '—',
  statusLabel = 'Draft',
  customerName = 'Customer',
  customerEmail = '—',
  itemsCount = 0,
  totalLabel = '$0.00',
  shippingCity = '—',
  adminOrderUrl = 'https://www.atlashealth-services.com/admin',
}) {
  return h(
    AtlasEmailLayout,
    {
      previewText: `New Order #${orderId} (${statusLabel}) — ${totalLabel}`,
      eyebrow: 'ADMINISTRATION · NEW ORDER NOTIFICATION',
      heading: `Order #${orderId} · ${statusLabel}`,
      ctaLabel: 'Open Order in Admin Console',
      ctaHref: adminOrderUrl,
    },
    h(
      Text,
      { style: { margin: '0 0 12px', fontSize: '14px', lineHeight: '1.5', color: '#202124' } },
      `A new institutional order has been submitted by ${customerName} (${customerEmail}).`
    ),
    h(
      Section,
      {
        style: {
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '6px',
          padding: '12px 16px',
        },
      },
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } }, `Order ID: #${orderId}`),
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } }, `Status: ${statusLabel} · Items: ${itemsCount}`),
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } }, `Destination: ${shippingCity}`),
      h(Text, { style: { margin: 0, fontSize: '12px', fontWeight: '600', color: '#003666' } }, `Grand Total: ${totalLabel}`)
    )
  );
}
