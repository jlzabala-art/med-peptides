/**
 * loadEuropeptidesPens.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Authoritative Firestore loader for Vol. II (Multi-Dose Pre-Filled Pens & 3 mL
 * Cartridges) sourced from EU Hub stock (EUR base pricing).
 *
 * Applies Atlas institutional margin policy:
 *   - Wholeseller (default public / Nuria schedule): Cost + 15% Mediluxe + 15% Wholeseller (1.3225x)
 *   - Distributor tier (isDistributor=true):         Cost + 15% (1.15x)
 * Zero internal acquisition costs or supplier identifiers are exposed when !isAdmin.
 */

import { adminDb } from '@/lib/firebaseAdmin';
import { sanitizePublicProductForViewer } from '@/lib/supplierSanitizer';
import { FX_RATES_FROM_EUR, CURRENCY_SYMBOLS } from '@/constants/fxRates';
import dnLabClinicalReference from '@/data/dnLabPensCatalog.json';

const round2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;

/**
 * Category & clinical posology rules indexed by lowercase peptide key.
 * Each entry ensures 100% populated cartridge dosing, click-dial math (1 click = 0.01 mL),
 * frequency, and cycle duration for all EU Hub pre-filled/cartridge pens.
 */
const PEN_CLINICAL_METADATA = [
  {
    match: ['tirzepatide'],
    category: 'Weight Loss & Metabolic',
    color: '#0d9488',
    targetDoseMg: 2.5,
    frequency: 'Once weekly, Subcutaneous',
    frequencyEs: '1 vez/semana · Subcutánea',
    cycle: '12 to 24 weeks titration',
    cycleEs: '12 a 24 semanas (titulación)',
    timing: 'Same day each week, with or without meals',
    timingEs: 'Mismo día cada semana, con o sin comidas',
  },
  {
    match: ['semaglutide'],
    category: 'Weight Loss & Metabolic',
    color: '#0d9488',
    targetDoseMg: 0.25,
    frequency: 'Once weekly, Subcutaneous',
    frequencyEs: '1 vez/semana · Subcutánea',
    cycle: '12 to 24 weeks titration',
    cycleEs: '12 a 24 semanas (titulación)',
    timing: 'Same day each week',
    timingEs: 'Mismo día cada semana',
  },
  {
    match: ['survodutide', 'retatrutide'],
    category: 'Weight Loss & Metabolic',
    color: '#0d9488',
    targetDoseMg: 1.0,
    frequency: 'Once weekly, Subcutaneous',
    frequencyEs: '1 vez/semana · Subcutánea',
    cycle: '12 to 24 weeks titration',
    cycleEs: '12 a 24 semanas (titulación)',
    timing: 'Fixed weekly day',
    timingEs: 'Día fijo cada semana',
  },
  {
    match: ['aod-9604', 'aod9604'],
    category: 'Weight Loss & Metabolic',
    color: '#0d9488',
    targetDoseMg: 0.3,
    frequency: 'Once daily, fasted AM',
    frequencyEs: '1 vez/día, mañana en ayunas',
    cycle: '8 to 12 weeks',
    cycleEs: '8 a 12 semanas',
    timing: 'Morning fasting (30-45 min pre-meal)',
    timingEs: 'Mañana en ayunas (30-45 min antes de comer)',
  },
  {
    match: ['hgh frag', 'frag 176'],
    category: 'Weight Loss & Metabolic',
    color: '#0d9488',
    targetDoseMg: 0.25,
    frequency: 'Once daily, fasted AM or pre-cardio',
    frequencyEs: '1 vez/día, en ayunas o pre-cardio',
    cycle: '8 to 12 weeks',
    cycleEs: '8 a 12 semanas',
    timing: 'Morning fasting',
    timingEs: 'Mañana en ayunas',
  },
  {
    match: ['adipotide'],
    category: 'Weight Loss & Metabolic',
    color: '#0d9488',
    targetDoseMg: 0.2,
    frequency: 'Once daily (monitored renal protocol)',
    frequencyEs: '1 vez/día (bajo control renal)',
    cycle: '28 days max',
    cycleEs: '28 días máx.',
    timing: 'Morning fasting · hydrate thoroughly',
    timingEs: 'Mañana en ayunas · hidratación abundante',
  },
  {
    match: ['aicar'],
    category: 'Weight Loss & Metabolic',
    color: '#0d9488',
    targetDoseMg: 2.5,
    frequency: '3x weekly pre-exercise',
    frequencyEs: '3 veces/semana pre-entrenamiento',
    cycle: '4 to 6 weeks',
    cycleEs: '4 a 6 semanas',
    timing: '30-45 min prior to endurance training',
    timingEs: '30-45 min antes del ejercicio de resistencia',
  },
  {
    match: ['5-amino-1mq', '5amino'],
    category: 'Weight Loss & Metabolic',
    color: '#0d9488',
    targetDoseMg: 5.0,
    frequency: 'Once daily, morning',
    frequencyEs: '1 vez/día por la mañana',
    cycle: '4 to 8 weeks',
    cycleEs: '4 a 8 semanas',
    timing: 'Morning before breakfast',
    timingEs: 'Por la mañana antes del desayuno',
  },
  {
    match: ['bpc-157 + tb-500', 'tb + bpc + ghk'],
    category: 'Tissue Repair & Recovery',
    color: '#059669',
    targetDoseMg: 0.5,
    frequency: 'Once daily, Subcutaneous',
    frequencyEs: '1 vez/día · Subcutánea',
    cycle: '4 to 6 weeks',
    cycleEs: '4 a 6 semanas',
    timing: 'Morning or evening near target zone',
    timingEs: 'Mañana o noche próximo a la zona objetivo',
  },
  {
    match: ['bpc-157'],
    category: 'Tissue Repair & Recovery',
    color: '#059669',
    targetDoseMg: 0.25,
    frequency: 'Once or twice daily, Subcutaneous',
    frequencyEs: '1–2 veces/día · Subcutánea',
    cycle: '4 to 6 weeks',
    cycleEs: '4 a 6 semanas',
    timing: 'Morning and/or evening',
    timingEs: 'Mañana y/o noche',
  },
  {
    match: ['tb-500', 'tb500'],
    category: 'Tissue Repair & Recovery',
    color: '#059669',
    targetDoseMg: 0.5,
    frequency: '3x weekly, Subcutaneous',
    frequencyEs: '3 veces/semana · Subcutánea',
    cycle: '4 to 6 weeks',
    cycleEs: '4 a 6 semanas',
    timing: 'Every 2-3 days consistently',
    timingEs: 'Cada 2-3 días de forma constante',
  },
  {
    match: ['ara-290', 'ara290'],
    category: 'Tissue Repair & Recovery',
    color: '#059669',
    targetDoseMg: 1.0,
    frequency: 'Once daily, Subcutaneous',
    frequencyEs: '1 vez/día · Subcutánea',
    cycle: '28 days',
    cycleEs: '28 días',
    timing: 'Consistent daily schedule',
    timingEs: 'Horario diario constante',
  },
  {
    match: ['ll-37', 'll37'],
    category: 'Tissue Repair & Recovery',
    color: '#059669',
    targetDoseMg: 0.25,
    frequency: 'Once daily (max 4-6 weeks)',
    frequencyEs: '1 vez/día (máx. 4-6 semanas)',
    cycle: '4 to 6 weeks',
    cycleEs: '4 a 6 semanas',
    timing: 'Morning SubQ; reassess immune markers',
    timingEs: 'Subcutánea matinal; reevaluar marcadores inmunes',
  },
  {
    match: ['cjc-1295 (with dac)', 'with dac'],
    category: 'Growth Hormone Optimization',
    color: '#2563eb',
    targetDoseMg: 0.5,
    frequency: 'Once or twice weekly (long t1/2)',
    frequencyEs: '1–2 veces/semana (t1/2 prolongada)',
    cycle: '8 to 12 weeks',
    cycleEs: '8 a 12 semanas',
    timing: 'Evening at bedtime',
    timingEs: 'Noche al acostarse',
  },
  {
    match: ['cjc-1295 + ipamorelin', 'cjc-1295 no dac', 'ipamorelin', 'sermorelin', 'ghrp-2', 'ghrp-6', 'hexarelin', 'tesamorelin'],
    category: 'Growth Hormone Optimization',
    color: '#2563eb',
    targetDoseMg: 0.2,
    frequency: 'Once nightly (5 nights ON / 2 OFF)',
    frequencyEs: 'Nocturna (5 noches ON / 2 OFF)',
    cycle: '8 to 12 weeks',
    cycleEs: '8 a 12 semanas',
    timing: 'Bedtime (>=2h fasted post-dinner)',
    timingEs: 'Al acostarse (>=2 h en ayunas tras cena)',
  },
  {
    match: ['igf-1', 'mgf'],
    category: 'Growth Hormone Optimization',
    color: '#2563eb',
    targetDoseMg: 0.05,
    frequency: 'Post-workout / 3-5x weekly',
    frequencyEs: 'Post-entrenamiento / 3–5 veces/sem',
    cycle: '4 to 6 weeks',
    cycleEs: '4 a 6 semanas',
    timing: 'Immediately post-training',
    timingEs: 'Inmediatamente tras el entrenamiento',
  },
  {
    match: ['epithalon'],
    category: 'Metabolic & Longevity',
    color: '#4f46e5',
    targetDoseMg: 1.0,
    frequency: 'Once daily (10-20 day pulse)',
    frequencyEs: '1 vez/día (pulso de 10-20 días)',
    cycle: '10 to 20 days (biannual)',
    cycleEs: '10 a 20 días (semestral)',
    timing: 'Evening or morning fasting',
    timingEs: 'Noche o mañana en ayunas',
  },
  {
    match: ['foxo4'],
    category: 'Metabolic & Longevity',
    color: '#4f46e5',
    targetDoseMg: 1.0,
    frequency: 'Mon / Wed / Fri (senolytic pulse)',
    frequencyEs: 'Lun / Mié / Vie (pulso senolítico)',
    cycle: '2 to 3 weeks intermittent',
    cycleEs: '2 a 3 semanas (intermitente)',
    timing: 'Alternate days under clinical monitoring',
    timingEs: 'Días alternos bajo supervisión médica',
  },
  {
    match: ['mots-c', 'ss-31'],
    category: 'Metabolic & Longevity',
    color: '#4f46e5',
    targetDoseMg: 1.0,
    frequency: '3x weekly, pre-activity',
    frequencyEs: '3 veces/semana pre-actividad',
    cycle: '4 to 8 weeks',
    cycleEs: '4 a 8 semanas',
    timing: 'Morning prior to physical activity',
    timingEs: 'Mañana antes de la actividad física',
  },
  {
    match: ['nad+'],
    category: 'Metabolic & Longevity',
    color: '#4f46e5',
    targetDoseMg: 10.0,
    frequency: '2-3x weekly, Subcutaneous',
    frequencyEs: '2–3 veces/semana · Subcutánea',
    cycle: '8 to 12 weeks',
    cycleEs: '8 a 12 semanas',
    timing: 'Morning (slow subcutaneous injection)',
    timingEs: 'Mañana (inyección subcutánea lenta)',
  },
  {
    match: ['thymalin', 'thymosin alpha'],
    category: 'Metabolic & Longevity',
    color: '#4f46e5',
    targetDoseMg: 0.5,
    frequency: '2-3x weekly, Subcutaneous',
    frequencyEs: '2–3 veces/semana · Subcutánea',
    cycle: '4 to 8 weeks',
    cycleEs: '4 a 8 semanas',
    timing: 'Morning consistently',
    timingEs: 'Mañana en horario constante',
  },
  {
    match: ['vip'],
    category: 'Metabolic & Longevity',
    color: '#4f46e5',
    targetDoseMg: 0.25,
    frequency: 'Once daily, Subcutaneous',
    frequencyEs: '1 vez/día · Subcutánea',
    cycle: '4 to 6 weeks',
    cycleEs: '4 a 6 semanas',
    timing: 'Morning with blood pressure baseline',
    timingEs: 'Mañana con control basal de tensión arterial',
  },
  {
    match: ['dsip', 'oxytocin', 'selank', 'semax'],
    category: 'Cognitive, Sleep & Neuro',
    color: '#7c3aed',
    targetDoseMg: 0.25,
    frequency: 'Nightly (DSIP) or AM (neuropeptides)',
    frequencyEs: 'Nocturna (DSIP) o mañanas (neuropéptidos)',
    cycle: '2 to 4 weeks',
    cycleEs: '2 a 4 semanas',
    timing: '2-3h pre-sleep (DSIP) / Morning (Oxytocin)',
    timingEs: '2-3 h antes de dormir (DSIP) / Mañana (Oxitocina)',
  },
  {
    match: ['ghk-cu', 'snap-8', 'melanotan', 'mt-1'],
    category: 'Aesthetic & Skin Longevity',
    color: '#db2777',
    targetDoseMg: 1.0,
    frequency: 'Once daily or 3x weekly, Subcutaneous',
    frequencyEs: 'Diaria o 3 veces/semana · Subcutánea',
    cycle: '4 to 8 weeks',
    cycleEs: '4 a 8 semanas',
    timing: 'Evening at bedtime',
    timingEs: 'Noche al acostarse',
  },
  {
    match: ['pt-141', 'kisspeptin', 'gonadorelin'],
    category: 'Sexual Wellness & Libido',
    color: '#be123c',
    targetDoseMg: 0.5,
    frequency: 'As needed or 2-3x weekly',
    frequencyEs: 'A demanda o 2–3 veces/semana',
    cycle: 'As clinically directed',
    cycleEs: 'Según criterio médico',
    timing: '2-4h prior (PT-141) / 2-3x wk (HPG axis)',
    timingEs: '2-4 h antes (PT-141) / 2-3 veces/sem (eje HPG)',
  },
  {
    match: ['hcg'],
    category: 'Sexual Wellness & Libido',
    color: '#be123c',
    targetDoseIu: 500,
    frequency: '2-3x weekly, Subcutaneous',
    frequencyEs: '2–3 veces/semana · Subcutánea',
    cycle: 'Ongoing TRT/fertility protocol',
    cycleEs: 'Protocolo continuo TRT / fertilidad',
    timing: 'Fixed days (e.g. Mon / Thu)',
    timingEs: 'Días fijos (ej. Lun / Jue)',
  },
  {
    match: ['hmg'],
    category: 'Sexual Wellness & Libido',
    color: '#be123c',
    targetDoseIu: 25,
    frequency: '2-3x weekly, Subcutaneous',
    frequencyEs: '2–3 veces/semana · Subcutánea',
    cycle: '6 to 12 weeks fertility cycle',
    cycleEs: 'Ciclo de fertilidad 6 a 12 semanas',
    timing: 'Fixed days alongside protocol',
    timingEs: 'Días fijos según protocolo clínico',
  },
];

