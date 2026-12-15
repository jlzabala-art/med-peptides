import React from 'react';
import { Section, Text } from '@react-email/components';
import { AtlasEmailLayout } from './AtlasEmailLayout.js';

const h = React.createElement;

export function WelcomeUserEmail({
  firstName = 'Researcher',
  dashboardUrl = 'https://www.atlashealth-services.com/login',
  statusLabel = 'Pending Professional Verification',
}) {
  return h(
    AtlasEmailLayout,
    {
      previewText: `Welcome to Atlas Health Services, ${firstName}`,
      eyebrow: 'ACCOUNT ONBOARDING & VERIFICATION',
      heading: `Welcome to Atlas Health, ${firstName}`,
      ctaLabel: 'Access Your Dashboard',
      ctaHref: dashboardUrl,
    },
    h(
      Text,
      { style: { margin: '0 0 12px', fontSize: '14px', lineHeight: '1.5', color: '#202124' } },
      `Hello ${firstName},`
    ),
    h(
      Text,
      { style: { margin: '0 0 14px', fontSize: '14px', lineHeight: '1.5', color: '#334155' } },
      'Thank you for registering with Atlas Health Services. Your account has been created and is ready for professional onboarding.'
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
      h(
        Text,
        { style: { margin: '0 0 4px', fontSize: '12px', fontWeight: '600', color: '#003666' } },
        `Status: ${statusLabel}`
      ),
      h(
        Text,
        { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } },
        '• Track clinical inquiries, prescriptions, and orders'
      ),
      h(
        Text,
        { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } },
        '• Access institutional B2B pricing tiers once verified'
      ),
      h(
        Text,
        { style: { margin: 0, fontSize: '12px', color: '#5f6368' } },
        '• Manage compounding pharmacy & delivery workflows'
      )
    )
  );
}
