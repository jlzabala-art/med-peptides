"use client";
/* eslint-disable no-unused-vars */
import React, { useMemo, useEffect, useState, useCallback } from 'react';
import { trackBlogView } from '../utils/analytics';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useRegisterAtlasContext } from '@/context/AtlasContextProvider';
















import { usePageMeta } from '../hooks/usePageMeta';
import { useBlogPosts } from '../hooks/useBlogPosts';
import { useSavedBlogPosts } from '../hooks/useSavedBlogPosts';
import { usePublicWorkspace } from '@/context/PublicWorkspaceContext';
import { useAuth } from '@/context/AuthContext';
import { useStaticData } from '../hooks/useStaticData';
import { useProtocols } from '../hooks/shared/useProtocols';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import JournalSidebar, { MobileArticleToc } from '@/components/blog/JournalSidebar';
import ArticleContextualFooter from '@/components/blog/ArticleContextualFooter';
import ClinicalTakeawayBox from '@/components/blog/ClinicalTakeawayBox';
import InlineReferencedCompounds from '@/components/blog/InlineReferencedCompounds';
import DataTable from '@/components/ui/DataTable';
import GcpSideDrawer from '@/components/ui/GcpSideDrawer';
import { normalizeBlogCategory, getB2BNextStepForCategory, deriveEvidenceLevel } from '@/config/blogCategories';
import { exportBlogBriefPdf, extractClinicalTakeaways } from '@/utils/exportBlogBriefPdf';
import ReferencesAccordion from '@/components/blog/ReferencesAccordion';
import '../styles/blog.css';
import { ArrowLeft, Calendar, Clock, User, Tag, Share2, Sparkles, ChevronRight, BookOpen, ArrowRight, Check, Copy, X, Link as LinkIcon, Plus, ShoppingCart, Bookmark, FileDown, Volume2, Square, Hash, ShieldCheck } from '@/lib/icons';

const INLINE_GLOSSARY = {
  atp: 'Adenosine triphosphate (ATP) is the primary energy currency your cells use for repair, movement, and signaling.',
  ampk: 'AMPK is a cellular energy sensor activated by exercise and fasting that helps cells use glucose and fat efficiently.',
  cardiolipin: 'A specialized lipid in the inner mitochondrial membrane that keeps energy-producing protein complexes aligned.',
  'nad+': 'Nicotinamide adenine dinucleotide (NAD+) is an essential coenzyme for cellular energy production and DNA repair.',
  nadh: 'The reduced form of NAD+ that carries high-energy electrons inside mitochondria.',
  telomerase: 'An enzyme complex studied for maintaining protective telomere caps at the ends of chromosomes.',
  bioavailability: 'The fraction of a compound that reaches systemic circulation intact and ready for biological use.',
  mitochondrial: 'Relating to mitochondria—the microscopic powerhouses inside cells that convert nutrients into ATP.',
  epigenetic: 'Chemical tags on DNA that influence which genes are active without altering the underlying DNA sequence.',
  circadian: 'The body’s internal ~24-hour biological clock regulating sleep, alertness, temperature, and hormone rhythms.',
  'glp-1': 'Glucagon-like peptide-1, a gut-derived hormone involved in satiety signaling and blood-sugar balance.',
  microbiome: 'The ecosystem of trillions of beneficial microorganisms living in the digestive tract.',
  cortisol: 'A key adrenal hormone that follows a daily rhythm and helps coordinate stress response and morning energy.',
  collagen: 'The main structural protein supporting skin elasticity, tendons, joints, and connective tissue.',
  autophagy: 'The cell’s natural recycling process that clears worn-out proteins and organelles.',
  insulin: 'A metabolic hormone that helps move glucose from the bloodstream into muscle and fat cells.',
};

function lookupGlossary(word = '') {
  const key = String(word || '').toLowerCase().replace(/[^a-z0-9+-]/g, '');
  if (INLINE_GLOSSARY[key]) return INLINE_GLOSSARY[key];
  for (const [k, def] of Object.entries(INLINE_GLOSSARY)) {
    if (key.startsWith(k) || k.startsWith(key)) return def;
  }
  return null;
}

// TipTool component: instant 1-click plain-language glossary popover + optional Ask Atlas AI
const TipTool = ({ word }) => {
  const [open, setOpen] = useState(false);
  const definition = lookupGlossary(word);
  if (!definition) {
    return <span>{word} </span>;
  }
  return (
    <span style={{ position: 'relative', display: 'inline' }}>
      <span
        role="button"
        tabIndex={0}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen((v) => !v);
          }
        }}
        style={{
          textDecoration: 'underline dotted #1a73e8',
          textUnderlineOffset: '3px',
          cursor: 'pointer',
          color: '#003666',
          fontWeight: 500,
        }}
        title="Click for quick definition"
      >
        {word}
      </span>{' '}
      {open && (
        <span
          role="dialog"
          style={{
            position: 'absolute',
            left: 0,
            top: 'calc(100% + 6px)',
            zIndex: 60,
            width: 270,
            padding: '10px 12px',
            borderRadius: 8,
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            boxShadow: '0 10px 28px rgba(15, 23, 42, 0.14)',
            fontSize: '0.78rem',
            lineHeight: 1.45,
            color: '#334155',
            display: 'block',
          }}
        >
          <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <strong style={{ color: '#003666', fontSize: '0.8rem' }}>{word.replace(/[.,;:()]/g, '')}</strong>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close definition"
              style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b', fontSize: '0.85rem', padding: 0 }}
            >
              ×
            </button>
          </span>
          <span style={{ display: 'block', marginBottom: 6 }}>{definition}</span>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              window.dispatchEvent(
                new CustomEvent('open-clinical-ai', {
                  detail: { query: `Explain ${word.replace(/[.,;:()]/g, '')} in simple terms`, autoSend: true },
                })
              );
            }}
            style={{
              border: '1px solid #d2e3fc',
              background: '#e8f0fe',
              color: '#1a73e8',
              borderRadius: 6,
              padding: '3px 8px',
              fontSize: '0.72rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Ask Atlas AI →
          </button>
        </span>
      )}
    </span>
  );
};

