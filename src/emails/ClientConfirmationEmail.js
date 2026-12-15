import React from 'react';
import { Section, Text } from '@react-email/components';
import { AtlasEmailLayout } from './AtlasEmailLayout.js';

const h = React.createElement;

export function ClientConfirmationEmail({
  orderId = '—',
  customerName = 'Customer',
  paymentLabel = 'Bank Transfer',
  subtotalLabel = '€0.00',
  shippingLabel = '€0.00',
  totalLabel = '€0.00',
  itemsCount = 0,
  orderUrl = 'https://www.atlashealth-services.com/orders',
}) {
  return h(
    AtlasEmailLayout,
    {
      previewText: `Order Confirmation #${orderId} — Atlas Health Services`,
      eyebrow: 'ORDER CONFIRMATION & CLINICAL FULFILLMENT',
      heading: `Order #${orderId} Received`,
      ctaLabel: 'View Order Status',
      ctaHref: orderUrl,
    },
    h(
      Text,
      { style: { margin: '0 0 12px', fontSize: '14px', lineHeight: '1.5', color: '#202124' } },
      `Hello ${customerName},`
    ),
    h(
      Text,
      { style: { margin: '0 0 14px', fontSize: '14px', lineHeight: '1.5', color: '#334155' } },
      'Thank you for your order with Atlas Health Services. Our clinical coordination team is reviewing your request and will send formal documentation within 1–2 business days.'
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
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } }, `Order Reference: #${orderId}`),
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } }, `Items: ${itemsCount} · Payment: ${paymentLabel}`),
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } }, `Subtotal: ${subtotalLabel} · Shipping: ${shippingLabel}`),
      h(Text, { style: { margin: 0, fontSize: '12px', fontWeight: '600', color: '#003666' } }, `Total: ${totalLabel}`)
    )
  );
}
