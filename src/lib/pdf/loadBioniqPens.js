/**
 * loadBioniqPens.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Authoritative Firestore loader for Vol. II (Multi-Dose 3 mL Peptide Pens &
 * Therapeutic Pen Bundles) supplied by Bioniq (`supplier-bioniq`).
 *
 * Commercial & Confidentiality Rules:
 *   - Published B2B pricing uses the agreed Wholeseller tariff (already inclusive
 *     of +15% Mediluxe + 15% Wholeseller — never multiplied again, zero volume/MOQ
 *     discount tiers exposed in PDF/public catalog).
 *   - Full Retail (EU/AED) and MOQ volume tiers (10-49 / 50-99 / 100+) remain
 *     stored inside Firestore for downstream admin/internal use only.
 *   - Zero supplier identifiers or internal cost structures are exposed when !isAdmin.
 */

import { adminDb } from '@/lib/firebaseAdmin';
import { sanitizePublicProductForViewer } from '@/lib/supplierSanitizer';
import { FX_RATES_FROM_EUR, CURRENCY_SYMBOLS } from '@/constants/fxRates';

const round2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;

const PEN_CLINICAL_METADATA = [
  {
    match: ['glp-3', 'retatrutide'],
    category: 'Weight Loss & Metabolic',
    color: '#0d9488',
    targetDoseMg: 2.0,
    frequency: 'Once weekly, Subcutaneous',
    frequencyEs: '1 vez/semana · Subcutánea',
    cycle: '12 to 24 weeks titration',
    cycleEs: '12 a 24 semanas (titulación)',
    timing: 'Fixed weekly day, with or without meals',
    timingEs: 'Día fijo semanal, con o sin comidas',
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
    match: ['bpc-157 + tb-500', 'bpc+tb'],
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
    targetDoseMg: 0.5,
    frequency: 'Once or twice daily, Subcutaneous',
    frequencyEs: '1–2 veces/día · Subcutánea',
    cycle: '4 to 6 weeks',
    cycleEs: '4 a 6 semanas',
    timing: 'Morning and/or evening',
    timingEs: 'Mañana y/o noche',
  },
  {
    match: ['tb-500', 'tb 500', 'thymosin beta'],
    category: 'Tissue Repair & Recovery',
    color: '#059669',
    targetDoseMg: 0.75,
    frequency: '3x weekly, Subcutaneous',
    frequencyEs: '3 veces/semana · Subcutánea',
    cycle: '4 to 6 weeks',
    cycleEs: '4 a 6 semanas',
    timing: 'Every 2-3 days consistently',
    timingEs: 'Cada 2-3 días de forma constante',
  },
  {
    match: ['kpv'],
    category: 'Tissue Repair & Recovery',
    color: '#059669',
    targetDoseMg: 0.5,
    frequency: 'Once daily, Subcutaneous',
    frequencyEs: '1 vez/día · Subcutánea',
    cycle: '4 to 8 weeks',
    cycleEs: '4 a 8 semanas',
    timing: 'Morning or evening consistently',
    timingEs: 'Mañana o noche en horario constante',
  },
  {
    match: ['cjc-1295 no dac + ipamorelin', 'cjc 1295 no dac + ipamorelin'],
    category: 'Growth Hormone Optimization',
    color: '#2563eb',
    targetDoseMg: 0.3,
    frequency: 'Once nightly (5 nights ON / 2 OFF)',
    frequencyEs: 'Nocturna (5 noches ON / 2 OFF)',
    cycle: '8 to 12 weeks',
    cycleEs: '8 a 12 semanas',
    timing: 'Bedtime (>=2h fasted post-dinner)',
    timingEs: 'Al acostarse (>=2 h en ayunas tras cena)',
  },
  {
    match: ['cjc-1295', 'cjc 1295'],
    category: 'Growth Hormone Optimization',
    color: '#2563eb',
    targetDoseMg: 0.5,
    frequency: 'Once nightly (5 nights ON / 2 OFF)',
    frequencyEs: 'Nocturna (5 noches ON / 2 OFF)',
    cycle: '8 to 12 weeks',
    cycleEs: '8 a 12 semanas',
    timing: 'Bedtime (>=2h fasted post-dinner)',
    timingEs: 'Al acostarse (>=2 h en ayunas tras cena)',
  },
  {
    match: ['ipamorelin', 'tesamorelin'],
    category: 'Growth Hormone Optimization',
    color: '#2563eb',
    targetDoseMg: 1.0,
    frequency: 'Once nightly (5 nights ON / 2 OFF)',
    frequencyEs: 'Nocturna (5 noches ON / 2 OFF)',
    cycle: '8 to 12 weeks',
    cycleEs: '8 a 12 semanas',
    timing: 'Bedtime (>=2h fasted post-dinner)',
    timingEs: 'Al acostarse (>=2 h en ayunas tras cena)',
  },
  {
    match: ['follistatin', 'igf-1', 'igf 1'],
    category: 'Growth Hormone Optimization',
    color: '#2563eb',
    targetDoseMg: 0.1,
    frequency: '3-5x weekly post-training',
    frequencyEs: '3–5 veces/semana post-entreno',
    cycle: '4 to 6 weeks',
    cycleEs: '4 a 6 semanas',
    timing: 'Post-workout SubQ (localized/systemic)',
    timingEs: 'Post-entrenamiento SubQ',
  },
  {
    match: ['epitalon', 'epithalon'],
    category: 'Metabolic & Longevity',
    color: '#4f46e5',
    targetDoseMg: 1.5,
    frequency: 'Once daily (10-20 day pulse)',
    frequencyEs: '1 vez/día (pulso de 10-20 días)',
    cycle: '10 to 20 days (biannual)',
    cycleEs: '10 a 20 días (semestral)',
    timing: 'Evening or morning fasting',
    timingEs: 'Noche o mañana en ayunas',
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
    targetDoseMg: 20.0,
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
    targetDoseMg: 1.5,
    frequency: '2-3x weekly, Subcutaneous',
    frequencyEs: '2–3 veces/semana · Subcutánea',
    cycle: '4 to 8 weeks',
    cycleEs: '4 a 8 semanas',
    timing: 'Morning consistently',
    timingEs: 'Mañana en horario constante',
  },
  {
    match: ['selank', 'semax'],
    category: 'Cognitive, Sleep & Neuro',
    color: '#7c3aed',
    targetDoseMg: 0.5,
    frequency: 'Once daily AM',
    frequencyEs: '1 vez/día por la mañana',
    cycle: '2 to 4 weeks',
    cycleEs: '2 a 4 semanas',
    timing: 'Morning prior to cognitive load',
    timingEs: 'Por la mañana',
  },
  {
    match: ['ghk-cu', 'melanotan'],
    category: 'Aesthetic & Skin Longevity',
    color: '#db2777',
    targetDoseMg: 1.5,
    frequency: 'Once daily or 3x weekly, Subcutaneous',
    frequencyEs: 'Diaria o 3 veces/semana · Subcutánea',
    cycle: '4 to 8 weeks',
    cycleEs: '4 a 8 semanas',
    timing: 'Evening at bedtime',
    timingEs: 'Noche al acostarse',
  },
  {
    match: ['pt-141', 'kisspeptin'],
    category: 'Sexual Wellness & Libido',
    color: '#be123c',
    targetDoseMg: 1.0,
    frequency: 'As needed or 2-3x weekly',
    frequencyEs: 'A demanda o 2–3 veces/semana',
    cycle: 'As clinically directed',
    cycleEs: 'Según criterio médico',
    timing: '2-4h prior (PT-141) / 2-3x wk (Kisspeptin)',
    timingEs: '2-4 h antes (PT-141) / 2-3 veces/sem',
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
    timing: 'Morning or evening consistently',
    timingEs: 'Mañana o noche en horario constante',
  };
}

