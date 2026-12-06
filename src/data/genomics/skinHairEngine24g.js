/**
 * skinHairEngine24g.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure ESM Dual-Mode (Aesthetic Cosmetic Clinic vs. Medical Trichology Rx)
 * Clinical & Dermocosmetic Evaluation Engine powered strictly by
 * 24Genetics Skin & Hair PDF genotypes + structured patient anamnesis.
 *
 * Scientific & Regulatory Integrity Guarantees:
 *   1. ZERO React / Firebase / Next dependencies.
 *   2. NEVER fabricates pharmacogenomic SNPs absent from 24Genetics Skin & Hair
 *      PDFs (such as SULT1A1, SRD5A1, SRD5A2, CYP19A1, PTGFR, PTGES2, GPR44,
 *      NR3C1, IGF1R, COL1A1, ACE, BTD, ZPR1, DMGDH).
 *   3. Explicitly tags every active ingredient with its evidence basis:
 *      - '24g_genotype_direct'   : Directly driven by gene/trait in 24G PDF
 *      - '24g_pathway_support'   : Driven by biological pathway in 24G PDF
 *      - 'clinical_anamnesis'    : Driven by clinical/cosmetic questionnaire
 *   4. Dual Practice Mode:
 *      - 'aesthetic_clinic'      : 100% non-prescription cosmetic, cabin &
 *                                  nutricosmetic actives (ZERO drugs/Rx APIs)
 *      - 'medical_rx'            : Adds compounded Rx hair/skin APIs with
 *                                  strict pregnancy/sex/clinical safety locks.
 */

export const PRACTICE_MODES = Object.freeze({
  AESTHETIC_CLINIC: 'aesthetic_clinic',
  MEDICAL_RX: 'medical_rx',
});

export const EVIDENCE_SOURCES = Object.freeze({
  GENOTYPE_DIRECT: '24g_genotype_direct',
  PATHWAY_SUPPORT: '24g_pathway_support',
  CLINICAL_ANAMNESIS: 'clinical_anamnesis',
});

/**
 * Explicit transparency list of Fagron TrichoTest™ pharmacogenomic genes
 * that are NOT reported in 24Genetics Skin & Hair PDFs.
 */
export const TRICHOTEST_PGX_GAPS_IN_24G_PDF = Object.freeze([
  { gene: 'SULT1A1', snp: 'rs9282861', roleEs: 'Bioactivación folicular de Minoxidil tópico vs. oral', roleEn: 'Topical vs. oral Minoxidil sulfotransferase activation' },
  { gene: 'PTGES2', snp: 'rs13283456', roleEs: 'Síntesis de PGE2 y respuesta a Minoxidil', roleEn: 'PGE2 synthesis & Minoxidil responsiveness' },
  { gene: 'PTGFR', snp: 'rs6686438 / rs1328441 / rs10782665', roleEs: 'Respuesta a análogos de prostaglandinas (Latanoprost)', roleEn: 'Prostaglandin analogue (Latanoprost) efficacy' },
  { gene: 'GPR44 / CRTH2', snp: 'rs545659 / rs533116', roleEs: 'Vía PGD2 (Cetirizina / Prostaquinon™)', roleEn: 'PGD2 pathway (Cetirizine / Prostaquinon™)' },
  { gene: 'SRD5A1 / SRD5A2', snp: 'rs39848 / rs523349', roleEs: 'Actividad 5α-reductasa I/II (Dutasteride vs. Finasteride)', roleEn: '5α-reductase I/II activity (Dutasteride vs. Finasteride)' },
  { gene: 'CYP19A1', snp: 'rs2470152', roleEs: 'Actividad aromatasa (17-α-Estradiol tópico)', roleEn: 'Aromatase activity (topical 17-α-Estradiol)' },
  { gene: 'NR3C1 (GR-alpha)', snp: 'rs6198', roleEs: 'Sensibilidad a glucocorticoides', roleEn: 'Glucocorticoid sensitivity' },
  { gene: 'IGF1R', snp: 'rs2229765', roleEs: 'Señalización IGF-1 (inductores peptídicos IGF-1)', roleEn: 'IGF-1 signaling (IGF-1 peptide inducers)' },
  { gene: 'COL1A1', snp: 'rs1800012', roleEs: 'Estabilidad del colágeno folicular (SiliciuMax™)', roleEn: 'Follicular collagen stability (SiliciuMax™)' },
  { gene: 'ACE', snp: 'rs4343', roleEs: 'Vasoconstricción por angiotensina II (no impreso en PDF Skin & Hair)', roleEn: 'Angiotensin II vasoconstriction (omitted in Skin & Hair PDF)' },
  { gene: 'BTD / ZPR1 / DMGDH', snp: 'rs13078881 / rs964184 / rs921943', roleEs: 'Biotina B7, Vitamina E sérica y Selenio', roleEn: 'Biotin B7, serum Vitamin E & Selenium' },
]);

/**
 * Canonical 24Genetics Skin & Hair Trait Catalog (covers both Female and Male PDF layouts).
 * 24Genetics 5-tier scale:
 *   +2 = favorable | +1 = little favorable | 0 = average | -1 = little unfavorable | -2 = unfavorable
 */
export const SKIN_HAIR_TRAIT_CATALOG = Object.freeze({
  // 1. Premature Aging
  glycation: { category: 'premature_aging', labelEs: 'Glicación dérmica', labelEn: 'Glycation', trichoOverlap: 'none', keyGenes: ['APOE'] },
  photoaging: { category: 'premature_aging', labelEs: 'Fotoenvejecimiento', labelEn: 'Photoaging', trichoOverlap: 'none', keyGenes: ['FBXO40'] },
  crows_feet: { category: 'premature_aging', labelEs: 'Patas de gallo', labelEn: "Crow's feet", trichoOverlap: 'none', keyGenes: ['AHR'] },
  facial_aging: { category: 'premature_aging', labelEs: 'Envejecimiento facial', labelEn: 'Facial aging', trichoOverlap: 'none', keyGenes: ['IRF4', 'HERC2', 'TYR', 'RALY'] },
  sun_sensitivity: { category: 'premature_aging', labelEs: 'Sensibilidad solar', labelEn: 'Sun sensitivity', trichoOverlap: 'none', keyGenes: ['SLC45A2'] },
  antioxidant_capacity: { category: 'premature_aging', labelEs: 'Capacidad antioxidante dérmica', labelEn: 'Antioxidant capacity', trichoOverlap: 'pathway_proxy', keyGenes: ['CAT'] },

  // 2. Pathologies
  melanoma: { category: 'pathologies', labelEs: 'Predisposición a melanoma', labelEn: 'Melanoma', trichoOverlap: 'none', keyGenes: ['TYRP1', 'SLC45A2', 'NCOA6'] },
  basal_carcinoma: { category: 'pathologies', labelEs: 'Carcinoma basocelular', labelEn: 'Basal carcinoma', trichoOverlap: 'none', keyGenes: ['FLACC1', 'TP53', 'KRT5', 'PADI6'] },
  psoriasis: { category: 'pathologies', labelEs: 'Psoriasis e inflamación cutánea', labelEn: 'Psoriasis', trichoOverlap: 'pathway_proxy', keyGenes: ['IL23R', 'IL12B', 'IL13', 'TNFAIP3', 'NOS2'] },
  vitiligo: { category: 'pathologies', labelEs: 'Vitíligo / reactividad melanocítica', labelEn: 'Vitiligo', trichoOverlap: 'pathway_proxy', keyGenes: ['IFIH1', 'CD80', 'IKZF4', 'TYR'] },
  hpv_beta: { category: 'pathologies', labelEs: 'Virus del Papiloma Humano tipo Beta', labelEn: 'Human Papillomavirus type Beta', trichoOverlap: 'none', keyGenes: ['LOC10798414'] },
  varicose_veins: { category: 'pathologies', labelEs: 'Varices primarias / tono venoso', labelEn: 'Primary varicose veins', trichoOverlap: 'pathway_proxy', keyGenes: ['MCP1', 'VEGFA'] },

  // 3. Aesthetics
  cellulite: { category: 'aesthetics', labelEs: 'Celulitis e hipoxia tisular', labelEn: 'Cellulite', trichoOverlap: 'none', keyGenes: ['HIF1A'] },
  pigment_spots_arms: { category: 'aesthetics', labelEs: 'Manchas pigmentarias en brazos', labelEn: 'Pigment spots on the arms', trichoOverlap: 'none', keyGenes: ['BNC2'] },
  freckles: { category: 'aesthetics', labelEs: 'Pecas / efélides e hiperpigmentación', labelEn: 'Freckles', trichoOverlap: 'none', keyGenes: ['MC1R', 'IRF4', 'TYR', 'BNC2'] },
  tanning_ease: { category: 'aesthetics', labelEs: 'Facilidad de bronceado', labelEn: 'Tanning Ease', trichoOverlap: 'none', keyGenes: ['GRM5', 'TYR', 'IRF4', 'SLC45A2'] },

  // 4. Hair
  androgenetic_alopecia: { category: 'hair', labelEs: 'Alopecia androgenética', labelEn: 'Androgenetic alopecia', trichoOverlap: 'direct_gene_AR', keyGenes: ['AR', 'EDA2R', 'HEPH', 'HDAC9', 'MAPT', 'OPHN1'] },
  alopecia_areata: { category: 'hair', labelEs: 'Alopecia areata (eje autoinmune)', labelEn: 'Alopecia Areata', trichoOverlap: 'pathway_proxy', keyGenes: ['IL2RA', 'IKZF4', 'LOC102723878'] },

  // 5. Vitamins & Minerals
  vitamin_a_retinol: { category: 'vitamins_minerals', labelEs: 'Vitamina A - Retinol', labelEn: 'Vitamin A - Retinol Levels', trichoOverlap: 'pathway_proxy', keyGenes: ['TTR', 'FFAR4'] },
  vitamin_a_carotenoids: { category: 'vitamins_minerals', labelEs: 'Vitamina A - Carotenoides', labelEn: 'Vitamin A - Carotenoid Levels', trichoOverlap: 'pathway_proxy', keyGenes: ['PKD1L2'] },
  vitamin_b6: { category: 'vitamins_minerals', labelEs: 'Vitamina B6 (Piridoxina)', labelEn: 'Vitamin B6 Levels', trichoOverlap: 'none', keyGenes: ['NBPF3'] },
  vitamin_b9: { category: 'vitamins_minerals', labelEs: 'Vitamina B9 (Folato)', labelEn: 'Vitamin B9 Levels', trichoOverlap: 'direct_gene', keyGenes: ['MTHFR'] },
  vitamin_b12: { category: 'vitamins_minerals', labelEs: 'Vitamina B12 (Cobalamina)', labelEn: 'Vitamin B12 Levels', trichoOverlap: 'direct_gene', keyGenes: ['FUT2'] },
  vitamin_c: { category: 'vitamins_minerals', labelEs: 'Vitamina C (Ácido ascórbico)', labelEn: 'Vitamin C Levels', trichoOverlap: 'direct_gene', keyGenes: ['SLC23A1'] },
  vitamin_d: { category: 'vitamins_minerals', labelEs: 'Vitamina D (Calcidiol)', labelEn: 'Vitamin D Levels', trichoOverlap: 'direct_gene', keyGenes: ['GC'] },
  vitamin_k: { category: 'vitamins_minerals', labelEs: 'Vitamina K (Barrera cutánea)', labelEn: 'Vitamin K Levels', trichoOverlap: 'none', keyGenes: ['VKORC1'] },
  calcium: { category: 'vitamins_minerals', labelEs: 'Calcio y gradiente epidérmico', labelEn: 'Calcium Levels', trichoOverlap: 'none', keyGenes: ['CASR', 'CYP24A1', 'DGKD'] },
  iron: { category: 'vitamins_minerals', labelEs: 'Hierro / Ferritina', labelEn: 'Iron Levels', trichoOverlap: 'direct_gene', keyGenes: ['TMPRSS6', 'TF'] },
  magnesium: { category: 'vitamins_minerals', labelEs: 'Magnesio', labelEn: 'Magnesium Levels', trichoOverlap: 'direct_gene', keyGenes: ['MUC1', 'SHROOM3', 'MECOM'] },
  omega_6: { category: 'vitamins_minerals', labelEs: 'Ácidos grasos Omega-6', labelEn: 'Omega-6 Levels', trichoOverlap: 'none', keyGenes: ['PDXDC1', 'FADS1', 'FADS2', 'ELOVL2'] },
  zinc: { category: 'vitamins_minerals', labelEs: 'Zinc', labelEn: 'Zinc Levels', trichoOverlap: 'pathway_proxy', keyGenes: ['CA1', 'PPCDC', 'NBDY'] },

  // 6. Others
  dhea_levels: { category: 'others', labelEs: 'Niveles de DHEA (sebo y colágeno)', labelEn: 'DHEA Levels', trichoOverlap: 'none', keyGenes: ['ZKSCAN5', 'TRIM4', 'ARPC1A'] },
  earwax_type: { category: 'others', labelEs: 'Tipo de cerumen', labelEn: 'Earwax type', trichoOverlap: 'none', keyGenes: ['ABCC11'] },
  deodorant_use: { category: 'others', labelEs: 'Secreción apocrina / desodorante', labelEn: 'Use of deodorant', trichoOverlap: 'none', keyGenes: ['ABCC11'] },
});

/**
 * Verified 24Genetics Skin & Hair PDF profile: OLIVIA (ID 356556, Female, 43 pages).
 * All markers and verdicts transcribed directly from her PDF report.
 */
