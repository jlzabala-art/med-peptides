import React from 'react';
import { getGenomicReport } from '@/services/genomicsRepository';
import {
  verifyCopilotToken,
  buildDnaCopilotUrl,
} from '@/utils/genomics/nutritionistAccess';
import { SUPPORTED_DNA_LANGUAGES } from '@/utils/genomics/dnaPortalI18n';
import DnaAiStandaloneClient from './DnaAiStandaloneClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const SAFE_SAMPLE_PATTERN = /^[a-zA-Z0-9_-]{3,64}$/;

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const sample = String(sp?.sample || '').trim();
  const lang = SUPPORTED_DNA_LANGUAGES.includes(sp?.lang) ? sp.lang : 'en';
  const stored = sample && SAFE_SAMPLE_PATTERN.test(sample) ? await getGenomicReport(sample).catch(() => null) : null;
  const patient = stored?.patientName || '';

  const title =
    lang === 'es'
      ? `Atlas DNA Copilot${patient ? ` · ${patient}` : ''}`
      : lang === 'ar'
        ? `مساعد Atlas الجيني${patient ? ` · ${patient}` : ''}`
        : `Atlas DNA Copilot${patient ? ` · ${patient}` : ''}`;

  const description =
    lang === 'es'
      ? 'Escáner nutricional personalizado basado en tu ADN por Atlas Health Services.'
      : lang === 'ar'
        ? 'ماسح التغذية الشخصي وفق حمضك النووي من Atlas Health Services.'
        : 'Personal DNA Nutrition Scanner & AI Copilot by Atlas Health Services.';

  return {
    title,
    description,
    robots: { index: false, follow: false },
    appleWebApp: {
      capable: true,
      title: 'Atlas DNA AI',
      statusBarStyle: 'default',
    },
  };
}

function AccessDeniedState({ reason, lang }) {
  const isEs = lang === 'es';
  const isAr = lang === 'ar';

  const heading = isEs
    ? 'Enlace de Atlas DNA Copilot inválido o incompleto'
    : isAr
      ? 'رابط مساعد Atlas الجيني غير صالح أو غير مكتمل'
      : 'Invalid or incomplete Atlas DNA Copilot link';

  const body =
    reason === 'missing_sample'
      ? isEs
        ? 'Este acceso requiere un código de muestra válido proporcionado por tu clínica o desde tu informe ADN.'
        : isAr
          ? 'يتطلب هذا الوصول رمز عينة صالحاً مقدماً من عيادتك أو من تقرير الحمض النووي الخاص بك.'
          : 'This direct link requires a valid sample code provided by your clinic or DNA report.'
      : isEs
        ? 'El token de acceso no coincide con esta muestra. Solicita un nuevo enlace seguro desde tu portal.'
        : isAr
          ? 'رمز الوصول لا يطابق هذه العينة. يرجى طلب رابط آمن جديد.'
          : 'The access token does not match this sample. Please request a fresh direct link from your clinic or DNA portal.';

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        backgroundColor: '#f8f9fa',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          backgroundColor: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '14px',
          padding: '24px',
          textAlign: 'center',
          boxShadow: '0 4px 16px rgba(32, 33, 36, 0.08)',
        }}
      >
        <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#202124', marginBottom: '8px' }}>
          {heading}
        </div>
        <div style={{ fontSize: '0.84rem', color: '#5f6368', lineHeight: 1.55 }}>{body}</div>
      </div>
    </div>
  );
}

export default async function DnaAiStandalonePage({ searchParams }) {
  const sp = await searchParams;
  const sampleCode = String(sp?.sample || '').trim();
  const initialLanguage = SUPPORTED_DNA_LANGUAGES.includes(sp?.lang) ? sp.lang : 'en';

  if (!sampleCode || !SAFE_SAMPLE_PATTERN.test(sampleCode)) {
    return <AccessDeniedState reason="missing_sample" lang={initialLanguage} />;
  }

  // Enforce HMAC copilot token (`ct`) whenever provided, or allow default demo sample without token
  const token = String(sp?.ct || '').trim();
  const isDemoSample = sampleCode === '24G-QA-90421';
  if (!isDemoSample && !verifyCopilotToken(sampleCode, token)) {
    return <AccessDeniedState reason="invalid_token" lang={initialLanguage} />;
  }

  // Lightweight Firestore lookup — only patient metadata, never the full 120KB portal bundle
  const storedReport = await getGenomicReport(sampleCode).catch(() => null);
  const fallbackPatientName =
    initialLanguage === 'es'
      ? 'Paciente de Nutrición de Precisión'
      : initialLanguage === 'ar'
        ? 'مريض التغذية الدقيقة'
        : 'Precision Nutrition Patient';
  const patientName = storedReport?.patientName || sp?.patient || fallbackPatientName;

  const shareCopilotUrl = buildDnaCopilotUrl({
    sampleCode,
    language: initialLanguage,
    includeToken: true,
  });

  const initialAction = String(sp?.action || '').trim();
  const initialScanMode = String(sp?.mode || 'auto').trim();

  return (
    <DnaAiStandaloneClient
      sampleCode={sampleCode}
      patientName={patientName}
      initialLanguage={initialLanguage}
      initialAction={initialAction}
      initialScanMode={initialScanMode}
      shareCopilotUrl={shareCopilotUrl}
    />
  );
}
