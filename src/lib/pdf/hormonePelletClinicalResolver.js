/**
 * hormonePelletClinicalResolver.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for EU GMP / Compounded Subcutaneous Hormone Pellets
 * & Disposable Surgical Trocar Kits across:
 *   - /api/public/clinical-compendium-data
 *   - Vol. III PDF Generator (pelletsPriceSchedulePdf.js)
 *   - /pricing/pellets UI schedule
 *
 * Resolves:
 *   1. Exact hormone family separation (Gestrinone separated from bioidentical Testosterone)
 *   2. Anatomically accurate Trocar diameter rules (Testosterone >=62.5mg & Estradiol >=37.5mg -> 4.5mm)
 *   3. Clinical indication & therapeutic serum windows with ZERO empty / "-" placeholders
 *   4. Clean English & Spanish clinical localization + non-colliding ATL-V3-XXX codes
 */

const ROLE_TRANSLATIONS_ES = {
  'Ultra-low titration / female sensitive': 'Titulación ultrabaja / sensibilidad femenina',
  'Micro-titration androgen dose': 'Microtitulación androgénica femenina',
  'Conservative female physiological dose': 'Dosis fisiológica conservadora femenina',
  'Female moderate androgen support': 'Soporte androgénico moderado femenino',
  'Standard therapeutic female androgen synergy': 'Dosis estándar femenina en sinergia BHRT',
  'Upper female therapeutic / athlete dose': 'Dosis terapéutica superior femenina / deporte',
  'Male fractional initiation / female maximum': 'Inicio fraccionado varón / máximo femenino',
  'Male fractional titration': 'Titulación fraccionada masculina',
  'High-demand / male TRT building block': 'Bloque base TRT masculina de alta demanda',
  'Male TRT primary dose': 'Dosis primaria estándar en TRT masculina',
  'High-output male androgen replacement': 'Reemplazo androgénico masculino de alto requerimiento',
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
  'Advanced severe osteopenia stabilization': 'Estabilización de osteopenia severa avanzada',
  'Refractory vasomotor suppression': 'Supresión de síndrome vasomotor refractario',
  'Conservative luteal phase balance': 'Equilibrio lúteo conservador (P4)',
  'Low-dose endometrial protection': 'Protección endometrial en dosis baja',
  'Standard endometrial safety implant': 'Implante estándar de protección endometrial',
  'Enhanced progestogenic tone': 'Refuerzo de tono progestagénico',
  'High-density progesterone implant': 'Implante de progesterona de alta densidad',
  'Continuous endometrial counter-balance': 'Contrarregulación endometrial continua',
  'Estrogen dominance suppression': 'Supresión de dominancia estrogénica',
  'Maximum bioidentical progesterone support': 'Soporte máximo de progesterona bioidéntica',
  'Male TRT + Aromatase inhibition base': 'TRT masculina + inhibición basal de aromatasa',
  'Anti-aromatase titration TRT': 'TRT con titulación anti-aromatasa',
  'High-dose TRT + mild aromatase control': 'TRT dosis alta + control suave de aromatasa',
  'High-dose TRT + moderate aromatase control': 'TRT dosis alta + control moderado de aromatasa',
  'High-aromatizer suppression TRT synergy': 'Sinergia TRT para pacientes hiper-aromatizadores',
  'Balanced E2/E3 bioidentical titration': 'Titulación bioidéntica dual equilibrada E2/E3',
  'Moderate dual-estrogen therapy': 'Terapia estrogénica dual moderada E2/E3',
  'Full therapeutic Biest implant': 'Implante terapéutico completo Bi-Est (E2/E3)',
};

const FAMILY_ORDER = ['estrogen', 'biest', 'androgen', 'progesterone', 'synergy', 'gestrinone', 'instrument'];

