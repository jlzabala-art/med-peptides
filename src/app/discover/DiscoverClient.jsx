'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Dna,
  FileText,
  FlaskConical,
  Globe,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import {
  B2C_GOALS,
  B2C_TRIAGE_QUESTIONS,
  PUBLIC_CERTIFIED_CLINICS,
  evaluateB2cTriage,
  matchCertifiedClinics,
} from '@/data/b2c/discoverTriageEngine';
import { fetchAlgoliaRecommendations } from '@/services/algolia/recommendClient';

const VALID_GOALS = new Set(Object.values(B2C_GOALS));

export default function DiscoverClient({
  initialGoal = '',
  initialSampleId = '',
  initialStep = '',
  initialLang = '',
}) {
  const [lang, setLang] = useSyncedLanguage(initialLang);
  const isEs = lang === 'es';

  const normalizedInitialGoal = VALID_GOALS.has(initialGoal)
    ? initialGoal
    : B2C_GOALS.SKIN_HAIR;

  const [answers, setAnswers] = useState({
    primaryGoal: normalizedInitialGoal,
    preference: 'medical_rx',
    hasDna: initialSampleId ? 'yes_24g' : 'no',
  });

  const [clinics, setClinics] = useState(() =>
    matchCertifiedClinics(PUBLIC_CERTIFIED_CLINICS, normalizedInitialGoal)
  );
  const [algoliaReads, setAlgoliaReads] = useState([]);

  useEffect(() => {
    let active = true;
    fetchAlgoliaRecommendations({
      maxRecommendations: 3,
      fallbackQuery: answers.primaryGoal.replace(/_/g, ' '),
    }).then((hits) => {
      if (active && Array.isArray(hits)) setAlgoliaReads(hits);
    });
    return () => {
      active = false;
    };
  }, [answers.primaryGoal]);
  const [loadingClinics, setLoadingClinics] = useState(false);
  const [selectedClinicSlug, setSelectedClinicSlug] = useState('');

  const [patientName, setPatientName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [sampleId, setSampleId] = useState(initialSampleId || '');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitResult, setSubmitResult] = useState(null);

  const triage = useMemo(
    () =>
      evaluateB2cTriage({
        primaryGoal: answers.primaryGoal,
        preference: answers.preference,
        hasDna: answers.hasDna,
        lang,
      }),
    [answers, lang]
  );

  useEffect(() => {
    let active = true;
    async function loadClinics() {
      setLoadingClinics(true);
      try {
        const res = await fetch(
          `/api/b2c/referrals?goal=${encodeURIComponent(answers.primaryGoal)}`
        );
        if (!res.ok) throw new Error('Failed to load clinics');
        const data = await res.json();
        if (active && Array.isArray(data?.clinics) && data.clinics.length > 0) {
          setClinics(data.clinics);
          setSelectedClinicSlug((prev) =>
            data.clinics.some((c) => c.slug === prev) ? prev : data.clinics[0].slug
          );
          return;
        }
      } catch {
        // Fallback to static public certified clinics
      } finally {
        if (active) setLoadingClinics(false);
      }

      if (active) {
        const fallback = matchCertifiedClinics(PUBLIC_CERTIFIED_CLINICS, answers.primaryGoal);
        setClinics(fallback);
        setSelectedClinicSlug((prev) =>
          fallback.some((c) => c.slug === prev) ? prev : fallback[0]?.slug || ''
        );
      }
    }
    loadClinics();
    return () => {
      active = false;
    };
  }, [answers.primaryGoal]);

  useEffect(() => {
    if (initialStep === 'clinics') {
      const el = document.getElementById('certified-clinics');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [initialStep]);

  const selectedClinic = useMemo(
    () => clinics.find((c) => c.slug === selectedClinicSlug) || clinics[0] || null,
    [clinics, selectedClinicSlug]
  );

  const handleSelectOption = (questionId, value) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmitReferral = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!patientName.trim() || !email.trim()) {
      setSubmitError(
        isEs
          ? 'Por favor introduce tu nombre completo y correo electrónico.'
          : 'Please enter your full name and email address.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/b2c/referrals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: patientName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          city: city.trim(),
          goal: answers.primaryGoal,
          preference: answers.preference,
          sampleId: sampleId.trim(),
          sourceSurface: initialSampleId ? 'skin_hair_report_bridge' : 'discover_gateway',
          targetClinicSlug: selectedClinic?.slug || '',
          targetClinicName: selectedClinic?.clinicName || '',
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Request failed');
      }
      setSubmitResult(data);
    } catch (err) {
      setSubmitError(
        err?.message ||
          (isEs
            ? 'No se pudo enviar la solicitud. Inténtalo de nuevo.'
            : 'Could not submit referral. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const b2cDemoCards = [
    {
      href: '/skin-hair-report',
      icon: Dna,
      tag: isEs ? 'Kits Genéticos' : 'Genetic Kits',
      title: isEs ? '24Genetics & DermaHair DNA™' : '24Genetics & DermaHair DNA™',
      desc: isEs
        ? 'Kits genéticos de piel, cabello, nutrigenética y longevidad con demo interactiva.'
        : 'Skin, hair, nutrigenetics, and longevity DNA kits with live interactive reports.',
    },
    {
      href: '/pricing/bloodo',
      icon: FlaskConical,
      tag: isEs ? 'Kits de Labs' : 'Lab Kits',
      title: isEs ? 'Analíticas Bloodo DBS (ISO 15189)' : 'Bloodo DBS Lab Kits (ISO 15189)',
      desc: isEs
        ? 'Kits de gota seca desde casa para hormonas, tiroides, metabolismo y longevidad.'
        : 'At-home dried blood spot kits for hormone, thyroid, metabolic, and longevity panels.',
    },
    {
      href: '/pricing/colway',
      icon: Sparkles,
      tag: isEs ? 'Productos Colway' : 'Colway Products',
      title: isEs ? 'Colway Colágeno y Cuidado' : 'Colway Collagen & Care',
      desc: isEs
        ? 'Catálogo de productos Colway para regeneración dérmica, capilar y nutracéutica.'
        : 'Official Colway line for dermal regeneration, hair care, and nutraceutical support.',
    },
    {
      href: '/patient',
      icon: FileText,
      tag: isEs ? 'Mis Prescripciones' : 'My Prescriptions',
      title: isEs ? 'Portal de Prescripciones del Paciente' : 'Patient Prescriptions Portal',
      desc: isEs
        ? 'Consulta tus prescripciones activas, pautas de uso, historial y seguimiento clínico.'
        : 'View your active prescriptions, dosing instructions, clinical history, and follow-up.',
    },
  ];

  return (
    <div style={{ maxWidth: '1120px', margin: '0 auto', padding: '32px 16px 72px' }}>
      {/* Hero */}
      <section
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 65%, #0f3a4a 100%)',
          color: '#f8fafc',
          borderRadius: '20px',
          padding: '32px 24px',
          marginBottom: '28px',
          boxShadow: '0 16px 40px rgba(15, 23, 42, 0.14)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '18px',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 12px',
              borderRadius: '999px',
              background: 'rgba(20, 184, 166, 0.16)',
              border: '1px solid rgba(45, 212, 191, 0.35)',
              color: '#5eead4',
              fontSize: '0.8rem',
              fontWeight: 600,
            }}
          >
            <Sparkles size={14} />
            {isEs ? 'Puerta de Entrada B2C → Clínicas Certificadas' : 'B2C Gateway → Atlas Certified Clinics'}
          </span>

          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'es' ? 'en' : 'es'))}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              minHeight: '44px',
              padding: '0 14px',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.22)',
              background: 'rgba(255,255,255,0.08)',
              color: '#ffffff',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: 600,
            }}
          >
            <Globe size={15} />
            {isEs ? 'EN' : 'ES'}
          </button>
        </div>

        <h1
          style={{
            fontSize: 'clamp(1.65rem, 3.2vw, 2.45rem)',
            fontWeight: 800,
            lineHeight: 1.15,
            margin: '0 0 12px',
            letterSpacing: '-0.02em',
          }}
        >
          {isEs
            ? 'Descubre tu perfil biológico y actívalo en una Clínica Certificada Atlas'
            : 'Discover your biological profile and activate it at an Atlas Certified Clinic'}
        </h1>
        <p
          style={{
            fontSize: '1rem',
            lineHeight: 1.6,
            color: '#cbd5e1',
            maxWidth: '760px',
            margin: 0,
          }}
        >
          {isEs
            ? 'Responde 3 preguntas en 60 segundos, explora las demos interactivas de Atlas (ADN 24Genetics, analíticas Bloodo y péptidos) y solicita derivación directa a un centro médico o estético certificado.'
            : 'Answer 3 questions in 60 seconds, explore live Atlas interactive demos (24Genetics DNA, Bloodo labs, and peptides), and request a direct handoff to a certified clinic.'}
        </p>
      </section>

      {/* Step 1: 60-second Triage Quiz + Live Recommendation */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '20px',
          marginBottom: '36px',
          alignItems: 'stretch',
        }}
      >
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            padding: '22px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <Stethoscope size={18} color="#0f766e" />
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
              {isEs ? '1. Triaje Inteligente (60 seg)' : '1. Smart Triage (60 sec)'}
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {B2C_TRIAGE_QUESTIONS.map((q) => (
              <div key={q.id}>
                <p
                  style={{
                    margin: '0 0 8px',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    color: '#334155',
                  }}
                >
                  {isEs ? q.questionEs : q.questionEn}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {q.options.map((opt) => {
                    const selected = answers[q.id] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleSelectOption(q.id, opt.value)}
                        style={{
                          minHeight: '44px',
                          padding: '8px 14px',
                          borderRadius: '10px',
                          border: selected ? '2px solid #0f766e' : '1px solid #cbd5e1',
                          background: selected ? '#f0fdfa' : '#ffffff',
                          color: selected ? '#0f766e' : '#334155',
                          fontWeight: selected ? 700 : 500,
                          fontSize: '0.86rem',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        {isEs ? opt.labelEs : opt.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Recommendation Panel */}
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #cbd5e1',
            borderRadius: '16px',
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '999px',
                background: '#e0f2fe',
                color: '#0369a1',
                fontSize: '0.76rem',
                fontWeight: 700,
                marginBottom: '10px',
              }}
            >
              <ShieldCheck size={14} />
              {triage.specialtyTag}
            </span>

            <h3 style={{ margin: '0 0 10px', fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
              {isEs ? triage.headlineEs : triage.headlineEn}
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.94rem', lineHeight: 1.55, color: '#475569' }}>
              {isEs ? triage.summaryEs : triage.summaryEn}
            </p>

            <div
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '12px 14px',
                fontSize: '0.84rem',
                color: '#334155',
                lineHeight: 1.5,
              }}
            >
              <strong style={{ color: '#0f766e', display: 'block', marginBottom: '4px' }}>
                {isEs ? '¿Por qué activar esto en una Clínica Atlas?' : 'Why activate this at an Atlas Clinic?'}
              </strong>
              {isEs ? triage.b2bHandoffReasonEs : triage.b2bHandoffReasonEn}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <Link
              href={triage.primaryAction.href}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                minHeight: '44px',
                padding: '0 16px',
                borderRadius: '10px',
                background: '#0f172a',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.88rem',
                textDecoration: 'none',
              }}
            >
              {isEs ? triage.primaryAction.labelEs : triage.primaryAction.labelEn}
              <ArrowRight size={15} />
            </Link>

            <a
              href="#certified-clinics"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                minHeight: '44px',
                padding: '0 16px',
                borderRadius: '10px',
                background: '#0f766e',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.88rem',
                textDecoration: 'none',
              }}
            >
              <Building2 size={15} />
              {isEs ? 'Conectar con Clínica Certificada' : 'Connect with Certified Clinic'}
            </a>
          </div>
        </div>
      </section>

      {algoliaReads.length > 0 && (
        <section style={{ marginBottom: '28px' }}>
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #dadce0',
              borderRadius: '14px',
              padding: '18px 20px',
            }}
          >
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '10px' }}>
              {isEs ? 'Lecturas y Guías Recomendadas (Algolia)' : 'Recommended Guides & Research (Algolia)'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
              {algoliaReads.map((item) => (
                <Link
                  key={item.objectID}
                  href={item.url || `/blog/${item.slug || item.objectID}`}
                  style={{
                    display: 'block',
                    padding: '12px',
                    borderRadius: '10px',
                    background: '#f8f9fa',
                    border: '1px solid #dadce0',
                    textDecoration: 'none',
                    color: '#202124',
                  }}
                >
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, lineHeight: 1.35, marginBottom: '4px' }}>
                    {item.title || item.name || item.objectID}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#5f6368' }}>
                    {item.category || (isEs ? 'Guía Clínica' : 'Clinical Guide')} →
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Step 2: Live B2C Demos */}
      <section style={{ marginBottom: '40px' }}>
        <h2 style={{ margin: '0 0 14px', fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
          {isEs ? '2. Explora Atlas en Vivo (Experiencias B2C)' : '2. Explore Atlas Live (B2C Experiences)'}
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '14px',
          }}
        >
          {b2cDemoCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '18px',
                  textDecoration: 'none',
                  color: 'inherit',
                  minHeight: '140px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        color: '#0f766e',
                        background: '#f0fdfa',
                        padding: '4px 8px',
                        borderRadius: '999px',
                      }}
                    >
                      {card.tag}
                    </span>
                    <Icon size={18} color="#475569" />
                  </div>
                  <h3 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                    {card.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.45, color: '#64748b' }}>
                    {card.desc}
                  </p>
                </div>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: '#0f172a',
                  }}
                >
                  {isEs ? 'Abrir experiencia' : 'Open experience'} <ArrowRight size={14} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Clinical Therapies Available via Certified Clinics: Peptides & Hormone Pellets */}
      <section style={{ marginBottom: '40px' }}>
        <h2 style={{ margin: '0 0 8px', fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
          {isEs
            ? 'Tratamientos Médicos Disponibles en Clínicas Certificadas'
            : 'Medical Therapies Available via Certified Clinics'}
        </h2>
        <p style={{ margin: '0 0 14px', fontSize: '0.9rem', color: '#475569' }}>
          {isEs
            ? 'Tras completar tus analíticas o genética y la valoración con un especialista Atlas, tu clínica puede prescribir protocolos personalizados:'
            : 'After completing your lab or genetic assessment and consulting an Atlas specialist, your clinic can prescribe personalized protocols:'}
        </p>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '14px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '14px',
              padding: '18px',
            }}
          >
            <span
              style={{
                display: 'inline-block',
                fontSize: '0.74rem',
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: '999px',
                background: '#e8f0fe',
                color: '#1967d2',
                marginBottom: '8px',
              }}
            >
              {isEs ? 'Viales y Plumas Dosificadoras' : 'Vials & Click-Dial Pens'}
            </span>
            <h3 style={{ margin: '0 0 6px', fontSize: '1.02rem', fontWeight: 700, color: '#0f172a' }}>
              {isEs ? 'Péptidos Clínicos de Precisión' : 'Precision Clinical Peptides'}
            </h3>
            <p style={{ margin: '0 0 12px', fontSize: '0.86rem', lineHeight: 1.5, color: '#475569' }}>
              {isEs
                ? 'Protocolos para recuperación tisular, metabolismo, sueño y longevidad. Recibirás tu pauta exacta y guía QR paso a paso en tu Portal Paciente.'
                : 'Protocols for tissue recovery, metabolism, sleep, and longevity. Receive exact dosing and private QR step-by-step guides in your Patient Portal.'}
            </p>
            <a href="#certified-clinics" style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f766e', textDecoration: 'none' }}>
              {isEs ? 'Solicitar valoración médica →' : 'Request physician evaluation →'}
            </a>
          </div>

          <div
            style={{
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '14px',
              padding: '18px',
            }}
          >
            <span
              style={{
                display: 'inline-block',
                fontSize: '0.74rem',
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: '999px',
                background: '#e6f4ea',
                color: '#137333',
                marginBottom: '8px',
              }}
            >
              {isEs ? 'Liberación Sostenida 3–6 Meses' : '3–6 Month Sustained Release'}
            </span>
            <h3 style={{ margin: '0 0 6px', fontSize: '1.02rem', fontWeight: 700, color: '#0f172a' }}>
              {isEs ? 'Pellets Hormonales Bioidénticos (BHRT)' : 'Bioidentical Hormone Pellets (BHRT)'}
            </h3>
            <p style={{ margin: '0 0 12px', fontSize: '0.86rem', lineHeight: 1.5, color: '#475569' }}>
              {isEs
                ? 'Micro-implantes subcutáneos ajustados a tu perfil hormonal previo (Bloodo DBS o analítica), colocados en clínica para estabilidad continua sin tomas diarias.'
                : 'Subcutaneous micro-implants calibrated from your prior hormone labs (Bloodo DBS), placed in-clinic for steady balance without daily dosing.'}
            </p>
            <a href="#certified-clinics" style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f766e', textDecoration: 'none' }}>
              {isEs ? 'Conectar con clínica BHRT →' : 'Connect with BHRT clinic →'}
            </a>
          </div>
        </div>
      </section>

      {/* Step 3: Certified Clinics + B2B Handoff Form */}
      <section
        id="certified-clinics"
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '18px',
          padding: '24px',
        }}
      >
        <div style={{ marginBottom: '18px' }}>
          <h2 style={{ margin: '0 0 6px', fontSize: '1.3rem', fontWeight: 800, color: '#0f172a' }}>
            {isEs
              ? '3. Clínicas Certificadas Atlas — Activa tu Protocolo'
              : '3. Atlas Certified Clinics — Activate Your Protocol'}
          </h2>
          <p style={{ margin: 0, fontSize: '0.92rem', color: '#475569' }}>
            {isEs
              ? 'Selecciona una clínica compatible con tu objetivo y envía tu solicitud. El equipo médico o estético recibirá tu triaje (y tu Sample ID si ya tienes informe).'
              : 'Select a clinic matched to your goal and submit your request. The medical or aesthetic team will receive your triage (and Sample ID if available).'}
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: '20px',
            alignItems: 'start',
          }}
        >
          {/* Clinics List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {loadingClinics && (
              <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748b' }}>
                {isEs ? 'Cargando clínicas certificadas...' : 'Loading certified clinics...'}
              </p>
            )}
            {clinics.map((clinic) => {
              const isSelected = selectedClinic?.slug === clinic.slug;
              return (
                <button
                  key={clinic.slug}
                  type="button"
                  onClick={() => setSelectedClinicSlug(clinic.slug)}
                  style={{
                    textAlign: 'left',
                    width: '100%',
                    minHeight: '44px',
                    padding: '16px',
                    borderRadius: '14px',
                    border: isSelected ? '2px solid #0f766e' : '1px solid #cbd5e1',
                    background: isSelected ? '#f0fdfa' : '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '6px',
                    }}
                  >
                    <strong style={{ fontSize: '1rem', color: '#0f172a' }}>{clinic.clinicName}</strong>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: '999px',
                        background: isSelected ? '#0f766e' : '#e2e8f0',
                        color: isSelected ? '#ffffff' : '#334155',
                      }}
                    >
                      {isEs ? clinic.badgeEs : clinic.badgeEn}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '4px' }}>
                    {clinic.doctorName}
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '0.8rem',
                      color: '#64748b',
                    }}
                  >
                    <MapPin size={13} />
                    {clinic.city}, {clinic.country}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Referral Form */}
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '20px',
            }}
          >
            {submitResult ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#16a34a' }}>
                  <CheckCircle2 size={22} />
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                    {isEs ? 'Derivación Registrada' : 'Referral Submitted'}
                  </h3>
                </div>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#334155', lineHeight: 1.5 }}>
                  {isEs
                    ? `Tu solicitud (${submitResult.referralId}) ha sido enviada a ${selectedClinic?.clinicName || 'Atlas Certified Network'}. El equipo clínico se pondrá en contacto contigo.`
                    : `Your request (${submitResult.referralId}) has been routed to ${selectedClinic?.clinicName || 'Atlas Certified Network'}. The clinical team will reach out shortly.`}
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitResult(null)}
                  style={{
                    alignSelf: 'flex-start',
                    minHeight: '44px',
                    padding: '0 16px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#0f172a',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {isEs ? 'Enviar otra consulta' : 'Send another request'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitReferral} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a' }}>
                  {isEs ? 'Clínica seleccionada: ' : 'Selected clinic: '}
                  <span style={{ color: '#0f766e' }}>
                    {selectedClinic?.clinicName || (isEs ? 'Red Atlas' : 'Atlas Network')}
                  </span>
                </div>

                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder={isEs ? 'Nombre completo *' : 'Full name *'}
                  style={inputStyle}
                />

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isEs ? 'Correo electrónico *' : 'Email address *'}
                  style={inputStyle}
                />

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={isEs ? 'Teléfono / WhatsApp' : 'Phone / WhatsApp'}
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={isEs ? 'Ciudad' : 'City'}
                    style={inputStyle}
                  />
                </div>

                <input
                  type="text"
                  value={sampleId}
                  onChange={(e) => setSampleId(e.target.value)}
                  placeholder={
                    isEs
                      ? 'ID de muestra / Informe 24Genetics (opcional)'
                      : '24Genetics Sample / Report ID (optional)'
                  }
                  style={inputStyle}
                />

                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isEs
                      ? 'Cuéntanos brevemente tu objetivo o consulta clínica...'
                      : 'Briefly describe your goal or clinical question...'
                  }
                  style={{ ...inputStyle, minHeight: '84px', paddingTop: '10px', resize: 'vertical' }}
                />

                {submitError && (
                  <p style={{ margin: 0, fontSize: '0.84rem', color: '#dc2626', fontWeight: 600 }}>
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    minHeight: '46px',
                    borderRadius: '10px',
                    border: 'none',
                    background: submitting ? '#94a3b8' : '#0f172a',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.94rem',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                  }}
                >
                  <Send size={15} />
                  {submitting
                    ? isEs
                      ? 'Enviando solicitud...'
                      : 'Submitting request...'
                    : isEs
                    ? 'Solicitar Activación en Clínica'
                    : 'Request Clinic Activation'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

const inputStyle = {
  width: '100%',
  minHeight: '44px',
  padding: '0 12px',
  borderRadius: '10px',
  border: '1px solid #cbd5e1',
  background: '#ffffff',
  color: '#0f172a',
  fontSize: '0.9rem',
  boxSizing: 'border-box',
};
