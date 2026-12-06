/**
 * scripts/enrichTopPeptidesScientific.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Enriches the top catalog peptide documents in Firestore with verified
 * scientific, pharmacokinetic, safety, interaction, and reconstitution metadata.
 * Non-destructive (merge: true — preserves all pricing, variants, and analytics).
 *
 * Usage: node --env-file=.env.local scripts/enrichTopPeptidesScientific.mjs
 */

import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

function initDb() {
  if (!getApps().length) {
    let rawPk = process.env.FIREBASE_PRIVATE_KEY || '';
    if (rawPk.startsWith('"') && rawPk.endsWith('"')) rawPk = rawPk.slice(1, -1);
    initializeApp({
      credential: cert({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || 'med-peptides-app',
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: rawPk.replace(/\\n/g, '\n'),
      }),
    });
  }
  return getFirestore();
}

const ENRICHMENTS = {
  semaglutide: {
    casNumber: '910463-68-2',
    molecularFormula: 'C187H291N45O59',
    molecularWeight: '4113.58',
    eliminationHalfLife: '~7 days (168 hours)',
    halfLife: '~7 days (168 hours)',
    pharmacokineticsSummary: 't½: ~7 days (168 h) · Tmax: 1–3 days · SC Bioavailability: ~89% · Steady-state: 4–5 weeks (once-weekly dosing)',
    clinicalDosingWindow: 'Once weekly on the same day, any time of day, with or without meals. Missed dose: administer within 5 days; if >5 days have elapsed, skip and resume regular schedule.',
    missedDoseRule: 'Administer within 5 days (120 hours) of the missed dose. If >5 days have passed, skip and resume on the next scheduled day.',
    mechanisms: [
      'Selective GLP-1 receptor (GLP-1R) agonism with 94% sequence homology to native human GLP-1',
      'Glucose-dependent insulin secretion and suppression of inappropriate glucagon release',
      'Central hypothalamic satiety signaling and reduced energy intake',
      'Delayed gastric emptying moderating postprandial glycemic spikes'
    ],
    pharmacokinetics: {
      half_life: '~7 days (168 hours)',
      tmax: '24–72 hours',
      bioavailability: '~89% subcutaneous',
      protein_binding: '>99% (C18 fatty diacid albumin binding)',
      steady_state: '4–5 weeks of once-weekly dosing'
    },
    drugInteractions: [
      'Insulin / Sulfonylureas: increased hypoglycemia risk; consider dose reduction.',
      'Delayed gastric emptying may alter absorption of narrow-therapeutic-index oral drugs.',
      'General anesthesia / deep sedation: pulmonary aspiration risk due to delayed gastric emptying.'
    ],
    adverseEffects: {
      veryCommon: ['Nausea', 'Diarrhea', 'Vomiting', 'Constipation', 'Abdominal pain'],
      common: ['Fatigue', 'Dyspepsia', 'Dizziness', 'Headache'],
      seriousWarnings: ['Acute pancreatitis', 'Gallbladder disease / cholelithiasis', 'Diabetic retinopathy progression (rapid HbA1c drop)', 'Acute kidney injury from GI dehydration', 'Thyroid C-cell tumors (rodent boxed warning)']
    },
    contraindications: ['Personal or family history of MTC', 'MEN2 syndrome', 'Known hypersensitivity to semaglutide', 'Pregnancy or breastfeeding', 'Active pancreatitis'],
    recommendedLabs: ['HbA1c & Fasting Glucose (baseline & q3m)', 'CMP (renal & hepatic function)', 'Fasting Lipid Panel', 'Retinal exam in T2DM with prior retinopathy'],
    reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 3.0, maxSolubilityMgMl: 20.0, stabilityDaysReconstituted: 28, saltForm: 'Acetate / Sodium salt (TFA-free)' },
    reference_pmids: ['33567185', '37952131', '34170651'],
    'apiSpecs.counterIon': 'Acetate / Sodium salt (TFA-free)',
  },

  retatrutide: {
    casNumber: '2381089-83-2',
    molecularFormula: 'C221H342N46O68',
    molecularWeight: '4731.33',
    eliminationHalfLife: '~6 days (~144 hours)',
    halfLife: '~6 days (~144 hours)',
    pharmacokineticsSummary: 't½: ~6 days (144 h) · Tmax: 12–48 h · Once-weekly SC dosing · Investigational Phase 3 triple agonist (GIP/GLP-1/Glucagon)',
    clinicalDosingWindow: 'Once weekly on the same day. Gradual 4-week titration required to mitigate GI effects and transient resting heart rate elevation.',
    missedDoseRule: 'Investigational agent — follow clinical protocol guidance (typically within 4 days if missed; never double-dose).',
    mechanisms: [
      'Unimolecular triple receptor agonism at GIP (GIPR), GLP-1 (GLP-1R), and Glucagon (GCGR) receptors',
      'GIP/GLP-1 co-agonism driving potent satiety and glucose-dependent insulinotropic signaling',
      'Direct hepatic glucagon receptor agonism promoting lipid oxidation, hepatic fat clearance, and energy expenditure'
    ],
    pharmacokinetics: { half_life: '~6 days (144 hours)', tmax: '12–48 hours', steady_state: '~4 weeks' },
    drugInteractions: [
      'Insulin / Sulfonylureas: hypoglycemia risk; monitor glycemia closely.',
      'Delayed gastric emptying may affect oral medication absorption and perioperative aspiration risk.',
      'Sympathomimetic / chronotropic agents: monitor resting heart rate.'
    ],
    adverseEffects: {
      veryCommon: ['Nausea', 'Diarrhea', 'Vomiting', 'Constipation'],
      common: ['Transient resting heart rate increase (+4 to +7 bpm)', 'Fatigue', 'Cutaneous hyperesthesia / dysesthesia'],
      seriousWarnings: ['Acute pancreatitis', 'Gallbladder events', 'Arrhythmia monitoring in cardiovascular disease', 'Investigational status (not yet FDA/EMA approved)']
    },
    contraindications: ['Personal or family history of MTC / MEN2', 'Pregnancy or breastfeeding', 'Active pancreatitis', 'Uncontrolled tachyarrhythmia', 'Severe gastroparesis'],
    recommendedLabs: ['HbA1c & Fasting Glucose', 'CMP & Liver Enzymes (ALT/AST)', 'Fasting Lipid Panel', 'Baseline resting HR / ECG if cardiovascular risk'],
    reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 3.0, maxSolubilityMgMl: 30.0, stabilityDaysReconstituted: 28, saltForm: 'Acetate / Sodium salt (TFA-free)' },
    reference_pmids: ['37366315', '37385280'],
    'apiSpecs.counterIon': 'Acetate / Sodium salt (TFA-free)',
  },

  cagrilintide: {
    casNumber: '1415456-99-3',
    molecularFormula: 'C194H312N54O59S2',
    molecularWeight: '4409.0',
    eliminationHalfLife: '~7–8 days (159–195 hours)',
    halfLife: '~7–8 days (159–195 hours)',
    pharmacokineticsSummary: 't½: ~7–8 days · Tmax: 24–72 h · Once-weekly long-acting amylin analogue (Phase 3 REDEFINE trials)',
    clinicalDosingWindow: 'Once weekly subcutaneous injection; when combined with GLP-1 agonists, administer as separate injections unless co-formulated.',
    missedDoseRule: 'Administer within 4–5 days of scheduled day; otherwise skip and resume next weekly cycle.',
    mechanisms: [
      'Long-acting acylated human amylin analogue activating amylin (AMYR) and calcitonin (CTR) receptors',
      'Acts on area postrema and nucleus tractus solitarius to promote homeostatic and hedonic satiety',
      'Suppresses postprandial glucagon secretion and slows gastric emptying'
    ],
    pharmacokinetics: { half_life: '159–195 hours (~7–8 days)', tmax: '24–72 hours', steady_state: '~4–5 weeks' },
    drugInteractions: ['GLP-1 agonists: additive GI slowing and nausea; titrate conservatively.', 'Insulin / sulfonylureas: monitor for hypoglycemia.'],
    adverseEffects: {
      veryCommon: ['Nausea', 'Constipation', 'Injection-site erythema'],
      common: ['Fatigue', 'Vomiting', 'Diarrhea'],
      seriousWarnings: ['Severe GI intolerance', 'Hypoglycemia when paired with insulin', 'Investigational status (Phase 3)']
    },
    contraindications: ['Pregnancy or breastfeeding', 'Severe gastroparesis', 'Known hypersensitivity to amylin analogues'],
    recommendedLabs: ['HbA1c & Fasting Glucose', 'CMP', 'Fasting Lipid Panel'],
    reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 3.0, maxSolubilityMgMl: 15.0, stabilityDaysReconstituted: 28, saltForm: 'Acetate salt (TFA-free)' },
    reference_pmids: ['34798060', '37369232'],
    'apiSpecs.counterIon': 'Acetate salt (TFA-free)',
  },

  'bpc-157': {
    casNumber: '137525-51-0',
    molecularFormula: 'C62H98N16O22',
    molecularWeight: '1419.53',
    eliminationHalfLife: '< 30 minutes (plasma; tissue signaling persists hours)',
    halfLife: '< 30 minutes (plasma)',
    pharmacokineticsSummary: 'Plasma t½: < 30 min · Rapid enzymatic degradation; biological effects mediated via downstream VEGFR2/eNOS gene activation · Preclinical evidence base',
    clinicalDosingWindow: 'Daily or twice-daily subcutaneous administration (typical research range 250–500 mcg/dose) for 4–8 week cycles.',
    missedDoseRule: 'Skip missed dose and resume next scheduled administration; do not double-dose.',
    mechanisms: [
      'Upregulation of VEGFR2 and Akt-eNOS signaling promoting angiogenesis and microvascular repair',
      'Modulation of FAK-paxillin pathway accelerating tendon fibroblast migration and outgrowth',
      'Cytoprotection of gastrointestinal mucosa and modulation of inflammatory cytokines'
    ],
    pharmacokinetics: { half_life: '< 30 minutes in plasma', route_of_administration: ['subcutaneous', 'oral (preclinical)'] },
    drugInteractions: ['Anti-angiogenic oncologic therapies: theoretical pharmacodynamic antagonism (avoid in active malignancy).'],
    adverseEffects: {
      veryCommon: ['Mild injection-site redness or stinging'],
      common: ['Transient headache', 'Mild dizziness or fatigue'],
      seriousWarnings: ['Theoretical pro-angiogenic risk in active malignancy (no human Phase III oncology safety data)', 'WADA prohibited substance (S0 non-approved)']
    },
    contraindications: ['Active malignancy or recent history of cancer', 'Pregnancy or breastfeeding', 'Competitive athletes subject to WADA testing'],
    recommendedLabs: ['Baseline CBC & CMP', 'CRP / ESR (if monitoring inflammatory recovery)'],
    reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 3.0, maxSolubilityMgMl: 20.0, stabilityDaysReconstituted: 28, saltForm: 'Acetate salt (TFA-free)' },
    reference_pmids: ['21030672', '30915550', '34267654'],
    'apiSpecs.counterIon': 'Acetate salt (TFA-free)',
  },

  'tb-500': {
    casNumber: '77591-33-4',
    molecularFormula: 'C212H350N56O78S',
    molecularWeight: '4963.49',
    eliminationHalfLife: '~2–3 days (systemic tissue distribution)',
    halfLife: '~2–3 days',
    pharmacokineticsSummary: 't½: ~2–3 days · Broad systemic tissue distribution · Typically administered 2×/week · Preclinical / early clinical evidence',
    clinicalDosingWindow: 'Twice weekly subcutaneous administration (e.g., Monday & Thursday) for 4–6 week loading cycles.',
    missedDoseRule: 'Administer as soon as remembered if >48 hours before next scheduled dose; otherwise skip and resume regular schedule.',
    mechanisms: [
      'G-actin sequestration promoting cell migration, keratinocyte mobility, and myofibroblast regulation',
      'Downregulation of pro-inflammatory cytokines and reduction of fibrotic scar deposition',
      'Support of endothelial differentiation and angiogenesis in injured soft tissue'
    ],
    pharmacokinetics: { half_life: '~2–3 days', route_of_administration: ['subcutaneous'] },
    drugInteractions: ['Avoid concurrent use with anti-angiogenic oncology therapies.'],
    adverseEffects: {
      veryCommon: ['Mild injection-site irritation'],
      common: ['Transient lethargy or head rush post-injection'],
      seriousWarnings: ['Theoretical pro-angiogenic / cell-migration risk in active malignancy', 'WADA prohibited substance (S2)']
    },
    contraindications: ['Active malignancy or high oncologic risk', 'Pregnancy or breastfeeding', 'WADA-tested competitive athletes'],
    recommendedLabs: ['Baseline CBC & CMP', 'hs-CRP (optional inflammatory tracking)'],
    reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 3.0, maxSolubilityMgMl: 15.0, stabilityDaysReconstituted: 28, saltForm: 'Acetate salt (TFA-free)' },
    reference_pmids: ['15550912', '20536458'],
    'apiSpecs.counterIon': 'Acetate salt (TFA-free)',
  },

  'cjc-1295': {
    casNumber: '863288-34-0',
    molecularFormula: 'C152H252N44O42',
    molecularWeight: '3367.97',
    eliminationHalfLife: '~30 minutes (no-DAC / Mod GRF 1-29) · 6–8 days (with DAC)',
    halfLife: '~30 min (no-DAC) / 6–8 days (DAC)',
    pharmacokineticsSummary: 't½: ~30 min (Mod GRF 1-29 / no-DAC) or 6–8 days (with DAC) · Pulsatile pituitary GH release · Fasted administration required',
    clinicalDosingWindow: 'Pre-sleep subcutaneous administration strictly fasted (≥ 2 hours after last meal; insulin and free fatty acids blunt GH pulse).',
    missedDoseRule: 'Skip missed evening dose and resume the following scheduled night; never double-dose.',
    mechanisms: [
      'GHRH receptor agonism on anterior pituitary somatotrophs stimulating physiological GH pulsatility',
      'Downstream hepatic IGF-1 synthesis supporting tissue repair, body composition, and slow-wave sleep architecture'
    ],
    pharmacokinetics: { half_life: '~30 min (no-DAC) / 6–8 days (DAC)', route_of_administration: ['subcutaneous'] },
    drugInteractions: ['Exogenous insulin or oral hypoglycemics: GH elevation may mildly reduce insulin sensitivity.', 'Glucocorticoids blunt somatotropic GH release.'],
    adverseEffects: {
      veryCommon: ['Transient facial flushing (vasodilation, 10–20 min post-dose)'],
      common: ['Mild water retention', 'Carpal tunnel paresthesia at high doses', 'Injection-site erythema'],
      seriousWarnings: ['Elevated IGF-1 above age-adjusted reference range', 'Impaired fasting glucose', 'Contraindicated in active malignancy']
    },
    contraindications: ['Active malignancy or history of pituitary tumor', 'Proliferative diabetic retinopathy', 'Pregnancy or breastfeeding', 'Uncontrolled diabetes mellitus'],
    recommendedLabs: ['IGF-1 (baseline and at 6–8 weeks)', 'Fasting Glucose & HbA1c', 'Fasting Insulin'],
    reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 3.0, maxSolubilityMgMl: 10.0, stabilityDaysReconstituted: 28, saltForm: 'Acetate salt (TFA-free)' },
    reference_pmids: ['16352683'],
    'apiSpecs.counterIon': 'Acetate salt (TFA-free)',
  },

  ipamorelin: {
    casNumber: '170851-70-4',
    molecularFormula: 'C38H49N9O5',
    molecularWeight: '711.85',
    eliminationHalfLife: '~2 hours',
    halfLife: '~2 hours',
    pharmacokineticsSummary: 't½: ~2 hours · Tmax: ~30–45 min · Selective ghrelin/GHS-R1a agonist without ACTH/cortisol or prolactin stimulation',
    clinicalDosingWindow: 'Pre-sleep (or fasted morning) subcutaneous administration at least 2 hours post-meal.',
    missedDoseRule: 'Skip missed dose and resume at the next scheduled administration.',
    mechanisms: [
      'Selective growth hormone secretagogue receptor (GHS-R1a) pentapeptide agonist',
      'Induces clean pituitary GH pulse without significant elevation of cortisol, ACTH, or prolactin'
    ],
    pharmacokinetics: { half_life: '~2 hours', tmax: '30–45 minutes', route_of_administration: ['subcutaneous'] },
    drugInteractions: ['Synergistic with GHRH analogues (e.g., CJC-1295 no-DAC).', 'Monitor fasting glucose if combined with antidiabetic agents.'],
    adverseEffects: {
      veryCommon: ['Mild injection-site redness'],
      common: ['Transient headache', 'Mild fluid retention', 'Lightheadedness'],
      seriousWarnings: ['Supraphysiologic IGF-1 if overdosed', 'Contraindicated in active malignancy']
    },
    contraindications: ['Active malignancy', 'Pregnancy or breastfeeding', 'Pituitary adenoma'],
    recommendedLabs: ['IGF-1 (baseline & follow-up)', 'Fasting Glucose & HbA1c'],
    reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 3.0, maxSolubilityMgMl: 10.0, stabilityDaysReconstituted: 28, saltForm: 'Acetate salt (TFA-free)' },
    reference_pmids: ['9849822', '10496658'],
    'apiSpecs.counterIon': 'Acetate salt (TFA-free)',
  },

  tesamorelin: {
    casNumber: '218949-48-5',
    molecularFormula: 'C221H366N72O67S',
    molecularWeight: '5135.86',
    eliminationHalfLife: '~26–38 minutes',
    halfLife: '~26–38 minutes',
    pharmacokineticsSummary: 't½: 26–38 min · Tmax: ~9 min · FDA-approved GHRH analogue (Egrifta® / NDA 022505) for visceral adipose tissue reduction',
    clinicalDosingWindow: 'Daily subcutaneous injection into abdomen (typically 1–2 mg/day, evening fasted or morning); rotate abdominal injection sites.',
    missedDoseRule: 'Skip missed dose if close to next scheduled day; do not double-dose.',
    mechanisms: [
      'Stabilized 44-aa GHRH analogue (trans-3-hexenoic acid N-terminal modification resisting DPP-4 cleavage)',
      'Stimulates endogenous pulsatile GH secretion and IGF-1, selectively mobilizing visceral adipose tissue (VAT)'
    ],
    pharmacokinetics: { half_life: '26–38 minutes', tmax: '~9 minutes', route_of_administration: ['subcutaneous'] },
    drugInteractions: ['CYP450 substrates (e.g., simvastatin, cyclosporine): GH may modulate CYP3A4 clearance.', 'Insulin / oral antidiabetics: monitor HbA1c for glucose intolerance.'],
    adverseEffects: {
      veryCommon: ['Injection-site erythema/pruritus', 'Arthralgia', 'Peripheral edema'],
      common: ['Myalgia', 'Paresthesia / carpal tunnel symptoms', 'Mild fasting glucose elevation'],
      seriousWarnings: ['Glucose intolerance / new-onset T2DM', 'Elevated IGF-1 (> +2 SD)', 'Hypersensitivity reactions', 'Active malignancy contraindication']
    },
    contraindications: ['Disruption of hypothalamic-pituitary axis / pituitary tumor', 'Active malignancy', 'Pregnancy (Category X)', 'Known hypersensitivity to tesamorelin or mannitol'],
    recommendedLabs: ['IGF-1 (baseline, 4–8 weeks, then quarterly)', 'HbA1c & Fasting Glucose', 'CMP'],
    reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 3.0, maxSolubilityMgMl: 10.0, stabilityDaysReconstituted: 28, saltForm: 'Acetate salt (TFA-free)' },
    reference_pmids: ['18046032', '20660417'],
    'apiSpecs.counterIon': 'Acetate salt (TFA-free)',
  },

  'ghk-cu': {
    casNumber: '49557-75-7',
    molecularFormula: 'C14H24CuN6O4',
    molecularWeight: '403.92',
    eliminationHalfLife: '~30–60 minutes (plasma)',
    halfLife: '~30–60 minutes',
    pharmacokineticsSummary: 't½: ~30–60 min · Endogenous human copper-binding tripeptide · Epigenetic & extracellular matrix remodeling',
    clinicalDosingWindow: 'Daily subcutaneous micro-dosing (1–2 mg/day) or topical application; dilute adequately to minimize copper-related local sting.',
    missedDoseRule: 'Skip missed dose and resume next scheduled day.',
    mechanisms: [
      'Delivers bioavailable Cu2+ to lysyl oxidase and superoxide dismutase (SOD1)',
      'Stimulates collagen I/III, elastin, and glycosaminoglycan synthesis while modulating MMP/TIMP balance',
      'Resets pro-inflammatory and fibrotic gene expression signatures toward tissue remodeling'
    ],
    pharmacokinetics: { half_life: '~30–60 minutes', route_of_administration: ['subcutaneous', 'topical'] },
    drugInteractions: ['Avoid excessive concurrent copper supplementation; monitor zinc:copper balance during prolonged cycles.'],
    adverseEffects: {
      veryCommon: ['Local stinging or burning sensation at subcutaneous injection site'],
      common: ['Mild transient erythema or bruising'],
      seriousWarnings: ['Copper accumulation risk in Wilson disease or severe cholestatic liver disease']
    },
    contraindications: ['Wilson disease or copper overload disorders', 'Active malignancy (relative)', 'Pregnancy or breastfeeding'],
    recommendedLabs: ['Serum Copper & Zinc (if used > 8 weeks)', 'Ceruloplasmin (if hepatic risk)'],
    reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 3.0, maxSolubilityMgMl: 25.0, stabilityDaysReconstituted: 28, saltForm: 'Copper(II) tripeptide complex (TFA-free)' },
    reference_pmids: ['29986520', '25883923'],
    'apiSpecs.counterIon': 'Copper(II) complex (TFA-free)',
  },

  'mots-c': {
    casNumber: '1627580-64-6',
    molecularFormula: 'C101H152N28O22S2',
    molecularWeight: '2174.60',
    eliminationHalfLife: '~2–4 hours (estimated; cellular AMPK signaling persists 24–48 h)',
    halfLife: '~2–4 hours',
    pharmacokineticsSummary: 't½: ~2–4 h · 16-aa mitochondrial-derived peptide (12S rRNA ORF) · Activates folate-AICAR-AMPK axis · Preclinical/early translational data',
    clinicalDosingWindow: '2–3× weekly subcutaneous injection in the morning (fasted, 30–60 min prior to exercise); highly heat-sensitive.',
    missedDoseRule: 'Skip missed dose and resume on next scheduled training/protocol day.',
    mechanisms: [
      'Inhibits the folate cycle and de novo purine biosynthesis, increasing endogenous AICAR',
      'Activates AMPK (AMP-activated protein kinase), enhancing skeletal muscle GLUT4 translocation and glucose uptake',
      'Translocates to the nucleus under metabolic stress to regulate antioxidant and stress-response genes'
    ],
    pharmacokinetics: { half_life: '~2–4 hours', route_of_administration: ['subcutaneous'] },
    drugInteractions: ['Metformin / Berberine / Insulin: additive AMPK and glucose-lowering effects; monitor glycemia.'],
    adverseEffects: {
      veryCommon: ['Injection-site stinging or redness'],
      common: ['Transient fatigue or mild flushing', 'Mild hypoglycemia if fasted excessively'],
      seriousWarnings: ['Limited human Phase II/III safety data', 'WADA prohibited metabolic modulator (S4)']
    },
    contraindications: ['Pregnancy or breastfeeding', 'Active malignancy', 'Competitive athletes subject to WADA testing'],
    recommendedLabs: ['Fasting Glucose & Insulin (HOMA-IR)', 'HbA1c', 'Lipid Panel'],
    reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 3.0, maxSolubilityMgMl: 10.0, stabilityDaysReconstituted: 21, saltForm: 'Acetate salt (TFA-free)' },
    reference_pmids: ['25738459', '33473109'],
    'apiSpecs.counterIon': 'Acetate salt (TFA-free)',
  },

  'ss-31': {
    casNumber: '736992-21-5',
    molecularFormula: 'C32H49N9O5',
    molecularWeight: '639.80',
    eliminationHalfLife: '~2–4 hours',
    halfLife: '~2–4 hours',
    pharmacokineticsSummary: 't½: ~2–4 h · Tmax: ~30–60 min · Mitochondria-targeted tetrapeptide (Elamipretide) binding inner-membrane cardiolipin',
    clinicalDosingWindow: 'Daily morning subcutaneous administration (typical clinical trial range 4–40 mg/day; wellness protocols 2–4 mg/day).',
    missedDoseRule: 'Skip missed dose and resume the next morning.',
    mechanisms: [
      'Selectively concentrates in the inner mitochondrial membrane via electrostatic interaction with cardiolipin',
      'Stabilizes electron transport chain supercomplexes (Complexes I–IV) improving ATP synthesis efficiency',
      'Reduces mitochondrial reactive oxygen species (ROS) generation and prevents cytochrome c peroxidase activity'
    ],
    pharmacokinetics: { half_life: '~2–4 hours', tmax: '30–60 minutes', excretion: 'Primarily renal (adjust caution in severe CKD)' },
    drugInteractions: ['No major CYP450 interactions identified; monitor renal function in severe renal impairment.'],
    adverseEffects: {
      veryCommon: ['Injection-site erythema, pruritus, or mild pain (>50% in clinical trials)'],
      common: ['Headache', 'Dizziness'],
      seriousWarnings: ['Hypersensitivity reactions (rare)', 'Investigational status (Phase 2/3 trials)']
    },
    contraindications: ['Severe renal impairment (eGFR < 30 mL/min without dose review)', 'Pregnancy or breastfeeding', 'Known hypersensitivity to elamipretide'],
    recommendedLabs: ['Baseline CMP (eGFR/Creatinine)', 'CBC', 'Optional Lactate / hs-CRP'],
    reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 3.0, maxSolubilityMgMl: 25.0, stabilityDaysReconstituted: 28, saltForm: 'Acetate salt (TFA-free)' },
    reference_pmids: ['24102198', '30315072'],
    'apiSpecs.counterIon': 'Acetate salt (TFA-free)',
  },

  'pt-141': {
    casNumber: '189691-06-3',
    molecularFormula: 'C50H68N14O10',
    molecularWeight: '1025.16',
    eliminationHalfLife: '~2.7 hours',
    halfLife: '~2.7 hours',
    pharmacokineticsSummary: 't½: ~2.7 h · Tmax: 45–60 min · FDA-approved melanocortin receptor agonist (Vyleesi® / NDA 210583) · Max 1 dose/24h, ≤ 8 doses/month',
    clinicalDosingWindow: 'On-demand subcutaneous injection (abdomen or thigh) at least 45 minutes prior to anticipated sexual activity. Maximum 1 dose per 24 hours and 8 doses per month.',
    missedDoseRule: 'On-demand therapy only — do not schedule daily.',
    mechanisms: [
      'Non-selective melanocortin receptor agonist (MC4R > MC1R > MC3R) acting centrally in hypothalamic dopaminergic pathways',
      'Activates endogenous sexual desire/arousal signaling independent of peripheral vascular nitric oxide pathways'
    ],
    pharmacokinetics: { half_life: '~2.7 hours', tmax: '45–60 minutes', bioavailability: '~100% subcutaneous' },
    drugInteractions: ['Oral naltrexone: bremelanotide slows gastric emptying and significantly reduces oral naltrexone bioavailability (avoid co-administration).', 'Antihypertensives: monitor for transient blood pressure elevation (+6/+3 mmHg for up to 12h).'],
    adverseEffects: {
      veryCommon: ['Nausea (~40% — consider antiemetic prophylaxis)', 'Flushing (~20%)', 'Injection-site reactions'],
      common: ['Headache', 'Transient blood pressure increase and heart rate decrease', 'Focal hyperpigmentation with frequent use'],
      seriousWarnings: ['Uncontrolled hypertension or high cardiovascular risk', 'Hyperpigmentation (> 8 doses/month)']
    },
    contraindications: ['Uncontrolled hypertension', 'Known cardiovascular disease', 'Pregnancy', 'Concurrent oral naltrexone'],
    recommendedLabs: ['Baseline blood pressure assessment (clinical vitals)'],
    reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 3.0, maxSolubilityMgMl: 10.0, stabilityDaysReconstituted: 28, saltForm: 'Acetate salt (TFA-free)' },
    reference_pmids: ['31599840'],
    'apiSpecs.counterIon': 'Acetate salt (TFA-free)',
  },

  epithalon: {
    casNumber: '307297-39-8',
    molecularFormula: 'C14H22N4O9',
    molecularWeight: '390.35',
    eliminationHalfLife: '< 1 hour (rapid plasma clearance; epigenetic/pineal effects persist)',
    halfLife: '< 1 hour',
    pharmacokineticsSummary: 't½: < 1 h · Synthetic pineal tetrapeptide (Ala-Glu-Asp-Gly) · Short pulsed cycles (10–20 days, 1–2×/year) · Preclinical/limited human data',
    clinicalDosingWindow: 'Short-course subcutaneous cycle (10–20 consecutive days, morning or evening), repeated 1–2 times per year.',
    missedDoseRule: 'Resume the following day; do not double-dose.',
    mechanisms: [
      'Reported activation of telomerase (hTERT) in somatic cells in vitro (Khavinson et al.)',
      'Modulation of pineal melatonin synthesis and circadian neuroendocrine rhythm'
    ],
    pharmacokinetics: { half_life: '< 1 hour', route_of_administration: ['subcutaneous'] },
    drugInteractions: ['No established CYP450 interactions; theoretical caution with sedatives/melatonin due to circadian modulation.'],
    adverseEffects: {
      veryCommon: ['Mild injection-site redness'],
      common: ['Vivid dreams or transient sleep-schedule shift'],
      seriousWarnings: ['Theoretical telomerase-activation concern in active malignancy', 'Limited modern randomized Western clinical trials']
    },
    contraindications: ['Active malignancy or recent oncology history', 'Pregnancy or breastfeeding'],
    recommendedLabs: ['Baseline CBC & CMP'],
    reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 3.0, maxSolubilityMgMl: 20.0, stabilityDaysReconstituted: 28, saltForm: 'Acetate salt (TFA-free)' },
    reference_pmids: ['14501183'],
    'apiSpecs.counterIon': 'Acetate salt (TFA-free)',
  },
};

