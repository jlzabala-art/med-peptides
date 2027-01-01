import {
  Sparkles,
  Award,
  Zap,
  ShieldCheck,
  Microscope,
  Droplets,
  HeartPulse,
  FlaskConical,
  Dna,
  FileText,
} from '@/lib/icons';

// Brand configurations with clinical metadata and 4 KPIs (Regla Golden #22)
export const BRAND_CONFIGS = {
  colway: {
    name: 'Colway',
    title: 'Colway® Bioactive Native Collagen',
    tagline: 'Bioactive Freshwater Tropocollagen, Cellular Dermocosmetics & Trichology',
    badge: 'Clinical Nutriceuticals, Dermocosmetics & Trichology Desk',
    badgeColor: '#0d9488',
    subtitle: 'Polish pioneer in biologically active native freshwater fish tropocollagen (triple-helix preserved), cellular oral nutriceuticals, advanced diamond cosmeceuticals, and medical follicular trichology.',
    heroImage: '/images/products/colway/colway-dermatology-clinic-hero-v2.jpg',
    accentColor: '#0d9488',
    kpis: [
      { label: 'Active Tropocollagen', value: 'Triple Helix', sub: 'Sublimation Freeze-Dried Active Form', icon: Sparkles, color: '#0d9488' },
      { label: 'Diamond Peptides', value: 'VEP-Carrier', sub: 'Cellular Neocollagenesis & Remodeling', icon: Award, color: '#2563eb' },
      { label: 'Scalp Trichology', value: 'Baicapil™ 2%', sub: 'Follicular Anchorage & Diosmin', icon: Zap, color: '#d97706' },
      { label: 'Regulatory Compliance', value: 'EU Reg. & GMP', sub: 'CPNP Registered & Dermatologically Tested', icon: ShieldCheck, color: '#16a34a' }
    ],
    categories: [
      { id: 'all', label: 'All Formulations' },
      { id: 'epigenetic', label: 'Epigenetic & Blue Diamond' },
      { id: 'native-dermal', label: 'Native Dermal & Barrier' },
      { id: 'trichology', label: 'Trichology & Scalp System' },
      { id: 'nutricosmetics', label: 'Inside-Out Nutricosmetics' },
      { id: 'bundles', label: 'Clinical Protocol Bundles' }
    ]
  },
  bloodo: {
    name: 'Bloodo™ Diagnostics',
    title: 'Bloodo™ Capillary Blood Diagnostics & CE-IVDR Test Kits',
    titleEs: 'Bloodo™ Diagnóstico Capilar en Sangre y Kits CE-IVDR',
    badge: 'CE-IVDR Certified Laboratory Diagnostics',
    badgeEs: 'Diagnóstico de Laboratorio Certificado CE-IVDR',
    badgeColor: '#dc2626',
    subtitle: 'Precision Dried Blood Spot (DBS) tests analyzing intracellular cellular bioenergetics, diurnal endocrine rhythms, and 90-day metabolic glycation with ISO 15189 European laboratory validation.',
    subtitleEs: 'Tests capilares de gota de sangre seca (DBS) de alta precisión para bioenergética celular intracelular, ritmos endocrinos diurnos y glicación metabólica a 90 días con validación europea ISO 15189.',
    heroImage: '/images/products/bloodo/nad.jpg',
    accentColor: '#e11d48',
    kpis: [
      { label: 'Accredited Biomarkers', value: '6 CE-IVDR Panels', sub: 'NAD+, Testosterone, Cortisol, HbA1c', icon: Microscope, color: '#e11d48' },
      { label: 'Laboratory Quality', value: 'ISO 15189', sub: 'European Reference Diagnostic Lab', icon: Award, color: '#0284c7' },
      { label: 'Sample Technology', value: 'Capillary DBS', sub: '100% Painless Finger-Prick Collection', icon: Droplets, color: '#d97706' },
      { label: 'Result Turnaround', value: '48 – 72 Hours', sub: 'Direct Quantitative Portal Delivery', icon: HeartPulse, color: '#16a34a' }
    ],
    kpisEs: [
      { label: 'Biomarcadores Acreditados', value: '6 Paneles CE-IVDR', sub: 'NAD+, Testosterona, Cortisol, HbA1c', icon: Microscope, color: '#e11d48' },
      { label: 'Calidad de Laboratorio', value: 'ISO 15189', sub: 'Laboratorio Europeo de Referencia', icon: Award, color: '#0284c7' },
      { label: 'Tecnología de Muestra', value: 'Capilar DBS', sub: 'Toma 100% Indolora en Yema del Dedo', icon: Droplets, color: '#d97706' },
      { label: 'Plazo de Resultados', value: '48 – 72 Horas', sub: 'Informe Cuantitativo Directo en Portal', icon: HeartPulse, color: '#16a34a' }
    ],
    categories: [
      { id: 'all', label: 'All Tests (6)' },
      { id: 'nad', label: 'Bioenergetics (NAD+)' },
      { id: 'cortisol', label: 'Endocrine & Cortisol CAR' },
      { id: 'testosterone', label: 'Androgens & Testosterone+' },
      { id: 'hba1c', label: 'Glycation & HbA1c' },
      { id: 'omega', label: 'Lipidomics & Omega-3' },
      { id: 'vitamin-d', label: 'Micronutrients & Vit D3' }
    ],
    categoriesEs: [
      { id: 'all', label: 'Todos los Tests (6)' },
      { id: 'nad', label: 'Bioenergética (NAD+)' },
      { id: 'cortisol', label: 'Endocrino y Cortisol CAR' },
      { id: 'testosterone', label: 'Andrógenos y Testosterona+' },
      { id: 'hba1c', label: 'Glicación y HbA1c' },
      { id: 'omega', label: 'Lipidómica y Omega-3' },
      { id: 'vitamin-d', label: 'Micronutrientes y Vit D3' }
    ]
  },
  ultraperson: {
    name: 'UltraPerson™ Personalization',
    title: 'UltraPerson™ Personalization Protocols & Clinical Supplements',
    badge: 'Atlas Precision Clinical Formulations',
    badgeColor: '#7c3aed',
    subtitle: 'Medical-grade targeted nutritional cofactors engineered for direct synergy with precision peptide protocols, mitochondrial rejuvenation, and sustained daily physiological resilience.',
    heroImage: '/assets/vials/eterna-longevity.png',
    accentColor: '#7c3aed',
    kpis: [
      { label: 'Targeted Protocols', value: '6 Formulations', sub: 'Synergistic with Peptide Therapies', icon: FlaskConical, color: '#7c3aed' },
      { label: 'Capsule Technology', value: 'Vegan HPMC', sub: 'Acid-Resistant Delayed Release', icon: ShieldCheck, color: '#0284c7' },
      { label: 'Clean Standard', value: '0% Allergens', sub: 'Non-GMO, Gluten-Free, 100% Vegan', icon: Award, color: '#16a34a' },
      { label: 'AAA Protocol', value: '3-Month Formulations', sub: 'Standardized 500 mg Active Actives/Day', icon: Zap, color: '#ea580c' }
    ],
    categories: [
      { id: 'all', label: 'All Formulations' },
      { id: 'energy', label: 'Energy & Metabolic' },
      { id: 'cognitive', label: 'Cognitive & Clarity' },
      { id: 'stress', label: 'Stress & Cortisol' },
      { id: 'sleep', label: 'Sleep & Circadian' },
      { id: 'longevity', label: 'Longevity & Cellular' }
    ]
  },
  eterna: {
    name: 'ETERNA® Diagnostics',
    title: 'ETERNA® Longevity Ecosystem • DNA, Biological Age, Blood Panels, Microbiota & Smart Rings',
    tagline: 'Informational wellness & longevity multi-omics (18+ · GDPR pseudonymized · Startquake, S.L., Spain)',
    badge: 'EU Wellness Multi-Omics Platform',
    badgeColor: '#0284c7',
    subtitle: 'Integrated longevity ecosystem developed by Startquake, S.L. (Spain): saliva DNA genotyping (GEN age, ~700k variants), blood proteomics biological age (ProAge™), AgeScan 35/48 blood panels (Unilabs / Lab Dra. Marín), species-level gut microbiota, smart rings, and a white-label B2B dashboard.',
    heroImage: '/images/products/eterna/eterna-kit-box.webp',
    accentColor: '#0284c7',
    kpis: [
      { label: 'DNA Genotyping', value: '~700k Variants', sub: 'GEN age Saliva · .TXT Raw Export', icon: Dna, color: '#7c3aed' },
      { label: 'Blood & Microbiota', value: '35 / 48 Markers', sub: 'AgeScan + Gut Species Sequencing', icon: Droplets, color: '#0284c7' },
      { label: 'Lab Partners (EU)', value: 'Eurofins / Unilabs', sub: 'Spain · Pseudonymized GDPR Flow', icon: Award, color: '#16a34a' },
      { label: 'B2B Platform Beta', value: 'Free till Jan 2027', sub: 'White-label App & Morning Alerts', icon: HeartPulse, color: '#e11d48' }
    ],
    categories: [
      { id: 'all', label: 'All ETERNA Products' },
      { id: 'genomics', label: 'DNA & Exome (GEN age)' },
      { id: 'proteomics', label: 'Biological Age (Proteomics)' },
      { id: 'blood', label: 'Blood Panels (AgeScan 35 / 48)' },
      { id: 'microbiota', label: 'Gut Microbiota' },
      { id: 'wearable', label: 'Smart Rings' },
      { id: 'platform', label: 'B2B Platform & 360' }
    ]
  },
  teletest: {
    name: 'TeleTest Analytika®',
    title: 'TeleTest Analytika® Clinical Genomics & Laboratory Diagnostics',
    badge: 'ISO 17025 European Reference Laboratory',
    badgeColor: '#0284c7',
    subtitle: 'European reference clinical laboratory authorized by Generalitat de Catalunya (E08750211) & ISO 17025 accredited. High-precision HLA immunogenetics, autoimmune celiac predisposition, and ICP-MS/MS hair tissue mineral & heavy metals toxicology.',
    heroImage: '/images/products/teletest/hla-autoinmunidad.svg',
    accentColor: '#0284c7',
    kpis: [
      { label: 'Laboratory Quality', value: 'ISO 17025', sub: 'Generalitat de Catalunya E08750211', icon: Award, color: '#16a34a' },
      { label: 'Analytical Method', value: 'ICP-MS/MS & qPCR', sub: 'High-Resolution Mass Spectrometry', icon: Microscope, color: '#0284c7' },
      { label: 'Diagnostic Scope', value: '36+ Elements & HLA', sub: 'Hair Toxicology & Immunogenetics', icon: Dna, color: '#d97706' },
      { label: 'Digital Reports', value: 'FNMT Signed', sub: 'Digital Validation 5-7 Workdays', icon: ShieldCheck, color: '#7c3aed' }
    ],
    categories: [
      { id: 'all', label: 'All Diagnostic Panels (5)' },
      { id: 'genomics', label: 'Genomics & Autoimmunity (HLA)' },
      { id: 'toxicology', label: 'Hair Mineral Analysis (HTMA)' },
      { id: 'metabolic', label: 'Omega Fatty Acids & Inflammatory Balance' },
      { id: 'detox', label: 'Pharmacogenetics & Metabolizer Detox' }
    ]
  },
  peptides: {
    name: 'Clinical Peptides',
    title: 'Clinical Peptide Portfolio',
    tagline: '',
    badge: 'EU Certified Lyophilization Hub',
    badgeColor: '#003666',
    subtitle: 'Verified monograph collection of lyophilized clinical peptides (≥99.0% HPLC purity, certified mass spectrometry, endotoxin-tested < 0.05 EU/mg) in sealed 10R borosilicate vials.',
    heroImage: '/images/og-peptides.png',
    accentColor: '#003666',
    kpis: [
      { label: 'Analytical Purity', value: '≥99.0% HPLC', sub: 'Certified Lot Analysis & Mass Spec', icon: ShieldCheck, color: '#16a34a' },
      { label: 'Sourcing Hub', value: 'EU Certified Lab', sub: 'Verified Lyophilization Logistics', icon: Award, color: '#003666' },
      { label: 'Form Factor', value: '10R Borosilicate', sub: 'Sealed Lyophilized Cake with Septum', icon: FlaskConical, color: '#2563eb' },
      { label: 'Monograph Specs', value: 'Full COA Included', sub: 'Sequence, MW & Net Peptide Content', icon: FileText, color: '#7c3aed' }
    ],
    categories: [
      { id: 'recovery-repair', label: 'Recovery & Tissue Repair' },
      { id: 'metabolic', label: 'Metabolic & GLP-1/GIP' },
      { id: 'longevity', label: 'Longevity & Cellular' },
      { id: 'cognitive', label: 'Neuro & Cognitive' },
      { id: 'hormonal', label: 'Hormonal & GH Axis' }
    ]
  },
  'hair-treatments': {
    name: 'Hair Treatments & Clinical Trichology',
    title: 'Hair Treatments & Clinical Trichology • TrichoTest™, Peptides & Colway®',
    tagline: '6 TrichoTest™ Compounded Formulations • Hair Peptides (GHK-Cu / TB-500) • 2 Colway® Hair Care Products',
    badge: 'Integrated Clinical Trichology & Follicular Compounding',
    badgeColor: '#0d9488',
    subtitle: 'Focused clinical trichology portfolio structured into 3 specialized sections: (1) 6 TrichoTest™-guided magistral formulations in TrichoSol™, TrichoFoam™ & TrichoOil™; (2) Lyophilized follicular regeneration peptides (GHK-Cu & TB-500); and (3) Colway® Baicapil™ Strengthening Shampoo & Conditioner.',
    heroImage: '/images/products/colway/colway-trichology-banner.jpg',
    accentColor: '#0d9488',
    isAreaCollection: true,
    kpis: [
      { label: 'TrichoTest™ Formulas', value: '6 Formulas', sub: 'TrichoSol™, TrichoFoam™ & TrichoOil™', icon: Dna, color: '#0d9488' },
      { label: 'Follicular Peptides', value: 'GHK-Cu / TB-500', sub: 'HPLC ≥99.0% Lyophilized Vials', icon: Sparkles, color: '#7c3aed' },
      { label: 'Colway® Hair System', value: '2 Topicals', sub: 'Baicapil™ 2% Shampoo & Conditioner', icon: Zap, color: '#2563eb' },
      { label: 'B2B Cost-Plus Tier', value: '+20% / +30%', sub: 'Wholeseller (+20%) & Clinic (+30%) on Cost', icon: ShieldCheck, color: '#16a34a' }
    ],
    categories: [
      { id: 'trichotest-compounding', label: '1. TrichoTest™ Compounding (6)' },
      { id: 'peptides', label: '2. Hair Peptides (GHK-Cu / TB-500)' },
      { id: 'colway-hair', label: '3. Colway® Hair Care (2)' }
    ]
  },
  'weight-loss': {
    name: 'Weight Management & Metabolic Health',
    title: 'Weight Management & Metabolic Health • Incretin Agonists & Fagron NutriGen™',
    tagline: 'Dual/Triple GLP-1/GIP Incretins, Lipolytics & Fagron NutriGen™ Oral Capsules',
    badge: 'Clinical Incretin Agonists & Fagron NutriGen™',
    badgeColor: '#16a34a',
    subtitle: 'Comprehensive medical weight management ecosystem integrating dual/triple incretin mimetics (Tirzepatide, Semaglutide, Retatrutide, AOD-9604, Tesofensine), Fagron Genomics NutriGen™ compounded oral vegan capsules (Dihydroberberine, EGCG, Capsimax, 5-HTP, Inositol), and CE-IVDR glycation telemetry (Bloodo™ HbA1c).',
    heroImage: '/images/products/compounding/nutrigen-capsule-bottle.svg',
    accentColor: '#16a34a',
    isAreaCollection: true,
    kpis: [
      { label: 'Weight Reduction', value: 'Up to −20.9%', sub: 'SURMOUNT-1 Phase 3 Tirzepatide (72w)', icon: Zap, color: '#16a34a' },
      { label: 'NutriGen™ Precision', value: '384 SNPs', sub: 'Targeted TCF7L2, FTO, ADRB2 & PPARG', icon: Dna, color: '#7c3aed' },
      { label: 'Visceral Fat Loss', value: '−18% to −24%', sub: 'Selective VAT Reduction via Incretins & AOD', icon: Sparkles, color: '#2563eb' },
      { label: 'Glycation Control', value: 'HbA1c & CE-IVDR', sub: '90-Day Integrated Insulin Sensitivity', icon: ShieldCheck, color: '#0d9488' }
    ],
    categories: [
      { id: 'all', label: 'All Formulations & Tests' },
      { id: 'dual-incretins', label: 'Incretin Peptides (Tirzepatide / Retatrutide / Semaglutide)' },
      { id: 'nutrigen-capsules', label: 'NutriGen™ Compounded Formulations (Oral Vegan Capsules)' },
      { id: 'lipolytic', label: 'Visceral Lipolysis & Exercise Mimetics (AOD-9604 / MOTS-c)' },
      { id: 'metabolic-diagnostics', label: 'Metabolic Diagnostics & DNA (Bloodo™ HbA1c & NutriGen™)' }
    ]
  },
  'tissue-repair': {
    name: 'Tissue Repair & Rapid Recovery',
    title: 'Tissue Repair & Rapid Recovery • Musculoskeletal & Dermal Regeneration',
    tagline: 'Angiogenesis Peptides, Tendon-Bone Healing & Native Tropocollagen',
    badge: 'Cellular Reconstruction & Musculoskeletal Desk',
    badgeColor: '#2563eb',
    subtitle: 'Accelerated regenerative recovery combining microvascular angiogenesis peptides (BPC-157, TB-500, KPV), native freshwater fish tropocollagen matrix (Colway®), and musculoskeletal mineral balancing.',
    heroImage: '/images/og-protocols.png',
    accentColor: '#2563eb',
    isAreaCollection: true,
    kpis: [
      { label: 'Collagen Synthesis', value: '3x Type I/III', sub: 'Organized Extracellular Matrix Remodeling', icon: Sparkles, color: '#2563eb' },
      { label: 'Microvascular Growth', value: 'VEGF / VEGFR2', sub: 'Early Revascularization of Ischemic Tissue', icon: Zap, color: '#16a34a' },
      { label: 'Analytical Standard', value: 'HPLC ≥99.0%', sub: 'Certified Mass Spectrometry & Low Endotoxin', icon: ShieldCheck, color: '#003666' },
      { label: 'Tissue Sparing', value: 'Anti-Fibrotic', sub: 'Prevents Disorganized Scarring & Adhesions', icon: Award, color: '#7c3aed' }
    ],
    categories: [
      { id: 'all', label: 'All Repair Formulations' },
      { id: 'peptides', label: 'Regenerative Peptides (BPC-157 / TB-500)' },
      { id: 'collagen', label: 'Tropocollagen & Dermal Matrix (Colway®)' },
      { id: 'oral-matrix', label: 'Systemic Matrix Repair (Colvita)' }
    ]
  },
  'longevity-cellular': {
    name: 'Cellular Longevity & Epigenetics',
    title: 'Cellular Longevity & Telomeres • Biological Age Reversal & Multi-Omics',
    tagline: 'Telomerase Activation, Mitochondrial Biogenesis & Senolytic Clearance',
    badge: 'Biogerontology & Multi-Omics Architecture',
    badgeColor: '#0369a1',
    subtitle: 'Precision biogerontology platform combining telomerase-activating peptides (Epithalon), mitochondrial hormetins (MOTS-c), targeted senolytics (FOXO4-DRI), ETERNA® 700k Multi-Omics, and Bloodo™ intracellular NAD+ telemetry.',
    heroImage: '/images/products/eterna/eterna-kit-box.webp',
    accentColor: '#0369a1',
    isAreaCollection: true,
    kpis: [
      { label: 'Telomerase Activity', value: 'hTERT Induction', sub: 'Supera el Límite de Hayflick en +33%', icon: Sparkles, color: '#0369a1' },
      { label: 'Multi-Omics Scope', value: '+700k SNPs & Clocks', sub: 'Proteómica de Edad Biológica por Órganos', icon: Dna, color: '#7c3aed' },
      { label: 'Mitochondrial Bioenergetics', value: 'MOTS-c & AMPK', sub: 'Mimetismo Celular del Ejercicio Físico', icon: Zap, color: '#16a34a' },
      { label: 'Diagnostic Precision', value: 'CE-IVDR NAD+', sub: 'Medición Intracelular en Sangre Seca (DBS)', icon: Microscope, color: '#e11d48' }
    ],
    categories: [
      { id: 'all', label: 'All Longevity Therapies' },
      { id: 'telomeres', label: 'Telomeres & Biogerontology (Epithalon)' },
      { id: 'mitochondrial', label: 'Mitochondrial Bioenergetics (MOTS-c)' },
      { id: 'diagnostics', label: 'Multi-Omics & NAD+ (ETERNA / Bloodo)' },
      { id: 'supplements', label: 'Cellular Supplements (UltraPerson)' }
    ]
  },
  'neuro-performance': {
    name: 'Neuro-Performance, Focus & Sleep',
    title: 'Neuro-Performance & Sleep • BDNF Nootropics & Delta Architecture',
    tagline: 'Neurotrophic BDNF Peptides, Non-Sedative Anxiolysis & Sleep Normalization',
    badge: 'Clinical Neuro-Cognitive & Circadian Desk',
    badgeColor: '#7c3aed',
    subtitle: 'Comprehensive brain optimization suite uniting neurotrophic cognitive peptides (Semax, Selank), slow-wave sleep inducers (DSIP), Bloodo™ diurnal cortisol telemetry, and UltraPerson™ botanical adaptogens.',
    heroImage: '/images/longevity_supps.png',
    accentColor: '#7c3aed',
    isAreaCollection: true,
    kpis: [
      { label: 'Neurotrophic Upregulation', value: '3x BDNF / NGF', sub: 'Plasticidad Sináptica y Memoria de Trabajo', icon: Dna, color: '#7c3aed' },
      { label: 'Anxiolytic Modulation', value: 'GABAérgica Pura', sub: 'Ansiólisis sin Sedación ni Tolerancia (Selank)', icon: ShieldCheck, color: '#0284c7' },
      { label: 'Delta Sleep Time', value: '+59% Fase III/IV', sub: 'Arquitectura del Sueño Profundo Restaurador', icon: Sparkles, color: '#16a34a' },
      { label: 'Endocrine Telemetry', value: 'Cortisol CAR', sub: 'Curva Circadiana Suprarrenal en 4 Puntos', icon: Microscope, color: '#ea580c' }
    ],
    categories: [
      { id: 'all', label: 'All Neuro & Sleep Formulations' },
      { id: 'nootropics', label: 'Neurotrophic Nootropics (Semax / Selank)' },
      { id: 'sleep', label: 'Circadian & Sleep (DSIP)' },
      { id: 'diagnostics', label: 'Endocrine Telemetry (Bloodo™ Cortisol)' },
      { id: 'botanicals', label: 'Botanical Neuro-Supplements (UltraPerson)' }
    ]
  },
  'dermal-aesthetics': {
    name: 'Dermal Aesthetics & Skin Barrier',
    title: 'Dermal Aesthetics & Epigenetic Skin Barrier • VEP Peptides & Tropocollagen',
    tagline: 'Epigenetic mRNA Neocollagenesis, Triple-Helix Tropocollagen & GHK-Cu',
    badge: 'Advanced Medical Dermocosmetics & Skin Architecture',
    badgeColor: '#0284c7',
    subtitle: 'Cellular dermocosmetics and skin rejuvenation uniting Colway® Blue Diamond epigenetic peptides, biologically active freshwater tropocollagen, and clinical GHK-Cu copper remodeling peptides.',
    heroImage: '/images/products/colway/colway-dermatology-clinic-hero-v2.jpg',
    accentColor: '#0284c7',
    isAreaCollection: true,
    kpis: [
      { label: 'Active Tropocollagen', value: 'Triple-Helix 100%', sub: 'Estructura Cuaternaria de Sostén Dérmico', icon: Sparkles, color: '#0284c7' },
      { label: 'Extracellular Remodeling', value: 'Decorina & GHK-Cu', sub: 'Upregulación de Síntesis de Colágeno I/III', icon: Award, color: '#16a34a' },
      { label: 'Transdermal Carrier', value: 'VEP-Carrier', sub: 'Permeación a través del Estrato Córneo', icon: Zap, color: '#7c3aed' },
      { label: 'Regulatory Standard', value: 'EU CPNP Reg.', sub: 'Reglamento (CE) 1223/2009 & GMP Cosmético', icon: ShieldCheck, color: '#003666' }
    ],
    categories: [
      { id: 'all', label: 'All Dermal Formulations' },
      { id: 'epigenetic', label: 'Epigenetic & Blue Diamond (Colway®)' },
      { id: 'copper-peptides', label: 'Copper Peptides (GHK-Cu)' },
      { id: 'native-collagen', label: 'Native Tropocollagen & Vege' },
      { id: 'oral-matrix', label: 'Inside-Out Nutricosmetics (Colvita)' }
    ]
  }
};

