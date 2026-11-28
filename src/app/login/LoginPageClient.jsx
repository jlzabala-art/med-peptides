"use client";

import React, { Suspense } from 'react';
import AuthPage from '../../templates/AuthPage';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';

export default function AuthPortalPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8fafc' }}>
      <PublicUnifiedHeader breadcrumb={[{ label: 'Sign In' }]} />
      <main style={{ flex: 1 }}>
        <Suspense fallback={<div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="global-spinner" /></div>}>
          <AuthPage onBack={() => window.history.back()} />
        </Suspense>
      </main>
      <PublicUnifiedFooter />
    </div>
  );
}
