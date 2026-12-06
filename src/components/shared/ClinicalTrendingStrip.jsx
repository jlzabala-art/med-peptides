'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { TrendingUp, ArrowRight, FlaskConical } from 'lucide-react';
import { getTrendingItems } from '@/services/algoliaRecommendService';
import { trackSearchClick } from '@/services/algoliaInsights';

/**
 * ClinicalTrendingStrip
 * ─────────────────────────────────────────────────────────────────────────────
 * Reusable Trending Formulations discovery strip powered by Algolia Recommend
 * (`trending-items`) with automatic fallback to the `products_popular` replica.
 * Uses clean clinical language only (zero internal engine branding per AGENTS.md).
 */
export default function ClinicalTrendingStrip({
  facetName = '',
  facetValue = '',
  maxItems = 4,
  lang = 'en',
  title = '',
  compact = false,
  onSelectItem = null,
}) {
  const [items, setItems] = useState([]);
  const isEs = (lang || '').startsWith('es');

  useEffect(() => {
    let active = true;
    getTrendingItems({
      facetName,
      facetValue,
      maxRecommendations: maxItems,
    })
      .then((hits) => {
        if (active && Array.isArray(hits)) {
          setItems(hits.slice(0, maxItems));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [facetName, facetValue, maxItems]);

  if (!items.length) return null;

  const heading = title || (isEs ? 'Formulaciones Más Solicitadas' : 'Most Prescribed Formulations');

  return (
    <div
      style={{
        padding: compact ? '0.65rem' : '1rem',
        borderRadius: '12px',
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '0.6rem', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#003666' }}>
        <TrendingUp size={13} color="#16a34a" />
        <span>{heading}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: compact ? 'repeat(auto-fit, minmax(150px, 1fr))' : 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.5rem' }}>
        {items.map((hit, idx) => {
          const slug = hit.slug || hit.canonicalKey || hit.objectID || hit.id;
          const name = hit.canonicalName || hit.name || hit.title || slug;
          const href = `/p/${encodeURIComponent(slug)}`;

          const handleClick = () => {
            if (hit.objectID) {
              trackSearchClick({
                indexName: 'products',
                objectID: hit.objectID,
                position: idx + 1,
                eventName: 'Trending Formulation Clicked',
              });
            }
            if (onSelectItem) onSelectItem(href, hit);
          };

          if (onSelectItem) {
            return (
              <button
                key={hit.objectID || slug}
                type="button"
                onClick={handleClick}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                  padding: '0.55rem 0.7rem',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  textAlign: 'left',
                  cursor: 'pointer',
                  color: '#0f172a',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {name}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {hit.category || 'Clinical Peptide'}
                  </div>
                </div>
                <ArrowRight size={12} color="#1a73e8" style={{ flexShrink: 0 }} />
              </button>
            );
          }

          return (
            <Link
              key={hit.objectID || slug}
              href={href}
              onClick={handleClick}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '4px',
                padding: '0.7rem',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                background: '#ffffff',
                textDecoration: 'none',
                color: '#0f172a',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>
                <FlaskConical size={12} color="#1a73e8" />
                <span>{hit.category || 'Formulation'}</span>
              </div>
              <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>{name}</div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', fontWeight: 600, color: '#1a73e8' }}>
                <span>{isEs ? 'Ver monografía' : 'View monograph'}</span>
                <ArrowRight size={11} />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
