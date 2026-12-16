"use client";




















import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { catalogRepository } from '../../repositories/catalogRepository';
import notifier from '../../services/NotificationService';



















import DataTable from '../ui/DataTable';
import StatusBadge from '../ui/StatusBadge';
import EmptyState from '../ui/EmptyState';
import { FileText, Plus, Eye, Edit3, Copy, Trash2, ExternalLink, BarChart2, Users, FileDown, Search, ArrowLeft, Send, Check, X, Globe, Lock } from '@/lib/icons';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';

export default function CatalogList({ ownerId, ownerType, onOpenBuilder, onSelectCatalogToEdit }) {
  const [catalogs, setCatalogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCatalogLeads, setSelectedCatalogLeads] = useState(null);
  const [leadsList, setLeadsList] = useState([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [previewCatalog, setPreviewCatalog] = useState(null);

  const loadCatalogs = useCallback(async () => {
    setLoading(true);
    try {
      let ownedList = [];
      if (ownerType === 'admin') {
        ownedList = await catalogRepository.getAllCatalogs();
      } else {
        ownedList = await catalogRepository.getCatalogsByOwner(ownerId);
      }
      const publicList = await catalogRepository.getPublicCatalogs();
      // Merge and deduplicate by id
      const mergedMap = new Map();
      publicList.forEach(c => mergedMap.set(c.id, c));
      ownedList.forEach(c => mergedMap.set(c.id, c)); // Owned ones override if there's overlap
      setCatalogs(Array.from(mergedMap.values()));
    } catch (e) {
      console.error('Error loading catalogs:', e);
    } finally {
      setLoading(false);
    }
  }, [ownerId, ownerType]);

  useEffect(() => {
    loadCatalogs();
  }, [loadCatalogs]);

  const handleDuplicate = async (catalog) => {
    notifier.confirmCritical(`Duplicate "${catalog.title}"?`, async () => {
      try {
        const isPublicClone = catalog.ownerId !== ownerId;
        const duplicated = {
          ...catalog,
          id: '', // repo will auto-gen
          title: isPublicClone ? `${catalog.title} (My Clone)` : `${catalog.title} (Copy)`,
          slug: `${catalog.slug}-copy-${Math.floor(Math.random() * 10000)}`,
          views: 0,
          leadCaptureCount: 0,
          ownerId: ownerId,           // Assign to current user
          ownerType: ownerType,       // Assign to current role
          visibility: 'private',      // Clones are private by default
          pricingTier: null,          // Clear specific pricing so user's default applies
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        await catalogRepository.saveCatalog(duplicated);
        loadCatalogs();
      } catch (e) {
        toast.error(`Error duplicating catalog: ${e.message}`);
      }
    });
  };

  const handleCopyLink = (catalog) => {
    const fullUrl = `${window.location.origin}/catalog/${catalog.slug}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedId(catalog.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleShareCRM = (catalog) => {
    // Basic share implementation (Option C / mailto approach) until full Bigin sync is finalized
    const fullUrl = `${window.location.origin}/catalog/${catalog.slug}?utm_source=bigin_share`;
    window.open(`mailto:?subject=Tu Catálogo Clínico de Atlas Health&body=Hola,%0A%0AAquí tienes el enlace al catálogo clínico personalizado:%0A${fullUrl}`);
  };

  const handleDelete = async (id) => {
    notifier.confirmCritical('Are you sure you want to delete this catalog? This action cannot be undone.', async () => {
      try {
        await catalogRepository.deleteCatalog(id);
        loadCatalogs();
      } catch (e) {
        toast.error(`Error deleting catalog: ${e.message}`);
      }
    });
  };

  const handleViewLeads = async (catalog) => {
    setSelectedCatalogLeads(catalog);
    setLeadsLoading(true);
    try {
      const leads = await catalogRepository.getLeadsForCatalog(catalog.id);
      setLeadsList(leads);
    } catch (e) {
      console.error(e);
    } finally {
      setLeadsLoading(false);
    }
  };

  const filteredCatalogs = useMemo(() => {
    if (!searchQuery.trim()) return catalogs;
    const q = searchQuery.toLowerCase();
    return catalogs.filter(c => 
      c.title?.toLowerCase().includes(q) || 
      c.slug?.toLowerCase().includes(q)
    );
  }, [catalogs, searchQuery]);

  const FORMAT_CONFIG = {
    pdf:          { label: 'PDF',  bg: '#e0e7ff', color: '#4f46e5' },
    excel:        { label: 'Excel', bg: '#fef3c7', color: '#d97706' },
    landing_page: { label: 'Web',  bg: '#dcfce7', color: '#16a34a' },
  };

  // Columns for Leads Table
  const leadColumns = useMemo(() => [
    {
      header: 'Name',
      field: 'name',
      width: '20%',
      render: (row) => <span style={{ fontWeight: 600 }}>{row.name}</span>
    },
    {
      header: 'Email',
      field: 'email',
      width: '20%',
      render: (row) => <a href={`mailto:${row.email}`} style={linkStyle}>{row.email}</a>
    },
    {
      header: 'Phone',
      field: 'phone',
      width: '15%',
      render: (row) => row.phone || '—'
    },
    {
      header: 'Notes / Request',
      field: 'message',
      width: '25%',
      render: (row) => <span style={{ fontSize: '0.8rem', color: '#475569' }}>{row.message || '—'}</span>
    },
    {
      header: 'Date',
      field: 'createdAt',
      width: '10%',
      render: (row) => row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '—'
    },
    {
      header: 'Status',
      field: 'status',
      width: '10%',
      render: (row) => <StatusBadge status={row.status || 'active'} />
    }
  ], []);

  // Columns for Catalogs Table
  const catalogColumns = useMemo(() => [
    {
      header: 'Catalog / Route',
      field: 'title',
      width: '38%',
      render: (catalog) => {
        const publicUrl = `/catalog/${catalog.slug}`;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontWeight: 600, color: '#1a73e8', fontSize: '0.9rem' }}>{catalog.title}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <a href={publicUrl} target="_blank" rel="noopener noreferrer" style={{ ...linkStyle, fontSize: '0.8rem' }} title="Open in new tab">
                {catalog.slug} <ExternalLink size={10} />
              </a>
              <button 
                onClick={(e) => { e.stopPropagation(); handleCopyLink(catalog); }} 
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: copiedId === catalog.id ? '#137333' : '#5f6368', padding: 0 }}
                title="Copy Link"
              >
                {copiedId === catalog.id ? <Check size={12} /> : <Copy size={12} />}
              </button>
            </div>
            {catalog.goal && <span style={{ fontSize: '0.75rem', color: '#5f6368', fontWeight: 400 }}>{catalog.goal}</span>}
          </div>
        );
      }
    },
    {
      header: 'Status / Visibility',
      field: 'status',
      width: '22%',
      render: (catalog) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-start' }}>
          <StatusBadge status={catalog.status || 'published'} />
          {catalog.visibility === 'public' ? (
            <span style={{ ...badgeStyle, backgroundColor: '#e8f0fe', color: '#1a73e8', display: 'inline-flex', alignItems: 'center' }}>
              <Globe size={12} style={{ marginRight: 4 }} /> Public
            </span>
          ) : (
            <span style={{ ...badgeStyle, backgroundColor: '#f1f3f4', color: '#5f6368', display: 'inline-flex', alignItems: 'center' }}>
              <Lock size={12} style={{ marginRight: 4 }} /> Private
            </span>
          )}
        </div>
      )
    },
    {
      header: 'Formats & Date',
      field: 'createdAt',
      width: '22%',
      render: (catalog) => {
        const formats = catalog.formats || [];
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {formats.length === 0 ? (
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>—</span>
              ) : (
                formats.map((f, i) => {
                  const cfg = FORMAT_CONFIG[f.type] || { label: f.type, bg: '#f1f5f9', color: '#475569' };
                  return (
                    <span key={i} title={`Generated: ${new Date(f.generatedAt).toLocaleString()}`} style={{
                      fontSize: '0.72rem', background: cfg.bg, color: cfg.color,
                      padding: '2px 7px', borderRadius: '4px', fontWeight: 700, cursor: 'default'
                    }}>{cfg.label}</span>
                  );
                })
              )}
            </div>
            {catalog.createdAt && (
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                Created: {new Date(catalog.createdAt).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
            )}
          </div>
        );
      }
    },
    {
      header: 'Actions',
      field: 'actions',
      width: '18%',
      align: 'right',
      render: (catalog) => {
        const isOwner = catalog.ownerId === ownerId || ownerType === 'admin';
        return (
          <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
            <button onClick={(e) => { e.stopPropagation(); setPreviewCatalog(catalog); }} title="Preview Catalog" style={actionButtonStyle}>
              <Eye size={14} />
            </button>
            {isOwner && (
              <button onClick={(e) => { e.stopPropagation(); handleShareCRM(catalog); }} title="Share to CRM" style={{ ...actionButtonStyle, color: '#1a73e8' }}>
                <Send size={14} />
              </button>
            )}
            {isOwner && (
              <button onClick={(e) => { e.stopPropagation(); onSelectCatalogToEdit(catalog); }} title="Edit Catalog" style={actionButtonStyle}>
                <Edit3 size={14} />
              </button>
            )}
            <button onClick={(e) => { e.stopPropagation(); handleDuplicate(catalog); }} title={isOwner ? "Duplicate" : "Clone for my clinic"} style={actionButtonStyle}>
              <Copy size={14} />
            </button>
            {isOwner && (
              <button onClick={(e) => { e.stopPropagation(); handleDelete(catalog.id); }} title="Delete" style={{ ...actionButtonStyle, color: '#d93025' }}>
                <Trash2 size={14} />
              </button>
            )}
          </div>
        );
      }
    }
  ], [ownerId, ownerType, copiedId]);

  if (selectedCatalogLeads) {
    return (
      <div style={containerStyle}>
        <div style={headerStyle}>
          <button onClick={() => setSelectedCatalogLeads(null)} style={backButtonStyle}>
            <ArrowLeft size={16} /> Back to Catalogs
          </button>
          <div>
            <h2 style={titleStyle}>Leads captured for: {selectedCatalogLeads.title}</h2>
            <p style={subtitleStyle}>List of clinic and doctor requests received from this catalog mini-site.</p>
          </div>
        </div>

        <DataTable
          columns={leadColumns}
          data={leadsList}
          isLoading={leadsLoading}
          emptyTitle="No leads captured yet"
          emptyDescription="Leads will appear here when doctors or clinics submit contact forms on your catalog."
        />
      </div>
    );
  }

  const vialsReferralUrl = typeof window !== 'undefined' && ownerId
    ? `${window.location.origin}/vials?ref=${encodeURIComponent(ownerId)}`
    : '/vials';

  return (
    <div style={containerStyle}>
      {/* Quick Access: Public White-Label Vials Referral Catalog */}
      <div style={{
        backgroundColor: '#f0fdf4',
        border: '1px solid #bbf7d0',
        borderRadius: '10px',
        padding: '14px 18px',
        marginBottom: '18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#166534' }}>
              🧪 Lyophilized Vials Catalog (White-Label • Direct Referral Link)
            </span>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#15803d' }}>
            Direct public catalog with zero supplier mentions. Every purchase is attributed to you with 24-hour payment coordination.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => {
              navigator.clipboard.writeText(vialsReferralUrl);
              toast.success('Vials referral link copied to clipboard!');
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 12px',
              backgroundColor: '#16a34a',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <Copy size={13} />
            <span>Copy Link</span>
          </button>

          <a
            href={vialsReferralUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 12px',
              backgroundColor: '#ffffff',
              color: '#166534',
              border: '1px solid #bbf7d0',
              borderRadius: '6px',
              fontSize: '0.8rem',
              fontWeight: 700,
              textDecoration: 'none'
            }}
          >
            <span>View Catalog</span>
            <ExternalLink size={13} />
          </a>
        </div>
      </div>

      <div style={actionsBarStyle}>
        <div style={searchContainerStyle}>
          <Search size={16} style={searchIconStyle} />
          <input 
            type="text" 
            placeholder="Filter catalogs by name or slug..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={searchInputStyle}
          />
        </div>
        <button onClick={onOpenBuilder} style={createButtonStyle}>
          <Plus size={16} /> Create Catalog
        </button>
      </div>

      <DataTable
        columns={catalogColumns}
        data={filteredCatalogs}
        isLoading={loading}
        emptyTitle="No catalogs found"
        emptyDescription="Create your first dynamic catalog using AI merchandising context and customized pricing rules."
        emptyActionLabel="Get Started"
        onEmptyAction={onOpenBuilder}
        expandableRender={(catalog) => {
          const isOwner = catalog.ownerId === ownerId || ownerType === 'admin';
          return (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', padding: '0.75rem 0' }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', fontWeight: 600 }}>Audience</div>
                <span style={badgeStyle}>{catalog.audience || catalog.targetAudience || '—'}</span>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', fontWeight: 600 }}>Views</div>
                <div style={{ fontSize: '0.85rem', color: '#202124', fontWeight: 500 }}>{catalog.views || 0}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', fontWeight: 600 }}>Leads</div>
                <div style={{ fontSize: '0.85rem', color: '#202124', fontWeight: 500 }}>
                  {catalog.leadCaptureCount > 0 && isOwner ? (
                    <button onClick={() => handleViewLeads(catalog)} style={leadsLinkButtonStyle}>
                      <Users size={12} /> {catalog.leadCaptureCount} leads
                    </button>
                  ) : (
                    catalog.leadCaptureCount || '0'
                  )}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', fontWeight: 600 }}>Last Updated</div>
                <div style={{ fontSize: '0.85rem', color: '#202124', fontWeight: 500 }}>
                  {catalog.updatedAt ? new Date(catalog.updatedAt).toLocaleDateString() : '—'}
                </div>
              </div>
            </div>
          );
        }}
      />

      {/* PREVIEW DRAWER */}
      {previewCatalog && (
        <div style={drawerOverlayStyle} onClick={() => setPreviewCatalog(null)}>
          <div style={drawerStyle} onClick={(e) => e.stopPropagation()}>
            <div style={drawerHeaderStyle}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#202124' }}>Preview: {previewCatalog.title}</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <a href={`/catalog/${previewCatalog.slug}`} target="_blank" rel="noopener noreferrer" style={{...createButtonStyle, backgroundColor: '#f1f3f4', color: '#1a73e8'}}>
                  <ExternalLink size={14} /> Open Tab
                </a>
                <button onClick={() => setPreviewCatalog(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '8px', display: 'flex', alignItems: 'center' }}>
                  <X size={20} color="#5f6368" />
                </button>
              </div>
            </div>
            <div style={drawerBodyStyle}>
              <iframe 
                src={`/catalog/${previewCatalog.slug}`} 
                title="Catalog Preview"
                style={{ width: '100%', height: '100%', border: 'none', backgroundColor: '#fff' }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// ── Styles (Google Cloud inspired) ──────────────────────────────────────────
const containerStyle = {
  background: 'var(--color-bg-surface)',
  borderRadius: '8px',
  border: '1px solid #dadce0',
  padding: '1.5rem',
  boxShadow: '0 1px 2px 0 rgba(60,64,67,0.1), 0 2px 6px 2px rgba(60,64,67,0.15)',
};

const headerStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '1rem',
  marginBottom: '1.5rem',
};

const titleStyle = {
  margin: 0,
  fontSize: '1.25rem',
  color: '#202124',
  fontWeight: 600,
};

const subtitleStyle = {
  margin: '0.25rem 0 0',
  fontSize: '0.85rem',
  color: '#5f6368',
};

const backButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.25rem',
  background: 'none',
  border: 'none',
  color: '#1a73e8',
  fontSize: '0.85rem',
  fontWeight: 500,
  cursor: 'pointer',
  padding: '0.5rem 0',
};

const actionsBarStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: '1.5rem',
  flexWrap: 'wrap',
  gap: '1rem',
};

const searchContainerStyle = {
  position: 'relative',
  flex: '1',
  maxWidth: '400px',
};

const searchIconStyle = {
  position: 'absolute',
  left: '12px',
  top: '50%',
  transform: 'translateY(-50%)',
  color: '#5f6368',
};

const searchInputStyle = {
  width: '100%',
  padding: '8px 12px 8px 36px',
  borderRadius: '4px',
  border: '1px solid #dadce0',
  fontSize: '0.85rem',
  outline: 'none',
};

const createButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.5rem',
  backgroundColor: '#1a73e8',
  color: 'var(--color-bg-surface)',
  border: 'none',
  padding: '8px 16px',
  borderRadius: '4px',
  fontWeight: 500,
  fontSize: '0.85rem',
  cursor: 'pointer',
};

const loadingStyle = {
  padding: '3rem',
  textAlign: 'center',
  color: '#5f6368',
  fontSize: '0.9rem',
};

const emptyStateStyle = {
  padding: '4rem 2rem',
  textAlign: 'center',
  color: '#5f6368',
};

const tableContainerStyle = {
  overflowX: 'auto',
};

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
};

const theadRowStyle = {
  borderBottom: '2px solid #dadce0',
};

const thStyle = {
  textAlign: 'left',
  padding: '12px 8px',
  fontSize: '0.8rem',
  fontWeight: 700,
  color: '#3c4043',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
};

const tbodyRowStyle = {
  borderBottom: '1px solid #e0e0e0',
  ':hover': {
    backgroundColor: 'var(--color-bg-app)',
  }
};

const tdStyle = {
  padding: '14px 8px',
  fontSize: '0.85rem',
  color: '#3c4043',
  verticalAlign: 'middle',
};

const linkStyle = {
  color: '#1a73e8',
  textDecoration: 'none',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
};

const badgeStyle = {
  backgroundColor: '#f1f3f4',
  color: '#3c4043',
  padding: '2px 8px',
  borderRadius: '4px',
  fontSize: '0.75rem',
  fontWeight: 500,
};

const statusBadgeStyle = {
  padding: '2px 8px',
  borderRadius: '4px',
  fontSize: '0.75rem',
  fontWeight: 600,
};

const actionButtonStyle = {
  background: 'none',
  border: 'none',
  color: '#5f6368',
  cursor: 'pointer',
  padding: '6px',
  borderRadius: '4px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  ':hover': {
    backgroundColor: '#f1f3f4',
  }
};

const actionButtonsGroupStyle = {
  display: 'flex',
  gap: '4px',
  justifyContent: 'flex-end',
};

const leadsLinkButtonStyle = {
  background: 'none',
  border: 'none',
  color: '#1a73e8',
  textDecoration: 'underline',
  cursor: 'pointer',
  padding: 0,
  fontSize: '0.85rem',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
};

const drawerOverlayStyle = {
  position: 'fixed',
  top: 0, left: 0, right: 0, bottom: 0,
  backgroundColor: 'rgba(9, 30, 66, 0.4)',
  zIndex: 1000,
  display: 'flex',
  justifyContent: 'flex-end',
};

const drawerStyle = {
  width: '100%',
  maxWidth: '800px',
  backgroundColor: '#fff',
  height: '100%',
  boxShadow: '-4px 0 16px rgba(0,0,0,0.1)',
  display: 'flex',
  flexDirection: 'column',
};

const drawerHeaderStyle = {
  padding: '1.5rem',
  borderBottom: '1px solid #dadce0',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
};

const drawerBodyStyle = {
  flex: 1,
  backgroundColor: '#f8f9fa',
};