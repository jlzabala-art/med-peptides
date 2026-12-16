'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { Mail, Building2, Stethoscope, Sparkles, ArrowRight, CheckCircle2 } from '@/lib/icons';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import ContextualPublicFooter from '@/components/shared/ContextualPublicFooter';
import PageHeader from '@/components/ui/PageHeader';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';
import { canonicalFormResolver } from '@/schemas/firestoreConverters';

const contactFormSchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().email(),
  organization: z.string().optional().default(''),
  message: z.string().trim().min(1),
});

export default function ContactPageClient() {
  const [lang, setLang] = useSyncedLanguage();
  const isEs = lang === 'es';
  const searchParams = useSearchParams();
  const initialType = (searchParams?.get('type') || 'clinic').toLowerCase();
  const [inquiryType, setInquiryType] = useState(
    ['supplier', 'clinic', 'patient'].includes(initialType) ? initialType : 'clinic'
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const { register, handleSubmit: rhfHandleSubmit } = useForm({
    resolver: canonicalFormResolver(contactFormSchema),
    defaultValues: {
      name: '',
      email: '',
      organization: '',
      message: '',
    },
  });

  const onValidSubmit = async (values) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: inquiryType,
          name: values.name,
          email: values.email,
          organization: values.organization || '',
          message: values.message,
          source: 'contact_page',
        }),
      });
      if (!res.ok) throw new Error('Request failed');
      setSubmitted(true);
      toast.success(isEs ? 'Solicitud enviada correctamente.' : 'Inquiry sent successfully.');
    } catch {
      toast.error(
        isEs
          ? 'No pudimos registrar tu solicitud automáticamente. Escríbenos a info@atlashealth-services.com.'
          : 'Could not submit automatically. Please email info@atlashealth-services.com.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const onInvalidSubmit = () => {
    toast.error(isEs ? 'Completa nombre, email y mensaje.' : 'Please complete name, email, and message.');
  };

  const tracks = [
    {
      id: 'clinic',
      icon: Stethoscope,
      label: isEs ? 'Clínicas y Médicos' : 'Clinics & Physicians',
    },
    {
      id: 'supplier',
      icon: Building2,
      label: isEs ? 'Suppliers y Farmacias' : 'Suppliers & Pharmacies',
    },
    {
      id: 'patient',
      icon: Sparkles,
      label: isEs ? 'Pacientes y Bienestar' : 'Patients & Wellness',
    },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8fafc' }}>
      <PublicUnifiedHeader
        lang={lang}
        onLangChange={setLang}
        hideCurrencySelector={true}
        breadcrumbs={[
          { label: isEs ? 'Inicio' : 'Home', href: '/' },
          { label: isEs ? 'Contacto' : 'Contact', href: '/contact' },
        ]}
      />

      <main style={{ flex: 1, maxWidth: '920px', width: '100%', margin: '0 auto', padding: '16px 16px 64px' }}>
        <PageHeader
          title={isEs ? 'Contactar con Atlas Health Services' : 'Contact Atlas Health Services'}
          subtitle={
            isEs
              ? 'Onboarding clínico, alianzas con proveedores y farmacias GMP, o soporte de bienestar.'
              : 'Clinical onboarding, GMP supplier & pharmacy partnerships, or wellness support.'
          }
          actions={
            <Link href="/compounding" className="gcp-btn-secondary" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span>{isEs ? 'Ir a Compounding' : 'Open Compounding'}</span>
              <ArrowRight size={14} />
            </Link>
          }
        />

        <div
          style={{
            marginTop: '16px',
            background: '#ffffff',
            border: '1px solid #dadce0',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 2px rgba(60, 64, 67, 0.08)',
          }}
        >
          {submitted ? (
            <div style={{ textAlign: 'center', padding: '24px 12px' }}>
              <CheckCircle2 size={36} color="#16a34a" style={{ marginBottom: '10px' }} />
              <h2 style={{ margin: '0 0 8px', fontSize: '1.15rem', color: '#202124' }}>
                {isEs ? 'Mensaje recibido' : 'Inquiry Received'}
              </h2>
              <p style={{ margin: '0 0 18px', fontSize: '0.88rem', color: '#5f6368' }}>
                {isEs
                  ? 'Nuestro equipo revisará tu solicitud y te responderá por correo electrónico.'
                  : 'Our team will review your request and follow up by email.'}
              </p>
              <button type="button" className="gcp-btn-primary" onClick={() => setSubmitted(false)}>
                {isEs ? 'Enviar otra consulta' : 'Send another inquiry'}
              </button>
            </div>
          ) : (
            <form onSubmit={rhfHandleSubmit(onValidSubmit, onInvalidSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {tracks.map((t) => {
                  const Icon = t.icon;
                  const active = inquiryType === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setInquiryType(t.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        minHeight: '44px',
                        padding: '0 14px',
                        borderRadius: '8px',
                        border: active ? '1px solid #1a73e8' : '1px solid #dadce0',
                        background: active ? '#e8f0fe' : '#ffffff',
                        color: active ? '#1967d2' : '#3c4043',
                        fontWeight: active ? 700 : 500,
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                      }}
                    >
                      <Icon size={15} />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.8rem', fontWeight: 600, color: '#3c4043' }}>
                  <span>{isEs ? 'Nombre completo *' : 'Full name *'}</span>
                  <input
                    type="text"
                    {...register('name')}
                    placeholder={isEs ? 'Dr. / Nombre' : 'Dr. / Full Name'}
                    style={{ minHeight: '42px', padding: '0 12px', borderRadius: '8px', border: '1px solid #dadce0', fontSize: '0.88rem' }}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.8rem', fontWeight: 600, color: '#3c4043' }}>
                  <span>{isEs ? 'Correo electrónico *' : 'Email address *'}</span>
                  <input
                    type="email"
                    {...register('email')}
                    placeholder="name@organization.com"
                    style={{ minHeight: '42px', padding: '0 12px', borderRadius: '8px', border: '1px solid #dadce0', fontSize: '0.88rem' }}
                  />
                </label>
              </div>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.8rem', fontWeight: 600, color: '#3c4043' }}>
                <span>{isEs ? 'Clínica / Empresa (opcional)' : 'Clinic / Organization (optional)'}</span>
                <input
                  type="text"
                  {...register('organization')}
                  placeholder={isEs ? 'Nombre de clínica, farmacia o proveedor' : 'Clinic, pharmacy, or supplier name'}
                  style={{ minHeight: '42px', padding: '0 12px', borderRadius: '8px', border: '1px solid #dadce0', fontSize: '0.88rem' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.8rem', fontWeight: 600, color: '#3c4043' }}>
                <span>{isEs ? 'Mensaje *' : 'Message *'}</span>
                <textarea
                  rows={4}
                  {...register('message')}
                  placeholder={isEs ? 'Cuéntanos en qué podemos ayudarte...' : 'Tell us how we can help...'}
                  style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #dadce0', fontSize: '0.88rem', resize: 'vertical' }}
                />
              </label>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', paddingTop: '6px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#5f6368' }}>
                  <Mail size={14} />
                  info@atlashealth-services.com
                </span>
                <button type="submit" disabled={submitting} className="gcp-btn-primary" style={{ minHeight: '44px' }}>
                  {submitting ? (isEs ? 'Enviando...' : 'Sending...') : (isEs ? 'Enviar solicitud' : 'Submit inquiry')}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      <ContextualPublicFooter lang={lang} />
    </div>
  );
}
