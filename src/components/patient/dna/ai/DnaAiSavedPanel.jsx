'use client';

import React from 'react';
import { BookmarkCheck, Search, Cloud } from 'lucide-react';
import DnaAdherenceRing from '../DnaAdherenceRing';
import DnaNutritionVerdictCard from '../DnaNutritionVerdictCard';
import { shareViaWhatsApp } from './dnaAiCopy';

/**
 * Reusable Saved Scans panel with 7-Day Adherence Ring, Search & Traffic-Light filters.
 * Rendered inside the Saved tab on Mobile/Drawer, or persistently in the Left Sidebar on Desktop.
 */
export default function DnaAiSavedPanel({
  copy,
  language,
  audienceMode,
  savedScansState,
  onAddGroceryItem,
  isGroceryItemChecked,
  compact = true,
}) {
  const {
    savedScans,
    filteredSavedScans,
    cloudSynced,
    savedFilter,
    setSavedFilter,
    savedSearch,
    setSavedSearch,
    deleteSavedScan,
    clearAllSavedScans,
  } = savedScansState;

  if (savedScans.length === 0) {
    return (
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e8eaed',
          borderRadius: '10px',
          padding: '20px 14px',
          textAlign: 'center',
        }}
      >
        <BookmarkCheck size={24} color="#5f6368" style={{ marginBottom: '6px' }} />
        <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#202124', marginBottom: '4px' }}>
          {copy.savedEmptyTitle}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#5f6368', lineHeight: 1.5 }}>
          {copy.savedEmptyBody}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <DnaAdherenceRing
        savedScans={savedScans}
        language={language}
        isNutritionist={audienceMode === 'nutritionist'}
      />

      {/* Search + Traffic-Light Filter Bar */}
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e8eaed',
          borderRadius: '10px',
          padding: '8px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Search size={14} color="#5f6368" style={{ flexShrink: 0 }} />
          <input
            type="text"
            value={savedSearch}
            onChange={(e) => setSavedSearch(e.target.value)}
            placeholder={copy.savedSearchPlaceholder}
            style={{
              flex: 1,
              minWidth: 0,
              border: 'none',
              outline: 'none',
              fontSize: '16px',
              color: '#202124',
              background: 'transparent',
            }}
          />
          {cloudSynced && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '0.65rem',
                fontWeight: 600,
                color: '#137333',
                backgroundColor: '#e6f4ea',
                padding: '2px 7px',
                borderRadius: '999px',
                flexShrink: 0,
              }}
            >
              <Cloud size={11} />
              <span>{copy.savedSynced}</span>
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '5px' }}>
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
            {[
              { id: 'ALL', label: copy.filterAll },
              { id: 'GREEN', label: copy.filterGreen },
              { id: 'AMBER', label: copy.filterAmber },
              { id: 'RED', label: copy.filterRed },
            ].map((f) => {
              const active = savedFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSavedFilter(f.id)}
                  style={{
                    minHeight: '28px',
                    padding: '2px 9px',
                    borderRadius: '999px',
                    border: '1px solid',
                    borderColor: active ? '#1a73e8' : '#dadce0',
                    backgroundColor: active ? '#e8f0fe' : '#f8f9fa',
                    color: active ? '#1a73e8' : '#5f6368',
                    fontSize: '0.70rem',
                    fontWeight: active ? 700 : 600,
                    cursor: 'pointer',
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={clearAllSavedScans}
            style={{
              border: 'none',
              backgroundColor: 'transparent',
              color: '#5f6368',
              padding: '3px 6px',
              minHeight: '28px',
              fontSize: '0.69rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {copy.clearSaved}
          </button>
        </div>
      </div>

      {filteredSavedScans.length === 0 ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8eaed',
            borderRadius: '10px',
            padding: '16px',
            textAlign: 'center',
            fontSize: '0.76rem',
            color: '#5f6368',
          }}
        >
          {copy.savedNoMatch}
        </div>
      ) : (
        filteredSavedScans.map((rec) => (
          <div key={rec.id}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '3px',
                paddingInline: '2px',
              }}
            >
              <span className="dna-bidi-ltr" style={{ fontSize: '0.67rem', color: '#5f6368' }}>
                {rec.scannedAt
                  ? new Date(rec.scannedAt).toLocaleDateString(
                      language === 'es' ? 'es-ES' : language === 'ar' ? 'ar-AE' : 'en-US'
                    )
                  : ''}
              </span>
              <button
                type="button"
                aria-label="Remove saved scan"
                onClick={() => deleteSavedScan(rec.id)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#5f6368',
                  cursor: 'pointer',
                  padding: '2px 6px',
                  fontSize: '0.78rem',
                }}
              >
                ×
              </button>
            </div>
            <DnaNutritionVerdictCard
              verdict={rec.verdict}
              language={language}
              onAddGroceryItem={onAddGroceryItem}
              isGroceryItemChecked={isGroceryItemChecked}
              chefShareText={rec.chefShareText}
              onShareChef={shareViaWhatsApp}
              compact={compact}
            />
          </div>
        ))
      )}
    </div>
  );
}
