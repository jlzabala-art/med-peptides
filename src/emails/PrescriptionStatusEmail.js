import React from 'react';
import { Section, Text } from '@react-email/components';
import { AtlasEmailLayout } from './AtlasEmailLayout.js';

const h = React.createElement;

export function PrescriptionStatusEmail({
  patientName = 'Patient',
  rxCode = 'RX-000000',
  status = 'approved',
  doctorName = 'Your Prescribing Physician',
  summary = 'Your compounded clinical formulation has been updated.',
  portalUrl = 'https://www.atlashealth-services.com/rx',
}) {
  return h(
    AtlasEmailLayout,
    {
      previewText: `Prescription ${rxCode} is now ${status}`,
      eyebrow: 'CLINICAL PRESCRIPTION UPDATE',
      heading: `Prescription #${rxCode} — ${String(status).toUpperCase()}`,
      ctaLabel: 'View Prescription Dossier',
      ctaHref: portalUrl,
    },
    h(
      Text,
      { style: { margin: '0 0 12px', fontSize: '14px', lineHeight: '1.5', color: '#202124' } },
      `Hello ${patientName},`
    ),
    h(
      Text,
      { style: { margin: '0 0 14px', fontSize: '14px', lineHeight: '1.5', color: '#334155' } },
      summary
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
        { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } },
        `Reference Code: ${rxCode}`
      ),
      h(
        Text,
        { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } },
        `Prescribing Physician: ${doctorName}`
      ),
      h(
        Text,
        { style: { margin: 0, fontSize: '12px', fontWeight: '600', color: '#003666' } },
        `Current Status: ${status}`
      )
    )
  );
}
