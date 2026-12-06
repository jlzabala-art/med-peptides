import { buildDnaReportMetadata, renderDnaReportView } from '../dnaReportServerLoader';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  return buildDnaReportMetadata(sp, { forcedLanguage: 'ar' });
}

export default async function PatientDnaReportArabicPage({ searchParams }) {
  const sp = await searchParams;
  return renderDnaReportView(sp, { forcedLanguage: 'ar' });
}
