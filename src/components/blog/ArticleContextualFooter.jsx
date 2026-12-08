'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  Check,
  FileDown,
  Link as LinkIcon,
  Share2,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
} from '@/lib/icons';
import { normalizeBlogCategory } from '@/config/blogCategories';
import { fetchAlgoliaRecommendations, sendAlgoliaInsightsEvent } from '@/services/algolia/recommendClient';
import BriefsSubscribeBar from './BriefsSubscribeBar';
import './JournalSidebar.css';

/**
 * ArticleContextualFooter
 * ─────────────────────────────────────────────────────────────────────────────
 * Clean 2-zone post footer + Floating Blog Dock matching the platform's GCP UX:
 * 1. Symmetric 3-column "Related Reading" grid (no internal labels or orphan boxes)
 * 2. Compact Digest subscribe + minimal legal row
 * 3. Floating Bottom Dock with article context, Listen, Save, PDF, Share, Standards, and Ask Atlas AI
 */
export default function ArticleContextualFooter({
  post,
  allPosts = [],
  isEs = false,
  isListening = false,
  onToggleListen = null,
  saved = false,
  onToggleSave = null,
  onExportPdf = null,
  onOpenEditorial = null,
}) {
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [recommended, setRecommended] = useState([]);

  useEffect(() => {
    let active = true;
    if (!post?.slug) return undefined;
    sendAlgoliaInsightsEvent({
      eventType: 'view',
      eventName: 'Blog Article Viewed',
      objectIDs: [post.slug],
    });
    fetchAlgoliaRecommendations({
      objectID: post.slug,
      maxRecommendations: 3,
      fallbackQuery: post.category || post.title || '',
    }).then((hits) => {
      if (active && Array.isArray(hits)) {
        setRecommended(hits.filter((h) => h.objectID !== post.slug).slice(0, 3));
      }
    });
    return () => {
      active = false;
    };
  }, [post?.slug, post?.category, post?.title]);

  // Unified symmetric 3-column Related Reading list (combine Algolia + same-category posts)
  const relatedCards = useMemo(() => {
    const seen = new Set([post?.slug]);
    const out = [];

    for (const item of recommended) {
      const slug = item.slug || item.objectID;
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      out.push({
        key: slug,
        href: item.url || `/blog/${slug}`,
        title: item.title || item.name || slug,
        category: item.category || (isEs ? 'Artículo' : 'Article'),
      });
      if (out.length >= 3) return out;
    }

    const published = (allPosts || []).filter((p) => p && p.status !== 'draft' && p.slug);
    const currentCatId = normalizeBlogCategory(post?.category).id;
    const ordered = [
      ...published.filter((p) => normalizeBlogCategory(p.category).id === currentCatId),
      ...published,
    ];
    for (const p of ordered) {
      if (seen.has(p.slug)) continue;
      seen.add(p.slug);
      const c = normalizeBlogCategory(p.category);
      out.push({
        key: p.slug,
        href: `/blog/${p.slug}`,
        title: p.title,
        category: isEs && c.shortLabelEs ? c.shortLabelEs : c.shortLabel,
      });
      if (out.length >= 3) break;
    }
    return out;
  }, [recommended, allPosts, post?.slug, post?.category, isEs]);

  const canonicalUrl = `https://www.atlashealth-services.com/blog/${post?.slug || ''}`;

  const copyLink = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    navigator.clipboard.writeText(canonicalUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
      setShareOpen(false);
    }).catch(() => {});
  };

  const handleOpenArticleAi = () => {
    if (typeof window === 'undefined') return;
    const topic = post?.title || 'this article';
    window.dispatchEvent(
      new CustomEvent('open-clinical-ai', {
        detail: {
          query: isEs
            ? `Resume los puntos clave y explicaciones sencillas de: "${topic}"`
            : `Summarize the key takeaways and plain-language explanation of: "${topic}"`,
          autoSend: false,
          displayText: topic,
        },
      })
    );
  };

  return (
    <>
      <footer className="acf-root" aria-label="Article navigation and digest" style={{ paddingBottom: 92 }}>
        <div className="acf-inner">
          {relatedCards.length > 0 && (
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #dadce0',
                borderRadius: '12px',
                padding: '16px 18px',
                marginBottom: '16px',
              }}
            >
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '10px' }}>
                {isEs ? 'Lecturas Relacionadas' : 'Related Reading'}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                {relatedCards.map((card) => (
                  <Link
                    key={card.key}
                    href={card.href}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: '8px',
                      background: '#f8f9fa',
                      border: '1px solid #dadce0',
                      textDecoration: 'none',
                      color: '#202124',
                    }}
                  >
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, lineHeight: 1.38, marginBottom: '6px' }}>
                      {card.title}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#5f6368', fontWeight: 600 }}>
                      {isEs ? 'Leer artículo →' : 'Read article →'}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <BriefsSubscribeBar isEs={isEs} source={`post:${post?.slug || 'unknown'}`} />

          <div className="acf-legal">
            <span>© {new Date().getFullYear()} Atlas Health Services · Atlas Blog</span>
            <div className="acf-legal-links">
              {post?.linkedInShared && post?.linkedInPostId && (
                <a href={`https://www.linkedin.com/feed/update/${post.linkedInPostId}`} target="_blank" rel="noopener noreferrer">
                  {isEs ? 'Ver en LinkedIn ↗' : 'View on LinkedIn ↗'}
                </a>
              )}
              <Link href="/blog">{isEs ? 'Todos los Artículos' : 'All Articles'}</Link>
              <Link href="/discover">{isEs ? 'Explorar' : 'Discover'}</Link>
              <Link href="/privacy">{isEs ? 'Privacidad' : 'Privacy'}</Link>
              <Link href="/terms">{isEs ? 'Términos' : 'Terms'}</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* ── Floating Blog Context Dock (matches /p/* and /pricing/* GCP UX) ── */}
      <div
        role="region"
        aria-label="Article quick actions"
        style={{
          position: 'fixed',
          bottom: 14,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 90,
          width: 'min(940px, calc(100% - 24px))',
          background: 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(10px)',
          border: '1px solid #dadce0',
          borderRadius: 14,
          boxShadow: '0 8px 28px rgba(15, 23, 42, 0.12)',
          padding: '8px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: '1 1 200px' }}>
          <span
            style={{
              fontSize: '0.66rem',
              fontWeight: 800,
              color: '#1a73e8',
              background: '#e8f0fe',
              padding: '2px 7px',
              borderRadius: 6,
              letterSpacing: '0.04em',
              flexShrink: 0,
            }}
          >
            ATLAS BLOG
          </span>
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: 600,
              color: '#202124',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={post?.title || ''}
          >
            {post?.title || ''}
          </span>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', position: 'relative' }}>
          {onToggleListen && (
            <button
              type="button"
              className="gcp-btn-secondary"
              onClick={onToggleListen}
              style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              {isListening ? <Square size={12} /> : <Volume2 size={13} />}
              <span>{isListening ? (isEs ? 'Detener' : 'Stop') : (isEs ? 'Escuchar' : 'Listen')}</span>
            </button>
          )}
          {onToggleSave && (
            <button
              type="button"
              className="gcp-btn-secondary"
              onClick={onToggleSave}
              style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Bookmark size={13} fill={saved ? 'currentColor' : 'none'} />
              <span>{saved ? (isEs ? 'Guardado' : 'Saved') : (isEs ? 'Guardar' : 'Save')}</span>
            </button>
          )}
          {onExportPdf && (
            <button
              type="button"
              className="gcp-btn-secondary"
              onClick={onExportPdf}
              style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <FileDown size={13} />
              <span>PDF</span>
            </button>
          )}
          {onOpenEditorial && (
            <button
              type="button"
              className="gcp-btn-secondary"
              onClick={onOpenEditorial}
              style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <ShieldCheck size={13} />
              <span>{isEs ? 'Estándares' : 'Standards'}</span>
            </button>
          )}

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="gcp-btn-secondary"
              onClick={() => setShareOpen((v) => !v)}
              style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              {copied ? <Check size={13} color="#16a34a" /> : <Share2 size={13} />}
              <span>{copied ? (isEs ? 'Copiado' : 'Copied') : (isEs ? 'Compartir' : 'Share')}</span>
            </button>
            {shareOpen && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  bottom: 'calc(100% + 8px)',
                  background: '#ffffff',
                  border: '1px solid #dadce0',
                  borderRadius: 10,
                  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14)',
                  padding: 8,
                  minWidth: 165,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  zIndex: 110,
                }}
              >
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${post?.title || 'Atlas Blog'} — ${canonicalUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShareOpen(false)}
                  style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124', textDecoration: 'none', padding: '5px 8px', borderRadius: 6, background: '#f8f9fa' }}
                >
                  WhatsApp ↗
                </a>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonicalUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShareOpen(false)}
                  style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124', textDecoration: 'none', padding: '5px 8px', borderRadius: 6, background: '#f8f9fa' }}
                >
                  LinkedIn ↗
                </a>
                <button
                  type="button"
                  onClick={copyLink}
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: '#1a73e8',
                    border: 'none',
                    background: '#e8f0fe',
                    padding: '6px 8px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    textAlign: 'left',
                  }}
                >
                  <LinkIcon size={12} />
                  <span>{isEs ? 'Copiar enlace' : 'Copy link'}</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="gcp-btn-primary"
            onClick={handleOpenArticleAi}
            style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Sparkles size={13} />
            <span>{isEs ? 'Ask Atlas AI' : 'Ask Atlas AI'}</span>
          </button>
        </div>
      </div>
    </>
  );
}
