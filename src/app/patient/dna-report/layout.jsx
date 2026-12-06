import React from 'react';
import localFont from 'next/font/local';

const ibmPlexSansArabic = localFont({
  src: [
    {
      path: '../../fonts/ibm-plex-sans-arabic-400.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../fonts/ibm-plex-sans-arabic-600.woff2',
      weight: '600',
      style: 'normal',
    },
    {
      path: '../../fonts/ibm-plex-sans-arabic-600.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-ibm-arabic',
  display: 'swap',
});

export default function PatientDnaReportLayout({ children }) {
  return <div className={ibmPlexSansArabic.variable}>{children}</div>;
}