// Helper to render paragraph content with TipTools for complicated words
const renderParagraph = (text, complicatedWords = []) => {
  if (!text) return null;
  // Split preserving spaces
  const words = text.split(/(\s+)/);
  return words.map((w, i) => {
    const clean = w.trim();
    const isComplicated = (complicatedWords && complicatedWords.includes(clean)) || clean.length > 12;
    if (isComplicated && clean) {
      return <TipTool key={i} word={clean} />;
    }
    return w;
  });
};

// InteractiveResourceCard component: renders a detailed card for products, supplements or protocols
const InteractiveResourceCard = ({ link, accentColor, bgColor }) => {
  const { products, supplements } = useStaticData();
  const router = useRouter();
  const [added, setAdded] = useState(false);

  // Extract slug from URL
  const slug = link.url ? link.url.split('/').pop() : '';
  const isProduct = Boolean(products.find(p => p.slug === slug));
  const isSupplement = Boolean(supplements.find(s => s.slug === slug));
  // if not in products or supplements, we assume it's a protocol slug
  const isProtocol = !isProduct && !isSupplement;

  const { protocols } = useProtocols({ publicOnly: true });

  let item = null;
  let categoryLabel = 'Featured Product';
  let detailStr = '';
  let priceStr = '';

  if (isProduct) {
    item = products.find(p => p.slug === slug);
    if (item) {
      categoryLabel = item.category;
      detailStr = `${item.dosage} • ${item.quantity}`;
      const kitPrice = item.variants?.[0]?.pricing?.retail?.kit;
      const unitPrice = item.variants?.[0]?.pricing?.retail?.perUnit;
      const billingUnit = item.variants?.[0]?.pricing?.retail?.kitBillingUnit || 'kit';
      priceStr = kitPrice ? `$${kitPrice}/${billingUnit}` : unitPrice ? `$${unitPrice}/vial` : '';
    }
  } else if (isSupplement) {
    item = supplements.find(s => s.slug === slug);
    if (item) {
      categoryLabel = item.category;
      detailStr = `${item.dosage} • ${item.quantity}`;
      const price = item.pricing?.retail?.perUnit;
      priceStr = price ? `$${price}` : '';
    }
  } else if (isProtocol && protocols?.length > 0) {
    // Look up protocol by slug or title from fetched protocols
    item = protocols.find(
      p => {
        const pSlug = (p.slug || p.protocol_id || p.id || '').toLowerCase();
        const pTitle = (p.title || p.protocol_title || '').toLowerCase();
        const searchSlug = slug.replace(/[^a-zA-Z]/g, '').toLowerCase();
        const searchTitle = slug.replace(/-/g, ' ').toLowerCase();
        return pSlug === searchSlug || pTitle.includes(searchTitle);
      }
    );
    if (item) {
      categoryLabel = 'Clinical Protocol';
      detailStr = (item.duration_weeks ? `${item.duration_weeks} Weeks` : item.summary?.duration) || 'Multi-phase';
      priceStr = item.expectedResults?.weightLoss || item.expectedResults?.metric || '';
    }
  }

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!item) return;

    const target = {
      ...item,
      productType: isProduct ? 'peptide' : 'supplement',
      selectedVariant: item.variants?.[0] || { variantId: item.slug + '-default', label: item.dosage, pricing: item.pricing },
      selectedQuantity: 1
    };

    window.dispatchEvent(
      new CustomEvent('add-to-cart-direct', {
        detail: { product: target, delta: 1 },
      })
    );

    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  if (!item) {
    // Fallback to simple link card if data not found
    return (
      <Link
        href={link.url || '#'}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.75rem 1rem',
          background: bgColor,
          border: `1px solid ${accentColor}22`,
          borderRadius: '10px',
          textDecoration: 'none',
          color: 'var(--text-main)',
          transition: 'all 0.18s ease'
        }}
        onMouseOver={e => { e.currentTarget.style.borderColor = accentColor; e.currentTarget.style.transform = 'translateX(3px)'; }}
        onMouseOut={e => { e.currentTarget.style.borderColor = `${accentColor}22`; e.currentTarget.style.transform = 'none'; }}
      >
        <span style={{ fontWeight: '600', fontSize: '0.875rem', color: 'var(--text-main)' }}>{link.label}</span>
        <ChevronRight size={15} style={{ color: accentColor, flexShrink: 0 }} />
      </Link>
    );
  }

  return (
    <div
      style={{
        borderRadius: '14px',
        border: '1px solid var(--border)',
        background: 'var(--color-bg-surface)',
        padding: '1rem',
        boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
        transition: 'all 0.2s ease',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.6rem'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
        <div style={{ flex: 1 }}>
          <span style={{
            fontSize: '0.65rem',
            fontWeight: '800',
            textTransform: 'uppercase',
            color: accentColor,
            letterSpacing: '0.05em',
            display: 'block',
            marginBottom: '0.15rem'
          }}>
            {categoryLabel}
          </span>
          <h4 style={{
            fontSize: '0.9rem',
            fontWeight: '750',
            color: 'var(--text-main)',
            margin: 0,
            lineHeight: '1.25'
          }}>
          <Link href={link.url || '#'} style={{ color: 'inherit', textDecoration: 'none' }} onMouseOver={e => e.currentTarget.style.color = accentColor} onMouseOut={e => e.currentTarget.style.color = 'inherit'}>
              {isProtocol ? item.title : item.name}
            </Link>
          </h4>
        </div>
        {item.image && !isProtocol && (
          <img
            src={item.image}
            alt={item.name}
            style={{ width: '32px', height: '32px', objectFit: 'contain', flexShrink: 0, borderRadius: '6px', background: 'var(--background)', padding: '2px', border: '1px solid var(--border)' }}
          />
        )}
      </div>

      <p style={{
        fontSize: '0.78rem',
        color: 'var(--text-muted)',
        margin: 0,
        lineHeight: '1.35',
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden'
      }}>
        {isProtocol ? item.summary?.goal : item.desc}
      </p>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: '0.15rem',
        borderTop: '1px solid var(--border)',
        paddingTop: '0.6rem',
        gap: '0.5rem'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {detailStr && (
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: '500' }}>
              {detailStr}
            </span>
          )}
          {priceStr && (
            <span style={{ fontSize: '0.85rem', fontWeight: '800', color: 'var(--primary)', marginTop: '1px' }}>
              {priceStr}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
          {!isProtocol ? (
            <button
              onClick={handleAddToCart}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0.4rem 0.7rem',
                borderRadius: '6px',
                border: 'none',
                background: added ? 'var(--color-success)' : 'var(--primary)',
                color: 'var(--color-bg-surface)',
                fontWeight: '700',
                fontSize: '0.75rem',
                cursor: 'pointer',
                transition: 'all 0.2s',
                gap: '3px',
                boxShadow: '0 2px 5px rgba(0,54,102,0.1)'
              }}
            >
              {added ? (
                <>
                  <Check size={11} />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <Plus size={11} />
                  <span>Order</span>
                </>
              )}
            </button>
          ) : null}

          <Link
            href={link.url}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0.4rem',
              borderRadius: '6px',
              border: '1px solid var(--border)',
              background: 'var(--color-bg-surface)',
              color: 'var(--text-main)',
              transition: 'all 0.15s',
              height: '28px',
              width: '28px'
            }}
            title={isProtocol ? "View Protocol Blueprint" : "Read Monograph"}
          >
            <ChevronRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default function BlogPostPage() {
  const { slug } = useParams();
  const router = useRouter();
  const workspace = usePublicWorkspace?.() || null;
  const { user } = useAuth();
  const isEs = workspace?.lang === 'es';
  const { posts: blogPosts, loading } = useBlogPosts();
  const { isSaved, toggleSaved } = useSavedBlogPosts();

  // Register minimal Atlas AI context (Regla #69)
  useRegisterAtlasContext({ label: 'Blog Article', page: `blog/${slug || ''}`, hidden: false }, [slug]);

  // Find current post and overlay Spanish translation if available & selected
  const rawPost = useMemo(() => blogPosts.find((p) => p.slug === slug), [slug, blogPosts]);
  const post = useMemo(() => {
    if (!rawPost) return null;
    if (isEs && rawPost.translations?.es) {
      return { ...rawPost, ...rawPost.translations.es };
    }
    return rawPost;
  }, [rawPost, isEs]);
useEffect(() => {
  if (slug) {
    trackBlogView(slug);
  }
}, [slug]);

  // Find related posts from slugs
  const relatedPosts = useMemo(() => {
    if (!post || !post.relatedPosts) return [];
    return blogPosts.filter(p => post.relatedPosts.includes(p.slug));
  }, [post, blogPosts]);

  // Extract TOC headings & track active section on scroll
  const headings = useMemo(() => {
    if (!Array.isArray(post?.body)) return [];
    return post.body
      .map((s, idx) => (s?.type === 'heading' && s.content ? { id: `sec-${idx}`, text: s.content, level: s.level || 2 } : null))
      .filter(Boolean);
  }, [post?.body]);

  const [activeHeadingId, setActiveHeadingId] = useState(null);
  const [readProgress, setReadProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      setReadProgress(total > 0 ? Math.min(100, Math.round((window.scrollY / total) * 100)) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (!headings.length || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target?.id) setActiveHeadingId(visible.target.id);
      },
      { rootMargin: '-90px 0px -65% 0px' }
    );
    for (const h of headings) {
      const el = document.getElementById(h.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [headings]);

  // Handle page meta & structured data for SEO (BlogPosting + FAQPage Rich Snippets)
  usePageMeta(
    post
      ? {
          title: post.seoTitle || post.title,
          description: post.seoDescription || post.excerpt,
          path: `/blog/${post.slug}`,
          image: post.heroImageUrl,
          structuredData: {
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "BlogPosting",
                "headline": post.seoTitle || post.title,
                "description": post.seoDescription || post.excerpt,
                "image": post.heroImageUrl,
                "datePublished": post.publishDate,
                "dateModified": post.updatedAt || post.publishDate,
                "publishingPrinciples": "https://www.atlashealth-services.com/blog#editorial-standards",
                "author": {
                  "@type": "Organization",
                  "name": post.author || "Atlas"
                },
                "publisher": {
                  "@type": "Organization",
                  "name": "Atlas Health",
                  "logo": {
                    "@type": "ImageObject",
                    "url": "https://www.atlashealth-services.com/atlas-health-logo.png"
                  }
                },
                "mainEntityOfPage": {
                  "@type": "WebPage",
                  "@id": `https://www.atlashealth-services.com/blog/${post.slug}`
                }
              },
              ...(Array.isArray(post.clinicalAIQuestions) && post.clinicalAIQuestions.length > 0
                ? [
                    {
                      "@type": "FAQPage",
                      "mainEntity": post.clinicalAIQuestions.slice(0, 3).map((q, idx) => ({
                        "@type": "Question",
                        "name": q,
                        "acceptedAnswer": {
                          "@type": "Answer",
                          "text":
                            (Array.isArray(post.clinicalTakeaways) && post.clinicalTakeaways[idx]) ||
                            post.seoDescription ||
                            post.excerpt ||
                            post.title,
                        },
                      })),
                    },
                  ]
                : []),
            ],
          }
        }
      : {
          title: 'Article Not Found',
          description: 'The requested research article could not be found.',
          path: '/blog'
        }
  );

  const [shareToast, setShareToast] = useState(null); // null | 'copied' | 'shared'
  const [showSharePanel, setShowSharePanel] = useState(false);
  const [applyTab, setApplyTab] = useState('habits');
  const [isListening, setIsListening] = useState(false);
  const [showEditorialDrawer, setShowEditorialDrawer] = useState(false);

  const toggleListenSummary = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isListening) {
      window.speechSynthesis.cancel();
      setIsListening(false);
      return;
    }
    const points = extractClinicalTakeaways(post);
    const speechText = [post?.title, post?.excerpt, ...points].filter(Boolean).join('. ');
    const utter = new SpeechSynthesisUtterance(speechText);
    utter.lang = isEs ? 'es-ES' : 'en-US';
    utter.rate = 1.0;
    utter.onend = () => setIsListening(false);
    utter.onerror = () => setIsListening(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    setIsListening(true);
  }, [isListening, post, isEs]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [slug]);

  const nextInSeries = useMemo(() => {
    if (!post || !blogPosts.length) return null;
    const catId = normalizeBlogCategory(post.category).id;
    const sameCat = blogPosts
      .filter((p) => p && p.slug !== post.slug && normalizeBlogCategory(p.category).id === catId)
      .sort((a, b) => (Number(a.readTime) || 6) - (Number(b.readTime) || 6));
    return sameCat[0] || null;
  }, [post, blogPosts]);

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareTitle = encodeURIComponent(post?.title || 'Article');
  const shareText = encodeURIComponent(post?.excerpt || 'Check out this scientific article.');
  const shareUrl = encodeURIComponent(currentUrl);

  const showToast = (type) => {
    setShareToast(type);
    setTimeout(() => setShareToast(null), 2800);
  };

  // Main button: native sheet on mobile, panel on desktop
  const handleShare = useCallback(async () => {
    const shareData = {
      title: post?.title || 'Article',
      text: post?.excerpt || 'Check out this scientific article.',
      url: currentUrl,
    };
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

    if (isMobile && navigator.share) {
      try {
        await navigator.share(shareData);
        showToast('shared');
      } catch (err) {
        if (err.name !== 'AbortError') setShowSharePanel(true);
      }
    } else {
      // Desktop — open the share panel
      setShowSharePanel(prev => !prev);
    }
  }, [post, currentUrl]);

  const copyLink = useCallback(() => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(currentUrl)
        .then(() => { showToast('copied'); setShowSharePanel(false); })
        .catch(() => showToast('error'));
    } else {
      const el = document.createElement('textarea');
      el.value = currentUrl;
      el.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
      document.body.appendChild(el);
      el.focus(); el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      showToast('copied');
      setShowSharePanel(false);
    }
  }, [currentUrl]);

  const shareToWhatsApp = () => { window.open(`https://wa.me/?text=${shareText}%20${shareUrl}`, '_blank', 'noopener'); setShowSharePanel(false); };
  const shareToTwitter  = () => { window.open(`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`, '_blank', 'noopener'); setShowSharePanel(false); };
  const shareToLinkedIn = () => { window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`, '_blank', 'noopener'); setShowSharePanel(false); };

  // Reusable style for share panel channel buttons
  const shareBtnStyle = (accentColor) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '0.625rem',
    width: '100%',
    padding: '0.6rem 0.875rem',
    background: 'transparent',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '0.875rem',
    fontWeight: '600',
    color: accentColor,
    transition: 'background 0.15s ease, border-color 0.15s ease',
    textAlign: 'left'
  });

  // B2B public chrome (Rule: public pages use PublicUnifiedHeader/Footer, never the B2C storefront Header)
  const journalBreadcrumb = [
    { label: 'Home', href: '/' },
    { label: 'Atlas Blog', href: '/blog' },
    ...(post?.category ? [{ label: post.category, href: `/blog?category=${encodeURIComponent(post.category)}` }] : []),
  ];
  const renderHeader = () => (
    <PublicUnifiedHeader
      breadcrumb={journalBreadcrumb}
      hideCurrencySelector
      inquiryContextType="general"
      mobileTitle="Atlas Blog"
      mobileSubtitle={post?.category || 'Atlas Health'}
    />
  );

  if (loading) {
    return (
      <div className="page-shell">
        {renderHeader()}
        <div style={{ height: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading article...</div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="page-shell">
        {renderHeader()}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <h2 style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '1rem' }}>Article Not Found</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>The longevity research paper you are looking for does not exist or has been moved.</p>
          <button 
            onClick={() => router.push('/blog')}
            className="tag-pill" 
            style={{ padding: '0.75rem 1.5rem', cursor: 'pointer', fontSize: '1rem', border: '1px solid var(--primary)' }}
          >
            <ArrowLeft size={16} style={{ marginRight: '8px' }} />
            Back to Research Blog
          </button>
        </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell" style={{ paddingBottom: '72px', background: '#f8fafc' }}>
      <div className="jrn-progress-track" aria-hidden="true">
        <div className="jrn-progress-fill" style={{ width: `${readProgress}%` }} />
      </div>
      {renderHeader()}

      {/* Clean White GCP Docs Article Header */}
      <header className="jrn-post-header">
        <div className="page-container">
          <div className="jrn-post-kicker">
            <Link href="/blog" className="jrn-post-back">
              <ArrowLeft size={14} /> Atlas Blog
            </Link>
            <span className="jrn-post-cat">{post.category}</span>
            {(() => {
              const ev = deriveEvidenceLevel(post, isEs);
              return (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '2px 10px',
                    borderRadius: '999px',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    background: ev.bg,
                    color: ev.color,
                    border: `1px solid ${ev.border}`,
                  }}
                >
                  {ev.label}
                </span>
              );
            })()}
          </div>
          <h1 className="jrn-post-title" style={{ maxWidth: '100%', width: '100%' }}>{post.title}</h1>
          {post.excerpt && <p className="jrn-post-excerpt" style={{ maxWidth: '100%', width: '100%' }}>{post.excerpt}</p>}
          <div className="jrn-post-meta" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px 16px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Calendar size={15} />
                {new Date(post.publishDate).toLocaleDateString(isEs ? 'es-ES' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
              {post.updatedAt && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.74rem', fontWeight: 600, color: '#166534', background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '2px 8px', borderRadius: 999 }}>
                  {isEs ? 'Actualizado' : 'Updated'} {new Date(post.updatedAt).toLocaleDateString(isEs ? 'es-ES' : 'en-US', { month: 'short', year: 'numeric' })}
                </span>
              )}
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Clock size={15} />
                {post.readTime} {isEs ? 'min lectura' : 'min read'}
                {readProgress > 5 && readProgress < 98 && (
                  <span style={{ fontSize: '0.74rem', color: '#1a73e8', fontWeight: 600 }}>
                    · {Math.max(1, Math.ceil(((Number(post.readTime) || 6) * (100 - readProgress)) / 100))} {isEs ? 'min rest.' : 'min left'}
                  </span>
                )}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <User size={15} />
                {isEs ? `Por ${post.author || 'Atlas'}` : `By ${post.author || 'Atlas'}`}
              </span>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="gcp-btn-secondary" onClick={toggleListenSummary} style={{ minHeight: 32, padding: '4px 10px', fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                {isListening ? <Square size={12} /> : <Volume2 size={13} />}
                <span>{isListening ? (isEs ? 'Detener' : 'Stop') : (isEs ? 'Escuchar (30s)' : 'Listen (30s)')}</span>
              </button>
              <button type="button" className="gcp-btn-secondary" onClick={() => toggleSaved(post.slug)} style={{ minHeight: 32, padding: '4px 10px', fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Bookmark size={13} fill={isSaved(post.slug) ? 'currentColor' : 'none'} />
                <span>{isSaved(post.slug) ? (isEs ? 'Guardado' : 'Saved') : (isEs ? 'Guardar' : 'Save')}</span>
              </button>
              <button type="button" className="gcp-btn-secondary" onClick={() => exportBlogBriefPdf(post, { isEs })} style={{ minHeight: 32, padding: '4px 10px', fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <FileDown size={13} />
                <span>{isEs ? 'Exportar PDF' : 'Export PDF'}</span>
              </button>
              <button type="button" className="gcp-btn-secondary" onClick={() => setShowEditorialDrawer(true)} style={{ minHeight: 32, padding: '4px 10px', fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <ShieldCheck size={13} />
                <span>{isEs ? 'Estándares' : 'Editorial Standards'}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <div className="page-container" style={{ marginTop: '2rem', marginBottom: '2rem' }}>
        <div className="grid-2-sidebar">
          {/* Article Body */}
          <article style={{ fontSize: '1.05rem', lineHeight: '1.78', color: 'var(--text-main)', maxWidth: '72ch', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: 'clamp(1.25rem, 3vw, 2.25rem)' }}>
            <MobileArticleToc headings={headings} activeId={activeHeadingId} isEs={isEs} />
            <ClinicalTakeawayBox post={post} isEs={isEs} />
            {/* Featured Image — centered 16:9 editorial framing (GCP UX) */}
            {post.heroImageUrl && (
              <div className="blog-post__featured-image-wrapper" style={{
                width: '100%',
                aspectRatio: '16 / 9',
                maxHeight: '420px',
                borderRadius: '10px',
                overflow: 'hidden',
                marginBottom: '2rem',
                backgroundColor: '#f8f9fa',
                border: '1px solid #dadce0'
              }}>
                <img 
                  src={post.heroImageUrl} 
                  alt={post.imageAlt || post.title} 
                  title={post.imageTitle || post.title}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center center',
                    filter: 'saturate(0.70) contrast(1.04) brightness(1.03)',
                    display: 'block'
                  }} 
                  loading="eager"
                />
              </div>
            )}

            {post.body.map((section, idx) => {
              switch (section.type) {
                case 'heading': {
                  const TagHeading = `h${section.level || 2}`;
                  const headingText = section.content || section.text || '';
                  const secId = `sec-${idx}`;
                  return (
                    <TagHeading
                      key={idx}
                      id={secId}
                      style={{
                        color: 'var(--primary)',
                        marginTop: '2.5rem',
                        marginBottom: '1rem',
                        fontWeight: '700',
                        fontSize: section.level === 3 ? '1.5rem' : '1.85rem',
                        scrollMarginTop: '96px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <span>{headingText}</span>
                      {(section.level || 2) === 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (typeof window !== 'undefined' && navigator.clipboard) {
                              const u = `${window.location.origin}${window.location.pathname}#${secId}`;
                              navigator.clipboard.writeText(u);
                              showToast('copied');
                            }
                          }}
                          aria-label="Copy section link"
                          title="Copy section link"
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#94a3b8',
                            cursor: 'pointer',
                            padding: 2,
                            display: 'inline-flex',
                            alignItems: 'center',
                          }}
                        >
                          <Hash size={15} />
                        </button>
                      )}
                    </TagHeading>
                  );
                }
                case 'paragraph':
                  return (
                    <p key={idx} style={{ marginBottom: '1.5rem', color: 'var(--text-main)' }}>
                      {renderParagraph(section.content || section.text, post?.complicatedWords)}
                    </p>
                  );
                case 'list': {
                  const ListTag = section.ordered ? 'ol' : 'ul';
                  return (
                    <ListTag key={idx} style={{ paddingLeft: '2rem', marginBottom: '1.5rem', color: 'var(--text-main)' }}>
                      {section.items.map((item, i) => (
                        <li key={i} style={{ marginBottom: '0.5rem' }}>{item}</li>
                      ))}
                    </ListTag>
                  );
                }
                case 'table': {
                  const headers = Array.isArray(section.headers) ? section.headers : [];
                  const rows = Array.isArray(section.rows) ? section.rows : [];
                  if (!headers.length || !rows.length) return null;
                  const cols = headers.map((h, ci) => ({
                    key: `c${ci}`,
                    label: h,
                    render: (val) => (
                      <span style={{ whiteSpace: 'normal', wordBreak: 'normal', overflowWrap: 'break-word', display: 'inline-block', lineHeight: 1.45 }}>
                        {val}
                      </span>
                    ),
                  }));
                  const data = rows.map((r, ri) => {
                    const obj = { id: `row-${idx}-${ri}` };
                    headers.forEach((_, ci) => {
                      obj[`c${ci}`] = Array.isArray(r) ? r[ci] : r?.[headers[ci]] ?? '';
                    });
                    return obj;
                  });
                  return (
                    <div key={idx} style={{ margin: '1.75rem 0' }}>
                      <DataTable columns={cols} data={data} pagination={false} globalSearch={false} />
                    </div>
                  );
                }
                case 'metric_cards': {
                  const cards = Array.isArray(section.cards) ? section.cards : [];
                  if (!cards.length) return null;
                  return (
                    <div
                      key={idx}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                        gap: 12,
                        margin: '1.75rem 0',
                      }}
                    >
                      {cards.map((c, ci) => (
                        <div
                          key={ci}
                          style={{
                            padding: '14px 16px',
                            borderRadius: 10,
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                          }}
                        >
                          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#003666', lineHeight: 1.2 }}>
                            {c.value}
                          </div>
                          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', marginTop: 4 }}>
                            {c.label}
                          </div>
                          {c.subtext && (
                            <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: 2, lineHeight: 1.35 }}>
                              {c.subtext}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                }
                case 'callout': {
                  if (section.variant === 'myth_vs_fact') {
                    return (
                      <div
                        key={idx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                          gap: 12,
                          margin: '1.75rem 0',
                        }}
                      >
                        <div style={{ padding: '14px 16px', borderRadius: 10, background: '#fef2f2', border: '1px solid #fecaca' }}>
                          <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#b91c1c', marginBottom: 4 }}>
                            {isEs ? 'Mito común' : 'Common Myth'}
                          </div>
                          <div style={{ fontSize: '0.88rem', color: '#7f1d1d', lineHeight: 1.5 }}>{section.myth}</div>
                        </div>
                        <div style={{ padding: '14px 16px', borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                          <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#15803d', marginBottom: 4 }}>
                            {isEs ? 'Lo que muestra la ciencia' : 'What Research Shows'}
                          </div>
                          <div style={{ fontSize: '0.88rem', color: '#14532d', lineHeight: 1.5 }}>{section.fact}</div>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={idx}
                      style={{
                        margin: '1.75rem 0',
                        padding: '14px 18px',
                        borderRadius: 10,
                        background: '#f8fbff',
                        border: '1px solid #bfdbfe',
                        borderLeft: '4px solid #1a73e8',
                      }}
                    >
                      {section.title && (
                        <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#003666', marginBottom: 4 }}>
                          {section.title}
                        </div>
                      )}
                      <div style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.55 }}>{section.text}</div>
                    </div>
                  );
                }
                case 'steps': {
                  const items = Array.isArray(section.items) ? section.items : [];
                  if (!items.length) return null;
                  return (
                    <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: '1.75rem 0' }}>
                      {items.map((st, si) => (
                        <div
                          key={si}
                          style={{
                            display: 'flex',
                            gap: 12,
                            alignItems: 'flex-start',
                            padding: '12px 14px',
                            borderRadius: 10,
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                          }}
                        >
                          <span
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 999,
                              background: '#1a73e8',
                              color: '#fff',
                              fontSize: '0.78rem',
                              fontWeight: 800,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              marginTop: 2,
                            }}
                          >
                            {si + 1}
                          </span>
                          <div>
                            <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>{st.title}</div>
                            {st.desc && <div style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.5, marginTop: 2 }}>{st.desc}</div>}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                }
                default:
                  return null;
              }
            })}

            <ReferencesAccordion post={post} isEs={isEs} />

            {/* ── Toast notification ── */}
            {shareToast && (
              <div
                role="status"
                aria-live="polite"
                style={{
                  position: 'fixed',
                  bottom: '2rem',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: shareToast === 'copied' || shareToast === 'shared' ? 'var(--color-success)' : 'var(--color-danger)',
                  color: 'var(--color-bg-surface)',
                  padding: '0.75rem 1.5rem',
                  borderRadius: '999px',
                  fontWeight: '600',
                  fontSize: '0.9rem',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  zIndex: 9999,
                  animation: 'toastIn 0.3s ease'
                }}
              >
                <Check size={16} />
                {shareToast === 'copied' ? 'Link copied to clipboard' : 'Article shared!'}
              </div>
            )}
            {nextInSeries && (
              <div
                style={{
                  marginTop: '2rem',
                  padding: '16px 18px',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#0d9488' }}>
                    {isEs ? 'Siguiente Lectura Recomendada' : 'Continue This Topic · Next Read'}
                  </div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#0f172a', marginTop: 2 }}>{nextInSeries.title}</div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 2 }}>
                    {nextInSeries.readTime || 6} {isEs ? 'min lectura' : 'min read'}
                  </div>
                </div>
                <div style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap' }}>
                  <Link
                    href={`/blog/topic/${normalizeBlogCategory(post.category).id}`}
                    className="gcp-btn-secondary"
                    style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    <span>{isEs ? 'Ver Tema Completo' : 'View Topic Hub'}</span>
                  </Link>
                  <Link
                    href={`/blog/${nextInSeries.slug}`}
                    className="gcp-btn-primary"
                    style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    <span>{isEs ? 'Leer Siguiente' : 'Read Next'}</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            )}
          </article>

          {/* Categorized Clinical Journal Sidebar */}
          <JournalSidebar
            post={post}
            allPosts={blogPosts}
            headings={headings}
            activeHeadingId={activeHeadingId}
            isEs={isEs}
            onAskAi={() => {
              const articleContext = post.aiContent ? `\n\n---\nARTICLE KNOWLEDGE BASE:\n${post.aiContent.slice(0, 2000)}` : '';
              const relatedLinksContext = post.relatedLinks?.length
                ? `\n\nARTICLE LINKS: ${post.relatedLinks.map((l) => `${l.label} (${l.url})`).join(', ')}`
                : '';
              const query = `[ARTICLE_ANALYSIS] Please do the following for "${post.title}":\n1. SUMMARY (3 sentences)\n2. RECOMMENDED PEPTIDES\n3. RECOMMENDED PROTOCOLS\n4. SUPPLEMENTS\nContext:${articleContext}${relatedLinksContext}`;
              window.dispatchEvent(new CustomEvent('open-clinical-ai', { detail: { query, autoSend: true } }));
            }}
            resourcesSlot={
              post.relatedLinks && post.relatedLinks.length > 0 ? (() => {
                const protocols = post.relatedLinks.filter((l) => l.url?.startsWith('/protocol'));
                const peptides = post.relatedLinks.filter((l) => l.url?.startsWith('/product'));
                const supplements = post.relatedLinks.filter((l) => l.url?.startsWith('/supplement') || l.url?.includes('supplement'));
                const testing = post.relatedLinks.filter((l) => l.url?.startsWith('/test') || l.url?.includes('testing') || l.url?.includes('diagnostics'));
                const groups = [
                  { title: 'Protocols', icon: '📋', links: protocols, accentColor: 'var(--primary)', bgColor: 'rgba(0,54,102,0.04)' },
                  { title: 'Peptides', icon: '⚗️', links: peptides, accentColor: 'var(--secondary)', bgColor: 'rgba(0,150,204,0.04)' },
                  { title: 'Supplements', icon: '💊', links: supplements, accentColor: '#7c3aed', bgColor: 'rgba(124,58,237,0.04)' },
                  { title: 'Testing', icon: '🧪', links: testing, accentColor: 'var(--color-success)', bgColor: 'rgba(5,150,105,0.04)' },
                ].filter((g) => g.links.length > 0);
                if (!groups.length) return null;
                return (
                  <div className="jrn-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {groups.map((g) => (
                      <div key={g.title}>
                        <div className="jrn-card-title" style={{ color: g.accentColor }}>
                          <span>{g.icon} {g.title}</span>
                          <span>{g.links.length}</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          {g.links.map((link, idx) => (
                            <InteractiveResourceCard key={idx} link={link} accentColor={g.accentColor} bgColor={g.bgColor} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })() : null
            }
          />
        </div>

        {/* Bottom Related Posts Section */}
        {relatedPosts.length > 0 && (
          <section style={{ marginTop: '5rem', borderTop: '1px solid var(--border)', paddingTop: '4rem' }}>
            <h2 style={{ fontSize: '1.75rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '2.5rem', textAlign: 'center' }}>
              Further Research & Reading
            </h2>
            <div className="grid-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
              {relatedPosts.map(relPost => (
                <article 
                  key={relPost.slug} 
                  className="card card--hover"
                  style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    height: '100%', 
                    borderRadius: '16px',
                    overflow: 'hidden',
                    padding: 0
                  }}
                >
                  {/* Hero background decoration */}
                  <div 
                    style={{ 
                      height: '8px', 
                      background: relPost.heroGradient || 'linear-gradient(to right, var(--primary), var(--secondary))' 
                    }} 
                  />
                  <div style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                    <span 
                      style={{ 
                        alignSelf: 'flex-start',
                        fontSize: '0.7rem', 
                        fontWeight: '700', 
                        textTransform: 'uppercase', 
                        color: relPost.accentColor || 'var(--secondary)',
                        letterSpacing: '0.05em',
                        marginBottom: '0.75rem'
                      }}
                    >
                      {relPost.category}
                    </span>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '0.75rem', lineHeight: '1.4' }}>
                      <Link href={`/blog/${relPost.slug}`} style={{ color: 'var(--text-main)', textDecoration: 'none' }}>
                        {relPost.title}
                      </Link>
                    </h3>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: '1.6', marginBottom: '1.5rem', flexGrow: 1 }}>
                      {relPost.excerpt}
                    </p>
                    <Link 
                      href={`/blog/${relPost.slug}`} 
                      style={{ 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        color: 'var(--primary)', 
                        textDecoration: 'none', 
                        fontWeight: '600', 
                        fontSize: '0.9rem',
                        marginTop: 'auto'
                      }}
                    >
                      Read full article
                      <ArrowRight size={14} style={{ marginLeft: '6px' }} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
      <GcpSideDrawer
        isOpen={showEditorialDrawer}
        onClose={() => setShowEditorialDrawer(false)}
        title={isEs ? 'Estándares Editoriales de Atlas' : 'Atlas Editorial & Review Standards'}
        subtitle="E-E-A-T · Evidence Transparency & Freshness"
        width="480px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: '0.9rem', lineHeight: 1.6, color: '#334155' }}>
          <div style={{ padding: 12, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 700, color: '#003666', marginBottom: 4 }}>
              {isEs ? '1. Autoría y Fuentes Primarias' : '1. Authorship & Primary Literature'}
            </div>
            <p style={{ margin: 0 }}>
              {isEs
                ? 'Todos los artículos de Atlas Blog se publican bajo Atlas y se contrastan con literatura revisada por pares indexada en PubMed y Europe PMC.'
                : 'All Atlas Blog articles are published under Atlas and grounded in peer-reviewed studies indexed in PubMed and Europe PMC.'}
            </p>
          </div>
          <div style={{ padding: 12, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 700, color: '#003666', marginBottom: 4 }}>
              {isEs ? '2. Niveles de Evidencia' : '2. Evidence Tier Classification'}
            </div>
            <p style={{ margin: 0 }}>
              {isEs
                ? 'Cada artículo muestra su nivel de respaldo científico (Estudios en Humanos, Revisión/Cohortes o Evidencia Mecanística/Preclínica) para evitar exageraciones.'
                : 'Every article displays its evidence tier (Human Studies, Review & Cohort Data, or Mechanistic & Preclinical) so readers know the strength of the data.'}
            </p>
          </div>
          <div style={{ padding: 12, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 700, color: '#003666', marginBottom: 4 }}>
              {isEs ? '3. Alcance Divulgativo (No Diagnóstico)' : '3. Educational Scope (Non-Diagnostic)'}
            </div>
            <p style={{ margin: 0 }}>
              {isEs
                ? 'El contenido tiene fines exclusivamente educativos e informativos sobre longevidad y bienestar. No constituye diagnóstico médico ni prescripción.'
                : 'Content is strictly educational for longevity and general wellness. It does not provide medical diagnosis or individualized prescriptions.'}
            </p>
          </div>
          <div style={{ padding: 12, borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
            <div style={{ fontWeight: 700, color: '#166534', marginBottom: 4 }}>
              {isEs ? '4. Revisión Periódica Automática' : '4. Automated 90-Day Freshness Cycle'}
            </div>
            <p style={{ margin: 0, color: '#14532d' }}>
              {isEs
                ? 'Nuestro sistema revisa mensualmente los artículos con más de 90 días frente a nuevas publicaciones en Europe PMC para mantener actualizada la sección 2026 Research Snapshot.'
                : 'Our monthly editorial pipeline checks articles older than 90 days against newly indexed Europe PMC studies to keep the Research Snapshot current.'}
            </p>
            {post?.updatedAt && (
              <div style={{ marginTop: 6, fontSize: '0.78rem', fontWeight: 700, color: '#166534' }}>
                {isEs ? 'Última revisión de este artículo:' : 'Last reviewed for this article:'}{' '}
                {new Date(post.updatedAt).toLocaleDateString(isEs ? 'es-ES' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
              </div>
            )}
          </div>
        </div>
      </GcpSideDrawer>
      <ArticleContextualFooter post={post} allPosts={blogPosts} isEs={isEs} />
    </div>
  );
}