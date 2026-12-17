/**
 * Pure ESM utilities for Atlas Health's Clinical Journal (MDX + Tiptap).
 * Kept free of JSX and @/ aliases so Node's native test runner can import directly.
 */

export function slugifyHeading(text = '') {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/**
 * Extracts H2 and H3 headings from Markdown/MDX source for automatic Table of Contents.
 */
export function extractMdxHeadings(markdown = '') {
  const lines = String(markdown || '').split(/\r?\n/);
  const headings = [];
  for (const line of lines) {
    const match = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const level = match[1].length;
    const text = match[2].replace(/[*_`~]/g, '').trim();
    if (!text) continue;
    headings.push({
      level,
      text,
      id: slugifyHeading(text),
    });
  }
  return headings;
}

/**
 * Estimates reading time in minutes (200 wpm, minimum 1 min).
 */
export function estimateReadingTimeMinutes(text = '') {
  const words = String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function collectText(node) {
  if (!node) return '';
  if (typeof node.text === 'string') return node.text;
  if (Array.isArray(node.content)) {
    return node.content.map(collectText).join('');
  }
  return '';
}

/**
 * Converts Tiptap ProseMirror JSON document into Atlas's canonical `post.body`
 * block array (`heading`, `paragraph`, `list`) so articles remain 100% compatible
 * with existing /blog/[slug] views and exportBlogBriefPdf.
 */
export function convertTiptapJsonToBlogBlocks(doc) {
  if (!doc || !Array.isArray(doc.content)) return [];
  const blocks = [];

  for (const node of doc.content) {
    if (!node) continue;
    if (node.type === 'heading') {
      const content = collectText(node).trim();
      if (content) {
        blocks.push({
          type: 'heading',
          level: node.attrs?.level || 2,
          content,
        });
      }
    } else if (node.type === 'paragraph') {
      const content = collectText(node).trim();
      if (content) {
        blocks.push({ type: 'paragraph', content });
      }
    } else if (node.type === 'blockquote') {
      const content = collectText(node).trim();
      if (content) {
        blocks.push({ type: 'callout', text: content });
      }
    } else if (node.type === 'bulletList' || node.type === 'orderedList') {
      const items = (node.content || [])
        .map((li) => collectText(li).trim())
        .filter(Boolean);
      if (items.length > 0) {
        blocks.push({ type: 'list', ordered: node.type === 'orderedList', items });
      }
    } else if (node.type === 'table') {
      const rawRows = (node.content || []).filter((r) => r?.type === 'tableRow');
      if (rawRows.length >= 2) {
        const toRowCells = (row) => (row.content || []).map((cell) => collectText(cell).trim());
        const headers = toRowCells(rawRows[0]);
        const rows = rawRows.slice(1).map(toRowCells);
        if (headers.some(Boolean) && rows.length > 0) {
          blocks.push({ type: 'table', headers, rows });
        }
      }
    }
  }

  return blocks;
}

/**
 * Serializes canonical `post.body` blocks into GitHub-flavored MDX/Markdown
 * so Tiptap drafts render via AtlasMdxRenderer with TOC & styling intact.
 */
export function convertBlogBlocksToMdx(blocks = []) {
  if (!Array.isArray(blocks) || blocks.length === 0) return '';
  return blocks
    .map((block) => {
      if (!block || typeof block !== 'object') return '';
      if (block.type === 'heading' && (block.content || block.text)) {
        const hashes = '#'.repeat(Math.min(Math.max(Number(block.level) || 2, 2), 4));
        return `${hashes} ${block.content || block.text}`;
      }
      if (block.type === 'paragraph' && (block.content || block.text)) {
        return String(block.content || block.text).trim();
      }
      if (block.type === 'callout' && (block.text || block.content)) {
        return `> ${String(block.text || block.content).trim()}`;
      }
      if (block.type === 'list' && Array.isArray(block.items) && block.items.length > 0) {
        return block.items
          .map((item, idx) => (block.ordered ? `${idx + 1}. ${item}` : `- ${item}`))
          .join('\n');
      }
      if (block.type === 'table' && Array.isArray(block.headers) && Array.isArray(block.rows)) {
        const hdr = `| ${block.headers.join(' | ')} |`;
        const sep = `| ${block.headers.map(() => '---').join(' | ')} |`;
        const bodyRows = block.rows.map((r) => `| ${(Array.isArray(r) ? r : []).join(' | ')} |`);
        return [hdr, sep, ...bodyRows].join('\n');
      }
      return '';
    })
    .filter(Boolean)
    .join('\n\n');
}

/**
 * Normalizes stored readTime ("6 min read", 6, or missing) to a positive integer
 * number of minutes, falling back to estimateReadingTimeMinutes(fallbackContent).
 */
export function normalizeReadTimeMinutes(readTime, fallbackContent = '') {
  if (typeof readTime === 'number' && Number.isFinite(readTime) && readTime > 0) {
    return Math.max(1, Math.round(readTime));
  }
  if (typeof readTime === 'string') {
    const match = /(\d+)/.exec(readTime);
    if (match && Number(match[1]) > 0) {
      return Math.max(1, Number(match[1]));
    }
  }
  if (Array.isArray(fallbackContent)) {
    const joined = fallbackContent
      .map((b) => {
        if (!b) return '';
        const itemsText = Array.isArray(b.items) ? b.items.join(' ') : '';
        return [b.content, b.text, itemsText].filter(Boolean).join(' ');
      })
      .join(' ');
    return estimateReadingTimeMinutes(joined);
  }
  return estimateReadingTimeMinutes(String(fallbackContent || ''));
}
