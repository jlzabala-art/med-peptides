import React from 'react';
import Link from 'next/link';
import PeptideStructureViewer from '@/components/product/PeptideStructureViewer';
import ClinicalBiomarkerRangeChart from '@/components/diagnostic/ClinicalBiomarkerRangeChart';
import { slugifyHeading } from '@/lib/blog/mdxClinicalUtils';

function isSafeHref(href = '') {
  const s = String(href || '').trim();
  return s.startsWith('/') || s.startsWith('#') || /^https?:\/\//i.test(s) || /^mailto:/i.test(s);
}

function renderInline(text = '', keyPrefix = 'in') {
  const str = String(text || '');
  const tokenRe = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  const parts = str.split(tokenRe);

  return parts.map((part, idx) => {
    if (!part) return null;
    const key = `${keyPrefix}-${idx}`;

    const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (linkMatch) {
      const label = linkMatch[1];
      const href = linkMatch[2].trim();
      if (!isSafeHref(href)) return <React.Fragment key={key}>{label}</React.Fragment>;
      const isInternal = href.startsWith('/') || href.startsWith('#');
      if (isInternal) {
        return (
          <Link key={key} href={href} style={{ color: '#1a73e8', fontWeight: 600, textDecoration: 'underline' }}>
            {label}
          </Link>
        );
      }
      return (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#1a73e8', fontWeight: 600, textDecoration: 'underline' }}
        >
          {label}
        </a>
      );
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={key} style={{ fontWeight: 700, color: '#0f172a' }}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          style={{
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: '0.88em',
            background: '#f1f5f9',
            padding: '1px 5px',
            borderRadius: '4px',
            color: '#0f172a',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function parseShortcodeAttrs(attrStr = '') {
  const props = {};
  const attrRe = /([a-zA-Z0-9_]+)\s*=\s*"([^"]*)"/g;
  let m;
  while ((m = attrRe.exec(attrStr)) !== null) {
    props[m[1]] = m[2];
  }
  return props;
}

function parseMdxBlocks(source = '') {
  const lines = String(source || '').split(/\r?\n/);
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    const shortcodeMatch = /^<(PeptideStructure|BiomarkerChart)\b([^>]*)\/?>$/.exec(trimmed);
    if (shortcodeMatch) {
      blocks.push({
        type: 'shortcode',
        name: shortcodeMatch[1],
        props: parseShortcodeAttrs(shortcodeMatch[2]),
      });
      i += 1;
      continue;
    }

    const headingMatch = /^(#{2,4})\s+(.+?)\s*$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2].replace(/[*_`~]/g, '').trim();
      blocks.push({ type: 'heading', level, text, id: slugifyHeading(text) });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', text: quoteLines.join(' ') });
      continue;
    }

    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|?\s*:?-{3,}/.test(lines[i + 1].trim())
    ) {
      const parseRow = (line) =>
        line
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = parseRow(trimmed);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{2,4})\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !(lines[i].trim().startsWith('|') && i + 1 < lines.length && /^\|?\s*:?-{3,}/.test(lines[i + 1].trim()))
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

/**
 * AtlasMdxRenderer — Pure Next-compiled React 19-safe MDX/Markdown server renderer.
 * Supports GFM tables, heading anchors, callouts, lists, and clinical shortcodes
 * without next-mdx-remote/rsc React runtime mismatches.
 */
export default function AtlasMdxRenderer({ source = '', components = {} }) {
  if (!source) return null;
  const blocks = parseMdxBlocks(source);

  return (
    <div className="atlas-mdx-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', color: '#1e293b' }}>
      {blocks.map((block, idx) => {
        if (block.type === 'shortcode') {
          if (block.name === 'PeptideStructure') {
            const Comp = components.PeptideStructure || ((props) => <PeptideStructureViewer product={props} />);
            return <Comp key={idx} {...block.props} />;
          }
          if (block.name === 'BiomarkerChart') {
            const Comp = components.BiomarkerChart || ((props) => <ClinicalBiomarkerRangeChart {...props} />);
            return <Comp key={idx} {...block.props} />;
          }
          return null;
        }

        if (block.type === 'heading') {
          const Tag = block.level === 2 ? 'h2' : block.level === 3 ? 'h3' : 'h4';
          return (
            <Tag
              key={idx}
              id={block.id}
              style={{
                color: '#003666',
                margin: '1.35rem 0 0.25rem',
                fontWeight: 750,
                lineHeight: 1.3,
                fontSize: block.level === 2 ? '1.55rem' : block.level === 3 ? '1.25rem' : '1.08rem',
                scrollMarginTop: '96px',
              }}
            >
              {block.text}
            </Tag>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={idx}
              style={{
                margin: '0.4rem 0',
                padding: '0.9rem 1.15rem',
                borderLeft: '3px solid #1a73e8',
                backgroundColor: '#f8fafc',
                borderRadius: '6px',
                color: '#334155',
                fontSize: '0.96rem',
                lineHeight: 1.65,
              }}
            >
              {renderInline(block.text, `bq-${idx}`)}
            </blockquote>
          );
        }

        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul';
          return (
            <ListTag
              key={idx}
              style={{
                margin: '0.25rem 0',
                paddingLeft: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
                lineHeight: 1.7,
              }}
            >
              {block.items.map((item, liIdx) => (
                <li key={liIdx}>{renderInline(item, `li-${idx}-${liIdx}`)}</li>
              ))}
            </ListTag>
          );
        }

        if (block.type === 'table') {
          const colCount = Math.max(block.headers.length, 1);
          return (
            <div
              key={idx}
              role="table"
              aria-label="Clinical specification matrix"
              style={{
                overflowX: 'auto',
                margin: '0.5rem 0',
                border: '1px solid #dadce0',
                borderRadius: '10px',
                background: '#ffffff',
              }}
            >
              <div style={{ minWidth: `${colCount * 145}px` }}>
                <div
                  role="row"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${colCount}, minmax(130px, 1fr))`,
                    background: '#f8fafc',
                    borderBottom: '1px solid #dadce0',
                  }}
                >
                  {block.headers.map((hdr, hIdx) => (
                    <div
                      key={hIdx}
                      role="columnheader"
                      style={{
                        padding: '10px 12px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: '#003666',
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      {renderInline(hdr, `th-${idx}-${hIdx}`)}
                    </div>
                  ))}
                </div>
                {block.rows.map((row, rIdx) => (
                  <div
                    key={rIdx}
                    role="row"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${colCount}, minmax(130px, 1fr))`,
                      borderBottom: rIdx < block.rows.length - 1 ? '1px solid #f1f5f9' : 'none',
                    }}
                  >
                    {block.headers.map((_, cIdx) => (
                      <div
                        key={cIdx}
                        role="cell"
                        style={{
                          padding: '10px 12px',
                          fontSize: '0.88rem',
                          lineHeight: 1.5,
                          color: '#334155',
                        }}
                      >
                        {renderInline(row[cIdx] || '', `td-${idx}-${rIdx}-${cIdx}`)}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          );
        }

        return (
          <p key={idx} style={{ margin: 0, lineHeight: 1.8 }}>
            {renderInline(block.text, `p-${idx}`)}
          </p>
        );
      })}
    </div>
  );
}
