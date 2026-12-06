'use client';

import React, { useState, useMemo } from 'react';
import { X, Plus, Check, Search } from 'lucide-react';
import {
  DNA_PREF_FOOD_FAMILIES,
  DNA_REPORT_FOODS_CATALOG,
  LIFESTYLE_TAB_GROUPS,
  getLocalizedCatalogFoodLabel,
  getLocalizedLifestyleLabel,
} from '@/data/genomics/dnaPreferencesCatalog';

/**
 * Structured, mobile-first + laptop trilingual preferences panel for Atlas DNA Copilot.
 * - Field 1: Pick foods to exclude directly from the 116-item / 17-family 24Genomics report list (+ optional custom input).
 * - Field 2: Tabbed multi-select lifestyle, fasting, cultural, and goal options (+ optional short note).
 */
export default function DnaPreferencesPanel({
  language = 'en',
  isRtl = false,
  maxWidth = '100%',
  copy = {},
  excludedFoodIds = [],
  onToggleExcludedFoodId,
  customDislikes = [],
  onAddCustomDislike,
  onRemoveCustomDislike,
  lifestyleTags = [],
  onToggleLifestyleTag,
  noteDraft = '',
  onChangeNoteDraft,
  onCancel,
  onSave,
}) {
  const isAr = language === 'ar';
  const isEs = language === 'es';

  const [foodSearch, setFoodSearch] = useState('');
  const [selectedFamily, setSelectedFamily] = useState('ALL');
  const [activeRoutineTab, setActiveRoutineTab] = useState(LIFESTYLE_TAB_GROUPS[0].id);

  const selectedFoodSet = useMemo(() => new Set(excludedFoodIds || []), [excludedFoodIds]);
  const selectedTagSet = useMemo(() => new Set(lifestyleTags || []), [lifestyleTags]);

  const filteredFoods = useMemo(() => {
    const q = foodSearch.trim().toLowerCase();
    return DNA_REPORT_FOODS_CATALOG.filter((item) => {
      if (selectedFamily !== 'ALL' && item.subfamilyCode !== selectedFamily) return false;
      if (!q) return true;
      return (
        item.nameEn.toLowerCase().includes(q) ||
        item.nameEs.toLowerCase().includes(q) ||
        (item.nameAr && item.nameAr.includes(foodSearch.trim()))
      );
    }).slice(0, 36);
  }, [foodSearch, selectedFamily]);

  const activeGroup = useMemo(
    () => LIFESTYLE_TAB_GROUPS.find((g) => g.id === activeRoutineTab) || LIFESTYLE_TAB_GROUPS[0],
    [activeRoutineTab]
  );

  const handleAddCustomFromSearch = () => {
    const clean = foodSearch.trim();
    if (!clean) return;
    onAddCustomDislike?.(clean);
    setFoodSearch('');
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      style={{
        padding: '12px 14px',
        backgroundColor: '#eff6ff',
        borderBottom: '1px solid #bfdbfe',
        flexShrink: 0,
        maxHeight: '62dvh',
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
      }}
    >
      <div
        style={{
          maxWidth,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        {/* Panel Title */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#174ea6' }}>
            {copy.prefsTitle || (isAr ? 'تفضيلاتك الشخصية (يتذكرها المساعد دائماً)' : isEs ? 'Memoria personal (la IA siempre lo recuerda)' : 'Personal Memory (AI always remembers)')}
          </div>
          <span
            style={{
              fontSize: '0.68rem',
              fontWeight: 600,
              color: '#1e40af',
              backgroundColor: '#dbeafe',
              padding: '2px 8px',
              borderRadius: '999px',
            }}
          >
            {(excludedFoodIds?.length || 0) + (customDislikes?.length || 0)}{' '}
            {isAr ? 'مستبعد' : isEs ? 'excluidos' : 'excluded'} · {lifestyleTags?.length || 0}{' '}
            {isAr ? 'خيارات' : isEs ? 'hábitos' : 'habits'}
          </span>
        </div>

        {/* ── FIELD 1: FOODS FROM YOUR 24GENOMICS REPORT LIST ─────────────────── */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #bfdbfe',
            borderRadius: '8px',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#202124' }}>
            {isAr
              ? '1. استبعاد أطعمة من قائمة تقريرك (116 طعاماً من 24Genomics)'
              : isEs
              ? '1. Excluir alimentos de la lista de tu informe 24Genomics (116 alimentos)'
              : '1. Exclude foods from your 24Genomics report list (116 foods)'}
          </div>

          {/* Selected exclusions chips */}
          {((excludedFoodIds?.length || 0) > 0 || (customDislikes?.length || 0) > 0) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {(excludedFoodIds || []).map((id) => {
                const label = getLocalizedCatalogFoodLabel(id, language) || id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onToggleExcludedFoodId?.(id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      minHeight: '34px',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      border: '1px solid #fecaca',
                      backgroundColor: '#fef2f2',
                      color: '#b91c1c',
                      fontSize: '0.73rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <span>{label}</span>
                    <X size={13} />
                  </button>
                );
              })}
              {(customDislikes || []).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => onRemoveCustomDislike?.(item)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    minHeight: '34px',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: '1px solid #fed7aa',
                    backgroundColor: '#fff7ed',
                    color: '#c2410c',
                    fontSize: '0.73rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <span>{item}</span>
                  <X size={13} />
                </button>
              ))}
            </div>
          )}

          {/* Search bar + custom add fallback */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 200px', minWidth: 0 }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  ...(isRtl ? { right: '10px' } : { left: '10px' }),
                  color: '#5f6368',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                value={foodSearch}
                onChange={(e) => setFoodSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && foodSearch.trim() && filteredFoods.length === 0) {
                    e.preventDefault();
                    handleAddCustomFromSearch();
                  }
                }}
                placeholder={
                  isAr
                    ? 'ابحث في أطعمة التقرير (محار، حليب، لحم...)'
                    : isEs
                    ? 'Buscar en la lista del informe (ej: marisco, cerdo, lácteo)...'
                    : 'Search report foods (e.g. shellfish, pork, dairy)...'
                }
                style={{
                  width: '100%',
                  minHeight: '40px',
                  boxSizing: 'border-box',
                  ...(isRtl ? { padding: '7px 32px 7px 10px' } : { padding: '7px 10px 7px 32px' }),
                  borderRadius: '8px',
                  border: '1px solid #dadce0',
                  fontSize: '16px',
                  backgroundColor: '#f8f9fa',
                  color: '#202124',
                }}
              />
            </div>
            {foodSearch.trim().length > 1 && (
              <button
                type="button"
                onClick={handleAddCustomFromSearch}
                className="gcp-btn-secondary"
                style={{
                  minHeight: '40px',
                  fontSize: '0.73rem',
                  padding: '0 12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  whiteSpace: 'nowrap',
                }}
              >
                <Plus size={14} />
                {isAr ? `إضافة "${foodSearch.trim()}"` : isEs ? `Añadir "${foodSearch.trim()}"` : `Add "${foodSearch.trim()}"`}
              </button>
            )}
          </div>

          {/* 17 Food Family Tabs (1-tap browsing without typing) */}
          <div
            style={{
              display: 'flex',
              gap: '6px',
              overflowX: 'auto',
              paddingBottom: '4px',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedFamily('ALL')}
              style={{
                minHeight: '34px',
                padding: '4px 10px',
                borderRadius: '999px',
                border: `1px solid ${selectedFamily === 'ALL' ? '#1a73e8' : '#dadce0'}`,
                backgroundColor: selectedFamily === 'ALL' ? '#e8f0fe' : '#f8f9fa',
                color: selectedFamily === 'ALL' ? '#174ea6' : '#3c4043',
                fontSize: '0.70rem',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              {isAr ? 'الكل (116)' : isEs ? 'Todas las familias (116)' : 'All Families (116)'}
            </button>
            {DNA_PREF_FOOD_FAMILIES.map((fam) => {
              const active = selectedFamily === fam.code;
              const label = isAr ? fam.labelAr : isEs ? fam.labelEs : fam.labelEn;
              return (
                <button
                  key={fam.code}
                  type="button"
                  onClick={() => setSelectedFamily(fam.code)}
                  style={{
                    minHeight: '34px',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: `1px solid ${active ? '#1a73e8' : '#dadce0'}`,
                    backgroundColor: active ? '#e8f0fe' : '#ffffff',
                    color: active ? '#174ea6' : '#3c4043',
                    fontSize: '0.70rem',
                    fontWeight: active ? 700 : 500,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Compact Scrollable Catalog Picker */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
              gap: '6px',
              maxHeight: '140px',
              overflowY: 'auto',
              padding: '2px',
            }}
          >
            {filteredFoods.map((food) => {
              const isSelected = selectedFoodSet.has(food.id);
              const label = isAr ? food.nameAr : isEs ? food.nameEs : food.nameEn;
              return (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => onToggleExcludedFoodId?.(food.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '6px',
                    minHeight: '38px',
                    padding: '5px 9px',
                    borderRadius: '6px',
                    border: `1px solid ${isSelected ? '#dc2626' : '#e8eaed'}`,
                    backgroundColor: isSelected ? '#fef2f2' : '#f8f9fa',
                    color: isSelected ? '#b91c1c' : '#202124',
                    fontSize: '0.72rem',
                    fontWeight: isSelected ? 700 : 500,
                    textAlign: isRtl ? 'right' : 'left',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
                  {isSelected && <X size={13} style={{ flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── FIELD 2: TABBED ROUTINE, PREFERENCES & GOALS ────────────────────── */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #bfdbfe',
            borderRadius: '8px',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#202124' }}>
            {isAr
              ? '2. روتينك، تفضيلاتك وأهدافك (خيارات مبوبة)'
              : isEs
              ? '2. Tu rutina, cultura y objetivos (selección tabulada)'
              : '2. Routine, Culture & Goals (tabbed options)'}
          </div>

          {/* Active lifestyle tags summary */}
          {(lifestyleTags?.length || 0) > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              {lifestyleTags.map((tagId) => {
                const label = getLocalizedLifestyleLabel(tagId, language);
                if (!label) return null;
                return (
                  <button
                    key={tagId}
                    type="button"
                    onClick={() => onToggleLifestyleTag?.(tagId)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      minHeight: '32px',
                      padding: '3px 9px',
                      borderRadius: '999px',
                      border: '1px solid #93c5fd',
                      backgroundColor: '#e8f0fe',
                      color: '#174ea6',
                      fontSize: '0.71rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Check size={12} />
                    <span>{label}</span>
                    <X size={12} />
                  </button>
                );
              })}
            </div>
          )}

          {/* Tab Header Bar */}
          <div
            role="tablist"
            style={{
              display: 'flex',
              gap: '6px',
              overflowX: 'auto',
              borderBottom: '1px solid #e8eaed',
              paddingBottom: '6px',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {LIFESTYLE_TAB_GROUPS.map((grp) => {
              const active = grp.id === activeGroup.id;
              const selectedInGrp = grp.options.filter((o) => selectedTagSet.has(o.id)).length;
              const tabLabel = isAr ? grp.tabAr : isEs ? grp.tabEs : grp.tabEn;
              return (
                <button
                  key={grp.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveRoutineTab(grp.id)}
                  style={{
                    minHeight: '38px',
                    padding: '5px 11px',
                    borderRadius: '6px',
                    border: `1px solid ${active ? '#1a73e8' : '#dadce0'}`,
                    backgroundColor: active ? '#1a73e8' : '#f8f9fa',
                    color: active ? '#ffffff' : '#3c4043',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                    flexShrink: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <span>{tabLabel}</span>
                  {selectedInGrp > 0 && (
                    <span
                      style={{
                        backgroundColor: active ? 'rgba(255,255,255,0.22)' : '#dbeafe',
                        color: active ? '#ffffff' : '#174ea6',
                        padding: '1px 6px',
                        borderRadius: '999px',
                        fontSize: '0.66rem',
                      }}
                    >
                      {selectedInGrp}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Options Grid for Active Tab */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))',
              gap: '6px',
            }}
          >
            {activeGroup.options.map((opt) => {
              const checked = selectedTagSet.has(opt.id);
              const label = isAr ? opt.labelAr : isEs ? opt.labelEs : opt.labelEn;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onToggleLifestyleTag?.(opt.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '6px',
                    minHeight: '42px',
                    padding: '6px 10px',
                    borderRadius: '6px',
                    border: `1px solid ${checked ? '#1a73e8' : '#dadce0'}`,
                    backgroundColor: checked ? '#e8f0fe' : '#ffffff',
                    color: checked ? '#174ea6' : '#202124',
                    fontSize: '0.73rem',
                    fontWeight: checked ? 700 : 500,
                    textAlign: isRtl ? 'right' : 'left',
                    cursor: 'pointer',
                  }}
                >
                  <span>{label}</span>
                  {checked && <Check size={14} style={{ flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>

          {/* Optional extra custom note */}
          <input
            type="text"
            value={noteDraft}
            onChange={(e) => onChangeNoteDraft?.(e.target.value)}
            placeholder={
              copy.prefsNotePlaceholder ||
              (isAr
                ? 'ملاحظة إضافية اختيارية (إن وجدت)...'
                : isEs
                ? 'Nota adicional opcional (ej: alergia rara o turno nocturno)...'
                : 'Optional extra note (if anything else applies)...')
            }
            style={{
              minHeight: '40px',
              padding: '7px 10px',
              borderRadius: '8px',
              border: '1px solid #dadce0',
              fontSize: '16px',
              backgroundColor: '#f8f9fa',
              color: '#202124',
            }}
          />
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button
            type="button"
            onClick={onCancel}
            className="gcp-btn-secondary"
            style={{ minHeight: '44px', fontSize: '0.76rem', padding: '6px 16px' }}
          >
            {copy.cancel || (isAr ? 'إلغاء' : isEs ? 'Cancelar' : 'Cancel')}
          </button>
          <button
            type="button"
            onClick={onSave}
            className="gcp-btn-primary"
            style={{ minHeight: '44px', fontSize: '0.76rem', padding: '6px 18px' }}
          >
            {copy.save || (isAr ? 'حفظ' : isEs ? 'Guardar' : 'Save')}
          </button>
        </div>
      </div>
    </div>
  );
}
