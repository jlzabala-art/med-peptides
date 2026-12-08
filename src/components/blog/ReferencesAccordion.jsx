'use client';

import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ExternalLink } from '@/lib/icons';

function extractReferences(post) {
  if (Array.isArray(post?.references) && post.references.length > 0) {
    return post.references.map((r) =>
      typeof r === 'string' ? { title: r, url: null } : { title: r.title || r.citation || r.url, url: r.url || null, pmid: r.pmid || null }
    );
  }
  const found = [];
  const seen = new Set();
  const bodyText = JSON.stringify(post?.body || '');
  const pmidMatches = bodyText.match(/PMID:\s*(\d{6,9})/gi) || [];
  for (const m of pmidMatches) {
    const id = m.replace(/\D/g, '');
    if (id && !seen.has(id)) {
      seen.add(id);
      found.push({ title: `PubMed Reference · PMID ${id}`, url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`, pmid: id });
    }
  }
  const doiMatches = bodyText.match(/10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+/g) || [];
  for (const doi of doiMatches) {
    if (!seen.has(doi)) {
      seen.add(doi);
      found.push({ title: `DOI: ${doi}`, url: `https://doi.org/${doi}` });
    }
  }
  return found;
}

/**
 * ReferencesAccordion — Collapsible PubMed / DOI citations block at the bottom of an article.
 */
export default function ReferencesAccordion({ post, isEs = false }) {
  const [open, setOpen] = useState(false);
  const refs = useMemo(() => extractReferences(post), [post]);

  if (!refs.length) return null;

  return (
    <div style={{ marginTop: '1.75rem', border: '1px solid #e2e8f0', borderRadius: '10px', background: '#f8fafc', overflow: 'hidden' }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          fontSize: '0.82rem',
          fontWeight: 700,
          color: '#334155',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <BookOpen size={14} color="#1a73e8" />
          {isEs ? `Referencias Científicas (${refs.length})` : `Scientific References (${refs.length})`}
        </span>
        <ChevronDown size={15} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
      </button>

      {open && (
        <ol style={{ margin: 0, padding: '0 16px 14px 32px', display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.8rem', color: '#475569' }}>
          {refs.map((r, i) => (
            <li key={i} style={{ lineHeight: 1.45 }}>
              {r.url ? (
                <a href={r.url} target="_blank" rel="noopener noreferrer" style={{ color: '#1a73e8', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span>{r.title}</span>
                  <ExternalLink size={11} />
                </a>
              ) : (
                <span>{r.title}</span>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
