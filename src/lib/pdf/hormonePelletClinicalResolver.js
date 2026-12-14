/**
 * hormonePelletClinicalResolver.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for EU GMP / Compounded Subcutaneous Hormone Pellets
 * & Disposable Surgical Trocar Kits across:
 *   - /api/public/clinical-compendium-data
 *   - Vol. III PDF Generator (pelletsPriceSchedulePdf.js)
 *   - /pricing/pellets UI schedule
 *
 * Clinical alignment (2026 BHRT / TRT consensus):
 *   1. Exact hormone family separation (Gestrinone separated from bioidentical Testosterone)
 *   2. Anatomically accurate Trocar diameter rules (Testosterone >=62.5mg & Estradiol >=37.5mg -> 4.5mm)
 *   3. Accurate clinical target serum windows (Female T 100-200 ng/dL; Male TRT 500-900 ng/dL;
 *      E2 50-150 pg/mL standard / 80-200 pg/mL high-dose; T+Anastrozole E2 20-35 pg/mL)
 *   4. Accurate Progesterone P4 positioning (adjunctive luteal/neurosteroid support; oral micronized P4
 *      100-200 mg nightly or LNG-IUD remains mandatory for endometrial protection in intact-uterus E2 therapy)
 *   5. Ascending numerical sorting by (primary strength mg, secondary anastrozole mg)
 */

import { filterActivePublicPellets } from '../supplierSanitizer.js';

const ROLE_TRANSLATIONS_ES = {
  'Ultra-low titration / female sensitive': 'Titulación ultrabaja / sensibilidad femenina',
  'Micro-titration androgen dose': 'Microtitulación androgénica femenina',
  'Conservative female physiological dose': 'Dosis fisiológica conservadora femenina',
  'Female moderate androgen support': 'Soporte androgénico moderado femenino',
  'Standard therapeutic female androgen synergy': 'Dosis estándar femenina en sinergia BHRT',
  'Upper female therapeutic / athlete dose': 'Fracción masculina / dosis máx. femenina bajo control',
  'Male fractional TRT initiation (multi-pellet stack)': 'Inicio fraccionado TRT masculina (stack multi-pellet)',
  'Male fractional initiation / female maximum': 'Inicio fraccionado varón / máximo femenino',
  'Male fractional titration': 'Titulación fraccionada masculina (multi-pellet)',
  'Primary male TRT androgen building block': 'Bloque unitario base TRT masculina (multi-pellet)',
  'High-demand / male TRT building block': 'Bloque unitario TRT masculina de alta demanda',
  'Male TRT primary dose': 'Bloque primario estándar en TRT masculina',
  'High-output male androgen replacement': 'Bloque unitario TRT masculina de alto requerimiento',
  'Micro-dose estrogen initiation': 'Inicio estrogénico en microdosis',
  'Low-dose vasomotor relief': 'Alivio vasomotor en dosis baja',
  'Conservative standard initiation dose': 'Dosis inicial estándar conservadora',
  'Intermediate menopausal titration': 'Titulación menopáusica intermedia',
  'Balanced physiological dose': 'Dosis fisiológica estrogénica equilibrada',
  'Standard therapeutic mid-follicular plateau': 'Meseta terapéutica estándar (fase folicular media)',
  'Active symptomatic stabilization': 'Estabilización sintomática activa',
  'Full standard therapeutic dose & bone preservation': 'Dosis plena y preservación de masa ósea',
  'High metabolic clearance titration': 'Titulación para aclaramiento metabólico elevado',
  'Surgical menopause / bilateral oophorectomy': 'Menopausia quirúrgica / ooforectomía bilateral',
  'Advanced severe osteopenia stabilization': 'Dosis alta: osteopenia severa (vigilar E2)',
  'Refractory vasomotor suppression': 'Dosis alta: síndrome vasomotor refractario (vigilar E2)',
  'Conservative luteal phase balance (adjunctive SQ)': 'Soporte lúteo conservador (adyuvante SQ)',
  'Low-dose luteal & neurosteroid support': 'Soporte lúteo y neuroesteroideo dosis baja',
  'Standard bioidentical P4 luteal implant': 'Implante estándar P4 (soporte lúteo / sueño)',
  'Moderate-density P4 luteal & mood support': 'Soporte progestagénico moderado (adyuvante)',
  'High-density P4 support (intact uterus needs oral P4)': 'Alta carga P4 (útero intacto requiere P4 oral)',
  'Male TRT + Aromatase inhibition base': 'TRT masculina + inhibición basal de aromatasa',
  'Anti-aromatase titration TRT': 'TRT con titulación anti-aromatasa',
  'High-dose TRT + mild aromatase control': 'TRT dosis alta + control suave de aromatasa',
  'High-dose TRT + moderate aromatase control': 'TRT dosis alta + control moderado de aromatasa',
  'Refractory high-aromatizer TRT (strict E2 monitoring)': 'TRT hiper-aromatizador refractario (vigilar E2)',
  'Balanced E2/E3 bioidentical titration': 'Titulación bioidéntica dual equilibrada E2/E3',
  'Moderate dual-estrogen therapy': 'Terapia estrogénica dual moderada E2/E3',
  'Full therapeutic Biest implant': 'Implante terapéutico completo Bi-Est (E2/E3)',
};