BRAND_CONFIGS.ultraman = BRAND_CONFIGS.ultraperson;
BRAND_CONFIGS['hair-treatment'] = BRAND_CONFIGS['hair-treatments'];
BRAND_CONFIGS['trichology'] = BRAND_CONFIGS['hair-treatments'];
BRAND_CONFIGS['hair'] = BRAND_CONFIGS['hair-treatments'];
BRAND_CONFIGS['trichotest'] = BRAND_CONFIGS['hair-treatments'];
BRAND_CONFIGS['weight'] = BRAND_CONFIGS['weight-loss'];
BRAND_CONFIGS['weight-management'] = BRAND_CONFIGS['weight-loss'];
BRAND_CONFIGS['nutrigen'] = BRAND_CONFIGS['weight-loss'];
BRAND_CONFIGS['metabolic'] = BRAND_CONFIGS['weight-loss'];
BRAND_CONFIGS['repair'] = BRAND_CONFIGS['tissue-repair'];
BRAND_CONFIGS['recovery'] = BRAND_CONFIGS['tissue-repair'];
BRAND_CONFIGS['longevity'] = BRAND_CONFIGS['longevity-cellular'];
BRAND_CONFIGS['neuro'] = BRAND_CONFIGS['neuro-performance'];
BRAND_CONFIGS['cognitive'] = BRAND_CONFIGS['neuro-performance'];
BRAND_CONFIGS['dermal'] = BRAND_CONFIGS['dermal-aesthetics'];

