import React from 'react';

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
 * Generates and downloads a clean Clinical Brief PDF using declarative @react-pdf/renderer.
 */
export async function exportBlogBriefPdf(post) {
  if (!post) return;
  const filename = `${post.slug || 'clinical-brief'}.pdf`;
  const takeaways = extractClinicalTakeaways(post);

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
}
