"use client";

import React from 'react';
import HomeView from '../templates/HomeView';
import { useAuth } from '../context/AuthContext';
import { useUIStore } from '../stores/uiStore';
import { useRouter } from 'next/navigation';
import { HomeBootstrapProvider } from '../context/HomeBootstrapContext';

export default function HomeClientWrapper({ initialProducts = [], initialBlogPosts = null, initialHomeLayout = null }) {
  const { isProfessional, userProfile, activeRole } = useAuth();
  const { setSearchQuery, setSearchInitialTab, setActiveModal, searchQuery } = useUIStore();
  const router = useRouter();

  React.useEffect(() => {
    if (!activeRole || activeRole === 'guest') return;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('public') === '1' || params.get('browse') === '1') return;
    }

    // Auto-route authenticated users to their corresponding operational portal
    const roleRoutes = {
      admin: '/admin',
      doctor: '/doctor',
      medical_director: '/doctor',
      fagron_doctor: '/doctor',
      wholesaler: '/wholesaler',
      wholeseller: '/wholesaler',
      supplier: '/supplier',
      clinic: '/clinic',
      pharmacy: '/pharmacy',
      compounding_pharmacy: '/pharmacy',
      patient: '/patient',
      pending: '/auth?tab=register',
    };

    const targetRoute = roleRoutes[activeRole];
    if (targetRoute) {
      router.replace(targetRoute);
    }
  }, [activeRole, router]);

  const handleCategorySelect = (cat) => {
    // Next.js routing logic for categories
    if (cat === 'Home') return router.push(activeRole === 'admin' ? '/admin' : '/');
    if (cat === 'Peptides' || cat === 'Products') return router.push('/collection/peptides');
    if (cat === 'FAQ') return router.push('/faq');
    if (cat === 'Contact' || cat === 'Partner') return router.push('/contact');
    if (cat === 'Supplies') return router.push('/collection/supplies');
    if (cat === 'Academy') return router.push('/academy');
    
    const focusAreaMap = {
      'Recovery & Repair': '/proto?goal=Recovery & Repair',
      'Metabolic & Weight': '/proto?goal=Metabolic & Weight',
      'Longevity & Anti-Aging': '/proto?goal=Longevity & Anti-Aging',
      'Cognitive & Mood': '/proto?goal=Cognitive & Mood',
      'Sleep & Circadian': '/proto?goal=Sleep & Circadian',
      'Hormonal Optimization': '/proto?goal=Hormonal Optimization',
      'Immune Support': '/proto?goal=Immune Support',
    };

    if (focusAreaMap[cat]) return router.push(focusAreaMap[cat]);
    if (cat === 'Research Pathways' || cat === 'Objectives') return router.push('/objectives');
    if (cat === 'Calculator') return router.push('/calculator');
    if (cat === 'About' || cat === 'Logistics') return router.push('/about');
    if (cat === 'Quality') return router.push('/quality');
    if (cat === 'Custom Synthesis') {
      if (isProfessional) router.push('/custom-synthesis');
      return;
    }
    if (cat === 'API Materials' || cat === 'API Dashboard' || cat === 'Wholesale') return router.push('/api-dashboard');
    if (cat === 'Admin') return router.push('/admin');
    if (cat === 'Dashboard') {
      const dashboardPath = (activeRole === 'admin') ? '/admin'
        : (activeRole === 'doctor' || activeRole === 'medical_director') ? '/doctor'
        : (activeRole === 'wholesaler' || activeRole === 'wholeseller') ? '/wholesaler'
        : activeRole === 'supplier' ? '/supplier'
        : activeRole === 'clinic' ? '/clinic'
        : '/patient';
      return router.push(dashboardPath);
    }
    if (cat === 'Settings') return router.push('/settings');
    if (cat === 'Legal') return router.push('/legal');

    const slug = cat.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    router.push(`/collection/${slug}`);
  };

  const handleProductSelect = (productOrName) => {
    const ROUTE_MAP = {
      supplement: (slug) => `/supplements/${slug}`,
      peptide: (slug) => `/p/${slug}`,
      testing: (slug) => `/testing/${slug}`,
      diagnostic: (slug) => `/testing/${slug}`,
    };

    if (typeof productOrName === 'object' && productOrName !== null) {
      const obj = productOrName;
      const slug = obj.slug || obj.id || (obj.name && obj.name.toLowerCase().replace(/\s+/g, '-'));
      if (!slug) return;

      const type = obj.productType || obj.type || (obj.category === 'Longevity Diagnostics' ? 'testing' : undefined);
      const routeFn = ROUTE_MAP[type];
      if (routeFn) return router.push(routeFn(slug));

      const isKnownPeptide = initialProducts.some(p => p.id === obj.id || p.slug === slug || p.name === obj.name);
      const isTestingCategory = obj.category === 'Longevity Diagnostics';
      router.push(isKnownPeptide ? `/p/${slug}` : isTestingCategory ? `/testing/${slug}` : `/supplements/${slug}`);
      return;
    }

    const product = initialProducts.find(p => p.name === productOrName || p.id === productOrName);
    if (product) {
      const slug = product.slug || product.name.toLowerCase().replace(/\s+/g, '-');
      router.push(`/p/${slug}`);
    } else {
      router.push(`/p/${productOrName.toLowerCase().replace(/\s+/g, '-')}`);
    }
  };

  return (
    <HomeBootstrapProvider initialBlogPosts={initialBlogPosts} initialLayoutDoc={initialHomeLayout}>
      <HomeView 
        isProfessional={isProfessional}
        userProfile={userProfile}
        onSelectCategory={handleCategorySelect}
        onSelectProduct={handleProductSelect}
        products={initialProducts}
        onOpenSearch={(q, tab) => {
          if (q !== undefined) setSearchQuery(q);
          if (tab) setSearchInitialTab(tab);
          setActiveModal('search');
        }}
        onOpenCart={() => setActiveModal('cart')}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />
    </HomeBootstrapProvider>
  );
}