export const OLIVIA_24G_SKIN_HAIR = Object.freeze({
  sampleId: '356556',
  patientName: 'Olivia',
  gender: 'Female',
  reportPages: 43,
  traits: {
    glycation: { level: -1, verdict: 'Predisposed to glycation', markers: [{ gene: 'APOE', gt: 'CC' }, { gene: 'APOE', gt: 'TC' }] },
    photoaging: { level: -2, verdict: 'More predisposed than most of the population to facial photoaging', markers: [{ gene: 'Intergenic', gt: 'GG' }, { gene: 'Intergenic', gt: 'TC' }, { gene: 'FBXO40', gt: 'AA' }] },
    crows_feet: { level: 1, verdict: 'No special predisposition to develop crow\'s feet', markers: [{ gene: 'AHR', gt: 'GG' }] },
    facial_aging: { level: -2, verdict: 'More predisposed than most of the population to facial aging', markers: [{ gene: 'IRF4', gt: 'TC' }, { gene: 'HERC2', gt: 'GG' }, { gene: 'TYR', gt: 'AG' }, { gene: 'RALY', gt: 'GG' }] },
    sun_sensitivity: { level: 2, verdict: 'Lower predisposition than most of the population', markers: [{ gene: 'SLC45A2', gt: 'GG' }] },
    antioxidant_capacity: { level: -2, verdict: 'Predisposed to reduced dermal antioxidant capacity', markers: [{ gene: 'CAT', gt: 'TT' }] },
    melanoma: { level: 0, verdict: 'No special predisposition to develop melanoma', markers: [{ gene: 'Intergenic', gt: 'TC' }, { gene: 'Intron', gt: 'AG' }, { gene: 'TYRP1', gt: 'TC' }, { gene: 'SLC45A2', gt: 'GG' }, { gene: 'NCOA6', gt: 'AG' }] },
    basal_carcinoma: { level: 0, verdict: 'Predisposition similar to most of the population', markers: [{ gene: 'FLACC1', gt: 'GG' }, { gene: 'LOC107986952', gt: 'CC' }, { gene: 'PADI6', gt: 'GG' }, { gene: 'RHOU', gt: 'TT' }, { gene: 'CLPTM1L', gt: 'CC' }, { gene: 'KRT5', gt: 'CC' }, { gene: 'TP53', gt: 'TT' }, { gene: 'TGM3', gt: 'AG' }, { gene: 'RGS22', gt: 'AA' }] },
    psoriasis: { level: -2, verdict: 'Higher predisposition than most of the population', markers: [{ gene: 'TP63', gt: 'AC' }, { gene: 'COG6', gt: 'TC' }, { gene: 'RUNX1', gt: 'CC' }, { gene: 'IL12B', gt: 'TC' }, { gene: 'IFIH1', gt: 'TT' }, { gene: 'TNFAIP3', gt: 'TC' }, { gene: 'IL12B', gt: 'GG' }, { gene: 'NOS2', gt: 'AG' }, { gene: 'IL13', gt: 'GG' }, { gene: 'IL23R', gt: 'TT' }, { gene: 'STAT2', gt: 'GC' }, { gene: 'ETS1', gt: 'TC' }, { gene: 'TRAF3IP2', gt: 'AA' }] },
    vitiligo: { level: -2, verdict: 'Higher predisposition than most of the population', markers: [{ gene: 'IFIH1', gt: 'GG' }, { gene: 'CD80', gt: 'AC' }, { gene: 'CLNK', gt: 'TC' }, { gene: 'BACH2', gt: 'CC' }, { gene: 'CASP7', gt: 'CC' }, { gene: 'SLC1A2', gt: 'AG' }, { gene: 'TYR', gt: 'CC' }, { gene: 'IKZF4', gt: 'AC' }, { gene: 'ATXN2', gt: 'TA' }, { gene: 'HERC2', gt: 'TC' }, { gene: 'FANCA', gt: 'AG' }, { gene: 'TICAM1', gt: 'TT' }, { gene: 'TOB2', gt: 'AG' }] },
    hpv_beta: { level: 2, verdict: 'Low predisposition to HPV type beta', markers: [{ gene: 'LOC10798414', gt: 'CC' }] },
    varicose_veins: { level: 0, verdict: 'No special predisposition to primary varicose veins', markers: [{ gene: 'MCP1', gt: 'AA' }, { gene: 'VEGFA', gt: 'GG' }] },
    cellulite: { level: -2, verdict: 'Predisposed to present cellulite', markers: [{ gene: 'HIF1A', gt: 'CC' }] },
    pigment_spots_arms: { level: 2, verdict: 'Low predisposition to pigmentary spots on arms', markers: [{ gene: 'BNC2', gt: 'TT' }] },
    tanning_ease: { level: 0, verdict: 'Predisposition similar to majority of population', markers: [{ gene: 'GRM5', gt: 'AG' }, { gene: 'GAS8', gt: 'TC' }, { gene: 'IRF4', gt: 'TC' }, { gene: 'HERC2', gt: 'GG' }, { gene: 'TYR', gt: 'AG' }, { gene: 'SLC45A2', gt: 'AA' }, { gene: 'SLC45A2', gt: 'CC' }] },
    alopecia_areata: { level: 0, verdict: 'Predisposition similar to majority of population', markers: [{ gene: 'Intergenic', gt: 'TC' }, { gene: 'Intergenic', gt: 'GG' }, { gene: 'IL2RA', gt: 'TC' }, { gene: 'LOC102723878', gt: 'AG' }, { gene: 'IKZF4', gt: 'TG' }, { gene: 'Intergenic', gt: 'AG' }] },
    vitamin_a_retinol: { level: 0, verdict: 'Predisposition similar to majority to have normal levels', markers: [{ gene: 'TTR', gt: 'AC' }, { gene: 'FFAR4', gt: 'CC' }] },
    vitamin_a_carotenoids: { level: 0, verdict: 'Predisposition similar to majority to have normal levels', markers: [{ gene: 'PKD1L2', gt: 'AG' }, { gene: 'PKD1L2', gt: 'TG' }, { gene: 'ND', gt: 'TG' }] },
    vitamin_b6: { level: 2, verdict: 'Predisposed to adequate levels of vitamin B6', markers: [{ gene: 'NBPF3', gt: 'TC' }] },
    vitamin_b9: { level: 1, verdict: 'Not predisposed to vitamin B9 deficiency', markers: [{ gene: 'MTHFR', gt: 'AG' }, { gene: 'MTHFR', gt: 'TT' }] },
    vitamin_b12: { level: 1, verdict: 'Standard predisposition to normal levels', markers: [{ gene: 'FUT2', gt: 'AG' }] },
    vitamin_c: { level: 2, verdict: 'Not predisposed to low levels of vitamin C', markers: [{ gene: 'SLC23A1', gt: 'CC' }] },
    vitamin_d: { level: 2, verdict: 'Not predisposed to vitamin D deficiency', markers: [{ gene: 'GC', gt: 'TC' }, { gene: 'GC', gt: 'TT' }] },
    vitamin_k: { level: 0, verdict: 'Standard predisposition to low vitamin K', markers: [{ gene: 'VKORC1', gt: 'TC' }] },
    calcium: { level: 0, verdict: 'Predisposition similar to majority to have normal levels', markers: [{ gene: 'CASR', gt: 'GG' }, { gene: 'DGKD', gt: 'GG' }, { gene: 'GCKR', gt: 'TC' }, { gene: 'CARS1', gt: 'AG' }, { gene: 'CYP24A1', gt: 'AA' }] },
    iron: { level: -1, verdict: 'Predisposed to having low iron levels', markers: [{ gene: 'TMPRSS6', gt: 'AA' }, { gene: 'TF', gt: 'AG' }] },
    magnesium: { level: 0, verdict: 'Predisposition similar to majority to have normal levels', markers: [{ gene: 'MUC1', gt: 'TC' }, { gene: 'SHROOM3', gt: 'GG' }, { gene: 'MECOM', gt: 'AG' }] },
    omega_6: { level: 0, verdict: 'Predisposition similar to majority to have normal levels', markers: [{ gene: 'PDXDC1', gt: 'AA' }, { gene: 'TMEM258', gt: 'TC' }, { gene: 'IL23R', gt: 'TT' }, { gene: 'FADS1', gt: 'TC' }, { gene: 'FADS2', gt: 'CC' }, { gene: 'PDXDC1', gt: 'GG' }, { gene: 'FADS1', gt: 'TT' }, { gene: 'ELOVL2', gt: 'CC' }] },
    zinc: { level: 0, verdict: 'Predisposition similar to majority to have normal levels', markers: [{ gene: 'CA1', gt: 'AG' }, { gene: 'ND', gt: 'TT' }, { gene: 'PPCDC', gt: 'TT' }, { gene: 'NBDY', gt: 'TC' }] },
    dhea_levels: { level: 0, verdict: 'Predisposition similar to majority to have normal levels', markers: [{ gene: 'ZKSCAN5', gt: 'CC' }, { gene: 'TRIM4', gt: 'GG' }, { gene: 'ARPC1A', gt: 'CC' }] },
    earwax_type: { level: 1, verdict: 'Predisposed to produce dry earwax', markers: [{ gene: 'ABCC11', gt: 'CC' }] },
    deodorant_use: { level: 2, verdict: 'Predisposition is to habitually use deodorant', markers: [{ gene: 'ABCC11', gt: 'CC' }] },
  },
});

/**
 * Verified 24Genetics Skin & Hair PDF profile: MIKE (ID 356548, Male, 39 pages).
 * All markers and verdicts transcribed directly from his PDF report.
 */
