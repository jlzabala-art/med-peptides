/**
 * Reference chemical structure metadata for flagship Atlas Health peptides & bio-actives.
 * Used as fallback when Firestore product documents do not yet carry explicit
 * `smiles` or `pdbId` fields.
 */
export const PEPTIDE_STRUCTURE_MAP = Object.freeze({
  'bpc-157': {
    name: 'BPC-157 (Pentadecapeptide)',
    smiles: 'CC(C)CC(NC(=O)C(CCCNC(=N)N)NC(=O)C(CC(=O)O)NC(=O)C(CC(=O)N)NC(=O)C(CCCCN)NC(=O)C(CC(C)C)NC(=O)C(CC1=CNC2=CC=CC=C12)NC(=O)C(CCC(=O)O)NC(=O)C(CCCNC(=N)N)NC(=O)C(C)NC(=O)C(CC1=CC=CC=C1)NC(=O)C(CO)NC(=O)C(CC(=O)O)NC(=O)C1CCCN1)C(=O)O',
    pdbId: null,
    pubchemCid: 9941957,
    molecularFormula: 'C62H98N16O22',
    molecularWeight: '1419.53 g/mol',
    sequenceNote: 'Gly-Glu-Pro-Pro-Pro-Gly-Lys-Pro-Ala-Asp-Asp-Ala-Gly-Leu-Val',
  },
  'semax': {
    name: 'Semax (ACTH 4-10 Analog)',
    smiles: 'CSCCC(NC(=O)C(CC(=O)O)NC(=O)C(CCC(=O)O)NC(=O)C(CC1=CNC=N1)NC(=O)C(CC1=CC=CC=C1)NC(=O)C(CCCNC(=N)N)N)C(=O)N1CCCC1C(=O)NCC(=O)N1CCCC1C(=O)O',
    pdbId: null,
    pubchemCid: 122178,
    molecularFormula: 'C37H51N9O10S',
    molecularWeight: '813.92 g/mol',
    sequenceNote: 'Met-Glu-His-Phe-Pro-Gly-Pro',
  },
  'selank': {
    name: 'Selank (Tuftsin Analog)',
    smiles: 'CC(O)C(N)C(=O)NC(CCCCN)C(=O)N1CCCC1C(=O)NC(CCCNC(=N)N)C(=O)N1CCCC1C(=O)NCC(=O)N1CCCC1C(=O)O',
    pdbId: null,
    pubchemCid: 11765600,
    molecularFormula: 'C33H57N11O9',
    molecularWeight: '751.87 g/mol',
    sequenceNote: 'Thr-Lys-Pro-Arg-Pro-Gly-Pro',
  },
  'ghk-cu': {
    name: 'GHK-Cu (Copper Tripeptide-1)',
    smiles: 'NCC(=O)NC(CC1=CNC=N1)C(=O)NC(CCCCN)C(=O)O.[Cu]',
    pdbId: null,
    pubchemCid: 342538,
    molecularFormula: 'C14H24CuN6O4',
    molecularWeight: '403.93 g/mol',
    sequenceNote: 'Gly-His-Lys · Cu2+ Complex',
  },
  'epitalon': {
    name: 'Epitalon (Epithalamin Tetrapeptide)',
    smiles: 'CC(N)C(=O)NC(CCC(=O)O)C(=O)NC(CC(=O)O)C(=O)NCC(=O)O',
    pdbId: null,
    pubchemCid: 219042,
    molecularFormula: 'C14H22N4O9',
    molecularWeight: '390.35 g/mol',
    sequenceNote: 'Ala-Glu-Asp-Gly',
  },
  'kpv': {
    name: 'KPV (Alpha-MSH Tripeptide)',
    smiles: 'CC(C)C(NC(=O)C1CCCN1C(=O)C(N)CCCCN)C(=O)O',
    pdbId: null,
    pubchemCid: 125672,
    molecularFormula: 'C16H30N4O4',
    molecularWeight: '342.43 g/mol',
    sequenceNote: 'Lys-Pro-Val',
  },
  'nad': {
    name: 'NAD+ (Nicotinamide Adenine Dinucleotide)',
    smiles: 'NC(=O)c1ccc[n+](c1)[C@@H]1O[C@H](COP(=O)(O)OP(=O)(O)OC[C@H]2O[C@@H](n3cnc4c(N)ncnc43)[C@H](O)[C@@H]2O)[C@@H](O)[C@H]1O',
    pdbId: null,
    pubchemCid: 5893,
    molecularFormula: 'C21H27N7O14P2',
    molecularWeight: '663.43 g/mol',
    sequenceNote: 'Coenzyme Dinucleotide',
  },
  'nad-plus': {
    name: 'NAD+ (Nicotinamide Adenine Dinucleotide)',
    smiles: 'NC(=O)c1ccc[n+](c1)[C@@H]1O[C@H](COP(=O)(O)OP(=O)(O)OC[C@H]2O[C@@H](n3cnc4c(N)ncnc43)[C@H](O)[C@@H]2O)[C@@H](O)[C@H]1O',
    pdbId: null,
    pubchemCid: 5893,
    molecularFormula: 'C21H27N7O14P2',
    molecularWeight: '663.43 g/mol',
    sequenceNote: 'Coenzyme Dinucleotide',
  },
  'glutathione': {
    name: 'Glutathione (Reduced GSH)',
    smiles: 'N[C@@H](CCC(=O)N[C@@H](CS)C(=O)NCC(=O)O)C(=O)O',
    pdbId: null,
    pubchemCid: 124886,
    molecularFormula: 'C10H17N3O6S',
    molecularWeight: '307.32 g/mol',
    sequenceNote: 'gamma-L-Glu-L-Cys-Gly',
  },
  'pt-141': {
    name: 'Bremelanotide (PT-141)',
    smiles: 'CCCCC(NC(=O)C)C(=O)NC1CC(=O)NCCCC(NC(=O)C(CC2=CNC3=CC=CC=C23)NC(=O)C(CCCNC(=N)N)NC(=O)C(CC2=CC=CC=C2)NC(=O)C(CC2=CNC=N2)NC1=O)C(=O)O',
    pdbId: null,
    pubchemCid: 9941379,
    molecularFormula: 'C50H68N14O10',
    molecularWeight: '1025.18 g/mol',
    sequenceNote: 'Cyclic Melanocortin Heptapeptide',
  },
  'bremelanotide': {
    name: 'Bremelanotide (PT-141)',
    smiles: 'CCCCC(NC(=O)C)C(=O)NC1CC(=O)NCCCC(NC(=O)C(CC2=CNC3=CC=CC=C23)NC(=O)C(CCCNC(=N)N)NC(=O)C(CC2=CC=CC=C2)NC(=O)C(CC2=CNC=N2)NC1=O)C(=O)O',
    pdbId: null,
    pubchemCid: 9941379,
    molecularFormula: 'C50H68N14O10',
    molecularWeight: '1025.18 g/mol',
    sequenceNote: 'Cyclic Melanocortin Heptapeptide',
  },
  'dsip': {
    name: 'DSIP (Delta Sleep-Inducing Peptide)',
    smiles: 'CC(=O)NC(CC1=CNC2=CC=CC=C12)C(=O)NCC(=O)NCC(=O)NC(CC(=O)O)C(=O)NC(C)C(=O)NCC(=O)NC(CO)C(=O)NCC(=O)NC(CCC(=O)O)C(=O)O',
    pdbId: null,
    pubchemCid: 68816,
    molecularFormula: 'C35H48N10O15',
    molecularWeight: '848.81 g/mol',
    sequenceNote: 'Trp-Ala-Gly-Gly-Asp-Ala-Ser-Gly-Glu',
  },
  'ipamorelin': {
    name: 'Ipamorelin',
    smiles: 'CC(C)(N)C(=O)NC(CC1=CNC=N1)C(=O)NC(CC1=CC2=CC=CC=C2C=C1)C(=O)NC(CC1=CC=CC=C1)C(=O)NC(CCCCN)C(=O)N',
    pdbId: null,
    pubchemCid: 9831659,
    molecularFormula: 'C38H49N9O5',
    molecularWeight: '711.85 g/mol',
    sequenceNote: 'Aib-His-D-2-Nal-D-Phe-Lys-NH2',
  },
  'ss-31': {
    name: 'Elamipretide (SS-31)',
    smiles: 'CC1=CC(C)=C(CC(N)C(=O)NC(CCCNC(=N)N)C(=O)NC(CC2=CC=CC=C2)C(=O)NC(CCCCN)C(=O)N)C(C)=C1O',
    pdbId: null,
    pubchemCid: 11764719,
    molecularFormula: 'C32H49N9O5',
    molecularWeight: '639.79 g/mol',
    sequenceNote: 'D-Arg-2,6-dimethylTyr-Lys-Phe-NH2',
  },
  'elamipretide': {
    name: 'Elamipretide (SS-31)',
    smiles: 'CC1=CC(C)=C(CC(N)C(=O)NC(CCCNC(=N)N)C(=O)NC(CC2=CC=CC=C2)C(=O)NC(CCCCN)C(=O)N)C(C)=C1O',
    pdbId: null,
    pubchemCid: 11764719,
    molecularFormula: 'C32H49N9O5',
    molecularWeight: '639.79 g/mol',
    sequenceNote: 'D-Arg-2,6-dimethylTyr-Lys-Phe-NH2',
  },
  'semaglutide': {
    name: 'Semaglutide (GLP-1 Receptor Agonist)',
    smiles: null,
    pdbId: '7KI0',
    pubchemCid: 56843331,
    molecularFormula: 'C187H291N45O59',
    molecularWeight: '4113.58 g/mol',
    sequenceNote: '31-aa Acylated GLP-1 Analog',
  },
  'tirzepatide': {
    name: 'Tirzepatide (Dual GIP/GLP-1 Agonist)',
    smiles: null,
    pdbId: '7FIM',
    pubchemCid: 156588324,
    molecularFormula: 'C225H348N48O68',
    molecularWeight: '4813.45 g/mol',
    sequenceNote: '39-aa Dual Incretin Polypeptide',
  },
  'retatrutide': {
    name: 'Retatrutide (Triple GIP/GLP-1/Glucagon Agonist)',
    smiles: null,
    pdbId: '8HJA',
    pubchemCid: 170815295,
    molecularFormula: 'C221H342N46O68',
    molecularWeight: '4731.33 g/mol',
    sequenceNote: '39-aa Triple Receptor Agonist',
  },
  'tb-500': {
    name: 'TB-500 (Thymosin Beta-4 Fragment)',
    smiles: null,
    pdbId: '1HJ0',
    pubchemCid: 16132341,
    molecularFormula: 'C212H350N56O78S',
    molecularWeight: '4963.44 g/mol',
    sequenceNote: '43-aa Actin-Sequestering Peptide',
  },
  'thymosin-beta-4': {
    name: 'Thymosin Beta-4 (TB-500)',
    smiles: null,
    pdbId: '1HJ0',
    pubchemCid: 16132341,
    molecularFormula: 'C212H350N56O78S',
    molecularWeight: '4963.44 g/mol',
    sequenceNote: '43-aa Actin-Sequestering Peptide',
  },
  'mots-c': {
    name: 'MOTS-c (Mitochondrial-Derived Peptide)',
    smiles: null,
    pdbId: null,
    pubchemCid: 146675088,
    molecularFormula: 'C101H152N28O22S2',
    molecularWeight: '2174.60 g/mol',
    sequenceNote: 'Met-Arg-Trp-Gln-Glu-Met-Gly-Tyr-Ile-Phe-Tyr-Pro-Arg-Lys-Leu-Arg',
  },
  'cjc-1295': {
    name: 'CJC-1295 (Modified GRF 1-29)',
    smiles: null,
    pdbId: null,
    pubchemCid: 91976842,
    molecularFormula: 'C152H252N44O42',
    molecularWeight: '3367.90 g/mol',
    sequenceNote: '29-aa GHRH Analog',
  },
  'melanotan-2': {
    name: 'Melanotan II (MT-II)',
    smiles: 'CCCCC(NC(=O)C)C(=O)NC1CC(=O)NCCCC(NC(=O)C(CC2=CNC3=CC=CC=C23)NC(=O)C(CCCNC(=N)N)NC(=O)C(CC2=CC=CC=C2)NC(=O)C(CC2=CNC=N2)NC1=O)C(=O)N',
    pdbId: null,
    pubchemCid: 92432,
    molecularFormula: 'C50H69N15O9',
    molecularWeight: '1024.18 g/mol',
    sequenceNote: 'Cyclic Melanocortin Heptapeptide Amide',
  },
  'glow': {
    name: 'GLOW (BPC-157 / TB-500 / GHK-Cu Triple Blend)',
    smiles: 'NCC(=O)NC(CC1=CNC=N1)C(=O)NC(CCCCN)C(=O)O.[Cu]',
    pdbId: null,
    pubchemCid: 342538,
    molecularFormula: 'C14H24CuN6O4 (GHK-Cu complex) + BPC-157 + TB-500',
    molecularWeight: '403.93 g/mol (GHK-Cu) · 1419.53 g/mol (BPC-157) · 4963.44 g/mol (TB-500)',
    sequenceNote: 'Triple Blend: BPC-157 (10 mg) + TB-500 (10 mg) + GHK-Cu (75 mg)',
  },
});