function buildPenDosingFields({ dosageStr, specText, sku, isBundle, penCount, wholesaleEur, meta, currency, fxRate, isEs }) {
  const volumeMl = 3;
  const totalSteps = 300;
  const cleanDosage = String(dosageStr || '15 mg').trim();
  const convertedWholesale = round2(wholesaleEur * fxRate);

  if (isBundle) {
    const pensQty = Number(penCount) || 2;
    return {
      isBundle: true,
      penCount: pensQty,
      concentration: cleanDosage,
      dosage: cleanDosage,
      specText: specText || `${pensQty} × 3 mL Pens`,
      volume: `${pensQty} × 3 mL`,
      totalUnits: pensQty * totalSteps,
      recommendedDoseUnits: 10,
      clicksPerDose: 10,
      clicksRange: 'Multi-Pen',
      doseBreakdown: isEs
        ? `Protocolo combinado (${pensQty} plumas de 3 mL)`
        : `Coordinated protocol (${pensQty} × 3 mL pens)`,
      dosesPerPenLabel: isEs
        ? `Pack de ${pensQty} plumas (3 mL c/u)`
        : `Bundle of ${pensQty} pens (3 mL ea)`,
      frequency: isEs ? 'Protocolo combinado por pluma' : 'Per-pen coordinated protocol',
      cycleDuration: isEs ? 'Ciclo completo 4 a 8 semanas' : '4 to 8 weeks full cycle',
      daysSupply: 30,
      currency: 'EUR',
      origCurrency: 'EUR',
      wholesalePriceEur: wholesaleEur,
      wholesalePrice: wholesaleEur,
      wholesellerPrice: wholesaleEur,
      clinicPrice: wholesaleEur,
      price: wholesaleEur,
      convertedPrice: convertedWholesale,
      convertedCurrency: currency,
      pricing: {
        currency: 'EUR',
        wholesalePriceEur: wholesaleEur,
        convertedPrice: convertedWholesale,
        convertedClinicPrice: convertedWholesale,
        wholesale: { perUnit: wholesaleEur, currency: 'EUR' },
        clinic: { perUnit: wholesaleEur, currency: 'EUR' },
      },
      sku,
    };
  }

  // Single 3.0 mL cartridge pen: 1 mechanical click = 0.01 mL (300 clicks / 3 mL)
  const rawNums = (cleanDosage.match(/\d+(?:\.\d+)?/g) || []).map((n) => parseFloat(n));
  const primaryAmt = rawNums[0] || 15;
  const clickWord = isEs ? 'clic' : 'click';

  const targetMg = meta.targetDoseMg || (primaryAmt >= 100 ? 5.0 : primaryAmt >= 30 ? 1.5 : 0.5);
  const mgPerClick = primaryAmt / totalSteps;
  const clicksPerDose = Math.min(60, Math.max(5, Math.round(targetMg / Math.max(0.0001, mgPerClick))));

  let doseBreakdown;
  if (rawNums.length > 1) {
    const doseParts = rawNums.map((totMg) => {
      const deliveredMg = (totMg / totalSteps) * clicksPerDose;
      return deliveredMg >= 1 ? `${Number(deliveredMg.toFixed(2))} mg` : `${Math.round(deliveredMg * 1000)} mcg`;
    });
    doseBreakdown = doseParts.join(' + ');
  } else {
    const deliveredMg = mgPerClick * clicksPerDose;
    const deliveredStr =
      deliveredMg >= 1 ? `${Number(deliveredMg.toFixed(2))} mg` : `${Math.round(deliveredMg * 1000)} mcg`;
    const perClickMcg = mgPerClick * 1000;
    const rateStr =
      perClickMcg >= 1000
        ? `${Number((perClickMcg / 1000).toFixed(2))} mg/${clickWord}`
        : `${Number(perClickMcg.toFixed(1))} mcg/${clickWord}`;
    doseBreakdown = `${deliveredStr} (${rateStr})`;
  }

  const dosesPerPen = Math.max(1, Math.floor(totalSteps / clicksPerDose));

  return {
    isBundle: false,
    penCount: 1,
    concentration: cleanDosage,
    dosage: cleanDosage,
    specText: specText || `${cleanDosage} · 3 mL`,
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
    currency: 'EUR',
    origCurrency: 'EUR',
    wholesalePriceEur: wholesaleEur,
    wholesalePrice: wholesaleEur,
    wholesellerPrice: wholesaleEur,
    clinicPrice: wholesaleEur,
    price: wholesaleEur,
    convertedPrice: convertedWholesale,
    convertedCurrency: currency,
    pricing: {
      currency: 'EUR',
      wholesalePriceEur: wholesaleEur,
      convertedPrice: convertedWholesale,
      convertedClinicPrice: convertedWholesale,
      wholesale: { perUnit: wholesaleEur, currency: 'EUR' },
      clinic: { perUnit: wholesaleEur, currency: 'EUR' },
    },
    sku,
  };
}

