export {
  atlasPdfStyles,
  AtlasPdfBadge,
  AtlasPdfHeader,
  AtlasPdfCallout,
  AtlasPdfSection,
  AtlasPdfTable,
  AtlasPdfDocument,
  AtlasClinicalBriefDocument,
  AtlasInvoiceDocument,
  AtlasPackingListDocument,
  AtlasCustomsPackDocument,
  AtlasPriceScheduleDocument,
  AtlasDoctorProtocolDocument,
  AtlasPatientWelcomeDocument,
  AtlasGenericReportDocument,
  AtlasGeneticConsentDocument,
} from './AtlasPdfKit';

export {
  buildPdfmeLabelTemplate,
  renderPdfmeLabelBlob,
} from './pdfmeLabelRenderer';

/**
 * Renders a React-PDF <Document> element to a Blob on the client.
 */
export async function renderReactPdfBlob(documentElement) {
  const { pdf } = await import('@react-pdf/renderer');
  return pdf(documentElement).toBlob();
}

/**
 * Generates a PDF Blob from a React-PDF <Document> element on the client
 * and triggers an immediate file download.
 */
export async function downloadReactPdfBlob(documentElement, filename = 'atlas-document.pdf') {
  const blob = await renderReactPdfBlob(documentElement);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return blob;
}
