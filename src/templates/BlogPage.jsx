"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { FileText, Layers, Clock, Calendar, LayoutGrid, List, Zap, Flame, Sparkles, Activity, ShieldCheck, Brain, Moon, Building2, Bookmark, ArrowRight } from '@/lib/icons';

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
import { BLOG_CATEGORIES, normalizeBlogCategory } from '../config/blogCategories';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import PageHeroCard from '@/components/ui/PageHeroCard';
import GlobalSearchBar from '@/components/ui/GlobalSearchBar';
import MetricCard from '@/components/ui/MetricCard';
import KpiScopeBar from '@/components/ui/KpiScopeBar';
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
export default function BlogPage() {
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
  const [scopeMode, setScopeMode] = useState('filtered');
  const { posts: blogPosts, loading } = useBlogPosts();

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const cat = sp.get('category');
    const q = sp.get('q');
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (cat) setActiveCategory(normalizeBlogCategory(cat).id);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (q) setSearchQuery(q);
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
        (post.tags || []).some((t) => String(t).toLowerCase().includes(q))
      );
    });
    if (sortBy === 'shortest') {
      return [...list].sort((a, b) => (Number(a.readTime) || 6) - (Number(b.readTime) || 6));
    }
    return list;
  }, [blogPosts, searchQuery, activeCategory, savedSlugs, audienceLevel, sortBy]);

  const activeChips = useMemo(() => {
    if (activeCategory === 'All') return [];
    if (activeCategory === 'saved') {
      return [{ key: 'category', label: isEs ? 'Filtro' : 'Filter', value: isEs ? 'Guardados' : 'Saved', onRemove: () => setActiveCategory('All') }];
    }
    const found = BLOG_CATEGORIES.find((c) => c.id === activeCategory);
    return found ? [{ key: 'category', label: isEs ? 'Categoría' : 'Category', value: isEs && found.labelEs ? found.labelEs : found.label, onRemove: () => setActiveCategory('All') }] : [];
  }, [activeCategory, isEs]);

  const kpiPool = scopeMode === 'filtered' ? filteredPosts : blogPosts;
  const avgRead = useMemo(() => {
    if (!kpiPool.length) return 0;
    const sum = kpiPool.reduce((acc, p) => acc + (Number(p.readTime) || 6), 0);
    return Math.round(sum / kpiPool.length);
  }, [kpiPool]);

  const latestDate = useMemo(() => {
    if (!kpiPool.length) return '—';
    const d = new Date(kpiPool[0].publishDate || kpiPool[0].createdAt || Date.now());
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }, [kpiPool]);

  const activeCatObj = BLOG_CATEGORIES.find((c) => c.id === activeCategory) || null;
  const activeCatCount = Object.values(categoryCounts).filter((n) => n > 0).length;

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

  return (
    <AtlasLeftRailLayout
      title="Atlas Blog"
      status="published"
      statusLabel={`${blogPosts.length} ${isEs ? 'Artículos' : 'Articles'}`}
      entityId="ATLAS-BLOG"
      storageKey="atlas_rail_atlas_blog"
      navTitle={isEs ? 'Temas' : 'Topics'}
      navItems={navItems}
      activeNavId={activeCategory}
      onSelectNav={(id) => setActiveCategory(id)}
      propertiesTitle={isEs ? 'Resumen del Blog' : 'Blog Summary'}
      properties={[
        { label: isEs ? 'Artículos' : 'Articles', value: String(blogPosts.length) },
        { label: isEs ? 'Temas' : 'Topics', value: String(activeCatCount) },
        { label: isEs ? 'Último' : 'Latest', value: latestDate },
      ]}
      mobileTriggerLabel={isEs ? 'Temas y Filtros' : 'Topics & Blog Filters'}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%', minWidth: 0 }}>
        <PageHeroCard
          brandRight="ATLAS BLOG"
          badges={[`${blogPosts.length} ${isEs ? 'Artículos' : 'Articles'}`, `${activeCatCount} ${isEs ? 'Temas' : 'Topics'}`]}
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

        <div className="atlas-chip-rail" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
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

        <KpiScopeBar
          scopeMode={scopeMode}
          onScopeModeChange={setScopeMode}
          filteredCount={filteredPosts.length}
          totalCount={blogPosts.length}
          isFiltered={Boolean(searchQuery || activeCategory !== 'All')}
          lang={isEs ? 'es' : 'en'}
        />

        <div className="atlas-micro-kpi-grid">
          <MetricCard compact title={isEs ? 'Artículos Publicados' : 'Published Articles'} value={kpiPool.length} subtitle={isEs ? 'Guías basadas en evidencia' : 'Evidence-backed guides'} icon={FileText} color="#1a73e8" loading={loading} />
          <MetricCard compact title={isEs ? 'Temas Activos' : 'Active Topics'} value={activeCatCount} subtitle={isEs ? 'Áreas de estudio' : 'Knowledge domains'} icon={Layers} color="#0d9488" loading={loading} />
          <MetricCard compact title={isEs ? 'Lectura Media' : 'Avg. Read Time'} value={`${avgRead} min`} subtitle={isEs ? 'Lectura ágil y clara' : 'Focused reading guides'} icon={Clock} color="#7c3aed" loading={loading} />
          <MetricCard compact title={isEs ? 'Última Publicación' : 'Latest Release'} value={latestDate} subtitle={isEs ? 'Actualizado mar/jue' : 'Updated Tue & Thu'} icon={Calendar} color="#0284c7" loading={loading} />
        </div>

        {/* GCP Toolbar: Audience Profile + Sort + Grid/List View */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
            padding: '8px 12px',
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: '#5f6368', marginRight: 2 }}>
              {isEs ? 'Perfil:' : 'Reader Focus:'}
            </span>
            {[
              { id: 'all', label: isEs ? 'Todos' : 'All Profiles' },
              { id: 'wellness', label: isEs ? 'Bienestar Diario' : 'Everyday Wellness' },
              { id: 'longevity', label: isEs ? 'Longevidad' : 'Longevity & Biohacking' },
              { id: 'research', label: isEs ? 'Investigación' : 'Research Depth' },
            ].map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                onClick={() => setAudienceLevel(lvl.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: audienceLevel === lvl.id ? '1px solid #1a73e8' : '1px solid #dadce0',
                  background: audienceLevel === lvl.id ? '#e8f0fe' : '#fff',
                  color: audienceLevel === lvl.id ? '#1a73e8' : '#5f6368',
                }}
              >
                {lvl.label}
              </button>
            ))}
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

        <BriefsSubscribeBar isEs={isEs} source="atlas-blog" />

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
                ? { display: 'flex', flexDirection: 'column', gap: 12, padding: 0 }
                : { padding: 0 }
            }
          >
            {filteredPosts.map((post) => (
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
      </div>

      <GcpSideDrawer
        isOpen={Boolean(quickPreviewPost)}
        onClose={() => setQuickPreviewPost(null)}
        title={quickPreviewPost?.title || 'Atlas Blog'}
        subtitle={quickPreviewPost ? `${quickPreviewPost.category || 'Atlas Blog'} · ${quickPreviewPost.readTime || 6} min` : ''}
        width="500px"
      >
        {quickPreviewPost && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: '#334155', margin: 0 }}>
              {quickPreviewPost.excerpt}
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
