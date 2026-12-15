'use client';

import React, { useState } from 'react';
import { Download } from '@/lib/icons';
import { gcpToast } from '@/components/ui/primitives/GcpToaster';

/**
 * Triggers an HL7 FHIR R4 clinical bundle export via POST /api/fhir/export
 * and downloads the resulting `atlas-clinical-bundle.fhir.json` file.
 */
export default function ExportFhirButton({
  patient = null,
  prescriptions = [],
  biomarkers = [],
  genomics = null,
  label = 'Export HL7 FHIR R4',
  className = '',
  disabled = false,
}) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    if (exporting || disabled) return;
    setExporting(true);
    try {
      const response = await fetch('/api/fhir/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient, prescriptions, biomarkers, genomics }),
      });

      if (!response.ok) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(errPayload?.error || `HTTP ${response.status}`);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'atlas-clinical-bundle.fhir.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      gcpToast.success('HL7 FHIR R4 bundle exported');
    } catch (err) {
      gcpToast.error(`FHIR export failed: ${err?.message || 'Unexpected error'}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={exporting || disabled}
      aria-busy={exporting}
      className={`gcp-btn-secondary gcp-primitive ${className}`.trim()}
    >
      <Download size={16} aria-hidden="true" />
      <span>{exporting ? 'Exporting FHIR...' : label}</span>
    </button>
  );
}
