import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  _selectAtlasTopicAnchor: selectAtlasTopicAnchor,
  ATLAS_CATALOG_ANCHORS,
} = require('../functions/src/cron/mondayAuthorityBlog.js');
const { buildCommentary } = require('../functions/src/services/linkedin.service.js');

test('selectAtlasTopicAnchor avoids recently published Atlas pillars', () => {
  const recent = [
    { title: 'Skin & Hair', pillar: '24genetics-skin-hair', slug: 'skin-hair' },
    { title: 'Nutrigenomics', pillar: '24genetics-nutrition', slug: 'nutrition' },
  ];
  const anchor = selectAtlasTopicAnchor(recent, ['Tirzepatide', '24Genetics Skin & Hair'], new Date('2026-12-07T08:00:00Z'));
  assert.ok(anchor.id);
  assert.notEqual(anchor.id, '24genetics-skin-hair');
  assert.notEqual(anchor.id, '24genetics-nutrition');
  assert.ok(anchor.liveCatalogContext.includes('Tirzepatide'));
  assert.ok(ATLAS_CATALOG_ANCHORS.length >= 6);
});

test('LinkedIn buildCommentary places Atlas article URL cleanly before hashtags', () => {
  const text = buildCommentary({
    title: 'Longevity Skin & Hair Genomics',
    summary: 'Clinical precision summary.',
    url: 'https://www.atlashealth-services.com/blog/longevity-skin-hair',
    lang: 'en',
    linkedinPost: 'Most clinics still guess skincare.\n\n1. APOE\n2. CAT\n3. FBXO40\n\n#Genomics #AtlasHealth',
  });
  const linkIdx = text.indexOf('https://www.atlashealth-services.com/blog/longevity-skin-hair');
  const tagIdx = text.indexOf('#Genomics');
  assert.ok(linkIdx > 0, 'Link must be present');
  assert.ok(tagIdx > linkIdx, 'Hashtags must remain after the link');
});
