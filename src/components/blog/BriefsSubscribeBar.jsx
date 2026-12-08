'use client';

import React, { useState } from 'react';
import { Mail, Check } from '@/lib/icons';
import { fetchJson } from '@/lib/http/fetchJson';

/**
 * BriefsSubscribeBar — Discreet 1-line NEJM Journal Watch style subscription bar.
 */
export default function BriefsSubscribeBar({ isEs = false, source = 'clinical-journal' }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | done | error
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || status === 'sending') return;
    setStatus('sending');
    setErrorMsg('');
    try {
      await fetchJson('/api/public/journal-subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), lang: isEs ? 'es' : 'en', source }),
      });
      setStatus('done');
      setEmail('');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message || (isEs ? 'Email no válido' : 'Invalid email'));
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
        padding: '10px 14px',
        borderRadius: 10,
        background: '#ffffff',
        border: '1px solid #e2e8f0',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: '#334155' }}>
        <Mail size={15} color="#1a73e8" style={{ flexShrink: 0 }} />
        <span>
          <strong>{isEs ? 'Atlas Blog Digest' : 'Atlas Blog Digest'}</strong> ·{' '}
          {isEs ? 'Recibe nuevos artículos de longevidad y ciencia cada martes y jueves.' : 'Receive new longevity & science articles every Tuesday & Thursday.'}
        </span>
      </div>

      {status === 'done' ? (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.78rem', fontWeight: 700, color: '#16a34a' }}>
          <Check size={14} /> {isEs ? 'Suscripción confirmada' : 'Subscribed'}
        </span>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={isEs ? 'tu@email.com' : 'you@example.com'}
            aria-label={isEs ? 'Correo electrónico' : 'Email address'}
            style={{
              height: 32,
              padding: '0 10px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              fontSize: '0.78rem',
              minWidth: 190,
            }}
          />
          <button
            type="submit"
            disabled={status === 'sending'}
            className="gcp-btn-secondary"
            style={{ minHeight: 32, padding: '4px 12px', fontSize: '0.76rem' }}
          >
            {status === 'sending' ? '…' : isEs ? 'Suscribirse' : 'Subscribe'}
          </button>
          {status === 'error' && <span style={{ fontSize: '0.74rem', color: '#dc2626' }}>{errorMsg}</span>}
        </form>
      )}
    </div>
  );
}
