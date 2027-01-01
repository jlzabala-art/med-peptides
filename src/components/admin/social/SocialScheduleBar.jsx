'use client';

import React, { useMemo } from 'react';

/**
 * SocialScheduleBar
 * ─────────────────────────────────────────────────────────────────────────────
 * Collapsible upcoming publication schedule bar (defaults to compact 1-line
 * "NEXT" summary, expands into a symmetrical 3×2 thumbnail grid).
 */
export default function SocialScheduleBar({
  posts = [],
  scheduleChannel = 'all',
  scheduleCollapsed = true,
  onChangeChannel,
  onToggleCollapsed,
  onSelectPost,
  resolvePreviewImage,
}) {
  const { allUpcoming, top6 } = useMemo(() => {
    const slots = [];
    for (const p of posts) {
      if (!p.linkedInShared && p.linkedInScheduledAt) {
        slots.push({
          id: `li-${p.id}`,
          postId: p.id,
          channel: 'LI',
          color: '#0a66c2',
          bg: '#eff6ff',
          when: p.linkedInScheduledAt,
          timeLabel: '09:00 CET',
          title: p.title,
          thumb: resolvePreviewImage(p),
        });
      }
      if (!p.instagramShared && p.instagramScheduledAt) {
        slots.push({
          id: `ig-${p.id}`,
          postId: p.id,
          channel: 'IG',
          color: '#be185d',
          bg: '#fdf2f8',
          when: p.instagramScheduledAt,
          timeLabel: '09:15 CET',
          title: p.title,
          thumb: p.instagramImageUrl || resolvePreviewImage(p),
        });
      }
      if (!p.facebookShared && p.facebookScheduledAt) {
        slots.push({
          id: `fb-${p.id}`,
          postId: p.id,
          channel: 'FB',
          color: '#1d4ed8',
          bg: '#eff6ff',
          when: p.facebookScheduledAt,
          timeLabel: '09:30 CET',
          title: p.title,
          thumb: p.facebookImageUrl || resolvePreviewImage(p),
        });
      }
    }
    const filtered = scheduleChannel === 'all'
      ? slots
      : slots.filter((u) => u.channel === scheduleChannel);
    filtered.sort((a, b) => new Date(a.when).getTime() - new Date(b.when).getTime());
    return { allUpcoming: slots, top6: filtered.slice(0, 6) };
  }, [posts, scheduleChannel, resolvePreviewImage]);

  if (!allUpcoming.length) return null;

  return (
    <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <strong style={{ fontSize: '0.78rem', color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {scheduleCollapsed ? 'Next' : `Upcoming Schedule (${top6.length})`}
          </strong>
          {scheduleCollapsed && top6.slice(0, 2).map((s) => (
            <span key={s.id} style={{ fontSize: '0.73rem', color: '#334155', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ fontSize: '0.62rem', fontWeight: 800, color: s.color, background: s.bg, padding: '1px 5px', borderRadius: 4 }}>{s.channel}</span>
              <span>{new Date(s.when).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })} · {s.timeLabel.replace(' CET', '')}</span>
            </span>
          ))}
          <div className="smx-segmented" role="radiogroup" aria-label="Schedule channel filter">
            {[
              { id: 'all', label: 'All' },
              { id: 'LI', label: 'LI' },
              { id: 'IG', label: 'IG' },
              { id: 'FB', label: 'FB' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={scheduleChannel === opt.id}
                className={scheduleChannel === opt.id ? 'is-active' : ''}
                onClick={() => onChangeChannel(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: '0.71rem', color: '#64748b' }}>LI Tue/Thu · IG Tue/Thu/Sat · FB Mon/Wed/Fri</span>
          <button
            type="button"
            onClick={onToggleCollapsed}
            style={{ border: '1px solid #dadce0', background: '#f8fafc', color: '#334155', borderRadius: 6, padding: '3px 9px', fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer' }}
          >
            {scheduleCollapsed ? `Show (${top6.length})` : 'Hide'}
          </button>
        </div>
      </div>
      {!scheduleCollapsed && (
        <div className="smx-schedule-grid">
          {top6.map((slot) => (
            <button
              key={slot.id}
              type="button"
              className="smx-schedule-card"
              onClick={() => onSelectPost(slot.title.slice(0, 28))}
            >
              {slot.thumb ? (
                <img
                  src={slot.thumb}
                  alt=""
                  loading="lazy"
                  style={{ width: 52, height: 34, objectFit: 'cover', borderRadius: 6, flexShrink: 0, border: '1px solid #e2e8f0' }}
                />
              ) : (
                <div style={{ width: 52, height: 34, borderRadius: 6, flexShrink: 0, background: '#f1f5f9', border: '1px dashed #cbd5e1' }} />
              )}
              <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.64rem', fontWeight: 800, color: slot.color, background: slot.bg, padding: '1px 6px', borderRadius: 999 }}>
                    {slot.channel}
                  </span>
                  <span style={{ fontSize: '0.69rem', fontWeight: 600, color: '#475569' }}>
                    {new Date(slot.when).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })} · {slot.timeLabel}
                  </span>
                </div>
                <span className="smx-schedule-title">{slot.title}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