function matchClinicalMeta(name = '') {
  const lower = String(name || '').toLowerCase();
  for (const entry of PEN_CLINICAL_METADATA) {
    if (entry.match.some((kw) => lower.includes(kw))) return entry;
  }
  return {
    category: 'Metabolic & Longevity',
    color: '#0d9488',
    targetDoseMg: 0.5,
    frequency: 'Once daily, Subcutaneous',
    frequencyEs: '1 vez/día · Subcutánea',
    cycle: '4 to 8 weeks',
    cycleEs: '4 a 8 semanas',
    timing: 'Morning or evening on consistent schedule',
    timingEs: 'Mañana o noche en horario constante',
  };
}

/**
 * Matches an optional reference record from legacy dnLab catalog only for descriptive timing/needle text,
 * NEVER for SKU or pricing.
 */
const refByNameMap = new Map();
if (Array.isArray(dnLabClinicalReference)) {
  for (const r of dnLabClinicalReference) {
    const k = String(r.name || '')
      .toLowerCase()
      .replace(/\(.*?\)/g, '')
      .replace(/[^a-z0-9]+/g, '');
    if (k) refByNameMap.set(k, r);
  }
}

function buildVariantDosingFields({ dosageStr, baseCostEur, wholesaleEur, mediluxeEur, distributorEur, meta, currency, fxRate, isEs = false }) {
  const volumeMl = 3; // Standard European 3.0 mL pre-filled pen / cartridge
  const totalSteps = 300; // 1 mechanical click = 0.01 mL -> 300 clicks / 3 mL cartridge
  const cleanDosage = String(dosageStr || '5 mg').trim();
  const isIu = /\biu\b/i.test(cleanDosage);

  // Extract numeric amounts across mono or stack formulas (e.g. "10mg + 10mg" or "5000iu")
  const rawNums = (cleanDosage.match(/\d+(?:\.\d+)?/g) || []).map((n) => parseFloat(n));
  const primaryAmt = rawNums[0] || 5;
  const clickWord = isEs ? 'clic' : 'click';

  let clicksPerDose = 10;
  let doseBreakdown;

  if (isIu) {
    const targetIu = meta.targetDoseIu || Math.max(5, Math.round(primaryAmt / 15));
    const iuPerClick = primaryAmt / totalSteps;
    clicksPerDose = Math.min(60, Math.max(4, Math.round(targetIu / Math.max(0.01, iuPerClick))));
    const actualIu = Math.round(clicksPerDose * iuPerClick);
    const clickRateStr = iuPerClick >= 1 ? `${Math.round(iuPerClick)} IU/${clickWord}` : `${iuPerClick.toFixed(2)} IU/${clickWord}`;
    doseBreakdown = `${actualIu.toLocaleString('en-US')} IU (${clickRateStr})`;
  } else {
    const targetMg = meta.targetDoseMg || (primaryAmt >= 50 ? 1.5 : primaryAmt >= 15 ? 0.5 : 0.25);
    const mgPerClick = primaryAmt / totalSteps;
    clicksPerDose = Math.min(60, Math.max(4, Math.round(targetMg / Math.max(0.0001, mgPerClick))));
    // Keep clean 5/10/12/15/20/25/30 steps when natural, capped at 60 clicks per turn
    if (clicksPerDose < 5) clicksPerDose = 5;

    if (rawNums.length > 1) {
      // Co-formulated blend: express per-active dose per click & at clicksPerDose
      const doseParts = rawNums.map((totMg) => {
        const deliveredMg = (totMg / totalSteps) * clicksPerDose;
        if (deliveredMg >= 1) return `${Number(deliveredMg.toFixed(2))} mg`;
        return `${Math.round(deliveredMg * 1000)} mcg`;
      });
      doseBreakdown = doseParts.join(' + ');
    } else {
      const deliveredMg = mgPerClick * clicksPerDose;
      const deliveredStr =
        deliveredMg >= 1
          ? `${Number(deliveredMg.toFixed(2))} mg`
          : `${Math.round(deliveredMg * 1000)} mcg`;
      const perClickMcg = mgPerClick * 1000;
      const rateStr =
        perClickMcg >= 1000
          ? `${Number((perClickMcg / 1000).toFixed(2))} mg/${clickWord}`
          : `${Number(perClickMcg.toFixed(1))} mcg/${clickWord}`;
      doseBreakdown = `${deliveredStr} (${rateStr})`;
    }
  }

  const dosesPerPen = Math.max(1, Math.floor(totalSteps / clicksPerDose));
  const convertedWholesale = round2(wholesaleEur * fxRate);
  const convertedClinic = round2(convertedWholesale * 1.15);

  return {
    concentration: cleanDosage,
    dosage: cleanDosage,
    volume: `${volumeMl} mL`,
    totalUnits: totalSteps,
    recommendedDoseUnits: clicksPerDose,
    clicksPerDose,
    clicksRange: String(clicksPerDose),
    doseBreakdown,
    dosesPerPenLabel: `${dosesPerPen} ${isEs ? 'dosis' : 'doses'} · ${volumeMl} mL`,
    frequency: isEs ? meta.frequencyEs || meta.frequency : meta.frequency,
    cycleDuration: isEs ? meta.cycleEs || meta.cycle : meta.cycle,
    daysSupply: Math.min(90, Math.max(14, dosesPerPen)),
    // EUR base + converted pricing structure compatible with usePricing & pensDossierPdf
    currency: 'EUR',
    origCurrency: 'EUR',
    wholesalePriceEur: wholesaleEur,
    wholesalePrice: wholesaleEur,
    wholesellerPrice: wholesaleEur,
    clinicPrice: round2(wholesaleEur * 1.15),
    price: wholesaleEur,
    convertedPrice: convertedWholesale,
    convertedCurrency: currency,
    pricing: {
      currency: 'EUR',
      wholesalePriceEur: wholesaleEur,
      convertedPrice: convertedWholesale,
      convertedClinicPrice: convertedClinic,
      wholesale: { perUnit: wholesaleEur, currency: 'EUR' },
      clinic: { perUnit: round2(wholesaleEur * 1.15), currency: 'EUR' },
    },
    _internalCostEur: baseCostEur,
    _internalMediluxeEur: mediluxeEur,
    _internalDistributorEur: distributorEur,
  };
}

