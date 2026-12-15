import Link from 'next/link';
 
import React from 'react';
import { Bookmark } from '@/lib/icons';
import './BlogCard.css';
import warmBlogImg from '../../assets/images/warm_blog_image.png';
import { normalizeReadTimeMinutes } from '@/lib/blog/mdxClinicalUtils';

/**
 * BlogCard – a premium, modern card modeled after the clarity and elegance of EternaDX.
 * Displays a top image with category overlay, reading time metadata, corporate accents,
 * and a cohesive clinical design.
 */
export default function BlogCard({
  post,
  isEs = false,
  saved = false,
  onToggleSave = null,
  onQuickPreview = null,
  layout = 'grid',
}) {
  const localized = isEs && post?.translations?.es ? { ...post, ...post.translations.es } : post;
  const { 
    slug, 
    title, 
    excerpt, 
    category, 
    publishDate, 
    readTime, 
    heroImageUrl, 
    imageTitle, 
    imageAlt 
  } = localized;

  const formattedDate = publishDate 
    ? new Date(publishDate).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'May 20, 2026';

  return (
    <Link href={`/blog/${slug}`} className="blog-card-link" aria-label={`Read blog post: ${title}`}>
      <article
        className="blog-card"
        style={
          layout === 'list'
            ? {
                flexDirection: 'row',
                alignItems: 'stretch',
                minHeight: 132,
              }
            : undefined
        }
      >
        <div
          className="blog-card__image-wrapper"
          style={
            layout === 'list'
              ? { width: 210, minWidth: 180, height: 'auto', aspectRatio: '16 / 9', flexShrink: 0 }
              : undefined
          }
        >
          <img
            src={heroImageUrl || warmBlogImg}
            alt={imageAlt || title}
            title={imageTitle || title}
            className="blog-card__image"
            style={{ objectPosition: 'center center' }}
            loading="lazy"
          />
        </div>

        <div className="blog-card__content">
          <div className="blog-card__metadata" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
            {category && (
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: '#1a73e8',
                  background: '#e8f0fe',
                  border: '1px solid #d2e3fc',
                  padding: '1px 8px',
                  borderRadius: 999,
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                }}
              >
                {category}
              </span>
            )}
            <span className="blog-card__meta-item" style={{ fontSize: '0.73rem', color: '#5f6368' }}>
              {formattedDate} · {normalizeReadTimeMinutes(readTime, localized?.excerpt || '')} {isEs ? 'min' : 'min read'}
            </span>
          </div>
          
          <h2 className="blog-card__title" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: 'clamp(1rem, 2vw, 1.15rem)', fontWeight: 800, lineHeight: 1.3, marginBottom: '0.4rem' }}>
            {title}
          </h2>
          <p className="blog-card__excerpt" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.45, marginBottom: '1rem' }}>
            {excerpt}
          </p>
          
          <div className="blog-card__footer" style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.75rem', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 500 }}>
              {formattedDate} · {normalizeReadTimeMinutes(readTime, localized?.excerpt || '')} {isEs ? 'min lectura' : 'min read'}
            </span>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {onQuickPreview && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onQuickPreview(localized);
                  }}
                  style={{
                    border: '1px solid #dadce0',
                    background: '#fff',
                    borderRadius: 6,
                    padding: '3px 8px',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    color: '#5f6368',
                    cursor: 'pointer',
                  }}
                >
                  {isEs ? 'Resumen' : 'Quick view'}
                </button>
              )}
              {onToggleSave && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onToggleSave(slug);
                  }}
                  aria-label={saved ? (isEs ? 'Quitar de guardados' : 'Remove bookmark') : (isEs ? 'Guardar artículo' : 'Save article')}
                  title={saved ? (isEs ? 'Guardado' : 'Saved') : (isEs ? 'Guardar para leer luego' : 'Save for later')}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    padding: 4,
                    cursor: 'pointer',
                    color: saved ? '#1a73e8' : '#64748b',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
                </button>
              )}
              <span className="blog-card__cta" style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary, #003666)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <span>{isEs ? 'Leer artículo' : 'Read article'}</span>
                <i className="bi bi-arrow-right"></i>
              </span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
}

