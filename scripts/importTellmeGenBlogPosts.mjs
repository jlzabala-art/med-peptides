#!/usr/bin/env node
/**
 * scripts/importTellmeGenBlogPosts.mjs
 *
 * Imports 15 curated, non-duplicate TellmeGen genomics posts from
 * mediluxegulf.com/blogs/tellmegen-dna-test.atom into Firestore `blogPosts`,
 * normalizing structure (H2 + 2-sentence paragraphs + Key Concepts table),
 * SEO metadata, `author: 'Atlas'`, and unique real Wikimedia Commons photos.
 */

import fs from 'fs';
import sharp from 'sharp';
import { adminDb } from '../src/lib/firebaseAdmin.js';

const CURATED_SLUGS = [
  {
    slug: 'how-to-properly-collect-the-sample-with-swabs-for-tellmegen-dna-tests',
    category: 'Quality & Operations',
    photoQuery: 'cheek swab saliva sample laboratory',
    seoTitle: 'How to Collect DNA Swab Samples Correctly | Atlas Blog',
  },
  {
    slug: 'unraveling-the-mysteries-of-dna-testing-a-comprehensive-guide',
    category: 'Longevity & Anti-Aging',
    photoQuery: 'dna sequencing laboratory research',
    seoTitle: 'DNA Testing Explained: A Practical Guide | Atlas Blog',
  },
  {
    slug: 'ancestry-dna-traits-and-tellmegen-uncovering-your-genetic-makeup',
    category: 'Longevity & Anti-Aging',
    photoQuery: 'world map heritage travel',
    seoTitle: 'Ancestry DNA Traits & Genetic Makeup | Atlas Blog',
  },
  {
    slug: 'dna-and-genetic-personality-unraveling-the-mysteries-of-inherited-traits',
    category: 'Cognitive & Mood',
    photoQuery: 'person thinking window natural light',
    seoTitle: 'DNA & Inherited Personality Traits | Atlas Blog',
  },
  {
    slug: 'the-digestive-dilemma-unpacking-the-causes-of-food-intolerances',
    category: 'Immune Support',
    photoQuery: 'healthy whole food bowl nutrition',
    seoTitle: 'Food Intolerances & Genetic Factors | Atlas Blog',
  },
  {
    slug: 'lactose-intolerance-and-genetics-insights-from-tellmegen',
    category: 'Immune Support',
    photoQuery: 'dairy milk glass kitchen natural light',
    seoTitle: 'Lactose Intolerance & Genetics Explained | Atlas Blog',
  },
  {
    slug: 'are-you-at-risk-for-vitamin-d-deficiency-understanding-the-role-of-genetics',
    category: 'Immune Support',
    photoQuery: 'morning sunshine outdoors nature',
    seoTitle: 'Vitamin D & Your Genetics | Atlas Blog',
  },
  {
    slug: 'vitamin-e-an-essential-nutrient-for-oxidative-stress-prevention',
    category: 'Longevity & Anti-Aging',
    photoQuery: 'almonds olive oil avocado vitamin e',
    seoTitle: 'Vitamin E & Oxidative Stress Balance | Atlas Blog',
  },
  {
    slug: 'genetics-and-sleep-what-influence-does-your-dna-have-on-your-sleep-pattern',
    category: 'Sleep & Circadian',
    photoQuery: 'calm bedroom morning light sleep',
    seoTitle: 'Genetics & Sleep Patterns Explained | Atlas Blog',
  },
  {
    slug: 'understanding-eczema-genetic-predisposition-what-you-need-to-know',
    category: 'Recovery & Repair',
    photoQuery: 'skincare hydration cream natural',
    seoTitle: 'Skin Barrier & Genetic Predisposition | Atlas Blog',
  },
  {
    slug: 'why-some-people-can-smell-better-than-others-the-genetic-basis-of-odor-sensitivity',
    category: 'Cognitive & Mood',
    photoQuery: 'fresh herbs botanical aroma',
    seoTitle: 'The Genetics of Smell & Odor Sensitivity | Atlas Blog',
  },
  {
    slug: 'unlocking-the-mysteries-of-red-hair-the-genetic-basis',
    category: 'Longevity & Anti-Aging',
    photoQuery: 'portrait natural sunlight outdoors',
    seoTitle: 'The Genetics Behind Red Hair & MC1R | Atlas Blog',
  },
  {
    slug: 'genetics-and-diabetes-what-role-does-it-play-in-its-development',
    category: 'Metabolic & Weight',
    photoQuery: 'walking fitness outdoor park morning',
    seoTitle: 'Genetics & Metabolic Glucose Balance | Atlas Blog',
  },
  {
    slug: 'how-your-genetics-can-affect-your-response-to-this-life-changing-antidepressant',
    category: 'Cognitive & Mood',
    photoQuery: 'laboratory pharmacist glassware research',
    seoTitle: 'Pharmacogenomics & Personal Response | Atlas Blog',
  },
  {
    slug: 'what-do-genetics-tell-us-about-depression',
    category: 'Cognitive & Mood',
    photoQuery: 'calm ocean sunrise mindfulness',
    seoTitle: 'Genetics, Mood & Emotional Resilience | Atlas Blog',
  },
];

