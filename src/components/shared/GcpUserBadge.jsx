"use client";

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  User,
  ShieldCheck,
  LayoutDashboard,
  Sliders,
  LogOut,
  LogIn,
  ChevronDown,
  Building2,
  Box,
  FileText,
  Globe
} from 'lucide-react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { useAuth } from '@/context/AuthContext';
import { triggerHaptic } from '@/utils/haptics';

/**
 * GcpUserBadge
 * ─────────────────────────────────────────────────────────────────────────────
 * Google Cloud Console UX Standard User Profile Capsule & Quick Logout.
 * Unified component for public-facing headers (Pricing, Monographs, Doctor Portal, B2B Payables).
 *
 * Props:
 * - variant: 'dark' (Navy #002b4d, default) | 'light' (White #ffffff)
 * - lang: 'en' | 'es' (default: 'en')
 * - loginRedirect: optional redirect path after login
 * - onLogout: optional callback after logout
 * - showQuickLogout: boolean (default: true)
 * - align: 'right' | 'left' (dropdown alignment, default: 'right')
 */
export default function GcpUserBadge({
  variant = 'dark',
  lang = 'en',
  onLangChange = null,
  currency = null,
  onCurrencyChange = null,
  hideCurrencySelector = false,
  loginRedirect,
  onLogout,
  showQuickLogout = false,
  align = 'right'
}) {
  const pathname = usePathname();
  const { user, activeRole, logout, userProfile } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState({ top: 56, right: 12, left: 12 });
  const containerRef = useRef(null);
  const popoverRef = useRef(null);

  const isEs = lang === 'es';
  const isDark = variant === 'dark';

  // Close on outside click / touch
  useEffect(() => {
    const handleClickOutside = (e) => {
      const inTrigger = containerRef.current && containerRef.current.contains(e.target);
      const inPopover = popoverRef.current && popoverRef.current.contains(e.target);
      if (!inTrigger && !inPopover) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside, { passive: true });
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  // Close on route change
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Determine effective display name
  const effectiveDisplayName = useMemo(() => {
    if (!user) return '';
    return (
      user.displayName ||
      userProfile?.fullName ||
      userProfile?.name ||
      userProfile?.clinicName ||
      user.email?.split('@')[0] ||
      'User'
    );
  }, [user, userProfile]);

  // Determine avatar initials (e.g. "Jose Luis Zabala" -> "JZ" or "JL")
  const effectiveInitials = useMemo(() => {
    if (!effectiveDisplayName) return 'U';
    const parts = effectiveDisplayName.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return effectiveDisplayName.substring(0, 2).toUpperCase();
  }, [effectiveDisplayName]);

  // Determine role label & avatar background color according to GCP semantics
  const { roleLabel, avatarBgColor } = useMemo(() => {
    const rawRole = (activeRole || userProfile?.role || 'guest').toLowerCase();

    if (rawRole === 'admin') {
      return {
        roleLabel: 'ADMIN PORTAL',
        avatarBgColor: '#15803d' // Green
      };
    }
    if (rawRole === 'doctor' || rawRole === 'medical_director') {
      return {
        roleLabel: 'DOCTOR PORTAL',
        avatarBgColor: '#0d9488' // Medical Teal
      };
    }
    if (rawRole === 'clinic') {
      return {
        roleLabel: 'CLINICAL B2B',
        avatarBgColor: '#0d9488'
      };
    }
    if (rawRole === 'wholesaler' || rawRole === 'wholeseller') {
      return {
        roleLabel: 'WHOLESALER B2B',
        avatarBgColor: '#c2410c' // Orange
      };
    }
    if (rawRole === 'supplier') {
      return {
        roleLabel: 'SUPPLIER PORTAL',
        avatarBgColor: '#475569'
      };
    }
    if (rawRole === 'pharmacy') {
      return {
        roleLabel: 'PHARMACY PORTAL',
        avatarBgColor: '#2563eb'
      };
    }
    if (user) {
      return {
        roleLabel: 'PATIENT PORTAL',
        avatarBgColor: '#0284c7' // Blue
      };
    }
    return {
      roleLabel: 'GUEST',
      avatarBgColor: '#64748b'
    };
  }, [activeRole, userProfile, user]);

  // Determine primary console navigation link
  const primaryDashboardPath = useMemo(() => {
    const rawRole = (activeRole || userProfile?.role || '').toLowerCase();
    if (rawRole === 'admin') return '/admin';
    if (rawRole === 'doctor' || rawRole === 'medical_director') return '/doctor';
    if (rawRole === 'wholesaler' || rawRole === 'wholeseller') return '/wholesaler';
    if (rawRole === 'clinic') return '/clinic';
    if (rawRole === 'supplier') return '/supplier';
    if (rawRole === 'pharmacy') return '/pharmacy';
    return '/patient';
  }, [activeRole, userProfile]);

  // Quick logout handler
  const handleLogout = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    triggerHaptic('selection');
    setIsOpen(false);
    try {
      if (logout) {
        await logout();
      } else {
        const { getAuth, signOut } = await import('firebase/auth');
        await signOut(getAuth());
      }
      toast.success(isEs ? 'Sesión cerrada correctamente' : 'Signed out successfully');
      if (onLogout) onLogout();
    } catch (err) {
      console.warn('Logout error:', err);
      toast.error(isEs ? 'Error al cerrar sesión' : 'Failed to sign out');
    }
  };

  const resolvedRedirect = loginRedirect || pathname || '/';

  // ── Unauthenticated State: Clean GCP Sign In Button ──
  if (!user) {
    const isRxPage = String(pathname || '').startsWith('/rx/');
    return (
      <Link
        href={`/login?redirect=${encodeURIComponent(resolvedRedirect)}${isRxPage ? '&patient_optional=1' : ''}`}
        className="gcp-header-signin-btn"
        title={
          isRxPage
            ? (isEs
                ? 'Opcional: regístrate para funciones avanzadas y consultas ilimitadas de Atlas AI. Esta guía ya es 100% operativa sin registro.'
                : 'Optional: sign in for advanced features & unlimited Atlas AI queries. Your current guide is already 100% operational.')
            : (isEs ? 'Iniciar sesión institucional o acceder' : 'Sign in to access clinical pricing')
        }
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          minHeight: '32px',
          background: isDark ? 'rgba(255, 255, 255, 0.12)' : '#ffffff',
          color: isDark ? '#ffffff' : '#1a73e8',
          border: isDark ? '1px solid rgba(255, 255, 255, 0.28)' : '1px solid #1a73e8',
          padding: '0 12px',
          borderRadius: '999px',
          fontSize: '0.75rem',
          fontWeight: 700,
          textDecoration: 'none',
          whiteSpace: 'nowrap',
          transition: 'all 0.15s ease',
          backdropFilter: isDark ? 'blur(4px)' : 'none'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = isDark ? 'rgba(255, 255, 255, 0.20)' : '#e8f0fe';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = isDark ? 'rgba(255, 255, 255, 0.12)' : '#ffffff';
        }}
      >
        <LogIn size={13} color={isDark ? '#38bdf8' : '#1a73e8'} />
        <span className="gcp-signin-text-desktop">{isEs ? 'Iniciar Sesión' : 'Sign In'}</span>
        <span className="gcp-signin-text-mobile">{isEs ? 'Acceder' : 'Sign In'}</span>
      </Link>
    );
  }

  // ── Authenticated State: Google Cloud Console User Capsule ──
  return (
    <div
      ref={containerRef}
      className="gcp-user-badge-wrapper"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        position: 'relative'
      }}
    >
      {/* User Capsule Trigger */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic('light');
          if (!isOpen && containerRef.current && typeof window !== 'undefined') {
            const rect = containerRef.current.getBoundingClientRect();
            setPopoverPos({
              top: Math.round(rect.bottom + 8),
              right: Math.max(12, Math.round(window.innerWidth - rect.right)),
              left: Math.max(12, Math.round(rect.left)),
            });
          }
          setIsOpen((prev) => !prev);
        }}
        className="gcp-user-badge-pill"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '7px',
          background: isDark
            ? (isOpen ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.12)')
            : (isOpen ? '#f1f5f9' : '#ffffff'),
          border: isDark
            ? (isOpen ? '1px solid rgba(56, 189, 248, 0.6)' : '1px solid rgba(255, 255, 255, 0.22)')
            : (isOpen ? '1px solid #bfdbfe' : '1px solid #dadce0'),
          padding: '2px 8px 2px 3px',
          borderRadius: '20px',
          cursor: 'pointer',
          outline: 'none',
          transition: 'all 0.15s ease',
          boxShadow: isOpen ? '0 2px 8px rgba(0, 0, 0, 0.15)' : 'none',
          backdropFilter: isDark ? 'blur(4px)' : 'none'
        }}
        onMouseEnter={(e) => {
          if (!isOpen) {
            e.currentTarget.style.background = isDark ? 'rgba(255, 255, 255, 0.18)' : '#f8fafc';
          }
        }}
        onMouseLeave={(e) => {
          if (!isOpen) {
            e.currentTarget.style.background = isDark ? 'rgba(255, 255, 255, 0.12)' : '#ffffff';
          }
        }}
        title={`Conectado como ${user.email}`}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        {/* Clean Google Cloud Circular Avatar with Initials */}
        <div
          className="gcp-user-badge-avatar"
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            background: avatarBgColor,
            color: '#ffffff',
            border: isDark ? '1.5px solid rgba(255, 255, 255, 0.85)' : '1.5px solid #ffffff',
            boxShadow: isOpen ? '0 0 0 2px rgba(56, 189, 248, 0.65)' : '0 1px 3px rgba(0,0,0,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.72rem',
            fontWeight: 800,
            letterSpacing: '-0.02em',
            flexShrink: 0
          }}
        >
          {effectiveInitials}
        </div>

        {/* Two-Line User Info */}
        <div
          className="gcp-user-badge-info"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            textAlign: 'left',
            lineHeight: 1.15
          }}
        >
          <span
            style={{
              fontSize: '0.76rem',
              fontWeight: 750,
              color: isDark ? '#ffffff' : '#202124',
              maxWidth: '120px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {effectiveDisplayName}
          </span>
          <span
            style={{
              fontSize: '0.58rem',
              color: isDark ? '#94a3b8' : '#5f6368',
              textTransform: 'uppercase',
              fontWeight: 700,
              letterSpacing: '0.04em'
            }}
          >
            {roleLabel}
          </span>
        </div>

        {/* Chevron Indicator (Desktop only — hidden on mobile for clean circular GCP avatar) */}
        <ChevronDown
          size={12}
          className="gcp-user-badge-chevron"
          color={isDark ? '#94a3b8' : '#5f6368'}
          style={{
            marginLeft: '1px',
            transform: isOpen ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.15s ease'
          }}
        />
      </button>

      {/* GCP Dedicated Quick Logout Icon Button (Adjacent, 1-Click) */}
      {showQuickLogout && (
        <button
          type="button"
          onClick={handleLogout}
          title={isEs ? 'Cerrar Sesión' : 'Sign Out'}
          aria-label={isEs ? 'Cerrar Sesión' : 'Sign Out'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            color: isDark ? 'rgba(255, 255, 255, 0.7)' : '#5f6368',
            padding: '5px',
            borderRadius: '50%',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = isDark ? 'rgba(239, 68, 68, 0.25)' : '#fee2e2';
            e.currentTarget.style.color = isDark ? '#fca5a5' : '#dc2626';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = isDark ? 'rgba(255, 255, 255, 0.7)' : '#5f6368';
          }}
        >
          <LogOut size={15} />
        </button>
      )}

      {/* Google Cloud Console Account Dropdown Popover (Portal so overflow-x headers never clip it) */}
      {isOpen && typeof document !== 'undefined' && createPortal(
        <div
          ref={popoverRef}
          role="menu"
          aria-label="User account menu"
          style={{
            position: 'fixed',
            ...(align === 'left' ? { left: `${popoverPos.left}px` } : { right: `${popoverPos.right}px` }),
            top: `${popoverPos.top}px`,
            width: 'min(260px, calc(100vw - 24px))',
            background: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #dadce0',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.22), 0 2px 8px rgba(0, 0, 0, 0.10)',
            zIndex: 10080,
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            animation: 'gcpDropdownFadeIn 0.12s ease'
          }}
        >
          {/* Header with Avatar & Email */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              paddingBottom: '8px',
              borderBottom: '1px solid #f1f5f9'
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: avatarBgColor,
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.82rem',
                fontWeight: 750,
                flexShrink: 0
              }}
            >
              {effectiveInitials}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 750,
                  color: '#202124',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {effectiveDisplayName}
              </div>
              <div
                style={{
                  fontSize: '0.68rem',
                  color: '#5f6368',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {user.email}
              </div>
              <span
                style={{
                  display: 'inline-block',
                  marginTop: '3px',
                  fontSize: '0.58rem',
                  fontWeight: 800,
                  padding: '1px 6px',
                  borderRadius: '4px',
                  background: '#e8f0fe',
                  color: '#1a73e8',
                  textTransform: 'uppercase'
                }}
              >
                {roleLabel}
              </span>
            </div>
          </div>

          {/* Navigation links based on role */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {/* Rule #74: Language & Currency controls inside Avatar Menu (GCP standard) */}
            {(onLangChange || (onCurrencyChange && !hideCurrencySelector)) && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  padding: '6px 8px 8px',
                  borderBottom: '1px solid #f1f5f9',
                  marginBottom: '2px',
                }}
              >
                {onLangChange && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                      {isEs ? 'Idioma' : 'Language'}
                    </span>
                    <div style={{ display: 'inline-flex', background: '#f1f5f9', borderRadius: '6px', padding: '2px', gap: '2px' }}>
                      {['en', 'es'].map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => onLangChange(code)}
                          style={{
                            border: 'none',
                            borderRadius: '4px',
                            padding: '3px 8px',
                            fontSize: '0.70rem',
                            fontWeight: 750,
                            cursor: 'pointer',
                            background: lang === code ? '#003666' : 'transparent',
                            color: lang === code ? '#ffffff' : '#475569',
                          }}
                        >
                          {code.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {onCurrencyChange && !hideCurrencySelector && currency && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                      {isEs ? 'Divisa' : 'Currency'}
                    </span>
                    <div style={{ display: 'inline-flex', background: '#f1f5f9', borderRadius: '6px', padding: '2px', gap: '2px' }}>
                      {['EUR', 'USD', 'AED'].map((cur) => (
                        <button
                          key={cur}
                          type="button"
                          onClick={() => onCurrencyChange(cur)}
                          style={{
                            border: 'none',
                            borderRadius: '4px',
                            padding: '3px 7px',
                            fontSize: '0.70rem',
                            fontWeight: 750,
                            cursor: 'pointer',
                            background: currency === cur ? '#003666' : 'transparent',
                            color: currency === cur ? '#ffffff' : '#475569',
                          }}
                        >
                          {cur}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Primary Console Dashboard */}
            <Link
              href={primaryDashboardPath}
              onClick={() => setIsOpen(false)}
              role="menuitem"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                minHeight: '40px',
                padding: '6px 8px',
                borderRadius: '4px',
                fontSize: '0.76rem',
                fontWeight: 600,
                color: '#334155',
                textDecoration: 'none',
                transition: 'background 0.12s ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <LayoutDashboard size={14} color="#1a73e8" />
              <span>{isEs ? 'Mi Portal / Home' : 'My Portal Home'}</span>
            </Link>

            <Link
              href="/"
              onClick={() => setIsOpen(false)}
              role="menuitem"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                minHeight: '40px',
                padding: '6px 8px',
                borderRadius: '4px',
                fontSize: '0.76rem',
                fontWeight: 600,
                color: '#334155',
                textDecoration: 'none',
                transition: 'background 0.12s ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <Globe size={14} color="#5f6368" />
              <span>{isEs ? 'Web Pública y Blog' : 'Public Research Site'}</span>
            </Link>

            {/* Doctor Portal Link if doctor or admin */}
            {(activeRole === 'admin' || activeRole === 'doctor' || activeRole === 'clinic') && (
              <Link
                href="/dr"
                onClick={() => setIsOpen(false)}
                role="menuitem"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 8px',
                  borderRadius: '4px',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  color: '#334155',
                  textDecoration: 'none',
                  transition: 'background 0.12s ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
              >
                <User size={14} color="#0d9488" />
                <span>{isEs ? 'Portal Médico / Clínica' : 'Doctor Portal'}</span>
              </Link>
            )}

            {/* Account Settings */}
            <Link
              href="/account"
              onClick={() => setIsOpen(false)}
              role="menuitem"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 8px',
                borderRadius: '4px',
                fontSize: '0.76rem',
                fontWeight: 600,
                color: '#334155',
                textDecoration: 'none',
                transition: 'background 0.12s ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <User size={14} color="#64748b" />
              <span>{isEs ? 'Mi Cuenta' : 'Account'}</span>
            </Link>

            {/* Account Manager Hub (if admin or staff) */}
            {activeRole === 'admin' && (
              <Link
                href="/account-manager"
                onClick={() => setIsOpen(false)}
                role="menuitem"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 8px',
                  borderRadius: '4px',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  color: '#334155',
                  textDecoration: 'none',
                  transition: 'background 0.12s ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
              >
                <Sliders size={14} color="#64748b" />
                <span>{isEs ? 'Consola Account Manager' : 'Account Manager Hub'}</span>
              </Link>
            )}
          </div>

          <div style={{ height: '1px', background: '#f1f5f9', margin: '2px 0' }} />

          {/* Explicit Sign Out in Popover */}
          <button
            type="button"
            onClick={handleLogout}
            role="menuitem"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '7px 8px',
              borderRadius: '4px',
              border: 'none',
              background: 'transparent',
              fontSize: '0.76rem',
              fontWeight: 700,
              color: '#dc2626',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'background 0.12s ease'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#fee2e2'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
          >
            <LogOut size={14} color="#dc2626" />
            <span>{isEs ? 'Cerrar Sesión' : 'Sign Out'}</span>
          </button>
        </div>,
        document.body
      )}

      <style jsx>{`
        @keyframes gcpDropdownFadeIn {
          from {
            opacity: 0;
            transform: translateY(-5px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @media (max-width: 640px) {
          .gcp-user-badge-info,
          :global(.gcp-user-badge-chevron) {
            display: none !important;
          }
          :global(.gcp-user-badge-pill) {
            padding: 0 !important;
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
            gap: 0 !important;
          }
          :global(.gcp-user-badge-avatar) {
            width: 32px !important;
            height: 32px !important;
            font-size: 0.74rem !important;
          }
        }
      `}</style>
    </div>
  );
}

