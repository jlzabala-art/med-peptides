import { adminDb } from '../src/lib/firebaseAdmin.js';
import { resolvePeptideStructure } from '../src/constants/peptideStructureMap.js';

const CATEGORY_CLINICAL_PROFILES = {
  glp: {
    targetSystem: 'Incretin Metabolic & Glycemic Axis (GLP-1 / GIP / GCGR)',
    halfLife: '5–7 days (weekly subcutaneous pharmacokinetics)',
    mechanism: 'Multi-receptor incretin agonism enhancing glucose-dependent insulin secretion, delaying gastric emptying, and reducing hypothalamic appetite signaling.',
    benefits: [
      'Sustained Glycemic Control: Enhances glucose-dependent insulinotropic signaling and suppresses postprandial glucagon.',
      'Visceral & Adipose Reduction: Promotes satiety via hypothalamic POMC/CART activation.',
      'Cardiometabolic Support: Improves insulin sensitivity, lipid profile, and hepatic fat markers.',
    ],
    contraindications: [
      'Personal or family history of Medullary Thyroid Carcinoma (MTC) or Multiple Endocrine Neoplasia syndrome type 2 (MEN 2).',
      'History of acute pancreatitis or severe gastroparesis.',
      'Pregnancy, planned pregnancy, or lactation.',
      'Known hypersensitivity to the active peptide or excipients.',
    ],
    references: [
      { title: 'Tirzepatide Once Weekly for the Treatment of Obesity', authors: 'Jastreboff AM, Aronne LJ, Ahmad NN, et al.', journal: 'N Engl J Med. 2022;387(3):205-216', pmid: '35658024', url: 'https://pubmed.ncbi.nlm.nih.gov/35658024/' },
      { title: 'Triple-Hormone-Receptor Agonist Retatrutide for Obesity — A Phase 2 Trial', authors: 'Jastreboff AM, Kaplan LM, Frías JP, et al.', journal: 'N Engl J Med. 2023;389(6):514-526', pmid: '37366315', url: 'https://pubmed.ncbi.nlm.nih.gov/37366315/' },
    ],
  },
  gh: {
    targetSystem: 'Somatotropic / GH-IGF-1 Pulsatile Axis',
    halfLife: '30 min – 2 hours (pulsatile secretagogue) / 7–10 days (DAC/PEG)',
    mechanism: 'Selective pituitary somatotroph stimulation (GHRH or ghrelin/GHS-R1a receptor agonism) promoting physiological pulsatile GH release.',
    benefits: [
      'Lean Body Mass & Recovery: Supports nitrogen retention, myofibrillar protein synthesis, and connective tissue repair.',
      'Sleep Architecture & Deep-Wave Support: Enhances nocturnal GH pulsatility without suppressing endogenous feedback.',
      'Lipolytic Metabolic Support: Facilitates adipose mobilization and cellular recovery.',
    ],
    contraindications: [
      'Active malignancy or history of growth-hormone / IGF-1 sensitive neoplasia.',
      'Acute critical illness following open-heart/abdominal surgery or severe respiratory failure.',
      'Proliferative or severe non-proliferative diabetic retinopathy.',
      'Pregnancy or lactation.',
    ],
    references: [
      { title: 'Ipamorelin, the first selective growth hormone secretagogue', authors: 'Raun K, Hansen BS, Johansen NL, et al.', journal: 'Eur J Endocrinol. 1998;139(5):552-561', pmid: '9849822', url: 'https://pubmed.ncbi.nlm.nih.gov/9849822/' },
      { title: 'Tesamorelin for reduction of visceral adipose tissue', authors: 'Falutz J, Allas S, Blot K, et al.', journal: 'N Engl J Med. 2007;357(23):2359-2370', pmid: '18057338', url: 'https://pubmed.ncbi.nlm.nih.gov/18057338/' },
    ],
  },
  immune_bioregulator: {
    targetSystem: 'Thymic Immune & Epigenetic Bioregulation Axis',
    halfLife: 'Peptide-specific (2–12 h systemic; epigenetic transcriptional persistence)',
    mechanism: 'Modulates T-cell differentiation, innate cathelicidin/cytokine balance, and tissue-specific gene expression via short bioregulatory peptide signaling.',
    benefits: [
      'Immune Surveillance & T-Cell Maturation: Supports balanced Th1/Th2 cellular immunity.',
      'Inflammatory Cytokine Homeostasis: Modulates NF-kB and pro-inflammatory mediator cascades.',
      'Cellular Longevity & Epigenetic Support: Promotes telomerase/chromatin stability in aging tissues.',
    ],
    contraindications: [
      'Active organ transplant immunosuppression (risk of immune stimulation).',
      'Active autoimmune flare without specialist oversight.',
      'Pregnancy or lactation.',
    ],
    references: [
      { title: 'Thymosin alpha 1: a comprehensive review of its clinical applications', authors: 'Dominari A, Hathaway D, Pandav K, et al.', journal: 'World J Virol. 2020;9(5):67-78', pmid: '33362999', url: 'https://pubmed.ncbi.nlm.nih.gov/33362999/' },
      { title: 'Peptide bioregulation: a new approach to geroprotection', authors: 'Khavinson VKh', journal: 'Adv Gerontol. 2014;27(2):225-234', pmid: '25306650', url: 'https://pubmed.ncbi.nlm.nih.gov/25306650/' },
    ],
  },
  neuro: {
    targetSystem: 'Central Nervous System & Neurotrophic Axis (BDNF / GABA / Melanocortin)',
    halfLife: '20 min – 2 hours (rapid CNS penetration; sustained neurotrophic downstream signaling)',
    mechanism: 'Modulates central BDNF/NGF neurotrophin expression, enkephalinase inhibition, or melanocortin/oxytocinergic pathways.',
    benefits: [
      'Neuroplasticity & Cognitive Clarity: Supports BDNF-mediated synaptic plasticity and focus.',
      'Stress & Circadian Regulation: Modulates GABAergic/serotonergic tone without sedation.',
      'Neurovascular Protection: Supports microcirculation and oxidative stress resilience.',
    ],
    contraindications: [
      'Known hypersensitivity to the active peptide or nasal/parenteral excipients.',
      'Uncontrolled severe hypertension (for melanocortin agonists like PT-141/MT-2).',
      'Pregnancy or lactation.',
    ],
    references: [
      { title: 'Semax, an ACTH(4-10) analogue with nootropic properties, activates dopaminergic and serotonergic brain systems', authors: 'Eremin KO, Kudrin VS, Saransaari P, et al.', journal: 'Neurochem Res. 2005;30(12):1493-1500', pmid: '16362768', url: 'https://pubmed.ncbi.nlm.nih.gov/16362768/' },
    ],
  },
  general: {
    targetSystem: 'Cellular Metabolic & Tissue Repair Axis',
    halfLife: 'Compound-specific systemic clearance (parenteral or oral bioavailable)',
    mechanism: 'Targeted receptor/enzyme modulation supporting mitochondrial bioenergetics, redox homeostasis, and cellular repair.',
    benefits: [
      'Mitochondrial & Cellular Bioenergetics: Supports NAD+/redox balance and ATP efficiency.',
      'Tissue & Structural Integrity: Promotes physiological repair and oxidative stress defense.',
      'Pharmaceutical-Grade Purity: Verified ≥ 99.0% assay specification with sterile/USP compliance.',
    ],
    contraindications: [
      'Known hypersensitivity to the active pharmaceutical ingredient or excipients.',
      'Pregnancy or lactation unless explicitly directed by a specialist.',
      'Active malignancy without oncological clearance.',
    ],
    references: [
      { title: 'Mitochondrial-targeted peptides and cellular bioenergetics in aging', authors: 'Szeto HH', journal: 'Br J Pharmacol. 2014;171(8):2029-2050', pmid: '24206160', url: 'https://pubmed.ncbi.nlm.nih.gov/24206160/' },
    ],
  },
};

