'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Dna,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  Globe,
  Layers,
  Mail,
  MapPin,
  Phone,
  Printer,
  Share2,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from '@/lib/icons';
import Breadcrumb from '@/components/ui/Breadcrumb';
import StatusBadge from '@/components/ui/StatusBadge';
import MetricCard from '@/components/ui/MetricCard';
import CopyableId from '@/components/ui/CopyableId';
import DataTable from '@/components/ui/DataTable';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import { useRegisterAtlasContext } from '@/context/AtlasContextProvider';
import GccRealisticVectorMap from '../components/corporate/GccRealisticVectorMap';
import '../styles/mediluxe-gcp.css';

const PROFILE_URL = 'https://www.atlashealth-services.com/mediluxe';
const BOOKING_URL = 'https://us.bigin.online/org900319019/bookings/mediluxe';
const EXEC_NAME = 'Jose Luis Zabala';
const EXEC_TITLE = 'Managing Partner';
const EXEC_EMAIL = 'jose@mediluxeme.com';
const PHONE_UAE = '+971 56 417 9256';
const PHONE_ES = '+34 654 314 490';
const WEB_URL = 'https://www.mediluxegulf.com';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Layers },
  { id: 'portfolio', label: 'Biotech & Longevity', icon: Dna },
  { id: 'network', label: 'International Distribution', icon: Globe },
  { id: 'compliance', label: 'Compliance & Governance', icon: ShieldCheck },
  { id: 'contact', label: 'Executive Contact', icon: Phone },
];

const BUSINESS_LINES = [
  {
    code: '01 · BIOTECH',
    title: 'Biotech',
    summary:
      'European certified biotechnology, CE-IVD molecular & genomic diagnostics, precision active compounds, and clinical laboratory instrumentation.',
    points: [
      'CE-IVD DNA & epigenetic longevity diagnostics',
      'Certified GMP peptides, BHRT & precision formulations',
      'Laboratory freeze-drying & technical equipment sourcing',
    ],
  },
  {
    code: '02 · LONGEVITY',
    title: 'Longevity',
    summary:
      'End-to-end preventative longevity ecosystems enabling hospitals and private clinics to deploy structured biomarker-driven protocols.',
    points: [
      '100+ evidence-tiered longevity & regenerative protocols',
      'Multimodal diagnostics + clinical titration workflows',
      'Connected practitioner intelligence & patient adherence',
    ],
  },
  {
    code: '03 · INTERNATIONAL DISTRIBUTION',
    title: 'International Distribution',
    summary:
      'Cross-border B2B market access and institutional distribution bridging European manufacturers (Spain) with UAE & GCC healthcare markets.',
    points: [
      'Direct UAE (Abu Dhabi & Dubai) institutional supply',
      'Authorized partner network across Qatar, Kuwait & KSA',
      'Regulatory dossier structuring, CME & market expansion',
    ],
  },
];

const PIPELINE_STEPS = [
  {
    code: '01 · COLLECTION',
    title: 'DNA & Specimen Intake',
    detail: 'Non-invasive buccal DNA swab or dry blood spot micro-sampling.',
  },
  {
    code: '02 · DIAGNOSTICS',
    title: 'European Genomics Lab',
    detail: 'Certified European genomics partner analysis under ISO / CE-IVD workflows.',
  },
  {
    code: '03 · ANALYTICS',
    title: 'Clinical Biomarker Mapping',
    detail: '30+ metabolic, telomere, hormonal, and pharmacogenomic markers.',
  },
  {
    code: '04 · COMPOUNDING',
    title: 'GMP Sterile Compounding',
    detail: 'Custom-tailored sterile vials, subcutaneous pellets, and topicals.',
  },
];

const HEALTH_PILLARS = [
  {
    step: '1. Biological Data Ingestion',
    detail: 'Genetic panels, 30+ blood biomarkers, biometric vitals, and lifestyle inputs.',
  },
  {
    step: '2. Clinical Analytics Engine',
    detail: 'Biological age quantification, metabolic risk modeling, and longitudinal trends.',
  },
  {
    step: '3. Connected Digital Consoles',
    detail: 'Wearable telemetry, preventative alerts, home kits, and clinician dashboards.',
  },
];