function decodeEntities(str = '') {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html = '') {
  return decodeEntities(String(html).replace(/<[^>]+>/g, ' '));
}

function splitTwoSentences(text = '') {
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length <= 2) return [text];
  const out = [];
  for (let i = 0; i < sentences.length; i += 2) {
    out.push(sentences.slice(i, i + 2).join(' '));
  }
  return out;
}

function htmlToStructuredBody(html = '', title = '', category = '') {
  const blocks = [];
  const tokenRegex = /<(h[1-4]|p|ul|ol)[^>]*>([\s\S]*?)<\/\1>/gi;
  let match;

  while ((match = tokenRegex.exec(html)) !== null) {
    const tag = match[1].toLowerCase();
    const inner = match[2];

    if (tag.startsWith('h')) {
      const txt = stripTags(inner);
      if (txt && txt.length > 2) {
        blocks.push({
          type: 'heading',
          level: tag === 'h3' || tag === 'h4' ? 3 : 2,
          content: txt,
          text: txt,
        });
      }
    } else if (tag === 'p') {
      const txt = stripTags(inner);
      if (txt && txt.length > 18) {
        for (const chunk of splitTwoSentences(txt)) {
          blocks.push({ type: 'paragraph', content: chunk, text: chunk });
        }
      }
    } else if (tag === 'ul' || tag === 'ol') {
      const items = [...inner.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)]
        .map((m) => stripTags(m[1]))
        .filter((s) => s.length > 3);
      if (items.length > 0) {
        blocks.push({ type: 'list', ordered: tag === 'ol', items });
      }
    }
  }

  const shortTopic = title.split(':')[0].split('—')[0].trim().slice(0, 48);
  if (blocks.length >= 2) {
    blocks.splice(
      2,
      0,
      { type: 'heading', level: 2, content: 'Key Concepts at a Glance', text: 'Key Concepts at a Glance' },
      {
        type: 'table',
        headers: ['Dimension', 'Key Focus', 'Why It Matters'],
        rows: [
          ['Primary Topic', shortTopic, `Core genomics pillar within ${category}`],
          ['Reader Profile', 'Everyday Wellness & Research', 'Structured for quick scanning and deeper study'],
          ['Practical Pillars', 'Lifestyle, Nutrition & Awareness', 'Daily habits interact with genetic predispositions'],
        ],
      }
    );
  }

  return blocks.slice(0, 26);
}

async function searchCommons(q) {
  const url =
    'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=' +
    encodeURIComponent(q + ' filetype:bitmap') +
    '&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1600&format=json';
  const res = await fetch(url, { headers: { 'User-Agent': 'AtlasBlogEditorial/1.0' } });
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});
  return pages
    .map((p) => p.imageinfo?.[0])
    .filter((info) => info && (info.mime === 'image/jpeg' || info.mime === 'image/png') && info.width >= 900 && info.height >= 500 && info.thumburl);
}