export function parsePelletStrengthMg(pellet = {}) {
  if (Number.isFinite(Number(pellet.strengthValue)) && Number(pellet.strengthValue) > 0) {
    return Number(pellet.strengthValue);
  }
  const src = `${pellet.strength || ''} ${pellet.name || ''}`;
  const m = src.match(/(\d+(?:\.\d+)?)\s*(?:\/\s*\d+(?:\.\d+)?)?\s*mg/i);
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

function resolveDefaultPelletRole(family, strengthMg, rawRole, targetGender, isEs) {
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
    if (strengthMg <= 10) return isEs ? 'Inicio en endometriosis leve / conservación ovárica' : 'Low-dose endometriosis & ovulatory suppression start';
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
    return isEs ? 'Supresión vasomotora y menopausia quirúrgica' : 'High-clearance titration / surgical menopause';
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
    if (strengthMg <= 87.5) return isEs ? 'Titulación fraccionada masculina / máximo femenino' : 'Male fractional titration / upper female therapeutic';
    if (strengthMg <= 137.5) return isEs ? 'Dosis primaria estándar en TRT masculina' : 'Primary male TRT androgen building block';
    return isEs ? 'Reemplazo androgénico masculino de alto requerimiento' : 'High-output male TRT androgen replacement';
  }

  if (family === 'progesterone') {
    if (strengthMg <= 50) return isEs ? 'Protección endometrial estándar y balance lúteo' : 'Standard endometrial protection & luteal balance';
    return isEs ? 'Soporte progestagénico de alta densidad' : 'High-density bioidentical progesterone support';
  }

  if (family === 'synergy') {
    return isEs ? 'TRT masculina con inhibidor de aromatasa integrado' : 'Male TRT + fixed-ratio aromatase inhibition';
  }

  if (targetGender === 'female') return isEs ? 'Terapia hormonal bioidéntica femenina' : 'Female BHRT individualized implant';
  if (targetGender === 'male') return isEs ? 'Terapia de reemplazo androgénico masculina' : 'Male TRT individualized implant';
  return isEs ? 'Formulación endocrina subcutánea' : 'Subcutaneous endocrine formulation';
}

function resolvePelletSerumWindow(family, strengthMg, rawSerum, isEs) {
  if (rawSerum && rawSerum !== '-' && rawSerum !== 'N/A') {
    return rawSerum;
  }
  if (family === 'instrument') return isEs ? 'Instrumental Estéril' : 'Surgical Instrument';
  if (family === 'gestrinone') return isEs ? 'E2 20-40 pg/mL (supresión)' : 'E2 20-40 pg/mL (suppressed)';
  if (family === 'biest') return '40 - 90 pg/mL';
  if (family === 'estrogen') return '50 - 110 pg/mL';
  if (family === 'progesterone') return '5 - 15 ng/mL';
  if (family === 'synergy') return '500 - 900 ng/dL (E2 < 30 pg/mL)';
  if (family === 'androgen') {
    return strengthMg >= 62.5 ? '400 - 850 ng/dL' : '150 - 350 ng/dL';
  }
  return '400 - 850 ng/dL';
}

function resolvePelletDuration(family, strengthMg, rawDur, isEs) {
  if (family === 'instrument') return isEs ? 'Monouso Estéril' : 'Single Use Sterile';
  const base = String(rawDur || '').trim();
  let val = base;
  if (!val || val === '-') {
    if (family === 'estrogen' || family === 'biest') val = '4.5 - 6 mo';
    else if (family === 'progesterone') val = '3 - 5 mo';
    else if (family === 'gestrinone') val = '4 - 6 mo';
    else if (family === 'synergy') val = '5 - 6 mo';
    else val = strengthMg >= 62.5 ? '5 - 6 mo' : '3.5 - 5 mo';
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
  const trocarSize = resolveTrocarDiameter(family, strengthMg, pellet.trocarSize || pellet.strength);
  const role = resolveDefaultPelletRole(
    family,
    strengthMg,
    pellet.role || pellet.clinicalBrief || '',
    pellet.targetGender,
    isEs
  );
  const targetSerum = resolvePelletSerumWindow(
    family,
    strengthMg,
    pellet.targetSerum || pellet.galenicSpecs?.targetSerumLevel || '',
    isEs
  );
  const duration = resolvePelletDuration(
    family,
    strengthMg,
    pellet.duration || pellet.galenicSpecs?.releaseDuration || '',
    isEs
  );
  const isNpLabs =
    String(pellet.supplierId || '').includes('nplab') ||
    String(pellet.brand || '').toUpperCase().includes('NP LABS') ||
    String(pellet.id || '').startsWith('nplab-');

  const qualityStandard = family === 'instrument'
    ? 'CE · ETO Estéril'
    : isNpLabs
      ? 'NP LABS · USP <71>'
      : 'EU GMP · SAL 10^-6';

  return {
    family,
    strengthMg,
    trocarSize,
    role,
    targetSerum,
    duration,
    qualityStandard,
  };
}

export function enrichAndOrderPellets(items = [], { isEs = false } = {}) {
  const enriched = (items || []).map((item) => {
    const profile = resolveHormonePelletClinicalProfile(item, { isEs });
    return {
      ...item,
      hormoneFamily: profile.family,
      strengthMg: profile.strengthMg,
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
    return String(a.name || '').localeCompare(String(b.name || ''));
  });

  return enriched.map((item, idx) => ({
    ...item,
    atlasRefCode: `ATL-V3-${String(idx + 1).padStart(3, '0')}`,
  }));
}
