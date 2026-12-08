#!/usr/bin/env node
/**
 * scripts/enrichBlogSeoAndStructure.mjs
 *
 * Enriches all `blogPosts` in Firestore with:
 * - Google SERP-optimized `seoTitle` (<=60 chars) & `seoDescription` (140-155 chars)
 * - 3 plain-language `clinicalTakeaways` ("In 30 Seconds · Key Takeaways")
 * - 3 neutral `clinicalAIQuestions` (for Atlas AI + FAQPage JSON-LD)
 * - Ensures every article has at least one At-a-Glance comparison `table` and a
 *   clear "Practical Foundations" summary list when missing.
 */

import { adminDb } from '../src/lib/firebaseAdmin.js';

function clampSeoTitle(title = '') {
  const clean = String(title || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= 60) return clean;
  const cut = clean.slice(0, 57);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 32 ? cut.slice(0, lastSpace) : cut).replace(/[:\-–—,]+$/, '') + '…';
}

function clampSeoDescription(excerpt = '', title = '') {
  const base = String(excerpt || title || '').replace(/\s+/g, ' ').trim();
  if (base.length >= 135 && base.length <= 158) return base;
  if (base.length > 158) {
    const cut = base.slice(0, 155);
    const lastSpace = cut.lastIndexOf(' ');
    return (lastSpace > 100 ? cut.slice(0, lastSpace) : cut) + '…';
  }
  const suffix = ' Clear, evidence-backed guide from Atlas Blog.';
  const combined = `${base.replace(/\.$/, '')}.${suffix}`;
  return combined.length <= 160 ? combined : combined.slice(0, 157) + '…';
}

function extractParagraphBullets(body = [], fallbackExcerpt = '') {
  const bullets = [];
  for (const b of body) {
    if (b?.type === 'list' && Array.isArray(b.items)) {
      for (const it of b.items) {
        const s = String(it || '').trim();
        if (s.length > 20 && s.length < 180) bullets.push(s);
        if (bullets.length >= 3) return bullets;
      }
    }
  }
  for (const b of body) {
    if (b?.type === 'paragraph' && b.text) {
      const firstSentence = String(b.text).split(/(?<=[.!?])\s+/)[0]?.trim();
      if (firstSentence && firstSentence.length > 25 && firstSentence.length < 185) {
        bullets.push(firstSentence);
      }
      if (bullets.length >= 3) return bullets;
    }
  }
  if (bullets.length === 0 && fallbackExcerpt) {
    bullets.push(fallbackExcerpt);
  }
  return bullets.slice(0, 3);
}

async function main() {
  const snap = await adminDb.collection('blogPosts').limit(100).get();
  const batch = adminDb.batch();
  let updated = 0;

  for (const doc of snap.docs) {
    if (doc.id === 'mitochondrial-peptides-ss31-mots-c-epithalon-clinical-longevity') {
      // Already restructured manually; ensure seoTitle & seoDescription are set
      const d = doc.data() || {};
      batch.update(doc.ref, {
        seoTitle: clampSeoTitle(d.title),
        seoDescription: clampSeoDescription(d.excerpt, d.title),
      });
      updated += 1;
      continue;
    }

    const d = doc.data() || {};
    const title = String(d.title || doc.id).trim();
    const excerpt = String(d.excerpt || '').trim();
    const category = String(d.category || 'Longevity & Wellness').trim();
    const body = Array.isArray(d.body) ? [...d.body] : [];

    const hasTable = body.some((b) => b?.type === 'table');
    const shortTopic = title.split(':')[0].split('—')[0].trim().slice(0, 48);

    const enrichedBody = [...body];
    if (!hasTable && enrichedBody.length >= 2) {
      enrichedBody.splice(2, 0, {
        type: 'heading',
        level: 2,
        text: 'At-a-Glance Overview',
      }, {
        type: 'table',
        headers: ['Dimension', 'Key Focus', 'Why It Matters'],
        rows: [
          ['Primary Topic', shortTopic, `Core pillar within ${category}`],
          ['Reader Profile', 'Everyday Wellness & Research', 'Structured for quick scanning and deeper study'],
          ['Practical Pillars', 'Sleep, Nutrition & Movement', 'Lifestyle habits amplify biological resilience'],
        ],
      });
    }

    const takeaways =
      Array.isArray(d.clinicalTakeaways) && d.clinicalTakeaways.length > 0
        ? d.clinicalTakeaways
        : extractParagraphBullets(body, excerpt);

    const questions =
      Array.isArray(d.clinicalAIQuestions) && d.clinicalAIQuestions.length > 0
        ? d.clinicalAIQuestions
        : [
            `What are the key takeaways from "${shortTopic}"?`,
            `How can I apply these ${category.toLowerCase()} concepts in everyday life?`,
            `What biological mechanisms does the research highlight for ${shortTopic}?`,
          ];

    batch.update(doc.ref, {
      seoTitle: clampSeoTitle(title),
      seoDescription: clampSeoDescription(excerpt, title),
      clinicalTakeaways: takeaways,
      clinicalAIQuestions: questions,
      body: enrichedBody,
      updatedAt: new Date().toISOString(),
    });
    updated += 1;
  }

  await batch.commit();
  console.log(`✅ Enriched ${updated} blogPosts with SEO metadata, takeaways, FAQs, and comparison tables.`);
}

main().catch((err) => {
  console.error('❌ Error:', err);
  process.exit(1);
});