const PORTFOLIO_RECORDS = [
  {
    id: 'test-bio-age',
    type: 'Genomic Test',
    department: 'Genomics',
    title: 'Biological Age Test',
    focus: 'Telomere length analysis for precise cellular aging quantification.',
    highlights: [
      'Precise cellular aging measurement',
      'Cellular longevity protocol design',
      'Targeted systemic rejuvenation compounding',
    ],
    sampleType: 'Buccal DNA Swab',
    status: 'active',
    actionHref: '/catalog',
    actionLabel: 'Open Catalog',
  },
  {
    id: 'test-weight',
    type: 'Genomic Test',
    department: 'Genomics',
    title: 'Weight Management Test',
    focus: 'Precision nutrition and metabolic optimization grounded in genetic polymorphisms.',
    highlights: [
      'Metabolic efficiency & absorption analysis',
      'Polymorphism-guided dietary strategies',
      'Custom weight management formulations',
    ],
    sampleType: 'Buccal DNA Swab',
    status: 'active',
    actionHref: '/catalog',
    actionLabel: 'Open Catalog',
  },
  {
    id: 'test-acne',
    type: 'Genomic Test',
    department: 'Aesthetics',
    title: 'Acne Treatment Test',
    focus: 'Identification of genetic and inflammatory triggers impairing dermal barrier function.',
    highlights: [
      'Inflammatory cascade predisposition',
      'Sebaceous regulation & sebum profiling',
      'Customized topical compounding formulations',
    ],
    sampleType: 'Buccal DNA Swab',
    status: 'active',
    actionHref: '/catalog',
    actionLabel: 'Open Catalog',
  },
  {
    id: 'test-hair',
    type: 'Genomic Test',
    department: 'Aesthetics',
    title: 'Hair Loss Treatment Test',
    focus: 'Advanced trichology genomics for preventative and targeted clinical management.',
    highlights: [
      'Androgenetic alopecia risk evaluation',
      'Follicular androgen sensitivity profiling',
      'Targeted TrichoFoam hair restoration formulas',
    ],
    sampleType: 'Buccal DNA Swab',
    status: 'active',
    actionHref: '/catalog',
    actionLabel: 'Open Catalog',
  },
  {
    id: 'test-sports',
    type: 'Genomic Test',
    department: 'Regenerative',
    title: 'Sports Performance Test',
    focus: 'Genetic insights for athletic output, injury recovery, and tendon resilience.',
    highlights: [
      'Muscle fiber composition & power profile',
      'Joint and tendon vulnerability screening',
      'Accelerated neuromuscular recovery protocols',
    ],
    sampleType: 'Buccal DNA Swab',
    status: 'active',
    actionHref: '/catalog',
    actionLabel: 'Open Catalog',
  },
  {
    id: 'test-ancestry',
    type: 'Genomic Test',
    department: 'Genomics',
    title: 'Ancestry & Health Test',
    focus: 'Comprehensive genetic profiling for biological heritage and hereditary risk.',
    highlights: [
      'Geographic ancestry & lineage mapping',
      'Hereditary health risk vulnerability detection',
      'Preventative longevity lifestyle mapping',
    ],
    sampleType: 'Buccal DNA Swab',
    status: 'active',
    actionHref: '/catalog',
    actionLabel: 'Open Catalog',
  },
  {
    id: 'dept-peptides',
    type: 'Clinical Department',
    department: 'Peptides',
    title: '1. Peptide Therapeutics',
    focus: 'Mitochondrial health, cellular repair, tissue regeneration & longevity signaling.',
    highlights: [
      'Lyophilized sterile vials & multi-dose pens',
      'Evidence-tiered clinical dosing protocols',
      'Synergistic metabolic & repair regimens',
    ],
    sampleType: '100+ Protocols',
    status: 'active',
    actionHref: '/proto',
    actionLabel: 'View Protocols',
  },
  {
    id: 'dept-regen',
    type: 'Clinical Department',
    department: 'Regenerative',
    title: '2. Regenerative Medicine',
    focus: 'Musculoskeletal recovery, joint protection, and orthopedic cellular biomatrices.',
    highlights: [
      'Targeted tendon & cartilage repair support',
      'Post-surgical recovery peptide stacks',
      'Clinician CME dosing guides',
    ],
    sampleType: 'Clinical Regimens',
    status: 'active',
    actionHref: '/proto',
    actionLabel: 'View Protocols',
  },
  {
    id: 'dept-bhrt',
    type: 'Clinical Department',
    department: 'BHRT',
    title: '3. Bioidentical Endocrinology (BHRT)',
    focus: 'Subcutaneous pellets, transdermal liposomal creams & precision hormone modulation.',
    highlights: [
      'Individualized bioidentical pellets',
      'Liposomal transdermal formulations',
      'Baseline & follow-up endocrine monitoring',
    ],
    sampleType: 'Pellets & Creams',
    status: 'active',
    actionHref: '/pricing/bhrt',
    actionLabel: 'BHRT Schedule',
  },
  {
    id: 'dept-aesthetics',
    type: 'Clinical Department',
    department: 'Aesthetics',
    title: '4. Aesthetic Cosmeceuticals & Trichology',
    focus: 'Sterile mesotherapy, follicular formulas & dermal barrier repair serums.',
    highlights: [
      'Genomic-guided dermatology & trichology',
      'Private-label medical skincare programs',
      'International cosmetic safety compliance',
    ],
    sampleType: 'Sterile & Topical',
    status: 'active',
    actionHref: '/catalog',
    actionLabel: 'Open Catalog',
  },
  {
    id: 'dept-genomics',
    type: 'Clinical Department',
    department: 'Genomics',
    title: '5. Genomic & Laboratory Diagnostics',
    focus: 'CE-IVD DNA swabs, dry blood spot kits, telomere length & metabolomics.',
    highlights: [
      'Certified European Genomics Partners',
      'Home & clinic kit fulfillment across GCC',
      'Physician report interpretation support',
    ],
    sampleType: 'Diagnostic Kits',
    status: 'active',
    actionHref: '/catalog',
    actionLabel: 'View Diagnostics',
  },
  {
    id: 'dept-compounding',
    type: 'Clinical Department',
    department: 'Compounding',
    title: '6. Precision Compounding & Custom APIs',
    focus: 'Magistral capsules, rectal micro-enemas, oral sublingual troches & GMP sterile vials.',
    highlights: [
      'Pharmaceutical-grade GMP active ingredients',
      'ISO cleanroom sterile manufacturing',
      'Custom private formulations for hospitals',
    ],
    sampleType: '580+ References',
    status: 'active',
    actionHref: '/pricing',
    actionLabel: 'B2B Schedules',
  },
];

const DEPARTMENT_FILTERS = ['All', 'Genomics', 'Peptides', 'Regenerative', 'BHRT', 'Aesthetics', 'Compounding'];

const GCC_HUBS = [
  {
    id: 'esp',
    iso: 'ESP',
    country: 'Spain · Europe Hub',
    hub: 'European Sourcing, Manufacturer Alliances & Coordination',
    authority: 'EU CE-IVD / GMP Partners',
    scope: 'Direct European manufacturer representation, biotech sourcing, and partner coordination into GCC.',
    channelModel: 'EU Origination & B2B Desk',
    status: 'active',
  },
  {
    id: 'uae',
    iso: 'UAE',
    country: 'United Arab Emirates',
    hub: 'Abu Dhabi (HQ · Est. 2011) & Dubai Branch (2024)',
    authority: 'MOH / DOH / DHA',
    scope: 'Licensed regional headquarters serving private hospitals, longevity institutes, and clinical networks.',
    channelModel: 'Direct B2B & Hospital Supply',
    status: 'active',
  },
  {
    id: 'qat',
    iso: 'QAT',
    country: 'Qatar',
    hub: 'Doha Authorized Distribution',
    authority: 'MOPH Qatar',
    scope: 'Genomic diagnostics and longevity therapies via authorized medical partners.',
    channelModel: 'Authorized Partner Network',
    status: 'active',
  },
  {
    id: 'kwt',
    iso: 'KWT',
    country: 'Kuwait',
    hub: 'Kuwait City Clinical Network',
    authority: 'MOH Kuwait',
    scope: 'Strategic alliances with longevity, dermatology, and aesthetic centers.',
    channelModel: 'Clinical & Aesthetic Alliances',
    status: 'active',
  },
  {
    id: 'ksa',
    iso: 'KSA',
    country: 'Saudi Arabia',
    hub: 'Riyadh & Eastern Province',
    authority: 'SFDA Compliant',
    scope: 'Expanding institutional footprint aligned with SFDA healthcare pathways.',
    channelModel: 'Institutional Market Access',
    status: 'active',
  },
];

const COMPLIANCE_RECORDS = [
  {
    id: 'comp-moh-doh',
    title: 'Abu Dhabi HQ & UAE Ministry Licensing',
    issuer: 'Ministry of Health (MOH) & DOH Abu Dhabi',
    detail: 'Licensed medical supplier since 2011 (Mediluxe Medical Supplies L.L.C.) serving private hospitals and clinical institutes.',
    badge: 'active',
    badgeText: 'Verified · Est. 2011',
  },
  {
    id: 'comp-dubai',
    title: 'Dubai Healthcare Expansion Hub',
    issuer: 'Dubai Healthcare Regulatory Ecosystem (2024)',
    detail: 'Dedicated commercial, clinical education, and international partner coordination hub.',
    badge: 'active',
    badgeText: 'Operational · 2024',
  },
  {
    id: 'comp-gmp',
    title: 'Certified European Biotech & Diagnostics',
    issuer: 'European GMP & ISO / CE-IVD Standards',
    detail: 'Partner sourcing of high-purity pharmaceuticals, CE-IVD genomic panels, and technical equipment with full COA traceability.',
    badge: 'active',
    badgeText: 'GMP / CE-IVD',
  },
  {
    id: 'comp-distribution',
    title: 'International Distribution & Market Access',
    issuer: 'Europe ↔ GCC Commercial & Regulatory Pathways',
    detail: 'Cross-border commercial structuring, regulatory dossiers, local partner qualification, and institutional account representation.',
    badge: 'active',
    badgeText: 'EU ↔ GCC Active',
  },
  {
    id: 'comp-privacy',
    title: 'Clinical Privacy & Data Protection',
    issuer: 'HIPAA & GDPR Healthcare Safeguards',
    detail: 'Enterprise encryption for genomic biomarker ingestion and practitioner portals.',
    badge: 'active',
    badgeText: 'HIPAA / GDPR',
  },
  {
    id: 'comp-cme',
    title: 'Physician Education & Market Registration',
    issuer: 'Medical Affairs & Regulatory Dossiers',
    detail: 'Clinical workshops, scientific monographs, and institutional product registration support.',
    badge: 'active',
    badgeText: 'Active Program',
  },
];