const LEGACY_PROGEST_ROLE_RE = /endometrial|estrogen dominance/i;
const FAMILY_ORDER = ['estrogen', 'biest', 'androgen', 'progesterone', 'synergy', 'gestrinone', 'instrument'];

export function parsePelletStrengthMg(pellet = {}) {
  if (Number.isFinite(Number(pellet.strengthValue)) && Number(pellet.strengthValue) > 0) {
    return Number(pellet.strengthValue);
  }
  const src = `${pellet.strength || ''} ${pellet.name || ''}`;
  const m = src.match(/(\d+(?:\.\d+)?)\s*(?:\/\s*\d+(?:\.\d+)?)?\s*mg/i);
  return m ? parseFloat(m[1]) : 0;
}

export function parseSecondaryAnastrozoleMg(pellet = {}) {
  const src = `${pellet.strength || ''} ${pellet.name || ''}`;
  const m = src.match(/\d+(?:\.\d+)?\s*\/\s*(\d+(?:\.\d+)?)\s*mg/i);
  return m ? parseFloat(m[1]) : 0;
}

export function classifyHormonePelletFamily(pellet = {}) {
  const nameLower = String(pellet.name || pellet.canonicalName || '').toLowerCase();
  const catLower = String(pellet.category || pellet.subcategory || '').toLowerCase();
  const rawType = String(pellet.hormoneType || '').toLowerCase();

  if (catLower.includes('trocar') || nameLower.includes('trocar') || rawType === 'instrument') {
    return 'instrument';
  }
  if (nameLower.includes('gestrinone') || catLower.includes('gestrinone') || rawType === 'gestrinone') {
    return 'gestrinone';
  }
  if (nameLower.includes('anastrozole') || rawType === 'synergy') {
    return 'synergy';
  }
  if (nameLower.includes('biest') || nameLower.includes('bi-est') || rawType === 'biest') {
    return 'biest';
  }
  if (nameLower.includes('progesterone') || rawType === 'progesterone') {
    return 'progesterone';
  }
  if (nameLower.includes('estradiol') || rawType === 'estrogen') {
    return 'estrogen';
  }
  if (nameLower.includes('testosterone') || rawType === 'androgen') {
    return 'androgen';
  }
  return 'androgen';
}

export function resolveTrocarDiameter(family, strengthMg, rawTrocar = '') {
  if (family === 'instrument') {
    return String(rawTrocar || '').includes('4.5') ? '4.5 mm' : '3.2 mm';
  }
  if (family === 'synergy') return '4.5 mm';
  if (family === 'androgen') return strengthMg >= 62.5 ? '4.5 mm' : '3.2 mm';
  if (family === 'estrogen' || family === 'biest') return strengthMg >= 37.5 ? '4.5 mm' : '3.2 mm';
  if (family === 'progesterone' || family === 'gestrinone') return '3.2 mm';
  return '3.2 mm';
}

