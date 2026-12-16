'use client';

import React, { useState } from 'react';
import { Target, Landmark, ShieldCheck, Check, X, RotateCcw, Sparkles, Filter, ChevronRight, Copy, Share2 } from 'lucide-react';
import { triggerHaptic } from '@/utils/haptics';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import GoalIcon from '@/components/common/GoalIcon';

const FDA_STATUS_CONFIG = [
  {
    id: 'all',
    label: 'All Regulatory Profiles',
    badge: 'ALL',
    color: '#003666',
    bg: '#f1f5f9',
    borderColor: '#cbd5e1',
    description: 'Complete evaluated portfolio'
  },
  {
    id: 'fda_approved',
    label: 'FDA Approved APIs',
    badge: 'FDA APPROVED',
    color: '#16a34a',
    bg: '#f0fdf4',
    borderColor: '#bbf7d0',
    description: 'NDA/ANDA approved active ingredients (GLP-1s, etc.)'
  },
  {
    id: 'fda_pcac_503a_recommended',
    label: 'HHS / FDA 503A Compounding',
    badge: '503A Discretion ✓',
    color: '#0d9488',
    bg: '#f0fdfa',
    borderColor: '#99f6e4',
    description: 'HHS Interim Policy of Enforcement Discretion & FDA PCAC reviewed'
  },
  {
    id: 'clinical_investigational',
    label: 'Clinical Investigational (IND)',
    badge: 'IND PHASE II/III',
    color: '#2563eb',
    bg: '#eff6ff',
    borderColor: '#bfdbfe',
    description: 'Active FDA/EMA clinical trial protocols'
  },
  {
    id: 'research_analytical_standard',
    label: 'Analytical Reference Standards',
    badge: 'HPLC ≥99%',
    color: '#64748b',
    bg: '#f8fafc',
    borderColor: '#e2e8f0',
    description: 'High-purity reference materials & reagents'
  }
];