export default function MediluxeCompanyProfile() {
  const [activeTab, setActiveTab] = useState('overview');
  const [deptFilter, setDeptFilter] = useState('All');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    const rawTab = new URLSearchParams(window.location.search).get('tab')?.toLowerCase();
    const validTab = TABS.find((t) => t.id === rawTab)?.id;
    if (validTab) {
      Promise.resolve().then(() => {
        if (active) setActiveTab(validTab);
      });
    }
    return () => {
      active = false;
    };
  }, []);

  const handleTabChange = useCallback((tabId) => {
    setActiveTab(tabId);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (tabId === 'overview') url.searchParams.delete('tab');
      else url.searchParams.set('tab', tabId);
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const handleCopy = useCallback((text, label) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => toast.success(`${label} copied to clipboard`))
        .catch(() => toast.error('Could not copy to clipboard'));
    }
  }, []);

  const handleShareWhatsApp = useCallback(() => {
    const text = encodeURIComponent(
      `Mediluxe Health Solutions — BIOTECH · LONGEVITY · INTERNATIONAL DISTRIBUTION\n${EXEC_NAME} (${EXEC_TITLE})\nProfile: ${PROFILE_URL}\nBook a Meeting: ${BOOKING_URL}`
    );
    if (typeof window !== 'undefined') {
      window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank', 'noopener,noreferrer');
    }
  }, []);

  const handleBookMeeting = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.open(BOOKING_URL, '_blank', 'noopener,noreferrer');
    }
  }, []);

  const handlePrint = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }, []);

  const downloadVCard = useCallback(() => {
    const vcard = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Zabala;Jose Luis;;;',
      `FN:${EXEC_NAME} - Mediluxe Health Solutions`,
      'ORG:Mediluxe Health Solutions (Mediluxe Medical Supplies L.L.C.)',
      `TITLE:${EXEC_TITLE}`,
      'TEL;TYPE=WORK,VOICE:+971564179256',
      'TEL;TYPE=CELL,VOICE:+34654314490',
      `EMAIL;TYPE=PREF,INTERNET:${EXEC_EMAIL}`,
      `URL:${WEB_URL}`,
      'ADR;TYPE=WORK:;;Abu Dhabi & Dubai;UAE;;;',
      `NOTE:BIOTECH · LONGEVITY · INTERNATIONAL DISTRIBUTION | Book a Meeting: ${BOOKING_URL}`,
      'END:VCARD',
    ].join('\n');

    const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Jose_Luis_Zabala_Mediluxe_Health_Solutions.vcf');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Official vCard downloaded');
  }, []);

  const filteredPortfolio = useMemo(() => {
    if (deptFilter === 'All') return PORTFOLIO_RECORDS;
    return PORTFOLIO_RECORDS.filter((r) => r.department === deptFilter);
  }, [deptFilter]);

  const portfolioColumns = useMemo(
    () => [
      {
        key: 'title',
        header: 'Program / Test',
        render: (val, row) => {
          const item = row || val;
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ fontWeight: 600, color: '#202124' }}>{item.title}</span>
              <span style={{ fontSize: '0.75rem', color: '#5f6368' }}>{item.focus}</span>
            </div>
          );
        },
      },
      {
        key: 'department',
        header: 'Department',
        render: (val, row) => {
          const item = row || val;
          return (
            <span className="ml-gcp-iso-badge" style={{ minWidth: 'auto', padding: '2px 8px' }}>
              {item.department}
            </span>
          );
        },
      },
      {
        key: 'sampleType',
        header: 'Format / Scope',
        render: (val, row) => {
          const item = row || val;
          return <span style={{ fontSize: '0.8rem', color: '#3c4043' }}>{item.sampleType}</span>;
        },
      },
      {
        key: 'status',
        header: 'Availability',
        render: (val, row) => {
          const item = row || val;
          return <StatusBadge status={item.status} customLabel="Available" />;
        },
      },
      {
        key: '_link',
        header: 'Reference',
        render: (val, row) => {
          const item = row || val;
          return (
            <Link
              href={item.actionHref}
              className="gcp-btn-secondary ml-gcp-btn-neutral"
              style={{ textDecoration: 'none', padding: '4px 10px', fontSize: '0.75rem' }}
            >
              <span>{item.actionLabel}</span>
              <ArrowRight size={13} />
            </Link>
          );
        },
      },
    ],
    []
  );

  const networkColumns = useMemo(
    () => [
      {
        key: 'iso',
        header: 'ISO',
        render: (val, row) => {
          const item = row || val;
          return <span className="ml-gcp-iso-badge">{item.iso}</span>;
        },
      },
      {
        key: 'country',
        header: 'Market & Operating Hub',
        render: (val, row) => {
          const item = row || val;
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ fontWeight: 600, color: '#202124' }}>{item.country}</span>
              <span style={{ fontSize: '0.75rem', color: '#5f6368' }}>{item.hub}</span>
            </div>
          );
        },
      },
      {
        key: 'authority',
        header: 'Regulatory Authority',
        render: (val, row) => {
          const item = row || val;
          return (
            <span style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: '#3c4043', fontWeight: 600 }}>
              {item.authority}
            </span>
          );
        },
      },
      {
        key: 'channelModel',
        header: 'Commercial Model',
        render: (val, row) => {
          const item = row || val;
          return <span style={{ fontSize: '0.78rem', color: '#5f6368' }}>{item.channelModel}</span>;
        },
      },
      {
        key: 'status',
        header: 'Status',
        render: (val, row) => {
          const item = row || val;
          return <StatusBadge status={item.status} customLabel="Operational" />;
        },
      },
    ],
    []
  );

  const entityProperties = useMemo(
    () => [
      { label: 'Brand', value: 'Mediluxe Health Solutions' },
      { label: 'Legal Entity', value: 'Mediluxe Medical Supplies L.L.C.', copyable: true, maxLength: 22 },
      { label: 'Managing Partner', value: EXEC_NAME },
      { label: 'Business Lines', value: 'Biotech · Longevity · Dist.' },
      { label: 'Corridors', value: 'Europe (ES) ↔ UAE / GCC' },
      { label: 'Established', value: '2011 · Abu Dhabi & Dubai' },
      { label: 'Data Privacy', status: 'info', statusLabel: 'HIPAA / GDPR' },
    ],
    []
  );

  const [inviteRole, setInviteRole] = useState('doctors');
  const [inviteOrgName, setInviteOrgName] = useState('');

  useRegisterAtlasContext(
    {
      contextAnchor: {
        type: 'corporate_profile',
        name: 'Mediluxe Health Solutions',
        sectionTitle: 'Mediluxe Health Solutions — Biotech, Longevity & EU↔GCC Distribution',
        activeTab,
      },
      bottomBar: {
        summaryTitle: 'Mediluxe Health Solutions',
        summarySubtitle: 'Powered by Atlas Health · EU ↔ UAE / GCC',
        atlasAiLabel: 'Ask Atlas AI',
        secondaryAction: {
          label: 'For Doctors',
          onClick: () => {
            if (typeof window !== 'undefined') window.location.href = '/partners/doctors?from=mediluxe';
          },
        },
        primaryAction: {
          label: 'For Suppliers',
          onClick: () => {
            if (typeof window !== 'undefined') window.location.href = '/partners/suppliers?from=mediluxe';
          },
        },
      },
    },
    [activeTab]
  );

  const personalizedInviteUrl = useMemo(() => {
    const base = 'https://www.atlashealth-services.com';
    const trimmed = inviteOrgName.trim();
    if (inviteRole === 'doctors') {
      const qs = new URLSearchParams({ from: 'mediluxe' });
      if (trimmed) qs.set('clinic', trimmed);
      return `${base}/partners/doctors?${qs.toString()}`;
    }
    const qs = new URLSearchParams({ from: 'mediluxe' });
    if (trimmed) qs.set('partner', trimmed);
    return `${base}/partners/suppliers?${qs.toString()}`;
  }, [inviteRole, inviteOrgName]);

  const handleSharePersonalizedInvite = () => {
    const label = inviteRole === 'doctors' ? 'Atlas for Physicians & Clinics' : 'Atlas for Suppliers & Manufacturers';
    const orgSuffix = inviteOrgName.trim() ? ` × ${inviteOrgName.trim()}` : '';
    const msg = `Mediluxe Health Solutions — ${label}${orgSuffix}\n${personalizedInviteUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const connectedLinks = useMemo(
    () => [
      { label: 'Atlas for Doctors & Clinics', href: '/partners/doctors?from=mediluxe' },
      { label: 'Atlas for Suppliers & Labs', href: '/partners/suppliers?from=mediluxe' },
      { label: 'Public Formulation Catalog', href: '/catalog' },
      { label: 'Clinical Protocol Library', href: '/proto' },
      { label: 'B2B Price Schedules', href: '/pricing' },
      { label: 'Regulatory & Quality Docs', href: '/regulatory' },
    ],
    []
  );

  return (
    <div className="ml-gcp-page">
      {/* ── Flat GCP Resource Header (using <section>, zero ad-hoc <header>) ── */}
      <section className="ml-gcp-header" aria-label="MediLuxe Institutional Resource Header">
        <div className="ml-gcp-container">
          <Breadcrumb
            items={[
              { label: 'Atlas Health', href: '/' },
              { label: 'Corporate Profile', href: '/atlas' },
              { label: 'MediLuxe Medical Supplies L.L.C.' },
            ]}
          />

          <div className="ml-gcp-header-top">
            <div style={{ minWidth: 0, flex: '1 1 360px' }}>
              <div className="ml-gcp-title-row">
                <div className="ml-gcp-logo-badge" aria-hidden="true">M</div>
                <h1 className="ml-gcp-title">Mediluxe Health Solutions</h1>
                <StatusBadge status="active" customLabel="Est. 2011 · Mediluxe Medical Supplies L.L.C." />
              </div>
              <div style={{
                marginTop: '0.45rem',
                fontSize: '0.74rem',
                fontWeight: 800,
                letterSpacing: '0.09em',
                color: '#1a73e8',
                textTransform: 'uppercase',
              }}>
                BIOTECH · LONGEVITY · INTERNATIONAL DISTRIBUTION
              </div>
              <p className="ml-gcp-subtitle">
                Connecting European biotechnology, CE-IVD genomic diagnostics, and clinical longevity
                solutions with hospitals, clinics, and distribution partners across Europe &amp; the GCC.
              </p>
            </div>

            {/* Single solid Primary CTA + Monochrome Secondary Actions (Rules #40 & #57) */}
            <div className="ml-gcp-toolbar no-print">
              <button
                type="button"
                onClick={handleBookMeeting}
                className="gcp-btn-primary"
                title="Schedule an executive meeting via Bigin"
              >
                <Calendar size={15} />
                <span>Book a Meeting</span>
              </button>
              <button
                type="button"
                onClick={downloadVCard}
                className="gcp-btn-secondary ml-gcp-btn-neutral"
                title="Download executive digital contact card (.vcf)"
              >
                <Download size={15} />
                <span>vCard (.vcf)</span>
              </button>
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="gcp-btn-secondary ml-gcp-btn-neutral ml-gcp-btn-wa"
                title="Share official dossier on WhatsApp"
              >
                <Share2 size={15} />
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopy(PROFILE_URL, 'Profile URL')}
                className="gcp-btn-secondary ml-gcp-btn-neutral"
                title="Copy canonical profile link"
              >
                <Copy size={15} />
                <span>Copy URL</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="gcp-btn-secondary ml-gcp-btn-neutral"
                title="Print executive one-pager or save PDF"
              >
                <Printer size={15} />
                <span>Print / PDF</span>
              </button>
            </div>
          </div>

          {/* ── GCP Resource Tab Navigation ── */}
          <nav className="ml-gcp-tabs no-print" aria-label="MediLuxe Resource Sections">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleTabChange(tab.id)}
                  className={`ml-gcp-tab ${isActive ? 'is-active' : ''}`}
                >
                  <Icon size={15} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      {/* ── Main Resource Body ── */}
      <div className="ml-gcp-container">
        {/* 4 Unified MetricCards (Golden Rules #22 & #41) */}
        <div className="ml-gcp-kpi-grid">
          <MetricCard
            title="Core Business Lines"
            value="3"
            subtitle="Biotech · Longevity · Distribution"
            icon={Layers}
            color="#003666"
          />
          <MetricCard
            title="Clinical Portfolio"
            value="580+"
            subtitle="Diagnostics, Biotech & Protocols"
            icon={FlaskConical}
            color="#1a73e8"
          />
          <MetricCard
            title="International Reach"
            value="EU & GCC"
            subtitle="Spain · UAE · QAT · KWT · KSA"
            icon={Globe}
            color="#1e8e3e"
          />
          <MetricCard
            title="Institutional Heritage"
            value="14+ Yrs"
            subtitle="Est. 2011 · Abu Dhabi & Dubai"
            icon={Award}
            color="#0d9488"
          />
        </div>

        {/* Canonical Always-Left 4-Zone Contextual Shell (Desktop 268px / Laptop 64px / Mobile Left Drawer) */}
        <AtlasLeftRailLayout
          title="Mediluxe Health"
          status="active"
          statusLabel="EU ↔ GCC"
          entityId="Est. 2011"
          navTitle="Dossier Sections"
          navItems={TABS}
          activeNavId={activeTab}
          onSelectNav={handleTabChange}
          propertiesTitle="Entity Properties"
          properties={entityProperties}
          links={connectedLinks}
          mobileTriggerLabel="Sections & Entity Info"
          storageKey="atlas_mediluxe_left_rail"
          primaryAction={{
            label: 'Book a Meeting',
            icon: Calendar,
            onClick: handleBookMeeting,
          }}
          secondaryActions={[
            {
              label: 'Download vCard (.vcf)',
              icon: Download,
              onClick: downloadVCard,
            },
            {
              label: 'Copy URL',
              icon: Copy,
              onClick: () => handleCopy(PROFILE_URL, 'Profile URL'),
            },
            {
              label: 'Print / PDF',
              icon: Printer,
              onClick: handlePrint,
            },
          ]}
          extraRailContent={
            <div style={{ padding: '0.65rem 0.875rem', borderTop: '1px solid var(--gcp-sb-divider, #e8eaed)', background: '#f8f9fa' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.78rem', fontWeight: 600, color: '#202124', marginBottom: '0.25rem' }}>
                <Globe size={14} style={{ color: '#1a73e8' }} />
                <span>Executive Partnership Desk</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.73rem', color: '#5f6368', lineHeight: 1.45 }}>
                {EXEC_NAME} · {EXEC_TITLE} — Direct EU (Spain) &amp; UAE/GCC commercial representation.
              </p>
            </div>
          }
        >
          <main className="ml-gcp-main">
            {/* ═══ TAB 1: OVERVIEW ═══ */}
            {activeTab === 'overview' && (
              <>
                <section className="ml-gcp-section">
                  <div className="ml-gcp-section-header">
                    <div>
                      <h2 className="ml-gcp-section-title">
                        <Layers size={17} />
                        <span>Core Business Lines — Biotech · Longevity · International Distribution</span>
                      </h2>
                      <p className="ml-gcp-section-desc">
                        Three complementary verticals connecting European medical science and longevity
                        platforms with institutional distribution across Spain, UAE, and the broader GCC.
                      </p>
                    </div>
                    <StatusBadge status="active" customLabel="3 Core Verticals" />
                  </div>

                  <div className="ml-gcp-three-col">
                    {BUSINESS_LINES.map((line) => (
                      <div key={line.code} className="ml-gcp-subpanel" style={{ background: '#ffffff' }}>
                        <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#1a73e8', letterSpacing: '0.07em', marginBottom: '0.3rem' }}>
                          {line.code}
                        </div>
                        <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#202124', marginBottom: '0.4rem' }}>
                          {line.title}
                        </div>
                        <p style={{ margin: '0 0 0.65rem', fontSize: '0.78rem', color: '#5f6368', lineHeight: 1.48 }}>
                          {line.summary}
                        </p>
                        <ul className="ml-gcp-bullet-list">
                          {line.points.map((pt) => (
                            <li key={pt} className="ml-gcp-bullet-item">
                              <CheckCircle2 size={13} style={{ color: '#1e8e3e', flexShrink: 0, marginTop: '2px' }} />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>

                {/* ── Dual Institutional Pathway: Powered by Atlas Health Services ── */}
                <section className="ml-gcp-section" aria-label="Explore Atlas Health Services by Role">
                  <div className="ml-gcp-section-header">
                    <div>
                      <h2 className="ml-gcp-section-title">
                        <Sparkles size={17} style={{ color: '#1a73e8' }} />
                        <span>Powered by Atlas Health Services — Choose Your Institutional Pathway</span>
                      </h2>
                      <p className="ml-gcp-section-desc">
                        Mediluxe operates its clinical supply, protocol intelligence, and EU ↔ GCC B2B distribution
                        through the Atlas Health platform. Select your role to explore the dedicated briefing.
                      </p>
                    </div>
                    <StatusBadge status="info" customLabel="2 Dedicated Hubs" />
                  </div>

                  <div className="ml-atlas-pathway-grid">
                    {/* Card 1: Physicians & Longevity Clinics */}
                    <article className="ml-atlas-pathway-card ml-atlas-pathway-card--doctors">
                      <div className="ml-atlas-pathway-top">
                        <span className="ml-atlas-pathway-badge ml-atlas-pathway-badge--doctors">
                          <Stethoscope size={13} />
                          <span>CLINICAL OPERATING SYSTEM</span>
                        </span>
                        <span className="ml-atlas-pathway-meta">580+ SKUs · 100+ Protocols</span>
                      </div>
                      <h3 className="ml-atlas-pathway-title">For Physicians &amp; Longevity Clinics</h3>
                      <p className="ml-atlas-pathway-desc">
                        Deploy evidence-tiered regenerative &amp; precision medicine with direct EU GMP fulfillment,
                        interactive dosing calculators, and automated patient adherence.
                      </p>
                      <ul className="ml-gcp-bullet-list" style={{ marginBottom: '1rem' }}>
                        <li className="ml-gcp-bullet-item">
                          <CheckCircle2 size={14} style={{ color: '#0d9488', flexShrink: 0, marginTop: '2px' }} />
                          <span>EU GMP hormone pellets, clinical peptides, pre-filled pens &amp; CE-IVD genomics</span>
                        </li>
                        <li className="ml-gcp-bullet-item">
                          <CheckCircle2 size={14} style={{ color: '#0d9488', flexShrink: 0, marginTop: '2px' }} />
                          <span>Interactive trocar &amp; U-100 dosing guides + private patient QR refill reminders</span>
                        </li>
                        <li className="ml-gcp-bullet-item">
                          <CheckCircle2 size={14} style={{ color: '#0d9488', flexShrink: 0, marginTop: '2px' }} />
                          <span>Atlas AI clinical copilot backed by peer-reviewed PubMed citations</span>
                        </li>
                      </ul>
                      <div className="ml-atlas-pathway-footer">
                        <Link
                          href="/partners/doctors?from=mediluxe"
                          className="gcp-btn-secondary ml-gcp-btn-neutral ml-atlas-pathway-cta ml-atlas-pathway-cta--doctors"
                        >
                          <span>Explore Atlas for Doctors</span>
                          <ArrowRight size={15} />
                        </Link>
                      </div>
                    </article>

                    {/* Card 2: Manufacturers & Biotech Suppliers */}
                    <article className="ml-atlas-pathway-card ml-atlas-pathway-card--suppliers">
                      <div className="ml-atlas-pathway-top">
                        <span className="ml-atlas-pathway-badge ml-atlas-pathway-badge--suppliers">
                          <Building2 size={13} />
                          <span>EU ↔ GCC DISTRIBUTION HUB</span>
                        </span>
                        <span className="ml-atlas-pathway-meta">EU + UAE · QAT · KWT · KSA</span>
                      </div>
                      <h3 className="ml-atlas-pathway-title">For Manufacturers &amp; Biotech Suppliers</h3>
                      <p className="ml-atlas-pathway-desc">
                        Scale your pharmaceutical, BHRT, peptide, aesthetic, or diagnostic portfolio across Europe
                        and the GCC with zero channel conflict and 72-hour digital onboarding.
                      </p>
                      <ul className="ml-gcp-bullet-list" style={{ marginBottom: '1rem' }}>
                        <li className="ml-gcp-bullet-item">
                          <CheckCircle2 size={14} style={{ color: '#1a73e8', flexShrink: 0, marginTop: '2px' }} />
                          <span>Consolidated B2B purchase orders &amp; validated cold-chain logistics (Spain ↔ UAE)</span>
                        </li>
                        <li className="ml-gcp-bullet-item">
                          <CheckCircle2 size={14} style={{ color: '#1a73e8', flexShrink: 0, marginTop: '2px' }} />
                          <span>EU GMP / MOH traceability, batch CoA governance &amp; role-gated price protection</span>
                        </li>
                        <li className="ml-gcp-bullet-item">
                          <CheckCircle2 size={14} style={{ color: '#1a73e8', flexShrink: 0, marginTop: '2px' }} />
                          <span>72-hour catalog ingestion directly into verified specialty clinic networks</span>
                        </li>
                      </ul>
                      <div className="ml-atlas-pathway-footer">
                        <Link
                          href="/partners/suppliers?from=mediluxe"
                          className="gcp-btn-secondary ml-gcp-btn-neutral ml-atlas-pathway-cta ml-atlas-pathway-cta--suppliers"
                        >
                          <span>Explore Atlas for Suppliers</span>
                          <ArrowRight size={15} />
                        </Link>
                      </div>
                    </article>
                  </div>
                </section>

                <section className="ml-gcp-section">
                  <div className="ml-gcp-section-header">
                    <div>
                      <h2 className="ml-gcp-section-title">
                        <Building2 size={17} />
                        <span>Institutional Overview &amp; Precision Workflow</span>
                      </h2>
                      <p className="ml-gcp-section-desc">
                        Founded in 2011 in Abu Dhabi (Mediluxe Medical Supplies L.L.C.), Mediluxe Health
                        Solutions partners with hospitals, private clinics, and biotech manufacturers
                        across Europe and the Middle East.
                      </p>
                    </div>
                    <StatusBadge status="info" customLabel="End-to-End Methodology" />
                  </div>

                  <div className="ml-gcp-flow-grid">
                    {PIPELINE_STEPS.map((step) => (
                      <div key={step.code} className="ml-gcp-flow-step">
                        <div className="ml-gcp-flow-code">{step.code}</div>
                        <div className="ml-gcp-flow-title">{step.title}</div>
                        <div className="ml-gcp-flow-sub">{step.detail}</div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="ml-gcp-section">
                  <div className="ml-gcp-section-header">
                    <div>
                      <h2 className="ml-gcp-section-title">
                        <Cpu size={17} />
                        <span>Integrated Health Platforms</span>
                      </h2>
                      <p className="ml-gcp-section-desc">
                        Unifying genomic markers, blood panels, and wearable telemetry into
                        practitioner-ready clinical workflows under HIPAA and GDPR safeguards.
                      </p>
                    </div>
                  </div>
                  <div className="ml-gcp-three-col">
                    {HEALTH_PILLARS.map((pillar) => (
                      <div key={pillar.step} className="ml-gcp-subpanel">
                        <div style={{ fontWeight: 600, fontSize: '0.84rem', color: '#202124', marginBottom: '0.35rem' }}>
                          {pillar.step}
                        </div>
                        <p style={{ margin: 0, fontSize: '0.78rem', color: '#5f6368', lineHeight: 1.5 }}>
                          {pillar.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="ml-gcp-section">
                  <div className="ml-gcp-section-header">
                    <div>
                      <h2 className="ml-gcp-section-title">
                        <ShieldCheck size={17} />
                        <span>Mission, Vision &amp; Multidisciplinary Leadership</span>
                      </h2>
                      <p className="ml-gcp-section-desc">
                        Empowering physicians and chief pharmacists across the GCC with proactive,
                        root-cause personalized medicine.
                      </p>
                    </div>
                  </div>

                  <div className="ml-gcp-two-col" style={{ marginBottom: '1rem' }}>
                    <div className="ml-gcp-subpanel">
                      <h3 style={{ margin: '0 0 0.6rem', fontSize: '0.9rem', fontWeight: 600, color: '#202124' }}>
                        Our Mission
                      </h3>
                      <ul className="ml-gcp-bullet-list">
                        <li className="ml-gcp-bullet-item">
                          <Check size={14} style={{ color: '#1e8e3e', flexShrink: 0, marginTop: '2px' }} />
                          <span>Bridge advanced genomic diagnostics with customized therapeutic solutions.</span>
                        </li>
                        <li className="ml-gcp-bullet-item">
                          <Check size={14} style={{ color: '#1e8e3e', flexShrink: 0, marginTop: '2px' }} />
                          <span>Integrate European GMP biotechnology into everyday clinical workflows.</span>
                        </li>
                        <li className="ml-gcp-bullet-item">
                          <Check size={14} style={{ color: '#1e8e3e', flexShrink: 0, marginTop: '2px' }} />
                          <span>Prioritize preventative, root-cause medicine over reactive symptom treatment.</span>
                        </li>
                      </ul>
                    </div>

                    <div className="ml-gcp-subpanel">
                      <h3 style={{ margin: '0 0 0.6rem', fontSize: '0.9rem', fontWeight: 600, color: '#202124' }}>
                        Our Vision
                      </h3>
                      <ul className="ml-gcp-bullet-list">
                        <li className="ml-gcp-bullet-item">
                          <Check size={14} style={{ color: '#1a73e8', flexShrink: 0, marginTop: '2px' }} />
                          <span>Empower healthcare clinics to lead modern personalized longevity care.</span>
                        </li>
                        <li className="ml-gcp-bullet-item">
                          <Check size={14} style={{ color: '#1a73e8', flexShrink: 0, marginTop: '2px' }} />
                          <span>Drive systemic transition toward proactive, biomarker-guided interventions.</span>
                        </li>
                        <li className="ml-gcp-bullet-item">
                          <Check size={14} style={{ color: '#1a73e8', flexShrink: 0, marginTop: '2px' }} />
                          <span>Expand compliant access to compounded therapeutics across the Middle East.</span>
                        </li>
                      </ul>
                    </div>
                  </div>

                  <div className="ml-gcp-three-col">
                    <div className="ml-gcp-subpanel" style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#202124' }}>15+</div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#5f6368', textTransform: 'uppercase' }}>
                        Years Leadership Experience
                      </div>
                    </div>
                    <div className="ml-gcp-subpanel" style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#202124' }}>6</div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#5f6368', textTransform: 'uppercase' }}>
                        Nationalities Represented
                      </div>
                    </div>
                    <div className="ml-gcp-subpanel" style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#202124' }}>4</div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#5f6368', textTransform: 'uppercase' }}>
                        Core Clinical Disciplines
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )}

            {/* ═══ TAB 2: CLINICAL PORTFOLIO ═══ */}
            {activeTab === 'portfolio' && (
              <section className="ml-gcp-section">
                <div className="ml-gcp-section-header">
                  <div>
                    <h2 className="ml-gcp-section-title">
                      <Dna size={17} />
                      <span>Molecular Diagnostics &amp; Clinical Departments</span>
                    </h2>
                    <p className="ml-gcp-section-desc">
                      Filter by department or expand any row to inspect biomarkers, therapeutic applications,
                      and direct monograph routes.
                    </p>
                  </div>
                  <Link
                    href="/catalog"
                    className="gcp-btn-secondary ml-gcp-btn-neutral"
                    style={{ textDecoration: 'none' }}
                  >
                    <span>Browse Full Catalog</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>

                <div className="gcp-chip-group" style={{ marginBottom: '1rem' }}>
                  {DEPARTMENT_FILTERS.map((dept) => (
                    <button
                      key={dept}
                      type="button"
                      onClick={() => setDeptFilter(dept)}
                      className={`gcp-chip-btn ${deptFilter === dept ? 'is-active' : ''}`}
                    >
                      {dept}
                    </button>
                  ))}
                </div>

                <DataTable
                  columns={portfolioColumns}
                  data={filteredPortfolio}
                  keyField="id"
                  pagination={false}
                  enableAskAtlas={false}
                  expandableRender={(row) => (
                    <div style={{ padding: '0.85rem 1rem', background: '#f8f9fa', borderRadius: '6px' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124', marginBottom: '0.45rem' }}>
                        Clinical Scope &amp; Deliverables — {row.title}
                      </div>
                      <ul className="ml-gcp-bullet-list">
                        {(row.highlights || []).map((h) => (
                          <li key={h} className="ml-gcp-bullet-item">
                            <CheckCircle2 size={14} style={{ color: '#1e8e3e', flexShrink: 0, marginTop: '2px' }} />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                />

                <div className="ml-atlas-bridge-strip ml-atlas-bridge-strip--doctors no-print">
                  <div className="ml-atlas-bridge-copy">
                    <Stethoscope size={16} style={{ color: '#0d9488', flexShrink: 0 }} />
                    <span>
                      <strong>Are you a physician or longevity clinic?</strong> See how Atlas powers clinical protocols,
                      interactive dosing guides, and private patient QR refills.
                    </span>
                  </div>
                  <Link href="/partners/doctors?from=mediluxe" className="gcp-btn-secondary ml-gcp-btn-neutral ml-atlas-pathway-cta--doctors">
                    <span>Atlas for Doctors</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </section>
            )}

            {/* ═══ TAB 3: GCC NETWORK ═══ */}
            {activeTab === 'network' && (
              <>
                <section className="ml-gcp-section">
                  <div className="ml-gcp-section-header">
                    <div>
                      <h2 className="ml-gcp-section-title">
                        <MapPin size={17} />
                        <span>International &amp; GCC Distribution Network</span>
                      </h2>
                      <p className="ml-gcp-section-desc">
                        Cross-border commercial and regulatory distribution network connecting European
                        biotech manufacturers (Spain) with UAE, Qatar, Kuwait, and Saudi Arabia.
                      </p>
                    </div>
                    <StatusBadge status="active" customLabel="Europe ↔ 4 GCC Markets" />
                  </div>

                  <div className="gcp-card" style={{ marginBottom: '1rem' }}>
                    <GccRealisticVectorMap />
                  </div>

                  <DataTable
                    columns={networkColumns}
                    data={GCC_HUBS}
                    keyField="id"
                    pagination={false}
                    enableAskAtlas={false}
                    expandableRender={(row) => (
                      <div style={{ padding: '0.65rem 0.85rem', fontSize: '0.8rem', color: '#3c4043' }}>
                        <strong>Operational Scope:</strong> {row.scope}
                      </div>
                    )}
                  />

                  <div className="ml-atlas-bridge-strip ml-atlas-bridge-strip--suppliers no-print">
                    <div className="ml-atlas-bridge-copy">
                      <Building2 size={16} style={{ color: '#1a73e8', flexShrink: 0 }} />
                      <span>
                        <strong>Representing a European lab or biotech manufacturer?</strong> Explore our 72-hour
                        EU ↔ GCC distribution onboarding and consolidated PO model.
                      </span>
                    </div>
                    <Link href="/partners/suppliers?from=mediluxe" className="gcp-btn-secondary ml-gcp-btn-neutral ml-atlas-pathway-cta--suppliers">
                      <span>Atlas for Suppliers</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </section>
              </>
            )}

            {/* ═══ TAB 4: COMPLIANCE & VAULT ═══ */}
            {activeTab === 'compliance' && (
              <section className="ml-gcp-section">
                <div className="ml-gcp-section-header">
                  <div>
                    <h2 className="ml-gcp-section-title">
                      <ShieldCheck size={17} />
                      <span>Regulatory Accreditations &amp; Quality Vault</span>
                    </h2>
                    <p className="ml-gcp-section-desc">
                      Verified institutional credentials, cleanroom compounding standards, and data-privacy
                      safeguards for hospital procurement &amp; medical directors.
                    </p>
                  </div>
                  <a
                    href={`mailto:${EXEC_EMAIL}?subject=Mediluxe%20Health%20Solutions%20Compliance%20Pack%20Request`}
                    className="gcp-btn-secondary ml-gcp-btn-neutral"
                    style={{ textDecoration: 'none' }}
                  >
                    <FileText size={14} />
                    <span>Request Compliance Pack</span>
                  </a>
                </div>

                <div className="ml-gcp-vault-grid">
                  {COMPLIANCE_RECORDS.map((rec) => (
                    <div key={rec.id} className="ml-gcp-vault-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#202124' }}>
                            {rec.title}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#5f6368', marginTop: '2px' }}>
                            {rec.issuer}
                          </div>
                        </div>
                        <StatusBadge status={rec.badge} customLabel={rec.badgeText} />
                      </div>
                      <p style={{ margin: 0, fontSize: '0.79rem', color: '#3c4043', lineHeight: 1.5 }}>
                        {rec.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ═══ TAB 5: EXECUTIVE CONTACT ═══ */}
            {activeTab === 'contact' && (
              <section className="ml-gcp-section">
                <div className="ml-gcp-section-header">
                  <div>
                    <h2 className="ml-gcp-section-title">
                      <Phone size={17} />
                      <span>Executive Directory &amp; Digital Verification</span>
                    </h2>
                    <p className="ml-gcp-section-desc">
                      Direct channel for hospital procurement officers, medical directors, and
                      regional distribution partners.
                    </p>
                  </div>
                </div>

                <div className="ml-gcp-contact-grid">
                  <div className="ml-gcp-subpanel" style={{ background: '#ffffff' }}>
                    <div style={{
                      paddingBottom: '0.85rem',
                      marginBottom: '0.85rem',
                      borderBottom: '1px solid #f1f3f4',
                    }}>
                      <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#003666' }}>
                        Mediluxe Health Solutions
                      </div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#202124', marginTop: '2px' }}>
                        {EXEC_NAME} · <span style={{ color: '#5f6368', fontWeight: 600 }}>{EXEC_TITLE}</span>
                      </div>
                      <div style={{
                        marginTop: '4px',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        letterSpacing: '0.08em',
                        color: '#1a73e8',
                      }}>
                        BIOTECH · LONGEVITY · INTERNATIONAL DISTRIBUTION
                      </div>
                    </div>

                    <div className="ml-gcp-kv-list">
                      <div className="ml-gcp-kv-row">
                        <span className="ml-gcp-kv-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <Phone size={14} /> UAE
                        </span>
                        <CopyableId value={PHONE_UAE} maxLength={24} />
                      </div>
                      <div className="ml-gcp-kv-row">
                        <span className="ml-gcp-kv-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <Phone size={14} /> Spain
                        </span>
                        <CopyableId value={PHONE_ES} maxLength={24} />
                      </div>
                      <div className="ml-gcp-kv-row">
                        <span className="ml-gcp-kv-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <Mail size={14} /> Email
                        </span>
                        <CopyableId value={EXEC_EMAIL} maxLength={32} />
                      </div>
                      <div className="ml-gcp-kv-row">
                        <span className="ml-gcp-kv-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <ExternalLink size={14} /> Web
                        </span>
                        <a
                          href={WEB_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: '#1a73e8', fontWeight: 600, textDecoration: 'none' }}
                        >
                          www.mediluxegulf.com
                        </a>
                      </div>
                      <div className="ml-gcp-kv-row">
                        <span className="ml-gcp-kv-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <Globe size={14} /> Canonical URL
                        </span>
                        <CopyableId value={PROFILE_URL} maxLength={34} truncate />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px solid #f1f3f4' }}>
                      <button
                        type="button"
                        onClick={handleBookMeeting}
                        className="gcp-btn-primary"
                      >
                        <Calendar size={14} />
                        <span>Book a Meeting</span>
                      </button>
                      <button
                        type="button"
                        onClick={downloadVCard}
                        className="gcp-btn-secondary ml-gcp-btn-neutral"
                      >
                        <Download size={14} />
                        <span>Save vCard (.vcf)</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleShareWhatsApp}
                        className="gcp-btn-secondary ml-gcp-btn-neutral ml-gcp-btn-wa"
                      >
                        <Share2 size={14} />
                        <span>WhatsApp</span>
                      </button>
                    </div>
                  </div>

                  <div className="ml-gcp-qr-box">
                    <div className="ml-gcp-qr-frame">
                      <QRCodeSVG
                        value={BOOKING_URL}
                        size={140}
                        level="M"
                        fgColor="#202124"
                        bgColor="#ffffff"
                      />
                    </div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#202124' }}>
                      Direct Meeting &amp; Profile QR
                    </div>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#5f6368', lineHeight: 1.45 }}>
                      Scan to book a meeting directly with {EXEC_NAME} ({EXEC_TITLE}) via Bigin.
                    </p>
                  </div>
                </div>

                {/* ── 1-Click Personalized Atlas Briefing Link Generator ── */}
                <div className="ml-atlas-invite-box no-print">
                  <div className="ml-atlas-invite-head">
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#202124', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Sparkles size={15} style={{ color: '#1a73e8' }} />
                        <span>Send Personalized Atlas Briefing Link</span>
                      </div>
                      <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#5f6368' }}>
                        Generate a co-branded Atlas presentation link tailored to a specific physician, clinic, or biotech supplier.
                      </p>
                    </div>
                    <div className="gcp-chip-group" role="group" aria-label="Briefing audience">
                      <button
                        type="button"
                        onClick={() => setInviteRole('doctors')}
                        className={`gcp-chip-btn ${inviteRole === 'doctors' ? 'is-active' : ''}`}
                      >
                        For Doctors
                      </button>
                      <button
                        type="button"
                        onClick={() => setInviteRole('suppliers')}
                        className={`gcp-chip-btn ${inviteRole === 'suppliers' ? 'is-active' : ''}`}
                      >
                        For Suppliers
                      </button>
                    </div>
                  </div>

                  <div className="ml-atlas-invite-controls">
                    <input
                      type="text"
                      value={inviteOrgName}
                      onChange={(e) => setInviteOrgName(e.target.value)}
                      placeholder={
                        inviteRole === 'doctors'
                          ? 'Clinic or Doctor name (e.g. Longevity Clinic Dubai)...'
                          : 'Supplier or Lab name (e.g. Fagron, Telstar)...'
                      }
                      aria-label="Recipient organization name"
                      className="ml-atlas-invite-input"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopy(personalizedInviteUrl, 'Personalized Atlas Link')}
                      className="gcp-btn-secondary ml-gcp-btn-neutral"
                    >
                      <Copy size={14} />
                      <span>Copy Link</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSharePersonalizedInvite}
                      className="gcp-btn-secondary ml-gcp-btn-neutral ml-gcp-btn-wa"
                    >
                      <Share2 size={14} />
                      <span>Share via WhatsApp</span>
                    </button>
                    <Link
                      href={inviteRole === 'doctors'
                        ? `/partners/doctors?from=mediluxe${inviteOrgName.trim() ? `&clinic=${encodeURIComponent(inviteOrgName.trim())}` : ''}`
                        : `/partners/suppliers?from=mediluxe${inviteOrgName.trim() ? `&partner=${encodeURIComponent(inviteOrgName.trim())}` : ''}`}
                      className="gcp-btn-secondary ml-gcp-btn-neutral"
                      style={{ textDecoration: 'none' }}
                    >
                      <ExternalLink size={14} />
                      <span>Preview</span>
                    </Link>
                  </div>
                </div>
              </section>
            )}
          </main>
        </AtlasLeftRailLayout>

        {/* Print-Only Complete Corporate One-Pager Summary */}
        <section className="ml-gcp-print-summary ml-gcp-section" aria-hidden="true">
          <h2 className="ml-gcp-section-title" style={{ marginBottom: '0.5rem' }}>
            Mediluxe Health Solutions — BIOTECH · LONGEVITY · INTERNATIONAL DISTRIBUTION
          </h2>
          <p style={{ fontSize: '0.8rem', color: '#3c4043', marginBottom: '0.75rem' }}>
            Operating Hubs: Europe (Spain), UAE (Abu Dhabi HQ &amp; Dubai 2024), Qatar (MOPH), Kuwait (MOH), Saudi Arabia (SFDA).
            Legal Entity: Mediluxe Medical Supplies L.L.C.
          </p>
          <p style={{ fontSize: '0.8rem', color: '#202124', margin: 0 }}>
            <strong>Executive Contact:</strong> {EXEC_NAME} ({EXEC_TITLE}) · {EXEC_EMAIL} · UAE: {PHONE_UAE} · Spain: {PHONE_ES} · Book a Meeting: {BOOKING_URL}
          </p>
        </section>
      </div>
    </div>
  );
}
