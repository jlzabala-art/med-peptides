/**
 * rawGsa24Parser.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure ESM parser for 24Genomics / Illumina Infinium GSA-24 BeadChip RAW data
 * files (.txt / .tsv / .csv tabular microarray exports and .vcf files).
 *
 * Extracts ONLY the curated set of high-evidence nutrigenomic & intolerance
 * rsIDs (~64 markers) into a compact canonical map `rawGsa24Snps` suitable for
 * Firestore persistence and instant Horizon-2 upgrades inside
 * `nutrigenOverviewEngine24g.js` — without storing 700,000+ raw array rows.
 *
 * Zero React / Firebase / Next dependencies.
 */

export const GSA24_TARGET_RSIDS = Object.freeze({
  // ── 1. Weight Control & Morphology ──
  rs9939609: { gene: 'FTO', domain: 'weight_morphology', trait: 'overweight_satiety' },
  rs1121980: { gene: 'FTO', domain: 'weight_morphology', trait: 'overweight_exercise' },
  rs17782313: { gene: 'MC4R', domain: 'weight_morphology', trait: 'bmi_satiety' },
  rs12970134: { gene: 'MC4R', domain: 'weight_morphology', trait: 'bmi_waist' },
  rs2229616: { gene: 'MC4R', domain: 'weight_morphology', trait: 'obesity_appetite' },
  rs17700633: { gene: 'MC4R', domain: 'weight_morphology', trait: 'obesity_t2d' },
  rs7498665: { gene: 'SH2B1', domain: 'weight_morphology', trait: 'obesity_lowfat' },
  rs17300539: { gene: 'ADIPOQ', domain: 'weight_morphology', trait: 'weight_rebound_mufa' },
  rs1799883: { gene: 'FABP2', domain: 'weight_morphology', trait: 'bmr_refined_carbs' },
  rs2025804: { gene: 'LEPR', domain: 'weight_morphology', trait: 'bmr_energy_expenditure' },
  rs2419621: { gene: 'ACSL5', domain: 'weight_morphology', trait: 'diet_weight_loss_speed' },
  rs1801260: { gene: 'CLOCK', domain: 'weight_morphology', trait: 'circadian_weight_loss' },

  // ── 2. Fat & Lipid Metabolism ──
  rs1801282: { gene: 'PPARG', domain: 'fat_metabolism', trait: 'mufa_pufa_insulin' },
  rs174547: { gene: 'FADS1', domain: 'fat_metabolism', trait: 'pufa_omega3_conversion' },
  rs1800588: { gene: 'LIPC', domain: 'fat_metabolism', trait: 'hdl_fat_exercise_response' },
  rs662799: { gene: 'APOA5', domain: 'lipid_metabolism', trait: 'hdl_triglycerides' },
  rs5883: { gene: 'CETP', domain: 'lipid_metabolism', trait: 'hdl_levels' },
  rs676210: { gene: 'APOB', domain: 'lipid_metabolism', trait: 'ldl_oxidation' },
  rs12740374: { gene: 'CELSR2', domain: 'lipid_metabolism', trait: 'ldl_levels' },
  rs6511720: { gene: 'LDLR', domain: 'lipid_metabolism', trait: 'ldl_levels' },
  rs6544713: { gene: 'ABCG8', domain: 'lipid_metabolism', trait: 'ldl_absorption' },
  rs3846663: { gene: 'HMGCR', domain: 'lipid_metabolism', trait: 'tg_hdl_ratio' },
  rs328: { gene: 'LPL', domain: 'lipid_metabolism', trait: 'tg_clearance_med_diet' },
  rs780094: { gene: 'GCKR', domain: 'lipid_metabolism', trait: 'hepatic_tg_fasting_glucose' },

  // ── 3. Carbohydrate & Glucose Metabolism ──
  rs11577390: { gene: 'AMY1-AMY2', domain: 'carbohydrate_metabolism', trait: 'starch_amylase' },
  rs4244372: { gene: 'AMY1', domain: 'carbohydrate_metabolism', trait: 'starch_amylase' },
  rs10850219: { gene: 'KCTD10', domain: 'carbohydrate_metabolism', trait: 'carbs_hdl_response' },
  rs2241201: { gene: 'MMAB', domain: 'carbohydrate_metabolism', trait: 'carbs_ldl_response' },
  rs1801278: { gene: 'IRS1', domain: 'glucose_metabolism', trait: 'insulin_resistance_lowfat' },
  rs7903146: { gene: 'TCF7L2', domain: 'glucose_metabolism', trait: 'insulin_secretion_t2d' },
  rs10830963: { gene: 'MTNR1B', domain: 'glucose_metabolism', trait: 'fasting_glucose_nocturnal' },
  rs2289487: { gene: 'PLIN1', domain: 'glucose_metabolism', trait: 'fasting_glucose_lipolysis' },
  rs490683: { gene: 'GHSR', domain: 'glucose_metabolism', trait: 'fasting_glucose_ghrelin' },
  rs10811661: { gene: 'CDKN2A/B', domain: 'glucose_metabolism', trait: 't2d_risk' },
  rs2237892: { gene: 'KCNQ1', domain: 'glucose_metabolism', trait: 't2d_risk' },
  rs7756992: { gene: 'CDKAL1', domain: 'glucose_metabolism', trait: 't2d_risk' },

  // ── 4. Metabolic Efficacy of Exercise ──
  rs2016520: { gene: 'PPARD', domain: 'exercise_efficacy', trait: 'endurance_hdl_response' },
  rs7799039: { gene: 'LEP', domain: 'exercise_efficacy', trait: 'exercise_fat_loss' },
  rs1815739: { gene: 'ACTN3', domain: 'exercise_efficacy', trait: 'muscle_fiber_power_endurance' },
  rs4343: { gene: 'ACE', domain: 'exercise_efficacy', trait: 'aerobic_salt_response' },

  // ── 5. Cellular Defense & Phase I/II Antioxidant Enzymes (Unlocked by GSA-24 RAW) ──
  rs4880: { gene: 'SOD2', domain: 'cellular_defense', trait: 'mitochondrial_superoxide_defense' },
  rs1050450: { gene: 'GPX1', domain: 'cellular_defense', trait: 'glutathione_peroxidase' },
  rs1695: { gene: 'GSTP1', domain: 'cellular_defense', trait: 'phase2_glutathione_conjugation' },
  rs1800566: { gene: 'NQO1', domain: 'cellular_defense', trait: 'quinone_reductase_coq10' },
  rs4680: { gene: 'COMT', domain: 'cellular_defense', trait: 'catechol_methylation' },
  rs1056836: { gene: 'CYP1B1', domain: 'cellular_defense', trait: 'phase1_cyp1b1_activation' },
  rs1048943: { gene: 'CYP1A1', domain: 'cellular_defense', trait: 'phase1_cyp1a1_detox' },

  // ── 6. Intolerances & Sensitivities (HLA Celiac, Fructose, Alcohol, Caffeine CYP1A2) ──
  rs4988235: { gene: 'MCM6', domain: 'intolerances', trait: 'lactose_tolerance' },
  rs182549: { gene: 'MCM6', domain: 'intolerances', trait: 'lactose_tolerance' },
  rs2187668: { gene: 'HLA-DQ2.5', domain: 'intolerances', trait: 'celiac_hla_dq25' },
  rs2395182: { gene: 'HLA-DQ2.2', domain: 'intolerances', trait: 'celiac_hla_dq22' },
  rs7775228: { gene: 'HLA-DQ2.2', domain: 'intolerances', trait: 'celiac_hla_dq22' },
  rs4713586: { gene: 'HLA-DQ2.2', domain: 'intolerances', trait: 'celiac_hla_dq22' },
  rs7454108: { gene: 'HLA-DQ8', domain: 'intolerances', trait: 'celiac_hla_dq8' },
  rs4639334: { gene: 'HLA-DQ7.5', domain: 'intolerances', trait: 'celiac_hla_dq75' },
  rs1800546: { gene: 'ALDOB', domain: 'intolerances', trait: 'fructose_intolerance' },
  rs76917243: { gene: 'ALDOB', domain: 'intolerances', trait: 'fructose_intolerance' },
  rs762551: { gene: 'CYP1A2', domain: 'intolerances', trait: 'caffeine_hepatic_metabolism' },
  rs2470893: { gene: 'CYP1A1', domain: 'intolerances', trait: 'caffeine_clearance' },
  rs5751876: { gene: 'ADORA2A', domain: 'intolerances', trait: 'caffeine_anxiety' },
  rs671: { gene: 'ALDH2', domain: 'intolerances', trait: 'alcohol_acetaldehyde_clearance' },
  rs10156191: { gene: 'AOC1', domain: 'intolerances', trait: 'histamine_dao_activity' },
  rs2052129: { gene: 'AOC1', domain: 'intolerances', trait: 'histamine_dao_activity' },
  rs699: { gene: 'AGT', domain: 'intolerances', trait: 'salt_blood_pressure' },

  // ── 7. Micronutrients & Diet Modulators ──
  rs1801133: { gene: 'MTHFR', domain: 'cellular_defense', trait: 'folate_methylation_c677t' },
  rs1801131: { gene: 'MTHFR', domain: 'cellular_defense', trait: 'folate_methylation_a1298c' },
  rs2282679: { gene: 'GC', domain: 'micronutrients', trait: 'vitamin_d_binding_protein' },
  rs2228570: { gene: 'VDR', domain: 'micronutrients', trait: 'vitamin_d_receptor_foki' },
  rs10741657: { gene: 'CYP2R1', domain: 'micronutrients', trait: 'vitamin_d_25_hydroxylation' },
  rs964184: { gene: 'ZPR1', domain: 'cellular_defense', trait: 'vitamin_e_triglycerides' },
  rs2108622: { gene: 'CYP4F2', domain: 'cellular_defense', trait: 'vitamin_e_tocopherol_clearance' },
  rs5082: { gene: 'APOA2', domain: 'diet_effectiveness', trait: 'saturated_fat_lowfat_diet' },
  rs1042714: { gene: 'ADRB2', domain: 'diet_effectiveness', trait: 'low_calorie_lipolysis' },
  rs1805134: { gene: 'LEPR', domain: 'diet_effectiveness', trait: 'low_calorie_response' },
  rs713598: { gene: 'TAS2R38', domain: 'weight_morphology', trait: 'bitter_taste_emotional_eating' },
  rs601338: { gene: 'FUT1', domain: 'weight_morphology', trait: 'sweet_craving_fat_intake' },
});