export const MIKE_24G_SKIN_HAIR = Object.freeze({
  sampleId: '356548',
  patientName: 'Mike',
  gender: 'Male',
  reportPages: 39,
  traits: {
    glycation: { level: -1, verdict: 'Predisposed to glycation', markers: [{ gene: 'APOE', gt: 'CC' }, { gene: 'APOE', gt: 'TC' }] },
    facial_aging: { level: 2, verdict: 'Lower predisposition than most of the population', markers: [{ gene: 'IRF4', gt: 'CC' }, { gene: 'HERC2', gt: 'AA' }, { gene: 'TYR', gt: 'GG' }, { gene: 'RALY', gt: 'GG' }] },
    sun_sensitivity: { level: 0, verdict: 'Predisposition similar to majority of population', markers: [{ gene: 'SLC45A2', gt: 'AA' }] },
    antioxidant_capacity: { level: 2, verdict: 'Not predisposed to reduced dermal antioxidant capacity', markers: [{ gene: 'CAT', gt: 'TC' }] },
    melanoma: { level: 0, verdict: 'No special predisposition to develop melanoma', markers: [{ gene: 'Intergenic', gt: 'CC' }, { gene: 'Intron', gt: 'AG' }, { gene: 'TYRP1', gt: 'TC' }, { gene: 'SLC45A2', gt: 'GG' }, { gene: 'NCOA6', gt: 'AA' }] },
    basal_carcinoma: { level: 2, verdict: 'Lower predisposition than most of the population', markers: [{ gene: 'FLACC1', gt: 'GG' }, { gene: 'LOC107986952', gt: 'CC' }, { gene: 'PADI6', gt: 'AG' }, { gene: 'RHOU', gt: 'TG' }, { gene: 'CLPTM1L', gt: 'TC' }, { gene: 'KRT5', gt: 'CC' }, { gene: 'TP53', gt: 'TT' }, { gene: 'TGM3', gt: 'AA' }, { gene: 'RGS22', gt: 'AA' }] },
    psoriasis: { level: 0, verdict: 'Predisposition similar to majority of population', markers: [{ gene: 'TP63', gt: 'AC' }, { gene: 'COG6', gt: 'TC' }, { gene: 'RUNX1', gt: 'CC' }, { gene: 'IL12B', gt: 'TC' }, { gene: 'IFIH1', gt: 'TC' }, { gene: 'TNFAIP3', gt: 'CC' }, { gene: 'IL12B', gt: 'TG' }, { gene: 'NOS2', gt: 'AA' }, { gene: 'IL13', gt: 'GG' }, { gene: 'IL23R', gt: 'CC' }, { gene: 'STAT2', gt: 'CC' }, { gene: 'ETS1', gt: 'TC' }, { gene: 'TRAF3IP2', gt: 'AA' }] },
    vitiligo: { level: 0, verdict: 'Predisposition similar to majority of population', markers: [{ gene: 'IFIH1', gt: 'AG' }, { gene: 'CD80', gt: 'AA' }, { gene: 'CLNK', gt: 'CC' }, { gene: 'BACH2', gt: 'CC' }, { gene: 'TG', gt: 'TC' }, { gene: 'CASP7', gt: 'CC' }, { gene: 'SLC1A2', gt: 'AA' }, { gene: 'TYR', gt: 'TC' }, { gene: 'IKZF4', gt: 'AA' }, { gene: 'ATXN2', gt: 'AA' }, { gene: 'HERC2', gt: 'TT' }, { gene: 'FANCA', gt: 'AG' }, { gene: 'TICAM1', gt: 'TC' }, { gene: 'TOB2', gt: 'GG' }] },
    hpv_beta: { level: 1, verdict: 'No special predisposition to HPV type beta', markers: [{ gene: 'LOC10798414', gt: 'TC' }] },
    varicose_veins: { level: 0, verdict: 'No special predisposition to primary varicose veins', markers: [{ gene: 'MCP1', gt: 'AA' }, { gene: 'VEGFA', gt: 'GG' }] },
    freckles: { level: -2, verdict: 'Higher predisposition than most of the population to freckles', markers: [{ gene: 'TYR', gt: 'AC' }, { gene: 'MC1R', gt: 'GG' }, { gene: 'GAS8', gt: 'CC' }, { gene: 'IRF4', gt: 'CC' }, { gene: 'FANCA', gt: 'CC' }, { gene: 'BNC2', gt: 'TT' }, { gene: 'MC1R', gt: 'CC' }, { gene: 'BNC2', gt: 'TC' }, { gene: 'RALY', gt: 'CC' }, { gene: 'IRF4', gt: 'GG' }] },
    tanning_ease: { level: 2, verdict: 'More predisposed than most of population to tanning ease', markers: [{ gene: 'GRM5', gt: 'AG' }, { gene: 'GAS8', gt: 'CC' }, { gene: 'IRF4', gt: 'CC' }, { gene: 'HERC2', gt: 'AA' }, { gene: 'TYR', gt: 'GG' }, { gene: 'SLC45A2', gt: 'TT' }] },
    androgenetic_alopecia: {
      level: 0,
      verdict: 'Predisposition similar to most of the population',
      markers: [
        { gene: 'AR', gt: 'CC' }, { gene: 'AR', gt: 'TT' }, { gene: 'AR', gt: 'GG' }, { gene: 'AR', gt: 'AA' },
        { gene: 'C1orf127', gt: 'AC' }, { gene: 'C1orf127', gt: 'AG' }, { gene: 'C1orf127', gt: 'TC' },
        { gene: 'EDA2R', gt: 'CC' }, { gene: 'EDA2R', gt: 'TT' }, { gene: 'EDA2R', gt: 'AA' },
        { gene: 'HDAC9', gt: 'AG' }, { gene: 'HDAC9', gt: 'TG' }, { gene: 'HDAC9', gt: 'TC' }, { gene: 'HDAC9', gt: 'AA' },
        { gene: 'HEPH', gt: 'TT' }, { gene: 'HEPH', gt: 'AA' },
        { gene: 'LINC01432', gt: 'CC' }, { gene: 'LINC01432', gt: 'GG' },
        { gene: 'MAPT', gt: 'AA' }, { gene: 'MAPT', gt: 'TC' }, { gene: 'MAPT', gt: 'AG' }, { gene: 'MAPT', gt: 'CC' },
        { gene: 'OPHN1', gt: 'GG' }, { gene: 'OPHN1', gt: 'AA' }, { gene: 'OPHN1', gt: 'CC' },
      ],
    },
    alopecia_areata: { level: 0, verdict: 'Predisposition similar to majority of population', markers: [{ gene: 'Intergenic', gt: 'TC' }, { gene: 'Intergenic', gt: 'GG' }, { gene: 'Intergenic', gt: 'CC' }, { gene: 'IL2RA', gt: 'TT' }, { gene: 'LOC102723878', gt: 'AA' }, { gene: 'IKZF4', gt: 'TT' }] },
    vitamin_a_retinol: { level: 0, verdict: 'Predisposition similar to majority to have normal levels', markers: [{ gene: 'TTR', gt: 'AC' }, { gene: 'FFAR4', gt: 'TT' }] },
    vitamin_a_carotenoids: { level: 2, verdict: 'More predisposed than most of population to normal levels', markers: [{ gene: 'PKD1L2', gt: 'GG' }, { gene: 'PKD1L2', gt: 'TT' }, { gene: 'ND', gt: 'TG' }] },
    vitamin_b6: { level: -2, verdict: 'Predisposed to having low levels of vitamin B6', markers: [{ gene: 'NBPF3', gt: 'CC' }] },
    vitamin_b9: { level: 1, verdict: 'Not predisposed to vitamin B9 deficiency', markers: [{ gene: 'MTHFR', gt: 'AG' }, { gene: 'MTHFR', gt: 'TT' }] },
    vitamin_d: { level: 2, verdict: 'Not predisposed to vitamin D deficiency', markers: [{ gene: 'GC', gt: 'TT' }] },
    vitamin_k: { level: 0, verdict: 'Standard predisposition to low vitamin K', markers: [{ gene: 'VKORC1', gt: 'CC' }] },
    calcium: { level: 0, verdict: 'Predisposition similar to majority to have normal levels', markers: [{ gene: 'CASR', gt: 'GG' }, { gene: 'DGKD', gt: 'GC' }, { gene: 'GCKR', gt: 'TC' }, { gene: 'CARS1', gt: 'GG' }, { gene: 'CYP24A1', gt: 'AG' }] },
    iron: { level: 1, verdict: 'Not predisposed to have low levels of iron', markers: [{ gene: 'TF', gt: 'AA' }, { gene: 'TMPRSS6', gt: 'GG' }] },
    magnesium: { level: 0, verdict: 'Predisposition similar to majority to have normal levels', markers: [{ gene: 'MUC1', gt: 'CC' }, { gene: 'SHROOM3', gt: 'GG' }, { gene: 'MECOM', gt: 'AG' }] },
    omega_6: { level: -2, verdict: 'More predisposed than most of population to abnormal levels of omega-6', markers: [{ gene: 'PDXDC1', gt: 'CC' }, { gene: 'TMEM258', gt: 'TC' }, { gene: 'IL23R', gt: 'TG' }, { gene: 'FADS1', gt: 'CC' }, { gene: 'FADS2', gt: 'TC' }, { gene: 'PDXDC1', gt: 'TT' }, { gene: 'PDXDC1', gt: 'AG' }, { gene: 'ELOVL2', gt: 'GC' }] },
    zinc: { level: 0, verdict: 'Predisposition similar to majority to have normal levels', markers: [{ gene: 'CA1', gt: 'AG' }, { gene: 'ND', gt: 'TT' }, { gene: 'PPCDC', gt: 'TC' }, { gene: 'NBDY', gt: 'TT' }] },
    dhea_levels: { level: 0, verdict: 'Predisposition similar to majority to have normal levels', markers: [{ gene: 'ZKSCAN5', gt: 'CC' }, { gene: 'TRIM4', gt: 'GG' }, { gene: 'ARPC1A', gt: 'CC' }] },
    earwax_type: { level: 1, verdict: 'Predisposed to produce dry earwax', markers: [{ gene: 'ABCC11', gt: 'CC' }] },
    deodorant_use: { level: 2, verdict: 'Predisposition is to habitually use deodorant', markers: [{ gene: 'ABCC11', gt: 'CC' }] },
  },
});

export const REGISTERED_SKIN_HAIR_SAMPLES = Object.freeze({
  '356556': OLIVIA_24G_SKIN_HAIR,
  olivia: OLIVIA_24G_SKIN_HAIR,
  '356548': MIKE_24G_SKIN_HAIR,
  mike: MIKE_24G_SKIN_HAIR,
});

export const DEFAULT_ANAMNESIS = Object.freeze({
  gender: 'Female',
  age: 34,
  pregnantOrBreastfeeding: false,
  hairLossType: 'diffuse_telogen', // 'androgenetic' | 'areata' | 'diffuse_telogen' | 'preventive' | 'none'
  hairLossGrade: 'Moderate', // 'Mild' | 'Moderate' | 'Advanced'
  scalpSensitivity: 'normal', // 'normal' | 'seborrheic' | 'dry_sensitive' | 'inflammatory'
  skinPrimaryGoal: 'anti_aging_photoaging', // 'anti_aging_photoaging' | 'pigmentation' | 'barrier_redness' | 'cellulite_firming'
  phototype: 'III', // 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI'
  allergiesOrBlocks: [], // e.g. ['minoxidil', 'retinoids', 'finasteride']
});

function clampScore(n) {
  return Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
}

function getTraitLevel(traits, key) {
  const entry = traits?.[key];
  if (!entry || entry.level === null || entry.level === undefined) return null;
  return Number(entry.level);
}

function isRisk(level) {
  return level !== null && level <= -1;
}

function isHighRisk(level) {
  return level !== null && level <= -2;
}

function formatMarkersSummary(traitEntry) {
  const markers = Array.isArray(traitEntry?.markers) ? traitEntry.markers : [];
  return markers
    .filter((m) => m?.gene && m?.gt && m.gene !== 'Intergenic' && m.gene !== 'Intron')
    .slice(0, 6)
    .map((m) => `${m.gene} (${m.gt})`)
    .join(', ');
}

/**
 * Computes normalized 0-100 domain scores (higher = healthier / lower risk)
 * and risk burdens for the Skin & Hair radar chart.
 */
function computeDomainScores(traits) {
  const mapLevelToHealth = (lvl) => {
    if (lvl === null) return null;
    // -2 -> 20, -1 -> 42, 0 -> 65, +1 -> 82, +2 -> 95
    const table = { '-2': 20, '-1': 42, '0': 65, '1': 82, '2': 95 };
    return table[String(Math.max(-2, Math.min(2, Math.round(lvl))))] ?? 65;
  };

  const avgGroup = (keys) => {
    const vals = keys.map((k) => mapLevelToHealth(getTraitLevel(traits, k))).filter((v) => v !== null);
    if (vals.length === 0) return 65;
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  };

  return {
    hairFollicle: avgGroup(['androgenetic_alopecia', 'alopecia_areata', 'iron', 'vitamin_b6', 'zinc']),
    antioxidantGlycation: avgGroup(['antioxidant_capacity', 'glycation', 'vitamin_c']),
    photoagingPigment: avgGroup(['photoaging', 'facial_aging', 'freckles', 'pigment_spots_arms', 'sun_sensitivity']),
    immuneBarrier: avgGroup(['psoriasis', 'vitiligo', 'vitamin_k', 'omega_6', 'calcium']),
    micronutrients: avgGroup(['vitamin_b9', 'vitamin_b12', 'vitamin_d', 'magnesium', 'vitamin_a_retinol']),
    tissueMicrocirc: avgGroup(['cellulite', 'varicose_veins', 'dhea_levels']),
  };
}

/**
 * Evaluates a 24Genetics Skin & Hair PDF payload + clinical/cosmetic anamnesis
 * in either 'aesthetic_clinic' (100% non-Rx cosmetic) or 'medical_rx' mode.
 */
