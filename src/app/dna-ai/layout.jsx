import React from 'react';
import localFont from 'next/font/local';

const ibmPlexSansArabic = localFont({
  src: [
    { path: '../fonts/ibm-plex-sans-arabic-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/ibm-plex-sans-arabic-600.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-ibm-arabic',
  display: 'swap',
  fallback: ['IBM Plex Sans Arabic', 'Tahoma', 'Arial', 'sans-serif'],
});

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
};

export default function DnaAiStandaloneLayout({ children }) {
  return (
    <div
      className={ibmPlexSansArabic.variable}
      style={{
        width: '100%',
        height: '100dvh',
        overflow: 'hidden',
        backgroundColor: '#f8f9fa',
      }}
    >
      {children}
    </div>
  );
}
