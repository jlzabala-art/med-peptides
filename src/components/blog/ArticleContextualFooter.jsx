'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  FileDown,
  Share2,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
} from '@/lib/icons';
import AtlasSocialShareBar from '@/components/shared/AtlasSocialShareBar';
import ArticleRelatedCatalog, { ARC_CSS } from './ArticleRelatedCatalog';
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
  const [discoveryTab, setDiscoveryTab] = useState('all');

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

  // Unified symmetric 3-column Related Reading list (blog articles ONLY, zero product/collection leaks)
  const relatedCards = useMemo(() => {
    const seen = new Set([post?.slug]);
    const out = [];
    const cleanTitle = (t) => String(t || '').replace(/\s*\|\s*Atlas.*$/i, '').trim();

    for (const item of recommended) {
      const slug = item.slug || item.objectID;
      const href = item.url || `/blog/${slug}`;
      const isBlogUrl = href.startsWith('/blog/') || (!item.url && !/collection|drip|vial|pellet/i.test(String(item.title || '')));
      if (!slug || seen.has(slug) || !isBlogUrl) continue;
      seen.add(slug);
      const matched = (allPosts || []).find((p) => p?.slug === slug);
      const c = normalizeBlogCategory(matched?.category || item.category || post?.category);
      out.push({
        key: slug,
        href,
        title: cleanTitle(matched?.title || item.title || item.name || slug),
        category: isEs && c.shortLabelEs ? c.shortLabelEs : c.shortLabel,
        readTime: matched?.readTime || 6,
        image: matched?.heroImageUrl || matched?.imageUrl || item.heroImageUrl || item.imageUrl || '',
      });
      if (out.length >= 3) return out;
    }

    const published = (allPosts || []).filter((p) => p && p.status !== 'draft' && p.slug);
    const currentCatId = normalizeBlogCategory(post?.category).id;
    const currentTags = new Set((post?.tags || []).map((t) => String(t).toLowerCase().trim()).filter(Boolean));
    const titleWords = new Set(
      String(post?.title || '')
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length > 4)
    );

    const scored = published
      .map((p) => {
        let score = 0;
        if (normalizeBlogCategory(p.category).id === currentCatId) score += 2;
        for (const t of p.tags || []) {
          if (currentTags.has(String(t).toLowerCase().trim())) score += 3;
        }
        for (const w of String(p.title || '').toLowerCase().split(/[^a-z0-9]+/)) {
          if (titleWords.has(w)) score += 1;
        }
        return { p, score };
      })
      .sort((a, b) => b.score - a.score)
      .map((x) => x.p);

    for (const p of scored) {
      if (seen.has(p.slug)) continue;
      seen.add(p.slug);
      const c = normalizeBlogCategory(p.category);
      out.push({
        key: p.slug,
        href: `/blog/${p.slug}${isEs ? '?lang=es' : ''}`,
        title: cleanTitle(p.title),
        excerpt: p.excerpt || p.summary || '',
        category: isEs && c.shortLabelEs ? c.shortLabelEs : c.shortLabel,
        readTime: p.readTime || 6,
        image: p.heroImageUrl || p.imageUrl || '',
      });
      if (out.length >= 3) break;
    }
    return out;
  }, [recommended, allPosts, post?.slug, post?.category, post?.tags, post?.title, isEs]);

  const canonicalUrl = `https://www.atlashealth-services.com/blog/${post?.slug || ''}${isEs ? '?lang=es' : ''}`;

  const copyLink = () => {
    if (typeof window === 'undefined') return;
    const onDone = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
      setShareOpen(false);
    };
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(canonicalUrl).then(onDone).catch(() => {
        try {
          const ta = document.createElement('textarea');
          ta.value = canonicalUrl;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          onDone();
        } catch {
          // Clipboard fallback unavailable
        }
      });
    }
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
          autoSend: true,
          displayText: topic,
        },
      })
    );
  };

  const catObj = normalizeBlogCategory(post?.category);
  const catLabel = isEs && catObj.labelEs ? catObj.labelEs : catObj.label;
  const visibleTags = Array.isArray(post?.tags) ? post.tags.filter(Boolean).slice(0, 6) : [];

  return (
    <>
      <footer className="acf-root" aria-label="Article navigation and digest" style={{ paddingBottom: 64, paddingTop: 6 }}>
        <div className="acf-inner">
          {/* Compact 1-line Category + Tags bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap',
              marginBottom: 14,
              paddingBottom: 10,
              borderBottom: '1px solid #e8eaed',
            }}
          >
            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em', marginRight: 2 }}>
              {isEs ? 'Tema:' : 'Topic:'}
            </span>
            <Link
              href={`/blog/topic/${catObj.id}`}
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#1a73e8',
                background: '#e8f0fe',
                padding: '2px 9px',
                borderRadius: 999,
                textDecoration: 'none',
              }}
            >
              {catLabel}
            </Link>
            {visibleTags.map((tag) => (
              <Link
                key={tag}
                href={`/blog?q=${encodeURIComponent(tag)}`}
                style={{
                  fontSize: '0.71rem',
                  fontWeight: 500,
                  color: '#5f6368',
                  background: '#f8f9fa',
                  border: '1px solid #e2e8f0',
                  padding: '2px 8px',
                  borderRadius: 999,
                  textDecoration: 'none',
                }}
              >
                #{tag}
              </Link>
            ))}
          </div>

          {/* ── Unified Discovery Hub: Formulations, Protocols & Related Reading ── */}
          <section
            aria-label={isEs ? 'Explorar formulaciones, protocolos y lecturas' : 'Discovery Hub: formulations, protocols and reading'}
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <style>{ARC_CSS}</style>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 750, color: '#202124', letterSpacing: '-0.01em' }}>
                  {isEs ? 'Continuar explorando en Atlas' : 'Continue Exploring on Atlas'}
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#5f6368' }}>
                  {isEs
                    ? 'Formulaciones terminadas, protocolos clínicos y lecturas relacionadas.'
                    : 'Finished formulations, clinical protocols, and related reading.'}
                </p>
              </div>
              <div role="tablist" aria-label={isEs ? 'Filtrar recomendaciones' : 'Filter recommendations'} style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: isEs ? 'Todo' : 'All' },
                  { id: 'catalog', label: isEs ? 'Formulaciones y Protocolos' : 'Formulations & Protocols' },
                  { id: 'reading', label: isEs ? 'Lecturas' : 'Related Reading' },
                ].map((tab) => {
                  const active = discoveryTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDiscoveryTab(tab.id)}
                      style={{
                        minHeight: '34px',
                        padding: '4px 12px',
                        borderRadius: '999px',
                        border: active ? '1px solid #1a73e8' : '1px solid #dadce0',
                        background: active ? '#e8f0fe' : '#ffffff',
                        color: active ? '#174ea6' : '#3c4043',
                        fontSize: '0.74rem',
                        fontWeight: active ? 700 : 600,
                        cursor: 'pointer',
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {discoveryTab !== 'reading' && (
              <ArticleRelatedCatalog
                post={post}
                isEs={isEs}
                embedded
                onItemClick={(item) => {
                  sendAlgoliaInsightsEvent?.({
                    eventType: 'click',
                    eventName: 'Blog Discovery Catalog Click',
                    objectIDs: [item?.key || post?.slug].filter(Boolean),
                  });
                }}
              />
            )}

            {discoveryTab !== 'catalog' && relatedCards.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: discoveryTab === 'all' ? '12px' : 0, borderTop: discoveryTab === 'all' ? '1px solid #f1f3f4' : 'none' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 700, color: '#003666', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    <BookOpen size={13} />
                    {isEs ? 'Lecturas relacionadas · Atlas Blog' : 'Related Reading · Atlas Blog'}
                  </span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                    <Link
                      href="/blog"
                      style={{ fontSize: '0.75rem', fontWeight: 600, color: '#5f6368', textDecoration: 'none' }}
                    >
                      {isEs ? '← Volver a Atlas Blog' : '← Back to Atlas Blog'}
                    </Link>
                    <Link
                      href={`/blog/topic/${catObj.id}`}
                      style={{ fontSize: '0.75rem', fontWeight: 600, color: '#1a73e8', textDecoration: 'none' }}
                    >
                      {isEs ? 'Ver tema completo →' : 'View Topic Hub →'}
                    </Link>
                  </div>
                </div>
                <div className="arc-track" role="list">
                  {relatedCards.map((card) => (
                    <Link
                      key={card.key}
                      href={card.href}
                      scroll={true}
                      className="arc-card"
                      role="listitem"
                      onClick={() => {
                        sendAlgoliaInsightsEvent?.({
                          eventType: 'click',
                          eventName: 'Blog Discovery Article Click',
                          objectIDs: [card.key].filter(Boolean),
                        });
                      }}
                    >
                      <div
                        className="arc-media"
                        style={{
                          padding: card.image ? 0 : '8px',
                          background: 'linear-gradient(135deg, #eef2ff 0%, #f8fafc 100%)',
                        }}
                      >
                        {card.image ? (
                          <img
                            src={card.image}
                            alt={card.title}
                            loading="lazy"
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                        ) : (
                          <span className="arc-media-ph" style={{ color: '#003666' }} aria-hidden="true">
                            <BookOpen size={16} />
                          </span>
                        )}
                        <span className="arc-kind-pill" style={{ color: '#1a73e8' }}>
                          {card.category}
                        </span>
                        <span className="arc-meta-pill">
                          {`${String(card.readTime || 6).replace(/\s*min(\s*read)?$/i, '').trim() || '6'} min`}
                        </span>
                      </div>
                      <div className="arc-card-body">
                        <div className="arc-name">{card.title}</div>
                        {card.excerpt && <p className="arc-desc">{card.excerpt}</p>}
                        <div className="arc-foot">
                          <span className="arc-cta" style={{ color: '#1a73e8' }}>
                            {isEs ? 'Leer artículo' : 'Read article'} <ArrowRight size={13} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>

          <BriefsSubscribeBar isEs={isEs} source={`post:${post?.slug || 'unknown'}`} />

          {/* Compact 1-line public Atlas resources (visible for any role) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px 14px',
              flexWrap: 'wrap',
              padding: '8px 0 4px',
              fontSize: '0.74rem',
              color: '#5f6368',
            }}
          >
            <span style={{ fontWeight: 700, color: '#202124', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: '0.68rem' }}>
              {isEs ? 'Explorar en Atlas:' : 'Explore on Atlas:'}
            </span>
            <Link href="/proto" style={{ color: '#1a73e8', fontWeight: 600, textDecoration: 'none' }}>
              {isEs ? 'Protocolos' : 'Protocols'}
            </Link>
            <span>·</span>
            <Link href="/collection/peptides" style={{ color: '#1a73e8', fontWeight: 600, textDecoration: 'none' }}>
              {isEs ? 'Catálogo de Péptidos' : 'Peptides Catalog'}
            </Link>
            <span>·</span>
            <Link href="/calculator" style={{ color: '#1a73e8', fontWeight: 600, textDecoration: 'none' }}>
              {isEs ? 'Calculadora de Dosis' : 'Dosing Calculator'}
            </Link>
            <span>·</span>
            <Link href="/guides/peptide-reconstitution-dosing" style={{ color: '#1a73e8', fontWeight: 600, textDecoration: 'none' }}>
              {isEs ? 'Guías Clínicas' : 'Clinical Guides'}
            </Link>
            <span>·</span>
            <Link href="/pricing/bloodo" style={{ color: '#1a73e8', fontWeight: 600, textDecoration: 'none' }}>
              Bloodo™ NAD+
            </Link>
          </div>

          <div className="acf-legal">
            <span>© {new Date().getFullYear()} Atlas Health Services · Atlas Blog</span>
            <div className="acf-legal-links">
              {post?.linkedInShared && post?.linkedInPostId && (
                <a href={`https://www.linkedin.com/feed/update/${post.linkedInPostId}`} target="_blank" rel="noopener noreferrer">
                  {isEs ? 'Ver en LinkedIn ↗' : 'View on LinkedIn ↗'}
                </a>
              )}
              {onOpenEditorial && (
                <button
                  type="button"
                  onClick={onOpenEditorial}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    font: 'inherit',
                    color: 'inherit',
                    cursor: 'pointer',
                  }}
                >
                  {isEs ? 'Estándares' : 'Standards'}
                </button>
              )}
              <Link href="/blog">{isEs ? 'Todos los Artículos' : 'All Articles'}</Link>
              <Link href="/discover">{isEs ? 'Explorar' : 'Discover'}</Link>
              <Link href="/privacy">{isEs ? 'Privacidad' : 'Privacy'}</Link>
              <Link href="/terms">{isEs ? 'Términos' : 'Terms'}</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* ── Compact Floating Blog Context Dock ── */}
      <div
        role="region"
        aria-label="Article quick actions"
        style={{
          position: 'fixed',
          bottom: 10,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 90,
          width: 'min(1020px, calc(100% - 20px))',
          background: 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(10px)',
          border: '1px solid #dadce0',
          borderRadius: 12,
          boxShadow: '0 6px 22px rgba(15, 23, 42, 0.1)',
          padding: '6px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: '1 1 260px', paddingRight: 10, borderRight: '1px solid #e8eaed' }}>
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
              lineHeight: 1.25,
              color: '#202124',
              overflow: 'hidden',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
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
              title={saved ? (isEs ? 'Guardado en favoritos' : 'Saved') : (isEs ? 'Guardar artículo' : 'Save article')}
              aria-label={saved ? (isEs ? 'Guardado en favoritos' : 'Saved') : (isEs ? 'Guardar artículo' : 'Save article')}
              style={{ width: 34, height: 34, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: saved ? '#1a73e8' : undefined }}
            >
              <Bookmark size={14} fill={saved ? 'currentColor' : 'none'} />
            </button>
          )}
          {onExportPdf && (
            <button
              type="button"
              className="gcp-btn-secondary"
              onClick={onExportPdf}
              title={isEs ? 'Descargar resumen PDF' : 'Download PDF'}
              aria-label={isEs ? 'Descargar resumen PDF' : 'Download PDF'}
              style={{ width: 34, height: 34, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <FileDown size={14} />
            </button>
          )}

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="gcp-btn-secondary"
              onClick={() => setShareOpen((v) => !v)}
              title={copied ? (isEs ? 'Enlace copiado' : 'Link copied') : (isEs ? 'Compartir artículo' : 'Share article')}
              aria-label={copied ? (isEs ? 'Enlace copiado' : 'Link copied') : (isEs ? 'Compartir artículo' : 'Share article')}
              style={{ width: 34, height: 34, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              {copied ? <Check size={14} color="#16a34a" /> : <Share2 size={14} />}
            </button>
            {shareOpen && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  bottom: 'calc(100% + 8px)',
                  background: '#ffffff',
                  border: '1px solid #dadce0',
                  borderRadius: 12,
                  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14)',
                  padding: 10,
                  width: 'min(320px, calc(100vw - 24px))',
                  zIndex: 110,
                }}
              >
                <AtlasSocialShareBar
                  url={canonicalUrl}
                  title={post?.title || 'Atlas Clinical Journal'}
                  summary={post?.excerpt || ''}
                  hashtags={Array.isArray(post?.tags) && post.tags.length > 0 ? post.tags.slice(0, 4).map((t) => String(t).replace(/[^a-zA-Z0-9]/g, '')) : ['AtlasHealth', 'ClinicalPeptides']}
                  lang={isEs ? 'es' : 'en'}
                  copied={copied}
                  onCopy={copyLink}
                  onChannelClick={() => setShareOpen(false)}
                />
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
