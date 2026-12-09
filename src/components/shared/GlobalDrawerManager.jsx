"use client";
import OrderDetailsPanel from '../../features/orders/components/OrderDetailsPanel';

import React, { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import StandardDrawer from '../ui/StandardDrawer';
import { useFirestoreDocument } from '../../hooks/data/useFirestoreDocument';
import { useDrawer } from '../../context/DrawerContext';
import { useRoleAccess } from '../../hooks/useRoleAccess';
import PrescriptionIntakeWorkspace from '../../features/prescriptions/components/PrescriptionIntakeWorkspace';
import B2BCartDrawer from '../admin/orders/B2BCartDrawer';
import ScanPriceListWidget from '../admin/ScanPriceListWidget';

const PhysicianProfileDrawer = dynamic(() => import('../admin/physicians/PhysicianProfileDrawer'), {
  loading: () => <div style={{ padding: '2rem' }}>Loading physician profile...</div>,
  ssr: false,
});

const AIClinicalScribeModal = dynamic(
  () => import('../prescriptions/AIClinicalScribeModal'),
  { ssr: false }
);

const InviteUserModal = dynamic(
  () => import('../admin/users/InviteUserModal'),
  { ssr: false }
);

// Lazy-load the prescription builder (heavy component)
const UniversalOrderBuilder = dynamic(
  () => import('./order-builder/UniversalOrderBuilder'),
  { loading: () => <div style={{ padding: '2rem' }}>Loading Rx Builder...</div>, ssr: false }
);

const WorkspaceDrawer = dynamic(
  () => import('./workspaces/WorkspaceDrawer'),
  { ssr: false }
);

const WorkspaceFloatingDock = dynamic(
  () => import('./workspaces/WorkspaceFloatingDock'),
  { ssr: false }
);

const ProductDatasheetDrawer = dynamic(
  () => import('../admin/catalog/components/ProductDatasheetDrawer'),
  { ssr: false }
);

// --- Lazy loaded heavy components ---
const PatientProfileWorkspace = dynamic(() => import('../admin/patients/PatientProfileWorkspace'), {
  loading: () => <div style={{ padding: '2rem' }}>Loading workspace...</div>,
  ssr: false, // Optional: if it relies heavily on client window/browser APIs
});

const LeadProfileDrawer = dynamic(() => import('../admin/leads/LeadProfileDrawer'), {
  loading: () => <div style={{ padding: '2rem' }}>Loading lead profile...</div>,
  ssr: false,
});

const QuotationDetailDrawer = dynamic(() => import('../quotations/QuotationDetailDrawer'), {
  ssr: false,
});

const QuotationBuilderWizard = dynamic(() => import('../quotations/modals/QuotationBuilderWizard'), {
  ssr: false,
});

function QuotationDrawerContent({ id, data, onClose }) {
  const { data: quotation, loading } = useFirestoreDocument('quotations', id);
  const activeQuote = quotation || data?.quotation || data;
  if (loading && !activeQuote) return <div style={{ padding: '2rem' }}>Loading quotation details...</div>;
  if (!activeQuote) return <div style={{ padding: '2rem' }}>Quotation not found.</div>;
  return <QuotationDetailDrawer quotation={activeQuote} onClose={onClose} />;
}

function LeadDrawerContent({ id, onClose }) {
  const { data: lead, loading } = useFirestoreDocument('leads', id);
  if (loading) return null; // Or a spinner
  if (!lead) return null;
  return <LeadProfileDrawer lead={lead} onClose={onClose} />;
}

// Prescription Drawer
import PrescriptionDetailModal from '../../features/prescriptions/components/PrescriptionDetailModal';

function PrescriptionDrawerContent({ id, onClose }) {
  const { data: rx, loading } = useFirestoreDocument('prescriptions', id);
  if (loading) return <div style={{ padding: '2rem' }}>Loading prescription...</div>;
  if (!rx) return <div style={{ padding: '2rem' }}>Prescription not found.</div>;
  return <PrescriptionDetailModal rx={rx} onClose={onClose} />;
}

// Order Drawer
// Assuming we have an OrderDetailModal or we can render it. Let's check if it exists later.
// For now we'll just add a placeholder.
function OrderDrawerContent({ id, onClose }) {
  const { data: order, loading } = useFirestoreDocument('orders', id);
  if (loading) return <div style={{ padding: '2rem' }}>Loading order...</div>;
  if (!order) return <div style={{ padding: '2rem' }}>Order not found.</div>;
  
  return (
    <StandardDrawer title={`Order ${order.orderNumber || id}`} isOpen={true} onClose={onClose}>
      <OrderDetailsPanel order={order} />
    </StandardDrawer>
  );
}

const FALLBACK_PATIENTS_MAP = {
  'pat-1': { id: 'pat-1', name: 'Carlos Méndez', email: 'carlos.mendez@example.com', status: 'Active', physician: 'Dr. Atlas Medical', physicianId: 'doc-atlas', activeProtocols: 2, lastVisit: '2026-09-02', healthGoals: ['Longevity', 'Metabolic Wellness'], riskLevel: 'low', allergies: ['Penicillin'] },
  'pat-2': { id: 'pat-2', name: 'Elena Rostova', email: 'elena.rostova@example.com', status: 'Active', physician: 'Dr. Atlas Medical', physicianId: 'doc-atlas', activeProtocols: 1, lastVisit: '2026-09-01', healthGoals: ['Tissue Repair', 'Peptide Cycle'], riskLevel: 'moderate', allergies: ['None'] },
  'pat-3': { id: 'pat-3', name: 'Marcus Vance', email: 'marcus.vance@example.com', status: 'Active', physician: 'Dr. Atlas Medical', physicianId: 'doc-atlas', activeProtocols: 1, lastVisit: '2026-08-28', healthGoals: ['Mitochondrial Longevity'], riskLevel: 'low', allergies: ['Sulfa'] },
  'pat-4': { id: 'pat-4', name: 'Sophia Thorne', email: 'sophia.thorne@example.com', status: 'Active', physician: 'Dr. Atlas Medical', physicianId: 'doc-atlas', activeProtocols: 3, lastVisit: '2026-08-25', healthGoals: ['Fagron Precision Genomics'], riskLevel: 'low', allergies: ['None'] },
  'pat-5': { id: 'pat-5', name: 'David Miller', email: 'david.miller@example.com', status: 'Active', physician: 'Dr. Atlas Medical', physicianId: 'doc-atlas', activeProtocols: 1, lastVisit: '2026-08-20', healthGoals: ['Nutraceutical Stack'], riskLevel: 'low', allergies: ['None'] },
};

function PatientDrawerContent({ id, data: drawerData, onClose }) {
  // Try 'patients' collection first (authoritative registry)
  const { data: patientDoc, loading: loadingPatient } = useFirestoreDocument('patients', id);
  // Fallback to 'users' collection if not found in 'patients'
  const { data: userDoc, loading: loadingUser } = useFirestoreDocument('users', (!patientDoc && !loadingPatient) ? id : null);
  
  const loading = loadingPatient || (loadingUser && !patientDoc);
  
  // Resolve fallback if document is not found in Firestore
  const fallbackPatient = FALLBACK_PATIENTS_MAP[id] || (id && String(id).startsWith('pat-') ? {
    id,
    name: `Patient ${id}`,
    email: `${id}@atlas-medical.com`,
    status: 'Active',
    physician: 'Dr. Atlas Medical',
    healthGoals: ['Longevity', 'Metabolic Wellness'],
    riskLevel: 'low',
    allergies: ['None']
  } : null);

  const patient = patientDoc || userDoc || drawerData?.patient || fallbackPatient;
  
  if (loading && !patient) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading patient profile...</div>;
  }
  
  if (!patient) {
    return (
      <div style={{ padding: '2.5rem 2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', backgroundColor: '#f8fafc', borderRadius: '12px', margin: '2rem' }}>
        <div style={{ fontSize: '2.5rem' }}>🧑‍⚕️</div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Patient Record Initializing</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: '420px', margin: 0 }}>
          Patient profile <code style={{ background: '#e2e8f0', padding: '2px 6px', borderRadius: '4px' }}>{id}</code> is currently initializing or not found in the primary registry.
        </p>
        <button
          onClick={onClose}
          style={{
            marginTop: '0.5rem',
            padding: '0.5rem 1.25rem',
            borderRadius: '8px',
            backgroundColor: 'var(--color-primary, #003666)',
            color: '#fff',
            border: 'none',
            fontWeight: 600,
            fontSize: '0.85rem',
            cursor: 'pointer'
          }}
        >
          Return to Patients Roster
        </button>
      </div>
    );
  }
  
  return (
    <PatientProfileWorkspace 
      patient={{ ...patient, id: patient.id || id }} 
      initialTab={drawerData?.initialTab || 'overview'}
      readOnly={drawerData?.readOnly || false}
      onClose={onClose} 
    />
  );
}

