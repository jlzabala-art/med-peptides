import React from 'react';
import { AtlasPatientWelcomeDocument, downloadReactPdfBlob, renderReactPdfBlob } from '../../pdf/index.js';

/**
 * Generates a Patient Protocol Guide PDF using AtlasPdfKit (AtlasPatientWelcomeDocument).
 */
export const generatePatientGuide = async (rawProtocol, formData = {}, options = {}) => {
  const protocol = rawProtocol || {};
  const patientName = formData?.patientName || formData?.name || 'Patient';
  const title = protocol.title || protocol.name || 'Personal Protocol Guide';
  const slug = protocol.protocol_slug || protocol.slug || protocol.id || 'protocol';

  const docEl = React.createElement(AtlasPatientWelcomeDocument, {
    patientName,
    protocolTitle: title,
    subtitle: protocol.subtitle || protocol.description || 'Personalized Protocol & Administration Guide',
    rxCode: protocol.protocol_id || protocol.code || '',
    phases: Array.isArray(protocol.phases) ? protocol.phases : [],
    compounds: Array.isArray(protocol.compounds) ? protocol.compounds : [],
    safetyNotes: protocol.safety?.contraindications || [],
  });

  if (options.returnBlob) {
    return renderReactPdfBlob(docEl);
  }
  await downloadReactPdfBlob(docEl, `atlas-${slug}-patient-guide.pdf`);
};
