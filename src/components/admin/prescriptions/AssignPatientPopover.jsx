"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { UserPlus, Search, X, Check, Loader2, Link2 } from '@/lib/icons';
import { fetchJson } from '@/lib/http/fetchJson';
import notifier from '@/services/NotificationService';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';

export default function AssignPatientPopover({ rx, onClose, onAssigned }) {
  const { lang } = useSyncedLanguage();
  const isEs = lang === 'es';

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [suggested, setSuggested] = useState([]);
  const [patients, setPatients] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newForm, setNewForm] = useState({
    patientName: rx?.patientName || rx?.patient?.name || '',
    email: rx?.patientEmail || '',
    phone: rx?.patientPhone || '',
  });

  useEffect(() => {
    if (!rx) return;
    setNewForm({
      patientName: rx?.patientName || rx?.patient?.name || '',
      email: rx?.patientEmail || '',
      phone: rx?.patientPhone || '',
    });
  }, [rx]);

  useEffect(() => {
    if (!rx) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('q', query.trim());
        const suggestedName = rx.patientName || rx.patient?.name || '';
        if (suggestedName) params.set('suggestedName', suggestedName);
        const data = await fetchJson(`/api/prescriptions/assign-patient?${params.toString()}`, {
          cache: 'no-store',
        });
        if (!active) return;
        setSuggested(Array.isArray(data.suggested) ? data.suggested : []);
        setPatients(Array.isArray(data.patients) ? data.patients : []);
      } catch (err) {
        if (active) notifier.error(err.message || (isEs ? 'Error buscando pacientes' : 'Failed to load patients'));
      } finally {
        if (active) setLoading(false);
      }
    }, query ? 220 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [rx, query, isEs]);

  const rxCode = useMemo(
    () => rx?.code || rx?.rxCode || rx?.prescriptionNumber || rx?.id || '',
    [rx]
  );

  if (!rx) return null;

  const handleLinkExisting = async (candidate) => {
    if (!candidate?.id || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetchJson('/api/prescriptions/assign-patient', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prescriptionId: rx.id,
          patientId: candidate.id,
          patientName: candidate.name,
        }),
      });
      notifier.success(
        isEs
          ? `Paciente "${res.patientName}" vinculado a ${rxCode}`
          : `Linked "${res.patientName}" to ${rxCode}`
      );
      onAssigned?.(res);
      onClose?.();
    } catch (err) {
      notifier.error(err.message || (isEs ? 'No se pudo asignar el paciente' : 'Failed to assign patient'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAndLink = async (e) => {
    e.preventDefault();
    if (!newForm.patientName.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetchJson('/api/prescriptions/assign-patient', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prescriptionId: rx.id,
          createNew: true,
          patientName: newForm.patientName.trim(),
          email: newForm.email.trim() || undefined,
          phone: newForm.phone.trim() || undefined,
          doctorId: rx.doctorId,
          doctorName: rx.doctorName,
          clinicName: rx.clinicName,
        }),
      });
      notifier.success(
        isEs
          ? `Ficha creada y vinculada: "${res.patientName}"`
          : `Created & linked patient "${res.patientName}"`
      );
      onAssigned?.(res);
      onClose?.();
    } catch (err) {
      notifier.error(err.message || (isEs ? 'Error creando ficha de paciente' : 'Failed to create patient'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEs ? 'Asignar paciente a prescripción' : 'Assign patient to prescription'}
      onClick={() => onClose?.()}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.45)',
        zIndex: 10040,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 480,
          background: '#fff',
          borderRadius: 12,
          border: '1px solid #dadce0',
          boxShadow: '0 20px 45px rgba(15, 23, 42, 0.22)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '88vh',
        }}
      >
        <div
          style={{
            padding: '14px 16px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#202124' }}>
              {isEs ? 'Asignar Paciente' : 'Assign Patient'}
            </div>
            <div style={{ fontSize: '0.76rem', color: '#5f6368', marginTop: 2 }}>
              {rxCode} · {rx.patientName || (isEs ? 'Sin paciente' : 'Unassigned')}
            </div>
          </div>
          <button
            type="button"
            className="gcp-btn-secondary"
            onClick={() => onClose?.()}
            aria-label={isEs ? 'Cerrar' : 'Close'}
            style={{ padding: 6, minHeight: 32 }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {suggested.length > 0 && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? 'Coincidencia sugerida' : 'Suggested Match'}
              </div>
              {suggested.map((s) => (
                <div
                  key={s.id}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>{s.name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                      {s.clinicName || s.email || s.id}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="gcp-btn-primary"
                    disabled={submitting}
                    onClick={() => handleLinkExisting(s)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minHeight: 32, padding: '4px 12px', flexShrink: 0 }}
                  >
                    <Link2 size={13} />
                    <span>{isEs ? 'Vincular' : 'Link'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: '#5f6368' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isEs ? 'Buscar paciente por nombre, email o ID…' : 'Search patient by name, email, or ID…'}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '8px 10px 8px 32px',
                minHeight: 36,
                borderRadius: 8,
                border: '1px solid #dadce0',
                fontSize: '0.84rem',
              }}
            />
          </div>

          <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, maxHeight: 210, overflowY: 'auto' }}>
            {loading ? (
              <div style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: '0.82rem', color: '#5f6368' }}>
                <Loader2 size={14} className="spin" />
                <span>{isEs ? 'Buscando…' : 'Searching…'}</span>
              </div>
            ) : patients.length === 0 ? (
              <div style={{ padding: 14, textAlign: 'center', fontSize: '0.8rem', color: '#5f6368' }}>
                {isEs ? 'No se encontraron pacientes.' : 'No matching patients found.'}
              </div>
            ) : (
              patients.map((p) => (
                <div
                  key={`${p.collection}-${p.id}`}
                  style={{
                    padding: '8px 12px',
                    borderBottom: '1px solid #f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#202124' }}>{p.name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#5f6368' }}>
                      {[p.clinicName, p.email, p.id].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="gcp-btn-secondary"
                    disabled={submitting}
                    onClick={() => handleLinkExisting(p)}
                    style={{ minHeight: 30, padding: '4px 10px', fontSize: '0.76rem', flexShrink: 0 }}
                  >
                    {isEs ? 'Vincular' : 'Link'}
                  </button>
                </div>
              ))
            )}
          </div>

          {!showCreate ? (
            <button
              type="button"
              className="gcp-btn-secondary"
              onClick={() => setShowCreate(true)}
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%' }}
            >
              <UserPlus size={14} />
              <span>{isEs ? '+ Crear y Vincular Nuevo Paciente' : '+ Create & Link Patient'}</span>
            </button>
          ) : (
            <form
              onSubmit={handleCreateAndLink}
              style={{
                padding: 12,
                borderRadius: 8,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#202124' }}>
                {isEs ? 'Nueva ficha canónica de paciente' : 'New canonical patient record'}
              </div>
              <input
                type="text"
                required
                value={newForm.patientName}
                onChange={(e) => setNewForm((f) => ({ ...f, patientName: e.target.value }))}
                placeholder={isEs ? 'Nombre completo *' : 'Full name *'}
                style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: 6, border: '1px solid #dadce0', fontSize: '0.82rem' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input
                  type="email"
                  value={newForm.email}
                  onChange={(e) => setNewForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder={isEs ? 'Email (opcional)' : 'Email (optional)'}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: 6, border: '1px solid #dadce0', fontSize: '0.82rem' }}
                />
                <input
                  type="tel"
                  value={newForm.phone}
                  onChange={(e) => setNewForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder={isEs ? 'Teléfono (opcional)' : 'Phone (optional)'}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: 6, border: '1px solid #dadce0', fontSize: '0.82rem' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="gcp-btn-secondary" onClick={() => setShowCreate(false)}>
                  {isEs ? 'Cancelar' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="gcp-btn-primary"
                  disabled={submitting || !newForm.patientName.trim()}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Check size={14} />
                  <span>{submitting ? (isEs ? 'Guardando…' : 'Saving…') : (isEs ? 'Crear y Vincular' : 'Create & Link')}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