async function main() {
  const feedRes = await fetch('https://www.mediluxegulf.com/blogs/tellmegen-dna-test.atom', {
    headers: { 'User-Agent': 'AtlasBlogEditorial/1.0' },
  });
  if (!feedRes.ok) throw new Error('Failed to fetch Atom feed: ' + feedRes.status);
  const xml = await feedRes.text();
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);

  const entryBySlug = new Map();
  for (const e of entries) {
    const link = e.match(/<link[^>]+href="([^"]+)"/)?.[1] || '';
    const slug = link.split('/').pop();
    const rawTitle = decodeEntities((e.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] || '').replace(/<!\[CDATA\[|\]\]>/g, ''));
    const contentHtml = (e.match(/<content[^>]*>([\s\S]*?)<\/content>/)?.[1] || '').replace(/<!\[CDATA\[|\]\]>/g, '');
    const updated = e.match(/<updated>([^<]+)<\/updated>/)?.[1] || '2023-06-01T12:00:00Z';
    if (slug) entryBySlug.set(slug, { slug, title: rawTitle, contentHtml, updated });
  }

  const usedUrls = new Set();
  const batch = adminDb.batch();
  const nowIso = new Date().toISOString();
  let imported = 0;

  for (const spec of CURATED_SLUGS) {
    const entry = entryBySlug.get(spec.slug);
    if (!entry) {
      console.warn('⚠️ Entry not found in feed:', spec.slug);
      continue;
    }

    let candidates = await searchCommons(spec.photoQuery);
    for (const fb of ['healthy food nutrition', 'medical laboratory research', 'nature forest sunlight', 'microscope biology']) {
      if (candidates.some((c) => !usedUrls.has(c.thumburl))) break;
      const extra = await searchCommons(fb);
      candidates = [...candidates, ...extra];
    }

    let jpgBuf = null;
    for (const cand of candidates) {
      if (usedUrls.has(cand.thumburl)) continue;
      try {
        const imgRes = await fetch(cand.thumburl, {
          headers: { 'User-Agent': 'AtlasBlogEditorial/1.0 (https://www.atlashealth-services.com)' },
          redirect: 'follow',
        });
        const ct = imgRes.headers.get('content-type') || '';
        if (!imgRes.ok || !ct.startsWith('image/')) continue;
        const rawBuf = Buffer.from(await imgRes.arrayBuffer());
        jpgBuf = await sharp(rawBuf)
          .resize(1280, 720, { fit: 'cover', position: 'centre' })
          .modulate({ saturation: 0.9, brightness: 1.02 })
          .jpeg({ quality: 85, mozjpeg: true })
          .toBuffer();
        usedUrls.add(cand.thumburl);
        break;
      } catch {
        continue;
      }
    }
    if (!jpgBuf) throw new Error('No valid image downloaded for ' + spec.slug);

    const filePath = `public/blog-assets/${spec.slug}.jpg`;
    fs.writeFileSync(filePath, jpgBuf);

    const body = htmlToStructuredBody(entry.contentHtml, entry.title, spec.category);
    const firstPara = body.find((b) => b.type === 'paragraph')?.text || entry.title;
    const excerpt = firstPara.length > 158 ? firstPara.slice(0, 155).replace(/\s+\S*$/, '') + '…' : firstPara;
    const takeaways = body
      .filter((b) => b.type === 'paragraph')
      .slice(0, 3)
      .map((b) => b.text.split(/(?<=[.!?])\s+/)[0]);

    const ref = adminDb.collection('blogPosts').doc(spec.slug);
    batch.set(
      ref,
      {
        id: spec.slug,
        slug: spec.slug,
        title: entry.title,
        seoTitle: spec.seoTitle.slice(0, 60),
        excerpt,
        seoDescription: excerpt,
        category: spec.category,
        author: 'Atlas',
        publishDate: entry.updated.slice(0, 10),
        updatedAt: nowIso,
        readTime: Math.max(4, Math.min(8, Math.round(body.length / 3))),
        heroImageUrl: `/blog-assets/${spec.slug}.jpg?v=20261208d`,
        tags: ['tellmegen', 'dna', 'genetics', spec.category.toLowerCase()],
        clinicalTakeaways: takeaways,
        clinicalAIQuestions: [
          `What are the key takeaways from "${entry.title.slice(0, 50)}"?`,
          'How do genetic traits interact with everyday lifestyle habits?',
          'What does a DNA test tell you vs. what habits still matter most?',
        ],
        body,
        status: 'published',
        sourcePortal: 'mediluxegulf.com/blogs/tellmegen-dna-test',
      },
      { merge: true }
    );
    imported += 1;
    console.log(`✅ ${imported}/15 ${spec.slug} (${jpgBuf.length} bytes, ${body.length} blocks)`);
  }

  await batch.commit();
  console.log(`🎉 Imported ${imported} curated TellmeGen posts into Firestore!`);
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Import error:', err);
  process.exit(1);
});
