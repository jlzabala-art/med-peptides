"use client";

import React, { useState } from 'react';
import { ChevronDown, BookOpen } from '@/lib/icons';
import './JournalSidebar.css';

/** Mobile collapsible Table of Contents rendered above the article on long guides (>= 5 sections). */
export function MobileArticleToc({ headings = [], activeId, isEs = false }) {
  const [open, setOpen] = useState(false);
  if (!headings || headings.length < 5) return null;
  return (
    <div className="jrn-mobile-toc">
      <button type="button" className="jrn-mobile-toc-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <BookOpen size={15} color="#1a73e8" /> {isEs ? 'En este artículo' : 'In this article'} ({headings.length})
        </span>
        <ChevronDown size={15} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
      </button>
      {open && (
        <div className="jrn-mobile-toc-body">
          <ul className="jrn-toc-list">
            {headings.map((h) => (
              <li key={h.id}>
                <a
                  href={`#${h.id}`}
                  className={`jrn-toc-link ${h.level === 3 ? 'is-sub' : ''} ${activeId === h.id ? 'is-active' : ''}`}
                  onClick={() => setOpen(false)}
                >
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * JournalSidebar — Deprecated right-rail placeholder kept for compatibility
 * with BlogPostPage imports; mobile TOC is exported via `MobileArticleToc`.
 */
export default function JournalSidebar() {
  return null;
}
