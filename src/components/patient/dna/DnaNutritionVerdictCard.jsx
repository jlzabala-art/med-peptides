'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Plus,
  Clock,
  Layers,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  MessageSquare,
} from 'lucide-react';

const VERDICT_COPY = {
  en: {
    GREEN: 'Suitable for Your DNA',
    AMBER: 'Moderate / Adjust Order',
    RED: 'Avoid · DNA Conflict',
    modes: {
      product_label: 'Product Label',
      restaurant_menu: 'Restaurant Menu',
      dish_photo: 'Dish Photo',
      text_ingredients: 'Food / Recipe Text',
      auto: 'Nutrition Scan',
    },
    scoreLabel: 'DNA Fit',
    triggersTitle: 'Hidden DNA Triggers Detected',
    itemsTitle: 'Analyzed Items & Menu Ranking',
    catalogVerified: 'DNA Catalog Verified',
    orderTipPrefix: 'Order / Prep Tip:',
    plateOrderLabel: '1-2-3 Plate Order:',
    timingLabel: 'Timing Rule:',
    swapsTitle: 'Better Green Swaps (1-Tap Add)',
    inList: 'In List',
    addGrocery: 'Grocery',
    showAll: 'Show all',
    showLess: 'Show top 5',
    sendChef: 'Send to Chef / Waiter',
  },
  es: {
    GREEN: 'Apto para tu ADN',
    AMBER: 'Moderar / Adaptar Pedido',
    RED: 'Evitar · Conflicto ADN',
    modes: {
      product_label: 'Etiqueta / Producto',
      restaurant_menu: 'Menú Restaurante',
      dish_photo: 'Foto de Plato',
      text_ingredients: 'Texto / Receta',
      auto: 'Escáner Nutricional',
    },
    scoreLabel: 'Afinidad ADN',
    triggersTitle: 'Disparadores Ocultos Detectados',
    itemsTitle: 'Ranking e Ingredientes Analizados',
    catalogVerified: 'Verificado Catálogo ADN',
    orderTipPrefix: 'Cómo pedirlo:',
    plateOrderLabel: 'Orden 1-2-3 del Plato:',
    timingLabel: 'Regla Horaria:',
    swapsTitle: 'Mejores Alternativas Verdes (+ Lista)',
    inList: 'En Lista',
    addGrocery: 'Lista',
    showAll: 'Ver todos',
    showLess: 'Ver top 5',
    sendChef: 'Enviar a Chef / Camarero',
  },
  ar: {
    GREEN: 'مناسب لحمضك النووي',
    AMBER: 'باعتدال مع تعديل الطلب',
    RED: 'تجنب · تعارض وراثي',
    modes: {
      product_label: 'ملصق منتج',
      restaurant_menu: 'قائمة مطعم',
      dish_photo: 'صورة طبق',
      text_ingredients: 'نص / وصفة',
      auto: 'فحص غذائي',
    },
    scoreLabel: 'ملاءمة الحمض النووي',
    triggersTitle: 'مكونات محفزة مكتشفة',
    itemsTitle: 'تصنيف الأصناف والمكونات',
    catalogVerified: 'موثق من كتالوج DNA',
    orderTipPrefix: 'نصيحة الطلب:',
    plateOrderLabel: 'ترتيب الطبق (1-2-3):',
    timingLabel: 'قاعدة التوقيت:',
    swapsTitle: 'بدائل خضراء أفضل (إضافة للقائمة)',
    inList: 'في القائمة',
    addGrocery: 'للقائمة',
    showAll: 'عرض الكل',
    showLess: 'عرض أول 5',
    sendChef: 'إرسال للشيف / النادل',
  },
};

function getTheme(level) {
  if (level === 'GREEN') {
    return {
      accent: '#1e8e3e',
      bg: '#e6f4ea',
      border: '#ceead6',
      text: '#137333',
      Icon: CheckCircle2,
    };
  }
  if (level === 'RED') {
    return {
      accent: '#ea4335',
      bg: '#fce8e6',
      border: '#fad2cf',
      text: '#c5221f',
      Icon: XCircle,
    };
  }
  return {
    accent: '#f29900',
    bg: '#fef7e0',
    border: '#fde293',
    text: '#b06000',
    Icon: AlertTriangle,
  };
}