function resolveDefaultPelletRole(family, strengthMg, anastrozoleMg, rawRole, targetGender, isEs) {
  if (family === 'progesterone' && (!rawRole || LEGACY_PROGEST_ROLE_RE.test(rawRole))) {
    if (strengthMg <= 25) return isEs ? 'Soporte lúteo conservador (adyuvante SQ)' : 'Conservative luteal phase balance (adjunctive SQ)';
    if (strengthMg <= 37.5) return isEs ? 'Soporte lúteo y neuroesteroideo dosis baja' : 'Low-dose luteal & neurosteroid support';
    if (strengthMg <= 50) return isEs ? 'Implante estándar P4 (soporte lúteo / sueño)' : 'Standard bioidentical P4 luteal implant';
    if (strengthMg <= 100) return isEs ? 'Soporte progestagénico moderado (adyuvante)' : 'Moderate-density P4 luteal & mood support';
    return isEs ? 'Alta carga P4 (útero intacto requiere P4 oral)' : 'High-density P4 support (intact uterus needs oral P4)';
  }

  if (family === 'synergy' && anastrozoleMg >= 20) {
    return isEs
      ? 'TRT hiper-aromatizador refractario (vigilar E2)'
      : 'Refractory high-aromatizer TRT (strict E2 monitoring)';
  }

  if (family === 'androgen' && strengthMg === 62.5 && targetGender !== 'female') {
    return isEs
      ? 'Inicio fraccionado TRT masculina (stack multi-pellet)'
      : 'Male fractional TRT initiation (multi-pellet stack)';
  }

  if (rawRole && ROLE_TRANSLATIONS_ES[rawRole]) {
    return isEs ? ROLE_TRANSLATIONS_ES[rawRole] : rawRole;
  }
  if (rawRole && !/individualizado|individualized/i.test(rawRole)) {
    return rawRole;
  }

  if (family === 'instrument') {
    return isEs
      ? `Kit quirúrgico estéril desechable (cánula ${strengthMg >= 4 ? '4.5' : '3.2'} mm)`
      : `Sterile disposable surgical trocar kit (${strengthMg >= 4 ? '4.5' : '3.2'} mm cannula)`;
  }

  if (family === 'gestrinone') {
    if (strengthMg <= 10) return isEs ? 'Inicio en endometriosis leve (excluir embarazo)' : 'Low-dose endometriosis start (exclude pregnancy)';
    if (strengthMg <= 25) return isEs ? 'Control estándar de endometriosis y dismenorrea' : 'Standard endometriosis & pelvic pain control';
    if (strengthMg <= 40) return isEs ? 'Supresión de miomatosis y adenomiosis sintomática' : 'Uterine fibroid & adenomyosis regression dose';
    return isEs ? 'Alta potencia antigonadotrópica y supresión endometrial' : 'High-potency antigonadotropic endometrial suppression';
  }

  if (family === 'estrogen') {
    if (strengthMg <= 6) return isEs ? 'Inicio estrogénico en microdosis (BHRT femenina)' : 'Micro-dose estrogen initiation (Female BHRT)';
    if (strengthMg <= 10) return isEs ? 'Alivio vasomotor en dosis baja' : 'Low-dose vasomotor symptom relief';
    if (strengthMg <= 15) return isEs ? 'Titulación menopáusica conservadora / intermedia' : 'Conservative / intermediate menopausal titration';
    if (strengthMg <= 20) return isEs ? 'Meseta terapéutica estándar (fase folicular media)' : 'Standard therapeutic mid-follicular plateau';
    if (strengthMg <= 25) return isEs ? 'Dosis plena y preservación de densidad ósea' : 'Full therapeutic dose & bone mineral preservation';
    if (strengthMg <= 37.5) return isEs ? 'Menopausia quirúrgica / alto aclaramiento (vigilar E2)' : 'Surgical menopause / high clearance (monitor E2)';
    return isEs ? 'Dosis alta: osteopenia/vasomotor refractario (vigilar E2)' : 'High-dose: refractory vasomotor/osteopenia (monitor E2)';
  }

  if (family === 'biest') {
    return isEs
      ? 'Terapia bioidéntica dual E2/E3 (equilibrio estradiol/estriol)'
      : 'Dual E2/E3 bioidentical estrogen titration';
  }

  if (family === 'androgen') {
    if (strengthMg <= 12.5) return isEs ? 'Titulación ultrabaja / sensibilidad femenina' : 'Ultra-low titration / female sensitive';
    if (strengthMg <= 25) return isEs ? 'Dosis fisiológica conservadora femenina' : 'Conservative female physiological dose';
    if (strengthMg <= 50) return isEs ? 'Soporte androgénico estándar en BHRT femenina' : 'Standard female BHRT androgen support';
    if (strengthMg <= 87.5) return isEs ? 'Titulación fraccionada masculina (stack multi-pellet)' : 'Male fractional TRT titration (multi-pellet)';
    if (strengthMg <= 137.5) return isEs ? 'Bloque unitario primario en TRT masculina' : 'Primary male TRT androgen building block';
    return isEs ? 'Bloque unitario TRT masculina de alto requerimiento' : 'High-output male TRT androgen building block';
  }

  if (family === 'progesterone') {
    if (strengthMg <= 50) return isEs ? 'Soporte lúteo y neuroesteroideo (adyuvante SQ)' : 'Luteal & neurosteroid support (adjunctive SQ)';
    return isEs ? 'Alta carga P4 (útero intacto requiere P4 oral)' : 'High-density P4 support (intact uterus needs oral P4)';
  }

  if (family === 'synergy') {
    return isEs ? 'TRT masculina con inhibidor de aromatasa integrado' : 'Male TRT + fixed-ratio aromatase inhibition';
  }

  if (targetGender === 'female') return isEs ? 'Terapia hormonal bioidéntica femenina' : 'Female BHRT individualized implant';
  if (targetGender === 'male') return isEs ? 'Terapia de reemplazo androgénico masculina' : 'Male TRT individualized implant';
  return isEs ? 'Formulación endocrina subcutánea' : 'Subcutaneous endocrine formulation';
}

