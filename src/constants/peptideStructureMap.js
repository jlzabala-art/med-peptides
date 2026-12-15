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
  'klow-peptide': {
    name: 'KLOW (BPC-157 / TB-500 / GHK-Cu / KPV Quad Blend)',
    smiles: 'NCC(=O)NC(CC1=CNC=N1)C(=O)NC(CCCCN)C(=O)O.[Cu]',
    pdbId: null,
    pubchemCid: 342538,
    molecularFormula: 'GHK-Cu + BPC-157 + TB-500 + KPV (C16H30N4O4)',
    molecularWeight: 'Multi-peptide complex (10 mg / 10 mg / 75 mg / 10 mg)',
    sequenceNote: 'Quad Blend: BPC-157 + TB-500 + GHK-Cu + KPV',
  },
  '5-amino-1mq': {
    name: '5-Amino-1-methylquinolinium (5-Amino-1MQ)',
    smiles: 'C[n+]1cccc2c(N)cccc12',
    pdbId: null,
    pubchemCid: 9926520,
    molecularFormula: 'C10H11N2+',
    molecularWeight: '159.21 g/mol',
    sequenceNote: 'NNMT Small-Molecule Inhibitor',
  },
  'acetyl-glycyl-beta-alanine': {
    name: 'Acetyl Glycyl Beta-Alanine',
    smiles: 'CC(=O)NCC(=O)NCCC(=O)O',
    pdbId: null,
    pubchemCid: 11203121,
    molecularFormula: 'C7H12N2O4',
    molecularWeight: '188.18 g/mol',
    sequenceNote: 'Ac-Gly-beta-Ala Dipeptide Derivative',
  },
  'aod-9604': {
    name: 'AOD-9604 (hGH Fragment 177-191)',
    smiles: null,
    pdbId: '1HGU',
    pubchemCid: 71300630,
    molecularFormula: 'C78H123N23O23S2',
    molecularWeight: '1815.08 g/mol',
    sequenceNote: 'Tyr-Leu-Arg-Ile-Val-Gln-Cys-Arg-Ser-Val-Glu-Gly-Ser-Cys-Gly-Phe (Disulfide)',
  },
  'api-curcumin-1kg': {
    name: 'Curcumin (Ph.Eur / USP)',
    smiles: 'COc1cc(C=CC(=O)CC(=O)C=Cc2ccc(O)c(OC)c2)ccc1O',
    pdbId: null,
    pubchemCid: 969516,
    molecularFormula: 'C21H20O6',
    molecularWeight: '368.38 g/mol',
    sequenceNote: 'Diferuloylmethane Polyphenol',
  },
  'ara-290': {
    name: 'ARA-290 (Cibinetide)',
    smiles: null,
    pdbId: null,
    pubchemCid: 91810664,
    molecularFormula: 'C51H84N16O21',
    molecularWeight: '1257.31 g/mol',
    sequenceNote: 'pGlu-Glu-Gln-Leu-Glu-Arg-Ala-Leu-Asn-Ser-Ser',
  },
  'benzocaine-usp': {
    name: 'Benzocaine USP',
    smiles: 'CCOC(=O)c1ccc(N)cc1',
    pdbId: null,
    pubchemCid: 2337,
    molecularFormula: 'C9H11NO2',
    molecularWeight: '165.19 g/mol',
    sequenceNote: 'Ethyl 4-aminobenzoate (Topical Ester Anesthetic)',
  },
  'cagrilintide': {
    name: 'Cagrilintide (Long-Acting Amylin Analog)',
    smiles: null,
    pdbId: '7TYF',
    pubchemCid: 155903259,
    molecularFormula: 'C194H312N54O59S2',
    molecularWeight: '4409.00 g/mol',
    sequenceNote: '37-aa Acylated Amylin Receptor Agonist',
  },
  'cardiogen': {
    name: 'Cardiogen (AEDR Tetrapeptide)',
    smiles: 'CC(N)C(=O)NC(CCC(=O)O)C(=O)NC(CC(=O)O)C(=O)NC(CCCNC(=N)N)C(=O)O',
    pdbId: null,
    pubchemCid: 145995817,
    molecularFormula: 'C18H31N7O9',
    molecularWeight: '489.48 g/mol',
    sequenceNote: 'Ala-Glu-Asp-Arg',
  },
  'cartalax': {
    name: 'Cartalax (AED Tripeptide)',
    smiles: 'CC(N)C(=O)NC(CCC(=O)O)C(=O)NC(CC(=O)O)C(=O)O',
    pdbId: null,
    pubchemCid: 11262598,
    molecularFormula: 'C12H19N3O8',
    molecularWeight: '333.29 g/mol',
    sequenceNote: 'Ala-Glu-Asp',
  },
  'epithalon': {
    name: 'Epithalon (Epitalon)',
    smiles: 'CC(N)C(=O)NC(CCC(=O)O)C(=O)NC(CC(=O)O)C(=O)NCC(=O)O',
    pdbId: null,
    pubchemCid: 219042,
    molecularFormula: 'C14H22N4O9',
    molecularWeight: '390.35 g/mol',
    sequenceNote: 'Ala-Glu-Asp-Gly',
  },
  'fox-04': {
    name: 'FOXO4-DRI (Proxofim)',
    smiles: null,
    pdbId: null,
    pubchemCid: 138398216,
    molecularFormula: 'C228H388N86O64',
    molecularWeight: '5358.08 g/mol',
    sequenceNote: '46-aa D-Retro-Inverso p53-FOXO4 Peptide',
  },
  'gw501516': {
    name: 'GW501516 (Cardarine)',
    smiles: 'Cc1cc(SCC(=O)O)ccc1OCC(C)c1nc(-c2ccc(C(F)(F)F)cc2)sc1C',
    pdbId: null,
    pubchemCid: 9803963,
    molecularFormula: 'C21H18F3NO3S2',
    molecularWeight: '453.50 g/mol',
    sequenceNote: 'PPAR-delta Selective Agonist',
  },
  'hgh': {
    name: 'Somatropin (Recombinant Human Growth Hormone)',
    smiles: null,
    pdbId: '1HGU',
    pubchemCid: null,
    molecularFormula: 'C990H1529N263O299S7',
    molecularWeight: '22129.00 g/mol',
    sequenceNote: '191-aa Recombinant Polypeptide',
  },
  'igf-lr3': {
    name: 'IGF-1 LR3 (Long Arginine 3-IGF-1)',
    smiles: null,
    pdbId: '1GZR',
    pubchemCid: null,
    molecularFormula: 'C400H625N111O115S9',
    molecularWeight: '9117.50 g/mol',
    sequenceNote: '83-aa Recombinant IGF-1 Analog',
  },
  'kisspeptin-10': {
    name: 'Kisspeptin-10 (Metastin 45-54)',
    smiles: null,
    pdbId: null,
    pubchemCid: 25200926,
    molecularFormula: 'C63H83N17O14',
    molecularWeight: '1302.44 g/mol',
    sequenceNote: 'Tyr-Asn-Trp-Asn-Ser-Phe-Gly-Leu-Arg-Phe-NH2',
  },
  'lidocaine-usp': {
    name: 'Lidocaine USP',
    smiles: 'CCN(CC)CC(=O)Nc1c(C)cccc1C',
    pdbId: null,
    pubchemCid: 3676,
    molecularFormula: 'C14H22N2O',
    molecularWeight: '234.34 g/mol',
    sequenceNote: 'Amino Amide Local Anesthetic',
  },
  'll-37': {
    name: 'LL-37 (Human Cathelicidin)',
    smiles: null,
    pdbId: '2K6O',
    pubchemCid: 16198951,
    molecularFormula: 'C205H340N60O53',
    molecularWeight: '4493.26 g/mol',
    sequenceNote: '37-aa Amphipathic Alpha-Helical Peptide',
  },
  'lotus-calcitonin-raw-api': {
    name: 'Salmon Calcitonin (Bulk API)',
    smiles: null,
    pdbId: '2GLH',
    pubchemCid: 16132288,
    molecularFormula: 'C145H240N44O48S2',
    molecularWeight: '3431.85 g/mol',
    sequenceNote: '32-aa Calcitonin Polypeptide',
  },
  'lotus-fezolinetant-raw-api': {
    name: 'Fezolinetant (Bulk API)',
    smiles: 'Cc1nnc(C)n1-c1ccnc2c1CN(C(=O)c1ccc(F)cc1)[C@H](C)C2',
    pdbId: null,
    pubchemCid: 71664572,
    molecularFormula: 'C16H15FN6OS',
    molecularWeight: '358.39 g/mol',
    sequenceNote: 'NK3 Receptor Antagonist',
  },
  'methylene-blue': {
    name: 'Methylene Blue USP (Methylthioninium Chloride)',
    smiles: 'CN(C)c1ccc2nc3ccc(N(C)C)cc3[s+]c2c1.[Cl-]',
    pdbId: null,
    pubchemCid: 6099,
    molecularFormula: 'C16H18ClN3S',
    molecularWeight: '319.85 g/mol',
    sequenceNote: 'Mitochondrial Electron Carrier / Redox Dye',
  },
  'mk-677': {
    name: 'MK-677 (Ibutamoren Mesylate)',
    smiles: 'CC(C)(N)C(=O)N[C@@H](COc1ccccc1)C(=O)N1CCc2ccccc2[C@@]12CCN(S(C)(=O)=O)CC2',
    pdbId: null,
    pubchemCid: 178024,
    molecularFormula: 'C27H36N4O5S',
    molecularWeight: '528.66 g/mol',
    sequenceNote: 'Non-Peptide Ghrelin Receptor Agonist',
  },
  'oxytocin': {
    name: 'Oxytocin Acetate',
    smiles: null,
    pdbId: '7QVM',
    pubchemCid: 439302,
    molecularFormula: 'C43H66N12O12S2',
    molecularWeight: '1007.19 g/mol',
    sequenceNote: 'Cys-Tyr-Ile-Gln-Asn-Cys-Pro-Leu-Gly-NH2 (Cyclic)',
  },
  'pe-22-28': {
    name: 'PE 22-28 (Mini-Spadin)',
    smiles: null,
    pdbId: null,
    pubchemCid: 162651845,
    molecularFormula: 'C42H62N12O12',
    molecularWeight: '927.01 g/mol',
    sequenceNote: 'Gly-Val-Ser-Trp-Gly-Leu-Arg (TREK-1 Blocker)',
  },
  'peg-mgf': {
    name: 'PEG-MGF (PEGylated Mechano Growth Factor)',
    smiles: null,
    pdbId: null,
    pubchemCid: 138398217,
    molecularFormula: 'C121H200N42O39 (Core Peptide)',
    molecularWeight: '2867.14 g/mol (Core)',
    sequenceNote: '24-aa IGF-1 Ec C-Terminal Peptide + PEG',
  },
  'pinealon': {
    name: 'Pinealon (EDR Tripeptide)',
    smiles: 'NC(CCC(=O)O)C(=O)NC(CC(=O)O)C(=O)NC(CCCNC(=N)N)C(=O)O',
    pdbId: null,
    pubchemCid: 11172301,
    molecularFormula: 'C15H26N6O8',
    molecularWeight: '418.40 g/mol',
    sequenceNote: 'Glu-Asp-Arg',
  },
  'pnc-27': {
    name: 'PNC-27 (HDM-2 Binding Peptide)',
    smiles: null,
    pdbId: null,
    pubchemCid: 16132300,
    molecularFormula: 'C188H293N53O44S',
    molecularWeight: '4031.70 g/mol',
    sequenceNote: '32-aa p53 12-26 + Antennapedia Leader',
  },
  'prostamax': {
    name: 'Prostamax (KEDP Tetrapeptide)',
    smiles: 'CC1CCCN1C(=O)C(CC(=O)O)NC(=O)C(CCC(=O)O)NC(=O)C(N)CCCCN',
    pdbId: null,
    pubchemCid: 145995818,
    molecularFormula: 'C20H33N5O9',
    molecularWeight: '487.50 g/mol',
    sequenceNote: 'Lys-Glu-Asp-Pro',
  },
  'snap-8': {
    name: 'SNAP-8 (Acetyl Octapeptide-3)',
    smiles: null,
    pdbId: null,
    pubchemCid: 16133818,
    molecularFormula: 'C41H70N16O16S',
    molecularWeight: '1075.16 g/mol',
    sequenceNote: 'Ac-Glu-Glu-Met-Gln-Arg-Arg-Ala-Asp-NH2',
  },
  'testagen': {
    name: 'Testagen (KEDG Tetrapeptide)',
    smiles: 'NC(CCCCN)C(=O)NC(CCC(=O)O)C(=O)NC(CC(=O)O)C(=O)NCC(=O)O',
    pdbId: null,
    pubchemCid: 145995819,
    molecularFormula: 'C17H29N5O9',
    molecularWeight: '447.44 g/mol',
    sequenceNote: 'Lys-Glu-Asp-Gly',
  },
  'thymosin-alpha-1': {
    name: 'Thymosin Alpha-1 (Thymalfasin)',
    smiles: null,
    pdbId: '2MNQ',
    pubchemCid: 16130571,
    molecularFormula: 'C129H215N33O55',
    molecularWeight: '3108.30 g/mol',
    sequenceNote: '28-aa Acylated Thymic Peptide',
  },
  'thymosin-alpha-1-thymalin': {
    name: 'Thymosin Alpha-1 + Thymalin Dual Blend',
    smiles: null,
    pdbId: '2MNQ',
    pubchemCid: 16130571,
    molecularFormula: 'C129H215N33O55 (TA-1) + Thymalin Complex',
    molecularWeight: '3108.30 g/mol (TA-1)',
    sequenceNote: '10 mg Thymosin Alpha-1 + 10 mg Thymalin',
  },
  'thymulin': {
    name: 'Thymulin (Facteur Thymique Serique)',
    smiles: null,
    pdbId: null,
    pubchemCid: 3085284,
    molecularFormula: 'C33H54N12O15',
    molecularWeight: '858.85 g/mol',
    sequenceNote: 'pGlu-Ala-Lys-Ser-Gln-Gly-Gly-Ser-Asn',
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
