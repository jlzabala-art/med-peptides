import React from 'react';
import { AtlasDoctorProtocolDocument, downloadReactPdfBlob } from '../pdf/index.js';

/**
 * Generates and downloads a Doctor Review PDF for any clinical protocol
 * using the declarative @react-pdf/renderer AtlasDoctorProtocolDocument.
 *
 * @param {Object} protocol - The full protocol data object from Firestore/local.
 */
export async function generateDoctorPdf(protocol) {
  if (!protocol) {
    console.error('[doctorPdfGenerator] No protocol data provided.');
    return;
  }

  const slug = protocol.protocol_slug || protocol.protocol_id || 'protocol';
  const filename = `atlas-health-${slug}-doctor-review.pdf`;
  const docEl = React.createElement(AtlasDoctorProtocolDocument, { protocol });
  await downloadReactPdfBlob(docEl, filename);
}