/**
 * Loads the live Europeptides (Sofia, Bulgaria · EU Hub) pen portfolio from Firestore,
 * deduplicates overlapping single-cartridge vs pre-filled duplicates, enriches clinical dial math
 * (mechanical click-dial: 1 click = 0.01 mL), and applies Wholeseller (+15% + 15%) pricing.
 */
export async function loadEuropeptidesPens({
  currency = 'EUR',
  isDistributor = false,
  isAdmin = false,
  isEs = false,
} = {}) {
  const validCurrency = ['EUR', 'USD', 'AED'].includes(String(currency).toUpperCase())
    ? String(currency).toUpperCase()
    : 'EUR';
  const fxRate = FX_RATES_FROM_EUR[validCurrency] || 1;
  const currencySymbol = CURRENCY_SYMBOLS[validCurrency] || '€';

  if (!adminDb) return [];

  try {
    const [supSnap, aminoDoc] = await Promise.all([
      adminDb.collection('products').where('supplierIds', 'array-contains', 'supplier-europeptides').limit(150).get(),
      adminDb.collection('products').doc('5-amino-1mq').get(),
    ]);

    const allDocs = [...supSnap.docs];
    if (aminoDoc.exists && !allDocs.some((d) => d.id === aminoDoc.id)) {
      allDocs.push(aminoDoc);
    }

    const dedupMap = new Map();

    for (const docSnap of allDocs) {
      const data = docSnap.data() || {};
      if (data.status === 'archived' || data.status === 'hidden') continue;

      const rawVariants = Array.isArray(data.variants) ? data.variants : [];
      for (const v of rawVariants) {
        const supStr = String(v.supplierName || v.supplier || v.supplierId || '').toLowerCase();
        if (!supStr.includes('europeptides')) continue;

        const fmtStr = `${v.format || ''} ${v.presentation || ''} ${v.dosageForm || ''} ${v.presentationName || ''}`.toLowerCase();
        if (!(/pen|cartridge/.test(fmtStr))) continue;

        const baseCostEur = Number(
          v.cost_tiers?.cost_1 ??
            v.cost_1 ??
            v.pricing?.master?.perUnit ??
            v.unit_price ??
            0
        );
        if (!Number.isFinite(baseCostEur) || baseCostEur <= 0) continue;

        const cleanName = String(data.canonicalName || data.name || docSnap.id).trim();
        const rawDose = String(v.dosage || v.dose || data.dosage || '').trim();
        const skuKey = String(v.sku || '').trim().toUpperCase();
        const normNameKey = cleanName.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '');
        const normDoseKey = rawDose.toLowerCase().replace(/\s+/g, '');
        const dedupKey = skuKey || `${normNameKey}::${normDoseKey}`;

        if (dedupMap.has(dedupKey)) continue;

        const mediluxeEur = round2(baseCostEur * 1.15);
        const wholesaleEur = isDistributor ? mediluxeEur : round2(mediluxeEur * 1.15);

        dedupMap.set(dedupKey, {
          docId: docSnap.id,
          slug: data.slug || docSnap.id,
          name: cleanName,
          description: data.description || data.clinicalSummary || '',
          sku: skuKey || `ATL-PEN-${normNameKey.slice(0, 8).toUpperCase()}`,
          dosage: rawDose,
          presentation: v.presentationName || v.dosageForm || v.presentation || 'Single Cartridge / Pre-Filled Pen',
          leadTime: v.leadTime || '2-4 business days (EU Hub)',
          baseCostEur,
          mediluxeEur,
          wholesaleEur,
          meta: matchClinicalMeta(cleanName),
        });
      }
    }

    // Group variants under their parent peptide molecule cleanly while preserving all priced strengths
    const productGroups = new Map();
    let seq = 0;

    for (const item of dedupMap.values()) {
      const groupKey = item.name.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '') || item.docId;
      const refMeta = refByNameMap.get(groupKey) || null;
      const enrichedVariant = buildVariantDosingFields({
        dosageStr: item.dosage,
        baseCostEur: item.baseCostEur,
        wholesaleEur: item.wholesaleEur,
        mediluxeEur: item.mediluxeEur,
        distributorEur: item.mediluxeEur,
        meta: item.meta,
        currency: validCurrency,
        fxRate,
        isEs,
      });

      const variantObj = {
        id: `${item.docId}-${item.dosage.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        label: `${item.dosage} / 3 mL (${item.presentation})`,
        sku: item.sku,
        presentation: item.presentation,
        leadTime: item.leadTime,
        ...enrichedVariant,
      };

      if (!isAdmin) {
        delete variantObj._internalCostEur;
        delete variantObj._internalMediluxeEur;
        delete variantObj._internalDistributorEur;
      }

      if (!productGroups.has(groupKey)) {
        seq += 1;
        productGroups.set(groupKey, {
          id: item.docId,
          slug: item.slug,
          itemNumber: seq,
          name: item.name,
          sku: item.sku,
          category: item.meta.category,
          categoryColor: item.meta.color,
          categoryBg: '#f0fdfa',
          categoryBorder: '#99f6e4',
          format: 'pre_filled_pen',
          presentation: isEs ? 'Pluma / Cartucho Multidosis 3 mL' : '3 mL Multi-Dose Cartridge / Pen',
          description:
            item.description ||
            refMeta?.description ||
            (isEs
              ? 'Formulación en cartucho/pluma multidosis 3 mL grado GMP Hub UE (pureza >=99,0% verificada por HPLC).'
              : 'EU Hub GMP-grade peptide 3 mL multi-dose pen formulation (>=99.0% HPLC purity verified).'),
          timing: isEs ? item.meta.timingEs || refMeta?.timing || item.meta.timing : refMeta?.timing || item.meta.timing,
          needle: refMeta?.needle || '31G x 4mm / 32G x 4mm Micro-Fine',
          storage: refMeta?.storage || (isEs
            ? 'Refrigerar entre 2°C y 8°C. Proteger de la luz. Estabilidad 30 días tras apertura.'
            : 'Refrigerate 2°C - 8°C. Protect from light. 30-day beyond-use stability once pierced.'),
          purity: refMeta?.purity || '>= 99.0% (RP-HPLC certified)',
          currency: 'EUR',
          currencySymbol,
          wholesalePrice: variantObj.wholesalePrice,
          price: variantObj.wholesalePrice,
          pricing: variantObj.pricing,
          variants: [variantObj],
        });
      } else {
        productGroups.get(groupKey).variants.push(variantObj);
      }
    }

    // Sort cleanly by category order then molecule name
    const CATEGORY_ORDER = [
      'Tissue Repair & Recovery',
      'Weight Loss & Metabolic',
      'Growth Hormone Optimization',
      'Metabolic & Longevity',
      'Cognitive, Sleep & Neuro',
      'Aesthetic & Skin Longevity',
      'Sexual Wellness & Libido',
    ];

    const list = [...productGroups.values()].sort((a, b) => {
      const ca = CATEGORY_ORDER.indexOf(a.category);
      const cb = CATEGORY_ORDER.indexOf(b.category);
      if (ca !== cb) return (ca === -1 ? 99 : ca) - (cb === -1 ? 99 : cb);
      return a.name.localeCompare(b.name);
    });

    return list.map((p, idx) =>
      sanitizePublicProductForViewer(
        {
          ...p,
          itemNumber: idx + 1,
        },
        { isAdmin }
      )
    );
  } catch (err) {
    console.error('[loadEuropeptidesPens] Error loading EU Hub pens:', err);
    return [];
  }
}
