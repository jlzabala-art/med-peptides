import React from 'react';
import { ArrowUpRight, ArrowDownRight } from '@/lib/icons';

export default function MetricCard({
  title,
  value,
  subtitle,
  badge,
  icon: Icon,
  color = 'var(--primary)',
  alert = false,
  loading = false,
  trend, // 'up', 'down', or undefined
  trendValue, // text next to trend arrow
  onClick,
  compact = false,
  className = ''
}) {
  const [isHovered, setIsHovered] = React.useState(false);

  if (compact) {
    return (
      <div
        className={`metric-card metric-card--compact ${className} ${onClick ? 'cursor-pointer hover:shadow-sm' : ''}`}
        onClick={onClick}
        style={{
          backgroundColor: 'var(--surface, #ffffff)',
          borderRadius: '8px',
          border: `1px solid ${isHovered && onClick ? 'var(--primary, #1a73e8)' : 'var(--border, #dadce0)'}`,
          padding: '8px 11px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '3px',
          minWidth: 0,
          boxSizing: 'border-box',
          position: 'relative',
          transition: 'all 0.15s ease',
          ...(onClick ? { cursor: 'pointer' } : {}),
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0, flex: 1 }}>
            {Icon && (
              <Icon size={13} style={{ color: color || '#5f6368', flexShrink: 0 }} />
            )}
            <span
              style={{
                fontSize: '0.66rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: '#5f6368',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              title={title}
            >
              {title}
            </span>
          </div>
          {badge && (
            <span style={{ fontSize: '0.64rem', fontWeight: 700, color: color || '#1a73e8', whiteSpace: 'nowrap' }}>
              {badge}
            </span>
          )}
        </div>
        {loading ? (
          <div className="skeleton" style={{ height: '20px', width: '65%', borderRadius: '4px' }} />
        ) : (
          <div
            style={{
              fontSize: '1.02rem',
              fontWeight: 800,
              color: '#0f172a',
              lineHeight: 1.25,
              letterSpacing: '-0.01em',
              wordBreak: 'break-word',
            }}
          >
            {value}
          </div>
        )}
        {subtitle && (
          <div
            style={{
              fontSize: '0.68rem',
              color: '#64748b',
              fontWeight: 500,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
            title={typeof subtitle === 'string' ? subtitle : undefined}
          >
            {subtitle}
          </div>
        )}
      </div>
    );
  }

  return (
    <div 
      className={`metric-card ${className} ${onClick ? 'cursor-pointer hover:shadow-md' : ''}`}
      onClick={onClick}
      style={{
        backgroundColor: 'var(--surface)',
        borderRadius: '12px',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: isHovered && onClick ? 'var(--primary, #0f172a)' : 'var(--border)',
        padding: '1rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: '0.75rem',
        minWidth: 0,
        boxSizing: 'border-box',
        position: 'relative',
        transition: 'all 0.2s ease',
        /* minHeight is set via CSS: 130px on desktop, 82px on mobile (responsive-admin.css override) */
        ...(onClick ? { cursor: 'pointer' } : {}),
        ...(isHovered && onClick ? { transform: 'translateY(-2px)', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' } : {})
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {alert && (
        <div 
          title="Attention required"
          style={{ 
            position: 'absolute', 
            top: '10px', 
            right: '10px', 
            width: '10px', 
            height: '10px', 
            borderRadius: '50%', 
            backgroundColor: 'var(--color-danger, #dc2626)', 
            boxShadow: '0 0 0 2px #ffffff, 0 0 6px rgba(220, 38, 38, 0.4)',
            zIndex: 2 
          }} 
        />
      )}
      
      {/* Top Row: Icon + Trend */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
        {Icon ? (
          <div 
            className="metric-card-icon-wrapper"
            style={{ 
              position: 'relative', 
              width: '38px', 
              height: '38px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              color: '#1e293b',
              overflow: 'hidden'
            }}
          >
            <Icon size={18} style={{ flexShrink: 0, zIndex: 1 }} />
          </div>
        ) : <div />}

        {/* Trend Arrow */}
        {trend && (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '4px',
            color: trend === 'up' ? 'var(--color-success, #16a34a)' : 'var(--color-danger, #dc2626)',
            fontSize: '0.8rem',
            fontWeight: 600,
            padding: '4px 8px',
            borderRadius: '16px',
            backgroundColor: trend === 'up' ? 'rgba(22, 163, 74, 0.1)' : 'rgba(220, 38, 38, 0.1)'
          }}>
            <span>{trendValue}</span>
            {trend === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          </div>
        )}
      </div>

      {/* Bottom Row: Content */}
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', minWidth: 0, marginTop: 'auto' }}>
        {loading ? (
          <>
            <div className="skeleton" style={{ height: '32px', width: '60%', marginBottom: '8px', borderRadius: '4px' }} />
            <div className="skeleton" style={{ height: '16px', width: '80%', marginBottom: '4px', borderRadius: '4px' }} />
            {subtitle && <div className="skeleton" style={{ height: '14px', width: '90%', borderRadius: '4px' }} />}
          </>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '0.5rem', width: '100%' }}>
              <div style={{ 
                fontSize: '1.5rem', 
                fontWeight: 700, 
                color: 'var(--text-main)', 
                lineHeight: 1.2,
                letterSpacing: '-0.02em'
              }}>
                {value}
              </div>
              {badge && (
                <div style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(var(--color-primary-rgb, 0, 54, 102), 0.08)',
                  color: color || 'var(--color-primary, #003666)',
                  border: '1px solid rgba(0, 54, 102, 0.12)',
                  whiteSpace: 'nowrap',
                  letterSpacing: '0.01em'
                }}>
                  {badge}
                </div>
              )}
            </div>
            
            <div style={{
              fontSize: '0.88rem',
              color: 'var(--text-main)',
              fontWeight: 600,
              marginTop: '4px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              {title}
            </div>
            
            {subtitle && (
              <div style={{
                fontSize: '0.75rem',
                color: 'var(--text-secondary)',
                fontWeight: 500,
                marginTop: '4px',
                lineHeight: 1.4,
                // Removed whiteSpace: nowrap to allow wrapping naturally
              }}>
                {subtitle}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