export const PEPTIDE_VIAL_IMAGE_MAP = {
  'bpc-157': '/assets/vials/bpc157.png',
  'bpc157': '/assets/vials/bpc157.png',
  'tb-500': '/assets/vials/tb500.png',
  'tb500': '/assets/vials/tb500.png',
  'retatrutide': '/assets/vials/retatrutide.png',
  'tirzepatide': '/assets/vials/tirzepatide.png',
  'semaglutide': '/assets/vials/semaglutide.png',
  'cagrilintide': '/assets/vials/cagrilintide.png',
  'aod-9604': '/assets/vials/aod9604.png',
  'aod9604': '/assets/vials/aod9604.png',
  'epithalon': '/assets/vials/epithalon.png',
  'mots-c': '/assets/vials/motsc.png',
  'motsc': '/assets/vials/motsc.png',
  'ss-31': '/assets/vials/ss31.png',
  'ss31': '/assets/vials/ss31.png',
  'kpv': '/assets/vials/kpv.png',
  'ara-290': '/assets/vials/ara290.png',
  'ara290': '/assets/vials/ara290.png',
  'slu-pp-332': '/assets/vials/slupp332.png',
  'slupp332': '/assets/vials/slupp332.png',
  'gw-501516': '/assets/vials/gw501516.png',
  'gw501516': '/assets/vials/gw501516.png',
  'nad': '/assets/vials/nadplus.png',
  '5-amino': '/assets/vials/generic-vial.png'
};

