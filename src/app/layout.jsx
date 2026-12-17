import '../index.css';
import '../styles/design-tokens.css';
import '../styles/gcp-m3-tokens.css';
import '../styles/gcp-primitives.css';
import '../styles/atlas-primitives.css';
import NextProviders from './NextProviders';
import { cookies } from 'next/headers';
import { serverConfig } from '../authConfig';
import { getServerSessionUser } from '@/lib/serverAdminAuth';
import GlobalClientWrapper from './GlobalClientWrapper';
import { Suspense } from 'react';
import Script from 'next/script';
import localFont from 'next/font/local';

const inter = localFont({
  src: './fonts/inter-latin-wght-normal.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-inter',
  display: 'swap',
  fallback: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
});

const jetbrainsMono = localFont({
  src: './fonts/jetbrains-mono-latin-wght-normal.woff2',
  weight: '100 800',
  style: 'normal',
  variable: '--font-jetbrains-mono',
  display: 'swap',
  fallback: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
});

const ibmPlexArabic = localFont({
  src: [
    { path: './fonts/ibm-plex-sans-arabic-400.woff2', weight: '400', style: 'normal' },
    { path: './fonts/ibm-plex-sans-arabic-600.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-arabic',
  display: 'swap',
  fallback: ['IBM Plex Sans Arabic', 'Tahoma', 'Arial', 'sans-serif'],
});


export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com'),
  title: {
    default: 'Atlas Health Services — Precision Peptide & Clinical Protocol Intelligence',
    template: '%s | Atlas Health Services'
  },
  description: 'Atlas Health Services is the institutional medical intelligence platform for evidence-based peptide protocols, compounding pharmacy supply, and certified bulk active pharmaceutical ingredients (APIs).',
  applicationName: 'Atlas Health Services',
  keywords: [
    'Atlas Health Services',
    'Atlas Health',
    'Atlas Peptides',
    'clinical peptide protocol directory',
    'compounding pharmacy API supplier',
    'BPC-157 clinical blueprint',
    'Semax and Selank protocols',
    'Tirzepatide bulk active pharmaceutical ingredient',
    'high-purity HPLC peptides UAE Saudi Arabia',
    'longevity medicine clinical database',
    'physician peptide prescribing platform'
  ],
  authors: [{ name: 'Atlas Clinical Advisory Board', url: 'https://www.atlashealth-services.com' }],
  creator: 'Atlas Health Services',
  publisher: 'Atlas Health Services',
  manifest: '/manifest.json',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: 'Atlas Health Services — Precision Peptide & Clinical Protocol Intelligence',
    description: 'Standardized clinical blueprints, HPLC-certified peptides, and bulk active ingredients for licensed physicians and compounding facilities.',
    url: 'https://www.atlashealth-services.com',
    siteName: 'Atlas Health Services',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Atlas — Precision Peptide & Clinical Protocol Intelligence',
    description: 'Evidence-based clinical protocols and certified bulk APIs for regenerative medicine and longevity.',
  },
  alternates: {
    canonical: 'https://www.atlashealth-services.com',
    languages: {
      'en-US': 'https://www.atlashealth-services.com',
      'ar-SA': 'https://www.atlashealth-services.com/ar',
    },
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.svg',
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

const medicalOrgSchema = {
  '@context': 'https://schema.org',
  '@type': 'MedicalOrganization',
  name: 'Atlas Health Services',
  alternateName: 'Atlas Health — Precision Peptide & Protocol Intelligence Platform',
  url: 'https://www.atlashealth-services.com',
  logo: 'https://www.atlashealth-services.com/icon-512.png',
  medicalSpecialty: [
    'Endocrinology',
    'Dermatology',
    'SportsMedicine',
    'Geriatrics'
  ],
  knowsAbout: [
    'Peptide Therapeutics',
    'BPC-157',
    'Semax',
    'Selank',
    'Active Pharmaceutical Ingredients',
    'Compounding Formulations',
    'Longevity Medicine'
  ]
};

async function AuthWrapper({ children }) {
  let serverUser = null;
  try {
    const cookieStore = await cookies();
    if (cookieStore.has('__session') || cookieStore.has(serverConfig.cookieName)) {
      serverUser = await getServerSessionUser();
    }
  } catch (err) {
    if (err?.digest?.startsWith('DYNAMIC_SERVER_USAGE') || err?.message?.includes('Dynamic server usage')) {
      throw err;
    }
    serverUser = null;
  }

  return (
    <NextProviders serverUser={serverUser}>
      <GlobalClientWrapper>
        {children}
      </GlobalClientWrapper>
    </NextProviders>
  );
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} ${ibmPlexArabic.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var host = window.location.hostname;
                  if (host && (host.indexOf('med-peptides-app') !== -1 || host.indexOf('med-peptides') !== -1)) {
                    var canonicalUrl = 'https://www.atlashealth-services.com' + window.location.pathname + window.location.search + window.location.hash;
                    window.location.replace(canonicalUrl);
                  }
                  if ('scrollRestoration' in window.history) {
                    window.history.scrollRestoration = 'manual';
                  }
                  if (!window.location.hash) {
                    window.scrollTo(0, 0);
                  }
                } catch(e) {}
              })();
            `
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(medicalOrgSchema) }}
        />
      </head>
      <body suppressHydrationWarning>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-LYMXGY71FJ"
          strategy="afterInteractive"
        />
        <Script id="ga4-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){window.dataLayer.push(arguments);}
            window.gtag = window.gtag || gtag;
            gtag('js', new Date());
            gtag('config', 'G-LYMXGY71FJ', { send_page_view: false });
          `}
        </Script>
        <div id="root">
          <Suspense fallback={<div className="spinner-container"><span className="global-spinner"></span></div>}>
            <AuthWrapper>
              {children}
            </AuthWrapper>
          </Suspense>
        </div>
      </body>
    </html>
  );
}