const NAD_PROFILE = {
  casNumber: '53-84-9',
  molecularFormula: 'C21H27N7O14P2',
  molecularWeight: '663.43',
  eliminationHalfLife: '~2–6 hours (plasma; intracellular NAD+ pool remains elevated 24–72 h)',
  halfLife: '~2–6 hours (plasma)',
  pharmacokineticsSummary: 't½: ~2–6 h plasma · Essential redox coenzyme (NAD+/NADH) · Slow subcutaneous or buffered injection to minimize local acidity',
  clinicalDosingWindow: 'Morning or early afternoon subcutaneous injection (2–3×/week); avoid late evening to prevent sleep disruption.',
  missedDoseRule: 'Skip missed dose and resume on next scheduled day.',
  mechanisms: [
    'Central redox coenzyme in mitochondrial oxidative phosphorylation and TCA cycle ATP generation',
    'Essential cosubstrate for sirtuins (SIRT1–7), PARPs (DNA repair), and CD38 signaling'
  ],
  pharmacokinetics: { half_life: '~2–6 hours', route_of_administration: ['subcutaneous', 'intravenous'] },
  drugInteractions: ['Insulin / antidiabetics: may modestly enhance insulin sensitivity; monitor glycemia if symptomatic.'],
  adverseEffects: {
    veryCommon: ['Local burning/stinging at injection site (acidic pH — inject slowly)'],
    common: ['Transient chest tightness, flushing, or mild nausea (mainly with rapid IV or high doses)'],
    seriousWarnings: ['Severe local irritation if reconstituted at > 100 mg/mL without buffering']
  },
  contraindications: ['Active malignancy (consult oncology — PARP/cellular proliferation considerations)', 'Pregnancy or breastfeeding'],
  recommendedLabs: ['Intracellular NAD+ / NADH ratio (optional baseline)', 'CMP & Fasting Glucose'],
  reconstitutionSpec: { diluent: 'Bacteriostatic Water (0.9% benzyl alcohol)', maxVialVolumeMl: 10.0, maxSolubilityMgMl: 100.0, stabilityDaysReconstituted: 28, saltForm: 'Free acid / buffered sodium (TFA-free)' },
  reference_pmids: ['31831757'],
  'apiSpecs.counterIon': 'Buffered free acid / sodium (TFA-free)',
};

ENRICHMENTS.nad = NAD_PROFILE;
ENRICHMENTS['nad-plus'] = NAD_PROFILE;

async function main() {
  const db = initDb();
  const now = new Date().toISOString();
  let updated = 0;

  for (const [docId, payload] of Object.entries(ENRICHMENTS)) {
    const ref = db.collection('products').doc(docId);
    const snap = await ref.get();
    if (!snap.exists) {
      console.log(`⏭️  Skipped ${docId} (not found)`);
      continue;
    }
    await ref.update({ ...payload, updatedAt: now });
    console.log(`✅ Enriched products/${docId}`);
    updated += 1;
  }

  console.log(`\n🎉 Enriched ${updated} top peptide datasheets in Firestore.\n`);
  process.exit(0);
}

main().catch(err => {
  console.error('Enrichment failed:', err);
  process.exit(1);
});