// ── Physician Drawer ────────────────────────────────────────────────────────
function PhysicianDrawerContent({ id, onClose }) {
  const { data: doctor, loading } = useFirestoreDocument('users', id);
  if (loading) return <div style={{ padding: '2rem' }}>Loading physician profile...</div>;
  if (!doctor) return <div style={{ padding: '2rem' }}>Physician not found.</div>;
  return (
    <PhysicianProfileDrawer
      doctor={{ ...doctor, id }}
      onClose={onClose}
    />
  );
}

// ── Rx Builder Drawer ─────────────────────────────────────────────────────────
// Triggered by any module via: openDrawer('rx-builder', 'new', { initialPatient, initialProtocol, initialDoctor, initialItems, initialSourceRx, isRefill })
function RxBuilderDrawerContent({ data, onClose }) {
  const mode = data?.mode || (data?.sourceModule === 'quotations' ? 'quotation' : 'prescription');
  const isRefill = Boolean(data?.isRefill || data?.initialSourceRx);
  const rxCode = data?.initialSourceRx
    ? (data.initialSourceRx.prescriptionCode || data.initialSourceRx.code || data.initialSourceRx.protocolNumber || data.initialSourceRx.id)
    : null;
  const title = mode === 'quotation'
    ? 'New Commercial Quotation'
    : isRefill
      ? `Refill & Duplicate Prescription${rxCode ? ` · #${rxCode}` : ''}`
      : 'New Prescription';
  return (
    <StandardDrawer
      title={title}
      isOpen={true}
      onClose={onClose}
      width="min(92vw, 960px)"
    >
      <div style={{ padding: '1.5rem' }}>
        <UniversalOrderBuilder
          mode={mode}
          sourceModule={data?.sourceModule || (isRefill ? 'refill' : 'unknown')}
          initialPatient={data?.initialPatient || null}
          initialProtocol={data?.initialProtocol || null}
          initialDoctor={data?.initialDoctor || null}
          initialSourceRx={data?.initialSourceRx || null}
          isRefill={isRefill}
          initialItems={data?.initialItems || []}
          initialProtocolId={data?.initialProtocolId || null}
          initialProtocolName={data?.initialProtocolName || null}
          initialDoctorId={data?.initialDoctorId || null}
          initialDoctorName={data?.initialDoctorName || null}
          onSaved={() => {
            if (typeof data?.onSaved === 'function') data.onSaved();
            onClose();
          }}
          onCanceled={onClose}
        />
      </div>
    </StandardDrawer>
  );
}

