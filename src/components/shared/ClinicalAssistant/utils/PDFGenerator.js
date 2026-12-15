import React from 'react';
import { AtlasGenericReportDocument, downloadReactPdfBlob } from '@/pdf';

export async function generateClinicalBriefPDF(messages = []) {
  const safeMessages = Array.isArray(messages) ? messages : [];
  const docEl = React.createElement(AtlasGenericReportDocument, {
    title: 'Atlas AI Clinical Brief',
    eyebrow: 'CLINICAL INTELLIGENCE ASSISTANT · EXPORT',
    subtitle: `Generated ${new Date().toISOString().slice(0, 10)} · ${safeMessages.length} messages`,
    sections: [
      {
        title: 'Conversation Summary',
        paragraphs: safeMessages.map(
          (m) => `[${String(m?.role || 'assistant').toUpperCase()}] ${String(m?.content || m?.text || '').slice(0, 1200)}`
        ),
      },
    ],
  });
  await downloadReactPdfBlob(docEl, `Atlas-Clinical-Brief-${new Date().toISOString().slice(0, 10)}.pdf`);
}
