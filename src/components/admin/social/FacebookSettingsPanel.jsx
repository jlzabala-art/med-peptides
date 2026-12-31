'use client';

import React, { useEffect, useState } from 'react';
import { X, Loader2 } from '@/lib/icons';
import { auth } from '@/firebase';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';

/**
 * Independent Facebook Page settings panel (`settings/facebook`).
 * Never modifies `settings/instagram`.
 */
export default function FacebookSettingsPanel({ onClose, onSaved }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageId, setPageId] = useState('110754161447905');
  const [pageName, setPageName] = useState('Mediluxe');
  const [accessToken, setAccessToken] = useState('');
  const [status, setStatus] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await auth?.currentUser?.getIdToken?.();
        const res = await fetch('/api/admin/social-media/facebook-settings', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: 'no-store',
        });
        const json = await res.json();
        if (active && json?.ok) {
          setStatus(json);
          setPageId(json.pageId || '110754161447905');
          setPageName(json.pageName || 'Mediluxe');
        }
      } catch {
        // Non-blocking
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const handleSave = async () => {
    if (!accessToken.trim()) {
      toast.error('Paste a Facebook Access Token first');
      return;
    }
    setSaving(true);
    try {
      const token = await auth?.currentUser?.getIdToken?.();
      const res = await fetch('/api/admin/social-media/facebook-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          pageId: pageId.trim(),
          pageName: pageName.trim() || 'Mediluxe',
          accessToken: accessToken.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        toast.error(json?.error || 'Could not save Facebook settings');
        return;
      }
      setStatus(json);
      setAccessToken('');
      toast.success(
        json.hasManagePosts
          ? `Facebook · ${json.pageName} connected with pages_manage_posts`
          : `Saved ${json.pageName}, but pages_manage_posts permission is still missing`
      );
      onSaved?.(json);
    } catch (err) {
      toast.error(err?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #cbd5e1',
        borderRadius: '12px',
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
        <div>
          <strong style={{ fontSize: '0.92rem', color: '#0f172a' }}>
            Facebook Page Connection (Independent from Instagram)
          </strong>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
            Stored separately in <code>settings/facebook</code>. Saving here never modifies <code>settings/instagram</code>.
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Facebook settings"
          style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b', padding: '4px' }}
        >
          <X size={16} />
        </button>
      </div>

      {loading ? (
        <div style={{ fontSize: '0.78rem', color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <Loader2 size={14} className="spin" /> Checking current Meta permissions...
        </div>
      ) : (
        status && (
          <div
            style={{
              fontSize: '0.75rem',
              padding: '8px 10px',
              borderRadius: '8px',
              backgroundColor: status.hasManagePosts ? '#f0fdf4' : '#fffbeb',
              border: `1px solid ${status.hasManagePosts ? '#bbf7d0' : '#fde68a'}`,
              color: status.hasManagePosts ? '#166534' : '#92400e',
            }}
          >
            {status.hasManagePosts
              ? `✓ Active token has pages_manage_posts (${status.hasSeparateToken ? 'separate Facebook token' : 'shared Instagram token'}).`
              : `⚠ Missing pages_manage_posts permission. Granted: ${(status.permissions || []).join(', ') || 'none'}.`}
          </div>
        )
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.74rem', fontWeight: 600, color: '#334155' }}>
          Facebook Page ID
          <input
            type="text"
            value={pageId}
            onChange={(e) => setPageId(e.target.value)}
            placeholder="110754161447905"
            style={{ height: '36px', padding: '0 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
          />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.74rem', fontWeight: 600, color: '#334155' }}>
          Facebook Access Token
          <input
            type="password"
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
            placeholder="EAAG..."
            style={{ height: '36px', padding: '0 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
          />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.74rem', fontWeight: 600, color: '#334155' }}>
          Page Name
          <input
            type="text"
            value={pageName}
            onChange={(e) => setPageName(e.target.value)}
            placeholder="Mediluxe"
            style={{ height: '36px', padding: '0 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
          />
        </label>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
        <button type="button" className="gcp-btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="gcp-btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Verifying...' : `Verify & Save ${pageName || 'Facebook'}`}
        </button>
      </div>
    </div>
  );
}
