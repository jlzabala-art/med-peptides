'use client';

import React from 'react';
import { ShoppingBag, Check, RotateCcw } from 'lucide-react';

/**
 * Mobile-Ready Interactive Supermarket Grocery Checklist
 * Sourced for Doha / Qatar supermarkets (Monoprix, Lulu, Carrefour).
 * Automatically persisted to localStorage per patient sample code.
 */
export default function DnaGroceryChecklist({
  supermarketGroceryList = [],
  checkedGroceryItems = {},
  onToggleItem,
  onResetList
}) {
  const checkedCount = Object.values(checkedGroceryItems).filter(Boolean).length;
  const totalItems = supermarketGroceryList.reduce((acc, cat) => acc + (cat.items?.length || 0), 0);
  const progressPct = totalItems > 0 ? Math.min(100, Math.round((checkedCount / totalItems) * 100)) : 0;
  const hasChecked = Object.values(checkedGroceryItems).some(Boolean);

  return (
    <div
      className="dna-section-card"
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '8px',
        border: '1px solid #dadce0',
        padding: '20px',
        boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.85rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#e8f0fe', color: '#1a73e8', border: '1px solid #d2e3fc', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              CHAPTER 5 · MOBILE-READY SHOPPING GUIDE (AUTO-SAVED)
            </span>
            <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#5f6368' }}>
              Monoprix, Lulu &amp; Carrefour Qatar Ready
            </span>
          </div>
          <h3 style={{ fontSize: '1.20rem', fontWeight: 600, color: '#202124', margin: '2px 0 4px 0' }}>
            Patient Supermarket Grocery Checklist
          </h3>
          <p style={{ margin: 0, fontSize: '0.84rem', color: '#5f6368' }}>
            Tap each item on your phone as you place it into your supermarket shopping cart (saved automatically on your device).
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', backgroundColor: '#f1f3f4', border: '1px solid #dadce0', padding: '6px 12px', minHeight: '40px', borderRadius: '6px', fontSize: '0.76rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: '#202124' }}>
            <Check size={13} color="#1e8e3e" />
            <span>{checkedCount} / {totalItems} checked</span>
          </div>
          {hasChecked && (
            <button
              type="button"
              onClick={onResetList}
              className="gcp-btn-secondary"
              style={{ fontSize: '0.74rem', padding: '6px 12px', minHeight: '40px' }}
            >
              <RotateCcw size={12} />
              <span>Reset List</span>
            </button>
          )}
        </div>
      </div>

      {/* Slim Shopping Progress Bar */}
      {totalItems > 0 && (
        <div style={{ height: '4px', width: '100%', backgroundColor: '#e8eaed', borderRadius: '999px', overflow: 'hidden', marginBottom: '1.15rem' }}>
          <div
            style={{
              height: '100%',
              width: `${progressPct}%`,
              backgroundColor: '#1e8e3e',
              transition: 'width 0.2s ease'
            }}
          />
        </div>
      )}

      <div className="gcp-odd-grid-scope">
        <div className="gcp-even-grid--4">
          {supermarketGroceryList.map((cat, cIdx) => (
            <div key={cIdx} style={{ backgroundColor: '#f8f9fa', border: '1px solid #dadce0', borderRadius: '8px', padding: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', borderBottom: '1px solid #e8eaed', paddingBottom: '8px' }}>
                <ShoppingBag size={15} color="#1a73e8" style={{ flexShrink: 0 }} />
                <strong style={{ fontSize: '0.84rem', color: '#202124', fontWeight: 600 }}>
                  {cat.category}
                </strong>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {cat.items?.map((item, iIdx) => {
                  const key = `${cIdx}_${iIdx}`;
                  const isChecked = Boolean(checkedGroceryItems[key]);
                  return (
                    <label
                      key={iIdx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        minHeight: '44px',
                        fontSize: '0.84rem',
                        color: isChecked ? '#80868b' : '#202124',
                        textDecoration: isChecked ? 'line-through' : 'none',
                        cursor: 'pointer',
                        padding: '8px 10px',
                        borderRadius: '6px',
                        backgroundColor: isChecked ? '#f1f3f4' : '#ffffff',
                        border: '1px solid #e8eaed',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => onToggleItem?.(key)}
                        style={{ width: '18px', height: '18px', flexShrink: 0, cursor: 'pointer', accentColor: '#1a73e8' }}
                      />
                      <span>{item}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
