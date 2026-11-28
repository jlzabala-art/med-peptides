"use client";

import '../i18n';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { get, set, del } from 'idb-keyval';
import { usePathname } from 'next/navigation';

// Contexts
import { AuthProvider } from '../context/AuthContext';
import { TenantProvider } from '../context/TenantContext';
import { ShopProvider } from '../context/ShopProvider';
import { CartProvider } from '../context/CartProvider';
import { NotificationProvider } from '../context/NotificationContext';
import { PreferencesProvider } from '../context/PreferencesContext';
import { CopilotProvider } from '../context/CopilotContext';
import { ModalProvider } from '../hooks/ui/useModalStack';
import { JobQueueProvider } from '../context/JobQueueContext';
import { StorefrontModeProvider } from '../context/StorefrontModeContext';
import { AtlasContextProvider } from '../context/AtlasContextProvider';
import GlobalDrawerManager from '../components/shared/GlobalDrawerManager';
import NetworkStatusBanner from '../components/ui/NetworkStatusBanner';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,          // 5 minutes — aligned with repository RAM/LocalStorage TTL (Golden Rule #2)
      gcTime: 1000 * 60 * 60 * 2,         // 2 hours — keep in memory
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: 'always',        // Re-sync on network restore
      structuralSharing: true,             // Skip re-renders when data is structurally equal
      throwOnError: false,                 // Prevent query errors from crashing component tree
      placeholderData: (previousData) => previousData, // Prevents screen flickering on search/filter/page transitions
    },
    mutations: {
      throwOnError: false,                 // Same resilience for mutations
    },
  },
});

// Cache buster: invalidate persisted cache when app version changes
const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0';

const persister = createAsyncStoragePersister({
  storage: {
    getItem: async (key) => await get(key),
    setItem: async (key, value) => await set(key, value),
    removeItem: async (key) => await del(key),
  },
  key: `regen-query-cache-v${APP_VERSION}`,
});

export default function NextProviders({ children, serverUser }) {
  const pathname = usePathname();
  const isPublicFastPath =
    pathname?.startsWith('/p/') ||
    pathname?.startsWith('/verify') ||
    pathname?.startsWith('/dr') ||
    pathname?.startsWith('/rx') ||
    pathname?.startsWith('/proto') ||
    pathname?.startsWith('/collection') ||
    pathname?.startsWith('/pricing') ||
    pathname?.startsWith('/catalog');

  // 🚀 Fast-path for public & clinical portal routes:
  // Instant in-memory QueryClient, Zero IndexedDB lock/rehydration flicker, Zero Omnibar/Drawer background managers
  if (isPublicFastPath) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider serverUser={serverUser}>
          <TenantProvider>
            <AtlasContextProvider>
              <StorefrontModeProvider>
                <ShopProvider>
                  <CartProvider>
                    {children}
                    <GlobalDrawerManager />
                  </CartProvider>
                </ShopProvider>
              </StorefrontModeProvider>
            </AtlasContextProvider>
          </TenantProvider>
        </AuthProvider>
      </QueryClientProvider>
    );
  }

  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister }}>
      <AuthProvider serverUser={serverUser}>
          <TenantProvider>
            <AtlasContextProvider>
              <StorefrontModeProvider>
                <ShopProvider>
                  <CartProvider>
                    <NotificationProvider>
                      <PreferencesProvider>
                        <CopilotProvider>
                          <ModalProvider>
                            <JobQueueProvider>
                              {children}
                              <GlobalDrawerManager />
                              <NetworkStatusBanner />
                            </JobQueueProvider>
                          </ModalProvider>
                        </CopilotProvider>
                      </PreferencesProvider>
                    </NotificationProvider>
                  </CartProvider>
                </ShopProvider>
              </StorefrontModeProvider>
            </AtlasContextProvider>
          </TenantProvider>
      </AuthProvider>
    </PersistQueryClientProvider>
  );
}