// ── AI Intake Drawer ────────────────────────────────────────────────────────────
function AiIntakeDrawerContent({ onClose }) {
  return (
    <PrescriptionIntakeWorkspace
      isOpen={true}
      onClose={onClose}
    />
  );
}

function ProtocolDrawerContent({ id, data, onClose }) {
  const { data: docData, loading } = useFirestoreDocument('protocols', id);
  const { openDrawer } = useDrawer();
  const { can } = useRoleAccess();
  const canPrescribe = can('create:prescriptions');
  const router = useRouter();
  const protocol = docData || data || {};

  if (loading && !data) {
    return <div style={{ padding: '2rem', color: '#5f6368' }}>Loading clinical protocol...</div>;
  }

  const title = protocol.name || protocol.title || id;
  const slug = protocol.protocol_slug || protocol.slug || id;

  return (
    <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div>
        <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#7c3aed', letterSpacing: '0.04em' }}>
          Clinical Protocol
        </div>
        <h3 style={{ margin: '0.25rem 0 0', fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
          {title}
        </h3>
        {(protocol.category || protocol.evidenceLevel) && (
          <div style={{ fontSize: '0.8rem', color: '#5f6368', marginTop: '0.25rem' }}>
            {[protocol.category, protocol.evidenceLevel].filter(Boolean).join(' · ')}
          </div>
        )}
      </div>

      {(protocol.summary || protocol.description || protocol.excerpt) && (
        <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.55, color: '#334155' }}>
          {protocol.summary || protocol.description || protocol.excerpt}
        </p>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0' }}>
        {canPrescribe && (
          <button
            type="button"
            className="gcp-btn-primary"
            onClick={() => {
              onClose();
              openDrawer('rx-builder', 'new', { protocolId: id, protocolName: title });
            }}
          >
            Prescribe Protocol
          </button>
        )}
        <button
          type="button"
          className="gcp-btn-secondary"
          onClick={() => {
            onClose();
            router.push(`/proto/${slug}`);
          }}
        >
          View Formulary Page
        </button>
      </div>
    </div>
  );
}

export default function GlobalDrawerManager() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { drawers, openDrawer, closeDrawer } = useDrawer();
  const [isScribeOpen, setIsScribeOpen] = React.useState(false);
  const [isInviteOpen, setIsInviteOpen] = React.useState(false);

  useEffect(() => {
    const handleOpenCart = () => openDrawer('b2b-cart', 'cart');
    const handleOpenScribe = () => setIsScribeOpen(true);
    const handleOpenInvite = () => setIsInviteOpen(true);

    window.addEventListener('open-cart', handleOpenCart);
    window.addEventListener('OPEN_AI_CLINICAL_SCRIBE', handleOpenScribe);
    window.addEventListener('OPEN_INVITE_USER_MODAL', handleOpenInvite);

    return () => {
      window.removeEventListener('open-cart', handleOpenCart);
      window.removeEventListener('OPEN_AI_CLINICAL_SCRIBE', handleOpenScribe);
      window.removeEventListener('OPEN_INVITE_USER_MODAL', handleOpenInvite);
    };
  }, [openDrawer]);

  useEffect(() => {
    const drawerType = searchParams.get('drawer');
    const drawerId = searchParams.get('drawerId') || searchParams.get('id');
    
    if (drawerType && drawerId) {
      // Add it to context if not already there to prevent infinite loops
      const exists = drawers.some(d => d.type === drawerType && d.resourceId === drawerId);
      if (!exists) {
        openDrawer(drawerType, drawerId);
      }
    }
  }, [searchParams, drawers, openDrawer]);

  const handleClose = (drawerObj) => {
    closeDrawer(drawerObj.id);

    // If this drawer was triggered by URL, clean the URL
    const urlDrawerType = searchParams.get('drawer');
    const urlDrawerId = searchParams.get('drawerId') || searchParams.get('id');
    
    if (urlDrawerType === drawerObj.type && urlDrawerId === drawerObj.resourceId) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete('drawer');
      if (searchParams.has('drawerId')) {
         params.delete('drawerId');
      } else if (urlDrawerType !== 'patient_page') {
         params.delete('id');
      }
      router.replace(`${pathname}?${params.toString()}`);
    }
  };

  // Defensively deduplicate drawers by ID just in case of stale state
  const uniqueDrawers = drawers.filter((drawer, index, self) =>
    index === self.findIndex((d) => d.id === drawer.id)
  );

  return (
    <>
      {uniqueDrawers.map((drawer, index) => {
        // We use zIndex to stack them properly over any table or nested drawer
        const zIndex = 10000 + index * 10;
        
        if (drawer.type === 'patient') {
          return (
            <StandardDrawer
              key={drawer.id}
              title="Patient Profile & Workspace"
              isOpen={true}
              onClose={() => handleClose(drawer)}
              width="min(94vw, 1150px)"
              hideHeader={true}
              bodyPadding="0"
              style={{ zIndex }}
            >
              <PatientDrawerContent id={drawer.resourceId} data={drawer.data} onClose={() => handleClose(drawer)} />
            </StandardDrawer>
          );
        }
        
        if (drawer.type === 'lead') {
          return (
            <div key={drawer.id} style={{ zIndex, position: 'relative' }}>
              <LeadDrawerContent id={drawer.resourceId} onClose={() => handleClose(drawer)} />
            </div>
          );
        }

        if (drawer.type === 'prescription') {
          return (
            <div key={drawer.id} style={{ zIndex, position: 'relative' }}>
              <PrescriptionDrawerContent id={drawer.resourceId} onClose={() => handleClose(drawer)} />
            </div>
          );
        }

        if (drawer.type === 'physician') {
          return (
            <StandardDrawer
              key={drawer.id}
              title="Physician Profile"
              isOpen={true}
              onClose={() => handleClose(drawer)}
              style={{ zIndex }}
            >
              <PhysicianDrawerContent id={drawer.resourceId} onClose={() => handleClose(drawer)} />
            </StandardDrawer>
          );
        }

        if (drawer.type === 'order') {
          return (
            <div key={drawer.id} style={{ zIndex, position: 'relative' }}>
              <OrderDrawerContent id={drawer.resourceId} onClose={() => handleClose(drawer)} />
            </div>
          );
        }

        if (drawer.type === 'rx-builder') {
          return (
            <div key={drawer.id} style={{ zIndex, position: 'relative' }}>
              <RxBuilderDrawerContent data={drawer.data} onClose={() => handleClose(drawer)} />
            </div>
          );
        }

        if (drawer.type === 'ai-intake') {
          return (
            <div key={drawer.id} style={{ zIndex, position: 'relative' }}>
              <AiIntakeDrawerContent onClose={() => handleClose(drawer)} />
            </div>
          );
        }

        if (drawer.type === 'b2b-cart') {
          return (
            <div key={drawer.id} style={{ zIndex, position: 'relative' }}>
              <B2BCartDrawer onClose={() => handleClose(drawer)} />
            </div>
          );
        }

        if (drawer.type === 'quotation' || drawer.type === 'quote') {
          return (
            <div key={drawer.id} style={{ zIndex, position: 'relative' }}>
              <QuotationDrawerContent id={drawer.resourceId} data={drawer.data} onClose={() => handleClose(drawer)} />
            </div>
          );
        }

        if (drawer.type === 'import-price-list' || drawer.type === 'scan-price-list' || drawer.type === 'import_prices') {
          return (
            <ScanPriceListWidget key={drawer.id} onClose={() => handleClose(drawer)} initialData={drawer.data} zIndex={zIndex} />
          );
        }

        if (drawer.type === 'protocol') {
          return (
            <StandardDrawer
              key={drawer.id}
              title="Clinical Protocol Inspector"
              isOpen={true}
              onClose={() => handleClose(drawer)}
              style={{ zIndex }}
            >
              <ProtocolDrawerContent id={drawer.resourceId} data={drawer.data} onClose={() => handleClose(drawer)} />
            </StandardDrawer>
          );
        }

        if (drawer.type === 'product-sheet' || drawer.type === 'datasheet' || drawer.type === 'product') {
          return (
            <ProductDatasheetDrawer
              key={drawer.id}
              product={drawer.data?.product || (drawer.data && typeof drawer.data === 'object' && (drawer.data.name || drawer.data.id) ? drawer.data : { id: drawer.resourceId, name: drawer.resourceId })}
              isOpen={true}
              onClose={() => handleClose(drawer)}
            />
          );
        }

        return null;
      })}
      <QuotationBuilderWizard />
      <QuotationDetailDrawer />
      <WorkspaceDrawer />
      <WorkspaceFloatingDock />
      {isScribeOpen && (
        <AIClinicalScribeModal 
          isOpen={isScribeOpen} 
          onClose={() => setIsScribeOpen(false)} 
          onPrescriptionGenerated={(rxData) => {
            setIsScribeOpen(false);
            openDrawer('rx-builder', 'new', { initialItems: rxData?.items || [] });
          }}
        />
      )}
      {isInviteOpen && (
        <InviteUserModal
          isOpen={isInviteOpen}
          onClose={() => setIsInviteOpen(false)}
        />
      )}
    </>
  );
}
