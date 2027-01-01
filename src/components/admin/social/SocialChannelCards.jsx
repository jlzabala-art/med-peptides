'use client';

import React from 'react';
import { FileText, AlertTriangle } from 'lucide-react';
import FacebookSettingsPanel from './FacebookSettingsPanel';

/**
 * SocialChannelCards
 * ─────────────────────────────────────────────────────────────────────────────
 * Unified 4-card header strip for Articles KPI, LinkedIn, Instagram, and
 * Facebook Page status, plus a single mobile-friendly reconnect banner when
 * any channel token has expired or lacks publishing scope.
 */
export default function SocialChannelCards({
  loading,
  kpis = {},
  filterCounts = {},
  linkedInStatus = {},
  instagramStatus = {},
  igHandle = 'mediluxegulf',
  fbLiveStatus = null,
  chipClass = '',
  igChipClass = '',
  savingSettings = false,
  savingIgSettings = false,
  authLoading = false,
  showFbSettings = false,
  onSelectFilter,
  onToggleLinkedInAutopilot,
  onToggleInstagramAutopilot,
  onConnectLinkedIn,
  onOpenIgSetup,
  onToggleFbSettings,
  onFbSaved,
}) {
  const needsReconnect = [];
  if (linkedInStatus?.isExpired) {
    needsReconnect.push({
      id: 'li',
      label: 'LinkedIn',
      actionLabel: 'Reconnect LinkedIn',
      onClick: onConnectLinkedIn,
    });
  }
  if (instagramStatus?.isExpired) {
    needsReconnect.push({
      id: 'ig',
      label: `Instagram @${igHandle}`,
      actionLabel: 'Refresh IG Token',
      onClick: onOpenIgSetup,
    });
  }
  if (fbLiveStatus && !fbLiveStatus.hasManagePosts) {
    needsReconnect.push({
      id: 'fb',
      label: `Facebook · ${fbLiveStatus.pageName || 'Mediluxe'}`,
      actionLabel: fbLiveStatus.expired ? 'Refresh FB Token' : 'Facebook Settings',
      onClick: onToggleFbSettings,
    });
  }

  return (
    <>
      {needsReconnect.length > 0 && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            padding: '10px 14px',
            borderRadius: 10,
            backgroundColor: '#fffbeb',
            border: '1px solid #fde68a',
            color: '#92400e',
            fontSize: '0.78rem',
            marginBottom: 10,
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <AlertTriangle size={16} color="#d97706" style={{ flexShrink: 0 }} />
            <span>
              <strong>Action needed:</strong>{' '}
              {needsReconnect.map((n) => n.label).join(', ')} token requires refresh or publishing scope.
            </span>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {needsReconnect.map((item) => (
              <button
                key={item.id}
                type="button"
                className="gcp-btn-secondary"
                onClick={item.onClick}
                style={{ minHeight: 36, padding: '0 12px', fontSize: '0.75rem' }}
              >
                {item.actionLabel}
              </button>
            ))}
          </div>
        </div>
      )}

      <div
        className="smx-channels-bar"
        aria-label="Social channels and KPIs"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}
      >
        {/* Card 1: Total Articles KPI */}
        <button
          type="button"
          className="smx-channel-card"
          onClick={() => onSelectFilter('all', 'all')}
          style={{ textAlign: 'left', cursor: 'pointer', width: '100%' }}
        >
          <div className="smx-channel-head">
            <span className="smx-li-chip" style={{ border: 'none', padding: 0, minHeight: 'auto', background: 'transparent' }}>
              <FileText size={14} color="#003666" />
              <strong>Articles</strong>
            </span>
            <small>{loading ? '…' : `${kpis.publishedBlog ?? 0} live`}</small>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
            {loading ? '—' : kpis.total}
          </div>
          <div className="smx-channel-sub">
            {filterCounts.missing_channel ?? 0} missing a channel
          </div>
        </button>

        {/* Card 2: LinkedIn KPI + Auto Switch */}
        <div className="smx-channel-card">
          <div className="smx-channel-head">
            <span className={`smx-li-chip ${chipClass}`} style={{ border: 'none', padding: 0, minHeight: 'auto', background: 'transparent' }}>
              <span className="dot" />
              <strong>LinkedIn</strong>
            </span>
            <small>{linkedInStatus.connected && linkedInStatus.daysRemaining != null ? `${linkedInStatus.daysRemaining}d left` : linkedInStatus.isExpired ? 'Expired' : 'Offline'}</small>
          </div>
          <button
            type="button"
            onClick={() => onSelectFilter('linkedin', 'published')}
            style={{ border: 'none', background: 'transparent', padding: 0, textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'baseline', gap: 8 }}
          >
            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0a66c2', lineHeight: 1.1 }}>
              {loading ? '—' : (kpis.sharedLinkedIn ?? 0)}
            </span>
            <span className="smx-channel-sub">{kpis.readyInQueue ?? 0} queued</span>
          </button>
          <div className="smx-channel-foot">
            <button
              type="button"
              className="smx-switch"
              role="switch"
              aria-checked={linkedInStatus.autopilot}
              disabled={savingSettings}
              onClick={onToggleLinkedInAutopilot}
            >
              <span className="smx-switch-track" />
              Auto <small>{linkedInStatus.autopilot ? 'Tue/Thu' : 'paused'}</small>
            </button>
            {(!linkedInStatus.connected || linkedInStatus.isExpiringSoon) && (
              <button type="button" className="gcp-btn-secondary" disabled={authLoading} onClick={onConnectLinkedIn} style={{ minHeight: 32, padding: '0 10px', fontSize: '0.75rem' }}>
                {authLoading ? '…' : linkedInStatus.hasAccessToken ? 'Reconnect' : 'Connect'}
              </button>
            )}
          </div>
        </div>

        {/* Card 3: Instagram KPI + Auto Switch + Settings */}
        <div className="smx-channel-card">
          <div className="smx-channel-head">
            <span className={`smx-li-chip ${igChipClass}`} style={{ border: 'none', padding: 0, minHeight: 'auto', background: 'transparent' }}>
              <span className="dot" />
              <strong>Instagram @{igHandle}</strong>
            </span>
            <small>{instagramStatus.connected && instagramStatus.daysRemaining != null ? `${instagramStatus.daysRemaining}d left` : instagramStatus.isExpired ? 'Expired' : 'Offline'}</small>
          </div>
          <button
            type="button"
            onClick={() => onSelectFilter('instagram', 'published')}
            style={{ border: 'none', background: 'transparent', padding: 0, textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'baseline', gap: 8 }}
          >
            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#be185d', lineHeight: 1.1 }}>
              {loading ? '—' : (kpis.sharedInstagram ?? 0)}
            </span>
            <span className="smx-channel-sub">{kpis.readyInstagramQueue ?? 0} ready · 4:5</span>
          </button>
          <div className="smx-channel-foot">
            <button
              type="button"
              className="smx-switch"
              role="switch"
              aria-checked={instagramStatus.autopilot}
              disabled={savingIgSettings}
              onClick={onToggleInstagramAutopilot}
            >
              <span className="smx-switch-track" />
              Auto <small>{instagramStatus.autopilot ? 'Tue/Thu/Sat' : 'paused'}</small>
            </button>
            <button type="button" className="gcp-btn-secondary" onClick={onOpenIgSetup} style={{ padding: '0 10px', fontSize: '0.74rem' }}>
              {instagramStatus.connected ? 'Settings' : 'Connect'}
            </button>
          </div>
        </div>

        {/* Card 4: Facebook KPI + Accurate Amber/Green Dot + Settings */}
        <div className="smx-channel-card">
          <div className="smx-channel-head">
            <span className={`smx-li-chip ${fbLiveStatus?.hasManagePosts ? 'is-connected' : 'is-warn'}`} style={{ border: 'none', padding: 0, minHeight: 'auto', background: 'transparent' }}>
              <span className="dot" />
              <strong>Facebook · {fbLiveStatus?.pageName || 'Mediluxe'}</strong>
            </span>
            <small>{fbLiveStatus?.hasManagePosts ? (fbLiveStatus?.isPermanentPageToken ? 'Permanent' : 'Ready') : (fbLiveStatus?.expired ? 'Expired' : fbLiveStatus?.hasSeparateToken ? 'Missing scope' : 'Shared')}</small>
          </div>
          <button
            type="button"
            onClick={() => onSelectFilter('facebook', 'all')}
            style={{ border: 'none', background: 'transparent', padding: 0, textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'baseline', gap: 8 }}
          >
            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1d4ed8', lineHeight: 1.1 }}>
              {loading ? '—' : (filterCounts.fb_shared ?? 0)}
            </span>
            <span className="smx-channel-sub">Page {fbLiveStatus?.pageId || '110754161447905'}</span>
          </button>
          <div className="smx-channel-foot">
            <span style={{ fontSize: '0.72rem', fontWeight: 600, color: fbLiveStatus?.hasManagePosts ? '#15803d' : '#b45309' }}>
              {fbLiveStatus?.hasManagePosts ? 'API ready' : (fbLiveStatus?.expired ? 'Token expired' : 'Needs pages_manage_posts')}
            </span>
            <button type="button" className="gcp-btn-secondary" onClick={onToggleFbSettings} style={{ padding: '0 12px', fontSize: '0.74rem' }}>
              Settings
            </button>
          </div>
        </div>
      </div>

      {showFbSettings && (
        <div style={{ marginTop: '10px' }}>
          <FacebookSettingsPanel
            onClose={onToggleFbSettings}
            onSaved={onFbSaved}
          />
        </div>
      )}
    </>
  );
}