export default function CatalogRightSidebar({
  availableGoals = [],
  selectedGoals = [],
  toggleGoal,
  clearGoals,
  fdaFilter = 'all',
  setFdaFilter,
  fdaStatusCounts = {},
  totalProductsCount = 0,
  displayedCount = 0,
  isOpenMobile = false,
  onCloseMobile = () => {},
  isPeptideCatalog = true,
  isDiagnosticCatalog = false,
  isNutraceuticalCatalog = false,
  isCosmeticCatalog = false,
  t = (k) => k
}) {
  const activeGoalsCount = selectedGoals.length;
  const isFdaActive = fdaFilter && fdaFilter !== 'all';
  const [copiedType, setCopiedType] = useState(null);

  const cleanBaseUrl = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : 'https://www.atlashealth-services.com/catalog';
  const activeFilteredUrl = typeof window !== 'undefined' ? window.location.href : cleanBaseUrl;
  const hasActiveFilters = Boolean(typeof window !== 'undefined' && window.location.search && window.location.search.length > 1);

  const handleCopyLink = async (type = 'filtered') => {
    try {
      const urlToCopy = type === 'base' ? cleanBaseUrl : activeFilteredUrl;
      if (typeof window !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(urlToCopy);
        triggerHaptic('copy');
        setCopiedType(type);
        toast.success(
          type === 'filtered' && hasActiveFilters
            ? 'Filtered catalog link copied to clipboard ✓'
            : 'Base catalog link copied to clipboard ✓'
        );
        setTimeout(() => setCopiedType(null), 2000);
      }
    } catch {
      toast.error('Could not copy URL');
    }
  };

  const sidebarContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      
      {/* ── CARD 1: CLINICAL GOALS & THERAPEUTIC INDICATIONS ── */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          padding: '0.85rem 1rem',
          borderBottom: '1px solid #f1f5f9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#f8fafc'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <Target size={16} style={{ color: '#003666' }} />
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', letterSpacing: '0.04em' }}>
              CLINICAL GOALS
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {activeGoalsCount > 0 && (
              <>
                <span style={{
                  fontSize: '0.65rem',
                  fontWeight: 800,
                  color: '#1d4ed8',
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  padding: '1px 6px',
                  borderRadius: '99px'
                }}>
                  {activeGoalsCount}
                </span>
                <button
                  type="button"
                  onClick={clearGoals}
                  title="Reset goal filters"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    color: '#64748b',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '2px 4px'
                  }}
                >
                  <RotateCcw size={10} /> Clear
                </button>
              </>
            )}
          </div>
        </div>

        {/* Goals List */}
        <div style={{
          padding: '0.6rem 0.5rem',
          maxHeight: '340px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '3px'
        }}>
          {availableGoals.length === 0 ? (
            <div style={{ padding: '0.75rem', fontSize: '0.75rem', color: '#94a3b8', textAlign: 'center' }}>
              No goal categories available
            </div>
          ) : (
            availableGoals.map((goal) => {
              const isSelected = selectedGoals.includes(goal.id);

              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => toggleGoal(goal.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '7px 10px',
                    borderRadius: '7px',
                    border: isSelected ? '1px solid #bfdbfe' : '1px solid transparent',
                    background: isSelected ? '#eff6ff' : 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.background = '#f8fafc';
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    {/* Checkbox indicator */}
                    <div style={{
                      width: 16,
                      height: 16,
                      borderRadius: '4px',
                      border: isSelected ? '1px solid #003666' : '1.5px solid #cbd5e1',
                      background: isSelected ? '#003666' : '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {isSelected && <Check size={11} color="#ffffff" strokeWidth={3} />}
                    </div>

                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '7px',
                      minWidth: 0
                    }}>
                      <GoalIcon
                        goalId={goal.id}
                        size={15}
                        strokeWidth={2}
                        color={isSelected ? '#003666' : '#64748b'}
                        style={{ flexShrink: 0 }}
                      />
                      <span style={{
                        fontSize: '0.78rem',
                        color: isSelected ? '#003666' : '#334155',
                        fontWeight: isSelected ? 700 : 500,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {goal.label}
                      </span>
                    </div>
                  </div>

                  <span style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    color: isSelected ? '#003666' : '#94a3b8',
                    background: isSelected ? '#dbeafe' : '#f1f5f9',
                    padding: '1px 6px',
                    borderRadius: '99px',
                    flexShrink: 0,
                    fontFamily: 'monospace'
                  }}>
                    {goal.count}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ── CARD 2: FDA & REGULATORY STATUSES (PEPTIDES ONLY) OR EU COSMETIC STANDARDS ── */}
      {isPeptideCatalog ? (
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          overflow: 'hidden'
        }}>
          {/* Header */}
          <div style={{
            padding: '0.85rem 1rem',
            borderBottom: '1px solid #f1f5f9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#f8fafc'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Landmark size={16} style={{ color: '#003666' }} />
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', letterSpacing: '0.04em' }}>
                FDA REGULATORY STATUS
              </span>
            </div>

            {isFdaActive && (
              <button
                type="button"
                onClick={() => setFdaFilter('all')}
                title="Reset FDA filter"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  color: '#64748b',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '2px 4px'
                }}
              >
                <RotateCcw size={10} /> Reset
              </button>
            )}
          </div>

          {/* FDA Status List */}
          <div style={{
            padding: '0.6rem 0.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}>
            {FDA_STATUS_CONFIG.map((status) => {
              const isSelected = fdaFilter === status.id;
              const count = status.id === 'all'
                ? (totalProductsCount || availableGoals.reduce((acc, g) => acc + g.count, 0) || 0)
                : (fdaStatusCounts[status.id] || 0);

              return (
                <button
                  key={status.id}
                  type="button"
                  onClick={() => setFdaFilter(status.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '0 6px 6px 0',
                    border: 'none',
                    borderLeft: isSelected ? `3px solid ${status.color}` : '3px solid transparent',
                    background: isSelected ? status.bg : 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.background = '#f8fafc';
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', minWidth: 0, flex: 1 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.78rem', color: isSelected ? status.color : '#0f172a', fontWeight: isSelected ? 700 : 500 }}>
                          {status.label}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.65rem', color: '#64748b', marginTop: '1px', lineHeight: 1.35 }}>
                        {status.description}
                      </div>
                    </div>
                  </div>

                  <span style={{
                    fontSize: '0.70rem',
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                    color: isSelected ? '#ffffff' : '#5f6368',
                    background: isSelected ? status.color : '#e8eaed',
                    padding: '2px 8px',
                    borderRadius: '10px',
                    flexShrink: 0,
                    marginLeft: '6px'
                  }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : isDiagnosticCatalog ? (
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          overflow: 'hidden'
        }}>
          {/* Header */}
          <div style={{
            padding: '0.85rem 1rem',
            borderBottom: '1px solid #f1f5f9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#f8fafc'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <ShieldCheck size={16} style={{ color: '#003666' }} />
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', letterSpacing: '0.04em' }}>
                LAB & ACCREDITATION STANDARDS
              </span>
            </div>
            <span style={{
              fontSize: '0.66rem',
              fontWeight: 700,
              color: '#16a34a',
              backgroundColor: '#f0fdf4',
              border: '1px solid #bbf7d0',
              padding: '2px 6px',
              borderRadius: '4px'
            }}>
              ACCREDITED
            </span>
          </div>

          {/* Standards List */}
          <div style={{
            padding: '0.85rem 1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Check size={14} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  CE-IVDR Certified Micro-Sampling
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', lineHeight: 1.35 }}>
                  Conforms to European CE-IVDR (EU 2017/746) quality standards for capillary blood collection devices.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Check size={14} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  CLIA / CAP High-Complexity Labs
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', lineHeight: 1.35 }}>
                  Clinical biomarker telemetry analyzed exclusively in CLIA-certified and CAP-accredited reference facilities.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Check size={14} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  Capillary Dried Blood Spot (DBS)
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', lineHeight: 1.35 }}>
                  Room-temperature analytical stability during international transit with zero cold-chain dependency.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Check size={14} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  ISO 15189 Quality Management
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', lineHeight: 1.35 }}>
                  Medical laboratory chain-of-custody, end-to-end encrypted telemetry and automated physician LIMS export.
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : isNutraceuticalCatalog ? (
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          overflow: 'hidden'
        }}>
          {/* Header */}
          <div style={{
            padding: '0.85rem 1rem',
            borderBottom: '1px solid #f1f5f9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#f8fafc'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <ShieldCheck size={16} style={{ color: '#003666' }} />
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', letterSpacing: '0.04em' }}>
                NUTRACEUTICAL QUALITY STANDARDS
              </span>
            </div>
            <span style={{
              fontSize: '0.66rem',
              fontWeight: 700,
              color: '#16a34a',
              backgroundColor: '#f0fdf4',
              border: '1px solid #bbf7d0',
              padding: '2px 6px',
              borderRadius: '4px'
            }}>
              GMP CERTIFIED
            </span>
          </div>

          {/* Standards List */}
          <div style={{
            padding: '0.85rem 1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Check size={14} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  cGMP Certified (21 CFR Part 111)
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', lineHeight: 1.35 }}>
                  Manufactured in strictly audited pharmaceutical facilities with full batch release controls.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Check size={14} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  ISO 22000 & HACCP Standards
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', lineHeight: 1.35 }}>
                  Certified food safety management systems across formulation, raw ingredients, and packaging.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Check size={14} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  Standardized Bio-Active Titration
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', lineHeight: 1.35 }}>
                  Quantified active compounds verified via HPLC assays and certified botanical extracts.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Check size={14} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  Heavy Metals & Purity Screened
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', lineHeight: 1.35 }}>
                  Independently assayed for heavy metals, micro-contaminants, and residual solvent purity.
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          overflow: 'hidden'
        }}>
          {/* Header */}
          <div style={{
            padding: '0.85rem 1rem',
            borderBottom: '1px solid #f1f5f9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#f8fafc'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <ShieldCheck size={16} style={{ color: '#003666' }} />
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', letterSpacing: '0.04em' }}>
                EU REGULATORY STANDARDS
              </span>
            </div>
            <span style={{
              fontSize: '0.66rem',
              fontWeight: 700,
              color: '#16a34a',
              backgroundColor: '#f0fdf4',
              border: '1px solid #bbf7d0',
              padding: '2px 6px',
              borderRadius: '4px'
            }}>
              COMPLIANT
            </span>
          </div>

          {/* Standards List */}
          <div style={{
            padding: '0.85rem 1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Check size={14} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  EU CPNP Registered
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', lineHeight: 1.35 }}>
                  Formally registered on the EU Cosmetic Products Notification Portal (Regulation EC No 1223/2009).
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Check size={14} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  Native Tropocollagen Triple Helix
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', lineHeight: 1.35 }}>
                  Bioactive tertiary protein conformation preserved via low-temperature extraction.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Check size={14} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  Clinically & Dermatologically Tested
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', lineHeight: 1.35 }}>
                  Hypoallergenic tolerance tested and verified for professional application routines.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Check size={14} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  EU Safety Assessment (CPSR)
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', lineHeight: 1.35 }}>
                  Full Cosmetic Product Safety Reports and certified microbiological batch analytics.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── CARD 3: SHARE CATALOG LINK (Option A: Streamlined without redundant QR) ── */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '0.85rem',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '0.6rem',
          paddingBottom: '0.4rem',
          borderBottom: '1px solid #f1f5f9'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Share2 size={14} style={{ color: '#003666' }} />
            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              SHARE CATALOG
            </span>
          </div>
          <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#003666', background: '#eff6ff', border: '1px solid #bfdbfe', padding: '1px 6px', borderRadius: '4px' }}>
            {hasActiveFilters ? 'FILTERS ACTIVE' : 'OFFICIAL LINK'}
          </span>
        </div>

        <p style={{ margin: '0 0 10px 0', fontSize: '0.70rem', color: '#64748b', lineHeight: 1.4 }}>
          {hasActiveFilters 
            ? 'Share this exact filtered view (doses, indications, search) or copy the general catalog.' 
            : 'Share this active catalog link with physicians, compounding partners, or clinical staff.'}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => handleCopyLink('filtered')}
              style={{
                width: '100%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '7px 10px',
                borderRadius: '6px',
                fontSize: '0.74rem',
                fontWeight: 700,
                background: copiedType === 'filtered' ? '#f0fdf4' : '#003666',
                color: copiedType === 'filtered' ? '#16a34a' : '#ffffff',
                border: copiedType === 'filtered' ? '1px solid #86efac' : 'none',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              {copiedType === 'filtered' ? <Check size={13} /> : <Filter size={13} />}
              <span>{copiedType === 'filtered' ? 'Link with Filters Copied ✓' : 'Copy with Active Filters'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleCopyLink('base')}
            style={{
              width: '100%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '7px 10px',
              borderRadius: '6px',
              fontSize: '0.74rem',
              fontWeight: 700,
              background: copiedType === 'base' ? '#f0fdf4' : (hasActiveFilters ? '#f8fafc' : '#003666'),
              color: copiedType === 'base' ? '#16a34a' : (hasActiveFilters ? '#334155' : '#ffffff'),
              border: copiedType === 'base' ? '1px solid #86efac' : (hasActiveFilters ? '1px solid #cbd5e1' : 'none'),
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            {copiedType === 'base' ? <Check size={13} /> : <Copy size={13} />}
            <span>{copiedType === 'base' ? 'Base Link Copied ✓' : (hasActiveFilters ? 'Copy Clean Catalog Link' : 'Copy Catalog Link')}</span>
          </button>
        </div>
      </div>

      {/* Quick Summary Pill */}
      <div style={{
        padding: '0.65rem 0.85rem',
        background: '#f8fafc',
        borderRadius: '8px',
        border: '1px solid #e2e8f0',
        fontSize: '0.70rem',
        color: '#64748b',
        lineHeight: 1.5
      }}>
        <strong style={{ color: '#0f172a' }}>Filter Active:</strong> Showing {displayedCount} of {totalProductsCount} catalog formulations.
      </div>

    </div>
  );

  return (
    <>
      {/* ── DESKTOP STICKY SIDEBAR (Hidden on mobile < 1024px) ── */}
      <aside
        className="catalog-desktop-sidebar"
        style={{
          position: 'sticky',
          top: '84px',
          width: '310px',
          flexShrink: 0,
          alignSelf: 'flex-start'
        }}
      >
        {sidebarContent}
      </aside>

      {/* ── MOBILE SLIDE-OVER DRAWER (Visible when triggered from bottom bar) ── */}
      {isOpenMobile && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 120 }}>
          {/* Backdrop */}
          <div
            onClick={onCloseMobile}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 23, 42, 0.45)',
              backdropFilter: 'blur(3px)',
              animation: 'fadeIn 0.2s ease'
            }}
          />

          {/* Drawer Panel */}
          <div style={{
            position: 'fixed',
            top: 0,
            bottom: 0,
            right: 0,
            width: '88vw',
            maxWidth: '380px',
            background: '#f8fafc',
            boxShadow: '-4px 0 24px rgba(0, 0, 0, 0.18)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 121,
            animation: 'slideInRight 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
          }}>
            {/* Drawer Header */}
            <div style={{
              padding: '1rem 1.25rem',
              background: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Filter size={18} style={{ color: '#003666' }} />
                <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>
                  Filter Catalog
                </span>
                <span style={{ fontSize: '0.70rem', color: '#64748b' }}>
                  ({displayedCount} items)
                </span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '6px',
                  background: '#f1f5f9',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#475569'
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Drawer Body */}
            <div style={{ padding: '1rem', overflowY: 'auto', flex: 1 }}>
              {sidebarContent}
            </div>

            {/* Drawer Footer CTA */}
            <div style={{ padding: '1rem', background: '#ffffff', borderTop: '1px solid #e2e8f0' }}>
              <button
                type="button"
                onClick={onCloseMobile}
                style={{
                  width: '100%',
                  padding: '10px',
                  background: '#003666',
                  color: '#ffffff',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(0, 54, 102, 0.25)'
                }}
              >
                Apply Filters ({displayedCount} Matches)
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