export function evaluateSkinHair24g({
  sampleId,
  patientName,
  clinicName,
  specialistName,
  traits: rawTraits,
  gender: rawGender,
  practiceMode = PRACTICE_MODES.AESTHETIC_CLINIC,
  anamnesis = {},
  lang = 'es',
} = {}) {
  const registered = sampleId ? REGISTERED_SKIN_HAIR_SAMPLES[String(sampleId).toLowerCase()] : null;
  const resolvedTraits = rawTraits && Object.keys(rawTraits).length > 0
    ? rawTraits
    : (registered?.traits || {});
  const resolvedGender = rawGender || registered?.gender || anamnesis?.gender || 'Female';
  const resolvedName = patientName || registered?.patientName || (lang === 'es' ? 'Paciente' : 'Patient');
  const resolvedSampleId = sampleId || registered?.sampleId || `24G-SH-${Date.now()}`;

  const mergedAnamnesis = {
    ...DEFAULT_ANAMNESIS,
    ...anamnesis,
    gender: resolvedGender,
    allergiesOrBlocks: Array.isArray(anamnesis?.allergiesOrBlocks)
      ? anamnesis.allergiesOrBlocks.map((s) => String(s).toLowerCase().trim())
      : [],
  };

  const isFemale = String(resolvedGender).toLowerCase().startsWith('f');
  const isPregnant = Boolean(mergedAnamnesis.pregnantOrBreastfeeding);
  const isAestheticMode = practiceMode !== PRACTICE_MODES.MEDICAL_RX;
  const blocksSet = new Set(mergedAnamnesis.allergiesOrBlocks);

  // Extract key genetic levels from 24G PDF
  const lv = {
    glycation: getTraitLevel(resolvedTraits, 'glycation'),
    photoaging: getTraitLevel(resolvedTraits, 'photoaging'),
    facialAging: getTraitLevel(resolvedTraits, 'facial_aging'),
    crowsFeet: getTraitLevel(resolvedTraits, 'crows_feet'),
    sunSensitivity: getTraitLevel(resolvedTraits, 'sun_sensitivity'),
    antioxidant: getTraitLevel(resolvedTraits, 'antioxidant_capacity'),
    psoriasis: getTraitLevel(resolvedTraits, 'psoriasis'),
    vitiligo: getTraitLevel(resolvedTraits, 'vitiligo'),
    varicose: getTraitLevel(resolvedTraits, 'varicose_veins'),
    cellulite: getTraitLevel(resolvedTraits, 'cellulite'),
    freckles: getTraitLevel(resolvedTraits, 'freckles'),
    pigmentSpots: getTraitLevel(resolvedTraits, 'pigment_spots_arms'),
    aga: getTraitLevel(resolvedTraits, 'androgenetic_alopecia'),
    areata: getTraitLevel(resolvedTraits, 'alopecia_areata'),
    retinol: getTraitLevel(resolvedTraits, 'vitamin_a_retinol'),
    carotenoids: getTraitLevel(resolvedTraits, 'vitamin_a_carotenoids'),
    b6: getTraitLevel(resolvedTraits, 'vitamin_b6'),
    b9: getTraitLevel(resolvedTraits, 'vitamin_b9'),
    b12: getTraitLevel(resolvedTraits, 'vitamin_b12'),
    vitC: getTraitLevel(resolvedTraits, 'vitamin_c'),
    vitD: getTraitLevel(resolvedTraits, 'vitamin_d'),
    vitK: getTraitLevel(resolvedTraits, 'vitamin_k'),
    calcium: getTraitLevel(resolvedTraits, 'calcium'),
    iron: getTraitLevel(resolvedTraits, 'iron'),
    magnesium: getTraitLevel(resolvedTraits, 'magnesium'),
    omega6: getTraitLevel(resolvedTraits, 'omega_6'),
    zinc: getTraitLevel(resolvedTraits, 'zinc'),
    dhea: getTraitLevel(resolvedTraits, 'dhea_levels'),
  };

  const hasAgaClinical = mergedAnamnesis.hairLossType === 'androgenetic';
  const hasAreataClinical = mergedAnamnesis.hairLossType === 'areata';
  const hasHairConcern = mergedAnamnesis.hairLossType !== 'none';
  const highImmuneRisk = isHighRisk(lv.psoriasis) || isHighRisk(lv.vitiligo) || isRisk(lv.areata);

  const isBlocked = (key, extraCondition = false) => blocksSet.has(key) || extraCondition;

  // ───────────────────────────────────────────────────────────────────────────
  // BUILD ACTIVE INGREDIENTS CATALOG (STRICTLY SEPARATED BY MODE)
  // ───────────────────────────────────────────────────────────────────────────
  const hairActives = [];
  const skinActives = [];
  const nutricosmeticActives = [];

  // ── A. HAIR ACTIVES ──
  if (isAestheticMode) {
    // 100% COSMETIC / NON-RX HAIR ACTIVES
    hairActives.push(
      {
        id: 'procapil',
        name: 'Procapil® 5% (Biotinoyl Tripeptide-1 + Apigenina + Ác. Oleanólico)',
        nameEn: 'Procapil® 5% (Biotinoyl Tripeptide-1 + Apigenin + Oleanolic Acid)',
        group: 'anti_miniaturization_cosmetic',
        score: clampScore((hasAgaClinical ? 92 : 76) + (lv.aga !== null && lv.aga <= 0 ? 4 : 0)),
        blocked: isBlocked('procapil'),
        blockReason: null,
        evidenceSource: lv.aga !== null ? EVIDENCE_SOURCES.PATHWAY_SUPPORT : EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
        markers: lv.aga !== null ? formatMarkersSummary(resolvedTraits.androgenetic_alopecia) : 'Clinical Trichology Anamnesis',
        rationaleEs: 'Péptido biomimético + bioflavonoide cítrico + inhibidor botánico suave de 5α-reductasa. Ancla el folículo sin fármacos hormonales.',
        rationaleEn: 'Biomimetic peptide + citrus bioflavonoid + gentle botanical 5α-reductase modulator. Anchors follicle without hormonal drugs.',
      },
      {
        id: 'baicapil',
        name: 'Baicapil™ 3% (Scutellaria baicalensis + Germen de Soja y Trigo)',
        nameEn: 'Baicapil™ 3% (Scutellaria baicalensis + Soy & Wheat Sprouts)',
        group: 'anagen_activator_cosmetic',
        score: clampScore((hasHairConcern ? 88 : 72) + (isRisk(lv.antioxidant) ? 8 : 0)),
        blocked: isBlocked('baicapil'),
        blockReason: null,
        evidenceSource: isRisk(lv.antioxidant) ? EVIDENCE_SOURCES.GENOTYPE_DIRECT : EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
        markers: isRisk(lv.antioxidant) ? formatMarkersSummary(resolvedTraits.antioxidant_capacity) : 'Follicular Energy & Anagen Support',
        rationaleEs: 'Activa células madre foliculares, prolonga fase anágena y protege frente al estrés oxidativo (clave si CAT está alterado).',
        rationaleEn: 'Activates follicle stem cells, extends anagen phase, and shields from oxidative stress (key if CAT is impaired).',
      },
      {
        id: 'ghk_cu',
        name: 'Péptidos de Cobre (GHK-Cu 0.5–1%) / Redensyl® 3%',
        nameEn: 'Copper Tripeptide-1 (GHK-Cu 0.5–1%) / Redensyl® 3%',
        group: 'follicular_regeneration_cosmetic',
        score: clampScore(84 + (isRisk(lv.glycation) ? 8 : 0) + (isRisk(lv.photoaging) ? 4 : 0)),
        blocked: isBlocked('ghk_cu'),
        blockReason: null,
        evidenceSource: isRisk(lv.glycation) ? EVIDENCE_SOURCES.PATHWAY_SUPPORT : EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
        markers: isRisk(lv.glycation) ? formatMarkersSummary(resolvedTraits.glycation) : 'Extracellular Matrix & Bulb Remodeling',
        rationaleEs: 'Remodela la matriz dérmica papilar, contrarresta la rigidez por glicación (APOE) y favorece microvasculatura.',
        rationaleEn: 'Remodels dermal papilla ECM, counteracts APOE glycation stiffness, and supports microvasculature.',
      },
      {
        id: 'caffeine_arginine',
        name: 'Cafeína 1.5% + L-Arginina 1.5% + Ginkgo Biloba / Ginseng',
        nameEn: 'Caffeine 1.5% + L-Arginine 1.5% + Ginkgo Biloba / Ginseng',
        group: 'microcirculation_cosmetic',
        score: clampScore(hasHairConcern ? 82 : 68),
        blocked: isBlocked('caffeine'),
        blockReason: null,
        evidenceSource: EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
        markers: 'Microvascular & cAMP Stimulation (No ACE/NOS3 in 24G PDF)',
        rationaleEs: 'Estimulación cosmética de la microcirculación perifolicular e inhibición de fosfodiesterasa sin riesgo sistémico.',
        rationaleEn: 'Cosmetic perifollicular microcirculation & cAMP boost without systemic risk.',
      },
      {
        id: 'melatonin_cosmetic',
        name: 'Melatonina Tópica 0.1% + Niacinamida 3%',
        nameEn: 'Topical Melatonin 0.1% + Niacinamide 3%',
        group: 'antioxidant_barrier_scalp',
        score: clampScore(74 + (isRisk(lv.antioxidant) ? 18 : 0) + (isRisk(lv.psoriasis) ? 8 : 0)),
        blocked: isBlocked('melatonin'),
        blockReason: null,
        evidenceSource: isRisk(lv.antioxidant) || isRisk(lv.psoriasis) ? EVIDENCE_SOURCES.GENOTYPE_DIRECT : EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
        markers: formatMarkersSummary(resolvedTraits.antioxidant_capacity) || formatMarkersSummary(resolvedTraits.psoriasis) || 'Chronobiology & Scalp Barrier',
        rationaleEs: 'Potente depurador de radicales libres en cuero cabelludo (útil con déficit de catalasa CAT) y calma microinflamación.',
        rationaleEn: 'Potent scalp radical scavenger (ideal with CAT catalase deficit) and calms microinflammation.',
      },
      {
        id: 'zinc_panthenol',
        name: 'Zinc PCA / Acetato 0.5% + D-Pantenol 1% + Aceite de Lino (Omega-6)',
        nameEn: 'Zinc PCA / Acetate 0.5% + D-Panthenol 1% + Flaxseed Oil (Omega-6)',
        group: 'scalp_hygiene_cosmetic',
        score: clampScore(72 + (isRisk(lv.omega6) ? 22 : 0) + (isRisk(lv.psoriasis) ? 10 : 0)),
        blocked: isBlocked('zinc'),
        blockReason: null,
        evidenceSource: isRisk(lv.omega6) || isRisk(lv.psoriasis) ? EVIDENCE_SOURCES.GENOTYPE_DIRECT : EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
        markers: isRisk(lv.omega6) ? formatMarkersSummary(resolvedTraits.omega_6) : 'Scalp Barrier & Sebum Balance',
        rationaleEs: 'Restaura lípidos epidérmicos y regula sebo sin resecar (esencial en alteraciones FADS1/FADS2/ELOVL2 o predisposición psoriásica).',
        rationaleEn: 'Restores epidermal lipids and regulates sebum without stripping (essential for FADS1/FADS2/ELOVL2 or psoriasis risk).',
      }
    );
  } else {
    // MEDICAL RX MODE (Pharmacology + Compounding with strict safety & PGx transparency)
    const block5AR = isBlocked('finasteride', isPregnant || (isFemale && (mergedAnamnesis.age || 34) < 45 && mergedAnamnesis.hairLossType !== 'androgenetic'));
    const blockOralMinox = isBlocked('minoxidil', isPregnant);
    hairActives.push(
      {
        id: 'minoxidil_topical_oral',
        name: isFemale ? 'Minoxidil Tópico 2–5% / Oral 0.5–1.5 mg (Mujer)' : 'Minoxidil Tópico 5% / Oral 2.5–5 mg (Hombre)',
        nameEn: isFemale ? 'Minoxidil Topical 2–5% / Oral 0.5–1.5 mg (Female)' : 'Minoxidil Topical 5% / Oral 2.5–5 mg (Male)',
        group: 'vasodilator_rx',
        score: clampScore(hasHairConcern ? 86 : 45),
        blocked: blockOralMinox,
        blockReason: isPregnant ? (lang === 'es' ? 'Bloqueado: Embarazo/Lactancia' : 'Blocked: Pregnancy/Lactation') : null,
        evidenceSource: EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
        markers: lang === 'es' ? 'Indicación clínica (Sin SULT1A1/PTGES2 en PDF 24G)' : 'Clinical indication (No SULT1A1/PTGES2 in 24G PDF)',
        rationaleEs: 'Primera línea clínica en alopecia. Al no disponer de SULT1A1 en el PDF de 24Genetics, la vía tópica vs. oral se decide según tolerancia y adherencia.',
        rationaleEn: 'Clinical first-line therapy. Because SULT1A1 is absent from 24Genetics PDF, topical vs. oral route is guided by clinical tolerance.',
      },
      {
        id: 'dutasteride_rx',
        name: isFemale ? 'Dutasteride Tópico 0.05–0.25% (o Oral solo post-menopausia/anticoncepción)' : 'Dutasteride Tópico 0.25% / Oral 0.44–0.5 mg',
        nameEn: isFemale ? 'Topical Dutasteride 0.05–0.25% (Oral only with contraception/post-menopause)' : 'Dutasteride Topical 0.25% / Oral 0.44–0.5 mg',
        group: 'antiandrogen_rx',
        score: clampScore(hasAgaClinical ? 88 : 55),
        blocked: isBlocked('dutasteride', isPregnant),
        blockReason: isPregnant ? (lang === 'es' ? 'Contraindicación absoluta: Teratogenicidad' : 'Absolute contraindication: Pregnancy') : null,
        evidenceSource: lv.aga !== null ? EVIDENCE_SOURCES.PATHWAY_SUPPORT : EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
        markers: lv.aga !== null ? `${formatMarkersSummary(resolvedTraits.androgenetic_alopecia)} (Sin SRD5A1/2 en 24G)` : 'Clinical AGA indication (No SRD5A1/2 in 24G)',
        rationaleEs: 'Inhibidor dual 5αR I/II. En varones 24G aporta locus AR/EDA2R; la elección frente a Finasteride es clínica por ausencia de SRD5A1/2.',
        rationaleEn: 'Dual 5αR I/II inhibitor. 24G provides AR/EDA2R in males; choice vs. Finasteride is clinical due to absent SRD5A1/2.',
      },
      {
        id: 'alfatradiol_spiro_rx',
        name: '17-α-Estradiol 0.05% + Espironolactona Tópica 1% (en TrichoSol™)',
        nameEn: '17-α-Estradiol 0.05% + Topical Spironolactone 1% (in TrichoSol™)',
        group: 'antiandrogen_topical_rx',
        score: clampScore((isFemale && hasAgaClinical) ? 90 : hasAgaClinical ? 74 : 50),
        blocked: isBlocked('spironolactone', isPregnant),
        blockReason: isPregnant ? (lang === 'es' ? 'Bloqueado en embarazo' : 'Blocked in pregnancy') : null,
        evidenceSource: lv.aga !== null ? EVIDENCE_SOURCES.PATHWAY_SUPPORT : EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
        markers: lv.aga !== null ? formatMarkersSummary(resolvedTraits.androgenetic_alopecia) : 'Female/Topical Anti-Androgen Protocol',
        rationaleEs: 'Antagonismo local del receptor androgénico sin efectos sistémicos feminizantes (opción preferente en mujeres fuera de gestación).',
        rationaleEn: 'Local androgen receptor antagonism without systemic effects (preferred female topical antiandrogen outside pregnancy).',
      },
      {
        id: 'finasteride_rx',
        name: 'Finasteride Tópico 0.1–0.25% / Oral 1 mg',
        nameEn: 'Finasteride Topical 0.1–0.25% / Oral 1 mg',
        group: 'antiandrogen_rx',
        score: clampScore((!isFemale && hasAgaClinical) ? 84 : 48),
        blocked: block5AR,
        blockReason: block5AR ? (lang === 'es' ? 'Bloqueado por sexo/edad fértil o alergia' : 'Blocked by childbearing potential / allergy') : null,
        evidenceSource: lv.aga !== null ? EVIDENCE_SOURCES.PATHWAY_SUPPORT : EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
        markers: lv.aga !== null ? formatMarkersSummary(resolvedTraits.androgenetic_alopecia) : 'Clinical AGA indication',
        rationaleEs: 'Inhibidor selectivo 5α-reductasa tipo II indicado por clínica en varones.',
        rationaleEn: 'Selective type II 5α-reductase inhibitor guided by male clinical AGA profile.',
      },
      {
        id: 'cetirizine_prostaquinon_rx',
        name: 'Cetirizina HCl 1% / Prostaquinon™ 3% + IGrantine-F1™ 0.5%',
        nameEn: 'Cetirizine HCl 1% / Prostaquinon™ 3% + IGrantine-F1™ 0.5%',
        group: 'prostaglandin_rx',
        score: clampScore(hasHairConcern ? 78 : 55),
        blocked: isBlocked('cetirizine'),
        blockReason: null,
        evidenceSource: EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
        markers: lang === 'es' ? 'Soporte microinflamatorio (Sin GPR44 en 24G PDF)' : 'Micro-inflammatory support (No GPR44 in 24G PDF)',
        rationaleEs: 'Coadyuvante anti-PGD2 y peptídico en alopecia androgenética o inflamación perifolicular.',
        rationaleEn: 'Anti-PGD2 and peptide adjunct for micro-inflammatory follicle protection.',
      },
      {
        id: 'steroids_immunomod_rx',
        name: 'Clobetasol 0.05% / Triamcinolona / Tacrolimus 0.1%',
        nameEn: 'Clobetasol 0.05% / Triamcinolone / Tacrolimus 0.1%',
        group: 'antiinflammatory_rx',
        score: clampScore((hasAreataClinical || highImmuneRisk) ? 88 : 30),
        blocked: isBlocked('corticosteroids', !hasAreataClinical && !isHighRisk(lv.psoriasis)),
        blockReason: (!hasAreataClinical && !isHighRisk(lv.psoriasis))
          ? (lang === 'es' ? 'No indicado sin signos clínicos de areata o psoriasis activa' : 'Not indicated without clinical areata or active psoriasis')
          : null,
        evidenceSource: highImmuneRisk ? EVIDENCE_SOURCES.GENOTYPE_DIRECT : EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
        markers: formatMarkersSummary(resolvedTraits.alopecia_areata) || formatMarkersSummary(resolvedTraits.psoriasis) || 'IL2RA / IKZF4 / IL23R',
        rationaleEs: 'Activado solo ante clínica de Alopecia Areata o brote inflamatorio psoriásico en cuero cabelludo (24G evalúa IL2RA/IKZF4/IL23R).',
        rationaleEn: 'Activated only with clinical Alopecia Areata or active scalp psoriasis flare (24G evaluates IL2RA/IKZF4/IL23R).',
      }
    );
  }

  // ── B. SKIN & AESTHETIC DERMOCOSMETIC ACTIVES (HIGH DIFFERENTIATOR IN BOTH MODES) ──
  skinActives.push(
    {
      id: 'antiglycation_complex',
      name: 'L-Carnosina 1–2% + Coenzima Q10 + Niacinamida 4–5% + Ác. Alfa-Lipoico + Silibina',
      nameEn: 'L-Carnosine 1–2% + Coenzyme Q10 + Niacinamide 4–5% + Alpha-Lipoic Acid + Silybin',
      group: 'antiglycation_skin',
      score: clampScore(isRisk(lv.glycation) ? 96 : 64),
      blocked: isBlocked('niacinamide'),
      blockReason: null,
      evidenceSource: EVIDENCE_SOURCES.GENOTYPE_DIRECT,
      markers: formatMarkersSummary(resolvedTraits.glycation) || 'APOE',
      rationaleEs: isRisk(lv.glycation)
        ? 'PRIORIDAD GENÉTICA (APOE): Previene el entrecruzamiento rígido de fibras de colágeno y elastina por azúcares (AGEs).'
        : 'Mantenimiento preventivo antiglicación del colágeno dérmico.',
      rationaleEn: isRisk(lv.glycation)
        ? 'GENETIC PRIORITY (APOE): Prevents rigid AGE cross-linking of dermal collagen and elastin fibers.'
        : 'Preventive dermal collagen anti-glycation maintenance.',
    },
    {
      id: 'antioxidant_catalase_shield',
      name: 'Vitamina C (L-Ascórbico 15%) + Vitamina E 1–3% + Resveratrol 1% + EGCG (Té Verde)',
      nameEn: 'Vitamin C (L-Ascorbic 15%) + Vitamin E 1–3% + Resveratrol 1% + EGCG (Green Tea)',
      group: 'antioxidant_skin',
      score: clampScore(isHighRisk(lv.antioxidant) ? 98 : isRisk(lv.photoaging) ? 90 : 72),
      blocked: isBlocked('vitamin_c'),
      blockReason: null,
      evidenceSource: EVIDENCE_SOURCES.GENOTYPE_DIRECT,
      markers: formatMarkersSummary(resolvedTraits.antioxidant_capacity) || 'CAT (Catalasa)',
      rationaleEs: isHighRisk(lv.antioxidant)
        ? 'PRIORIDAD CRÍTICA (CAT TT): Capacidad antioxidante dérmica reducida; neutraliza radicales libres y frena degradación de colágeno.'
        : 'Escudo antioxidante diurno frente a estrés oxidativo ambiental y UV.',
      rationaleEn: isHighRisk(lv.antioxidant)
        ? 'CRITICAL PRIORITY (CAT TT): Reduced dermal antioxidant capacity; neutralizes ROS and protects collagen.'
        : 'Daytime antioxidant shield against UV and environmental oxidative stress.',
    },
    {
      id: 'photoaging_retinoid_cosmetic',
      name: isAestheticMode
        ? 'Retinol Encapsulado 0.3–0.5% / Bakuchiol 1% + Péptidos Pro-Colágeno'
        : 'Retinol 0.3–1% o Tretinoína 0.025–0.05% (si tolerancia) / Bakuchiol 1%',
      nameEn: isAestheticMode
        ? 'Encapsulated Retinol 0.3–0.5% / Bakuchiol 1% + Pro-Collagen Peptides'
        : 'Retinol 0.3–1% or Tretinoin 0.025–0.05% / Bakuchiol 1%',
      group: 'photoaging_renewal',
      score: clampScore(
        (isHighRisk(lv.photoaging) || isHighRisk(lv.facialAging)) ? 95 : isRisk(lv.crowsFeet) ? 84 : 68
      ),
      blocked: isBlocked('retinoids', isPregnant),
      blockReason: isPregnant ? (lang === 'es' ? 'Bloqueado: Embarazo/Lactancia (usar Bakuchiol)' : 'Blocked: Pregnancy/Lactation (use Bakuchiol)') : null,
      evidenceSource: (lv.photoaging !== null || lv.facialAging !== null) ? EVIDENCE_SOURCES.GENOTYPE_DIRECT : EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
      markers: [formatMarkersSummary(resolvedTraits.photoaging), formatMarkersSummary(resolvedTraits.facial_aging)].filter(Boolean).join(' · ') || 'FBXO40 / IRF4 / HERC2',
      rationaleEs: (isHighRisk(lv.photoaging) || isHighRisk(lv.facialAging))
        ? 'PRIORIDAD GENÉTICA (FBXO40 / IRF4): Estimula neocolagénesis y recambio epidérmico frente a fotoenvejecimiento acelerado.'
        : 'Renovación nocturna preventiva; ajustar concentración si existe piel reactiva.',
      rationaleEn: (isHighRisk(lv.photoaging) || isHighRisk(lv.facialAging))
        ? 'GENETIC PRIORITY (FBXO40 / IRF4): Stimulates neocollagenesis and epidermal turnover against accelerated photoaging.'
        : 'Preventive nocturnal renewal; titrate concentration for reactive skin.',
    },
    {
      id: 'brightening_melanin_control',
      name: 'Ác. Kójico 1–2% + Alfa-Arbutina 2% + Extracto de Regaliz + Ác. Tranexámico 3% + SPF 50+',
      nameEn: 'Kojic Acid 1–2% + Alpha-Arbutin 2% + Licorice Extract + Tranexamic Acid 3% + SPF 50+',
      group: 'pigmentation_skin',
      score: clampScore(
        (isHighRisk(lv.freckles) || isHighRisk(lv.photoaging)) ? 94 : isRisk(lv.sunSensitivity) ? 88 : 65
      ),
      blocked: isBlocked('kojic_acid'),
      blockReason: null,
      evidenceSource: EVIDENCE_SOURCES.GENOTYPE_DIRECT,
      markers: formatMarkersSummary(resolvedTraits.freckles) || formatMarkersSummary(resolvedTraits.photoaging) || 'MC1R / IRF4 / TYR / FBXO40',
      rationaleEs: (isHighRisk(lv.freckles) || isHighRisk(lv.photoaging))
        ? 'PRIORIDAD GENÉTICA (MC1R/IRF4/FBXO40): Inhibición cosmética multimodelo de tirosinasa y transferencia de melanosomas + fotoprotección estricta.'
        : 'Prevención pigmentaria y fotoprotección diaria UVA/UVB/HEV.',
      rationaleEn: (isHighRisk(lv.freckles) || isHighRisk(lv.photoaging))
        ? 'GENETIC PRIORITY (MC1R/IRF4/FBXO40): Multi-pathway tyrosinase & melanosome control + strict SPF 50+.'
        : 'Preventive pigmentary control and broad-spectrum UV/HEV protection.',
    },
    {
      id: 'barrier_omega_ceramides',
      name: 'Ceramidas NP/AP/EOP + Aceite de Borraja/Lino (Omega-6 GLA) + Ectoína + Vitamina K2/Mg PCA',
      nameEn: 'Ceramides NP/AP/EOP + Borage/Flaxseed Oil (Omega-6 GLA) + Ectoin + Vitamin K2/Mg PCA',
      group: 'barrier_immune_skin',
      score: clampScore(
        (isHighRisk(lv.psoriasis) || isHighRisk(lv.vitiligo) || isHighRisk(lv.omega6)) ? 96 : 70
      ),
      blocked: isBlocked('ceramides'),
      blockReason: null,
      evidenceSource: EVIDENCE_SOURCES.GENOTYPE_DIRECT,
      markers: [formatMarkersSummary(resolvedTraits.psoriasis), formatMarkersSummary(resolvedTraits.omega_6)].filter(Boolean).slice(0, 2).join(' · ') || 'IL23R / IFIH1 / FADS1',
      rationaleEs: (isHighRisk(lv.psoriasis) || isHighRisk(lv.vitiligo) || isHighRisk(lv.omega6))
        ? 'PRIORIDAD INMUNE-BARRERA (IL23R/IFIH1/FADS1): Refuerza función barrera, calma citoquinas epidérmicas y evita brotes reactivos.'
        : 'Soporte diario del manto hidrolipídico y gradiente de calcio epidérmico.',
      rationaleEn: (isHighRisk(lv.psoriasis) || isHighRisk(lv.vitiligo) || isHighRisk(lv.omega6))
        ? 'BARRIER-IMMUNE PRIORITY (IL23R/IFIH1/FADS1): Strengthens barrier, calms cytokines, prevents reactive flares.'
        : 'Daily lipid barrier & epidermal calcium gradient support.',
    },
    {
      id: 'microcirc_cellulite_body',
      name: 'Cafeína 3% + Escina + Centella Asiática (Madecasósido) + L-Carnitina Corporal',
      nameEn: 'Body Caffeine 3% + Escin + Centella Asiatica (Madecassoside) + L-Carnitine',
      group: 'body_contouring_skin',
      score: clampScore(isHighRisk(lv.cellulite) ? 92 : isRisk(lv.varicose) ? 80 : 50),
      blocked: isBlocked('body_caffeine', lv.cellulite === null && !isRisk(lv.varicose)),
      blockReason: (lv.cellulite === null && !isRisk(lv.varicose))
        ? (lang === 'es' ? 'Rasgo no incluido o sin predisposición en este perfil' : 'Trait omitted or average in this profile')
        : null,
      evidenceSource: lv.cellulite !== null ? EVIDENCE_SOURCES.GENOTYPE_DIRECT : EVIDENCE_SOURCES.CLINICAL_ANAMNESIS,
      markers: formatMarkersSummary(resolvedTraits.cellulite) || formatMarkersSummary(resolvedTraits.varicose_veins) || 'HIF1A / VEGFA',
      rationaleEs: isHighRisk(lv.cellulite)
        ? 'PRIORIDAD ESTÉTICA CORPORAL (HIF1A CC): Mejora drenaje microvascular, lipólisis local y fibrosis subcutánea.'
        : 'Soporte venotónico y drenante.',
      rationaleEn: isHighRisk(lv.cellulite)
        ? 'BODY AESTHETIC PRIORITY (HIF1A CC): Supports microvascular drainage, local lipolysis & septal remodeling.'
        : 'Venotonic & drainage support.',
    }
  );

  // ── C. NUTRICOSMETIC & MICRONUTRIENT ACTIVES (100% 24GENETICS GENOTYPE-DRIVEN) ──
  nutricosmeticActives.push(
    {
      id: 'iron_bisglycinate',
      name: 'Bisglicinato de Hierro 25–30 mg + Vitamina C 80 mg',
      nameEn: 'Iron Bisglycinate 25–30 mg + Vitamin C 80 mg',
      group: 'mineral_24g',
      score: clampScore(isRisk(lv.iron) ? 95 : 32),
      blocked: isBlocked('iron'),
      blockReason: null,
      evidenceSource: EVIDENCE_SOURCES.GENOTYPE_DIRECT,
      markers: formatMarkersSummary(resolvedTraits.iron) || 'TMPRSS6 / TF',
      rationaleEs: isRisk(lv.iron)
        ? 'PRIORIDAD GENÉTICA (TMPRSS6/TF): Predisposición a ferritina baja (causa mayor de efluvio). Confirmar ferritina sérica antes de suplementar.'
        : 'No prioritario por genética (TMPRSS6/TF favorables).',
      rationaleEn: isRisk(lv.iron)
        ? 'GENETIC PRIORITY (TMPRSS6/TF): Predisposed to low ferritin/iron. Confirm serum ferritin prior to dosing.'
        : 'Not genetically prioritized (favorable TMPRSS6/TF).',
    },
    {
      id: 'vitamin_b6_p5p',
      name: 'Vitamina B6 Activa (Piridoxal-5-Fosfato, P5P) 15–25 mg',
      nameEn: 'Active Vitamin B6 (Pyridoxal-5-Phosphate, P5P) 15–25 mg',
      group: 'vitamin_24g',
      score: clampScore(isHighRisk(lv.b6) ? 96 : isRisk(lv.b6) ? 84 : 40),
      blocked: isBlocked('vitamin_b6'),
      blockReason: null,
      evidenceSource: EVIDENCE_SOURCES.GENOTYPE_DIRECT,
      markers: formatMarkersSummary(resolvedTraits.vitamin_b6) || 'NBPF3',
      rationaleEs: isRisk(lv.b6)
        ? 'PRIORIDAD GENÉTICA (NBPF3 CC): Déficit genético de B6 circulante; cofactor clave para síntesis de queratina y cisteína capilar.'
        : 'Niveles genéticamente adecuados en NBPF3.',
      rationaleEn: isRisk(lv.b6)
        ? 'GENETIC PRIORITY (NBPF3 CC): Genetically reduced circulating B6; key cofactor for keratin & cysteine synthesis.'
        : 'Genetically adequate NBPF3 status.',
    },
    {
      id: 'omega6_gla_borage',
      name: 'Aceite de Borraja / Onagra (GLA Omega-6) 500–1000 mg',
      nameEn: 'Borage / Evening Primrose Oil (GLA Omega-6) 500–1000 mg',
      group: 'lipid_24g',
      score: clampScore(isHighRisk(lv.omega6) ? 95 : 52),
      blocked: isBlocked('omega6'),
      blockReason: null,
      evidenceSource: EVIDENCE_SOURCES.GENOTYPE_DIRECT,
      markers: formatMarkersSummary(resolvedTraits.omega_6) || 'FADS1 / FADS2 / ELOVL2 / PDXDC1',
      rationaleEs: isHighRisk(lv.omega6)
        ? 'PRIORIDAD GENÉTICA (FADS1/FADS2/ELOVL2): Alteración en desaturasas de ácidos grasos; mejora barrera cutánea, caspa y fragilidad capilar.'
        : 'Metabolismo de ácidos grasos Omega-6 dentro de la media poblacional.',
      rationaleEn: isHighRisk(lv.omega6)
        ? 'GENETIC PRIORITY (FADS1/FADS2/ELOVL2): Altered desaturase pathway; supports skin barrier & hair elasticity.'
        : 'Population-average Omega-6 desaturase pathway.',
    },
    {
      id: 'oral_antiglycation_antiox',
      name: 'Carnosina 250 mg + CoQ10 100 mg + Astaxantina 4 mg / Resveratrol 100 mg',
      nameEn: 'Carnosine 250 mg + CoQ10 100 mg + Astaxanthin 4 mg / Resveratrol 100 mg',
      group: 'nutricosmetic_24g',
      score: clampScore(58 + (isRisk(lv.glycation) ? 20 : 0) + (isHighRisk(lv.antioxidant) ? 20 : 0)),
      blocked: isBlocked('coq10'),
      blockReason: null,
      evidenceSource: EVIDENCE_SOURCES.GENOTYPE_DIRECT,
      markers: [formatMarkersSummary(resolvedTraits.glycation), formatMarkersSummary(resolvedTraits.antioxidant_capacity)].filter(Boolean).join(' · ') || 'APOE / CAT',
      rationaleEs: 'Nutricosmética celular dirigida a glicación (APOE) y defensa enzimática oxidativa (CAT).',
      rationaleEn: 'Cellular nutricosmetic targeting glycation (APOE) and oxidative enzymatic defense (CAT).',
    },
    {
      id: 'folate_b12_vitd_core',
      name: 'L-Metilfolato (B9) 400 mcg + Metilcobalamina (B12) 500 mcg + Vitamina D3 2000 UI',
      nameEn: 'L-Methylfolate (B9) 400 mcg + Methylcobalamin (B12) 500 mcg + Vitamin D3 2000 IU',
      group: 'vitamin_core_24g',
      score: clampScore(
        48
        + (isRisk(lv.b9) ? 25 : 0)
        + (isRisk(lv.b12) ? 25 : 0)
        + (isRisk(lv.vitD) ? 25 : 0)
      ),
      blocked: isBlocked('b_vitamins'),
      blockReason: null,
      evidenceSource: EVIDENCE_SOURCES.GENOTYPE_DIRECT,
      markers: [
        formatMarkersSummary(resolvedTraits.vitamin_b9),
        lv.b12 !== null ? formatMarkersSummary(resolvedTraits.vitamin_b12) : 'B12 N/A in male PDF',
        formatMarkersSummary(resolvedTraits.vitamin_d),
      ].filter(Boolean).join(' · '),
      rationaleEs: 'Base folicular de división celular (MTHFR, FUT2, GC). Ajustar dosis según analítica sérica.',
      rationaleEn: 'Follicular cell-division baseline (MTHFR, FUT2, GC). Titrate against serum labs.',
    },
    {
      id: 'zinc_magnesium_silicon',
      name: 'Zinc Picolinato 15 mg + Magnesio Bisglicinato 150 mg + Silicio Orgánico / L-Cistina 500 mg',
      nameEn: 'Zinc Picolinate 15 mg + Magnesium Bisglycinate 150 mg + Organic Silicon / L-Cystine 500 mg',
      group: 'structural_nutricosmetic',
      score: clampScore(68 + (isRisk(lv.zinc) ? 15 : 0) + (isRisk(lv.magnesium) ? 15 : 0)),
      blocked: isBlocked('zinc_oral'),
      blockReason: null,
      evidenceSource: (isRisk(lv.zinc) || isRisk(lv.magnesium)) ? EVIDENCE_SOURCES.GENOTYPE_DIRECT : EVIDENCE_SOURCES.PATHWAY_SUPPORT,
      markers: [formatMarkersSummary(resolvedTraits.zinc), formatMarkersSummary(resolvedTraits.magnesium)].filter(Boolean).join(' · ') || 'CA1 / MUC1',
      rationaleEs: 'Aporte estructural de azufre queratínico y cofactores minerales (CA1, MUC1).',
      rationaleEn: 'Keratin sulfur & mineral cofactor support (CA1, MUC1).',
    }
  );

  // Sort actives descending by score (non-blocked first)
  const sortActives = (arr) => [...arr].sort((a, b) => {
    if (a.blocked !== b.blocked) return a.blocked ? 1 : -1;
    return b.score - a.score;
  });

  const sortedHair = sortActives(hairActives);
  const sortedSkin = sortActives(skinActives);
  const sortedNutri = sortActives(nutricosmeticActives);

  // ───────────────────────────────────────────────────────────────────────────
  // BUILD IN-OFFICE AESTHETIC / CLINICAL PROCEDURES + SAFETY ALERTS (KOEBNER!)
  // ───────────────────────────────────────────────────────────────────────────
  const cabinProcedures = [];
  if (isHighRisk(lv.psoriasis) || isHighRisk(lv.vitiligo)) {
    cabinProcedures.push({
      id: 'koebner_safety_alert',
      status: 'caution',
      titleEs: 'ALERTA KOEBNER / REACTIVIDAD INMUNE (Psoriasis / Vitíligo Rojo)',
      titleEn: 'KOEBNER / IMMUNE REACTIVITY ALERT (High Psoriasis / Vitiligo Risk)',
      detailEs: 'Evitar peelings químicos agresivos, dermoabrasión profunda o láseres ablativos sin preparación barrera previa (riesgo de fenómeno de Koebner o discromía reactiva). Priorizar LED 633/830 nm, electroporación no traumática y activos calmantes.',
      detailEn: 'Avoid aggressive chemical peels, deep dermabrasion, or ablative lasers without barrier priming (Koebner & dyschromia risk). Favor 633/830 nm LED, gentle electroporation & calming actives.',
      markers: formatMarkersSummary(resolvedTraits.psoriasis) || formatMarkersSummary(resolvedTraits.vitiligo),
    });
  }
  cabinProcedures.push({
    id: 'led_photobiomodulation',
    status: 'recommended',
    titleEs: 'Fotobiomodulación LED (633 nm Rojo + 830 nm NIR) Capilar & Facial',
    titleEn: 'LED Photobiomodulation (633 nm Red + 830 nm NIR) Scalp & Face',
    detailEs: 'Segura en todos los genotipos (incluso con riesgo inmune o melanogénico). Estimula ATP mitocondrial folicular y síntesis de colágeno sin daño térmico.',
    detailEn: 'Safe across all genotypes (including immune or melanogenic risk). Boosts follicular ATP & dermal collagen without thermal injury.',
    markers: isRisk(lv.antioxidant) ? 'CAT / APOE Safe' : 'Universal ATP Biostimulation',
  });
  cabinProcedures.push({
    id: 'meso_microneedling_peptides',
    status: (isHighRisk(lv.psoriasis) || isHighRisk(lv.vitiligo)) ? 'caution' : 'recommended',
    titleEs: 'Microneedling Superficial (0.25–0.5 mm) / Electroporación con Péptidos GHK-Cu + Procapil® + Carnosina',
    titleEn: 'Superficial Microneedling (0.25–0.5 mm) / Electroporation with GHK-Cu + Procapil® + Carnosine',
    detailEs: (isHighRisk(lv.psoriasis) || isHighRisk(lv.vitiligo))
      ? 'Preferir electroporación / mesoterapia virtual sin punción mecánica debido al riesgo autoinmune (Psoriasis/Vitíligo).'
      : 'Potencia penetración transdérmica de factores de crecimiento cosméticos y péptidos antiglicación.',
    detailEn: (isHighRisk(lv.psoriasis) || isHighRisk(lv.vitiligo))
      ? 'Prefer needle-free electroporation over mechanical needling due to autoimmune Psoriasis/Vitiligo predisposition.'
      : 'Enhances transdermal delivery of cosmetic growth peptides & anti-glycation actives.',
    markers: isRisk(lv.glycation) ? 'APOE / FBXO40 Target' : 'Follicular & Dermal Delivery',
  });
  if (isHighRisk(lv.cellulite)) {
    cabinProcedures.push({
      id: 'body_rf_drainage',
      status: 'recommended',
      titleEs: isAestheticMode
        ? 'Protocolo Corporal Remodelante (Radiofrecuencia + Presoterapia / Drenaje Linfático Manual)'
        : 'Protocolo Corporal Remodelante (Radiofrecuencia + Drenaje Linfático / Carboxiterapia médica)',
      titleEn: isAestheticMode
        ? 'Body Contouring Protocol (Radiofrequency + Pressotherapy / Manual Lymphatic Drainage)'
        : 'Body Contouring Protocol (Radiofrequency + Lymphatic Drainage / Medical Carboxytherapy)',
      detailEs: 'Indicado por variante HIF1A CC (predisposición a hipoxia microvascular y fibrosis en celulitis). Sinergia con Cafeína 3% + Escina.',
      detailEn: 'Guided by HIF1A CC (microvascular hypoxia & septal fibrosis predisposition). Synergizes with topical Caffeine 3% + Escin.',
      markers: 'HIF1A (CC)',
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // BUILD PERSONALIZED FORMULAS (SECTION III EQUIVALENT)
  // ───────────────────────────────────────────────────────────────────────────
  const formulas = [];

  if (isAestheticMode) {
    // 1. Hair Cosmetic Serum
    formulas.push({
      id: 'cosmetic_scalp_serum',
      category: 'hair_topical',
      requiresPrescription: false,
      titleEs: 'Fórmula Capilar Cosmética 1 · Sérum Folicular Intensivo (Sin Fármacos)',
      titleEn: 'Cosmetic Hair Formula 1 · Intensive Follicular Serum (Drug-Free)',
      vehicle: 'Base Hidro-Glicólica Suave 0% Alcohol / 0% Propilenglicol · 100 mL',
      vehicleEn: 'Gentle Hydro-Glycolic Base 0% Alcohol / 0% Propylene Glycol · 100 mL',
      ingredients: [
        { name: 'Procapil® (Biotinoyl Tripeptide-1 + Apigenina + Ác. Oleanólico)', nameEn: 'Procapil® (Biotinoyl Tripeptide-1 + Apigenin + Oleanolic Acid)', strength: '5%' },
        { name: 'Baicapil™ (Scutellaria + Germen de Soja/Trigo)', nameEn: 'Baicapil™ (Scutellaria + Soy/Wheat Sprouts)', strength: '3%' },
        { name: 'GHK-Cu (Tripéptido de Cobre-1)', nameEn: 'GHK-Cu (Copper Tripeptide-1)', strength: '0.5%' },
        { name: 'Cafeína + L-Arginina', nameEn: 'Caffeine + L-Arginine', strength: '1.5% + 1.5%' },
        ...(isRisk(lv.antioxidant) || isRisk(lv.psoriasis)
          ? [{ name: 'Melatonina Cosmética + Niacinamida', nameEn: 'Cosmetic Melatonin + Niacinamide', strength: '0.1% + 3%' }]
          : [{ name: 'D-Pantenol (Provitamina B5)', nameEn: 'D-Panthenol (Provitamin B5)', strength: '1%' }]),
      ],
      posologyEs: 'Aplicar 1–2 mL cada noche sobre cuero cabelludo seco con masaje suave de 2 minutos. No aclarar hasta la mañana siguiente.',
      posologyEn: 'Apply 1–2 mL nightly onto dry scalp with 2-minute gentle massage. Leave overnight.',
    });

    // 2. Scalp Care & Microbiome Hygiene
    formulas.push({
      id: 'cosmetic_scalp_hygiene',
      category: 'scalp_hygiene',
      requiresPrescription: false,
      titleEs: 'Fórmula Capilar Cosmética 2 · Champú / Aceite Pre-Lavado Barrera',
      titleEn: 'Cosmetic Hair Formula 2 · Barrier Pre-Wash & Microbiome Shampoo',
      vehicle: 'Base Limpiadora Syndet Suave sin Sulfatos · 250 mL (+ Aceite Pre-Wash 30 mL)',
      vehicleEn: 'Sulfate-Free Gentle Syndet Cleanser · 250 mL (+ Pre-Wash Oil 30 mL)',
      ingredients: [
        { name: 'Zinc PCA / Acetato de Zinc', nameEn: 'Zinc PCA / Zinc Acetate', strength: '0.5%' },
        { name: 'D-Pantenol + Magnesio PCA', nameEn: 'D-Panthenol + Magnesium PCA', strength: '1% + 0.5%' },
        ...(isRisk(lv.omega6)
          ? [{ name: 'Aceite de Lino / Borraja rico en Omega-6 (GLA)', nameEn: 'Flaxseed / Borage Oil rich in Omega-6 (GLA)', strength: '3%' }]
          : [{ name: 'Tocoferol (Vitamina E Natural)', nameEn: 'Tocopherol (Natural Vitamin E)', strength: '2%' }]),
      ],
      posologyEs: 'Champú 3–4 veces/semana dejando actuar 2 minutos antes de aclarar. Aceite pre-lavado 1–2 veces/semana durante 15 min.',
      posologyEn: 'Use shampoo 3–4x/week, massage 2 min and rinse. Pre-wash oil 1–2x/week for 15 min.',
    });

    // 3. Skin Precision Dermocosmetic Protocol (AM + PM)
    const amSkinActives = [
      { name: 'Ácido L-Ascórbico (Vitamina C) + Tocoferol (Vit E)', nameEn: 'L-Ascorbic Acid (Vitamin C) + Tocopherol (Vit E)', strength: isHighRisk(lv.antioxidant) ? '15% + 1%' : '10% + 0.5%' },
      { name: 'Resveratrol + EGCG (Té Verde)', nameEn: 'Resveratrol + EGCG (Green Tea)', strength: isHighRisk(lv.antioxidant) ? '1% + 1%' : '0.5% + 0.5%' },
      { name: 'Niacinamida (Vitamina B3) + L-Carnosina', nameEn: 'Niacinamide (Vitamin B3) + L-Carnosine', strength: '4% + 1%' },
      ...(isHighRisk(lv.freckles) || isHighRisk(lv.photoaging)
        ? [{ name: 'Alfa-Arbutina + Ácido Tranexámico Cosmético', nameEn: 'Alpha-Arbutin + Cosmetic Tranexamic Acid', strength: '2% + 3%' }]
        : []),
    ];
    const pmSkinActives = [
      { name: 'L-Carnosina + Coenzima Q10 + Ác. Alfa-Lipoico', nameEn: 'L-Carnosine + Coenzyme Q10 + Alpha-Lipoic Acid', strength: '1.5% + 0.5% + 0.5%' },
      isPregnant || highImmuneRisk
        ? { name: 'Bakuchiol (Alternativa Retinol Piel Sensible/Embarazo)', nameEn: 'Bakuchiol (Sensitive-Skin / Pregnancy Retinol Alternative)', strength: '1%' }
        : { name: 'Retinol Encapsulado + Péptidos Pro-Colágeno', nameEn: 'Encapsulated Retinol + Pro-Collagen Peptides', strength: isHighRisk(lv.photoaging) ? '0.5% + 2%' : '0.3% + 2%' },
      { name: 'Ceramidas NP/AP/EOP + Ectoína + Vitamina K2', nameEn: 'Ceramides NP/AP/EOP + Ectoin + Vitamin K2', strength: '2% + 1% + 0.5%' },
      ...(isRisk(lv.omega6) ? [{ name: 'Aceite de Borraja (GLA Omega-6)', nameEn: 'Borage Oil (Omega-6 GLA)', strength: '2%' }] : []),
    ];

    formulas.push({
      id: 'cosmetic_skin_am_pm',
      category: 'skin_dermocosmetic',
      requiresPrescription: false,
      titleEs: 'Fórmula Dermocosmética Facial · Protocolo Dual AM (Escudo) + PM (Antiglicación/Renovación)',
      titleEn: 'Facial Dermocosmetic Formula · Dual AM (Shield) + PM (Anti-Glycation/Renewal)',
      vehicle: 'Sérum Emulsión Biomimética Airless (AM 30 mL + PM 30 mL) + Fotoprotector SPF 50+ UVA/HEV',
      vehicleEn: 'Airless Biomimetic Emulsion Serum (AM 30 mL + PM 30 mL) + Broad-Spectrum SPF 50+ UVA/HEV',
      ingredients: [
        ...amSkinActives.map((i) => ({ ...i, name: `[AM] ${i.name}`, nameEn: `[AM] ${i.nameEn}` })),
        ...pmSkinActives.map((i) => ({ ...i, name: `[PM] ${i.name}`, nameEn: `[PM] ${i.nameEn}` })),
      ],
      posologyEs: 'Mañana: aplicar Sérum AM sobre piel limpia seguido de SPF 50+. Noche: aplicar Crema/Sérum PM 3–7 noches/semana según tolerancia.',
      posologyEn: 'Morning: apply AM Serum on clean skin followed by SPF 50+. Night: apply PM Cream/Serum 3–7 nights/week as tolerated.',
    });

    // 4. Nutricosmetic Supplement Stack
    formulas.push({
      id: 'nutricosmetic_stack',
      category: 'nutricosmetic_oral',
      requiresPrescription: false,
      titleEs: 'Protocolo Nutricosmético Oral Personalizado (Complemento Alimenticio)',
      titleEn: 'Personalized Oral Nutricosmetic Stack (Dietary Supplement)',
      vehicle: 'Cápsulas Vegetales Gastrorresistentes · 90 días',
      vehicleEn: 'Plant-Based Delayed-Release Capsules · 90 days',
      ingredients: [
        ...(isRisk(lv.iron) ? [{ name: 'Bisglicinato de Hierro (previa ferritina) + Vit C', nameEn: 'Iron Bisglycinate (check serum ferritin first) + Vit C', strength: '25 mg + 80 mg' }] : []),
        ...(isRisk(lv.b6) ? [{ name: 'Piridoxal-5-Fosfato (Vitamina B6 Activa)', nameEn: 'Pyridoxal-5-Phosphate (Active Vitamin B6)', strength: '20 mg' }] : []),
        ...(isRisk(lv.omega6) ? [{ name: 'Aceite de Borraja / GLA (Omega-6)', nameEn: 'Borage Oil / GLA (Omega-6)', strength: '500 mg' }] : []),
        { name: 'L-Carnosina + Coenzima Q10 (Soporte Antiglicación APOE)', nameEn: 'L-Carnosine + Coenzyme Q10 (APOE Anti-Glycation Support)', strength: '250 mg + 100 mg' },
        { name: 'Zinc Picolinato + L-Cistina + Silicio Orgánico', nameEn: 'Zinc Picolinate + L-Cystine + Organic Silicon', strength: '15 mg + 500 mg + 10 mg' },
        { name: 'L-Metilfolato (B9) + Metilcobalamina (B12) + Vitamina D3', nameEn: 'L-Methylfolate (B9) + Methylcobalamin (B12) + Vitamin D3', strength: '400 mcg + 500 mcg + 2000 IU' },
      ],
      posologyEs: 'Tomar 2 cápsulas al día con la comida principal durante 3 meses (confirmar ferritina y vitamina D séricas al inicio).',
      posologyEn: 'Take 2 capsules daily with main meal for 3 months (verify baseline serum ferritin & vitamin D).',
    });
  } else {
    // MEDICAL RX MODE (TrichoTest-style Magistral Prescriptions + Skin Dermocosmetic)
    const oralRx = [];
    if (!isBlocked('dutasteride', isPregnant) && (hasAgaClinical || !isFemale)) {
      oralRx.push({ name: 'Dutasteride Oral (Indicación clínica)', nameEn: 'Oral Dutasteride (Clinical indication)', strength: '0.44 mg' });
    }
    if (isRisk(lv.iron)) oralRx.push({ name: 'Bisglicinato de Hierro (confirmar ferritina)', nameEn: 'Iron Bisglycinate (confirm serum ferritin)', strength: '28 mg' });
    if (isRisk(lv.b6)) oralRx.push({ name: 'Piridoxal-5-Fosfato (Vit B6)', nameEn: 'Pyridoxal-5-Phosphate (Vit B6)', strength: '20 mg' });
    oralRx.push({ name: 'Cianocobalamina / Metilcobalamina (Vit B12) + Zinc Picolinato', nameEn: 'Cyanocobalamin / Methylcobalamin (Vit B12) + Zinc Picolinate', strength: '1000 mcg + 15 mg' });

    formulas.push({
      id: 'rx_oral_formula',
      category: 'oral_rx',
      requiresPrescription: true,
      titleEs: 'Fórmula Magistral Oral Personalizada (Prescripción Médica)',
      titleEn: 'Personalized Oral Magistral Formula (Medical Rx)',
      vehicle: '90 Cápsulas · Tratamiento 3 meses',
      vehicleEn: '90 Capsules · 3-month course',
      ingredients: oralRx,
      posologyEs: '1 cápsula al día con alimentos. Revisión analítica y clínica a los 90 días.',
      posologyEn: '1 capsule daily with food. Clinical and lab follow-up at 90 days.',
    });

    formulas.push({
      id: 'rx_topical_scalp',
      category: 'topical_rx',
      requiresPrescription: true,
      titleEs: 'Fórmula Magistral Tópica Capilar en TrichoSol™ (0% Alcohol / Propilenglicol)',
      titleEn: 'Topical Scalp Magistral Formula in TrichoSol™ (0% Alcohol / PG)',
      vehicle: 'TrichoSol™ 100 mL (Frasco gotero ámbar)',
      vehicleEn: 'TrichoSol™ 100 mL (Amber dropper bottle)',
      ingredients: [
        ...(isPregnant ? [] : [{
          name: isFemale ? '17-α-Estradiol + Espironolactona' : 'Minoxidil + Dutasteride Tópico',
          nameEn: isFemale ? '17-α-Estradiol + Spironolactone' : 'Minoxidil + Topical Dutasteride',
          strength: isFemale ? '0.05% + 1%' : '4% + 0.25%',
        }]),
        ...(isFemale && !isPregnant ? [{ name: 'Minoxidil Base', nameEn: 'Minoxidil Base', strength: '3%' }] : []),
        { name: 'Procapil® / IGrantine-F1™ + Melatonina', nameEn: 'Procapil® / IGrantine-F1™ + Melatonin', strength: '3% + 0.1%' },
      ],
      posologyEs: 'Aplicar 1 mL cada noche sobre cuero cabelludo seco. Dejar actuar toda la noche.',
      posologyEn: 'Apply 1 mL nightly onto dry scalp. Leave overnight.',
    });

    formulas.push({
      id: 'rx_scalp_hygiene',
      category: 'scalp_hygiene',
      requiresPrescription: false,
      titleEs: 'Cuidado e Higiene Capilar · TrichoOil™ + TrichoWash™',
      titleEn: 'Scalp Care & Hygiene · TrichoOil™ + TrichoWash™',
      vehicle: 'TrichoOil™ 30 mL + TrichoWash™ 250 mL',
      vehicleEn: 'TrichoOil™ 30 mL + TrichoWash™ 250 mL',
      ingredients: [
        { name: 'Acetato de Zinc', nameEn: 'Zinc Acetate', strength: '0.5%' },
        { name: 'Vitamina E (Tocoferol) / GLA Omega-6', nameEn: 'Vitamin E (Tocopherol) / Omega-6 GLA', strength: isRisk(lv.omega6) ? '3% GLA' : '3% Vit E' },
        { name: 'D-Pantenol', nameEn: 'D-Panthenol', strength: '0.5%' },
      ],
      posologyEs: 'TrichoOil™ 1–2 veces/semana (10–15 min antes del lavado). TrichoWash™ 3–4 veces/semana masajeando 2 min.',
      posologyEn: 'TrichoOil™ 1–2x/week pre-wash. TrichoWash™ 3–4x/week massaging 2 min.',
    });

    formulas.push({
      id: 'rx_skin_protocol',
      category: 'skin_dermocosmetic',
      requiresPrescription: !isPregnant && isHighRisk(lv.photoaging),
      titleEs: 'Protocolo Dérmico Antiglicación, Antioxidante & Fotoprotección (Plus Skin 24G)',
      titleEn: 'Dermal Anti-Glycation, Antioxidant & Photoprotection Protocol (24G Skin Plus)',
      vehicle: 'Sérum AM Antioxidante + Crema PM Antiglicación/Renovadora (30 mL c/u)',
      vehicleEn: 'AM Antioxidant Serum + PM Anti-Glycation/Renewal Cream (30 mL each)',
      ingredients: [
        { name: 'L-Ascórbico 15% + Vitamina E 1% + Resveratrol 1%', nameEn: 'L-Ascorbic 15% + Vitamin E 1% + Resveratrol 1%', strength: 'AM Serum' },
        { name: 'L-Carnosina 1.5% + CoQ10 + Niacinamida 4%', nameEn: 'L-Carnosine 1.5% + CoQ10 + Niacinamide 4%', strength: 'AM / PM' },
        ...(isPregnant || highImmuneRisk
          ? [{ name: 'Bakuchiol 1% + Ceramidas + Ectoína', nameEn: 'Bakuchiol 1% + Ceramides + Ectoin', strength: 'PM Cream' }]
          : [{ name: isHighRisk(lv.photoaging) ? 'Tretinoína 0.025% / Retinol 0.5%' : 'Retinol Encapsulado 0.3%', nameEn: isHighRisk(lv.photoaging) ? 'Tretinoin 0.025% / Retinol 0.5%' : 'Encapsulated Retinol 0.3%', strength: 'PM Cream' }]),
      ],
      posologyEs: 'Mañana: Sérum antioxidante + SPF 50+. Noche: Crema renovadora/antiglicación según tolerancia.',
      posologyEn: 'Morning: Antioxidant serum + SPF 50+. Night: Renewal/anti-glycation cream as tolerated.',
    });
  }

  // Group all present traits from 24G PDF cleanly by category
  const presentTraitEntries = Object.entries(resolvedTraits).map(([key, val]) => {
    const meta = SKIN_HAIR_TRAIT_CATALOG[key] || { category: 'others', labelEs: key, labelEn: key, trichoOverlap: 'none', keyGenes: [] };
    return {
      key,
      category: meta.category,
      labelEs: meta.labelEs,
      labelEn: meta.labelEn,
      trichoOverlap: meta.trichoOverlap,
      level: val?.level ?? 0,
      verdict: val?.verdict || '',
      markers: Array.isArray(val?.markers) ? val.markers : [],
    };
  });

  const missingSexTraits = Object.entries(SKIN_HAIR_TRAIT_CATALOG)
    .filter(([k]) => !Object.prototype.hasOwnProperty.call(resolvedTraits, k))
    .map(([k, meta]) => ({ key: k, labelEs: meta.labelEs, labelEn: meta.labelEn, category: meta.category }));

  const redAlerts = presentTraitEntries.filter((t) => t.level <= -1);
  const greenStrengths = presentTraitEntries
    .filter((t) => t.level >= 1)
    .sort((a, b) => b.level - a.level);
  const domainScores = computeDomainScores(resolvedTraits);

  // Baseline lab checks recommended by 24G genotypes
  const baselineLabChecks = [];
  if (isRisk(lv.iron)) {
    baselineLabChecks.push({
      id: 'ferritin',
      labelEs: 'Ferritina y hierro sérico (antes de suplementar hierro — genotipo TMPRSS6/TF)',
      labelEn: 'Serum ferritin & iron panel (before iron supplementation — TMPRSS6/TF)',
    });
  }
  if (isRisk(lv.b6)) {
    baselineLabChecks.push({
      id: 'vit_b6',
      labelEs: 'Vitamina B6 plasmática / homocisteína (genotipo NBPF3 CC)',
      labelEn: 'Plasma Vitamin B6 / homocysteine (NBPF3 CC genotype)',
    });
  }
  if (isRisk(lv.omega6)) {
    baselineLabChecks.push({
      id: 'lipids_pufa',
      labelEs: 'Perfil lipídico y ácidos grasos Omega-6/Omega-3 (vía FADS1/FADS2/ELOVL2)',
      labelEn: 'Lipid panel & Omega-6/Omega-3 ratio (FADS1/FADS2/ELOVL2 pathway)',
    });
  }
  if (isRisk(lv.vitD) || isRisk(lv.b9) || isRisk(lv.b12)) {
    baselineLabChecks.push({
      id: 'vit_d_b9_b12',
      labelEs: '25-OH Vitamina D, Folato sérico y Vitamina B12',
      labelEn: '25-OH Vitamin D, Serum Folate & Vitamin B12',
    });
  }
  if (baselineLabChecks.length === 0) {
    baselineLabChecks.push({
      id: 'annual_baseline',
      labelEs: 'Analítica general de control (ferritina, Vitamina D y perfil lipídico anual)',
      labelEn: 'Routine annual baseline labs (ferritin, Vitamin D & lipid panel)',
    });
  }

  // 7-day Bathroom Mirror Weekly Routine
  const weeklyRoutine = [
    {
      slotEs: 'Mañana (L-D)',
      slotEn: 'Morning (Mon-Sun)',
      detailEs: 'Limpieza suave -> Sérum Antioxidante AM -> Fotoprotector SPF 50+ (reaplicar si sol directo).',
      detailEn: 'Gentle cleanse -> AM Antioxidant Serum -> Broad-spectrum SPF 50+.',
    },
    {
      slotEs: 'Noche Piel (L-D)',
      slotEn: 'Night Skin (Mon-Sun)',
      detailEs: isPregnant || highImmuneRisk
        ? 'Limpieza -> Crema Antiglicación + Bakuchiol 1% + Ceramidas (todas las noches).'
        : 'Limpieza -> Crema Antiglicación (L/X/V/D) alternando con Retinol/Renovador (M/J/S).',
      detailEn: isPregnant || highImmuneRisk
        ? 'Cleanse -> Anti-Glycation + Bakuchiol 1% + Ceramides Cream (nightly).'
        : 'Cleanse -> Anti-Glycation Cream (Mon/Wed/Fri/Sun) alternating with Retinol Renewal (Tue/Thu/Sat).',
    },
    {
      slotEs: 'Noche Cabello (L-D)',
      slotEn: 'Night Hair (Mon-Sun)',
      detailEs: isAestheticMode
        ? 'Aplicar 1-2 mL de Sérum Folicular (Procapil/Baicapil) sobre cuero cabelludo seco con masaje 2 min.'
        : 'Aplicar 1 mL de Loción Capilar pautada sobre cuero cabelludo seco antes de dormir.',
      detailEn: isAestheticMode
        ? 'Apply 1-2 mL Drug-Free Follicle Serum (Procapil/Baicapil) onto dry scalp, massage 2 min.'
        : 'Apply 1 mL prescribed Scalp Solution onto dry scalp before bedtime.',
    },
    {
      slotEs: 'Lavado (3-4x/sem)',
      slotEn: 'Wash (3-4x/wk)',
      detailEs: 'Champú Barrera (dejar 2 min). 1-2 veces/semana aplicar Aceite Pre-Lavado 15 min antes.',
      detailEn: 'Barrier Shampoo (leave 2 min). 1-2x/week apply Pre-Wash Oil 15 min prior.',
    },
    {
      slotEs: 'Oral (Con comida)',
      slotEn: 'Oral (With meal)',
      detailEs: 'Tomar cápsula/s del protocolo nutricosmético con la comida principal (revisión a los 90 días).',
      detailEn: 'Take personalized nutricosmetic capsule(s) with main meal (90-day review).',
    },
  ];

  // Plain-language 30-second action plan for patients & aesthetic staff
  const quickActionPlan = [
    {
      id: 'morning',
      titleEs: '1. Mañana · Proteger la piel',
      titleEn: '1. Morning · Protect your skin',
      summaryEs: isHighRisk(lv.antioxidant)
        ? 'Tu piel produce menos defensas antioxidantes naturales: usa sérum con Vitamina C + Vitamina E + Resveratrol cada mañana y protector solar SPF 50+.'
        : isHighRisk(lv.freckles) || isHighRisk(lv.photoaging)
          ? 'Tu piel tiene mayor tendencia a manchas o daño solar: aplica Vitamina C + antimanchas suave (Arbutina/Tranexámico) y SPF 50+ todos los días.'
          : 'Aplica un sérum antioxidante ligero (Vitamina C + Niacinamida) y protector solar diario SPF 50+.',
      summaryEn: isHighRisk(lv.antioxidant)
        ? 'Your skin has lower natural antioxidant defense: apply Vitamin C + Vitamin E + Resveratrol serum every morning plus broad-spectrum SPF 50+.'
        : isHighRisk(lv.freckles) || isHighRisk(lv.photoaging)
          ? 'Your skin is more prone to sun spots or UV aging: use Vitamin C + gentle brighteners (Arbutin/Tranexamic) and daily SPF 50+.'
          : 'Apply a light antioxidant serum (Vitamin C + Niacinamide) and daily SPF 50+.',
    },
    {
      id: 'night',
      titleEs: '2. Noche · Reparar colágeno',
      titleEn: '2. Night · Repair & firm',
      summaryEs: `${isRisk(lv.glycation) ? 'Prioridad antiglicación (evita que los azúcares endurezcan el colágeno): usa crema con Carnosina + CoQ10. ' : ''}${isPregnant || highImmuneRisk ? 'Como tu piel es sensible o reactiva, usa Bakuchiol (alternativa suave al retinol) + Ceramidas.' : 'Añade Retinol encapsulado por la noche para estimular colágeno nuevo.'}`,
      summaryEn: `${isRisk(lv.glycation) ? 'Anti-glycation priority (keeps sugar from stiffening skin collagen): use Carnosine + CoQ10 cream. ' : ''}${isPregnant || highImmuneRisk ? 'Because your skin is sensitive/reactive, choose Bakuchiol (gentle retinol alternative) + Ceramides.' : 'Add encapsulated Retinol at night to stimulate fresh collagen.'}`,
    },
    {
      id: 'hair',
      titleEs: '3. Cabello · Raíz y nutrición',
      titleEn: '3. Hair · Root & nutrition',
      summaryEs: isAestheticMode
        ? `Aplica sérum capilar sin fármacos (Procapil® + Baicapil™) por la noche y champú suave. ${isRisk(lv.iron) ? 'Tu perfil marca tendencia a hierro bajo: revisa ferritina en analítica.' : isRisk(lv.b6) ? 'Refuerza Vitamina B6 (clave para fabricar queratina) y Omega-6.' : 'Mantén aporte de Zinc y vitaminas del grupo B.'}`
        : `Sigue la loción capilar pautada por tu médico por la noche${isPregnant ? ' (evitando antiandrógenos y retinoides durante embarazo/lactancia)' : ''}. ${isRisk(lv.iron) ? 'Controla tu ferritina antes de suplementar hierro.' : isRisk(lv.b6) ? 'Prioriza Vitamina B6 activa y Omega-6.' : ''}`,
      summaryEn: isAestheticMode
        ? `Apply a drug-free follicle serum (Procapil® + Baicapil™) at night with a gentle shampoo. ${isRisk(lv.iron) ? 'Your DNA shows lower iron tendency: check serum ferritin.' : isRisk(lv.b6) ? 'Prioritize Vitamin B6 (for keratin) and Omega-6.' : 'Maintain Zinc and B-vitamin support.'}`
        : `Use your physician-prescribed scalp formula at night${isPregnant ? ' (antiandrogens & retinoids blocked during pregnancy/lactation)' : ''}. ${isRisk(lv.iron) ? 'Confirm serum ferritin before iron dosing.' : isRisk(lv.b6) ? 'Prioritize active Vitamin B6 & Omega-6.' : ''}`,
    },
    {
      id: 'clinic_avoid',
      titleEs: '4. En Cabina · Qué hacer y qué evitar',
      titleEn: '4. In-Clinic · Do & Avoid',
      summaryEs: isHighRisk(lv.psoriasis) || isHighRisk(lv.vitiligo)
        ? 'RECOMENDADO: Luz LED (roja/infrarroja) y electroporación suave con péptidos. EVITAR: Peelings químicos fuertes, dermoabrasión o láser ablativo (riesgo de irritar piel reactiva).'
        : `RECOMENDADO: Luz LED, mesoterapia/microneedling suave con péptidos${isHighRisk(lv.cellulite) ? ' y radiofrecuencia o drenaje corporal' : ''}. EVITAR: Exposición solar sin SPF 50+.`,
      summaryEn: isHighRisk(lv.psoriasis) || isHighRisk(lv.vitiligo)
        ? 'RECOMMENDED: Red/NIR LED therapy and gentle needle-free electroporation. AVOID: Harsh chemical peels, deep dermabrasion, or ablative lasers (reactive skin risk).'
        : `RECOMMENDED: LED therapy and gentle peptide microneedling/electroporation${isHighRisk(lv.cellulite) ? ' plus body RF/drainage' : ''}. AVOID: Unprotected UV exposure.`,
    },
  ];

  return {
    engineVersion: '24G-SKIN-HAIR-1.1',
    practiceMode: isAestheticMode ? PRACTICE_MODES.AESTHETIC_CLINIC : PRACTICE_MODES.MEDICAL_RX,
    patient: {
      name: resolvedName,
      sampleId: resolvedSampleId,
      gender: resolvedGender,
      clinicName: clinicName || (isAestheticMode ? 'Aesthetic & Longevity Clinic' : 'Clinical Trichology & Dermatology'),
      specialistName: specialistName || (isAestheticMode ? 'Aesthetic Director' : 'Prescribing Physician'),
      analysisDate: new Date().toISOString().slice(0, 10),
    },
    anamnesis: mergedAnamnesis,
    domainScores,
    quickActionPlan,
    summaryStats: {
      totalTraitsEvaluated: presentTraitEntries.length,
      highRiskCount: presentTraitEntries.filter((t) => t.level <= -2).length,
      moderateRiskCount: presentTraitEntries.filter((t) => t.level === -1).length,
      favorableCount: presentTraitEntries.filter((t) => t.level >= 1).length,
      omittedTraitsCount: missingSexTraits.length,
    },
    redAlerts,
    greenStrengths,
    baselineLabChecks,
    weeklyRoutine,
    presentTraits: presentTraitEntries,
    omittedTraits: missingSexTraits,
    recommendations: {
      hair: sortedHair,
      skin: sortedSkin,
      nutricosmetics: sortedNutri,
    },
    cabinProcedures,
    formulas,
    pgxGapDisclosure: TRICHOTEST_PGX_GAPS_IN_24G_PDF,
    references: [
      '1. 24Genetics Skin & Hair GWAS References: PubMed 31677348 (APOE Glycation), 23223146 (FBXO40 Photoaging), 27133870 (IRF4/HERC2 Facial Aging), PMC4352505 (CAT Antioxidant).',
      '2. 24Genetics Hair & Immune Loci: PubMed 22693459 (AR/EDA2R/HEPH/MAPT Androgenetic Alopecia), 20596022 (IL2RA/IKZF4 Alopecia Areata), 25903422 (Psoriasis), 22561518 (Vitiligo).',
      '3. 24Genetics Micronutrients: PMC2667971 (NBPF3 B6), PubMed 17115185 (MTHFR B9), 18776911 (FUT2 B12), PMC3605792 (SLC23A1 Vit C), PMC5839608 (TMPRSS6/TF Iron), PubMed 24823311 (FADS1/2 Omega-6).',
      '4. Trichology & Dermocosmetic Actives: Rossi et al. (2020) 17-α-Estradiol; Shanshanwal et al. (2017) Dutasteride vs Finasteride; Fischer et al. (2004) Topical Melatonin; Almohanna et al. (2019) Vitamins/Minerals in Hair Loss.',
    ],
  };
}
