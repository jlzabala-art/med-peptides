'use client';

import React, { useState, useEffect } from 'react';
import { ShoppingBag, Search, Check, ChevronDown, Sparkles } from 'lucide-react';
import { tDna } from '@/utils/genomics/dnaPortalI18n';
import {
  AR_17_FAMILIES,
  AR_MACRO_GROUPS,
  translateFoodNameAr,
} from '@/data/genomics/i18n/arClinicalCatalog';

/**
 * Chapter 3: Complete Food List & 17-Family Matrix
 * GCP Console UI for the 17 clinical food families (116 foods total),
 * instant search, traffic light filters, unified grocery checklist sync,
 * and EN / ES / AR + RTL logical layout support.
 */
export default function DnaFoodMatrixSection({
  clinicalProfile,
  initialViewMode = 'fagron_matrix',
  externalSearchQuery = '',
  language = 'en',
  isGroceryItemChecked,
  onToggleGroceryItem,
  onResetGroceryList,
  groceryCheckedCount = 0,
  onAnalyzeWithAi,
}) {
  const [foodViewMode, setFoodViewMode] = useState(
    externalSearchQuery && externalSearchQuery.trim() ? 'master_catalog' : initialViewMode
  );
  const [fagronMacroGroup, setFagronMacroGroup] = useState('ALL');
  const [fagronSubfamilyFilter, setFagronSubfamilyFilter] = useState('ALL');
  const [foodTrafficFilter, setFoodTrafficFilter] = useState('all');
  const [foodSearchQuery, setFoodSearchQuery] = useState(
    externalSearchQuery ? externalSearchQuery.trim() : ''
  );
  const [onlyDairyFreeSafe, setOnlyDairyFreeSafe] = useState(false);
  const [localCheckedItems, setLocalCheckedItems] = useState({});
  const [copiedGroceryList, setCopiedGroceryList] = useState(false);
  const [isCompactMobile, setIsCompactMobile] = useState(false);
  const [expandedFamilies, setExpandedFamilies] = useState({});

  const isAr = language === 'ar';
  const isEs = language === 'es';

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsCompactMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const toggleFamilyAccordion = (code, defaultOpen) => {
    setExpandedFamilies((prev) => ({
      ...prev,
      [code]: !(prev[code] ?? defaultOpen),
    }));
  };

  const checkGroceryItem = (name) =>
    typeof isGroceryItemChecked === 'function'
      ? isGroceryItemChecked(name)
      : Boolean(localCheckedItems[name]);

  const toggleGroceryItem = (name) => {
    if (typeof onToggleGroceryItem === 'function') {
      onToggleGroceryItem(name);
      return;
    }
    setLocalCheckedItems((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  const resetGroceryChecks = () => {
    if (typeof onResetGroceryList === 'function') {
      onResetGroceryList();
      return;
    }
    setLocalCheckedItems({});
  };

  const hasCheckedGrocery =
    typeof isGroceryItemChecked === 'function'
      ? groceryCheckedCount > 0
      : Object.values(localCheckedItems).some(Boolean);

  const getFoodDisplayName = (f) => {
    if (isAr) return translateFoodNameAr(f.nameEn);
    if (isEs) return f.nameEs || f.nameEn;
    return f.nameEn;
  };

  const getFamilyDisplayName = (fam) => {
    if (isAr) return AR_17_FAMILIES[fam.code] || fam.familyEn;
    return fam.familyEn;
  };

  const handleCopyGroceryList = () => {
    const catalog = clinicalProfile?.masterFoodCatalog || [];
    const safeFoods = catalog.filter(
      (f) => f.trafficLight === 'GREEN' || (f.trafficLight === 'YELLOW' && f.ruleEn?.includes('grass-fed'))
    );
    const dairyNote = clinicalProfile?.ancestralMetabolicProfile?.dairyAdaptation?.status || 'DNA-Calibrated Dairy Rule';
    const carbNote = clinicalProfile?.ancestralMetabolicProfile?.carbohydrateAdaptation?.status || 'Glycemic Sequencing';

    let text = `*MY GENOMIC SAFE GROCERY LIST* · Atlas Precision Health\n`;
    text += `Profile Calibrated: ${dairyNote} · ${carbNote}\n\n`;

    const groups = {
      'Fresh Produce & Greens': safeFoods.filter(
        (f) => f.fagronSubfamily?.toLowerCase().includes('veg') || f.fagronSubfamily?.toLowerCase().includes('green')
      ),
      'Seafood & Pastured Proteins': safeFoods.filter(
        (f) =>
          f.fagronSubfamily?.toLowerCase().includes('fish') ||
          f.fagronSubfamily?.toLowerCase().includes('meat') ||
          f.fagronSubfamily?.toLowerCase().includes('poultry')
      ),
      'Healthy Fats & A2 Ferments': safeFoods.filter(
        (f) =>
          f.fagronSubfamily?.toLowerCase().includes('oil') ||
          f.nameEn?.toLowerCase().includes('ghee') ||
          f.nameEn?.toLowerCase().includes('parmigiano')
      ),
      'Spices, Teas & Pantry': safeFoods.filter(
        (f) =>
          f.fagronSubfamily?.toLowerCase().includes('spice') ||
          f.fagronSubfamily?.toLowerCase().includes('tea') ||
          f.fagronSubfamily?.toLowerCase().includes('seed')
      ),
    };

    Object.entries(groups).forEach(([grpTitle, items]) => {
      if (items.length > 0) {
        text += `*${grpTitle}*\n`;
        items.slice(0, 8).forEach((item) => {
          text += `  • [ ] ${item.nameEn} (${item.portionRuleEn || 'Eat freely'})\n`;
        });
        text += `\n`;
      }
    });

    text += `AVOIDANCE NOTE: Strictly avoid flagged Red items from your 17-family matrix.`;

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedGroceryList(true);
    setTimeout(() => setCopiedGroceryList(false), 3500);
  };

  if (!clinicalProfile) return null;

  return (
    <div
      id="fagron-food-matrix-section"
      className="dna-section-card"
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '8px',
        border: '1px solid #dadce0',
        padding: '20px',
        boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)'
      }}
    >
      {/* Header & Mode Switcher */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {tDna(language, 'foodsKicker', 'CHAPTER 3 · COMPLETE FOOD LIST (SUPERMARKET & KITCHEN GUIDE)')}
            </span>
            <span style={{ fontSize: '0.68rem', fontWeight: 600, backgroundColor: '#e6f4ea', color: '#137333', border: '1px solid #ceead6', padding: '2px 8px', borderRadius: '4px' }}>
              {isAr
                ? `17 عائلة · ${clinicalProfile.masterFoodCatalog?.length || 116} صنفاً غذائياً`
                : `17 Families · 4 Groups · ${clinicalProfile.masterFoodCatalog?.length || 116} Foods Classified`}
            </span>
          </div>
          <h3 style={{ fontSize: '1.20rem', fontWeight: 600, color: '#202124', margin: '2px 0 4px 0' }}>
            {tDna(language, 'foodsTitle', 'Personalized Food List & 17-Family Traffic Light')}
          </h3>
          <p style={{ margin: 0, fontSize: '0.84rem', color: '#5f6368', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
            <span>{isAr ? 'تصنيف كل طعام:' : isEs ? 'Cada alimento clasificado en:' : 'Every food classified into:'}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#137333', fontWeight: 600 }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#1e8e3e', display: 'inline-block' }} />
              {tDna(language, 'eatFreely', 'Eat Freely')}
            </span>
            <span>·</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#b06000', fontWeight: 600 }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#f29900', display: 'inline-block' }} />
              {tDna(language, 'normalPortion', 'Normal Portion (1-2x/wk)')}
            </span>
            <span>·</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#c5221f', fontWeight: 600 }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#ea4335', display: 'inline-block' }} />
              {tDna(language, 'avoid', 'Avoid')}
            </span>
          </p>
        </div>

        {/* View Mode Segmented Control */}
        <div className="dna-scroll-row" style={{ display: 'inline-flex', gap: '3px', backgroundColor: '#f1f3f4', padding: '3px', borderRadius: '6px', border: '1px solid #dadce0', flexWrap: 'wrap' }}>
          {[
            { id: 'fagron_matrix', label: tDna(language, 'matrix17', '17-Family Matrix') },
            { id: 'master_catalog', label: `${tDna(language, 'allFoods', 'All Foods')} (${clinicalProfile.masterFoodCatalog?.length || 116})` },
            { id: 'summary', label: tDna(language, 'topHighlights', 'Top Highlights') },
            { id: 'grocery_list', label: tDna(language, 'groceryList', 'Grocery List') }
          ].map((tab) => {
            const active = foodViewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFoodViewMode(tab.id)}
                style={{
                  padding: '5px 12px',
                  fontSize: '0.75rem',
                  fontWeight: active ? 600 : 500,
                  borderRadius: '4px',
                  border: 'none',
                  backgroundColor: active ? '#ffffff' : 'transparent',
                  color: active ? '#1a73e8' : '#5f6368',
                  boxShadow: active ? '0 1px 2px rgba(60,64,67,0.14)' : 'none',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Universal Quick Action & Search Strip */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
          flexWrap: 'wrap',
          marginBottom: '1.25rem',
          padding: '10px 14px',
          backgroundColor: '#f8f9fa',
          borderRadius: '6px',
          border: '1px solid #dadce0'
        }}
      >
        <div style={{ flex: '1 1 240px', position: 'relative', display: 'flex', alignItems: 'center', minWidth: 0 }}>
          <Search size={14} color="#5f6368" style={{ position: 'absolute', insetInlineStart: '10px', pointerEvents: 'none' }} />
          <input
            type="text"
            className="dna-food-search-input"
            value={foodSearchQuery}
            onChange={(e) => {
              setFoodSearchQuery(e.target.value);
              if (e.target.value && foodViewMode !== 'master_catalog') {
                setFoodViewMode('master_catalog');
              }
            }}
            placeholder={
              isAr
                ? 'ابحث عن أي مكون (مثل: سلمون، أفوكادو، شوفان، فيتا، سمن)...'
                : isEs
                  ? 'Buscar cualquier ingrediente (ej. salmón, aguacate, avena, feta)...'
                  : 'Quick search any ingredient (e.g. avocado, salmon, oats, feta, ghee)...'
            }
            style={{
              width: '100%',
              paddingBlock: '8px',
              paddingInlineStart: '32px',
              paddingInlineEnd: '36px',
              fontSize: '0.80rem',
              borderRadius: '6px',
              border: '1px solid #dadce0',
              backgroundColor: '#ffffff',
              color: '#202124',
              outline: 'none'
            }}
          />
          {foodSearchQuery && (
            <button
              type="button"
              aria-label="Clear food search"
              onClick={() => setFoodSearchQuery('')}
              style={{
                position: 'absolute',
                insetInlineEnd: '2px',
                top: '50%',
                transform: 'translateY(-50%)',
                border: 'none',
                background: 'transparent',
                color: '#5f6368',
                cursor: 'pointer',
                fontWeight: 700,
                minWidth: '36px',
                minHeight: '36px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              ×
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setOnlyDairyFreeSafe(prev => !prev);
            setFoodViewMode('master_catalog');
          }}
          style={{
            padding: '6px 12px',
            fontSize: '0.74rem',
            fontWeight: 600,
            borderRadius: '6px',
            border: '1px solid',
            borderColor: onlyDairyFreeSafe ? '#d2e3fc' : '#dadce0',
            backgroundColor: onlyDairyFreeSafe ? '#e8f0fe' : '#ffffff',
            color: onlyDairyFreeSafe ? '#1a73e8' : '#3c4043',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px'
          }}
        >
          {onlyDairyFreeSafe && <Check size={12} />}
          <span>Dairy-Free Safe Only</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setFoodTrafficFilter(foodTrafficFilter === 'green' ? 'all' : 'green');
            setFoodViewMode('master_catalog');
          }}
          style={{
            padding: '6px 12px',
            fontSize: '0.74rem',
            fontWeight: 600,
            borderRadius: '6px',
            border: '1px solid',
            borderColor: foodTrafficFilter === 'green' ? '#ceead6' : '#dadce0',
            backgroundColor: foodTrafficFilter === 'green' ? '#e6f4ea' : '#ffffff',
            color: foodTrafficFilter === 'green' ? '#137333' : '#3c4043',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#1e8e3e', display: 'inline-block' }} />
          <span>Eat Freely Only</span>
        </button>
      </div>

      {foodViewMode === 'fagron_matrix' ? (
        <div>
          {/* Macro-Group Filter Bar */}
          <div className="dna-scroll-row" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '1rem', alignItems: 'center' }}>
            {[
              { id: 'ALL', label: isAr ? AR_MACRO_GROUPS.ALL : 'All 17 Families (4 Groups)' },
              { id: 'CARBO+', label: isAr ? AR_MACRO_GROUPS['CARBO+'] : 'Group 1: CARBO+ (5 Families)' },
              { id: 'PROTEIN+', label: isAr ? AR_MACRO_GROUPS['PROTEIN+'] : 'Group 2: PROTEIN+ (5 Families)' },
              { id: 'LIPID+', label: isAr ? AR_MACRO_GROUPS['LIPID+'] : 'Group 3: LIPID+ (2 Families)' },
              { id: 'EXTRAS', label: isAr ? AR_MACRO_GROUPS.EXTRAS : 'Group 4: EXTRAS (5 Families)' }
            ].map(grp => {
              const active = fagronMacroGroup === grp.id;
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => setFagronMacroGroup(grp.id)}
                  style={{
                    padding: '6px 12px',
                    fontSize: '0.74rem',
                    fontWeight: active ? 600 : 500,
                    borderRadius: '6px',
                    border: '1px solid',
                    borderColor: active ? '#1a73e8' : '#dadce0',
                    backgroundColor: active ? '#e8f0fe' : '#ffffff',
                    color: active ? '#1a73e8' : '#3c4043',
                    cursor: 'pointer'
                  }}
                >
                  {grp.label}
                </button>
              );
            })}
          </div>

          {/* 17-Family Matrix (Accordion on mobile to avoid 12+ screens of scroll) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {(clinicalProfile.fagron17SubfamilyMatrix || [])
              .filter(fam => fagronMacroGroup === 'ALL' || fam.macroGroup === fagronMacroGroup)
              .map((fam, famIdx) => {
                const defaultOpen = famIdx === 0;
                const isFamilyOpen = !isCompactMobile || (expandedFamilies[fam.code] ?? defaultOpen);
                return (
                <div
                  key={fam.code}
                  style={{
                    border: '1px solid #dadce0',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    backgroundColor: '#ffffff'
                  }}
                >
                  <div
                    style={{
                      backgroundColor: '#f8f9fa',
                      padding: '8px 12px',
                      borderBottom: isFamilyOpen ? '1px solid #dadce0' : 'none',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    {isCompactMobile ? (
                      <button
                        type="button"
                        onClick={() => toggleFamilyAccordion(fam.code, defaultOpen)}
                        aria-expanded={isFamilyOpen}
                        style={{
                          flex: '1 1 200px',
                          minHeight: '40px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          border: 'none',
                          background: 'transparent',
                          padding: 0,
                          cursor: 'pointer',
                          textAlign: 'left',
                          fontFamily: 'inherit'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap', minWidth: 0 }}>
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#e8f0fe', color: '#1a73e8', border: '1px solid #d2e3fc', padding: '2px 7px', borderRadius: '4px', flexShrink: 0 }}>
                            {fam.code}
                          </span>
                          <strong style={{ fontSize: '0.86rem', fontWeight: 600, color: '#202124' }}>{getFamilyDisplayName(fam)}</strong>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.68rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: '#5f6368' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#137333' }}>
                              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#1e8e3e' }} />
                              {fam.greenFoods.length}
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#b06000' }}>
                              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#f29900' }} />
                              {fam.amberFoods.length}
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#c5221f' }}>
                              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#ea4335' }} />
                              {fam.redFoods.length}
                            </span>
                          </span>
                        </div>
                        <ChevronDown
                          size={16}
                          color="#5f6368"
                          style={{
                            flexShrink: 0,
                            transform: isFamilyOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 0.15s ease'
                          }}
                        />
                      </button>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#e8f0fe', color: '#1a73e8', border: '1px solid #d2e3fc', padding: '2px 7px', borderRadius: '4px' }}>
                          {fam.code} · {fam.macroGroup}
                        </span>
                        <strong style={{ fontSize: '0.88rem', fontWeight: 600, color: '#202124' }}>{getFamilyDisplayName(fam)}</strong>
                        {!isAr && <span style={{ fontSize: '0.74rem', color: '#5f6368' }}>({fam.familyEs})</span>}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setFagronMacroGroup('ALL');
                        setFagronSubfamilyFilter(fam.code);
                        setFoodViewMode('master_catalog');
                      }}
                      className="gcp-btn-secondary"
                      style={{ fontSize: '0.72rem', padding: '5px 10px', minHeight: isCompactMobile ? '36px' : 'auto' }}
                    >
                      {isAr ? `عرض ${fam.totalCount} صنفاً` : `Inspect ${fam.totalCount} items →`}
                    </button>
                  </div>

                  {isFamilyOpen && (
                  <div className="gcp-odd-grid-scope">
                    <div className="gcp-odd-grid--3" style={{ gap: 0 }}>
                      {/* Green Column */}
                      <div className="dna-matrix-col" style={{ padding: '10px 14px', backgroundColor: '#e6f4ea' }}>
                        <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#137333', marginBottom: '4px', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#1e8e3e', display: 'inline-block' }} />
                          <span>{tDna(language, 'eatFreely', 'EAT FREELY')} ({fam.greenFoods.length})</span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#202124', lineHeight: 1.5 }}>
                          {fam.greenFoods.length > 0
                            ? fam.greenFoods.map(f => getFoodDisplayName(f).split(' (')[0]).join(' • ')
                            : isAr ? 'لا يوجد في هذه الفئة' : 'None in this group (see Moderate or Avoid)'}
                        </div>
                      </div>

                      {/* Amber Column */}
                      <div className="dna-matrix-col" style={{ padding: '10px 14px', backgroundColor: '#fef7e0' }}>
                        <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#b06000', marginBottom: '4px', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#f29900', display: 'inline-block' }} />
                          <span>{tDna(language, 'normalPortion', 'NORMAL PORTION / 1-2x WK')} ({fam.amberFoods.length})</span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.5 }}>
                          {fam.amberFoods.length > 0
                            ? fam.amberFoods.map(f => getFoodDisplayName(f).split(' (')[0]).join(' • ')
                            : isAr ? 'لا توجد قيود خاصة' : 'No special portion restrictions'}
                        </div>
                      </div>

                      {/* Red Column */}
                      <div className="dna-matrix-col" style={{ padding: '10px 14px', backgroundColor: '#fce8e6' }}>
                        <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#c5221f', marginBottom: '4px', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#ea4335', display: 'inline-block' }} />
                          <span>{tDna(language, 'avoid', 'AVOID')} ({fam.redFoods.length})</span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.5 }}>
                          {fam.redFoods.length > 0
                            ? fam.redFoods.map(f => getFoodDisplayName(f).split(' (')[0]).join(' • ')
                            : isAr ? 'لا توجد استثناءات' : 'None excluded'}
                        </div>
                      </div>
                    </div>
                  </div>
                  )}
                </div>
                );
              })}
          </div>
        </div>
      ) : foodViewMode === 'summary' ? (
        <>
          {/* Summary Filters */}
          <div className="dna-scroll-row" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
            {[
              { id: 'all', label: 'All Items', dot: null },
              { id: 'green', label: 'Superfoods', dot: '#1e8e3e' },
              { id: 'yellow', label: 'Caution', dot: '#f29900' },
              { id: 'red', label: 'Strict Exclusions', dot: '#ea4335' }
            ].map((flt) => {
              const active = foodTrafficFilter === flt.id;
              return (
                <button
                  key={flt.id}
                  type="button"
                  onClick={() => setFoodTrafficFilter(flt.id)}
                  style={{
                    padding: '6px 12px',
                    fontSize: '0.74rem',
                    fontWeight: active ? 600 : 500,
                    borderRadius: '6px',
                    border: '1px solid',
                    borderColor: active ? '#1a73e8' : '#dadce0',
                    backgroundColor: active ? '#e8f0fe' : '#ffffff',
                    color: active ? '#1a73e8' : '#3c4043',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  {flt.dot && <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: flt.dot, display: 'inline-block' }} />}
                  <span>{flt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Summary Traffic Light Grid */}
          <div className={foodTrafficFilter === 'all' ? 'gcp-odd-grid-scope' : undefined}>
            <div className={foodTrafficFilter === 'all' ? 'gcp-odd-grid--3' : undefined} style={foodTrafficFilter !== 'all' ? { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '1rem' } : undefined}>
              {/* Green Superfoods */}
              {(foodTrafficFilter === 'all' || foodTrafficFilter === 'green') && (
                <div style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderTop: '3px solid #1e8e3e', borderRadius: '8px', padding: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#1e8e3e', flexShrink: 0 }} />
                    <div>
                      <strong style={{ fontSize: '0.88rem', color: '#202124', fontWeight: 600, display: 'block' }}>
                        MEDICINE SUPERFOODS (Always Include)
                      </strong>
                      <span style={{ fontSize: '0.70rem', color: '#5f6368' }}>Genetically targeted therapeutic food allies</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {clinicalProfile.foodTrafficLight?.greenSuperfoods?.map((food, idx) => (
                      <div key={idx} style={{ backgroundColor: '#f8f9fa', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e8eaed' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                          <strong style={{ fontSize: '0.82rem', color: '#202124', fontWeight: 600 }}>{food.name}</strong>
                          <span style={{ fontSize: '0.66rem', fontWeight: 600, backgroundColor: '#e6f4ea', color: '#137333', border: '1px solid #ceead6', padding: '1px 6px', borderRadius: '4px', flexShrink: 0 }}>
                            {food.geneTarget}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#5f6368', marginTop: '2px' }}>
                          <em>Active:</em> {food.activeCompound}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#137333', marginTop: '4px', lineHeight: 1.4 }}>
                          {food.benefitEn}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Yellow Caution */}
              {(foodTrafficFilter === 'all' || foodTrafficFilter === 'yellow') && (
                <div style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderTop: '3px solid #f29900', borderRadius: '8px', padding: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#f29900', flexShrink: 0 }} />
                    <div>
                      <strong style={{ fontSize: '0.88rem', color: '#202124', fontWeight: 600, display: 'block' }}>
                        CONSUME WITH CAUTION (Portion &amp; Time Rules)
                      </strong>
                      <span style={{ fontSize: '0.70rem', color: '#5f6368' }}>Requires specific timing or culinary preparation</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {clinicalProfile.foodTrafficLight?.yellowCaution?.map((item, idx) => (
                      <div key={idx} style={{ backgroundColor: '#f8f9fa', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e8eaed' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                          <strong style={{ fontSize: '0.82rem', color: '#202124', fontWeight: 600 }}>{item.name}</strong>
                          <span style={{ fontSize: '0.66rem', fontWeight: 600, backgroundColor: '#fef7e0', color: '#b06000', border: '1px solid #fde293', padding: '1px 6px', borderRadius: '4px', flexShrink: 0 }}>
                            {item.geneTarget}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#3c4043', marginTop: '4px', lineHeight: 1.4 }}>
                          <strong>Rule:</strong> {item.conditionEn}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Red Strict Exclusions */}
              {(foodTrafficFilter === 'all' || foodTrafficFilter === 'red') && (
                <div style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderTop: '3px solid #ea4335', borderRadius: '8px', padding: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#ea4335', flexShrink: 0 }} />
                    <div>
                      <strong style={{ fontSize: '0.88rem', color: '#202124', fontWeight: 600, display: 'block' }}>
                        STRICT EXCLUSIONS (Genetically Harmful)
                      </strong>
                      <span style={{ fontSize: '0.70rem', color: '#5f6368' }}>Strictly contraindicate or eliminate from diet</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {clinicalProfile.foodTrafficLight?.redStrictExclusions?.map((item, idx) => (
                      <div key={idx} style={{ backgroundColor: '#f8f9fa', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e8eaed' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                          <strong style={{ fontSize: '0.82rem', color: '#202124', fontWeight: 600 }}>{item.name}</strong>
                          <span style={{ fontSize: '0.66rem', fontWeight: 600, backgroundColor: '#fce8e6', color: '#c5221f', border: '1px solid #fad2cf', padding: '1px 6px', borderRadius: '4px', flexShrink: 0 }}>
                            {item.geneTarget}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#c5221f', marginTop: '4px', lineHeight: 1.4 }}>
                          <strong>Hazard:</strong> {item.hazardEn}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      ) : foodViewMode === 'grocery_list' ? (
        /* Supermarket Safe Shopping List Mode */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Action & Info Banner */}
          <div
            style={{
              padding: '14px 18px',
              backgroundColor: '#f8f9fa',
              border: '1px solid #dadce0',
              borderInlineStart: '4px solid #1a73e8',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <ShoppingBag size={16} color="#1a73e8" />
                <strong style={{ fontSize: '0.92rem', color: '#202124', fontWeight: 600 }}>
                  {isAr ? 'دليل التسوق الآمن جينياً' : isEs ? 'Lista de Compra Genéticamente Segura' : 'Genomically Safe Supermarket Shopping Guide'}
                </strong>
                <span style={{ fontSize: '0.68rem', fontWeight: 600, backgroundColor: '#e8f0fe', color: '#1a73e8', border: '1px solid #d2e3fc', padding: '2px 8px', borderRadius: '999px' }}>
                  {isAr ? 'متزامنة مع الفصل 5' : isEs ? 'Sincronizada con Cap. 5' : 'Synced with Chapter 5 Checklist'}
                </span>
              </div>
              <p style={{ margin: '3px 0 0 0', fontSize: '0.78rem', color: '#5f6368' }}>
                {isAr
                  ? 'اضغط على أي صنف لشطبه من القائمة أثناء التسوق (يُحفظ تلقائياً).'
                  : 'Tap items to cross them off your basket while shopping (auto-saved & synced).'}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleCopyGroceryList}
                className="gcp-btn-primary"
                style={{ fontSize: '0.76rem', padding: '6px 14px' }}
              >
                <span>{copiedGroceryList ? (isAr ? 'تم النسخ' : 'Copied to Clipboard') : (isAr ? 'نسخ للواتساب' : 'Copy List for WhatsApp')}</span>
              </button>

              {hasCheckedGrocery && (
                <button
                  type="button"
                  onClick={resetGroceryChecks}
                  className="gcp-btn-secondary"
                  style={{ fontSize: '0.74rem', padding: '6px 12px' }}
                >
                  {tDna(language, 'resetList', 'Clear Checks')}
                </button>
              )}
            </div>
          </div>

          {/* Supermarket Aisles Grid (4 Aisles -> 4x1 / 2x2 / 1x4, zero orphans) */}
          <div className="gcp-odd-grid-scope">
            <div className="gcp-even-grid--4">
              {[
                {
                  id: 'produce',
                  title: 'Aisle 1: Fresh Produce & Greens',
                  subtitle: 'High natural folate & antioxidants',
                  filter: (f) => f.trafficLight === 'GREEN' && (f.fagronSubfamily?.toLowerCase().includes('veg') || f.fagronSubfamily?.toLowerCase().includes('green') || f.fagronSubfamily?.toLowerCase().includes('cruc') || f.fagronSubfamily?.toLowerCase().includes('allium'))
                },
                {
                  id: 'protein',
                  title: 'Aisle 2: Wild Fish & Pastured Proteins',
                  subtitle: 'High omega-3 & complete amino acids',
                  filter: (f) => f.trafficLight === 'GREEN' && (f.fagronSubfamily?.toLowerCase().includes('fish') || f.fagronSubfamily?.toLowerCase().includes('meat') || f.fagronSubfamily?.toLowerCase().includes('poultry') || f.fagronSubfamily?.toLowerCase().includes('egg'))
                },
                {
                  id: 'fats',
                  title: 'Aisle 3: Clarified Fats & A2 Ferments',
                  subtitle: 'Zero A1 beta-casein · Lactose-free Ghee',
                  filter: (f) => (f.trafficLight === 'GREEN' || f.trafficLight === 'YELLOW') && (f.fagronSubfamily?.toLowerCase().includes('oil') || f.nameEn?.toLowerCase().includes('ghee') || f.nameEn?.toLowerCase().includes('parmigiano') || f.nameEn?.toLowerCase().includes('kefir') || f.nameEn?.toLowerCase().includes('avocado'))
                },
                {
                  id: 'pantry',
                  title: 'Aisle 4: Spices, Teas & GF Seeds',
                  subtitle: 'AMPK modulators & gut barrier support',
                  filter: (f) => f.trafficLight === 'GREEN' && (f.fagronSubfamily?.toLowerCase().includes('spice') || f.fagronSubfamily?.toLowerCase().includes('tea') || f.fagronSubfamily?.toLowerCase().includes('seed') || f.fagronSubfamily?.toLowerCase().includes('grain'))
                }
              ].map(aisle => {
                const aisleItems = (clinicalProfile.masterFoodCatalog || []).filter(aisle.filter);
                return (
                  <div
                    key={aisle.id}
                    style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #dadce0',
                      borderRadius: '8px',
                      padding: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', borderBottom: '1px solid #e8eaed', paddingBottom: '8px' }}>
                      <ShoppingBag size={15} color="#1a73e8" style={{ marginTop: '2px', flexShrink: 0 }} />
                      <div>
                        <h4 style={{ margin: 0, fontSize: '0.82rem', fontWeight: 600, color: '#202124' }}>
                          {aisle.title}
                        </h4>
                        <span style={{ fontSize: '0.68rem', color: '#5f6368' }}>
                          {aisle.subtitle} ({aisleItems.length} items)
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {aisleItems.slice(0, 10).map((food, idx) => {
                        const isChecked = checkGroceryItem(food.nameEn);
                        return (
                          <label
                            key={idx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              padding: '8px 10px',
                              borderRadius: '6px',
                              backgroundColor: isChecked ? '#f1f3f4' : '#f8f9fa',
                              border: '1px solid #dadce0',
                              cursor: 'pointer',
                              minHeight: '44px',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleGroceryItem(food.nameEn)}
                              style={{
                                width: '16px',
                                height: '16px',
                                flexShrink: 0,
                                cursor: 'pointer',
                                accentColor: '#1a73e8'
                              }}
                            />
                            <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                              <div>
                                <div
                                  style={{
                                    fontSize: '0.80rem',
                                    fontWeight: 600,
                                    color: isChecked ? '#80868b' : '#202124',
                                    textDecoration: isChecked ? 'line-through' : 'none'
                                  }}
                                >
                                  {getFoodDisplayName(food)}
                                </div>
                                <div style={{ fontSize: '0.68rem', color: isChecked ? '#9aa0a6' : '#5f6368' }}>
                                  {food.portionRuleEn || tDna(language, 'eatFreely', 'Eat freely in meals')}
                                </div>
                              </div>
                              <span
                                style={{
                                  fontSize: '0.64rem',
                                  fontWeight: 600,
                                  backgroundColor: isChecked ? '#e8eaed' : '#e6f4ea',
                                  color: isChecked ? '#80868b' : '#137333',
                                  border: '1px solid',
                                  borderColor: isChecked ? '#dadce0' : '#ceead6',
                                  padding: '1px 6px',
                                  borderRadius: '4px',
                                  flexShrink: 0
                                }}
                              >
                                {isAr ? 'آمن' : 'Safe'}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Master Food Catalog Explorer (All 116 Foods — searches via universal strip above) */
        <div>
          {/* Traffic Light Filter */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '10px', alignItems: 'center' }}>
            <div className="dna-scroll-row" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'All Colors', dot: null },
                { id: 'green', label: 'Eat Freely', dot: '#1e8e3e' },
                { id: 'yellow', label: 'Moderate / Rule', dot: '#f29900' },
                { id: 'red', label: 'Avoid', dot: '#ea4335' }
              ].map(tl => {
                const active = foodTrafficFilter === tl.id;
                return (
                  <button
                    key={tl.id}
                    type="button"
                    onClick={() => setFoodTrafficFilter(tl.id)}
                    style={{
                      padding: '6px 11px',
                      fontSize: '0.74rem',
                      fontWeight: active ? 600 : 500,
                      borderRadius: '6px',
                      border: '1px solid',
                      borderColor: active ? '#1a73e8' : '#dadce0',
                      backgroundColor: active ? '#e8f0fe' : '#ffffff',
                      color: active ? '#1a73e8' : '#3c4043',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    {tl.dot && <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: tl.dot, display: 'inline-block' }} />}
                    <span>{tl.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Macro-Group Filters */}
          <div className="dna-scroll-row" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
            {[
              { id: 'ALL', label: 'All 4 Macro-Groups' },
              { id: 'CARBO+', label: '3.1 CARBO+' },
              { id: 'PROTEIN+', label: '3.2 PROTEIN+' },
              { id: 'LIPID+', label: '3.3 LIPID+' },
              { id: 'EXTRAS', label: '3.4 EXTRAS' }
            ].map(grp => {
              const active = fagronMacroGroup === grp.id;
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => {
                    setFagronMacroGroup(grp.id);
                    setFagronSubfamilyFilter('ALL');
                  }}
                  style={{
                    padding: '5px 11px',
                    fontSize: '0.74rem',
                    fontWeight: active ? 600 : 500,
                    borderRadius: '6px',
                    border: '1px solid',
                    borderColor: active ? '#1a73e8' : '#dadce0',
                    backgroundColor: active ? '#e8f0fe' : '#ffffff',
                    color: active ? '#1a73e8' : '#3c4043',
                    cursor: 'pointer'
                  }}
                >
                  {grp.label}
                </button>
              );
            })}
          </div>

          {/* 17 Sub-Family Filter Pills */}
          <div className="dna-scroll-row" style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginBottom: '1rem', borderBottom: '1px solid #e8eaed', paddingBottom: '10px' }}>
            <button
              type="button"
              onClick={() => setFagronSubfamilyFilter('ALL')}
              style={{
                padding: '4px 10px',
                fontSize: '0.71rem',
                fontWeight: fagronSubfamilyFilter === 'ALL' ? 600 : 500,
                borderRadius: '999px',
                border: '1px solid',
                borderColor: fagronSubfamilyFilter === 'ALL' ? '#1a73e8' : '#dadce0',
                backgroundColor: fagronSubfamilyFilter === 'ALL' ? '#e8f0fe' : '#ffffff',
                color: fagronSubfamilyFilter === 'ALL' ? '#1a73e8' : '#5f6368',
                cursor: 'pointer'
              }}
            >
              All 17 Sub-Families
            </button>
            {(clinicalProfile.fagron17SubfamilyMatrix || [])
              .filter(sf => fagronMacroGroup === 'ALL' || sf.macroGroup === fagronMacroGroup)
              .map(sf => {
                const active = fagronSubfamilyFilter === sf.code;
                return (
                  <button
                    key={sf.code}
                    type="button"
                    onClick={() => setFagronSubfamilyFilter(sf.code)}
                    style={{
                      padding: '4px 10px',
                      fontSize: '0.71rem',
                      fontWeight: active ? 600 : 500,
                      borderRadius: '999px',
                      border: '1px solid',
                      borderColor: active ? '#1a73e8' : '#dadce0',
                      backgroundColor: active ? '#e8f0fe' : '#f8f9fa',
                      color: active ? '#1a73e8' : '#3c4043',
                      cursor: 'pointer'
                    }}
                  >
                    {sf.code} {getFamilyDisplayName(sf)} ({sf.totalCount})
                  </button>
                );
              })}
          </div>

          {/* Food Cards Grid or Zero-Dead-End AI Scanner Rescue */}
          {(() => {
            const filteredMasterFoods = (clinicalProfile.masterFoodCatalog || [])
              .filter(f => fagronMacroGroup === 'ALL' || f.categoryGroup === fagronMacroGroup)
              .filter(f => fagronSubfamilyFilter === 'ALL' || f.fagronCode === fagronSubfamilyFilter)
              .filter(f => {
                if (foodTrafficFilter === 'all') return true;
                if (foodTrafficFilter === 'green') return f.trafficLight === 'GREEN';
                if (foodTrafficFilter === 'yellow') return f.trafficLight === 'AMBER';
                if (foodTrafficFilter === 'red') return f.trafficLight === 'RED';
                return true;
              })
              .filter(f => {
                if (!onlyDairyFreeSafe) return true;
                const isBovine = (
                  f.fagronCode === '2.4' ||
                  (f.fagronSubfamily && f.fagronSubfamily.toLowerCase().includes('dairy')) ||
                  (f.nameEn && (f.nameEn.toLowerCase().includes('cow') || f.nameEn.toLowerCase().includes('cheese') || f.nameEn.toLowerCase().includes('butter') || f.nameEn.toLowerCase().includes('cream')))
                );
                return !isBovine;
              })
              .filter(f => {
                if (!foodSearchQuery.trim()) return true;
                const q = foodSearchQuery.toLowerCase();
                return (
                  f.nameEn.toLowerCase().includes(q) ||
                  f.nameEs.toLowerCase().includes(q) ||
                  translateFoodNameAr(f.nameEn).toLowerCase().includes(q) ||
                  f.fagronSubfamily.toLowerCase().includes(q) ||
                  f.fagronCode.toLowerCase().includes(q)
                );
              });

            if (filteredMasterFoods.length === 0 && foodSearchQuery.trim()) {
              return (
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #dadce0',
                    borderInlineStart: '4px solid #1a73e8',
                    borderRadius: '8px',
                    padding: '20px 16px',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#202124' }}>
                    {tDna(language, 'noMatches', 'No matches found for')} &quot;{foodSearchQuery.trim()}&quot;
                  </div>
                  {typeof onAnalyzeWithAi === 'function' && (
                    <button
                      type="button"
                      onClick={() => onAnalyzeWithAi(foodSearchQuery.trim())}
                      className="gcp-btn-primary"
                      style={{ minHeight: '44px', padding: '8px 16px', fontSize: '0.80rem', fontWeight: 600 }}
                    >
                      <Sparkles size={15} />
                      <span>{tDna(language, 'analyzeWithAiCta', 'Not in base table? Check with Atlas AI')}</span>
                    </button>
                  )}
                </div>
              );
            }

            return (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '12px' }}>
                {filteredMasterFoods.map(f => {
                  const accent = f.trafficLight === 'GREEN' ? '#1e8e3e' : f.trafficLight === 'AMBER' ? '#f29900' : '#ea4335';
                  const badgeBg = f.trafficLight === 'GREEN' ? '#e6f4ea' : f.trafficLight === 'AMBER' ? '#fef7e0' : '#fce8e6';
                  const badgeBorder = f.trafficLight === 'GREEN' ? '#ceead6' : f.trafficLight === 'AMBER' ? '#fde293' : '#fad2cf';
                  const badgeColor = f.trafficLight === 'GREEN' ? '#137333' : f.trafficLight === 'AMBER' ? '#b06000' : '#c5221f';
                  const label = f.trafficLight === 'GREEN' ? 'EAT FREELY' : f.trafficLight === 'AMBER' ? 'MODERATE (1-2x/WK)' : 'AVOID';

                  return (
                    <div
                      key={f.id}
                      style={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #dadce0',
                        borderInlineStart: `3px solid ${accent}`,
                        borderRadius: '6px',
                        padding: '12px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 1px 2px rgba(60, 64, 67, 0.04)'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                          <span style={{ fontSize: '0.67rem', fontWeight: 600, color: '#5f6368' }}>
                            {f.fagronCode} · {isAr ? (AR_17_FAMILIES[f.fagronCode] || f.fagronSubfamily) : f.fagronSubfamily}
                          </span>
                          <span style={{ fontSize: '0.65rem', fontWeight: 700, backgroundColor: badgeBg, color: badgeColor, border: `1px solid ${badgeBorder}`, padding: '1px 7px', borderRadius: '4px', whiteSpace: 'nowrap' }}>
                            {isAr
                              ? (f.trafficLight === 'GREEN' ? tDna('ar', 'eatFreely') : f.trafficLight === 'AMBER' ? tDna('ar', 'normalPortion') : tDna('ar', 'avoid'))
                              : label}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.90rem', fontWeight: 600, color: '#202124', marginBottom: '2px' }}>
                          {getFoodDisplayName(f)}
                        </div>
                        <div style={{ fontSize: '0.73rem', color: '#5f6368', fontStyle: isAr ? 'normal' : 'italic', marginBottom: '8px' }}>
                          {isAr ? f.nameEn : f.nameEs}
                        </div>
                      </div>

                      <div style={{ borderTop: '1px solid #e8eaed', paddingTop: '8px', fontSize: '0.74rem', color: '#3c4043', lineHeight: 1.45 }}>
                        <div><strong>Portion / Rule:</strong> {f.portionRuleEn}</div>
                        {f.activeNutrientEn && <div style={{ color: '#1a73e8', marginTop: '2px' }}><strong>Nutrient:</strong> {f.activeNutrientEn}</div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      <style jsx>{`
        .dna-matrix-col {
          border-inline-end: 1px solid #dadce0;
        }
        .dna-matrix-col:last-child {
          border-inline-end: none;
        }
        @container gcp-odd-grid (max-width: 559px) {
          .dna-matrix-col {
            border-inline-end: none;
            border-bottom: 1px solid #dadce0;
          }
          .dna-matrix-col:last-child {
            border-bottom: none;
          }
        }
        @media (max-width: 768px) {
          .dna-food-search-input {
            font-size: 16px !important;
          }
        }
      `}</style>
    </div>
  );
}
