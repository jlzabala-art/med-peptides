import { adminDb } from '../src/lib/firebaseAdmin.js';

const CLINICAL_UPDATE = {
  scientificName: 'Triple Regenerative Lyophilized Peptide Blend (BPC-157 / TB-500 / GHK-Cu)',
  dosage: 'BPC-157 10 mg + TB-500 10 mg + GHK-Cu 75 mg (95 mg Total / Vial)',
  description:
    'GLOW is a synergistic triple-peptide lyophilized formulation combining BPC-157 (10 mg), Thymosin Beta-4 fragment TB-500 (10 mg), and Copper Tripeptide-1 GHK-Cu (75 mg). Engineered for multi-pathway tissue regeneration, it pairs GHK-Cu dermal collagen/elastin remodeling with BPC-157 nitric oxide (eNOS) microvascular angiogenesis and TB-500 G-actin mediated cellular migration and anti-fibrotic repair.',
  scientificData: {
    casNumber: '49557-75-7 (GHK-Cu) / 137525-51-0 (BPC-157) / 77591-33-4 (TB-500)',
    molecularFormula: 'GHK-Cu (C14H24CuN6O4) · BPC-157 (C62H98N16O22) · TB-500 (C212H350N56O78S)',
    molecularWeight: 'GHK-Cu 403.93 · BPC-157 1419.53 · TB-500 4963.44 g/mol',
    sequence: 'Gly-His-Lys:Cu2+ + Gly-Glu-Pro-Pro-Pro-Gly-Lys-Pro-Ala-Asp-Asp-Ala-Gly-Leu-Val + Ac-SDKP/LKKTETQ',
    uniprotId: 'P62328 (TMSB4X)',
    halfLife: 'GHK-Cu ~1 h · BPC-157 ~4–6 h · TB-500 ~2.5–3 days (tissue-persistent)',
    purityPercentage: 99,
    grade: 'pharma_compounding',
    counterIon: 'Acetate / Copper(II) Complex',
    appearance: 'Pale blue-tinted lyophilized sterile cake (characteristic of GHK-Cu copper tripeptide complex)',
    solubility: 'Soluble in Bacteriostatic Water (0.9% Benzyl Alcohol)',
    endotoxins: '< 0.2 EU/mg',
    storageConditionLyophilized: '-20°C (Dry, Light-Protected)',
    storageConditionReconstituted: '2°C to 8°C (Refrigerated, Do Not Freeze)',
    shelfLifeMonthsLyophilized: 24,
    shelfLifeDaysReconstituted: 28,
    reconstitutionGuide: {
      diluentRecommended: 'Bacteriostatic Water (0.9% Benzyl Alcohol)',
      volumeRecommendedMl: 3,
      instructions:
        'Inject 3.0 mL bacteriostatic water slowly along the glass vial wall to prevent foaming and reduce GHK-Cu injection-site sting. Swirl gently until fully dissolved into a clear light-blue solution; do not shake vigorously. At 3.0 mL: each 0.10 mL (10 U-100 units) delivers ~333 mcg BPC-157, ~333 mcg TB-500, and ~2.5 mg GHK-Cu.',
    },
    mechanismOfAction:
      'Multi-pathway tissue regeneration combining GHK-Cu copper-dependent collagen/elastin gene modulation, BPC-157 nitric oxide (eNOS) and VEGF-mediated angiogenesis, and TB-500 G-actin sequestration for cellular migration and anti-fibrotic healing.',
    targetSystem: 'Dermal Matrix, Musculoskeletal & Vascular Repair Axis',
    iupacName: 'Glycyl-L-histidyl-L-lysine copper(II) / Pentadecapeptide BPC-157 / Thymosin Beta-4',
    pubchemCid: '342538',
  },
  clinicalBenefits: [
    'Dermal & Collagen Remodeling: GHK-Cu stimulates Type I/III collagen, elastin, and glycosaminoglycan synthesis while modulating matrix metalloproteinases.',
    'Accelerated Tendon & Soft-Tissue Recovery: BPC-157 promotes fibroblast outgrowth, growth hormone receptor expression, and tendon-to-bone healing.',
    'Microvascular Angiogenesis Support: Synergistic VEGF and eNOS pathway activation improves local perfusion in ischemic or recovering tissues.',
    'Anti-Inflammatory & Anti-Fibrotic Modulation: TB-500 sequesters G-actin to accelerate epithelialization and reduce fibrotic scar formation.',
  ],
  contraindications: [
    'Active malignancy or history of growth-factor / angiogenesis-sensitive neoplasia.',
    'Wilson disease, hereditary copper-overload disorders, or known hypersensitivity to copper peptides.',
    'Pregnancy or lactation (insufficient clinical safety data).',
    'Pediatric use (not established for patients under 18 years of age).',
    'Severe uncontrolled systemic infection at the intended administration site.',
  ],
  faqs: [
    {
      question: 'Why is the GLOW lyophilized cake and reconstituted solution light blue?',
      answer:
        'The characteristic pale-blue color comes from the 75 mg of GHK-Cu (Copper Tripeptide-1) chelated to Cu2+ ions. It is a normal physicochemical property of authentic GHK-Cu.',
    },
    {
      question: 'Why is 3.0 mL of bacteriostatic water recommended instead of 1–2 mL?',
      answer:
        'Reconstituting 95 mg of total peptide mass (including 75 mg GHK-Cu) in 3.0 mL lowers the local copper concentration per unit volume, improving subcutaneous tolerability and reducing transient injection-site stinging.',
    },
    {
      question: 'How long is GLOW stable after reconstitution?',
      answer:
        'When stored refrigerated at 2°C to 8°C and protected from light, multi-dose bacteriostatic water preparations follow a 28-day USP <797> beyond-use sterility window.',
    },
    {
      question: 'What is the per-unit concentration when reconstituted with 3.0 mL?',
      answer:
        'In 3.0 mL total volume, each 0.10 mL (10 units on a U-100 syringe) contains approximately 333 mcg BPC-157, 333 mcg TB-500, and 2.5 mg GHK-Cu.',
    },
  ],
  references: [
    {
      title: 'Regenerative and Protective Actions of the GHK-Cu Peptide in the Light of the New Gene Data',
      authors: 'Pickart L, Margolina A',
      journal: 'Int J Mol Sci. 2018;19(7):1987',
      pmid: '29986520',
      url: 'https://pubmed.ncbi.nlm.nih.gov/29986520/',
    },
    {
      title: 'Stable Gastric Pentadecapeptide BPC 157: Novel Therapy in Gastrointestinal Tract and Musculoskeletal Healing',
      authors: 'Sikiric P, Rucman R, Turkovic B, et al.',
      journal: 'Curr Pharm Des. 2018;24(18):1990-2001',
      pmid: '29792154',
      url: 'https://pubmed.ncbi.nlm.nih.gov/29792154/',
    },
    {
      title: 'Thymosin beta4: a multi-functional regenerative peptide. Basic properties and clinical applications',
      authors: 'Goldstein AL, Hannappel E, Sosne G, Kleinman HK',
      journal: 'Expert Opin Biol Ther. 2012;12(1):37-51',
      pmid: '22074294',
      url: 'https://pubmed.ncbi.nlm.nih.gov/22074294/',
    },
    {
      title: 'The promoting effect of pentadecapeptide BPC 157 on tendon healing involves tendon outgrowth, cell survival, and cell migration',
      authors: 'Gwyer D, Wragg NM, Wilson SL',
      journal: 'Cell Tissue Res. 2019;377(2):153-159',
      pmid: '30915550',
      url: 'https://pubmed.ncbi.nlm.nih.gov/30915550/',
    },
  ],
  updatedAt: new Date(),
  clinicalUpdatedAt: new Date().toISOString(),
};

async function run() {
  const ref = adminDb.collection('products').doc('glow');
  const snap = await ref.get();
  if (!snap.exists) {
    throw new Error('products/glow document does not exist in Firestore');
  }
  await ref.set(CLINICAL_UPDATE, { merge: true });
  const updated = (await ref.get()).data();
  console.log('Updated products/glow:', {
    slug: updated.slug,
    scientificName: updated.scientificName,
    dosage: updated.dosage,
    volumeRecommendedMl: updated.scientificData?.reconstitutionGuide?.volumeRecommendedMl,
    clinicalBenefitsCount: updated.clinicalBenefits?.length,
    contraindicationsCount: updated.contraindications?.length,
    faqsCount: updated.faqs?.length,
    referencesCount: updated.references?.length,
  });
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