const TARGET_RSID_SET = new Set(Object.keys(GSA24_TARGET_RSIDS));

function normalizeDiploidAlleles(rawValue = '') {
  const cleaned = String(rawValue || '')
    .toUpperCase()
    .replace(/[^ACGT]/g, '');
  if (cleaned.length !== 2) return null;
  return cleaned;
}

function decodeVcfGenotype(ref, alt, gtField) {
  const alleles = [String(ref || '').toUpperCase(), ...String(alt || '').toUpperCase().split(',')];
  const gtToken = String(gtField || '').split(':')[0];
  const parts = gtToken.split(/[|/]/);
  if (parts.length !== 2) return null;
  const a1 = alleles[Number(parts[0])];
  const a2 = alleles[Number(parts[1])];
  if (!a1 || !a2 || a1.length !== 1 || a2.length !== 1) return null;
  return normalizeDiploidAlleles(`${a1}${a2}`);
}

/**
 * Parses raw 24Genomics / Illumina GSA-24 file content (TSV/CSV/23andMe-style or VCF)
 * and extracts only the curated nutrigenomic rsIDs.
 *
 * @param {string} rawText - Plain text contents of the 24Genomics raw genotype export
 * @returns {{
 *   format: 'vcf' | 'tabular' | 'unknown',
 *   totalLinesScanned: number,
 *   matchedCount: number,
 *   totalTargets: number,
 *   rawGsa24Snps: Record<string, string>,
 *   byGene: Record<string, Array<{ rsId: string, genotype: string, domain: string }>>
 * }}
 */
