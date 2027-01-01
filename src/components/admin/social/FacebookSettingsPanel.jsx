'use client';

import React, { useEffect, useState } from 'react';
import { X, Loader2 } from '@/lib/icons';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { socialMediaRepository } from '@/repositories/socialMediaRepository';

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
        const { ok, data: json } = await socialMediaRepository.getFacebookStatus();
        if (active && ok && json?.ok) {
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
      const { ok, data: json } = await socialMediaRepository.saveFacebookSettings({
        pageId: pageId.trim(),
        pageName: pageName.trim() || 'Mediluxe',
        accessToken: accessToken.trim(),
      });
      if (!ok || !json?.ok) {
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

      <div className="smx-ig-form-grid">
        <label className="smx-ig-field">
          Facebook Page ID
          <input
            type="text"
            inputMode="numeric"
            value={pageId}
            onChange={(e) => setPageId(e.target.value)}
            placeholder="110754161447905"
          />
        </label>
        <label className="smx-ig-field">
          Facebook Access Token
          <input
            type="password"
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
            placeholder="EAAG..."
          />
        </label>
        <label className="smx-ig-field">
          Page Name
          <input
            type="text"
            value={pageName}
            onChange={(e) => setPageName(e.target.value)}
            placeholder="Mediluxe"
          />
        </label>
      </div>

      <div className="smx-fb-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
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
