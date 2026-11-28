"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import PortalProviders from '../../components/shared/PortalProviders';
import ExitProfessionalMode from '../../components/auth/ExitProfessionalMode';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';

export default function SessionEndedClient() {
  const router = useRouter();

  return (
    <PortalProviders>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8fafc' }}>
        <PublicUnifiedHeader breadcrumb={[{ label: 'Session Ended' }]} />
        <main style={{ flex: 1 }}>
          <ExitProfessionalMode onBack={() => router.push('/')} onLogin={() => router.push('/login')} />
        </main>
        <PublicUnifiedFooter />
      </div>
    </PortalProviders>
  );
}
