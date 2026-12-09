'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, Tags, FileText, Upload, ShieldCheck, Sparkles, Database, Lock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';
import PharmacyOpsWorkspaceBar from '@/components/shared/PharmacyOpsWorkspaceBar';
import PageHeader from '@/components/ui/PageHeader';
import RxQuickViewDrawer from '@/components/shared/RxQuickViewDrawer';
import ImportPrescriptionModal from '@/features/prescriptions/components/ImportPrescriptionModal';
import { useRegisterAtlasContext } from '@/context/AtlasContextProvider';
import { useActiveClinicalStore } from '@/stores/useActiveClinicalStore';
import '@/styles/themes/roles.css';
import '@/styles/publicDesignSystem.css';

/**
 * PublicPrescriptionIntakeClient (/rx/intake)
 * ─────────────────────────────────────────────────────────────────────────────
 * Unified with /labels (`ImportPrescriptionModal`): uses the exact same AI
 * extraction, galenic readiness validation, Algolia ingredient matching, and
 * 3-option duplicate detection (Create New / Update Refill / Use Existing #RX).
 */
export default function PublicPrescriptionIntakeClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { can } = useRoleAccess();
  const canPrescribe = Boolean(user) && can('create:prescriptions');
  const refDoctor = (searchParams?.get('refDoctor') || searchParams?.get('doc') || '').trim();
  const [lang, setLang] = useState('en');
  const isEs = lang === 'es';
  const [importedRecords, setImportedRecords] = useState([]);
  const [modalKey, setModalKey] = useState(0);
  const [quickDrawerCode, setQuickDrawerCode] = useState('');
  const setActiveClinicalResource = useActiveClinicalStore((s) => s.setActiveClinicalResource);

  useRegisterAtlasContext(
    {
      contextAnchor: {
        type: 'rx-intake',
        name: 'Prescription Intake & Import',
      },
      bottomBar: {
        summaryTitle: isEs ? 'Nuevo Intake de Receta' : 'New Prescription Intake',
        summarySubtitle: isEs
          ? 'Mismo motor e interfaz que Labels Studio · PDF, Imagen o Excel'
          : 'Unified Labels Studio Import Engine · PDF, Image or Excel',
        badge: 'E-Rx / GMP',
        atlasAiLabel: 'Ask Atlas AI',
        primaryAction: {
          label: isEs ? 'Ir a Labels Studio' : 'Open Labels Studio',
          onClick: () => router.push('/labels'),
        },
      },
    },
    [isEs, router]
  );

  const primaryImported = importedRecords[0] || null;
  const importedCode = primaryImported?.code || primaryImported?.id || '';

  return (
    <div
      className="theme-admin"
      style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--color-bg-app, #f8fafc)' }}
    >
      <PublicUnifiedHeader
        track="protocols"
        lang={lang}
        onLangChange={setLang}
        hideCurrencySelector={true}
        breadcrumbs={[
          { label: isEs ? 'Inicio' : 'Home', href: '/' },
          { label: isEs ? 'Labels Studio' : 'Labels Studio', href: '/labels' },
          { label: isEs ? 'Nuevo Intake de Receta' : 'New Prescription Intake', href: '/rx/intake' },
        ]}
      />

      <PharmacyOpsWorkspaceBar lang={lang} />

      {!authLoading && !canPrescribe ? (
        <main style={{ flex: 1, maxWidth: '640px', width: '100%', margin: '0 auto', padding: '48px 16px 64px' }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #dadce0',
            borderRadius: '12px',
            padding: '28px 24px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}>
            <div style={{
              width: '48px', height: '48px', borderRadius: '999px',
              background: '#f0fdfa', color: '#0d9488',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: '12px',
            }}>
              <Lock size={22} />
            </div>
            <h1 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#202124', margin: '0 0 8px' }}>
              {isEs ? 'Acceso exclusivo para médicos verificados' : 'Verified Physician Access Required'}
            </h1>
            <p style={{ fontSize: '0.88rem', color: '#5f6368', lineHeight: 1.55, margin: '0 0 20px' }}>
              {isEs
                ? 'La emisión e importación de recetas médicas solo está disponible para cuentas registradas con perfil médico o clínico autorizado.'
                : 'Prescription intake and issuing are strictly restricted to signed-in accounts with an authorized physician or clinic profile.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <Link
                href="/login?redirect=/rx/intake"
                className="gcp-btn-primary"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                {isEs ? 'Iniciar sesión como médico' : 'Sign in as Physician'}
              </Link>
              <Link
                href="/compounding"
                className="gcp-btn-secondary"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                {isEs ? 'Ir a Compounding Lab' : 'Open Compounding Lab'}
              </Link>
            </div>
          </div>
        </main>
      ) : (
      <main style={{ flex: 1, maxWidth: '1040px', width: '100%', margin: '0 auto', padding: '12px 16px 64px' }}>
        <PageHeader
          title={isEs ? 'Nuevo Intake e Importación de Receta' : 'New Prescription Intake & Import'}
          subtitle={isEs ? 'Extracción IA, validación galénica y sincronización directa con Labels Studio' : 'AI extraction, galenic validation, and direct Labels Studio sync'}
          panel="admin"
          actions={
            <button
              type="button"
              onClick={() => router.push('/labels')}
              className="gcp-btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Tags size={14} />
              <span>{isEs ? 'Ir a Labels Studio' : 'Open Labels Studio'}</span>
            </button>
          }
        />

        {/* 4 Compact GCP KPI Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '10px',
            marginBottom: '12px',
          }}
        >
          <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '10px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.68rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase' }}>
              <Upload size={13} color="#1a73e8" />
              <span>{isEs ? 'Formatos Aceptados' : 'Supported Formats'}</span>
            </div>
            <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#202124', marginTop: '3px' }}>
              PDF · JPG/PNG · XLSX
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '10px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.68rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase' }}>
              <Sparkles size={13} color="#0d9488" />
              <span>{isEs ? 'Motor de Extracción' : 'Extraction Engine'}</span>
            </div>
            <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#202124', marginTop: '3px' }}>
              {isEs ? 'IA + Validación Galénica' : 'AI + Galenic Validation'}
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '10px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.68rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase' }}>
              <Database size={13} color="#1a73e8" />
              <span>{isEs ? 'Control de Duplicados' : 'Duplicate Detection'}</span>
            </div>
            <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#202124', marginTop: '3px' }}>
              {isEs ? 'Crear / Actualizar / Existente' : 'New / Refill / Use Existing'}
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '10px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.68rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase' }}>
              <ShieldCheck size={13} color="#16a34a" />
              <span>{isEs ? 'Sincronización' : 'Direct Sync'}</span>
            </div>
            <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#202124', marginTop: '3px' }}>
              Firestore + Labels Studio
            </div>
          </div>
        </div>

        {/* Post-Import Action Banner when a prescription was just imported */}
        {importedCode && (
          <div
            style={{
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: '10px',
              padding: '14px 18px',
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <CheckCircle2 size={20} color="#16a34a" />
              <div>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#166534' }}>
                  {isEs
                    ? `Prescripción #${importedCode} lista en el sistema`
                    : `Prescription #${importedCode} ready in system`}
                </div>
                <div style={{ fontSize: '0.76rem', color: '#15803d' }}>
                  {primaryImported?.patientName || ''}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => router.push(`/labels?rx=${encodeURIComponent(importedCode)}`)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#1a73e8',
                  color: '#ffffff',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Tags size={14} />
                <span>{isEs ? 'Abrir en Labels Studio' : 'Open in Labels Studio'}</span>
              </button>

              <button
                type="button"
                onClick={() => setQuickDrawerCode(importedCode)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: '1px solid #dadce0',
                  background: '#ffffff',
                  color: '#202124',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <FileText size={14} />
                <span>{isEs ? 'Ver Ficha /rx/' : 'View Rx Sheet'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setImportedRecords([]);
                  setModalKey((k) => k + 1);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: '1px solid #dadce0',
                  background: '#ffffff',
                  color: '#5f6368',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <span>{isEs ? 'Subir otra receta' : 'Import Another'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Unified Import Engine (Exact same UI & logic as /labels) */}
        <ImportPrescriptionModal
          key={modalKey}
          isOpen={true}
          embeddedPage={true}
          onClose={() => router.push('/labels')}
          context={refDoctor ? { doctorName: refDoctor } : {}}
          title={isEs ? 'Nuevo Intake e Importación de Receta' : 'New Prescription Intake & Import'}
          persistEndpoint="/api/labels/import"
          note={
            isEs
              ? 'Sube una receta en PDF, foto o Excel. Utiliza exactamente el mismo validador galénico, detector de duplicados y generador de etiquetas que Labels Studio.'
              : 'Upload a PDF, photo, or Excel prescription. Uses the exact same galenic validator, duplicate detector, and label engine as Labels Studio.'
          }
          onImported={(created) => {
            const list = Array.isArray(created) ? created : created ? [created] : [];
            setImportedRecords(list);
            const first = list[0];
            const code = first?.code || first?.id || '';
            if (code) {
              setActiveClinicalResource({
                activeRxCode: code,
                patientName: first?.patientName || first?.patient?.name || '',
                doctorName: first?.doctorName || first?.doctor || '',
                formulaTitle: first?.title || first?.treatmentTitle || ''
              });
            }
          }}
        />
      </main>
      )}

      <RxQuickViewDrawer
        isOpen={Boolean(quickDrawerCode)}
        rxCode={quickDrawerCode}
        isEs={isEs}
        onClose={() => setQuickDrawerCode('')}
      />

      <PublicUnifiedFooter lang={lang} />
    </div>
  );
}
