import React from 'react';
import { AtlasGenericReportDocument, renderReactPdfBlob } from '../../pdf/index.js';

/**
 * Generates an Executive Corporate Dossier PDF Blob for Mediluxe Health Solutions
 * using declarative @react-pdf/renderer (AtlasGenericReportDocument).
 */
export async function buildMediluxeDossierPdfBlob({ preparedFor = '' } = {}) {
  const issuedDate = new Date().toISOString().slice(0, 10);
  const subtitle = preparedFor && preparedFor.trim()
    ? `Mediluxe Medical Supplies L.L.C. · Est. 2011 · Prepared for: ${preparedFor.trim().slice(0, 48)}`
    : 'Mediluxe Medical Supplies L.L.C. · Est. 2011 · Europe (Spain) <-> UAE (Abu Dhabi & Dubai) & GCC';

  const sections = [
    {
      title: 'Five Core Service Pillars',
      columns: [
        { key: 'pillar', label: 'Pillar', flex: 1.4 },
        { key: 'scope', label: 'Operational Scope', flex: 2.6 },
      ],
      rows: [
        {
          pillar: '1. Peptide & Sterile Compounding',
          scope: 'Lyophilized vials, multi-dose pens, and customized clinical formulations.',
        },
        {
          pillar: '2. Genomics & Capillary Biomarkers',
          scope: '24Genomics DNA panels and Bloodo LC-MS/MS dried blood spot diagnostics.',
        },
        {
          pillar: '3. EU <-> GCC Cold-Chain Logistics',
          scope: 'MOH/EDE-compliant import corridors, temperature-controlled air freight, and customs packs.',
        },
        {
          pillar: '4. Atlas & Eterna Digital Platforms',
          scope: 'Unified B2B procurement, physician prescribing, patient portals, and HL7 FHIR R4.',
        },
        {
          pillar: '5. Turnkey Lab & Freeze-Drying Equipment',
          scope: 'Syntegon Telstar freeze dryers, cleanroom equipment, and lifecycle maintenance.',
        },
      ],
    },
    {
      title: 'Digital Ecosystem & Regulatory Footprint',
      columns: [
        { key: 'platform', label: 'Platform / Entity', flex: 1.3 },
        { key: 'role', label: 'Function', flex: 2.7 },
      ],
      rows: [
        {
          platform: 'Atlas Health Services',
          role: 'B2B clinical formulary, physician Rx workflows, and wholesale procurement.',
        },
        {
          platform: 'Eterna Longevity Portal',
          role: 'B2C patient genomics, biomarker tracking, and personalized compounding.',
        },
        {
          platform: 'Mediluxe UAE / Spain',
          role: 'Cross-border regulatory clearance, partner onboarding, and hospital supply.',
        },
      ],
    },
  ];

  const docEl = React.createElement(AtlasGenericReportDocument, {
    eyebrow: 'MEDILUXE HEALTH SOLUTIONS · EXECUTIVE DOSSIER',
    title: 'MEDILUXE HEALTH SOLUTIONS — CORPORATE PROFILE',
    subtitle,
    documentCode: 'DOC-MEDILUXE-EXEC-2026',
    badges: [`Issued: ${issuedDate}`, 'Biotech & Longevity', 'EU <-> GCC Distribution'],
    calloutTitle: 'Executive Highlights',
    calloutItems: [
      'Established 2011 · Operating across Spain, UAE (Abu Dhabi & Dubai), and GCC.',
      'Integrated digital infrastructure: Atlas Health Services & Eterna Longevity.',
      'End-to-end cold-chain fulfillment, customs documentation, and B2B partner portals.',
    ],
    sections,
  });

  return renderReactPdfBlob(docEl);
}