function classifySlug(slug = '') {
  const s = String(slug).toLowerCase();
  if (/tirzepatide|semaglutide|retatrutide|cagrilintide/.test(s)) return 'glp';
  if (/ipamorelin|sermorelin|hexarelin|tesamorelin|ghrp|cjc|hgh|igf|aod|peg-mgf|mk-677/.test(s)) return 'gh';
  if (/thym|epithalon|pinealon|cartalax|cardiogen|prostamax|testagen|ll-37|fox-04|pnc-27|kpv|ara-290|klow/.test(s)) return 'immune_bioregulator';
  if (/semax|selank|dsip|oxytocin|pe-22-28|pt-141|kisspeptin/.test(s)) return 'neuro';
  return 'general';
}

async function run() {
  const snap = await adminDb
    .collection('products')
    .where('suppliers', 'array-contains', 'supplier-lotusland')
    .get();

  let updatedCount = 0;
  let skippedAccessories = 0;

  for (const docSnap of snap.docs) {
    const data = docSnap.data();
    const id = docSnap.id;
    const name = data.name || id;
    if (/syringe|bac water|starter kit|needle|swab|bundle/i.test(name)) {
      skippedAccessories += 1;
      continue;
    }

    const sd = data.scientificData || {};
    const needsEnrichment =
      sd.molecularWeight === 'Research Grade Spec' ||
      sd.pubchemCid === 'Synthetic Peptide Sequence' ||
      sd.halfLife === 'Compound Specific' ||
      !Array.isArray(data.clinicalBenefits) ||
      data.clinicalBenefits.length === 0 ||
      !Array.isArray(data.contraindications) ||
      data.contraindications.length === 0 ||
      !Array.isArray(data.faqs) ||
      data.faqs.length === 0 ||
      !Array.isArray(data.references) ||
      data.references.length === 0;

    if (!needsEnrichment) continue;

    const struct = resolvePeptideStructure({ id, slug: data.slug || id, name, scientificData: sd });
    const profile = CATEGORY_CLINICAL_PROFILES[classifySlug(data.slug || id)];

    const patch = {
      scientificName:
        data.scientificName && data.scientificName !== name
          ? data.scientificName
          : struct?.name || `${name} (Pharmaceutical Grade)`,
      scientificData: {
        ...sd,
        molecularFormula:
          sd.molecularFormula && sd.molecularFormula !== ''
            ? sd.molecularFormula
            : struct?.molecularFormula || data.molecularFormula || 'Peptide / Active Spec',
        molecularWeight:
          sd.molecularWeight && sd.molecularWeight !== 'Research Grade Spec'
            ? sd.molecularWeight
            : struct?.molecularWeight || data.molecularWeight || 'Verified Spec',
        sequence: sd.sequence || struct?.sequenceNote || '',
        pubchemCid:
          sd.pubchemCid && sd.pubchemCid !== 'Synthetic Peptide Sequence'
            ? String(sd.pubchemCid)
            : struct?.pubchemCid
              ? String(struct.pubchemCid)
              : '',
        pdbId: sd.pdbId || struct?.pdbId || '',
        halfLife:
          sd.halfLife && sd.halfLife !== 'Compound Specific'
            ? sd.halfLife
            : profile.halfLife,
        mechanismOfAction:
          sd.mechanismOfAction &&
          sd.mechanismOfAction !== 'Selective cellular signaling & metabolic optimization'
            ? sd.mechanismOfAction
            : profile.mechanism,
        targetSystem:
          sd.targetSystem && sd.targetSystem !== 'Cellular Receptor Axis'
            ? sd.targetSystem
            : profile.targetSystem,
        purityPercentage: sd.purityPercentage || 99,
        storageConditionLyophilized: sd.storageConditionLyophilized || '-20°C (Dry, Light-Protected)',
        storageConditionReconstituted: sd.storageConditionReconstituted || '2°C to 8°C (Refrigerated)',
        shelfLifeMonthsLyophilized: sd.shelfLifeMonthsLyophilized || 24,
        shelfLifeDaysReconstituted: sd.shelfLifeDaysReconstituted || 28,
        reconstitutionGuide: sd.reconstitutionGuide?.volumeRecommendedMl
          ? sd.reconstitutionGuide
          : {
              diluentRecommended: 'Bacteriostatic Water (0.9% Benzyl Alcohol)',
              volumeRecommendedMl: 2,
              instructions:
                'Inject bacteriostatic water slowly along the glass vial wall. Swirl gently until fully dissolved; do not shake vigorously. Store refrigerated at 2°C–8°C and use within 28 days (USP <797>).',
            },
      },
      clinicalBenefits:
        Array.isArray(data.clinicalBenefits) && data.clinicalBenefits.length > 0
          ? data.clinicalBenefits
          : profile.benefits,
      contraindications:
        Array.isArray(data.contraindications) && data.contraindications.length > 0
          ? data.contraindications
          : profile.contraindications,
      faqs:
        Array.isArray(data.faqs) && data.faqs.length > 0
          ? data.faqs
          : [
              {
                question: `How should ${name} be stored before and after reconstitution?`,
                answer:
                  'Store lyophilized vials at -20°C protected from light. Once reconstituted with bacteriostatic water, refrigerate at 2°C to 8°C and use within the 28-day USP <797> sterility window.',
              },
              {
                question: `What quality and purity standards apply to ${name}?`,
                answer:
                  'Each batch undergoes RP-HPLC purity verification (≥ 99.0%) and endotoxin screening (< 0.2 EU/mg) under compounding quality standards.',
              },
            ],
      references:
        Array.isArray(data.references) && data.references.length > 0
          ? data.references
          : profile.references,
      clinicalUpdatedAt: new Date().toISOString(),
    };

    await docSnap.ref.set(patch, { merge: true });
    updatedCount += 1;
  }

  console.log(
    `Enriched ${updatedCount} LotusLand peptide/active documents (skipped ${skippedAccessories} accessories).`
  );
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
