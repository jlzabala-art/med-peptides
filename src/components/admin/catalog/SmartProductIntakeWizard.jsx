"use client";

import React, { useState } from 'react';
import { X, UploadCloud, ChevronRight, ChevronLeft, Save, Bot, CheckCircle, Sparkles } from '@/lib/icons';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { extractApiPeptidesFromImage } from '../../../services/atlasAiService';

export default function SmartProductIntakeWizard({
  isOpen,
  onClose,
  onAddProduct,
  mode = 'product',
  products = [],
}) {
  const [step, setStep] = useState(1);
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [formData, setFormData] = useState({
    parentProductId: '', // Used for variants
    name: '', // Used for products
    sku: '',
    type: 'finished_product',
    categoryId: 'peptide',
    category: 'peptide',
    format: 'Vial', // Variant
    size: '5mg', // Variant
    pricePerGram: 0,
    costPerGram: 0,
    supplier: 'Medipharm',
    stock: 0,
    reorderPoint: 20,
    missingCOA: false,
    missingSDS: false,
  });

  if (!isOpen) return null;

  const handleNext = () => setStep((prev) => Math.min(prev + 1, 3));
  const handlePrev = () => setStep((prev) => Math.max(prev - 1, 1));

  const handleAiUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsProcessingAI(true);
    const loadingToast = toast.loading('Atlas AI is scanning the document...');

    try {
      const items = await extractApiPeptidesFromImage(file);
      if (items && items.length > 0) {
        // Auto-fill with the first item found
        const first = items[0];
        setFormData((prev) => ({
          ...prev,
          name: first.peptideName || prev.name,
          pricePerGram: first.pricePerGram || prev.pricePerGram,
          sku: first.peptideName
            ? `SKU-${first.peptideName.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase().padEnd(3, 'X')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`
            : prev.sku,
        }));

        if (mode === 'variant') {
          // Try to auto-match a parent product based on name
          if (first.peptideName) {
            const match = products.find(
              (p) => p.name.toLowerCase() === first.peptideName.toLowerCase()
            );
            if (match) {
              setFormData((prev) => ({ ...prev, parentProductId: match.id }));
            }
          }
        }

        toast.success('Atlas AI extracted data successfully!', { id: loadingToast });
        handleNext(); // Move to step 2 automatically
      } else {
        toast.error("Atlas AI couldn't find peptide data.", { id: loadingToast });
      }
    } catch (err) {
      console.error(err);
      toast.error(err.message || 'Failed to process image.', { id: loadingToast });
    } finally {
      setIsProcessingAI(false);
    }
  };

  const handleSave = async () => {
    if (mode === 'variant' && !formData.parentProductId) {
      toast.error('Please select a parent product.');
      return;
    }
    if (mode === 'product' && !formData.name) {
      toast.error('Please enter a product name.');
      return;
    }

    let finalData = { ...formData, _mode: mode };
    
    // Ensure unique SKU if missing
    if (!finalData.sku || finalData.sku.trim() === '') {
       const baseName = mode === 'variant' ? (finalData.format || 'VAR') : (finalData.name || 'UNK');
       const prefix = baseName.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase().padEnd(3, 'X');
       const randomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
       finalData.sku = `SKU-${prefix}-${randomCode}`;
    }

    if (onAddProduct) {
      const success = await onAddProduct(finalData);
      if (success) onClose();
    } else {
      toast.success(`${mode === 'variant' ? 'Variant' : 'Product'} added successfully!`);
      onClose();
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          background: 'white',
          width: '90%',
          maxWidth: '600px',
          borderRadius: '12px',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
        }}
      >
        {/* Premium AI Header */}
        <div
          style={{
            padding: '1.5rem',
            background: 'linear-gradient(to right, #ffffff, #f3e8ff)',
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            position: 'relative'
          }}
        >
          {/* Subtle top border gradient */}
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(to right, #8b5cf6, #d946ef)' }} />
          <h2
            style={{
              margin: 0,
              fontSize: '1.25rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            {step === 1 && <Sparkles size={22} color="#8b5cf6" style={{ filter: 'drop-shadow(0 2px 4px rgba(139, 92, 246, 0.3))' }} />}
            {step === 1
              ? 'Atlas AI Document Scanner'
              : step === 2
                ? 'Basic Details'
                : 'Regulatory & Inventory'}
            <span
              style={{
                fontSize: '0.8rem',
                background: '#f1f5f9',
                color: '#64748b',
                padding: '2px 8px',
                borderRadius: '12px',
                fontWeight: 500,
              }}
            >
              {mode === 'variant' ? 'New Variant' : 'New Product'}
            </span>
          </h2>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.5rem' }}
          >
            <X size={20} color="#6b7280" />
          </button>
        </div>

        {/* Progress Bar */}
        <div style={{ display: 'flex', height: '4px', background: '#f3f4f6' }}>
          <div
            style={{
              width: `${(step / 3) * 100}%`,
              background: '#8b5cf6',
              transition: 'width 0.3s ease',
            }}
          ></div>
        </div>

        {/* Body */}
        <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
          {step === 1 && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1.5rem',
                textAlign: 'center',
              }}
            >
              <p style={{ color: '#4b5563', margin: 0, fontSize: '0.95rem', lineHeight: '1.5' }}>
                Drop a Price List, Supplier Document, or Invoice here.<br/> 
                <span style={{ fontWeight: 600, color: '#8b5cf6' }}>Atlas AI</span> will magically extract product details like {mode === 'variant' ? 'variant names' : 'product names'} and pricing.
              </p>

              <label
                style={{
                  border: '2px dashed #a78bfa',
                  borderRadius: '12px',
                  padding: '4rem 2rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '1rem',
                  cursor: 'pointer',
                  width: '100%',
                  background: 'linear-gradient(to bottom, #ffffff, #f5f3ff)',
                  boxShadow: 'inset 0 2px 10px rgba(139, 92, 246, 0.05)',
                  transition: 'all 0.2s',
                }}
                onMouseOver={(e) => { e.currentTarget.style.borderColor = '#8b5cf6'; e.currentTarget.style.background = '#f5f3ff'; }}
                onMouseOut={(e) => { e.currentTarget.style.borderColor = '#a78bfa'; e.currentTarget.style.background = 'linear-gradient(to bottom, #ffffff, #f5f3ff)'; }}
              >
                {isProcessingAI ? (
                  <div
                    className="spinner"
                    style={{
                      width: '30px',
                      height: '30px',
                      border: '3px solid #e5e7eb',
                      borderTopColor: '#8b5cf6',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite',
                    }}
                  ></div>
                ) : (
                  <>
                    <UploadCloud size={40} color="#9ca3af" />
                    <span style={{ color: '#4b5563', fontWeight: 500 }}>
                      Click or drag file to upload
                    </span>
                    <span style={{ color: '#9ca3af', fontSize: '0.875rem' }}>
                      PNG, JPG, PDF up to 10MB
                    </span>
                  </>
                )}
                <input
                  type="file"
                  style={{ display: 'none' }}
                  accept="image/*,.pdf"
                  onChange={handleAiUpload}
                  disabled={isProcessingAI}
                />
              </label>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%' }}>
                <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }}></div>
                <span style={{ color: '#9ca3af', fontSize: '0.875rem', fontWeight: 500 }}>OR</span>
                <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }}></div>
              </div>

              <button
                onClick={handleNext}
                style={{ 
                  width: '100%', 
                  padding: '0.75rem', 
                  background: 'transparent',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  color: '#475569',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f1f5f9'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                Skip Auto-Fill (Manual Entry)
              </button>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {mode === 'product' ? (
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <div style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
                      Product Name
                    </label>
                    <input
                      type="text"
                      className="input"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. BPC-157"
                      style={{
                        padding: '0.6rem',
                        borderRadius: '6px',
                        border: '1px solid #d1d5db',
                      }}
                    />
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
                      Category (Canonical)
                    </label>
                    <select
                      className="input"
                      value={formData.categoryId || formData.category}
                      onChange={(e) => setFormData({ ...formData, categoryId: e.target.value, category: e.target.value })}
                      style={{
                        padding: '0.6rem',
                        borderRadius: '6px',
                        border: '1px solid #d1d5db',
                      }}
                    >
                      <option value="peptide">🧬 Peptides</option>
                      <option value="supplement">🌿 Supplements</option>
                      <option value="hormone">⚡ Hormones</option>
                      <option value="diagnostic_test">🧪 Diagnostic Tests</option>
                      <option value="raw_material">⚖️ Bulk API Raw Materials</option>
                      <option value="consumable">💉 Consumables & Supplies</option>
                      <option value="skincare">✨ Skincare & Cosmeceuticals</option>
                      <option value="bundle">📦 Bundles & Kits</option>
                      <option value="service">📋 Clinical Services</option>
                      <option value="equipment">🔬 Lab Equipment</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
                    Parent Product
                  </label>
                  <select
                    className="input"
                    value={formData.parentProductId}
                    onChange={(e) => setFormData({ ...formData, parentProductId: e.target.value })}
                    style={{ padding: '0.6rem', borderRadius: '6px', border: '1px solid #d1d5db' }}
                  >
                    <option value="">-- Select Parent Product --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
                    SKU
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="PEP-001"
                    style={{ padding: '0.6rem', borderRadius: '6px', border: '1px solid #d1d5db' }}
                  />
                </div>
                {mode === 'variant' && (
                  <>
                    <div
                      style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
                    >
                      <label style={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
                        Format
                      </label>
                      <select
                        className="input"
                        value={formData.format}
                        onChange={(e) => setFormData({ ...formData, format: e.target.value })}
                        style={{
                          padding: '0.6rem',
                          borderRadius: '6px',
                          border: '1px solid #d1d5db',
                        }}
                      >
                        <option>Vial</option>
                        <option>Capsule</option>
                        <option>Cream</option>
                        <option>Nasal Spray</option>
                      </select>
                    </div>
                    <div
                      style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
                    >
                      <label style={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
                        Size/Strength
                      </label>
                      <input
                        type="text"
                        className="input"
                        value={formData.size}
                        onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                        placeholder="5mg"
                        style={{
                          padding: '0.6rem',
                          borderRadius: '6px',
                          border: '1px solid #d1d5db',
                        }}
                      />
                    </div>
                  </>
                )}
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
                    Cost /g ($)
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={formData.costPerGram}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setFormData({ ...formData, costPerGram: isNaN(val) ? 0 : val });
                    }}
                    style={{ padding: '0.6rem', borderRadius: '6px', border: '1px solid #d1d5db' }}
                  />
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
                    Retail Price /g ($)
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={formData.pricePerGram}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setFormData({ ...formData, pricePerGram: isNaN(val) ? 0 : val });
                    }}
                    style={{ padding: '0.6rem', borderRadius: '6px', border: '1px solid #d1d5db' }}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
                  Supplier
                </label>
                <select
                  className="input"
                  value={formData.supplier}
                  onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                  style={{ padding: '0.6rem', borderRadius: '6px', border: '1px solid #d1d5db' }}
                >
                  <option>Medipharm</option>
                  <option>Atlas Bio Labs</option>
                  <option>SinoPeptides</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
                    Initial Stock
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={formData.stock}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setFormData({ ...formData, stock: isNaN(val) ? 0 : val });
                    }}
                    style={{ padding: '0.6rem', borderRadius: '6px', border: '1px solid #d1d5db' }}
                  />
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
                    Reorder Point
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={formData.reorderPoint}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setFormData({ ...formData, reorderPoint: isNaN(val) ? 0 : val });
                    }}
                    style={{ padding: '0.6rem', borderRadius: '6px', border: '1px solid #d1d5db' }}
                  />
                </div>
              </div>

              <div
                style={{
                  background: '#fef3c7',
                  borderRadius: '8px',
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                  border: '1px solid #fde68a',
                }}
              >
                <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: '#92400e' }}>
                  Regulatory Compliance
                </h4>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    color: '#92400e',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={formData.missingCOA}
                    onChange={(e) => setFormData({ ...formData, missingCOA: e.target.checked })}
                  />
                  Flag as Missing COA (Will lower Health Score)
                </label>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    color: '#92400e',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={formData.missingSDS}
                    onChange={(e) => setFormData({ ...formData, missingSDS: e.target.checked })}
                  />
                  Flag as Missing SDS
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderTop: '1px solid #e5e7eb',
            display: 'flex',
            justifyContent: 'space-between',
            background: '#f9fafb',
          }}
        >
          <button
            onClick={handlePrev}
            disabled={step === 1}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              background: 'white',
              color: step === 1 ? '#9ca3af' : '#374151',
              cursor: step === 1 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              fontWeight: 500,
            }}
          >
            <ChevronLeft size={16} /> Back
          </button>

          {step < 3 ? (
            <button
              onClick={handleNext}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                border: 'none',
                background: '#8b5cf6',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontWeight: 500,
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
              }}
            >
              Next <ChevronRight size={16} />
            </button>
          ) : (
            <button
              onClick={handleSave}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                border: 'none',
                background: '#10b981',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontWeight: 500,
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
              }}
            >
              <Save size={16} /> Save {mode === 'variant' ? 'Variant' : 'Product'}
            </button>
          )}
        </div>
      </div>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
