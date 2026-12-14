/**
 * socialMedia.test.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Regression guards for Admin → Social Media (LinkedIn publishing).
 *
 * 1. withApiHandler routes must use `body` / `searchParams` (never `request`).
 *    Destructuring `request` caused "Cannot read properties of undefined
 *    (reading 'json')" on Post / Save Copy / Generate / Delete.
 * 2. fetchJson turns non-JSON (HTML 504) responses into readable errors.
 * 3. LinkedIn copy helpers (prompt, lint, link insertion).
 */

import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { fetchJson } from '../src/lib/http/fetchJson.js';
import { buildLinkedInCopyPrompt, lintLinkedInCopy, normaliseHashtags, cleanGeneratedCopy } from '../src/lib/social/linkedinCopy.js';
import { buildInstagramCopyPrompt, lintInstagramCopy } from '../src/lib/social/instagramCopy.js';
import { composeFinalCommentary, linkedInStatusOf, instagramStatusOf } from '../src/components/admin/social/socialHelpers.js';
import { buildEditorialImagePrompt } from '../src/lib/social/editorialImageGenerator.server.js';
import { normalizeBlogCategory, groupPostsByCategory, findBestMatchingPost, getB2BNextStepForCategory, deriveEvidenceLevel } from '../src/config/blogCategories.js';
import { extractClinicalTakeaways } from '../src/utils/exportBlogBriefPdf.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/route\.(js|jsx|ts)$/.test(name)) out.push(full);
  }
  return out;
}

test('withApiHandler routes never destructure a non-existent `request` key', () => {
  const offenders = walk(path.join(root, 'src/app/api')).filter((file) => {
    const src = readFileSync(file, 'utf8');
    return src.includes('withApiHandler(') && /async\s*\(\s*\{[^}]*\brequest\b[^}]*\}\s*\)/.test(src);
  });
  assert.deepEqual(offenders.map((f) => path.relative(root, f)), []);
});

test('fetchJson surfaces HTML gateway timeouts as readable errors', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response('<html>504 Gateway Timeout</html>', { status: 504 });
  try {
    await assert.rejects(fetchJson('/x'), (err) => {
      assert.equal(err.status, 504);
      assert.equal(err.code, 'TIMEOUT');
      assert.ok(!/Unexpected token/.test(err.message));
      return true;
    });
  } finally {
    globalThis.fetch = original;
  }
});

test('fetchJson rejects ok:false payloads with the server message', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ ok: false, code: 'LINKEDIN_TOKEN_EXPIRED', error: 'Token expired' }), { status: 400 });
  try {
    await assert.rejects(fetchJson('/x'), { message: 'Token expired', code: 'LINKEDIN_TOKEN_EXPIRED' });
  } finally {
    globalThis.fetch = original;
  }
});