/**
 * Loads the live Bioniq (`supplier-bioniq`) pen portfolio + multi-pen bundles from Firestore.
 * Uses agreed Wholeseller EUR prices (15%+15% already included, no volume discount rows exposed).
 */
export async function loadBioniqPens({
  currency = 'EUR',
  isAdmin = false,
  isEs = false,
} = {}) {
  const validCurrency = ['EUR', 'USD', 'AED'].includes(String(currency).toUpperCase())
    ? String(currency).toUpperCase()
    : 'EUR';
  const fxRate = FX_RATES_FROM_EUR[validCurrency] || 1;
  const currencySymbol = (CURRENCY_SYMBOLS[validCurrency] || '€').trim();

  if (!adminDb) return [];

  try {
    const snap = await adminDb
      .collection('products')
      .where('supplierIds', 'array-contains', 'supplier-bioniq')
      .limit(100)
      .get();

    if (snap.empty) return [];

    // Fetch all variants subcollections in parallel
    const variantSnaps = await Promise.all(
      snap.docs.map(async (docSnap) => ({
        docSnap,
        vSnap: await docSnap.ref.collection('variants').limit(30).get(),
      }))
    );

    const dedupMap = new Map();

    for (const { docSnap, vSnap } of variantSnaps) {
      const parent = docSnap.data() || {};
      if (parent.status === 'archived' || parent.status === 'hidden') continue;

      const rawName = String(parent.name || parent.canonicalName || '').trim();
      if (!rawName) continue;

      for (const vDoc of vSnap.docs) {
        const vd = vDoc.data() || {};
        if (vd.status === 'archived' || vd.isActive === false) continue;

        const vSups = Array.isArray(vd.supplierIds)
          ? vd.supplierIds
          : vd.supplierId
            ? [vd.supplierId]
            : [];
        const isBioniqVariant =
          vSups.includes('supplier-bioniq') ||
          vDoc.id.toLowerCase().startsWith('bioniq_') ||
          String(vd.source || '').includes('bioniq');
        if (!isBioniqVariant) continue;

        const pres = String(vd.presentation || '').toLowerCase();
        const isBundle = pres === 'bundle' || vDoc.id.includes('_bundle');
        const isPen = pres === 'single_cartridge_pen' || pres.includes('pen') || isBundle;
        if (!isPen) continue;

        // Require reconciled master entry or valid Wholeseller EUR tariff
        const wholesaleEur = round2(
          Number(vd.pricing?.wholesale?.perUnit ?? vd.cost_tiers?.cost_10 ?? 0)
        );
        if (wholesaleEur <= 0) continue;

        const cleanDosage = String(vd.dosage || '15 mg').trim();
        const dedupKey = `${isBundle ? 'bundle' : 'pen'}::${rawName.toLowerCase()}::${cleanDosage.toLowerCase()}`;
        const existing = dedupMap.get(dedupKey);
        const isReconciled = vd.source === 'bioniq_wholeseller_price_list_2026_reconciled';
        if (existing && existing.isReconciled && !isReconciled) continue;

        const displayName =
          rawName === 'GLOW'
            ? 'Glow Stack Bundle'
            : rawName === 'GLP-3'
              ? 'GLP-3 (Retatrutide)'
              : rawName === 'PT-141'
                ? 'PT-141 (Bremelanotide)'
                : rawName === 'SS-31'
                  ? 'SS-31 (Elamipretide)'
                  : rawName === 'Kisspeptin'
                    ? 'Kisspeptin-10'
                    : rawName === 'Epithalon'
                      ? 'Epitalon'
                      : rawName === 'TB 500 / Thymosin Beta 4'
                        ? 'TB-500 (Thymosin Beta-4)'
                        : rawName === 'BPC-157 + TB-500'
                          ? 'BPC-157 + TB-500 Blend'
                          : rawName;

        const meta = isBundle
          ? {
              category: 'Therapeutic Pen Bundles',
              color: '#0f172a',
              frequency: 'Coordinated multi-pen regimen',
              frequencyEs: 'Protocolo combinado multi-pluma',
              cycle: '4 to 8 weeks cycle',
              cycleEs: 'Ciclo de 4 a 8 semanas',
              timing: 'Follow individual pen dial timing',
              timingEs: 'Seguir pauta de dial de cada pluma',
            }
          : matchClinicalMeta(displayName);

        dedupMap.set(dedupKey, {
          docId: docSnap.id,
          varId: vDoc.id,
          slug: parent.slug || docSnap.id,
          name: displayName,
          dosage: cleanDosage,
          specText: vd.specText || '',
          sku: vd.sku || vDoc.id,
          isBundle,
          penCount: vd.penCount || (isBundle ? 2 : 1),
          wholesaleEur,
          isReconciled,
          meta,
          description: parent.description || '',
        });
      }
    }

    // Group variants by product name (e.g. GHK-Cu has 100 mg + 30 mg variants)
    const toPublicPenId = (raw) =>
      isAdmin ? raw : String(raw || '').replace(/bioniq[_-]?/gi, 'atl-pen-');
    const productGroups = new Map();
    let seq = 0;

    for (const item of dedupMap.values()) {
      const groupKey = `${item.isBundle ? 'bnd' : 'pen'}::${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;
      const enrichedVariant = buildPenDosingFields({
        dosageStr: item.dosage,
        specText: item.specText,
        sku: item.sku,
        isBundle: item.isBundle,
        penCount: item.penCount,
        wholesaleEur: item.wholesaleEur,
        meta: item.meta,
        currency: validCurrency,
        fxRate,
        isEs,
      });

      const variantObj = {
        id: toPublicPenId(item.varId),
        label: item.isBundle
          ? `${item.dosage} (Bundle ${item.penCount} pens)`
          : `${item.dosage} / 3 mL (${item.specText.split('·')[0]?.trim() || '3 mL Pen'})`,
        sku: item.sku,
        presentation: item.isBundle ? 'Bundle' : '3 mL Multi-Dose Pen',
        leadTime: isEs ? '3–5 días laborables (Hub UE/UK)' : '3–5 business days (EU/UK Hub)',
        ...enrichedVariant,
      };

      if (!productGroups.has(groupKey)) {
        seq += 1;
        productGroups.set(groupKey, {
          id: toPublicPenId(item.docId),
          slug: toPublicPenId(item.slug),
          itemNumber: seq,
          name: item.name,
          sku: item.sku,
          isBundle: item.isBundle,
          category: item.meta.category,
          categoryColor: item.meta.color,
          categoryBg: item.isBundle ? '#f8fafc' : '#f0fdfa',
          categoryBorder: item.isBundle ? '#cbd5e1' : '#99f6e4',
          format: item.isBundle ? 'bundle' : 'pre_filled_pen',
          presentation: item.isBundle
            ? isEs
              ? `Bundle Terapéutico (${item.penCount} Plumas × 3 mL)`
              : `Therapeutic Multi-Pen Bundle (${item.penCount} × 3 mL Pens)`
            : isEs
              ? 'Pluma / Cartucho Multidosis 3 mL'
              : '3 mL Multi-Dose Cartridge / Pen',
          description:
            item.description ||
            (isEs
              ? 'Formulación estéril de alta pureza (RP-HPLC >=99,0%) lista para administración con dial mecánico por clics.'
              : 'Sterile high-purity peptide formulation (>=99.0% RP-HPLC verified) engineered for precision click-dial dosing.'),
          timing: isEs ? item.meta.timingEs || item.meta.timing : item.meta.timing,
          needle: '31G x 4mm / 32G x 4mm Micro-Fine',
          storage: isEs
            ? 'Refrigerar entre 2°C y 8°C. Proteger de la luz. Estabilidad 30 días tras apertura.'
            : 'Refrigerate 2°C - 8°C. Protect from light. 30-day beyond-use stability once pierced.',
          purity: '>= 99.0% (RP-HPLC certified)',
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

    const CATEGORY_ORDER = [
      'Tissue Repair & Recovery',
      'Weight Loss & Metabolic',
      'Growth Hormone Optimization',
      'Metabolic & Longevity',
      'Cognitive, Sleep & Neuro',
      'Aesthetic & Skin Longevity',
      'Sexual Wellness & Libido',
      'Therapeutic Pen Bundles',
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
    console.error('[loadBioniqPens] Error loading Bioniq pens:', err);
    return [];
  }
}
