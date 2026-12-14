import React from 'react';
import { jsPDF } from 'jspdf';

/**
 * Extract 3 concise takeaway bullets from a blog post (explicit `takeaways`
 * first, otherwise deterministic extraction from section headings/paragraphs).
 */
export function extractClinicalTakeaways(post) {
  if (Array.isArray(post?.takeaways) && post.takeaways.length > 0) {
    return post.takeaways.slice(0, 4).map((t) => String(t).trim()).filter(Boolean);
  }
  const body = Array.isArray(post?.body) ? post.body : [];
  const points = [];
  for (let i = 0; i < body.length && points.length < 3; i++) {
    const sec = body[i];
    if (sec?.type === 'heading' && sec.content) {
      const nextPara = body.slice(i + 1).find((b) => b?.type === 'paragraph' && b.content);
      const firstSentence = nextPara
        ? String(nextPara.content).split(/(?<=[.!?])\s+/)[0]?.slice(0, 160)
        : '';
      points.push(firstSentence ? `${sec.content}: ${firstSentence}` : sec.content);
    }
  }
  if (points.length === 0) {
    for (const sec of body) {
      if (sec?.type === 'paragraph' && sec.content && points.length < 3) {
        points.push(String(sec.content).split(/(?<=[.!?])\s+/)[0]?.slice(0, 180));
      }
    }
  }
  return points.filter(Boolean);
}

/**
 * Legacy jsPDF fallback in case browser environment cannot load React-PDF.
 */
function exportBlogBriefLegacyJsPdf(post, { isEs = false } = {}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 18;
  const maxWidth = 210 - margin * 2;
  let y = 20;

  const ensureSpace = (needed = 14) => {
    if (y + needed > 275) {
      doc.addPage();
      y = 20;
    }
  };

  doc.setFillColor(0, 54, 102);
  doc.rect(0, 0, 210, 12, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('ATLAS HEALTH SERVICES  ·  CLINICAL JOURNAL', margin, 8);

  y = 22;
  doc.setTextColor(26, 115, 232);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const dateStr = post.publishDate ? new Date(post.publishDate).toLocaleDateString() : '';
  doc.text(`${String(post.category || 'Clinical Research').toUpperCase()}${dateStr ? `  ·  ${dateStr}` : ''}`, margin, y);

  y += 7;
  doc.setTextColor(32, 33, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  const titleLines = doc.splitTextToSize(String(post.title || ''), maxWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 7 + 3;

  if (post.excerpt) {
    doc.setTextColor(95, 99, 104);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    const exLines = doc.splitTextToSize(String(post.excerpt), maxWidth);
    doc.text(exLines, margin, y);
    y += exLines.length * 5 + 5;
  }

  const takeaways = extractClinicalTakeaways(post);
  if (takeaways.length > 0) {
    const bulletLines = takeaways.flatMap((t) => doc.splitTextToSize(`• ${t}`, maxWidth - 10));
    const boxH = bulletLines.length * 4.8 + 12;
    ensureSpace(boxH + 4);
    doc.setFillColor(240, 247, 255);
    doc.setDrawColor(191, 219, 254);
    doc.roundedRect(margin, y, maxWidth, boxH, 2, 2, 'FD');
    doc.setTextColor(0, 54, 102);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(isEs ? 'RESUMEN EJECUTIVO (30s)' : '30-SECOND CLINICAL TAKEAWAYS', margin + 5, y + 6.5);
    doc.setTextColor(32, 33, 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(bulletLines, margin + 5, y + 12);
    y += boxH + 7;
  }

  const body = Array.isArray(post.body) ? post.body : [];
  for (const sec of body) {
    if (!sec) continue;
    if (sec.type === 'heading' && sec.content) {
      ensureSpace(14);
      doc.setTextColor(0, 54, 102);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      const hLines = doc.splitTextToSize(String(sec.content), maxWidth);
      doc.text(hLines, margin, y);
      y += hLines.length * 5.5 + 2;
    } else if (sec.type === 'paragraph' && sec.content) {
      const pLines = doc.splitTextToSize(String(sec.content), maxWidth);
      ensureSpace(pLines.length * 4.8 + 4);
      doc.setTextColor(51, 65, 85);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text(pLines, margin, y);
      y += pLines.length * 4.6 + 3.5;
    } else if (sec.type === 'list' && Array.isArray(sec.items)) {
      for (const item of sec.items) {
        const lLines = doc.splitTextToSize(`– ${String(item)}`, maxWidth - 4);
        ensureSpace(lLines.length * 4.6 + 2);
        doc.setTextColor(51, 65, 85);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.text(lLines, margin + 4, y);
        y += lLines.length * 4.6 + 1.5;
      }
      y += 2;
    }
  }

  const pageCount = doc.getNumberOfPages();
  const canonicalUrl = `https://www.atlashealth-services.com/blog/${post.slug || ''}`;
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, 282, 210 - margin, 282);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(canonicalUrl, margin, 287);
    doc.text(`${p} / ${pageCount}`, 210 - margin, 287, { align: 'right' });
  }

  doc.save(`${post.slug || 'clinical-brief'}.pdf`);
}

/**
 * Generates and downloads a clean Clinical Brief PDF using declarative @react-pdf/renderer,
 * falling back gracefully to jsPDF if needed.
 */
export async function exportBlogBriefPdf(post, { isEs = false } = {}) {
  if (!post) return;
  const filename = `${post.slug || 'clinical-brief'}.pdf`;
  const takeaways = extractClinicalTakeaways(post);

  try {
    const { AtlasClinicalBriefDocument, downloadReactPdfBlob } = await import('../pdf/index.js');
    const docEl = React.createElement(AtlasClinicalBriefDocument, {
      title: String(post.title || 'Clinical Brief'),
      category: String(post.category || 'Clinical Research'),
      publishDate: post.publishDate || '',
      excerpt: String(post.excerpt || ''),
      takeaways,
      body: Array.isArray(post.body) ? post.body : [],
      documentCode: post.slug ? `BRIEF-${String(post.slug).toUpperCase().slice(0, 18)}` : '',
    });
    await downloadReactPdfBlob(docEl, filename);
  } catch (err) {
    console.warn('[exportBlogBriefPdf] React-PDF fallback to jsPDF:', err);
    exportBlogBriefLegacyJsPdf(post, { isEs });
  }
}
