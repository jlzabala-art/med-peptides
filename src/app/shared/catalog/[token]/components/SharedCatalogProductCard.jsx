'use client';

import React from 'react';
import { Package, CheckCircle2, ClipboardList, ExternalLink, FlaskConical, FileText } from 'lucide-react';
import ProductPresentationIcon from '@/components/ui/ProductPresentationIcon';
import { sortVariantsAscending } from '@/utils/variantSorter';
import { getFdaPeptideStatus } from '@/data/fdaPeptidesRegistry';

/**
 * SharedCatalogProductCard — Renders a single product card with all its variants,
 * pricing boxes, kit/unit counters, optional clinical protocol badges, and
 * zero-economic clinical information request micro-form.
 */
export default function SharedCatalogProductCard({
  prod,
  includePrices,
  fxMultiplier,
  currentCurrency,
  currencySymbol,
  packagingMode,
  cart,
  updateQuantity,
  showProtocolsUnderProducts,
  protocols,
  catalogMeta,
  hideMasterImage = false,
  isPeptideCatalog: _IS_PEPTIDE_CATALOG = true,
  isPriceListOnly = false,
  t,
}) {
  const cleanVariants = React.useMemo(() => {
    return sortVariantsAscending(prod?.variants || [], true);
  }, [prod.variants]);

  const startingPrice = (prod.minPrice > 0 ? prod.minPrice : (cleanVariants[0]?.price || 0)) * fxMultiplier;

  const isProductCosmetic = React.useMemo(() => {
    const slug = String(prod?.slug || prod?.id || '').toLowerCase();
    const cat = String(prod?.category || prod?.categoryId || '').toLowerCase();
    const type = String(prod?.productType || prod?.type || '').toLowerCase();
    const name = String(prod?.canonicalName || prod?.name || prod?.title || '').toLowerCase();
    const brand = String(prod?.brand || prod?.supplierId || '').toLowerCase();

    if (slug.includes('colvita') || name.includes('colvita')) return false;

    return (
      Boolean(prod?.is_cosmetic) ||
      Boolean(prod?.isCosmetic) ||
      slug.startsWith('colway-') ||
      brand.includes('colway') ||
      cat === 'cosmetics' || cat === 'cosmetic' || cat.includes('skincare') || cat.includes('trichology') ||
      type === 'cosmetic' || type === 'cosmetics' ||
      name.includes('shampoo') || name.includes('conditioner') ||
      name.includes('blue diamond') || name.includes('peeling') ||
      name.includes('lip care') || name.includes('wash gel')
    );
  }, [prod]);

  const isProductDiagnostic = React.useMemo(() => {
    const slug = String(prod?.slug || prod?.id || '').toLowerCase();
    const cat = String(prod?.category || '').toLowerCase();
    const name = String(prod?.canonicalName || prod?.name || '').toLowerCase();
    return (
      slug.includes('eterna') || slug.includes('bloodo') ||
      slug.includes('diagnostic') || cat.includes('diagnostic') ||
      name.includes('epigenetic age') || name.includes('diagnostic test')
    );
  }, [prod]);

  const isProductPeptide = React.useMemo(() => {
    if (isProductCosmetic || isProductDiagnostic) return false;
    const slug = String(prod?.slug || prod?.id || '').toLowerCase();
    const type = String(prod?.productType || prod?.type || '').toLowerCase();
    if (slug.includes('bacteriostatic') || slug.includes('bac-water') || type === 'solvent') return false;
    if (slug.includes('colvita')) return false;
    return true;
  }, [isProductCosmetic, isProductDiagnostic, prod]);

  const fdaStatus = React.useMemo(() => isProductPeptide ? getFdaPeptideStatus(prod) : null, [prod, isProductPeptide]);

  const resolvedSupplier = React.useMemo(() => {
    const rawProdSupp = prod?.supplierId || prod?.variants?.[0]?.supplierId || prod?.supplier || prod?.variants?.[0]?.supplier;
    const rawCatSupp = catalogMeta?.supplierId || catalogMeta?.catalogueFilter || catalogMeta?.supplierFilter;
    const suppCandidate = rawCatSupp || rawProdSupp || '';
    const norm = String(suppCandidate).toLowerCase();
    if (norm.includes('magenta')) return 'supplier-magenta';
    if (norm.includes('lotusland') || norm.includes('atlas')) return 'supplier-lotusland';
    if (rawCatSupp && rawCatSupp !== 'all') return rawCatSupp;
    if (rawProdSupp) return rawProdSupp;
    return 'supplier-lotusland';
  }, [prod, catalogMeta]);

  const catalogContextQuery = React.useMemo(() => {
    const p = [];
    const tier = catalogMeta?.priceSource || catalogMeta?.priceTier || '';
    if (tier) p.push(`tier=${encodeURIComponent(tier)}`);
    if (catalogMeta?.catalogId) p.push(`cat=${encodeURIComponent(catalogMeta.catalogId)}`);
    if (catalogMeta?.priceMarkupPercent) p.push(`markup=${encodeURIComponent(catalogMeta.priceMarkupPercent)}`);
    if (currentCurrency) p.push(`cur=${encodeURIComponent(currentCurrency)}`);
    return p.length > 0 ? `&${p.join('&')}` : '';
  }, [catalogMeta, currentCurrency]);

  const monographLabel = React.useMemo(() => {
    if (isProductCosmetic) {
      return 'Product Sheet ↗';
    }
    if (isProductDiagnostic) {
      return 'Biomarker Sheet ↗';
    }
    if (resolvedSupplier.includes('magenta')) {
      return t ? t('product.officialMonographMagenta', 'Monograph (Magenta) ↗') : 'Monograph (Magenta) ↗';
    }
    return t ? t('product.officialMonograph', 'Monograph (Atlas Services) ↗') : 'Monograph (Atlas Services) ↗';
  }, [resolvedSupplier, isProductCosmetic, isProductDiagnostic, t]);

  function getRelatedProtocols(product, allProtocols) {
    if (!allProtocols || allProtocols.length === 0 || !product) return [];
    const prodNameLower = (product.canonicalName || product.name || '').toLowerCase().trim();
    const prodSlugLower = (product.slug || product.id || '').toLowerCase().trim();
    const cleanTokens = prodNameLower
      .replace(/[^a-z0-9\s-]/gi, ' ')
      .split(/\s+/)
      .filter(t => t.length > 2 && !['vial', 'mg', 'peptide', 'blend', 'spray', 'capsule', 'pen', 'solution'].includes(t));

    return allProtocols.filter(proto => {
      const compounds = Array.isArray(proto.compounds) ? proto.compounds : [];
      const hasMatchingCompound = compounds.some(c => {
        const cName = (typeof c === 'string' ? c : (c?.name || c?.drugName || '')).toLowerCase();
        if (!cName) return false;
        if (cName.includes(prodNameLower) || prodNameLower.includes(cName)) return true;
        return cleanTokens.some(tok => cName.includes(tok));
      });
      if (hasMatchingCompound) return true;
      const titleLower = (proto.title || '').toLowerCase();
      if (titleLower.includes(prodNameLower) || (prodSlugLower && titleLower.includes(prodSlugLower))) return true;
      if (cleanTokens.length > 0 && cleanTokens.some(tok => titleLower.includes(tok))) return true;
      return false;
    });
  }

  // ── BRANCH A: GOOGLE CLOUD CONSOLE DUAL-PANE MASTER-DETAIL (EXPANDED ROW) ──
  if (hideMasterImage) {
    return (
      <div className="gcp-catalog-master-detail">
        {/* ── LEFT COLUMN: CLINICAL DOSSIER & METADATA ── */}
        <div className="gcp-dossier-column">
          <div className="gcp-dossier-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileText size={14} color="#003666" />
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Clinical Dossier & Specs
              </span>
            </div>
            <span style={{
              fontSize: '0.68rem',
              fontWeight: 700,
              backgroundColor: '#f1f5f9',
              color: '#475569',
              padding: '1.5px 6px',
              borderRadius: '4px',
              textTransform: 'uppercase'
            }}>
              {prod.category || 'Clinical'}
            </span>
          </div>

          {prod.description ? (
            <p className="gcp-dossier-description">
              {prod.description}
            </p>
          ) : (
            <p className="gcp-dossier-description" style={{ fontStyle: 'italic', color: '#94a3b8' }}>
              Formulation monograph and dosing specifications available in official technical sheet.
            </p>
          )}

          {/* Structured Key Attributes Table */}
          <div className="gcp-dossier-attributes">
            <div className="gcp-dossier-attr-row">
              <span className="attr-label">Formulation Type:</span>
              <span className="attr-val">{prod.category || 'Therapeutic'}</span>
            </div>
            {prod.purity && (
              <div className="gcp-dossier-attr-row">
                <span className="attr-label">Analytical Purity:</span>
                <span className="attr-val" style={{ color: '#16a34a' }}>{prod.purity}</span>
              </div>
            )}
            <div className="gcp-dossier-attr-row">
              <span className="attr-label">Available Presentations:</span>
              <span className="attr-val">{cleanVariants.length} format{cleanVariants.length > 1 ? 's' : ''}</span>
            </div>
            {isProductCosmetic && (
              <div className="gcp-dossier-attr-row">
                <span className="attr-label">EU Regulatory:</span>
                <span className="attr-val" style={{ color: '#16a34a' }}>CPNP (EC No 1223/2009)</span>
              </div>
            )}
            {isProductPeptide && fdaStatus && (
              <div className="gcp-dossier-attr-row">
                <span className="attr-label">FDA Regulatory:</span>
                <span className="attr-val">{fdaStatus.shortBadge}</span>
              </div>
            )}
          </div>

          <div style={{ marginTop: 'auto', paddingTop: '8px' }}>
            <a
              href={`/p/${encodeURIComponent(prod.slug || prod.id)}?supplier=${resolvedSupplier}${catalogContextQuery}`}
              target="_blank"
              rel="noopener noreferrer"
              className="gcp-dossier-monograph-link"
              title={monographLabel}
            >
              <ExternalLink size={12} />
              <span>{monographLabel}</span>
            </a>
          </div>
        </div>

        {/* ── RIGHT COLUMN: HIGH-DENSITY FORMATS TABLE ── */}
        <div className="gcp-formats-table-column">
          <div className="gcp-formats-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Package size={14} color="#003666" />
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {t ? t('product.availableFormats', 'Available Formats & Dosages') : 'Available Formats & Dosages'} ({cleanVariants.length})
              </span>
            </div>
            <span style={{
              fontSize: '0.68rem',
              color: '#0284c7',
              fontWeight: 700,
              backgroundColor: '#eff6ff',
              border: '1px solid #bfdbfe',
              padding: '1.5px 6px',
              borderRadius: '4px'
            }}>
              Verified Analytical Grade
            </span>
          </div>

          {/* Desktop Column Header (≥ 768px) */}
          <div className="gcp-format-table-col-header">
            <div className="col-format">Format & Presentation</div>
            <div className="col-single">Single Unit (1–9)</div>
            <div className="col-pack">Volume Pack ×10 Units</div>
          </div>

          {/* Format Rows */}
          <div className="gcp-format-rows-container">
            {cleanVariants.map((v, vIdx) => {
              const displayPrice = (v.price > 0 ? v.price : 0) * fxMultiplier;
              const tier10Rate = (v.tier10UnitPrice && v.tier10UnitPrice > 0 ? v.tier10UnitPrice : (v.price > 0 ? v.price * 0.9 : 0)) * fxMultiplier;
              const kitDisplayPrice = (v.kitPrice && v.kitPrice > 0 ? v.kitPrice : tier10Rate * 10) * fxMultiplier;

              const formatLower = (v.presentation || prod.dosageForm || '').toLowerCase();
              const unitPlural = formatLower.includes('pen') ? 'Pens'
                : formatLower.includes('spray') ? 'Sprays'
                : (formatLower.includes('capsule') || formatLower.includes('bottle') || formatLower.includes('jar') || formatLower.includes('tube') || formatLower.includes('stick') || formatLower.includes('cream') || formatLower.includes('gel')) ? 'Units'
                : (formatLower.includes('serum') || formatLower.includes('topical')) ? 'Units'
                : (formatLower.includes('vial') ? 'Vials' : 'Units');

              const savingsPct = displayPrice > 0 && tier10Rate > 0 && tier10Rate < displayPrice
                ? Math.round((1 - (tier10Rate / displayPrice)) * 100)
                : 0;

              const stockRaw = (v.stockType || v.availability || prod.stockType || 'on_demand').toLowerCase();
              const isOutOfStock = stockRaw.includes('out') || stockRaw.includes('agotado');
              const isDemand = stockRaw.includes('demand') || stockRaw.includes('pedido') || !stockRaw;

              const showUnits = packagingMode === 'all' || packagingMode === 'units';
              const showKits = (packagingMode === 'all' || packagingMode === 'kits') && kitDisplayPrice > 0;
              const kitsInCart = Math.floor((cart[v.id]?.quantity || 0) / 10);
              const unitSingular = (v.presentation || prod.dosageForm || 'unit').toLowerCase();

              return (
                <div key={v.id || vIdx} className="gcp-format-row">
                  {/* Format Identity */}
                  <div className="col-format">
                    <ProductPresentationIcon
                      product={prod}
                      variant={v}
                      size="sm"
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="format-title">{v.dosage || v.name || 'Standard Presentation'}</div>
                      <div className="format-meta">
                        <span style={{ textTransform: 'capitalize' }}>Format: {v.presentation || (prod.category === 'cosmetics' ? 'Dermocosmetic' : 'Unit')}</span>
                        <span>•</span>
                        {isOutOfStock ? (
                          <span style={{ color: '#dc2626', fontWeight: 700 }}>🔴 Out of Stock</span>
                        ) : isDemand ? (
                          <span style={{ color: '#d97706', fontWeight: 600 }}>🟡 On Demand (3–7 Days)</span>
                        ) : (
                          <span style={{ color: '#16a34a', fontWeight: 600 }}>🟢 In Stock</span>
                        )}
                        {v.warehouseStock?.uk?.available && (
                          <span style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: 4, padding: '1px 5px', fontSize: '0.68rem', fontWeight: 700 }}>
                            UK Stock
                          </span>
                        )}
                        <span>•</span>
                        <a
                          href={`/p/${encodeURIComponent(prod.slug || prod.id)}?supplier=${resolvedSupplier}${v.dosage ? `&dose=${encodeURIComponent(v.dosage)}` : ''}${v.presentation ? `&presentation=${encodeURIComponent(v.presentation)}` : ''}${catalogContextQuery}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="pds-variant-protocol-pill"
                          title={t ? t('product.protocolDilution', 'Protocol & Dilution') : 'Protocol & Dilution'}
                        >
                          <FlaskConical size={11} />
                          <span>{t ? t('product.protocolDilution', 'Protocol & Dilution') : 'Protocol & Dilution'}</span>
                          <ExternalLink size={10} style={{ marginLeft: 2 }} />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Single Unit (Desktop View) */}
                  {includePrices && showUnits && (
                    <div className="col-single">
                      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '3px' }}>
                          <span style={{ fontSize: '0.94rem', fontWeight: 800, color: '#003666', lineHeight: 1.1 }}>
                            {currencySymbol}{displayPrice.toFixed(2)}
                          </span>
                          <span style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: 600 }}>
                            / {unitSingular}
                          </span>
                        </div>
                      </div>
                      {!isPriceListOnly && typeof updateQuantity === 'function' && (
                        <div className="gcp-stepper">
                          <button
                            type="button"
                            onClick={() => updateQuantity(v, prod, -1)}
                            disabled={!cart[v.id]?.quantity}
                            className="stepper-btn"
                            title="Decrease 1 Unit"
                          >
                            -
                          </button>
                          <span className="stepper-qty">{cart[v.id]?.quantity || 0}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(v, prod, 1)}
                            className="stepper-btn stepper-btn-primary"
                            title="Add 1 Unit"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Volume Pack ×10 (Desktop View) */}
                  {includePrices && showKits && (
                    <div className="col-pack">
                      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '3px' }}>
                          <span style={{ fontSize: '0.94rem', fontWeight: 800, color: '#15803d', lineHeight: 1.1 }}>
                            {currencySymbol}{kitDisplayPrice.toFixed(2)}
                          </span>
                          <span style={{ fontSize: '0.65rem', color: '#166534', fontWeight: 600 }}>
                            / pack
                          </span>
                          {savingsPct > 0 && (
                            <span style={{ backgroundColor: '#16a34a', color: '#ffffff', fontSize: '0.55rem', padding: '1px 4px', borderRadius: '3px', fontWeight: 800 }}>
                              -{savingsPct}%
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.64rem', color: '#15803d', fontWeight: 650 }}>
                          ({currencySymbol}{tier10Rate.toFixed(2)}/ea)
                        </div>
                      </div>

                      {!isPriceListOnly && typeof updateQuantity === 'function' && (
                        <div>
                          {kitsInCart >= 1 ? (
                            <div className="gcp-stepper gcp-stepper-kit">
                              <button
                                type="button"
                                onClick={() => updateQuantity(v, prod, -10)}
                                className="stepper-btn stepper-btn-kit"
                                title="Remove 1 Kit (-10)"
                              >
                                -
                              </button>
                              <span className="stepper-qty stepper-qty-kit">{kitsInCart} Kit{kitsInCart > 1 ? 's' : ''}</span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(v, prod, 10)}
                                className="stepper-btn stepper-btn-kit-add"
                                title="Add 1 Kit (+10)"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => updateQuantity(v, prod, 10)}
                              className="gcp-add-kit-btn"
                            >
                              + Add Kit (10)
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Mobile Pricing Row (< 768px) */}
                  {includePrices && (
                    <div className="gcp-mobile-pricing-row">
                      {showUnits && (
                        <div className="gcp-mobile-pricing-cell single">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.62rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Single (1–9)</span>
                            <span style={{ fontSize: '0.64rem', color: '#64748b' }}>/ {unitSingular}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '3px' }}>
                            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#003666' }}>
                              {currencySymbol}{displayPrice.toFixed(2)}
                            </span>
                            {!isPriceListOnly && typeof updateQuantity === 'function' && (
                              <div className="gcp-stepper">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(v, prod, -1)}
                                  disabled={!cart[v.id]?.quantity}
                                  className="stepper-btn"
                                  title="Decrease 1 Unit"
                                >
                                  -
                                </button>
                                <span className="stepper-qty">{cart[v.id]?.quantity || 0}</span>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(v, prod, 1)}
                                  className="stepper-btn stepper-btn-primary"
                                  title="Add 1 Unit"
                                >
                                  +
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {showKits && (
                        <div className="gcp-mobile-pricing-cell pack">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.62rem', color: '#166534', fontWeight: 800, textTransform: 'uppercase' }}>Pack ×10</span>
                            {savingsPct > 0 && (
                              <span style={{ backgroundColor: '#16a34a', color: '#ffffff', fontSize: '0.55rem', padding: '0.5px 3px', borderRadius: '3px', fontWeight: 800 }}>
                                -{savingsPct}%
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '3px' }}>
                            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#15803d' }}>
                              {currencySymbol}{kitDisplayPrice.toFixed(2)}
                            </span>
                            {!isPriceListOnly && typeof updateQuantity === 'function' && (
                              <div>
                                {kitsInCart >= 1 ? (
                                  <div className="gcp-stepper gcp-stepper-kit">
                                    <button
                                      type="button"
                                      onClick={() => updateQuantity(v, prod, -10)}
                                      className="stepper-btn stepper-btn-kit"
                                      title="Remove 1 Kit (-10)"
                                    >
                                      -
                                    </button>
                                    <span className="stepper-qty stepper-qty-kit">{kitsInCart}</span>
                                    <button
                                      type="button"
                                      onClick={() => updateQuantity(v, prod, 10)}
                                      className="stepper-btn stepper-btn-kit-add"
                                      title="Add 1 Kit (+10)"
                                    >
                                      +
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => updateQuantity(v, prod, 10)}
                                    className="gcp-add-kit-btn"
                                  >
                                    + Kit
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Live Order Indicator underneath row if items selected */}
                  {(cart[v.id]?.quantity || 0) > 0 && (
                    <div style={{ width: '100%', marginTop: '4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '4px', padding: '4px 8px', fontSize: '0.74rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#166534', fontWeight: 700 }}>
                        <CheckCircle2 size={12} color="#16a34a" />
                        <span>In Order: <strong>{cart[v.id].quantity} {unitPlural}</strong></span>
                        {Math.floor(cart[v.id].quantity / 10) > 0 && (
                          <span style={{ backgroundColor: '#dcfce7', color: '#15803d', padding: '1px 4px', borderRadius: '3px', fontSize: '0.68rem', fontWeight: 800 }}>
                            {Math.floor(cart[v.id].quantity / 10)} Kit{Math.floor(cart[v.id].quantity / 10) > 1 ? 's' : ''}
                            {cart[v.id].quantity % 10 > 0 ? ` + ${cart[v.id].quantity % 10} Single` : ''}
                          </span>
                        )}
                      </div>
                      <span style={{ color: '#15803d', fontWeight: 800 }}>
                        Subtotal: {currencySymbol}{(cart[v.id].quantity * (cart[v.id].quantity >= 10 && v.tier10UnitPrice ? v.tier10UnitPrice : v.price) * fxMultiplier).toFixed(2)} {currentCurrency}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ── BRANCH B: STANDALONE PRODUCT CARD (NON-ACCORDION VIEW) ──
  return (
    <div className="product-card" style={{
      backgroundColor: '#ffffff',
      border: '1px solid #e2e8f0',
      borderRadius: '12px',
      padding: '20px',
      boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      transition: 'all 0.2s ease',
    }}>
      {/* Product Master Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '14px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '14px', flex: '1 1 300px' }}>
          <ProductPresentationIcon
            product={prod}
            variant={prod.variants?.[0]}
            size="lg"
          />
          <div style={{ flex: '1 1 auto', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
              <span style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>
                {String(prod.canonicalName || prod.name || '')
                  .replace(/\s*\([^)]*(?:body protection compound|thymosin beta|nicotinamide)[^)]*\)/gi, '')
                  .replace(/\s+(?:Blend|Stack)$/i, '')
                  .trim()}
              </span>
              {isProductPeptide && fdaStatus && (
                <span
                  className="catalog-card-fda-badge"
                  title={`${fdaStatus.badgeLabel} (${fdaStatus.rulingDate || 'FDA'}): ${fdaStatus.summary || ''}`}
                  style={{
                    fontSize: '0.70rem',
                    fontWeight: 700,
                    backgroundColor: fdaStatus.colorScheme?.bg || '#f8fafc',
                    color: fdaStatus.colorScheme?.text || '#475569',
                    padding: '2.5px 7px',
                    borderRadius: '5px',
                    border: `1px solid ${fdaStatus.colorScheme?.border || '#cbd5e1'}`,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    lineHeight: 1.2
                  }}
                >
                  <span style={{ fontSize: '0.78rem', lineHeight: 1 }}>{fdaStatus.colorScheme?.icon}</span>
                  <span>{fdaStatus.shortBadge}</span>
                </span>
              )}
              {isProductCosmetic && (
                <span
                  className="catalog-card-fda-badge"
                  title="Formally registered on the EU Cosmetic Products Notification Portal (EC No 1223/2009)"
                  style={{
                    fontSize: '0.70rem',
                    fontWeight: 700,
                    backgroundColor: '#f0fdf4',
                    color: '#16a34a',
                    padding: '2.5px 7px',
                    borderRadius: '5px',
                    border: '1px solid #bbf7d0',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    lineHeight: 1.2
                  }}
                >
                  <span>✓</span>
                  <span>EU CPNP</span>
                </span>
              )}
              {isProductDiagnostic && (
                <span
                  className="catalog-card-fda-badge"
                  title="Validated Clinical Epigenetic Biomarker & Laboratory Diagnostic Panel"
                  style={{
                    fontSize: '0.70rem',
                    fontWeight: 700,
                    backgroundColor: '#eff6ff',
                    color: '#2563eb',
                    padding: '2.5px 7px',
                    borderRadius: '5px',
                    border: '1px solid #bfdbfe',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    lineHeight: 1.2
                  }}
                >
                  <span>🧬</span>
                  <span>CLIA / CAP</span>
                </span>
              )}
              {isProductPeptide && prod.purity && (
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  backgroundColor: '#f0fdf4',
                  color: '#16a34a',
                  padding: '3px 8px',
                  borderRadius: '5px',
                  border: '1px solid #bbf7d0'
                }}>
                  {prod.purity}
                </span>
              )}
              <span style={{
                fontSize: '0.72rem',
                fontWeight: 600,
                backgroundColor: '#f8fafc',
                color: '#64748b',
                padding: '3px 8px',
                borderRadius: '5px',
                border: '1px solid #e2e8f0'
              }}>
                {prod.category}
              </span>
              <a
                href={`/p/${encodeURIComponent(prod.slug || prod.id)}?supplier=${resolvedSupplier}${catalogContextQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="pds-catalog-monograph-btn"
                title={monographLabel}
              >
                <ExternalLink size={13} />
                <span>{monographLabel}</span>
              </a>
            </div>
            {prod.description && (
              <p className="product-desc-clamp" style={{
                marginTop: '4px',
                marginBottom: '4px',
                fontSize: '0.85rem',
                lineHeight: 1.5,
                color: '#475569'
              }}>
                {prod.description}
              </p>
            )}
          </div>
        </div>

        {/* Starting From Price Box */}
        {includePrices && cleanVariants.length > 0 && (
          <div className="mobile-hide" style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '8px 14px',
            textAlign: 'right',
            minWidth: '130px'
          }}>
            <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Starting From
            </div>
            <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#003666' }}>
              {currencySymbol}{startingPrice.toFixed(2)} <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#64748b' }}>{currentCurrency}</span>
            </div>
          </div>
        )}
      </div>

      {/* Variant Presentations Section */}
      <div style={{
        backgroundColor: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: '8px',
        padding: '12px'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '8px',
          paddingBottom: '8px',
          borderBottom: '1px solid #e2e8f0'
        }}>
          <span style={{
            fontSize: '0.74rem',
            fontWeight: 700,
            color: '#334155',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <Package size={13} color="#0284c7" /> Available Formats & Dosages ({cleanVariants.length})
          </span>
          <span style={{
            fontSize: '0.7rem',
            color: '#0284c7',
            fontWeight: 650,
            backgroundColor: '#eff6ff',
            border: '1px solid #bfdbfe',
            padding: '1.5px 6px',
            borderRadius: '4px'
          }}>
            Verified Analytical Grade
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {cleanVariants.map((v, vIdx) => {
            const displayPrice = (v.price > 0 ? v.price : 0) * fxMultiplier;
            const tier10Rate = (v.tier10UnitPrice && v.tier10UnitPrice > 0 ? v.tier10UnitPrice : (v.price > 0 ? v.price * 0.9 : 0)) * fxMultiplier;
            const kitDisplayPrice = (v.kitPrice && v.kitPrice > 0 ? v.kitPrice : tier10Rate * 10) * fxMultiplier;

            const formatLower = (v.presentation || prod.dosageForm || '').toLowerCase();
            const unitPlural = formatLower.includes('pen') ? 'Pens'
              : formatLower.includes('spray') ? 'Sprays'
              : (formatLower.includes('capsule') || formatLower.includes('bottle') || formatLower.includes('jar') || formatLower.includes('tube') || formatLower.includes('stick') || formatLower.includes('cream') || formatLower.includes('gel')) ? 'Units'
              : (formatLower.includes('serum') || formatLower.includes('topical')) ? 'Units'
              : (formatLower.includes('vial') ? 'Vials' : 'Units');

            const savingsPct = displayPrice > 0 && tier10Rate > 0 && tier10Rate < displayPrice
              ? Math.round((1 - (tier10Rate / displayPrice)) * 100)
              : 0;

            const stockRaw = (v.stockType || v.availability || prod.stockType || 'on_demand').toLowerCase();
            const isOutOfStock = stockRaw.includes('out') || stockRaw.includes('agotado');
            const isDemand = stockRaw.includes('demand') || stockRaw.includes('pedido') || !stockRaw;

            const showUnits = packagingMode === 'all' || packagingMode === 'units';
            const showKits = (packagingMode === 'all' || packagingMode === 'kits') && kitDisplayPrice > 0;
            const kitsInCart = Math.floor((cart[v.id]?.quantity || 0) / 10);
            const unitSingular = (v.presentation || prod.dosageForm || 'unit').toLowerCase();

            return (
              <div
                key={v.id || vIdx}
                className="variant-card"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  gap: '12px',
                }}
              >
                <div className="variant-info-col">
                  <ProductPresentationIcon
                    product={prod}
                    variant={v}
                    size="sm"
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.92rem', lineHeight: 1.2 }}>
                      {v.dosage || v.name || 'Standard Presentation'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '2px' }}>
                      <span style={{ textTransform: 'capitalize' }}>Format: {v.presentation || (prod.category === 'cosmetics' ? 'Dermocosmetic' : 'Unit')}</span>
                      <span>•</span>
                      {isOutOfStock ? (
                        <span style={{ color: '#dc2626', fontWeight: 700 }}>🔴 Out of Stock</span>
                      ) : isDemand ? (
                        <span style={{ color: '#d97706', fontWeight: 600 }}>🟡 On Demand (3–7 Days)</span>
                      ) : (
                        <span style={{ color: '#16a34a', fontWeight: 600 }}>🟢 In Stock</span>
                      )}
                      {v.warehouseStock?.uk?.available && (
                        <span style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: 4, padding: '1px 5px', fontSize: '0.68rem', fontWeight: 700 }}>
                          UK Stock
                        </span>
                      )}
                      <span>•</span>
                      <a
                        href={`/p/${encodeURIComponent(prod.slug || prod.id)}?supplier=${resolvedSupplier}${v.dosage ? `&dose=${encodeURIComponent(v.dosage)}` : ''}${v.presentation ? `&presentation=${encodeURIComponent(v.presentation)}` : ''}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pds-variant-protocol-pill"
                        title={t ? t('product.protocolDilution', 'Protocol & Dilution') : 'Protocol & Dilution'}
                      >
                        <FlaskConical size={11} />
                        <span>{t ? t('product.protocolDilution', 'Protocol & Dilution') : 'Protocol & Dilution'}</span>
                        <ExternalLink size={10} style={{ marginLeft: 2 }} />
                      </a>
                    </div>
                  </div>
                </div>

                {includePrices && (
                  <div className="variant-pricing-actions">
                    {/* Single Unit (1-9) Box */}
                    {showUnits && (
                      <div className="single-unit-box">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                          <div style={{ fontSize: '0.64rem', color: '#64748b', fontWeight: 750, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                            Single (1–9)
                          </div>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '1.02rem', fontWeight: 800, color: '#003666', lineHeight: 1.1 }}>
                              {currencySymbol}{displayPrice.toFixed(2)}
                            </span>
                            <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>
                              / {unitSingular}
                            </span>
                          </div>
                        </div>

                        {!isPriceListOnly && typeof updateQuantity === 'function' && (
                          <div style={{ display: 'inline-flex', alignItems: 'center', backgroundColor: '#ffffff', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '1px', flexShrink: 0, height: '34px', boxSizing: 'border-box' }}>
                            <button
                              type="button"
                              onClick={() => updateQuantity(v, prod, -1)}
                              disabled={!cart[v.id]?.quantity}
                              style={{ width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', cursor: cart[v.id]?.quantity ? 'pointer' : 'default', fontWeight: 800, fontSize: '1rem', color: cart[v.id]?.quantity ? '#0f172a' : '#cbd5e1' }}
                              title="Decrease 1 Unit"
                            >
                              -
                            </button>
                            <span style={{ minWidth: '32px', textAlign: 'center', fontWeight: 800, fontSize: '0.84rem', color: cart[v.id]?.quantity ? '#003666' : '#64748b' }}>
                              {cart[v.id]?.quantity || 0}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(v, prod, 1)}
                              style={{ width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#003666', color: '#ffffff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 800, fontSize: '1rem' }}
                              title="Add 1 Unit"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 10-Unit Pack Box */}
                    {showKits && (
                      <div className="kit-pack-box">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                          <div style={{ fontSize: '0.64rem', color: '#166534', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.03em', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <span>📦 Pack ×10 {unitPlural}</span>
                            {savingsPct > 0 && (
                              <span style={{ backgroundColor: '#16a34a', color: '#ffffff', fontSize: '0.58rem', padding: '1px 4px', borderRadius: '4px', fontWeight: 800 }}>
                                -{savingsPct}%
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '1.02rem', fontWeight: 800, color: '#15803d', lineHeight: 1.1 }}>
                              {currencySymbol}{kitDisplayPrice.toFixed(2)}
                            </span>
                            <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#166534' }}>
                              / pack
                            </span>
                            <span style={{ fontSize: '0.68rem', color: '#15803d', fontWeight: 700 }}>
                              ({currencySymbol}{tier10Rate.toFixed(2)}/ea)
                            </span>
                          </div>
                        </div>

                        {!isPriceListOnly && typeof updateQuantity === 'function' && (
                          <div style={{ flexShrink: 0 }}>
                            {kitsInCart >= 1 ? (
                              <div style={{ display: 'inline-flex', alignItems: 'center', backgroundColor: '#ffffff', borderRadius: '6px', border: '1px solid #86efac', padding: '1px', height: '34px', boxSizing: 'border-box' }}>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(v, prod, -10)}
                                  style={{ width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 800, color: '#166534', fontSize: '1rem' }}
                                  title="Remove 1 Kit (-10)"
                                >
                                  -
                                </button>
                                <span style={{ minWidth: '42px', textAlign: 'center', fontWeight: 800, fontSize: '0.78rem', color: '#15803d' }}>
                                  {kitsInCart} Kit{kitsInCart > 1 ? 's' : ''}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(v, prod, 10)}
                                  style={{ width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#16a34a', color: '#ffffff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 800, fontSize: '1rem' }}
                                  title="Add 1 Kit (+10)"
                                >
                                  +
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => updateQuantity(v, prod, 10)}
                                className="add-kit-btn"
                                style={{ height: '34px', minWidth: '104px', padding: '0 12px', fontSize: '0.78rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px', borderRadius: '6px', boxSizing: 'border-box' }}
                              >
                                + Add Kit (10)
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Live Order Status Indicator */}
                {(cart[v.id]?.quantity || 0) > 0 && (
                  <div style={{ width: '100%', marginTop: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '6px', padding: '5px 10px', fontSize: '0.78rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#166534', fontWeight: 700 }}>
                      <CheckCircle2 size={13} color="#16a34a" />
                      <span>In Order: <strong>{cart[v.id].quantity} {unitPlural}</strong></span>
                      {Math.floor(cart[v.id].quantity / 10) > 0 && (
                        <span style={{ backgroundColor: '#dcfce7', color: '#15803d', padding: '1px 6px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 800 }}>
                          {Math.floor(cart[v.id].quantity / 10)} Kit{Math.floor(cart[v.id].quantity / 10) > 1 ? 's' : ''} (10 pk)
                          {cart[v.id].quantity % 10 > 0 ? ` + ${cart[v.id].quantity % 10} Single ${unitPlural.replace(/s$/, '')}(s)` : ''}
                        </span>
                      )}
                    </div>
                    <span style={{ color: '#15803d', fontWeight: 800 }}>
                      Item Subtotal: {currencySymbol}{(cart[v.id].quantity * (cart[v.id].quantity >= 10 && v.tier10UnitPrice ? v.tier10UnitPrice : v.price) * fxMultiplier).toFixed(2)} {currentCurrency}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