function resolvePelletSerumWindow(family, strengthMg, rawSerum, targetGender, isEs) {
  if (family === 'instrument') return isEs ? 'Instrumental Estéril' : 'Surgical Instrument';
  if (family === 'gestrinone') return isEs ? 'E2 20 - 40 pg/mL (supresión)' : 'E2 20 - 40 pg/mL (suppressed)';
  if (family === 'biest') return '40 - 100 pg/mL';
  if (family === 'estrogen') {
    if (strengthMg >= 30) return isEs ? '80 - 200 pg/mL (vigilar E2)' : '80 - 200 pg/mL (monitor E2)';
    return '50 - 150 pg/mL';
  }
  if (family === 'progesterone') return '5 - 15 ng/mL';
  if (family === 'synergy') return '500 - 900 ng/dL (E2 20 - 35 pg/mL)';
  if (family === 'androgen') {
    if (targetGender === 'female' || strengthMg <= 50) return '100 - 200 ng/dL';
    return '500 - 900 ng/dL';
  }
  if (rawSerum && rawSerum !== '-' && rawSerum !== 'N/A') return rawSerum;
  return '500 - 900 ng/dL';
}

function resolvePelletDuration(family, strengthMg, rawDur, targetGender, isEs) {
  if (family === 'instrument') return isEs ? 'Monouso Estéril' : 'Single Use Sterile';
  let val;
  if (family === 'estrogen' || family === 'biest') val = '4.5 - 6 months';
  else if (family === 'progesterone') val = '3 - 5 months';
  else if (family === 'gestrinone') val = '4 - 6 months';
  else if (family === 'synergy') val = '4.5 - 6 months';
  else if (family === 'androgen') {
    val = (targetGender === 'female' || strengthMg <= 50) ? '3.5 - 5 months' : '4.5 - 6 months';
  } else {
    val = String(rawDur || '').trim() || '4.5 - 6 months';
  }

  if (!isEs) return val.replace(/\bmo\b/gi, 'months');
  return val
    .replace(/\bto\b/gi, 'a')
    .replace(/\bmonths?\b/gi, 'meses')
    .replace(/\bmo\b/gi, 'meses')
    .replace(/Single Use Sterile/i, 'Monouso Estéril');
}

