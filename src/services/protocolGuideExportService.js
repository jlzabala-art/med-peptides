import React from 'react';
import {
  AtlasDoctorProtocolDocument,
  AtlasGenericReportDocument,
  downloadReactPdfBlob,
} from '../pdf/index.js';

/**
 * Generates an official single Clinical Protocol PDF Guide using AtlasPdfKit.
 */
export async function generateProtocolGuidePdf(protocol, options = {}) {
  if (!protocol) throw new Error('Protocol is required to generate a protocol guide');

  const protocolName = protocol.name || protocol.displayName || 'Clinical Protocol';
  const slug = String(protocol.slug || protocol.id || protocolName).toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
  const filename = `Atlas_Protocol_${slug}.pdf`;

  const docEl = React.createElement(AtlasDoctorProtocolDocument, {
    protocol: {
      ...protocol,
      title: protocolName,
      clinicName: options.clinicName || protocol.clinicName || '',
    },
  });

  await downloadReactPdfBlob(docEl, filename);
  return { success: true, filename };
}

/**
 * Generates a multi-protocol Clinical Compendium PDF using AtlasPdfKit.
 */
export async function generateProtocolCompendiumPdf(protocols = [], options = {}) {
  const list = Array.isArray(protocols) ? protocols : [];
  const rows = list.map((p, idx) => ({
    idx: String(idx + 1),
    name: String(p.name || p.displayName || `Protocol ${idx + 1}`),
    category: String(p.category || p.therapeuticFocus || 'Longevity'),
    duration: String(p.duration || p.durationWeeks ? `${p.durationWeeks} weeks` : 'Standard'),
    summary: String(p.description || p.objective || '—').slice(0, 120),
  }));

  const docEl = React.createElement(AtlasGenericReportDocument, {
    eyebrow: 'ATLAS HEALTH SERVICES · CLINICAL COMPENDIUM',
    title: options.title || 'Clinical Protocol Compendium',
    subtitle: `${list.length} Protocols · ${options.clinicName || 'Atlas Health Network'}`,
    documentCode: `COMP-${new Date().toISOString().slice(0, 10)}`,
    sections: [
      {
        title: 'Protocol Directory',
        columns: [
          { key: 'idx', label: '#', flex: 0.4 },
          { key: 'name', label: 'Protocol', flex: 1.8 },
          { key: 'category', label: 'Category', flex: 1.1 },
          { key: 'duration', label: 'Duration', flex: 0.9 },
          { key: 'summary', label: 'Clinical Summary', flex: 2.2 },
        ],
        rows,
      },
    ],
  });

  const filename = `Atlas_Protocol_Compendium_${new Date().toISOString().slice(0, 10)}.pdf`;
  await downloadReactPdfBlob(docEl, filename);
  return { success: true, filename, count: list.length };
}
