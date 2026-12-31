"use client";

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { FileText, LayoutGrid, List, Zap, Flame, Sparkles, Activity, ShieldCheck, Brain, Moon, Building2, Bookmark, ArrowRight } from '@/lib/icons';

const CATEGORY_ICONS = {
  recovery: Zap,
  metabolic: Flame,
  longevity: Sparkles,
  hormonal: Activity,
  immune: ShieldCheck,
  cognitive: Brain,
  sleep: Moon,
  'clinical-ops': Building2,
};
import { usePageMeta } from '../hooks/usePageMeta';
import { useRegisterAtlasContext } from '@/context/AtlasContextProvider';
import { usePublicWorkspace } from '@/context/PublicWorkspaceContext';
import { useBlogPosts } from '../hooks/useBlogPosts';
import { useSavedBlogPosts } from '../hooks/useSavedBlogPosts';
import BlogCard from '../components/blog/BlogCard';
import BriefsSubscribeBar from '../components/blog/BriefsSubscribeBar';
import BlogPagination, { BLOG_PAGE_SIZES } from '../components/blog/BlogPagination';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { safeReplaceState } from '@/hooks/useSafeUrlState';
import { BLOG_CATEGORIES, normalizeBlogCategory } from '../config/blogCategories';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import PageHeroCard from '@/components/ui/PageHeroCard';
import GlobalSearchBar from '@/components/ui/GlobalSearchBar';
import EmptyState from '@/components/ui/EmptyState';
import GcpSideDrawer from '@/components/ui/GcpSideDrawer';
import { extractClinicalTakeaways } from '@/utils/exportBlogBriefPdf';
import '../styles/blog.css';

/**
 * BlogPage — Clinical Journal Directory (GCP Console UX)
 * ─────────────────────────────────────────────────────────────────────────────
 * - AtlasLeftRailLayout with canonical categories + live counts
 * - Compact PageHeroCard + GlobalSearchBar (⌘K) + active filter chips
 * - 4 MetricCards + KpiScopeBar (Golden Rule #22)
 */
