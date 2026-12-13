'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from '@/lib/icons';

/**
 * BlogPagination — GCP Console-style pager (desktop) + progressive "Load more" (mobile).
 * ─────────────────────────────────────────────────────────────────────────────
 * Desktop/laptop:  [Articles per page 12 ▾]   1–12 of 87   ‹  1 2 3 … 8  ›
 * Mobile:          "Showing 12 of 87" + thin progress bar + full-width "Load more" (44px tap target)
 *
 * Pure presentational component — the parent owns page / pageSize state (URL-synced).
 */
export const BLOG_PAGE_SIZES = [12, 24, 48];

function buildPageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= total - 2) [total - 1, total - 2, total - 3].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(`gap-${p}`);
    out.push(p);
  });
  return out;
}

const btnBase = {
  minWidth: 34,
  height: 34,
  padding: '0 8px',
  borderRadius: 6,
  border: '1px solid transparent',
  background: 'transparent',
  color: '#3c4043',
  fontSize: '0.8rem',
  fontWeight: 600,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
};

export default function BlogPagination({
  isMobile = false,
  totalItems = 0,
  page = 1,
  pageSize = 12,
  visibleCount = 0,
  onPageChange,
  onPageSizeChange,
  onLoadMore,
  isEs = false,
}) {
  if (totalItems <= 0) return null;

  // ── Mobile: progressive disclosure with "Load more" ──
  if (isMobile) {
    const shown = Math.min(visibleCount, totalItems);
    const pct = Math.round((shown / totalItems) * 100);
    const remaining = totalItems - shown;
    return (
      <nav
        aria-label={isEs ? 'Paginación de artículos' : 'Article pagination'}
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '4px 0 8px' }}
      >
        <span style={{ fontSize: '0.78rem', color: '#5f6368' }} aria-live="polite">
          {isEs ? `Mostrando ${shown} de ${totalItems} artículos` : `Showing ${shown} of ${totalItems} articles`}
        </span>
        <div style={{ width: 'min(240px, 70%)', height: 3, borderRadius: 999, background: '#e8eaed', overflow: 'hidden' }} aria-hidden="true">
          <div style={{ width: `${pct}%`, height: '100%', background: '#1a73e8', transition: 'width 0.25s ease' }} />
        </div>
        {remaining > 0 && (
          <button
            type="button"
            className="gcp-btn-secondary"
            onClick={onLoadMore}
            style={{ width: '100%', minHeight: 44, fontSize: '0.85rem', fontWeight: 600 }}
          >
            {isEs
              ? `Cargar ${Math.min(pageSize, remaining)} artículos más`
              : `Load ${Math.min(pageSize, remaining)} more articles`}
          </button>
        )}
      </nav>
    );
  }

  // ── Desktop / laptop: GCP table-style pager ──
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);
  const pageList = buildPageList(page, totalPages);

  return (
    <nav
      aria-label={isEs ? 'Paginación de artículos' : 'Article pagination'}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
        padding: '8px 14px',
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: 10,
      }}
    >
      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.75rem', color: '#5f6368' }}>
        {isEs ? 'Artículos por página' : 'Articles per page'}
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange?.(Number(e.target.value))}
          style={{ height: 30, padding: '0 6px', borderRadius: 6, border: '1px solid #dadce0', fontSize: '0.75rem', color: '#3c4043', background: '#fff' }}
        >
          {BLOG_PAGE_SIZES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>

      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.78rem', color: '#3c4043', fontVariantNumeric: 'tabular-nums' }} aria-live="polite">
          {start}–{end} {isEs ? 'de' : 'of'} {totalItems}
        </span>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
          <button
            type="button"
            onClick={() => onPageChange?.(page - 1)}
            disabled={page <= 1}
            aria-label={isEs ? 'Página anterior' : 'Previous page'}
            style={{ ...btnBase, opacity: page <= 1 ? 0.35 : 1, cursor: page <= 1 ? 'default' : 'pointer' }}
          >
            <ChevronLeft size={16} />
          </button>
          {pageList.map((p) =>
            typeof p === 'string' ? (
              <span key={p} style={{ padding: '0 4px', color: '#9aa0a6', fontSize: '0.8rem' }}>…</span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange?.(p)}
                aria-current={p === page ? 'page' : undefined}
                style={{
                  ...btnBase,
                  border: p === page ? '1px solid #1a73e8' : '1px solid transparent',
                  background: p === page ? '#e8f0fe' : 'transparent',
                  color: p === page ? '#1a73e8' : '#3c4043',
                }}
              >
                {p}
              </button>
            )
          )}
          <button
            type="button"
            onClick={() => onPageChange?.(page + 1)}
            disabled={page >= totalPages}
            aria-label={isEs ? 'Página siguiente' : 'Next page'}
            style={{ ...btnBase, opacity: page >= totalPages ? 0.35 : 1, cursor: page >= totalPages ? 'default' : 'pointer' }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </nav>
  );
}