function normalizeKey(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/\+/g, '-plus')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Resolves 2D/3D structural metadata for a peptide product.
 * Prefers explicit Firestore fields (`smiles`, `pdbId`, `scientificData`),
 * then falls back to normalized slug/name matching against PEPTIDE_STRUCTURE_MAP.
 * Returns null when no structural metadata is available.
 */
export function resolvePeptideStructure(product) {
  if (!product || typeof product !== 'object') return null;

  const sci = product.scientificData || {};
  const explicitSmiles = product.smiles || sci.smiles || null;
  const explicitPdb = product.pdbId || sci.pdbId || null;
  const explicitCid = product.pubchemCid || sci.cid || null;

  const candidates = [
    normalizeKey(product.slug),
    normalizeKey(product.id),
    normalizeKey(product.name),
    normalizeKey(product.scientificName),
  ].filter(Boolean);

  let mapped = null;
  for (const key of candidates) {
    if (PEPTIDE_STRUCTURE_MAP[key]) {
      mapped = PEPTIDE_STRUCTURE_MAP[key];
      break;
    }
    const partial = Object.keys(PEPTIDE_STRUCTURE_MAP).find(
      (mapKey) => key.includes(mapKey) || mapKey.includes(key)
    );
    if (partial) {
      mapped = PEPTIDE_STRUCTURE_MAP[partial];
      break;
    }
  }

  if (!mapped && !explicitSmiles && !explicitPdb) {
    return null;
  }

  return {
    name: product.name || mapped?.name || 'Peptide Structure',
    smiles: explicitSmiles || mapped?.smiles || null,
    pdbId: explicitPdb || mapped?.pdbId || null,
    pubchemCid: explicitCid || mapped?.pubchemCid || null,
    molecularFormula: sci.molecularFormula || product.molecularFormula || mapped?.molecularFormula || null,
    molecularWeight:
      (sci.molecularWeight ? `${sci.molecularWeight} g/mol` : null) ||
      product.molecularWeight ||
      mapped?.molecularWeight ||
      null,
    sequenceNote: product.sequenceNote || mapped?.sequenceNote || null,
  };
}