export function resolvePeptideImage(product) {
  const existing = product.image || product.imageUrl || product.image_url;
  if (existing && !existing.includes('lotusland') && !existing.includes('undefined')) {
    return existing;
  }
  const pid = (product.id || product.slug || '').toLowerCase();
  const pname = (product.name || product.title || '').toLowerCase();

  for (const [key, path] of Object.entries(PEPTIDE_VIAL_IMAGE_MAP)) {
    if (pid.includes(key) || pname.includes(key)) {
      return path;
    }
  }
  return '/assets/vials/generic-vial.png';
}

export function resolveBrandProductImage(product, brandSlug) {
  if (brandSlug === 'peptides') {
    return resolvePeptideImage(product);
  }

  if (product.image_url && !product.image_url.includes('lotusland')) return product.image_url;
  if (product.imageUrl && !product.imageUrl.includes('lotusland')) return product.imageUrl;
  if (product.image && !product.image.includes('lotusland')) return product.image;

  const id = (product.id || '').toLowerCase();
  const name = (product.name || product.title || '').toLowerCase();

  if (brandSlug === 'teletest') {
    if (id.includes('hla') || id.includes('gnt')) return '/images/products/teletest/hla-autoinmunidad.svg';
    if (id.includes('celiac') || id.includes('gluten')) return '/images/products/teletest/celiac-genetics.svg';
    if (id.includes('omega') || name.includes('omega')) return '/images/products/teletest/omega-test.svg';
    if (id.includes('detox') || id.includes('metabolizer') || name.includes('detox')) return '/images/products/teletest/metabolizer-detox.svg';
    if (id.includes('tox') || id.includes('pesados')) return '/images/products/teletest/heavy-metals.svg';
    return '/images/products/teletest/mineralograma-cabello.svg';
  }

  if (brandSlug === 'hair-treatments' || brandSlug === 'hair' || brandSlug === 'trichology' || brandSlug === 'trichotest') {
    if (id.includes('shampoo') || name.includes('shampoo')) return '/images/products/colway/shampoo.png';
    if (id.includes('conditioner') || name.includes('conditioner')) return '/images/products/colway/conditioner.png';
    if (id.includes('colvita') || name.includes('colvita')) return '/images/products/colway/colvita.png';
    if (id.includes('trichology') || name.includes('trichology')) return '/images/products/colway/bundle-colway-trichology.jpg';
    if (id.includes('ghk') || name.includes('ghk')) return '/assets/vials/ghkcu-clinical.jpg';
    if (id.includes('tb-500') || id.includes('tb500')) return '/assets/vials/tb500-clinical.jpg';
    if (id.includes('bpc-157') || id.includes('bpc157') || id.includes('bpc')) return '/assets/vials/bpc157.png';
    if (id.includes('teletest') || id.includes('mineral') || id.includes('cabello') || id.includes('htma')) return '/images/products/teletest/mineralograma-cabello.svg';
    return '/images/products/colway/bundle-colway-trichology.jpg';
  }

  if (brandSlug === 'colway') {
    if (id.includes('colway-trichology') || id === 'colway-trichology') return '/images/products/colway/bundle-colway-trichology.jpg';
    if (id.includes('bundle-blue-diamond') || id.includes('blue-diamond-ritual')) return '/images/products/colway/bundle-blue-diamond-ritual.jpg';
    if (id.includes('bundle-inside-out') || id.includes('inside-out-collagen')) return '/images/products/colway/bundle-inside-out-collagen.jpg';
    if (id.includes('colvita') || name.includes('colvita')) return '/images/products/colway/colvita.png';
    if (id.includes('trichology') || name.includes('trichology')) return '/images/products/colway/bundle-colway-trichology.jpg';
    if (id.includes('vege') || name.includes('vege') || name.includes('vegan')) return '/images/products/colway/vege-collagen.png';
    if (id.includes('peeling') || name.includes('peeling')) return '/images/products/colway/blue-diamond-peeling.png';
    if (id.includes('blue-diamond') || id.includes('diamond') || name.includes('diamond') || name.includes('diament')) return '/images/products/colway/blue-diamond-cream.png';
    if (id.includes('lip') || name.includes('lip') || id.includes('balm') || name.includes('pomadka')) return '/images/products/colway/lip-care.png';
    if (id.includes('wash') || name.includes('wash') || id.includes('gel') || name.includes('zel')) return '/images/products/colway/washing-gel.png';
    if (id.includes('conditioner') || name.includes('conditioner')) return '/images/products/colway/conditioner.png';
    return '/images/products/colway/shampoo.png';
  }

  if (brandSlug === 'bloodo') {
    if (id.includes('nad') || name.includes('nad')) return '/images/products/bloodo/nad.jpg';
    if (id.includes('testosterone') || name.includes('testosterone')) return '/images/products/bloodo/testosterone.jpg';
    if (id.includes('cortisol') || name.includes('cortisol')) return '/images/products/bloodo/cortisol.jpg';
    if (id.includes('hba1c') || name.includes('hba1c') || name.includes('hemoglobin')) return '/images/products/bloodo/hba1c.jpg';
    if (id.includes('omega') || name.includes('omega')) return '/images/products/bloodo/omega.jpg';
    if (id.includes('vitamin-d') || name.includes('vitamin d')) return '/images/products/bloodo/vitamin-d.jpg';
    return '/images/products/bloodo/nad.jpg';
  }

  if (brandSlug === 'eterna') {
    return '/images/products/eterna/eterna-kit-box.webp';
  }

  if (brandSlug === 'weight-loss' || brandSlug === 'weight-management' || brandSlug === 'weight' || brandSlug === 'metabolic' || brandSlug === 'nutrigen') {
    if (product.image) return product.image;
    if (id.includes('nutrigen') || name.includes('nutrigen') || id.includes('glyco') || id.includes('satiety') || id.includes('detox')) return '/images/products/compounding/nutrigen-capsule-bottle.svg';
    if (id.includes('thermo') || id.includes('burner')) return '/images/products/compounding/metabolic-capsules-amber.svg';
    if (id.includes('tirzepatide') || id.includes('semaglutide') || id.includes('retatrutide') || id.includes('aod') || id.includes('mots')) return '/images/products/compounding/metabolic-peptide-vial.svg';
    if (id.includes('hba1c') || id.includes('bloodo')) return '/images/products/bloodo/hba1c.jpg';
    return '/images/products/compounding/nutrigen-capsule-bottle.svg';
  }

  return '/images/longevity_supps.png';
}

