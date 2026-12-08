'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, Copy, Link as LinkIcon, Share2, Sparkles } from '@/lib/icons';
import { normalizeBlogCategory } from '@/config/blogCategories';
import { fetchAlgoliaRecommendations, sendAlgoliaInsightsEvent } from '@/services/algolia/recommendClient';
import BriefsSubscribeBar from './BriefsSubscribeBar';
import './JournalSidebar.css';

/**
 * ArticleContextualFooter — Replaces the generic storefront footer on /blog/[slug].
 * Provides sequential prev/next navigation within the same category, quick
 * citation/link copy + clinical standards notice, and a 1-line legal bar.
 */
export default function ArticleContextualFooter({ post, allPosts = [], isEs = false }) {
  const [copied, setCopied] = useState(null); // 'link' | 'cite' | null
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

  const { prevPost, nextPost } = useMemo(() => {
    const published = (allPosts || []).filter((p) => p && p.status !== 'draft' && p.slug);
    const currentCatId = normalizeBlogCategory(post?.category).id;
    const sameCat = published.filter((p) => normalizeBlogCategory(p.category).id === currentCatId);
    const pool = sameCat.length >= 2 ? sameCat : published;
    const idx = pool.findIndex((p) => p.slug === post?.slug);
    if (idx === -1) return { prevPost: null, nextPost: null };
    return {
      prevPost: idx > 0 ? pool[idx - 1] : null,
      nextPost: idx < pool.length - 1 ? pool[idx + 1] : null,
    };
  }, [allPosts, post?.slug, post?.category]);

  const canonicalUrl = `https://www.atlashealth-services.com/blog/${post?.slug || ''}`;
  const year = post?.publishDate ? new Date(post.publishDate).getFullYear() : new Date().getFullYear();
  const citation = `${post?.author || 'Atlas'} (${year}). "${post?.title || ''}". Atlas Blog. ${canonicalUrl}`;

  const copyText = (text, kind) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(kind);
      setTimeout(() => setCopied(null), 2200);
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
    <footer className="acf-root" aria-label="Article navigation and clinical citation">
      <div className="acf-inner">
        {recommended.length > 0 && (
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
              {isEs ? 'Lecturas Recomendadas (Algolia Recommend)' : 'Recommended Reading (Algolia Recommend)'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
              {recommended.map((item) => (
                <Link
                  key={item.objectID}
                  href={item.url || `/blog/${item.slug || item.objectID}`}
                  style={{
                    display: 'block',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: '#f8f9fa',
                    border: '1px solid #dadce0',
                    textDecoration: 'none',
                    color: '#202124',
                  }}
                >
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, lineHeight: 1.35, marginBottom: '4px' }}>
                    {item.title || item.name || item.objectID}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#5f6368' }}>
                    {item.category || (isEs ? 'Artículo Clínico' : 'Clinical Article')} →
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {(prevPost || nextPost) && (
          <nav className="acf-nav" aria-label="Adjacent articles">
            {prevPost ? (
              <Link href={`/blog/${prevPost.slug}`} className="acf-nav-card">
                <span className="acf-nav-dir"><ArrowLeft size={13} /> {isEs ? 'Anterior' : 'Previous'}</span>
                <span className="acf-nav-title">{prevPost.title}</span>
                <span className="acf-nav-cat">{(() => { const c = normalizeBlogCategory(prevPost.category); return isEs && c.shortLabelEs ? c.shortLabelEs : c.shortLabel; })()}</span>
              </Link>
            ) : <div />}

            {nextPost && (
              <Link href={`/blog/${nextPost.slug}`} className="acf-nav-card is-next">
                <span className="acf-nav-dir">{isEs ? 'Siguiente' : 'Next'} <ArrowRight size={13} /></span>
                <span className="acf-nav-title">{nextPost.title}</span>
                <span className="acf-nav-cat">{(() => { const c = normalizeBlogCategory(nextPost.category); return isEs && c.shortLabelEs ? c.shortLabelEs : c.shortLabel; })()}</span>
              </Link>
            )}
          </nav>
        )}

        <div className="acf-cite">
          <div style={{ maxWidth: '640px', lineHeight: 1.5 }}>
            <strong style={{ color: '#202124' }}>{isEs ? 'Compartir y Estándares:' : 'Share & Editorial Note:'}</strong>{' '}
            {isEs
              ? 'Contenido divulgativo basado en evidencia científica. No sustituye el consejo médico.'
              : 'Evidence-based educational content for general wellness and research. Non-diagnostic.'}
          </div>
          <div className="acf-cite-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${post?.title || 'Atlas Blog'} — ${canonicalUrl}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="acf-cite-btn"
              style={{ textDecoration: 'none' }}
            >
              <Share2 size={13} />
              WhatsApp
            </a>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonicalUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="acf-cite-btn"
              style={{ textDecoration: 'none' }}
            >
              <Share2 size={13} />
              LinkedIn
            </a>
            <button type="button" className="acf-cite-btn" onClick={() => copyText(canonicalUrl, 'link')}>
              {copied === 'link' ? <Check size={13} color="#16a34a" /> : <LinkIcon size={13} />}
              {copied === 'link' ? (isEs ? 'Enlace copiado' : 'Link copied') : (isEs ? 'Copiar enlace' : 'Copy link')}
            </button>
            <button type="button" className="acf-cite-btn" onClick={() => copyText(citation, 'cite')}>
              {copied === 'cite' ? <Check size={13} color="#16a34a" /> : <Copy size={13} />}
              {copied === 'cite' ? (isEs ? 'Cita copiada' : 'Citation copied') : (isEs ? 'Copiar cita' : 'Copy citation')}
            </button>
          </div>
        </div>

        {/* Blog-Contextual Atlas AI Box (5 free queries without registration) */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #dadce0',
            borderRadius: '12px',
            padding: '18px 20px',
            marginBottom: '16px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            boxShadow: '0 1px 2px rgba(60, 64, 67, 0.08)',
          }}
        >
          <div style={{ maxWidth: '640px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem', fontWeight: 700, color: '#1a73e8' }}>
                <Sparkles size={14} />
                {isEs ? 'ASISTENTE ATLAS AI · CONTEXTO DEL ARTÍCULO' : 'ATLAS AI · ARTICLE CONTEXT'}
              </span>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: '#e8f0fe', color: '#1967d2' }}>
                {isEs ? '5 consultas gratuitas sin registrarse' : '5 free queries without registration'}
              </span>
            </div>
            <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#202124', marginBottom: '2px' }}>
              {isEs
                ? `¿Dudas sobre "${post?.title || 'este artículo'}"?`
                : `Questions about "${post?.title || 'this article'}"?`}
            </div>
            <div style={{ fontSize: '0.82rem', color: '#5f6368' }}>
              {isEs
                ? 'Pregunta a Atlas AI sobre cualquier concepto o evidencia citada en este artículo.'
                : 'Ask Atlas AI about any concept, mechanism, or cited study in this article.'}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={handleOpenArticleAi}
              className="gcp-btn-primary"
              style={{ minHeight: '44px', padding: '0 16px', fontSize: '0.84rem' }}
            >
              <Sparkles size={14} />
              {isEs ? 'Preguntar a Atlas AI' : 'Ask Atlas AI'}
            </button>
            <Link
              href="/auth?tab=register"
              className="gcp-btn-secondary"
              style={{ minHeight: '44px', padding: '0 14px', fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}
            >
              {isEs ? 'Crear cuenta gratis' : 'Sign up free'}
            </Link>
          </div>
        </div>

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
  );
}