export function parse24GenomicsRawGsa24(rawText = '') {
  const text = String(rawText || '');
  if (!text.trim()) {
    return {
      format: 'unknown',
      totalLinesScanned: 0,
      matchedCount: 0,
      totalTargets: TARGET_RSID_SET.size,
      rawGsa24Snps: {},
      byGene: {},
    };
  }

  const lines = text.split(/\r?\n/);
  const isVcf = lines.some((l) => l.startsWith('##fileformat=VCF') || l.startsWith('#CHROM'));
  const rawGsa24Snps = {};
  let totalLinesScanned = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line || line.startsWith('#')) continue;
    totalLinesScanned += 1;

    if (isVcf) {
      const cols = line.split('\t');
      if (cols.length < 10) continue;
      const rsId = cols[2].trim().toLowerCase();
      if (!TARGET_RSID_SET.has(rsId)) continue;
      const gt = decodeVcfGenotype(cols[3], cols[4], cols[9]);
      if (gt) rawGsa24Snps[rsId] = gt;
      continue;
    }

    // Tabular / CSV / whitespace-delimited Illumina / 24Genetics export:
    // Common layouts:
    //   rsid \t chr \t pos \t genotype          (4 cols)
    //   rsid \t chr \t pos \t allele1 \t allele2 (5 cols)
    //   rsid,chr,pos,genotype                   (CSV)
    const cols = line.includes('\t')
      ? line.split('\t')
      : line.includes(',')
      ? line.split(',')
      : line.split(/\s+/);

    if (cols.length < 4) continue;
    const rsId = cols[0].replace(/^"|"$/g, '').trim().toLowerCase();
    if (!TARGET_RSID_SET.has(rsId)) continue;

    let gt = null;
    if (cols.length >= 5) {
      const a1 = cols[3].replace(/^"|"$/g, '').trim();
      const a2 = cols[4].replace(/^"|"$/g, '').trim();
      gt = normalizeDiploidAlleles(`${a1}${a2}`);
    }
    if (!gt) {
      const gCol = cols[3].replace(/^"|"$/g, '').trim();
      gt = normalizeDiploidAlleles(gCol);
    }
    if (gt) {
      rawGsa24Snps[rsId] = gt;
    }
  }

  const byGene = {};
  for (const [rsId, genotype] of Object.entries(rawGsa24Snps)) {
    const meta = GSA24_TARGET_RSIDS[rsId];
    if (!meta) continue;
    if (!byGene[meta.gene]) byGene[meta.gene] = [];
    byGene[meta.gene].push({ rsId, genotype, domain: meta.domain, trait: meta.trait });
  }

  return {
    format: isVcf ? 'vcf' : 'tabular',
    totalLinesScanned,
    matchedCount: Object.keys(rawGsa24Snps).length,
    totalTargets: TARGET_RSID_SET.size,
    rawGsa24Snps,
    byGene,
  };
}

/**
 * Normalizes an incoming rawGsa24Snps map (either already parsed JSON object
 * keyed by rsID, or raw text payload).
 */
export function normalizeRawGsa24Snps(input) {
  if (!input) return {};
  if (typeof input === 'string') {
    return parse24GenomicsRawGsa24(input).rawGsa24Snps;
  }
  if (typeof input !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(input)) {
    const rsId = String(k || '').trim().toLowerCase();
    if (!rsId.startsWith('rs')) continue;
    const gt = normalizeDiploidAlleles(typeof v === 'object' ? v?.genotype : v);
    if (gt) out[rsId] = gt;
  }
  return out;
}

export const parseGsa24RawText = parse24GenomicsRawGsa24;