export function resolveProductDatasheet(product, brandSlug) {
  if (brandSlug !== 'colway') return null;
  const id = (product.id || product.slug || '').toLowerCase();
  const name = (product.name || product.title || '').toLowerCase();

  if (id.includes('wash') || name.includes('wash') || id.includes('zel') || name.includes('cleansing')) {
    return {
      title: 'Collagen Wash Gel Datasheet',
      url: '/docs/colway/colway-collagen-wash-gel-datasheet.pdf',
      filename: 'Colway-Collagen-Wash-Gel-Datasheet.pdf',
      badge: 'Wash Gel Monograph (PDF)',
      size: '362 KB'
    };
  }

  if (id.includes('shampoo') || name.includes('shampoo') || id.includes('conditioner') || name.includes('conditioner') || id === 'colway-trichology') {
    return {
      title: 'Trichology Duo Protocol & Datasheet',
      url: '/docs/colway/colway-shampoo-conditioner-trichology-datasheet.pdf',
      filename: 'Colway-Trichology-Shampoo-Conditioner-Dossier.pdf',
      badge: 'Trichology Dossier (PDF)',
      size: '1.1 MB'
    };
  }

  if (id.includes('vege') || name.includes('vege') || name.includes('vegan')) {
    return {
      title: 'Vege Collagen 100% Fitocosmetic Datasheet',
      url: '/docs/colway/colway-vege-collagen-datasheet.pdf',
      filename: 'Colway-Vege-Collagen-100-Fitocosmetic-Datasheet.pdf',
      badge: 'Fitocosmetic Monograph (PDF)',
      size: '4.3 MB'
    };
  }

  return null;
}