export function resolveHormonePelletClinicalProfile(pellet = {}, { isEs = false } = {}) {
  const family = classifyHormonePelletFamily(pellet);
  const strengthMg = parsePelletStrengthMg(pellet);
  const anastrozoleMg = parseSecondaryAnastrozoleMg(pellet);
  const trocarSize = resolveTrocarDiameter(family, strengthMg, pellet.trocarSize || pellet.strength);
  const role = resolveDefaultPelletRole(
    family,
    strengthMg,
    anastrozoleMg,
    pellet.role || pellet.clinicalBrief || '',
    pellet.targetGender,
    isEs
  );
  const targetSerum = resolvePelletSerumWindow(
    family,
    strengthMg,
    pellet.targetSerum || pellet.galenicSpecs?.targetSerumLevel || '',
    pellet.targetGender,
    isEs
  );
  const duration = resolvePelletDuration(
    family,
    strengthMg,
    pellet.duration || pellet.galenicSpecs?.releaseDuration || '',
    pellet.targetGender,
    isEs
  );
  const isNpLabs =
    String(pellet.supplierId || '').includes('nplab') ||
    String(pellet.brand || '').toUpperCase().includes('NP LABS') ||
    String(pellet.id || '').startsWith('nplab-');

  const qualityStandard = family === 'instrument'
    ? (isEs ? 'CE · ETO Estéril' : 'CE · ETO Sterile')
    : isNpLabs
      ? 'NP LABS · USP <71>'
      : 'EU GMP · SAL 10^-6';

  return {
    family,
    strengthMg,
    anastrozoleMg,
    trocarSize,
    role,
    targetSerum,
    duration,
    qualityStandard,
  };
}

export function enrichAndOrderPellets(items = [], { isEs = false, excludeInactiveNpLabs = true } = {}) {
  const sourceItems = excludeInactiveNpLabs ? filterActivePublicPellets(items) : (items || []);
  const enriched = sourceItems.map((item) => {
    const profile = resolveHormonePelletClinicalProfile(item, { isEs });
    return {
      ...item,
      hormoneFamily: profile.family,
      strengthMg: profile.strengthMg,
      anastrozoleMg: profile.anastrozoleMg,
      trocarSize: profile.trocarSize,
      resolvedRole: profile.role,
      targetSerum: profile.targetSerum,
      duration: profile.duration,
      qualityStandard: profile.qualityStandard,
    };
  });

  enriched.sort((a, b) => {
    const fa = FAMILY_ORDER.indexOf(a.hormoneFamily);
    const fb = FAMILY_ORDER.indexOf(b.hormoneFamily);
    if (fa !== fb) return (fa === -1 ? 99 : fa) - (fb === -1 ? 99 : fb);
    if (a.strengthMg !== b.strengthMg) return a.strengthMg - b.strengthMg;
    if (a.anastrozoleMg !== b.anastrozoleMg) return a.anastrozoleMg - b.anastrozoleMg;
    return String(a.name || '').localeCompare(String(b.name || ''));
  });

  return enriched.map((item, idx) => ({
    ...item,
    atlasRefCode: `ATL-V3-${String(idx + 1).padStart(3, '0')}`,
  }));
}
