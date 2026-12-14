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
} from './AtlasPdfKit';

/**
 * Generates a PDF Blob from a React-PDF <Document> element on the client
 * and triggers an immediate file download.
 */
export async function downloadReactPdfBlob(documentElement, filename = 'atlas-document.pdf') {
  const { pdf } = await import('@react-pdf/renderer');
  const blob = await pdf(documentElement).toBlob();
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