export function getItemUnitLabel(slug, count, isEs) {
  const isOne = count === 1;
  if (slug === 'hair-treatments' || slug === 'hair' || slug === 'trichology' || slug === 'trichotest') {
    return isOne ? (isEs ? 'tratamiento' : 'treatment') : (isEs ? 'tratamientos' : 'treatments');
  }
  if (slug === 'weight-loss' || slug === 'weight-management' || slug === 'weight' || slug === 'nutrigen' || slug === 'metabolic') {
    return isOne ? (isEs ? 'formulación' : 'formulation') : (isEs ? 'formulaciones' : 'formulations');
  }
  if (slug === 'colway' || slug === 'ultraperson' || slug === 'ultraman') {
    return isOne ? (isEs ? 'formulación' : 'formulation') : (isEs ? 'formulaciones' : 'formulations');
  }
  if (slug === 'peptides') {
    return isOne ? (isEs ? 'péptido' : 'peptide') : (isEs ? 'péptidos' : 'peptides');
  }
  return isOne ? (isEs ? 'prueba' : 'test') : (isEs ? 'pruebas' : 'tests');
}

export function resolveProductRegulatoryBadges(product, brandSlug) {
  const id = (product.id || product.slug || '').toLowerCase();
  const name = (product.name || product.title || '').toLowerCase();

  if (brandSlug === 'hair-treatments' || brandSlug === 'hair' || brandSlug === 'trichology' || brandSlug === 'trichotest') {
    if (id.includes('shampoo') || name.includes('shampoo') || id.includes('conditioner') || name.includes('conditioner') || id.includes('colway')) {
      return [
        { label: '🇪🇺 EU CPNP Reg.', color: '#15803d', bg: 'rgba(22, 163, 74, 0.12)', border: 'rgba(22, 163, 74, 0.25)', title: 'European Union CPNP & Regulation (EC) No 1223/2009 Registered' },
        { label: 'Baicapil™ 2%', color: '#0369a1', bg: 'rgba(3, 105, 161, 0.12)', border: 'rgba(3, 105, 161, 0.25)', title: 'Patented Hair Follicle Stem Cell Activator' }
      ];
    }
    if (id.includes('ghk') || id.includes('tb-500') || id.includes('bpc') || product.category === 'peptides') {
      return [
        { label: 'HPLC ≥99.0%', color: '#15803d', bg: 'rgba(22, 163, 74, 0.12)', border: 'rgba(22, 163, 74, 0.25)', title: 'HPLC Verified Analytical Monograph Standard' },
        { label: 'EU Certified Hub', color: '#003666', bg: 'rgba(0, 54, 102, 0.10)', border: 'rgba(0, 54, 102, 0.25)', title: 'Official European Lyophilization Logistics Hub' }
      ];
    }
    if (id.includes('teletest') || id.includes('mineral') || id.includes('htma')) {
      return [
        { label: 'ISO 17025', color: '#15803d', bg: 'rgba(22, 163, 74, 0.12)', border: 'rgba(22, 163, 74, 0.25)', title: 'ISO 17025 European Reference Laboratory' },
        { label: 'Generalitat E08750211', color: '#0369a1', bg: 'rgba(3, 105, 161, 0.12)', border: 'rgba(3, 105, 161, 0.25)', title: 'Departament de Salut de la Generalitat de Catalunya' }
      ];
    }
    return [
      { label: 'Clinical Grade', color: '#15803d', bg: 'rgba(22, 163, 74, 0.12)', border: 'rgba(22, 163, 74, 0.25)', title: 'Clinical Formulation Standard' }
    ];
  }
  if (brandSlug === 'teletest') {
    return [
      { label: 'ISO 17025', color: '#15803d', bg: 'rgba(22, 163, 74, 0.12)', border: 'rgba(22, 163, 74, 0.25)', title: 'ISO 17025 European Reference Laboratory' },
      { label: 'Generalitat E08750211', color: '#0369a1', bg: 'rgba(3, 105, 161, 0.12)', border: 'rgba(3, 105, 161, 0.25)', title: 'Departament de Salut de la Generalitat de Catalunya' }
    ];
  }

  if (brandSlug !== 'colway') {
    if (brandSlug === 'peptides') {
      return [
        { label: 'HPLC ≥99.0%', color: '#15803d', bg: 'rgba(22, 163, 74, 0.12)', border: 'rgba(22, 163, 74, 0.25)', title: 'HPLC Verified Analytical Monograph Standard' },
        { label: 'EU Certified Hub', color: '#003666', bg: 'rgba(0, 54, 102, 0.10)', border: 'rgba(0, 54, 102, 0.25)', title: 'Official European Lyophilization Logistics Hub' }
      ];
    }
    const badgeLabel = brandSlug === 'eterna'
      ? 'EU · GDPR'
      : (brandSlug === 'ultraperson' || brandSlug === 'ultraman')
      ? 'EU GMP'
      : 'CE-IVDR';
    return [
      { label: badgeLabel, color: '#15803d', bg: 'rgba(22, 163, 74, 0.12)', border: 'rgba(22, 163, 74, 0.25)', title: 'Laboratory & Quality Standard' }
    ];
  }

  // All Colway products registered in European Union (Regulation EC No 1223/2009 & CPNP)
  const badges = [
    { label: '🇪🇺 EU CPNP Reg.', color: '#15803d', bg: 'rgba(22, 163, 74, 0.12)', border: 'rgba(22, 163, 74, 0.25)', title: 'European Union CPNP & Regulation (EC) No 1223/2009 Registered' }
  ];

  const isShampooOrConditioner = id.includes('shampoo') || name.includes('shampoo') || id.includes('conditioner') || name.includes('conditioner') || id === 'colway-trichology';
  const isLipBalmOrWashGel = id.includes('lip') || name.includes('lip') || id.includes('balm') || name.includes('pomadka') || id.includes('wash') || name.includes('gel');

  if (isShampooOrConditioner) {
    badges.push(
      { label: '🇦🇪 UAE MoHAP / Montaji', color: '#0369a1', bg: 'rgba(3, 105, 161, 0.12)', border: 'rgba(3, 105, 161, 0.25)', title: 'Registered in the United Arab Emirates (MoHAP / Dubai Montaji)' },
      { label: '🇶🇦 Qatar MoPH', color: '#831843', bg: 'rgba(131, 24, 67, 0.12)', border: 'rgba(131, 24, 67, 0.25)', title: 'Registered in Qatar (Ministry of Public Health)' }
    );
  } else if (isLipBalmOrWashGel) {
    badges.push(
      { label: '🇦🇪 UAE MoHAP / Montaji', color: '#0369a1', bg: 'rgba(3, 105, 161, 0.12)', border: 'rgba(3, 105, 161, 0.25)', title: 'Registered in the United Arab Emirates (MoHAP / Dubai Montaji)' }
    );
  }

  return badges;
}
