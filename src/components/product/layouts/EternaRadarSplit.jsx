'use client';

import React from 'react';
import { ETERNA_SCORE_BANDS } from '@/constants/eternaPlans';
import './EternaShowcases.css';

const LABEL_OFFSETS = [
  { anchor: 'middle', dy: -8, radius: 130 },
  { anchor: 'start', dy: 0, radius: 120 },
  { anchor: 'start', dy: 6, radius: 124 },
  { anchor: 'end', dy: 6, radius: 124 },
  { anchor: 'end', dy: 0, radius: 120 },
];

/**
 * EternaRadarSplit
 * ─────────────────────────────────────────────────────────────────────────────
 * Shared 5-axis interactive radar + unified selector strip + 2-column detail
 * panel used by both ProAge™ and GEN age / ProGen showcases.
 */
export default function EternaRadarSplit({
  isEs = false,
  items = [],
  radarItems = null,
  activeId,
  onSelect,
  accentColor = '#0d9488',
  accentFill = 'rgba(13, 148, 136, 0.22)',
  badgeTextColor = '#0f766e',
  badgeBg = '#f0fdfa',
  badgeBorder = '#99f6e4',
  tablistLabel,
  radarTitle,
  radarAriaLabel,
  pageBadge = 'PDF p.4',
  children,
}) {
  const orderedRadar = radarItems && radarItems.length === 5 ? radarItems : items;
  const cx = 210;
  const cy = 180;
  const maxR = 116;

  const pt = (i, v) => {
    const a = (-Math.PI / 2) + (i * 2 * Math.PI) / 5;
    const r = (v / 100) * maxR;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  const poly = (v) => orderedRadar.map((_, i) => pt(i, v).join(',')).join(' ');

  const zoneRings = [
    { value: 100, fill: 'rgba(13, 148, 136, 0.06)', stroke: '#cbd5e1', strokeWidth: 1 },
    { value: 70, fill: 'rgba(2, 132, 199, 0.05)', stroke: accentColor, strokeWidth: 1.25, dash: '4 3' },
    { value: 55, fill: 'rgba(245, 158, 11, 0.05)', stroke: '#e2e8f0', strokeWidth: 1 },
    { value: 40, fill: 'rgba(194, 65, 12, 0.06)', stroke: '#e2e8f0', strokeWidth: 1 },
  ];

  return (
    <>
      <div role="tablist" aria-label={tablistLabel} className="eterna-axis-strip">
        {items.map((item) => {
          const Icon = item.icon;
          const isSel = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSel}
              onClick={() => onSelect(item.id)}
              className="eterna-axis-btn"
              style={{
                border: isSel ? `1.5px solid ${item.color}` : '1px solid #e2e8f0',
                backgroundColor: isSel ? '#f0f9ff' : '#f8fafc',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.74rem', fontWeight: isSel ? 800 : 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                  <Icon size={13} color={item.color} />
                  {isEs ? item.shortEs : item.shortEn}
                </span>
                <strong style={{ fontSize: '0.76rem', color: item.color }}>{item.score}</strong>
              </div>
              <div style={{ height: '6px', borderRadius: '999px', backgroundColor: '#e2e8f0', overflow: 'hidden' }}>
                <div style={{ width: `${item.score}%`, height: '100%', backgroundColor: item.color, borderRadius: '999px' }} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="eterna-main-split">
        <div className="eterna-radar-panel">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <div>
              <strong style={{ display: 'block', fontSize: '0.88rem', color: '#003666' }}>{radarTitle}</strong>
              <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                {isEs ? 'Línea discontinua = objetivo Excelente (≥ 70)' : 'Dashed ring = Excellent target (≥ 70)'}
              </span>
            </div>
            <span style={{ fontSize: '0.66rem', fontWeight: 700, color: badgeTextColor, backgroundColor: badgeBg, border: `1px solid ${badgeBorder}`, borderRadius: '999px', padding: '2px 9px' }}>
              {pageBadge}
            </span>
          </div>

          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px 0' }}>
            <svg
              viewBox="0 0 420 356"
              style={{ width: '100%', maxWidth: '460px', height: 'auto', display: 'block', margin: '0 auto' }}
              role="img"
              aria-label={radarAriaLabel}
            >
              {zoneRings.map((z) => (
                <polygon
                  key={z.value}
                  points={poly(z.value)}
                  fill={z.fill}
                  stroke={z.stroke}
                  strokeWidth={z.strokeWidth}
                  strokeDasharray={z.dash || undefined}
                />
              ))}
              <polygon points={poly(20)} fill="none" stroke="#e2e8f0" strokeWidth="0.9" />
              <polygon points={poly(85)} fill="none" stroke="#e2e8f0" strokeWidth="0.9" />
              {orderedRadar.map((_, i) => {
                const [x, y] = pt(i, 100);
                return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#cbd5e1" strokeWidth="1" />;
              })}
              {[40, 70, 100].map((v) => {
                const [tx, ty] = pt(0, v);
                return (
                  <text
                    key={v}
                    x={tx + 6}
                    y={ty + 3}
                    fontSize="8.5"
                    fontWeight={v === 70 ? '700' : '600'}
                    fill={v === 70 ? badgeTextColor : '#64748b'}
                  >
                    {v}
                  </text>
                );
              })}
              <polygon
                points={orderedRadar.map((s, i) => pt(i, s.score).join(',')).join(' ')}
                fill={accentFill}
                stroke={accentColor}
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              {orderedRadar.map((s, i) => {
                if (s.id !== activeId) return null;
                const [dx, dy] = pt(i, s.score);
                return (
                  <line
                    key={`spoke-${s.id}`}
                    x1={cx}
                    y1={cy}
                    x2={dx}
                    y2={dy}
                    stroke={s.color}
                    strokeWidth="2.2"
                    strokeOpacity="0.55"
                  />
                );
              })}
              {orderedRadar.map((s, i) => {
                const [dx, dy] = pt(i, s.score);
                const cfg = LABEL_OFFSETS[i];
                const [lx, ly] = pt(i, cfg.radius);
                const isActive = s.id === activeId;
                return (
                  <g
                    key={s.id}
                    style={{ cursor: 'pointer', outline: 'none' }}
                    role="button"
                    tabIndex={0}
                    aria-label={`${isEs ? s.es : s.en}: ${s.score}/100`}
                    onClick={() => onSelect(s.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(s.id);
                      }
                    }}
                  >
                    {isActive && (
                      <circle cx={dx} cy={dy} r="12" fill={s.color} fillOpacity="0.18" />
                    )}
                    <circle
                      cx={dx}
                      cy={dy}
                      r={isActive ? '6.5' : '4.5'}
                      fill={isActive ? s.color : '#003666'}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      x={lx}
                      y={ly + cfg.dy - 5}
                      textAnchor={cfg.anchor}
                      fontSize="12"
                      fontWeight={isActive ? '800' : '700'}
                      fill={isActive ? s.color : '#0f172a'}
                    >
                      {isEs ? s.shortEs : s.shortEn}
                    </text>
                    <text
                      x={lx}
                      y={ly + cfg.dy + 10}
                      textAnchor={cfg.anchor}
                      fontSize="11"
                      fontWeight="800"
                      fill={isActive ? s.color : badgeTextColor}
                    >
                      {s.score}/100
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="eterna-band-grid">
            {ETERNA_SCORE_BANDS.map((b) => (
              <div
                key={b.key}
                style={{
                  backgroundColor: b.bg,
                  border: `1px solid ${b.border}`,
                  borderRadius: '6px',
                  padding: '5px 7px',
                  fontSize: '0.66rem',
                  color: b.color,
                  fontWeight: 700,
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                }}
              >
                <span>{isEs ? b.es : b.en}</span> <span style={{ opacity: 0.85 }}>({b.range})</span>
              </div>
            ))}
          </div>
        </div>

        <div role="tabpanel" className="eterna-detail-panel">
          {children}
        </div>
      </div>
    </>
  );
}
