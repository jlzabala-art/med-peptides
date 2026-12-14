import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  extractMdxHeadings,
  estimateReadingTimeMinutes,
  convertTiptapJsonToBlogBlocks,
} from '../src/lib/blog/mdxClinicalUtils.js';

const ROOT = process.cwd();

test('Dependabot config exists with grouped npm and github-actions schedules', () => {
  const depPath = path.join(ROOT, '.github/dependabot.yml');
  assert.ok(fs.existsSync(depPath), '.github/dependabot.yml must exist');
  const yml = fs.readFileSync(depPath, 'utf8');
  assert.ok(yml.includes('package-ecosystem: "npm"'));
  assert.ok(yml.includes('package-ecosystem: "github-actions"'));
  assert.ok(yml.includes('radix-and-ui:'));
  assert.ok(yml.includes('blog-and-mdx:'));
});

test('MDX clinical utilities extract TOC headings, reading time, and Tiptap blocks', () => {
  const md = `## Clinical Mechanism\nBPC-157 modulates angiogenesis.\n\n### Dosing Considerations\nStandard research protocols.`;
  const headings = extractMdxHeadings(md);
  assert.equal(headings.length, 2);
  assert.equal(headings[0].id, 'clinical-mechanism');
  assert.equal(headings[1].level, 3);

  assert.equal(estimateReadingTimeMinutes('word '.repeat(450)), 3);

  const blocks = convertTiptapJsonToBlogBlocks({
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Overview' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Evidence summary.' }] },
      {
        type: 'bulletList',
        content: [
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Point A' }] }] },
        ],
      },
    ],
  });
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[2].type, 'list');
  assert.deepEqual(blocks[2].items, ['Point A']);
});

test('AtlasBlogEditor and AtlasMdxRenderer components exist', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'src/components/blog/AtlasBlogEditor.jsx')));
  assert.ok(fs.existsSync(path.join(ROOT, 'src/components/blog/AtlasMdxRenderer.jsx')));
});