test('LinkedIn prompt embeds format, compliance and hashtags', () => {
  const prompt = buildLinkedInCopyPrompt({ title: 'BPC-157 evidence', tags: ['Peptides', 'Longevity Medicine'] }, { tone: 'short' });
  assert.match(prompt, /<=135 chars/);
  assert.match(prompt, /No cure claims/);
  assert.match(prompt, /#Peptides #LongevityMedicine #AtlasHealth/);
  assert.match(prompt, /400–650/);
});

test('hashtags are normalised, unique and capped at 3', () => {
  const tags = normaliseHashtags(['A b', 'A b', 'C', 'Dd', 'Ee', 'Ff', 'Gg']);
  assert.ok(tags.length <= 3);
  assert.equal(new Set(tags).size, tags.length);
  assert.ok(tags.every((t) => /^#[A-Za-z0-9]+$/.test(t)));
});

test('link is inserted above the trailing hashtag line', () => {
  const out = composeFinalCommentary('Hook\n\nBody?\n\n#A #B #C', 'https://x.com/blog/a');
  const lines = out.split('\n').filter(Boolean);
  assert.equal(lines.at(-1), '#A #B #C');
  assert.match(lines.at(-2), /https:\/\/x\.com\/blog\/a/);
});

test('lint flags URLs and long hooks, passes a well-formed post', () => {
  const good = `${'Short hook.'}\nWhy it matters.\n\n${'→ insight '.repeat(50)}\n\nWhat do you see in clinic?\n\n#A #B #C`;
  assert.ok(lintLinkedInCopy(good).every((c) => c.ok), JSON.stringify(lintLinkedInCopy(good)));
  const bad = lintLinkedInCopy(`${'x'.repeat(200)}\nhttps://example.com\nLet us delve into this game-changer.`);
  assert.equal(bad.find((c) => c.id === 'hook').ok, false);
  assert.equal(bad.find((c) => c.id === 'nourl').ok, false);
  assert.equal(bad.find((c) => c.id === 'slop').ok, false);
});

test('cleanGeneratedCopy strips fences and markdown bold', () => {
  assert.equal(cleanGeneratedCopy('```text\n**Hook**\n\n\n\nBody\n```'), 'Hook\n\nBody');
});

test('status mapping follows the unified taxonomy', () => {
  assert.equal(linkedInStatusOf({ id: '1', linkedInShared: true }).status, 'active');
  assert.equal(linkedInStatusOf({ id: '1', linkedInPublishStatus: 'failed' }).status, 'failed');
  assert.equal(linkedInStatusOf({ id: '1' }, { publishingId: '1' }).status, 'processing');
  assert.equal(linkedInStatusOf({ id: '1' }).status, 'pending');
});

test('blog categories normalize legacy & cron categories consistently', () => {
  assert.equal(normalizeBlogCategory('Immune Support').id, 'immune');
  assert.equal(normalizeBlogCategory('Hormone Optimization').id, 'hormonal');
  assert.equal(normalizeBlogCategory('Peptide Therapeutics').id, 'recovery');
  assert.equal(normalizeBlogCategory('Clinical Operations').id, 'clinical-ops');
});

test('groupPostsByCategory excludes drafts and groups by canonical category', () => {
  const groups = groupPostsByCategory([
    { slug: 'a', title: 'A', category: 'Immune Support', status: 'published' },
    { slug: 'b', title: 'B', category: 'Hormone Optimization', status: 'published' },
    { slug: 'c', title: 'C', category: 'Immune Support', status: 'draft' },
  ]);
  assert.equal(groups.length, 2);
  assert.equal(groups.find((g) => g.id === 'immune').posts.length, 1);
});

test('findBestMatchingPost prioritizes topic match and falls back to most recent', () => {
  const posts = [
    { slug: 'old-bpc', title: 'BPC-157 Clinical Review', category: 'Recovery & Repair', tags: ['bpc-157'], publishDate: '2026-01-01', status: 'published' },
    { slug: 'newest', title: 'NAD+ Cellular Protocols', category: 'Longevity & Anti-Aging', tags: ['nad'], publishDate: '2026-06-01', status: 'published' },
  ];
  const matched = findBestMatchingPost(posts, ['BPC-157', 'peptides']);
  assert.equal(matched.post.slug, 'old-bpc');
  assert.equal(matched.matched, true);

  const fallback = findBestMatchingPost(posts, ['unrelated-topic']);
  assert.equal(fallback.post.slug, 'newest');
  assert.equal(fallback.matched, false);
});

test('extractClinicalTakeaways extracts up to 3 points and respects explicit takeaways', () => {
  const explicit = extractClinicalTakeaways({ takeaways: ['Point 1', 'Point 2'] });
  assert.deepEqual(explicit, ['Point 1', 'Point 2']);

  const auto = extractClinicalTakeaways({
    body: [
      { type: 'heading', content: 'Mechanism' },
      { type: 'paragraph', content: 'Thymosin modulates T-cell maturation. More detail follows.' },
      { type: 'heading', content: 'Safety' },
      { type: 'paragraph', content: 'Well tolerated across clinical cohorts.' },
    ],
  });
  assert.equal(auto.length, 2);
  assert.match(auto[0], /^Mechanism:/);
});

test('getB2BNextStepForCategory routes hormonal to pellets and longevity to Discover', () => {
  assert.equal(getB2BNextStepForCategory('hormonal', true).href, '/pricing/pellets');
  assert.equal(getB2BNextStepForCategory('longevity', false).href, '/discover');
});

test('deriveEvidenceLevel classifies RCT, observational, and mechanistic articles', () => {
  assert.equal(deriveEvidenceLevel({ title: 'Randomized placebo-controlled trial of BPC-157' }).id, 'human-rct');
  assert.equal(deriveEvidenceLevel({ title: 'Retrospective cohort review of GLP-1' }).id, 'observational');
  assert.equal(deriveEvidenceLevel({ title: 'Thymic peptide pathways in T-cell signaling' }).id, 'mechanistic');
});

test('buildEditorialImagePrompt enforces natural photography and forbids AI-slop text/3D renders', () => {
  for (let i = 0; i < 4; i++) {
    const prompt = buildEditorialImagePrompt('Retatrutide', i);
    assert.match(prompt, /NO text/i);
    assert.match(prompt, /Retatrutide/);
  }
});

test('Instagram prompt embeds @mediluxegulf, 105-char hook rule, no raw URLs, and brand hashtags', () => {
  const prompt = buildInstagramCopyPrompt({
    title: 'Cellular Longevity Protocols',
    tags: ['Longevity', 'Skincare'],
    excerpt: 'Clinical overview.',
  });
  assert.match(prompt, /@mediluxegulf/);
  assert.match(prompt, /<= 105 characters/);
  assert.match(prompt, /Do NOT put raw URLs/i);
  assert.match(prompt, /#MediluxeGulf #AtlasHealth/);
});

test('lintInstagramCopy passes well-formed captions and flags long hooks or missing bio CTA', () => {
  const good = [
    'Cellular longevity begins with barrier recovery.',
    '',
    '• Bioactive peptides support collagen synthesis.',
    '• Precision diagnostics personalize skincare routines.',
    '• Clinical testing guides daily micronutrient balance.',
    '',
    'Read the full guide via the link in bio • @mediluxegulf',
    '',
    '#MediluxeGulf #AtlasHealth #LongevityMedicine #Skincare',
  ].join('\n');
  assert.ok(lintInstagramCopy(good).every((c) => c.ok), JSON.stringify(lintInstagramCopy(good)));

  const bad = lintInstagramCopy(`${'x'.repeat(160)}\nShort caption without hashtags or domain CTA.`);
  assert.equal(bad.find((c) => c.id === 'hook').ok, false);
  assert.equal(bad.find((c) => c.id === 'cta').ok, false);
});

test('instagramStatusOf maps cover-missing, shared, failed, processing, and queued states', () => {
  assert.equal(instagramStatusOf({ id: '1' }).status, 'inactive');
  assert.equal(instagramStatusOf({ id: '1', heroImageUrl: 'https://cdn.example.com/a.jpg' }).status, 'pending');
  assert.equal(instagramStatusOf({ id: '1', instagramShared: true }).status, 'active');
  assert.equal(instagramStatusOf({ id: '1', instagramPublishStatus: 'failed' }).status, 'failed');
  assert.equal(instagramStatusOf({ id: '1' }, { publishingId: '1' }).status, 'processing');
});

test('CommonJS Instagram service validates tokens and formats captions', () => {
  const require = createRequire(import.meta.url);
  const igService = require('../functions/src/services/instagram.service.js');

  assert.equal(igService.hasValidInstagramToken(null), false);
  assert.equal(igService.hasValidInstagramToken({ accessToken: 'tok', igUserId: '123', expiresAt: new Date(Date.now() - 1000) }), false);
  assert.equal(igService.hasValidInstagramToken({ accessToken: 'tok', igUserId: '123', expiresAt: new Date(Date.now() + 86400_000) }), true);

  const formatted = igService.formatInstagramCaption({
    title: 'Peptide Longevity Guide',
    excerpt: 'Key cellular findings.',
    tags: ['Longevity', 'Peptides'],
  });
  assert.match(formatted, /Peptide Longevity Guide/);
  assert.match(formatted, /@mediluxegulf/);
  assert.match(formatted, /#MediluxeGulf/);
});

test('Cloud Functions entrypoints export Instagram triggers and scheduled crons', () => {
  const triggersIndex = readFileSync(path.join(root, 'functions-triggers/index.js'), 'utf8');
  const cronIndex = readFileSync(path.join(root, 'functions-cron/index.js'), 'utf8');
  assert.match(triggersIndex, /exports\.instagramAutoPost\s*=/);
  assert.match(cronIndex, /exports\.instagramQueuePublish\s*=/);
  assert.match(cronIndex, /exports\.instagramTokenRefresh\s*=/);
});
