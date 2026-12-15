import React from 'react';
import { Section, Text } from '@react-email/components';
import { AtlasEmailLayout } from './AtlasEmailLayout.js';

const h = React.createElement;

export function AdminNewUserAlertEmail({
  fullName = 'Usuario',
  email = 'No proporcionado',
  roleBadge = 'USER',
  institution = 'No especificada',
  country = 'No especificado',
  phone = 'No especificado',
  approvalStatus = 'Pendiente de Aprobación',
  uid = 'N/A',
  adminUsersUrl = 'https://www.atlashealth-services.com/admin/users',
}) {
  return h(
    AtlasEmailLayout,
    {
      previewText: `Nuevo Registro: ${fullName} (${roleBadge})`,
      eyebrow: 'ADMINISTRATION · USER ONBOARDING ALERT',
      heading: `Nuevo Registro: ${fullName}`,
      ctaLabel: 'Gestionar en Admin Panel',
      ctaHref: adminUsersUrl,
    },
    h(
      Text,
      { style: { margin: '0 0 12px', fontSize: '14px', lineHeight: '1.5', color: '#202124' } },
      'Un nuevo usuario se ha registrado en Atlas Health Services.'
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
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } }, `Email: ${email}`),
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } }, `Rol: ${roleBadge}`),
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } }, `Institución: ${institution}`),
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } }, `País: ${country} · Tel: ${phone}`),
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } }, `UID: ${uid}`),
      h(Text, { style: { margin: 0, fontSize: '12px', fontWeight: '600', color: '#003666' } }, `Estado: ${approvalStatus}`)
    )
  );
}