export default function BlogPage({ initialPosts = null }) {
  const workspace = usePublicWorkspace?.() || null;
  const isEs = workspace?.lang === 'es';
  const { savedSlugs, toggleSaved, isSaved } = useSavedBlogPosts();

  usePageMeta({
    title: isEs ? 'Atlas Blog — Ciencia, Longevidad y Bienestar | Atlas Health' : 'Atlas Blog — Science, Longevity & Wellness | Atlas Health',
    description: isEs ? 'Artículos basados en evidencia sobre péptidos, longevidad celular y bienestar para todos los perfiles.' : 'Evidence-based articles on peptides, cellular longevity, and wellness insights for every reader.',
    canonical: '/blog',
  });

  useRegisterAtlasContext({ label: 'Atlas Blog', page: 'blog', hidden: false }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [audienceLevel, setAudienceLevel] = useState('all');
  const [viewLayout, setViewLayout] = useState('grid');
  const [sortBy, setSortBy] = useState('newest');
  const [quickPreviewPost, setQuickPreviewPost] = useState(null);
  const { posts: blogPosts, loading } = useBlogPosts(false, initialPosts);

  // ── Pagination (GCP pager on desktop, progressive "Load more" on mobile) ──
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(BLOG_PAGE_SIZES[0]);
  const [mobileVisible, setMobileVisible] = useState(BLOG_PAGE_SIZES[0]);
  const gridTopRef = useRef(null);
  const urlHydrated = useRef(false);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const cat = sp.get('category');
    const q = sp.get('q');
    const focus = sp.get('focus');
    const sort = sp.get('sort');
    const pg = parseInt(sp.get('page') || '', 10);
    const size = parseInt(sp.get('size') || '', 10);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (cat) setActiveCategory(normalizeBlogCategory(cat).id);
     
    if (q) setSearchQuery(q);
    if (focus && ['all', 'wellness', 'longevity', 'research'].includes(focus)) setAudienceLevel(focus);
    if (sort && ['newest', 'shortest'].includes(sort)) setSortBy(sort);
     
    if (BLOG_PAGE_SIZES.includes(size)) { setPageSize(size); setMobileVisible(size); }
     
    if (pg > 1) setPage(pg);
    // Defer so the filter-reset effect below does not wipe the URL page on first mount
    setTimeout(() => { urlHydrated.current = true; }, 0);
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const p of blogPosts) {
      const id = normalizeBlogCategory(p.category).id;
      counts[id] = (counts[id] || 0) + 1;
    }
    return counts;
  }, [blogPosts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = blogPosts.filter((post) => {
      if (activeCategory === 'saved') {
        if (!savedSlugs.includes(post.slug)) return false;
      } else {
        const catMatch = activeCategory === 'All' || normalizeBlogCategory(post.category).id === activeCategory;
        if (!catMatch) return false;
      }
      if (audienceLevel !== 'all') {
        const rt = Number(post.readTime) || 6;
        const text = `${post.title || ''} ${post.excerpt || ''} ${(post.tags || []).join(' ')}`.toLowerCase();
        if (audienceLevel === 'wellness' && rt > 7 && /pharmacokinetic|pathway|receptor|vitro|assay/i.test(text)) return false;
        if (audienceLevel === 'longevity' && !/longev|aging|mitochond|nad|sleep|telomer|epithalon|cellular/i.test(text)) return false;
        if (audienceLevel === 'research' && !/mechanism|receptor|agonist|trial|study|assay|bioavailability|pathway/i.test(text)) return false;
      }
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        String(post.excerpt || '').toLowerCase().includes(q) ||
        String(post.translations?.es?.title || '').toLowerCase().includes(q) ||
        String(post.translations?.es?.excerpt || '').toLowerCase().includes(q) ||
        (post.tags || []).some((t) => String(t).toLowerCase().includes(q))
      );
    });
    if (sortBy === 'shortest') {
      return [...list].sort((a, b) => (Number(a.readTime) || 6) - (Number(b.readTime) || 6));
    }
    return list;
  }, [blogPosts, searchQuery, activeCategory, savedSlugs, audienceLevel, sortBy]);

  // Reset to first page whenever the result set changes (filters, search, sort)
  useEffect(() => {
    if (!urlHydrated.current) return;
     
    setPage(1);
     
    setMobileVisible(pageSize);
  }, [searchQuery, activeCategory, audienceLevel, sortBy, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedPosts = useMemo(() => {
    if (isMobile) return filteredPosts.slice(0, mobileVisible);
    const start = (safePage - 1) * pageSize;
    return filteredPosts.slice(start, start + pageSize);
  }, [filteredPosts, isMobile, mobileVisible, safePage, pageSize]);

  // Sync filter/page/size to URL (shareable, Safari-safe) without adding history entries
  useEffect(() => {
    if (!urlHydrated.current || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (activeCategory && activeCategory !== 'All') url.searchParams.set('category', activeCategory);
    else url.searchParams.delete('category');
    if (searchQuery.trim()) url.searchParams.set('q', searchQuery.trim());
    else url.searchParams.delete('q');
    if (audienceLevel !== 'all') url.searchParams.set('focus', audienceLevel);
    else url.searchParams.delete('focus');
    if (sortBy !== 'newest') url.searchParams.set('sort', sortBy);
    else url.searchParams.delete('sort');
    if (!isMobile && safePage > 1) url.searchParams.set('page', String(safePage));
    else url.searchParams.delete('page');
    if (pageSize !== BLOG_PAGE_SIZES[0]) url.searchParams.set('size', String(pageSize));
    else url.searchParams.delete('size');
    safeReplaceState(url.toString());
  }, [activeCategory, searchQuery, audienceLevel, sortBy, safePage, pageSize, isMobile]);

  const goToPage = useCallback((p) => {
    setPage(Math.max(1, Math.min(p, totalPages)));
    const el = gridTopRef.current;
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  }, [totalPages]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (activeCategory === 'saved') {
      chips.push({ key: 'category', label: isEs ? 'Filtro' : 'Filter', value: isEs ? 'Guardados' : 'Saved', onRemove: () => setActiveCategory('All') });
    } else if (activeCategory !== 'All') {
      const found = BLOG_CATEGORIES.find((c) => c.id === activeCategory);
      if (found) {
        chips.push({ key: 'category', label: isEs ? 'Tema' : 'Topic', value: isEs && found.labelEs ? found.labelEs : found.label, onRemove: () => setActiveCategory('All') });
      }
    }
    if (audienceLevel !== 'all') {
      const labels = {
        wellness: isEs ? 'Bienestar Diario' : 'Everyday Wellness',
        longevity: isEs ? 'Longevidad' : 'Longevity & Biohacking',
        research: isEs ? 'Investigación' : 'Research Depth',
      };
      chips.push({ key: 'focus', label: isEs ? 'Perfil' : 'Focus', value: labels[audienceLevel] || audienceLevel, onRemove: () => setAudienceLevel('all') });
    }
    if (searchQuery.trim()) {
      chips.push({ key: 'q', label: isEs ? 'Búsqueda' : 'Query', value: searchQuery.trim(), onRemove: () => setSearchQuery('') });
    }
    return chips;
  }, [activeCategory, audienceLevel, searchQuery, isEs]);

  const hasActiveFilters = activeCategory !== 'All' || audienceLevel !== 'all' || Boolean(searchQuery.trim()) || sortBy !== 'newest';
  const resetAllFilters = useCallback(() => {
    setActiveCategory('All');
    setAudienceLevel('all');
    setSearchQuery('');
    setSortBy('newest');
  }, []);

  const activeCatObj = BLOG_CATEGORIES.find((c) => c.id === activeCategory) || null;

  const navItems = useMemo(
    () => [
      { id: 'All', label: isEs ? 'Todos los Artículos' : 'All Articles', icon: LayoutGrid, badge: blogPosts.length || undefined },
      ...(savedSlugs.length > 0 ? [{ id: 'saved', label: isEs ? 'Guardados' : 'Saved', icon: Bookmark, badge: savedSlugs.length }] : []),
      ...BLOG_CATEGORIES.filter((c) => (categoryCounts[c.id] || 0) > 0).map((c) => ({
        id: c.id,
        label: isEs && c.shortLabelEs ? c.shortLabelEs : c.shortLabel,
        icon: CATEGORY_ICONS[c.id] || FileText,
        badge: categoryCounts[c.id],
      })),
    ],
    [blogPosts.length, categoryCounts, isEs, savedSlugs.length]
  );

  const readerFocusRailContent = (
    <div style={{ padding: '12px 12px 8px', borderTop: '1px solid #e2e8f0', marginTop: 8 }}>
      <div
        style={{
          fontSize: '0.66rem',
          fontWeight: 700,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: '#64748b',
          padding: '0 6px 6px',
        }}
      >
        {isEs ? 'Perfil de Lectura' : 'Reader Focus'}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {[
          { id: 'all', label: isEs ? 'Todos los perfiles' : 'All Profiles' },
          { id: 'wellness', label: isEs ? 'Bienestar Diario' : 'Everyday Wellness' },
          { id: 'research', label: isEs ? 'Investigación' : 'Research Depth' },
        ].map((lvl) => {
          const active = audienceLevel === lvl.id;
          return (
            <button
              key={lvl.id}
              type="button"
              onClick={() => setAudienceLevel(lvl.id)}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '7px 10px',
                borderRadius: 8,
                border: 'none',
                borderLeft: active ? '3px solid #1a73e8' : '3px solid transparent',
                background: active ? '#e8f0fe' : 'transparent',
                color: active ? '#1a73e8' : '#334155',
                fontSize: '0.78rem',
                fontWeight: active ? 700 : 500,
                cursor: 'pointer',
                boxSizing: 'border-box',
              }}
            >
              {lvl.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <AtlasLeftRailLayout
      title="Atlas Blog"
      status="published"
      statusLabel={isEs ? 'Actualizado' : 'Live'}
      entityId="ATLAS-BLOG"
      storageKey="atlas_rail_atlas_blog"
      navTitle={isEs ? 'Temas' : 'Topics'}
      navItems={navItems}
      activeNavId={activeCategory}
      onSelectNav={(id) => setActiveCategory(id)}
      extraRailContent={readerFocusRailContent}
      mobileTriggerLabel={isEs ? 'Temas y Filtros' : 'Topics & Blog Filters'}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          width: '100%',
          maxWidth: '1280px',
          margin: '0 auto',
          padding: 'clamp(6px, 1vw, 12px) clamp(12px, 2vw, 24px) 28px',
          boxSizing: 'border-box',
          minWidth: 0,
        }}
      >
        <PageHeroCard
          metaItems={[{ label: isEs ? 'AUDIENCIA:' : 'AUDIENCE:', value: isEs ? 'Todos los perfiles' : 'All Profiles & Readers' }]}
          title={
            activeCategory === 'saved'
              ? (isEs ? 'Artículos Guardados' : 'Saved Articles')
              : activeCatObj
                ? (isEs && activeCatObj.labelEs ? activeCatObj.labelEs : activeCatObj.label)
                : 'Atlas Blog'
          }
          subtitle={
            isEs
              ? 'Ciencia clara sobre longevidad, metabolismo y bienestar celular pensada para cualquier lector.'
              : 'Clear, evidence-backed writing on longevity, metabolism, and cellular wellness for every reader.'
          }
        />

        <GlobalSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={isEs ? 'Buscar artículos por título, tema o etiqueta…' : 'Search articles by title, topic or tag…'}
          namespace="public-atlas-blog"
          size="lg"
          resultCount={filteredPosts.length}
          isLoading={loading}
          filters={activeChips}
        />

        <div className="atlas-chip-rail atlas-chip-rail-mobile-only">
          <style>{`
            .atlas-chip-rail-mobile-only { display: none; }
            @media (max-width: 900px) {
              .atlas-chip-rail-mobile-only { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
            }
          `}</style>
          <button
            type="button"
            onClick={() => setActiveCategory('All')}
            style={{
              padding: '5px 12px', borderRadius: 16, fontSize: 12, fontWeight: 600, cursor: 'pointer',
              border: activeCategory === 'All' ? '1px solid #1a73e8' : '1px solid #dadce0',
              background: activeCategory === 'All' ? '#e8f0fe' : '#fff',
              color: activeCategory === 'All' ? '#1a73e8' : '#5f6368',
            }}
          >
            {isEs ? 'Todos' : 'All'} ({blogPosts.length})
          </button>
          {savedSlugs.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveCategory('saved')}
              style={{
                padding: '5px 12px', borderRadius: 16, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                border: activeCategory === 'saved' ? '1px solid #1a73e8' : '1px solid #dadce0',
                background: activeCategory === 'saved' ? '#e8f0fe' : '#fff',
                color: activeCategory === 'saved' ? '#1a73e8' : '#5f6368',
                display: 'inline-flex', alignItems: 'center', gap: 5,
              }}
            >
              <Bookmark size={12} /> {isEs ? 'Guardados' : 'Saved'} ({savedSlugs.length})
            </button>
          )}
          {BLOG_CATEGORIES.filter((c) => (categoryCounts[c.id] || 0) > 0).map((c) => {
            const selected = activeCategory === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveCategory(c.id)}
                style={{
                  padding: '5px 12px', borderRadius: 16, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  border: selected ? '1px solid #1a73e8' : '1px solid #dadce0',
                  background: selected ? '#e8f0fe' : '#fff',
                  color: selected ? '#1a73e8' : '#5f6368',
                }}
              >
                {isEs && c.shortLabelEs ? c.shortLabelEs : c.shortLabel} ({categoryCounts[c.id]})
              </button>
            );
          })}
        </div>

        {/* Minimalist borderless scope + sort + layout bar (filters live in left rail) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            padding: '2px 2px 0',
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: '0.78rem', color: '#5f6368' }}>
            <span>
              {hasActiveFilters
                ? (isEs ? `Mostrando ${filteredPosts.length} de ${blogPosts.length} artículos` : `Showing ${filteredPosts.length} of ${blogPosts.length} articles`)
                : (isEs ? `${blogPosts.length} artículos` : `${blogPosts.length} articles`)}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#1a73e8',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: '2px 4px',
                  whiteSpace: 'nowrap',
                }}
              >
                {isEs ? 'Limpiar filtros' : 'Reset filters'}
              </button>
            )}
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label={isEs ? 'Ordenar artículos' : 'Sort articles'}
              style={{
                height: 30,
                padding: '0 8px',
                borderRadius: 6,
                border: '1px solid #dadce0',
                fontSize: '0.75rem',
                color: '#3c4043',
                background: '#fff',
              }}
            >
              <option value="newest">{isEs ? 'Más recientes' : 'Newest first'}</option>
              <option value="shortest">{isEs ? 'Lectura más rápida' : 'Quickest read'}</option>
            </select>

            <div style={{ display: 'inline-flex', border: '1px solid #dadce0', borderRadius: 6, overflow: 'hidden' }}>
              <button
                type="button"
                onClick={() => setViewLayout('grid')}
                aria-label="Grid view"
                style={{
                  padding: '5px 8px',
                  border: 'none',
                  cursor: 'pointer',
                  background: viewLayout === 'grid' ? '#e8f0fe' : '#fff',
                  color: viewLayout === 'grid' ? '#1a73e8' : '#5f6368',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <LayoutGrid size={14} />
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('list')}
                aria-label="Compact list view"
                style={{
                  padding: '5px 8px',
                  border: 'none',
                  borderLeft: '1px solid #dadce0',
                  cursor: 'pointer',
                  background: viewLayout === 'list' ? '#e8f0fe' : '#fff',
                  color: viewLayout === 'list' ? '#1a73e8' : '#5f6368',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <List size={14} />
              </button>
            </div>
          </div>
        </div>

        <div ref={gridTopRef} aria-hidden="true" style={{ height: 0, margin: '-12px 0 0' }} />

        {!loading && filteredPosts.length === 0 ? (
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10 }}>
            <EmptyState
              icon={FileText}
              title={isEs ? 'Sin artículos que coincidan' : 'No matching articles'}
              subtitle={isEs ? 'Limpia tu búsqueda o selecciona otro tema para ver todos los artículos.' : 'Clear your search query or select another topic to browse all articles.'}
              action={{ label: isEs ? 'Limpiar Filtros' : 'Reset Filters', onClick: () => { setActiveCategory('All'); setAudienceLevel('all'); setSearchQuery(''); } }}
            />
          </div>
        ) : (
          <div
            className={viewLayout === 'grid' ? 'blog-grid' : undefined}
            style={
              viewLayout === 'list'
                ? { display: 'flex', flexDirection: 'column', gap: 14, padding: 0 }
                : { padding: 0, gap: 20 }
            }
          >
            {pagedPosts.map((post) => (
              <BlogCard
                key={post.slug}
                post={post}
                isEs={isEs}
                saved={isSaved(post.slug)}
                onToggleSave={toggleSaved}
                onQuickPreview={(p) => setQuickPreviewPost(p)}
                layout={viewLayout}
              />
            ))}
          </div>
        )}

        {filteredPosts.length > 0 && (
          <BlogPagination
            isMobile={isMobile}
            totalItems={filteredPosts.length}
            page={safePage}
            pageSize={pageSize}
            visibleCount={mobileVisible}
            onPageChange={goToPage}
            onPageSizeChange={(s) => setPageSize(s)}
            onLoadMore={() => setMobileVisible((v) => v + pageSize)}
            isEs={isEs}
          />
        )}

        <BriefsSubscribeBar isEs={isEs} source="atlas-blog" />
      </div>

      <GcpSideDrawer
        isOpen={Boolean(quickPreviewPost)}
        onClose={() => setQuickPreviewPost(null)}
        title={(isEs && quickPreviewPost?.translations?.es?.title) || quickPreviewPost?.title || 'Atlas Blog'}
        subtitle={quickPreviewPost ? `${quickPreviewPost.category || 'Atlas Blog'} · ${quickPreviewPost.readTime || 6} min` : ''}
        width="500px"
      >
        {quickPreviewPost && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: '#334155', margin: 0 }}>
              {(isEs && quickPreviewPost?.translations?.es?.excerpt) || quickPreviewPost.excerpt}
            </p>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#003666', marginBottom: 8 }}>
                {isEs ? 'Ideas clave en 30 segundos' : 'In 30 seconds · Key Takeaways'}
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', color: '#202124' }}>
                {extractClinicalTakeaways(quickPreviewPost).map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
            <a
              href={`/blog/${quickPreviewPost.slug}`}
              className="gcp-btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none' }}
            >
              <span>{isEs ? 'Leer artículo completo' : 'Read full article'}</span>
              <ArrowRight size={14} />
            </a>
          </div>
        )}
      </GcpSideDrawer>
    </AtlasLeftRailLayout>
  );
}
