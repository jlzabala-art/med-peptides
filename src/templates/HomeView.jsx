"use client";

 
import React, { useMemo, useEffect, useState, useCallback } from 'react';
import { safeReplaceState } from '@/hooks/useSafeUrlState';
import { usePageMeta } from '../hooks/usePageMeta';
import app from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useHomeLayout, DEFAULT_GUEST_SECTIONS, DEFAULT_PRO_SECTIONS, PRO_ROLES } from '../hooks/useHomeLayout';
import HomeSectionRenderer from '../components/HomeSectionRenderer';
import HomeLayoutSkeleton from '../components/HomeLayoutSkeleton';
import MoleculeParticles from '../components/MoleculeParticles';
import useGuestPreferences from '../hooks/useGuestPreferences';
import ClinicalFormatSwitcher from '../components/pricing/shared/ClinicalFormatSwitcher';
import HomeQuickIntentStrip from '../components/home/HomeQuickIntentStrip';
import HomePlatformCapabilities from '../components/home/HomePlatformCapabilities';
import { useRegisterAtlasContext } from '@/context/AtlasContextProvider';

/**
 * HomeView — unified homepage router for all 8 roles.
 */
export default function HomeView({
  forcedRole,
  userProfile,
  onSelectCategory,
  onSelectProduct,
  onSelectProtocol,
  onOpenSearch,
  onOpenCart,
  searchQuery,
  setSearchQuery,
}) {
  const { activeRole, isProfessional, user } = useAuth();
  const { layout, loading } = useHomeLayout();

  useRegisterAtlasContext(
    {
      contextType: 'home',
      storageKey: 'public-home',
      contextAnchor: {
        type: 'home',
        sectionTitle: 'Atlas Health Services Ecosystem',
        welcomeIntro:
          'Ask about EU GMP personalized supplement compounding (118 actives), 24Genomics & Bloodo biomarker panels, Colway bio-actives, or peptide reconstitution.',
        suggestedQuestions: [
          'How does personalized EU GMP supplement compounding work?',
          'What is included in 24Genomics & Bloodo panels?',
          'How do I use the Peptide Reconstitution Calculator?',
        ],
      },
      bottomBar: {
        summaryTitle: 'Atlas Health Services',
        summarySubtitle: 'Compounding · 24Genomics & Bloodo · Colway · Calculator',
        atlasAiLabel: 'Ask Atlas AI',
      },
    },
    []
  );
  
  // Use forcedRole if provided (for dedicated landing pages), otherwise activeRole
  const renderRole = forcedRole || activeRole;

  useEffect(() => {
    if (typeof window !== 'undefined') {
      import('firebase/analytics').then(({ getAnalytics, logEvent, isSupported }) => {
        isSupported().then((supported) => {
          if (supported && app) {
            try {
              const analytics = getAnalytics(app);
              logEvent(analytics, `home_view_${renderRole}`);
            } catch { /* analytics unavailable */ }
          }
        }).catch(() => {});
      }).catch(() => {});
    }
  }, [renderRole]);

  const structuredData = useMemo(() => ({
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Atlas Health",
    "url": "https://www.atlashealth-services.com/",
    "potentialAction": {
      "@type": "SearchAction",
      "target": "https://www.atlashealth-services.com/search?q={search_term_string}",
      "query-input": "required name=search_term_string"
    }
  }), []);

  usePageMeta({
    title: 'Atlas Health Services | Genomics, Biomarker Panels, Clinical Protocols & Precision Formulations',
    description: 'Atlas Health Services connects wellness genomics (24Genomics), capillary DBS biomarker panels (Bloodo), physician clinical intake workflows, personalized EU GMP supplement compounding, and peptide protocols.',
    canonicalUrl: 'https://www.atlashealth-services.com/',
    structuredData
  });

  // --- Audience Tab State for Guest Home (null until user chooses a profile) ---
  const [audience, setAudience] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const param = new URLSearchParams(window.location.search).get('audience');
    if (param === 'clinic' || param === 'supplier' || param === 'consumer') {
      setAudience(param);
    }
  }, []);

  const handleAudienceChange = useCallback((nextAudience) => {
    setAudience(nextAudience);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (!nextAudience) url.searchParams.delete('audience');
      else url.searchParams.set('audience', nextAudience);
      safeReplaceState(url.toString());
    }
  }, []);

  // --- Seed-to-Hero Bridge ---
  const [heroSeedQuery, setHeroSeedQuery] = useState('');
  const { prefs, hasCompleted } = useGuestPreferences();

  const handleSeedSearch = useCallback((query) => {
    setHeroSeedQuery(query);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      onOpenSearch?.(query);
    }, 150);
  }, [onOpenSearch]);

  const handleExternalQueryConsumed = useCallback(() => {
    setHeroSeedQuery('');
  }, []);

  const handleOpenAI = useCallback((seedQuery = '', displayText = '') => {
    window.dispatchEvent(
      new CustomEvent('open-clinical-ai', {
        detail: { query: seedQuery, autoSend: Boolean(seedQuery), displayText },
      })
    );
  }, []);

  // --- Layout Loading & Dynamic Reordering ---
  let sections = loading 
    ? null 
    : (layout[renderRole] || [])
        .filter(s => s.enabled && s.id !== 'FeaturedCategories');

  if (sections && hasCompleted && ['guest', 'patient'].includes(renderRole)) {
    sections = sections.map(sec => {
      let newOrder = sec.order;
      let isEnabled = sec.enabled;

      if (prefs?.experienceLevel === 'advanced' || prefs?.experienceLevel === 'intermediate') {
        if (sec.id === 'StepByStepGuide' || sec.id === 'GuestIntroTeaser') isEnabled = false;
        if (sec.id === 'ProtocolPreviewCards') newOrder = 0.5; // Right under Hero
        if (sec.id === 'BeginnerCollections') isEnabled = false;
      } else {
        if (sec.id === 'BeginnerCollections') newOrder = 0.5; // Right under Hero
        if (sec.id === 'ProtocolPreviewCards') newOrder = 90; // Move down
      }

      return { ...sec, order: newOrder, enabled: isEnabled };
    }).filter(s => s.enabled);
  }

  if (sections) {
    if (!isProfessional && ['guest', 'patient'].includes(renderRole)) {
      sections = sections.filter((sec) => {
        if (sec.id === 'B2cServicesShowcase') return audience === 'consumer';
        if (sec.id === 'B2bEcosystemIntro') return audience === 'clinic' || audience === 'supplier';
        return true;
      });
    }
    sections.sort((a, b) => a.order - b.order);
  }

  const sharedProps = {
    onSelectProduct,
    onSelectCategory,
    onSelectProtocol,
    onOpenSearch,
    onOpenCart,
    searchQuery,
    setSearchQuery,
    user,
    userProfile,
    isProfessional,
    // Seed-to-Hero
    onSeedSearch: handleSeedSearch,
    externalQuery: heroSeedQuery,
    onExternalQuery: handleExternalQueryConsumed,
    // Goal-to-AI
    onOpenAI: handleOpenAI,
    // Audience Home Tab
    audience,
    onAudienceChange: handleAudienceChange,
  };

  if (!sections) {
    // Skeleton fallback
    const fallbackSecs = PRO_ROLES.includes(renderRole) ? DEFAULT_PRO_SECTIONS : DEFAULT_GUEST_SECTIONS;
    const skeletonSections = fallbackSecs.filter(s => s.enabled).sort((a, b) => a.order - b.order);
    return <HomeLayoutSkeleton sections={skeletonSections} />;
  }

  return (
    <div style={{ position: 'relative', background: '#f8f9fa' }}>
      {isProfessional && <ClinicalFormatSwitcher activeFormat="" />}
      <MoleculeParticles />
      <div className="home-seq" style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '32px' }}>
        {sections.map((section, idx) => (
          <React.Fragment key={section.id}>
            <HomeSectionRenderer
              id={section.id}
              index={idx}
              visibility={section.visibility ?? 'all'}
              props={sharedProps}
            />
            {idx === 0 && (Boolean(audience) || isProfessional) && (
              <HomeQuickIntentStrip
                activeRole={activeRole}
                onOpenSearch={onOpenSearch}
                onAudienceChange={handleAudienceChange}
              />
            )}
          </React.Fragment>
        ))}
        <HomePlatformCapabilities onOpenSearch={onOpenSearch} onSelectCategory={onSelectCategory} />
      </div>
    </div>
  );
}