function getDotColor(status) {
  if (status === 'GREEN') return '#1e8e3e';
  if (status === 'RED') return '#ea4335';
  return '#f29900';
}

/**
 * Structured Traffic-Light Verdict Card for DNA Nutrition Scanner results
 * (Product labels, restaurant menus, dish photos, and pasted food text).
 */
export default function DnaNutritionVerdictCard({
  verdict,
  language = 'en',
  onAddGroceryItem,
  isGroceryItemChecked,
  chefShareText = null,
  onShareChef,
  compact = false,
}) {
  const [expandedItems, setExpandedItems] = useState(false);

  if (!verdict || typeof verdict !== 'object') return null;

  const copy = VERDICT_COPY[language] || VERDICT_COPY.en;
  const theme = getTheme(verdict.verdict);
  const StatusIcon = theme.Icon;
  const items = Array.isArray(verdict.detectedItems) ? verdict.detectedItems : [];
  const visibleItems = expandedItems || items.length <= 5 ? items : items.slice(0, 5);
  const modeLabel = copy.modes[verdict.mode] || copy.modes.auto;

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: `1px solid ${theme.border}`,
        borderInlineStart: `4px solid ${theme.accent}`,
        borderRadius: '8px',
        padding: compact ? '10px 12px' : '12px',
        marginBottom: '8px',
        boxShadow: '0 1px 3px rgba(60,64,67,0.06)',
        textAlign: 'start',
      }}
    >
      {/* Header Row: Status Pill + Score + Mode Tag */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', marginBottom: '6px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', backgroundColor: theme.bg, color: theme.text, border: `1px solid ${theme.border}`, padding: '3px 9px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 }}>
          <StatusIcon size={13} />
          <span>{copy[verdict.verdict] || copy.AMBER}</span>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span
            className="dna-bidi-ltr"
            style={{
              fontSize: '0.70rem',
              fontWeight: 700,
              backgroundColor: '#f1f3f4',
              color: '#202124',
              padding: '2px 7px',
              borderRadius: '4px',
              border: '1px solid #dadce0',
            }}
          >
            {verdict.suitabilityScore}/100 · {copy.scoreLabel}
          </span>
          <span style={{ fontSize: '0.66rem', fontWeight: 600, color: '#5f6368', backgroundColor: '#f8f9fa', border: '1px solid #e8eaed', padding: '2px 6px', borderRadius: '4px' }}>
            {modeLabel}
          </span>
        </div>
      </div>

      {/* Item Title & Headline */}
      {verdict.itemTitle && (
        <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#202124', marginBottom: '2px' }}>
          {verdict.itemTitle}
        </div>
      )}
      {verdict.headline && (
        <div style={{ fontSize: '0.76rem', color: '#3c4043', marginBottom: '8px', lineHeight: 1.45 }}>
          {verdict.headline}
        </div>
      )}

      {/* Hidden DNA Triggers */}
      {Array.isArray(verdict.flaggedTriggers) && verdict.flaggedTriggers.length > 0 && (
        <div style={{ backgroundColor: '#fef7e0', border: '1px solid #fde293', borderRadius: '6px', padding: '7px 9px', marginBottom: '8px' }}>
          <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#b06000', marginBottom: '4px', textTransform: 'uppercase' }}>
            {copy.triggersTitle}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
            {verdict.flaggedTriggers.map((trig, idx) => (
              <span
                key={idx}
                style={{
                  fontSize: '0.69rem',
                  fontWeight: 600,
                  backgroundColor: '#fce8e6',
                  color: '#c5221f',
                  border: '1px solid #fad2cf',
                  padding: '2px 7px',
                  borderRadius: '4px',
                }}
              >
                {trig}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Detected Items / Menu Breakdown */}
      {visibleItems.length > 0 && (
        <div style={{ marginBottom: '8px' }}>
          <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#5f6368', marginBottom: '4px', textTransform: 'uppercase' }}>
            {copy.itemsTitle}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            {visibleItems.map((item, idx) => {
              const dotClr = getDotColor(item.status);
              return (
                <div
                  key={idx}
                  style={{
                    backgroundColor: '#f8f9fa',
                    border: '1px solid #e8eaed',
                    borderRadius: '6px',
                    padding: '6px 8px',
                    fontSize: '0.73rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: '#202124' }}>
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: dotClr, flexShrink: 0 }} />
                      <span>{item.name}</span>
                    </div>
                    {item.verifiedFromCatalog && (
                      <span
                        title={copy.catalogVerified}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          fontSize: '0.62rem',
                          fontWeight: 600,
                          color: '#1a73e8',
                          backgroundColor: '#e8f0fe',
                          padding: '1px 6px',
                          borderRadius: '999px',
                        }}
                      >
                        <ShieldCheck size={10} />
                        <span>DNA</span>
                      </span>
                    )}
                  </div>
                  {item.reason && (
                    <div style={{ color: '#5f6368', fontSize: '0.70rem', marginTop: '2px', lineHeight: 1.4 }}>
                      {item.reason}
                    </div>
                  )}
                  {item.orderTip && (
                    <div style={{ color: '#1a73e8', fontSize: '0.69rem', fontWeight: 600, marginTop: '3px' }}>
                      {copy.orderTipPrefix} {item.orderTip}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {items.length > 5 && (
            <button
              type="button"
              onClick={() => setExpandedItems((prev) => !prev)}
              style={{
                marginTop: '5px',
                border: 'none',
                background: 'transparent',
                color: '#1a73e8',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 0',
              }}
            >
              {expandedItems ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              <span>
                {expandedItems ? copy.showLess : `${copy.showAll} (${items.length})`}
              </span>
            </button>
          )}
        </div>
      )}

      {/* 1-2-3 Plate Sequence & Circadian Timing Callout */}
      {(verdict.plateOrderTip || verdict.timingNote) && (
        <div style={{ backgroundColor: '#e8f0fe', border: '1px solid #d2e3fc', borderRadius: '6px', padding: '7px 9px', marginBottom: '8px', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.71rem', color: '#174ea6' }}>
          {verdict.plateOrderTip && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
              <Layers size={13} style={{ marginTop: '2px', flexShrink: 0 }} />
              <span><strong>{copy.plateOrderLabel}</strong> {verdict.plateOrderTip}</span>
            </div>
          )}
          {verdict.timingNote && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
              <Clock size={13} style={{ marginTop: '2px', flexShrink: 0 }} />
              <span><strong>{copy.timingLabel}</strong> {verdict.timingNote}</span>
            </div>
          )}
        </div>
      )}

      {/* Better Green Swaps + 1-Tap Add to Grocery */}
      {Array.isArray(verdict.betterSwaps) && verdict.betterSwaps.length > 0 && (
        <div>
          <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#137333', marginBottom: '4px', textTransform: 'uppercase' }}>
            {copy.swapsTitle}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
            {verdict.betterSwaps.map((swap, idx) => {
              const inList = typeof isGroceryItemChecked === 'function' ? isGroceryItemChecked(swap) : false;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onAddGroceryItem?.(swap)}
                  style={{
                    minHeight: '36px',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: '1px solid',
                    borderColor: inList ? '#ceead6' : '#a8dab5',
                    backgroundColor: inList ? '#e6f4ea' : '#ffffff',
                    color: '#137333',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Plus size={12} />
                  <span>{inList ? `${copy.inList}: ${swap}` : `${copy.addGrocery}: ${swap}`}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional Chef / Waiter Share */}
      {chefShareText && onShareChef && (
        <div style={{ marginTop: '8px', paddingTop: '6px', borderTop: '1px solid #e8eaed' }}>
          <button
            type="button"
            onClick={() => onShareChef(chefShareText)}
            className="gcp-btn-secondary"
            style={{ minHeight: '36px', fontSize: '0.72rem', padding: '4px 10px' }}
          >
            <MessageSquare size={12} />
            <span>{copy.sendChef}</span>
          </button>
        </div>
      )}
    </div>
  );
}
