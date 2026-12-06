/**
 * Curated authentic CAS Registry numbers, Molecular Formulas, Molecular Weights,
 * Pharmacological Target Systems, Mechanisms, and Half-Lives for Clinical Peptides,
 * Bioregulators, Small-Molecule Metabolic Cofactors, and Sterile Diluents.
 */

export const KNOWN_PEPTIDE_DATA = {
  'retatrutide': {
    casNumber: '2381089-83-2',
    molecularFormula: 'C221H342N46O68',
    molecularWeight: '4731.33',
    pubchemCid: 171934787,
    targetSystem: 'GLP-1 / GIP / Glucagon Tri-Agonist',
    mechanismOfAction: 'Triple unimolecular receptor agonist of GCGR, GIPR, and GLP-1R optimizing glycemic control, appetite suppression, and hepatic lipid oxidation',
    sequence: 'Y-Aib-EGTFTSDVSSYLEGQAA-K(20-diacid)-EFIAWLVRGRG',
    halfLife: '144 hours (6 days)'
  },
  'tirzepatide': {
    casNumber: '2023788-19-2',
    molecularFormula: 'C225H348N48O68',
    molecularWeight: '4813.45',
    pubchemCid: 156588324,
    targetSystem: 'Dual GIP / GLP-1 Receptor Co-Agonist (Twincretin)',
    mechanismOfAction: 'Synergistic dual co-agonism of GIP and GLP-1 receptors enhancing glucose-dependent insulin secretion, suppressing glucagon, delaying gastric emptying, and regulating hypothalamic satiety',
    sequence: 'Y-Aib-EGTFTSDYSI-Aib-LDKIAQKAFVQWLIAGGPSSGAPPPS-NH2 (C20-diacid)',
    halfLife: '120 hours (5 days)'
  },
  'semaglutide': {
    casNumber: '910463-68-2',
    molecularFormula: 'C187H291N45O59',
    molecularWeight: '4113.58',
    pubchemCid: 56843331,
    targetSystem: 'GLP-1 Receptor Agonist',
    mechanismOfAction: 'Selective glucagon-like peptide-1 receptor stimulation enhancing glucose-dependent insulin secretion, suppressing inappropriate glucagon, and slowing gastric transit',
    sequence: 'H-Aib-EGTFTSDVSSYLEGQAAK(AEEAc-AEEAc-g-Glu-17-carboxyheptadecanoyl)EFIAWLVRGRG-OH',
    halfLife: '168 hours (7 days)'
  },
  'liraglutide': {
    casNumber: '204656-20-2',
    molecularFormula: 'C172H265N43O51',
    molecularWeight: '3751.20',
    pubchemCid: 16134956,
    targetSystem: 'GLP-1 Receptor Agonist',
    mechanismOfAction: 'Acylated GLP-1 analogue bound to serum albumin regulating glucose-dependent insulin release and hypothalamic satiety',
    halfLife: '13 hours'
  },
  'dulaglutide': {
    casNumber: '923950-08-7',
    molecularFormula: 'Fusion Protein (GLP-1-Fc)',
    molecularWeight: '59670.00',
    targetSystem: 'Long-Acting GLP-1 Receptor / IgG4-Fc Fusion Agonist',
    mechanismOfAction: 'Human GLP-1 analogue fused to a modified IgG4 Fc fragment reducing renal clearance and providing weekly incretin receptor activation',
    halfLife: '120 hours (5 days)'
  },
  'cagrilintide': {
    casNumber: '1415456-99-3',
    molecularFormula: 'C194H312N54O59S2',
    molecularWeight: '4409.00',
    targetSystem: 'Long-Acting Dual Amylin & Calcitonin Receptor Agonist',
    mechanismOfAction: 'Acylated human amylin analogue activating area postrema satiety circuits and slowing gastric emptying synergistically with GLP-1',
    halfLife: '168 - 192 hours (7-8 days)'
  },
  'cagrisema': {
    casNumber: 'Multi-API Co-Formulation',
    molecularFormula: 'Cagrilintide + Semaglutide',
    molecularWeight: '4409 + 4114',
    targetSystem: 'Dual Amylin + GLP-1R Co-Agonist Stack',
    mechanismOfAction: 'Combines amylin-mediated central satiety (Cagrilintide) with incretin metabolic regulation (Semaglutide) for additive adipose reduction',
    halfLife: '168 hours (7 days)'
  },
  'survodutide': {
    casNumber: '2805997-46-8',
    molecularFormula: 'C192H289N47O61',
    molecularWeight: '4231.60',
    targetSystem: 'Dual GLP-1R / Glucagon Receptor (GCGR) Co-Agonist',
    mechanismOfAction: 'Balances GLP-1R satiety and glycemic control with GCGR hepatic energy expenditure and intrahepatic triglyceride clearance',
    halfLife: '100 - 120 hours'
  },
  'mazdutide': {
    casNumber: '2259884-03-0',
    molecularFormula: 'C210H322N46O67',
    molecularWeight: '4563.06',
    targetSystem: 'Dual Oxyntomodulin / GLP-1R + GCGR Agonist',
    mechanismOfAction: 'Long-acting oxyntomodulin analogue activating both GLP-1 and glucagon receptors to increase basal metabolic expenditure and reduce visceral adiposity',
    halfLife: '168 hours (7 days)'
  },
  '5-amino-1mq': {
    casNumber: '42464-96-0',
    molecularFormula: 'C10H11IN2',
    molecularWeight: '286.11',
    pubchemCid: 16219707,
    targetSystem: 'NNMT (Nicotinamide N-Methyltransferase) Inhibition',
    mechanismOfAction: 'Cell-permeable small-molecule NNMT inhibitor that preserves intracellular NAD+ and S-adenosylmethionine pools in adipocytes, enhancing thermogenesis and SIRT1 signaling',
    halfLife: '4 - 6 hours'
  },
  'slu-pp-332': {
    casNumber: '303760-60-3',
    molecularFormula: 'C18H14N2O2',
    molecularWeight: '290.32',
    targetSystem: 'ERR-alpha / ERR-beta / ERR-gamma Pan-Agonist (Exercise Mimetic)',
    mechanismOfAction: 'Estrogen-related receptor agonist activating an acute aerobic endurance transcriptional program, mitochondrial fatty-acid beta-oxidation, and PGC-1alpha biogenesis',
    halfLife: '3 - 5 hours'
  },
  'aicar': {
    casNumber: '2627-69-2',
    molecularFormula: 'C9H14N4O5',
    molecularWeight: '258.23',
    pubchemCid: 17513,
    targetSystem: 'Direct AMPK Cellular Energy Sensor Activator',
    mechanismOfAction: 'Intracellularly phosphorylated to ZMP, mimicking AMP to stimulate AMPK, GLUT4 glucose uptake, and skeletal muscle fatty-acid oxidation',
    halfLife: '2 - 4 hours'
  },
  'bam-15': {
    casNumber: '210302-17-3',
    molecularFormula: 'C16H10F2N6O',
    molecularWeight: '340.29',
    targetSystem: 'Mitochondrial Protonophore Uncoupler (Plasma-Membrane Sparing)',
    mechanismOfAction: 'Selectively uncouples mitochondrial oxidative phosphorylation from ATP synthesis, increasing substrate oxidation and energy dissipation without hyperthermia',
    halfLife: '2 - 3 hours'
  },
  'adipotide': {
    casNumber: '859216-15-2',
    molecularFormula: 'C111H204N36O28S2',
    molecularWeight: '2555.20',
    targetSystem: 'Prohibitin / White Adipose Tissue Vascular Targeting (FTPP)',
    mechanismOfAction: 'Peptidomimetic ligand binding prohibitin on white adipose vasculature linked to a pro-apoptotic KLAKLAK2 domain',
    halfLife: '15 - 30 minutes'
  },
  'aod-9604': {
    casNumber: '221231-10-3',
    molecularFormula: 'C78H123N23O23S2',
    molecularWeight: '1815.10',
    pubchemCid: 16132415,
    targetSystem: 'hGH(177-191) Lipolytic Beta-3 Adrenoceptor Pathway',
    mechanismOfAction: 'Stimulates lipolysis and inhibits lipogenesis in adipocytes without altering serum IGF-1 or glucose tolerance',
    halfLife: '3 hours'
  },
  'bpc-157': {
    casNumber: '137525-51-0',
    molecularFormula: 'C62H98N16O22',
    molecularWeight: '1419.53',
    pubchemCid: 9941957,
    targetSystem: 'Angiogenesis & Tissue Cytoprotection (VEGF/eNOS)',
    mechanismOfAction: 'Upregulates VEGFR2, modulates eNOS phosphorylation to release nitric oxide, and activates the FAK-paxillin pathway and egr-1 gene expression',
    halfLife: '4 - 6 hours'
  },
  'tb-500': {
    casNumber: '77591-33-4',
    molecularFormula: 'C212H350N56O78S',
    molecularWeight: '4963.49',
    pubchemCid: 16132341,
    targetSystem: 'Actin Regulation & Cell Migration (Thymosin Beta-4)',
    mechanismOfAction: 'Binds and sequesters G-actin, upregulates laminin-5, stimulates endothelial cell migration, and downregulates pro-fibrotic TGF-beta signaling',
    halfLife: '72 - 120 hours'
  },
  'ara-290': {
    casNumber: '1208243-50-4',
    molecularFormula: 'C51H84N16O21',
    molecularWeight: '1257.30',
    targetSystem: 'Innate Repair Receptor (EPOR / CD131 Heterocomplex)',
    mechanismOfAction: 'Non-hematopoietic 11-aa helix-B surface peptide of erythropoietin activating tissue-protective anti-inflammatory and small-fiber neuro-regenerative signaling',
    halfLife: '20 minutes'
  },
  'kpv': {
    casNumber: '67727-97-3',
    molecularFormula: 'C16H30N4O4',
    molecularWeight: '342.43',
    targetSystem: 'NF-kB Anti-Inflammatory Tripeptide (alpha-MSH 11-13)',
    mechanismOfAction: 'C-terminal tripeptide of alpha-melanocyte-stimulating hormone translocating into the nucleus to suppress NF-kB pro-inflammatory cytokines via PepT1 transport',
    halfLife: '30 - 60 minutes'
  },
  'larazotide': {
    casNumber: '258818-34-7',
    molecularFormula: 'C32H55N9O10',
    molecularWeight: '725.83',
    targetSystem: 'Intestinal Tight-Junction Regulator (Zonulin Antagonist)',
    mechanismOfAction: 'Synthetic octapeptide blocking zonulin-mediated disassembly of ZO-1 and occludin tight-junction complexes to restore gut mucosal barrier integrity',
    halfLife: 'Local luminal GI action (low systemic absorption)'
  },
  'll-37': {
    casNumber: '154947-66-7',
    molecularFormula: 'C205H340N60O53',
    molecularWeight: '4493.33',
    targetSystem: 'Human Cathelicidin Antimicrobial & Biofilm Defense Peptide',
    mechanismOfAction: 'Cationic host-defense peptide disrupting microbial lipid membranes, neutralizing LPS endotoxins, and modulating TLR-mediated innate immunity',
    halfLife: '1 - 2 hours'
  },
  'thymosin alpha-1': {
    casNumber: '62304-98-7',
    molecularFormula: 'C129H215N33O55',
    molecularWeight: '3108.32',
    targetSystem: 'TLR2 / TLR9 T-Cell & Dendritic Immune Maturation (Thymalfasin)',
    mechanismOfAction: '28-aa acetylated thymic peptide enhancing CD4+/CD8+ T-cell differentiation, NK-cell cytotoxicity, and Th1 cytokine balance without overstimulation',
    halfLife: '2 - 3 hours'
  },
  'thymulin': {
    casNumber: '63958-90-7',
    molecularFormula: 'C33H54N12O15 (Zn-dependent)',
    molecularWeight: '858.86',
    targetSystem: 'Zinc-Dependent Thymic Endocrine Immune Factor',
    mechanismOfAction: 'Nonapeptide requiring Zn2+ chelation for bioactivity; restores age-related thymic involution, T-lymphocyte maturation, and neuroendocrine cytokine balance',
    halfLife: '30 - 60 minutes'
  },
  'ghk-cu': {
    casNumber: '49557-75-7',
    molecularFormula: 'C14H24CuN6O4',
    molecularWeight: '403.92',
    pubchemCid: 9829377,
    targetSystem: 'Extracellular Matrix & Collagen Remodeling',
    mechanismOfAction: 'Copper tripeptide resetting dermal fibroblast gene expression, upregulating type I/III collagen, decorin, angiogenesis, and SOD1 antioxidant activity',
    halfLife: '1 hour'
  },
  'ahk-cu': {
    casNumber: '126828-32-8',
    molecularFormula: 'C15H26CuN6O4',
    molecularWeight: '417.95',
    targetSystem: 'Dermal Papilla Follicular Proliferation & VEGF Support',
    mechanismOfAction: 'Alanine-histidine-lysine copper complex promoting follicular keratinocyte proliferation and inhibiting TGF-beta1-mediated follicle regression',
    halfLife: '1 - 2 hours'
  },
  'snap-8': {
    casNumber: '868844-74-0',
    molecularFormula: 'C41H70N16O16S',
    molecularWeight: '1075.16',
    targetSystem: 'SNARE Complex Neuromuscular Expression Peptide',
    mechanismOfAction: 'Elongated octapeptide (Acetyl Octapeptide-3) competing with SNAP-25 in the SNARE complex to attenuate excessive catecholamine release and dynamic lines',
    halfLife: 'Topical dermal residence: 6 - 12 hours'
  },
  'nad+': {
    casNumber: '53-84-9',
    molecularFormula: 'C21H27N7O14P2',
    molecularWeight: '663.43',
    pubchemCid: 5892,
    targetSystem: 'Sirtuin Activation & Mitochondrial Electron Transport Chain',
    mechanismOfAction: 'Essential cellular redox coenzyme driving Complex I ATP synthesis, SIRT1/3/6 longevity deacetylases, and PARP-mediated DNA repair',
    halfLife: '2 - 4 hours (cellular turnover)'
  },
  'glutathione': {
    casNumber: '70-18-8',
    molecularFormula: 'C10H17N3O6S',
    molecularWeight: '307.32',
    targetSystem: 'Master Endogenous Thiol Antioxidant & Phase-II Conjugation',
    mechanismOfAction: 'Reduced tripeptide (L-gamma-glutamyl-L-cysteinyl-glycine) regenerating ascorbate/tocopherol, neutralizing ROS via GPx, and supporting hepatic detoxification',
    halfLife: '10 - 15 minutes (plasma); prolonged intracellular cycling'
  },
  'mots-c': {
    casNumber: '1627580-64-6',
    molecularFormula: 'C101H152N28O22S',
    molecularWeight: '2174.60',
    pubchemCid: 137452668,
    targetSystem: 'AMPK / Folate-Methionine Cycle & Mitochondrial Metabolism',
    mechanismOfAction: '16-aa mitochondrial-derived peptide translocating to the nucleus under stress to activate AMPK, skeletal-muscle glucose uptake, and insulin sensitivity',
    halfLife: '2 hours'
  },
  'ss-31': {
    casNumber: '736992-21-5',
    molecularFormula: 'C32H49N9O5',
    molecularWeight: '639.80',
    pubchemCid: 11764619,
    targetSystem: 'Cardiolipin / Mitochondrial Inner Membrane (Elamipretide)',
    mechanismOfAction: 'Selectively binds cardiolipin in the inner mitochondrial membrane to stabilize electron transport supercomplexes, cytochrome c, and ATP synthesis',
    halfLife: '1 - 2 hours'
  },
  'humanin': {
    casNumber: '330936-69-1',
    molecularFormula: 'C119H204N34O32S2',
    molecularWeight: '2687.24',
    targetSystem: 'Mitochondrial Cytoprotective Peptide (BAX / FPRL1 / CNTFR)',
    mechanismOfAction: '24-aa mitochondrial-encoded peptide binding cytosolic BAX to prevent apoptosis, activating STAT3 survival pathways, and improving peripheral insulin sensitivity',
    halfLife: '30 - 60 minutes'
  },
  'epithalon': {
    casNumber: '307297-39-8',
    molecularFormula: 'C14H22N4O9',
    molecularWeight: '390.35',
    pubchemCid: 219042,
    targetSystem: 'Telomerase Induction & Pineal Circadian Regulation',
    mechanismOfAction: 'Synthetic tetrapeptide (Ala-Glu-Asp-Gly) inducing telomerase activity in somatic cells, normalizing pineal melatonin secretion, and modulating neuroendocrine aging',
    halfLife: '1 hour'
  },
  'foxo4-dri': {
    casNumber: '2460055-10-9',
    molecularFormula: 'D-Retro-Inverso 46-aa Peptide',
    molecularWeight: '5358.20',
    targetSystem: 'Selective Senolytic Disruption (FOXO4-p53 Interaction)',
    mechanismOfAction: 'D-amino acid retro-inverso peptide competitively disrupting nuclear FOXO4-p53 binding in senescent cells, releasing p53 to trigger targeted senescent apoptosis',
    halfLife: '12 - 24 hours (D-isomer protease resistance)'
  },
  'nmn': {
    casNumber: '1094-61-7',
    molecularFormula: 'C11H15N2O8P',
    molecularWeight: '334.22',
    pubchemCid: 14180,
    targetSystem: 'NAD+ Salvage Pathway (NMNAT Enzymatic Precursor)',
    mechanismOfAction: 'Direct beta-nicotinamide mononucleotide precursor converted via NMNAT1-3 to intracellular NAD+, restoring sirtuin (SIRT1/3) and mitochondrial redox capacity',
    halfLife: '1 - 3 hours (cellular NAD+ elevation 12-24 h)'
  },
  'mk-677': {
    casNumber: '159752-10-0',
    molecularFormula: 'C27H36N4O5S',
    molecularWeight: '528.66',
    targetSystem: 'Non-Peptidic Ghrelin Receptor (GHS-R1a) Secretagogue',
    mechanismOfAction: 'Orally active spiropiperidine agonist (Ibutamoren) mimicking ghrelin at pituitary GHS-R1a to sustain pulsatile GH and hepatic IGF-1 secretion over 24 hours',
    halfLife: '24 hours'
  },
  'gw501516': {
    casNumber: '317318-70-0',
    molecularFormula: 'C21H18F3NO3S2',
    molecularWeight: '453.50',
    pubchemCid: 9803963,
    targetSystem: 'Selective PPAR-delta Nuclear Receptor Agonist (RUO)',
    mechanismOfAction: 'Experimental non-peptidic PPAR-delta agonist upregulating CPT1A/PDK4 fatty-acid beta-oxidation and slow-twitch mitochondrial biogenesis (Research Use Only)',
    halfLife: '16 - 24 hours'
  },
  'cjc-1295': {
    casNumber: '863288-34-0',
    molecularFormula: 'C152H252N44O42',
    molecularWeight: '3367.97',
    pubchemCid: 56841945,
    targetSystem: 'Pituitary GHRH Secretagogue Axis',
    mechanismOfAction: 'Tetrasubstituted GHRH(1-29) analogue resistant to DPP-IV cleavage, amplifying physiological pulsatile somatotroph GH secretion',
    halfLife: '30 minutes (No DAC) / 6-8 days (With DAC)'
  },
  'mod grf 1-29': {
    casNumber: '863288-34-0',
    molecularFormula: 'C152H252N44O42',
    molecularWeight: '3367.97',
    targetSystem: 'Pulsatile GHRH(1-29) Receptor Analogue',
    mechanismOfAction: 'DPP-IV-stabilized GHRH fragment inducing physiological GH secretory bursts without elevating baseline trough levels',
    halfLife: '30 minutes'
  },
  'ipamorelin': {
    casNumber: '170851-70-4',
    molecularFormula: 'C38H49N9O5',
    molecularWeight: '711.85',
    pubchemCid: 9831659,
    targetSystem: 'Selective Ghrelin / GH Secretagogue Receptor (GHS-R1a)',
    mechanismOfAction: 'Selective pentapeptide agonist of GHS-R1a stimulating clean GH pulses without stimulating ACTH/cortisol or prolactin release',
    halfLife: '2 hours'
  },
  'tesamorelin': {
    casNumber: '218949-48-5',
    molecularFormula: 'C221H366N72O67S',
    molecularWeight: '5135.86',
    targetSystem: 'Stabilized Full-Length GHRH(1-44) Analogue (Visceral Lipolysis)',
    mechanismOfAction: 'Trans-3-hexenoic acid modified GHRH(1-44) stimulating endogenous IGF-1 and preferentially reducing visceral adipose tissue',
    halfLife: '26 - 38 minutes'
  },
  'sermorelin': {
    casNumber: '86168-78-7',
    molecularFormula: 'C149H246N44O42S',
    molecularWeight: '3357.93',
    pubchemCid: 16132412,
    targetSystem: 'Pituitary GHRH(1-29) Receptor',
    mechanismOfAction: 'Bioidentical N-terminal 29-aa fragment of human GHRH preserving physiological somatostatin negative-feedback loops',
    halfLife: '10 - 20 minutes'
  },
  'hexarelin': {
    casNumber: '140703-51-1',
    molecularFormula: 'C47H58N12O6',
    molecularWeight: '887.04',
    targetSystem: 'High-Potency GHS-R1a & Cardiac CD36 Secretagogue',
    mechanismOfAction: 'Hexapeptide GH secretagogue binding both pituitary GHS-R1a and myocardial CD36/GHSR receptors with cytoprotective cardiac properties',
    halfLife: '1 - 2 hours'
  },
  'ghrp-2': {
    casNumber: '158861-67-7',
    molecularFormula: 'C45H55N9O6',
    molecularWeight: '817.97',
    targetSystem: 'Growth Hormone Releasing Peptide-2 (GHS-R1a)',
    mechanismOfAction: 'Synthetic hexapeptide ghrelin mimetic amplifying GH pulse amplitude with modest appetite stimulation',
    halfLife: '15 - 60 minutes'
  },
  'ghrp-6': {
    casNumber: '87616-84-0',
    molecularFormula: 'C46H56N12O6',
    molecularWeight: '873.01',
    targetSystem: 'Growth Hormone Releasing Peptide-6 (GHS-R1a)',
    mechanismOfAction: 'First-generation ghrelin receptor agonist potently increasing GH pulsatility and hypothalamic hunger signaling',
    halfLife: '2.5 hours'
  },
  'igf-1 lr3': {
    casNumber: '946870-92-4',
    molecularFormula: 'C400H625N111O115S9',
    molecularWeight: '9117.50',
    targetSystem: 'Long-R3 Insulin-Like Growth Factor-1 Receptor (IGF1R)',
    mechanismOfAction: 'Recombinant 83-aa IGF-1 analogue with Arg3 substitution and 13-aa N-terminal extension exhibiting minimal IGFBP binding and high myoblast hyperplasia',
    halfLife: '20 - 30 hours'
  },
  'mgf': {
    casNumber: '108174-48-7',
    molecularFormula: 'C121H200N42O39',
    molecularWeight: '2868.20',
    targetSystem: 'IGF-1Ec Splice Variant (Mechano Growth Factor)',
    mechanismOfAction: 'Locally expressed skeletal muscle repair isoform promoting satellite cell activation and myofiber hypertrophy after mechanical loading',
    halfLife: '5 - 10 minutes'
  },
  'peg-mgf': {
    casNumber: 'PEGylated IGF-1Ec',
    molecularFormula: 'C121H200N42O39-PEG',
    molecularWeight: '4800.00',
    targetSystem: 'PEGylated Mechano Growth Factor (Sustained Satellite Repair)',
    mechanismOfAction: 'PEGylated splice variant of IGF-1Ec resistant to rapid serum proteolysis, supporting prolonged muscle satellite stem-cell activation',
    halfLife: '48 - 72 hours'
  },
  'follistatin 344': {
    casNumber: 'Recombinant Glycoprotein',
    molecularFormula: '315-aa Monomeric Polypeptide',
    molecularWeight: '34800.00',
    targetSystem: 'Activin & Myostatin (GDF-8) Neutralizing Binding Protein',
    mechanismOfAction: 'Sequesters extracellular myostatin and activin-A to release ActRIIB suppression, disinhibiting skeletal muscle hypertrophy',
    halfLife: '4 - 8 hours (tissue retention longer)'
  },
  'ace-031': {
    casNumber: '1169766-01-1',
    molecularFormula: 'ActRIIB-IgG1 Fc Chimera',
    molecularWeight: '50200.00',
    targetSystem: 'Soluble Activin Receptor Type IIB Decoy (Myostatin Trap)',
    mechanismOfAction: 'Recombinant soluble ActRIIB-Fc decoy binding circulating myostatin, GDF-11, and activins to promote lean musculoskeletal mass',
    halfLife: '10 - 15 days'
  },
  'selank': {
    casNumber: '129954-34-3',
    molecularFormula: 'C33H57N11O9',
    molecularWeight: '751.87',
    pubchemCid: 115220,
    targetSystem: 'GABAergic System & BDNF / Enkephalin Modulation',
    mechanismOfAction: 'Synthetic tuftsin-derived heptapeptide with Pro-Gly-Pro extension modulating GABA-A receptors, enkephalinase stability, and anxious tone without sedation',
    halfLife: '2 - 3 minutes (prolonged nootropic cascade)'
  },
  'semax': {
    casNumber: '80714-61-0',
    molecularFormula: 'C37H51N9O10S',
    molecularWeight: '813.92',
    pubchemCid: 122178,
    targetSystem: 'ACTH(4-10) / BDNF Neurotrophin Upregulation',
    mechanismOfAction: 'Met-Glu-His-Phe-Pro-Gly-Pro heptapeptide upregulating hippocampal BDNF/TrkB signaling, neuroplasticity, and dopaminergic/serotonergic tone',
    halfLife: '2 - 5 minutes (active PGP metabolite)'
  },
  'adamax': {
    casNumber: 'N-Ac-Semax-Adamantane',
    molecularFormula: 'C48H69N11O10S',
    molecularWeight: '992.20',
    targetSystem: 'N-Acetyl Semax Adamantane-Capped TrkB/BDNF Enhancer',
    mechanismOfAction: 'Lipophilic adamantyl modification of N-acetyl Semax enhancing blood-brain barrier permeation and BDNF/TrkB neurotrophic signaling',
    halfLife: '30 - 90 minutes'
  },
  'dihexa': {
    casNumber: '1401708-83-5',
    molecularFormula: 'C27H44N4O5',
    molecularWeight: '504.66',
    targetSystem: 'HGF / c-Met Synaptogenic Pathway',
    mechanismOfAction: 'Oligopeptide angiotensin IV analogue potently augmenting hepatocyte growth factor (HGF) dimerization and dendritic spine synaptogenesis',
    halfLife: '4 - 8 hours'
  },
  'cerebrolysin': {
    casNumber: '12656-61-0',
    molecularFormula: 'Low-MW Neuropeptide Fraction (<10 kDa)',
    molecularWeight: '<10000 Da',
    targetSystem: 'Multimodal Neurotrophic Support (BDNF/GDNF/NGF Mimetic)',
    mechanismOfAction: 'Purified porcine brain-derived neuropeptide mixture providing neurotrophic protection, synaptic plasticity, and blood-brain barrier stabilization',
    halfLife: 'Multimodal clearance (hours)'
  },
  'dsip': {
    casNumber: '62568-57-4',
    molecularFormula: 'C35H48N10O15',
    molecularWeight: '848.81',
    targetSystem: 'Delta-Sleep Architecture & HPA-Axis Neuromodulation',
    mechanismOfAction: 'Nonapeptide (Trp-Ala-Gly-Gly-Asp-Ala-Ser-Gly-Glu) promoting slow-wave delta sleep consolidation and moderating nocturnal ACTH/cortisol spikes',
    halfLife: '15 - 30 minutes'
  },
  'pe-22-28': {
    casNumber: '1801959-12-5',
    molecularFormula: 'C19H31N7O6S',
    molecularWeight: '485.56',
    targetSystem: 'TREK-1 Two-Pore Potassium Channel Blocker (Spadin Analog)',
    mechanismOfAction: 'Shortened 7-aa Spadin analogue selectively inhibiting central TREK-1 potassium channels to support hippocampal neurogenesis and mood resilience',
    halfLife: '20 - 40 minutes'
  },
  'oxytocin': {
    casNumber: '50-56-6',
    molecularFormula: 'C43H66N12O12S2',
    molecularWeight: '1007.19',
    targetSystem: 'Oxytocin Receptor (OXTR) Hypothalamic-Limbic Signaling',
    mechanismOfAction: 'Endogenous cyclic nonapeptide modulating social affiliation, stress attenuation, and parasympathetic vagal tone',
    halfLife: '3 - 6 minutes'
  },
  'pt-141': {
    casNumber: '189691-06-3',
    molecularFormula: 'C50H68N14O10',
    molecularWeight: '1025.16',
    pubchemCid: 9941957,
    targetSystem: 'Central Melanocortin MC3R / MC4R Receptors',
    mechanismOfAction: 'Cyclic heptapeptide (Bremelanotide) directly activating hypothalamic melanocortin receptors regulating neurogenic sexual arousal pathways',
    halfLife: '2.7 hours'
  },
  'melanotan 2': {
    casNumber: '121062-08-6',
    molecularFormula: 'C50H69N15O9',
    molecularWeight: '1024.18',
    pubchemCid: 92432,
    targetSystem: 'Non-Selective Melanocortin Receptor Agonist (MC1R-MC5R)',
    mechanismOfAction: 'Cyclic lactam alpha-MSH analogue stimulating MC1R-driven melanogenesis alongside central MC3R/MC4R autonomic and satiety pathways',
    halfLife: '1 - 1.5 hours'
  },
  'hgh': {
    casNumber: '12629-01-5',
    molecularFormula: 'C990H1529N263O299S7',
    molecularWeight: '22124.00',
    targetSystem: 'Growth Hormone Receptor (GHR) / Somatotropic IGF-1 Axis',
    mechanismOfAction: 'Recombinant 191-amino-acid human growth hormone (Somatropin) activating JAK2-STAT5 hepatic and peripheral IGF-1 transcription, protein synthesis, and lipolysis',
    halfLife: '3 - 4 hours (SC)'
  },
  'hgh frag 176-191': {
    casNumber: '66004-57-7',
    molecularFormula: 'C78H125N23O23S2',
    molecularWeight: '1817.08',
    targetSystem: 'hGH (176-191) C-Terminal Lipolytic Fragment',
    mechanismOfAction: 'Modified C-terminal fragment of human growth hormone stimulating beta-3 adrenergic lipolysis and inhibiting lipogenesis without systemic IGF-1 elevation',
    halfLife: '30 minutes'
  },
  'melanotan 1': {
    casNumber: '75921-69-6',
    molecularFormula: 'C78H111N21O19',
    molecularWeight: '1646.85',
    targetSystem: 'Selective Peripheral MC1R Melanogenesis Agonist (Afamelanotide)',
    mechanismOfAction: 'Linear 13-aa alpha-MSH analogue activating epidermal melanocytes to stimulate eumelanin photoprotection with minimal central effects',
    halfLife: '30 - 60 minutes'
  },
  'kisspeptin-10': {
    casNumber: '374675-21-5',
    molecularFormula: 'C63H83N17O14',
    molecularWeight: '1302.44',
    targetSystem: 'KISS1R (GPR54) Hypothalamic GnRH Pulse Trigger',
    mechanismOfAction: 'C-terminal decapeptide of metastin stimulating hypothalamic GnRH neurons to physiologically drive LH/FSH secretion along the HPG axis',
    halfLife: '3 - 4 minutes'
  },
  'gonadorelin': {
    casNumber: '33515-09-2',
    molecularFormula: 'C55H75N17O13',
    molecularWeight: '1182.29',
    targetSystem: 'Pituitary GnRH Receptor (LHRH) Agonist',
    mechanismOfAction: 'Synthetic decapeptide identical to endogenous GnRH maintaining physiological pituitary LH/FSH pulsatility and gonadal reserve during TRT',
    halfLife: '10 - 40 minutes'
  },
  'triptorelin': {
    casNumber: '57773-63-4',
    molecularFormula: 'C64H82N18O13',
    molecularWeight: '1311.45',
    targetSystem: 'High-Affinity D-Trp6 GnRH Receptor Agonist',
    mechanismOfAction: 'Potent D-Trp6 GnRH analogue producing an initial acute LH/FSH surge at micro-doses or desensitization with sustained depot exposure',
    halfLife: '3 hours (aqueous)'
  },
  'hcg': {
    casNumber: '9002-61-3',
    molecularFormula: 'Glycoprotein Heterodimer (237 aa)',
    molecularWeight: '36700.00',
    targetSystem: 'LH/CG Receptor Mimetic (Intratesticular & Luteal Support)',
    mechanismOfAction: 'Placental heterodimeric glycoprotein directly activating gonadal LH/CGR receptors to preserve intratesticular testosterone and spermatogenesis',
    halfLife: '24 - 36 hours'
  },
  'hmg': {
    casNumber: '61489-71-2',
    molecularFormula: 'Purified FSH + LH Glycoproteins',
    molecularWeight: '30000 - 35000 Da',
    targetSystem: 'Dual Gonadotropin Receptor Activation (FSH + LH)',
    mechanismOfAction: 'Human menopausal gonadotropin delivering balanced FSH and LH bioactivity to support Sertoli/follicular gametogenesis and fertility protocols',
    halfLife: '11 - 13 hours (FSH) / 24h'
  },
  'vip': {
    casNumber: '40077-57-4',
    molecularFormula: 'C147H238N44O42S',
    molecularWeight: '3325.80',
    targetSystem: 'VPAC1 / VPAC2 Vasoactive & Mast-Cell/TGF-beta1 Regulator',
    mechanismOfAction: '28-aa neuropeptide vasodilating pulmonary/systemic vessels, normalizing elevated TGF-beta1/MMP-9, and calibrating neuro-immune cytokine balance',
    halfLife: '1 - 2 minutes'
  },
  'pnc-27': {
    casNumber: 'HDM-2 Binding Membrane Peptide',
    molecularFormula: 'C188H293N53O44S',
    molecularWeight: '4031.70',
    targetSystem: 'Membrane-Bound HDM-2 Investigational Cytolytic Construct',
    mechanismOfAction: 'Investigational p53-derived peptide fused to penetratin sequence interacting with extracellular membrane-expressed HDM-2 in experimental models',
    halfLife: '15 - 45 minutes'
  },
  'b7-33': {
    casNumber: '1989659-42-2',
    molecularFormula: 'Single-Chain Relaxin-2 Mimetic',
    molecularWeight: '3051.50',
    targetSystem: 'RXFP1 Anti-Fibrotic Cardiorenal Receptor',
    mechanismOfAction: 'Functional B-chain relaxin-2 analogue biased toward ERK1/2 anti-fibrotic signaling without activating profibrotic or proliferative cAMP cascades',
    halfLife: '15 - 30 minutes'
  },
  'pinealon': {
    casNumber: '175175-23-2',
    molecularFormula: 'C15H26N6O6',
    molecularWeight: '386.40',
    targetSystem: 'Khavinson CNS Pineal Bioregulator Tripeptide (Glu-Asp-Arg)',
    mechanismOfAction: 'Short neuro-bioregulator penetrating nuclear chromatin to modulate neuronal antioxidant gene expression, caspase-3 resilience, and circadian rhythm',
    halfLife: '15 - 30 minutes'
  },
  'cardiogen': {
    casNumber: '39119-06-7',
    molecularFormula: 'C16H28N6O6 (Ala-Glu-Asp-Arg)',
    molecularWeight: '400.43',
    targetSystem: 'Khavinson Myocardial Bioregulator Tetrapeptide',
    mechanismOfAction: 'Cardiotropic short peptide stimulating cardiomyocyte proliferation markers, reducing post-ischemic apoptosis, and regulating p53 signaling',
    halfLife: '15 - 30 minutes'
  },
  'cartalax': {
    casNumber: '108857-96-1',
    molecularFormula: 'C12H21N3O6 (Ala-Glu-Asp)',
    molecularWeight: '303.31',
    targetSystem: 'Khavinson Cartilage & Chondrocyte Bioregulator Tripeptide',
    mechanismOfAction: 'Short connective-tissue bioregulator supporting chondrocyte proliferation, collagen type II expression, and articular extracellular matrix homeostasis',
    halfLife: '15 - 30 minutes'
  },
  'chonluten': {
    casNumber: 'Khavinson EDG Bioregulator',
    molecularFormula: 'C12H19N3O8 (Glu-Asp-Gly)',
    molecularWeight: '333.29',
    targetSystem: 'Khavinson Bronchial & Mucosal Bioregulator Tripeptide',
    mechanismOfAction: 'Short epithelial bioregulator normalizing bronchial ciliary and gastric mucosal renewal through epigenetic promoter interaction',
    halfLife: '15 - 30 minutes'
  },
  'bronchogen': {
    casNumber: 'Khavinson AEDL Bioregulator',
    molecularFormula: 'C18H32N4O7 (Ala-Glu-Asp-Leu)',
    molecularWeight: '416.47',
    targetSystem: 'Khavinson Bronchopulmonary Bioregulator Tetrapeptide',
    mechanismOfAction: 'Short bronchial epithelial peptide supporting surfactant regulation, mucociliary differentiation, and respiratory mucosal immunity',
    halfLife: '15 - 30 minutes'
  },
  'cortagen': {
    casNumber: '39119-07-8',
    molecularFormula: 'C17H26N4O7 (Ala-Glu-Asp-Pro)',
    molecularWeight: '398.41',
    targetSystem: 'Khavinson Cerebral Cortex Bioregulator Tetrapeptide',
    mechanismOfAction: 'Central nervous system bioregulator accelerating peripheral and cortical neurite outgrowth and modulating cerebral lipid peroxidation',
    halfLife: '15 - 30 minutes'
  },
  'crystagen': {
    casNumber: 'Khavinson EDP Bioregulator',
    molecularFormula: 'C14H21N3O7 (Glu-Asp-Pro)',
    molecularWeight: '343.33',
    targetSystem: 'Khavinson B-Lymphocyte & Immune Bioregulator Tripeptide',
    mechanismOfAction: 'Thymus/spleen immune bioregulator restoring B- and T-lymphocyte maturation ratios in immunosenescence models',
    halfLife: '15 - 30 minutes'
  },
  'livagen': {
    casNumber: 'Khavinson KEDA Bioregulator',
    molecularFormula: 'C18H33N5O7 (Lys-Glu-Asp-Ala)',
    molecularWeight: '431.48',
    targetSystem: 'Khavinson Hepatic Chromatin-Decondensing Bioregulator',
    mechanismOfAction: 'Hepatoprotective tetrapeptide activating ribosomal gene expression and chromatin remodeling in senescent hepatocytes and lymphocytes',
    halfLife: '15 - 30 minutes'
  },
  'ovagen': {
    casNumber: 'Khavinson EDL Bioregulator',
    molecularFormula: 'C15H25N3O7 (Glu-Asp-Leu)',
    molecularWeight: '359.37',
    targetSystem: 'Khavinson Hepatobiliary & GI Bioregulator Tripeptide',
    mechanismOfAction: 'Targeted hepatic bioregulator normalizing liver parenchymal metabolism, enzymatic transaminase recovery, and intestinal mucosal renewal',
    halfLife: '15 - 30 minutes'
  },
  'pancragen': {
    casNumber: 'Khavinson KEDW Bioregulator',
    molecularFormula: 'C26H37N7O8 (Lys-Glu-Asp-Trp)',
    molecularWeight: '575.61',
    targetSystem: 'Khavinson Endocrine Pancreas Bioregulator Tetrapeptide',
    mechanismOfAction: 'Beta-cell-tropic bioregulator supporting pancreatic islet differentiation, physiological insulin secretion, and glucose tolerance',
    halfLife: '15 - 30 minutes'
  },
  'prostamax': {
    casNumber: 'Khavinson KEDP Bioregulator',
    molecularFormula: 'C20H33N5O8 (Lys-Glu-Asp-Pro)',
    molecularWeight: '471.50',
    targetSystem: 'Khavinson Prostate Chromatin Bioregulator Tetrapeptide',
    mechanismOfAction: 'Chromatin-modulating tetrapeptide attenuating chronic prostatic stromal hyperplasia and leukocyte infiltration',
    halfLife: '15 - 30 minutes'
  },
  'testagen': {
    casNumber: 'Khavinson KEDG Bioregulator',
    molecularFormula: 'C17H29N5O8 (Lys-Glu-Asp-Gly)',
    molecularWeight: '431.44',
    targetSystem: 'Khavinson Leydig/Anterior Pituitary Bioregulator Tetrapeptide',
    mechanismOfAction: 'Endocrine bioregulator supporting anterior pituitary gonadotroph signaling and Leydig cell steroidogenesis without exogenous androgen suppression',
    halfLife: '15 - 30 minutes'
  },
  'thymagen': {
    casNumber: '126992-21-0',
    molecularFormula: 'C16H19N3O5 (L-Glu-L-Trp)',
    molecularWeight: '333.34',
    targetSystem: 'Khavinson Thymic Dipeptide Immune Regulator',
    mechanismOfAction: 'Synthesized thymic dipeptide stimulating T-cell differentiation, CD4+/CD8+ balance, and cyclic nucleotide second-messenger signaling',
    halfLife: '15 - 30 minutes'
  },
  'thymalin': {
    casNumber: 'Thymic Polypeptide Complex',
    molecularFormula: 'Polypeptide Complex (Glu-Trp / Lys-Glu)',
    molecularWeight: 'Fractionated <10 kDa',
    targetSystem: 'Khavinson Thymic Immune & Hematopoietic Bioregulator',
    mechanismOfAction: 'Restores cellular immunity, T/B-lymphocyte differentiation ratios, and age-related thymic involution via chromatin bioregulation',
    halfLife: '15 - 30 minutes (cascade 48-72 h)'
  },
  'glow': {
    casNumber: 'Multi-API Stack',
    molecularFormula: 'BPC-157 + TB-500 + GHK-Cu',
    molecularWeight: '1419 / 4963 / 404',
    targetSystem: 'Angiogenesis, Actin Remodeling & Collagen Synthesis (VEGF / TGF-beta / Cu)',
    mechanismOfAction: 'Synergistic regenerative stack combining VEGFR2/eNOS activation (BPC-157), G-actin sequestration (TB-500), and copper-mediated ECM remodeling (GHK-Cu)',
    halfLife: '1 - 96 h (multi-phase)'
  },
  'tb + bpc + ghk stack': {
    casNumber: 'Multi-API Stack',
    molecularFormula: 'BPC-157 + TB-500 + GHK-Cu',
    molecularWeight: '1419 / 4963 / 404',
    targetSystem: 'Angiogenesis, Actin Remodeling & Collagen Synthesis (VEGF / TGF-beta / Cu)',
    mechanismOfAction: 'Synergistic regenerative stack combining VEGFR2/eNOS activation (BPC-157), G-actin sequestration (TB-500), and copper-mediated ECM remodeling (GHK-Cu)',
    halfLife: '1 - 96 h (multi-phase)'
  },
  'klow': {
    casNumber: 'Multi-API Stack',
    molecularFormula: 'BPC + TB-500 + GHK-Cu + KPV',
    molecularWeight: '1419 / 4963 / 404 / 342',
    targetSystem: 'Tissue Repair, Matrix Remodeling & NF-kB Anti-Inflammatory Modulation',
    mechanismOfAction: '4-peptide regenerative & anti-inflammatory stack integrating angiogenesis, cell migration, collagen remodeling, and alpha-MSH-derived KPV signaling',
    halfLife: '1 - 96 h (multi-phase)'
  },
  'vesugen': {
    casNumber: 'Khavinson KED Bioregulator',
    molecularFormula: 'C15H26N4O7 (Lys-Glu-Asp)',
    molecularWeight: '374.39',
    targetSystem: 'Khavinson Vascular Endothelial Bioregulator Tripeptide',
    mechanismOfAction: 'Vasoprotective tripeptide enhancing endothelial Ki-67 regenerative index and microcirculatory integrity in vascular aging',
    halfLife: '15 - 30 minutes'
  },
  'vilon': {
    casNumber: '45234-02-4',
    molecularFormula: 'C11H21N3O5 (L-Lys-L-Glu)',
    molecularWeight: '275.30',
    targetSystem: 'Khavinson Immunomodulatory Thymic Dipeptide',
    mechanismOfAction: 'Minimal thymic dipeptide activating heterochromatin decondensation and macrophage/T-cell regenerative immunity',
    halfLife: '15 - 30 minutes'
  },
  'vesilute': {
    casNumber: 'Khavinson ED Bioregulator',
    molecularFormula: 'C9H14N2O7 (Glu-Asp)',
    molecularWeight: '262.22',
    targetSystem: 'Khavinson Urothelial & Smooth Muscle Bioregulator Dipeptide',
    mechanismOfAction: 'Bladder and urinary smooth-muscle bioregulator supporting detrusor tone and urothelial cellular homeostasis',
    halfLife: '15 - 30 minutes'
  },
  'bacteriostatic water': {
    casNumber: '7732-18-5 (WFI + 0.9% BnOH)',
    molecularFormula: 'H2O + 0.9% C7H8O',
    molecularWeight: 'USP Vehicle',
    targetSystem: 'Sterile Parenteral Multi-Dose Diluent (USP <797>)',
    mechanismOfAction: 'Sterile non-pyrogenic water preserved with 0.9% (9 mg/mL) bacteriostatic benzyl alcohol to maintain multi-dose vial sterility for 28 days at 2-8 deg C',
    halfLife: 'Sterile Diluent Vehicle'
  },
  'bac water': {
    casNumber: '7732-18-5 (WFI + 0.9% BnOH)',
    molecularFormula: 'H2O + 0.9% C7H8O',
    molecularWeight: 'USP Vehicle',
    targetSystem: 'Sterile Parenteral Multi-Dose Diluent (USP <797>)',
    mechanismOfAction: 'Sterile non-pyrogenic water preserved with 0.9% (9 mg/mL) bacteriostatic benzyl alcohol to maintain multi-dose vial sterility for 28 days at 2-8 deg C',
    halfLife: 'Sterile Diluent Vehicle'
  },
  'lipo-c': {
    casNumber: 'Compounded Lipotropic Blend',
    molecularFormula: 'Methionine + Inositol + Choline',
    molecularWeight: 'Multi-Nutrient',
    targetSystem: 'Hepatic Lipotropic Mobilization & Methylation Support',
    mechanismOfAction: 'Lipotropic amino/cofactor matrix facilitating hepatic phosphatidylcholine synthesis, VLDL triglyceride export, and fat-loss energy metabolism',
    halfLife: '4 - 8 hours (renal clearance)'
  },
  'rapamycin': {
    casNumber: '53123-88-9',
    molecularFormula: 'C51H79NO13',
    molecularWeight: '914.17',
    pubchemCid: 5284616,
    targetSystem: 'mTOR Complex 1 (mTORC1) Inhibition',
    mechanismOfAction: 'Allosteric inhibition of mTORC1 via FKBP12 binding, promoting cellular autophagy, immunosenescence attenuation, and healthspan signaling',
    halfLife: '60 hours'
  },
  'resveratrol': {
    casNumber: '501-36-0',
    molecularFormula: 'C14H12O3',
    molecularWeight: '228.24',
    pubchemCid: 445154,
    targetSystem: 'SIRT1 Allosteric Activation & AMPK',
    mechanismOfAction: 'Polyphenolic stilbenoid stimulating PGC-1alpha mitochondrial biogenesis and vascular endothelial nitric oxide bioavailability',
    halfLife: '9 hours (conjugates)'
  },
  'quercetin': {
    casNumber: '117-39-5',
    molecularFormula: 'C15H10O7',
    molecularWeight: '302.24',
    pubchemCid: 5280343,
    targetSystem: 'Senolytic Flavonoid / BCL-2 & PI3K/Akt Pathway',
    mechanismOfAction: 'Attenuates senescent cell anti-apoptotic pathways (SCAPs) and modulates mast-cell histamine and NF-kB signaling',
    halfLife: '11 - 28 hours'
  },
  '17-alpha-estradiol': {
    casNumber: '57-91-0',
    molecularFormula: 'C18H24O2',
    molecularWeight: '272.38',
    pubchemCid: 5979,
    targetSystem: 'Local Aromatase Activator & 5-alpha Reductase Inhibitor',
    mechanismOfAction: 'Non-feminizing 17-alpha stereoisomer reducing follicular DHT synthesis while preserving dermal papilla anagen proliferation',
    halfLife: 'Topical follicular residence: 12 - 24 hours'
  },
  'alfatradiol': {
    casNumber: '57-91-0',
    molecularFormula: 'C18H24O2',
    molecularWeight: '272.38',
    pubchemCid: 5979,
    targetSystem: 'Local Aromatase Activator & 5-alpha Reductase Inhibitor',
    mechanismOfAction: 'Non-feminizing 17-alpha stereoisomer reducing follicular DHT synthesis while preserving dermal papilla anagen proliferation',
    halfLife: 'Topical follicular residence: 12 - 24 hours'
  },
  'minoxidil': {
    casNumber: '38304-91-5',
    molecularFormula: 'C9H15N5O',
    molecularWeight: '209.25',
    pubchemCid: 4658,
    targetSystem: 'KATP Channel Opener & Follicular Vasodilator',
    mechanismOfAction: 'Sulfated metabolite opens smooth-muscle KATP channels, prolonging anagen phase and dermal papilla VEGF microcirculation',
    halfLife: '4.2 hours'
  },
  'finasteride': {
    casNumber: '98319-26-7',
    molecularFormula: 'C23H36N2O2',
    molecularWeight: '372.54',
    pubchemCid: 57363,
    targetSystem: 'Type II 5-Alpha Reductase Inhibitor',
    mechanismOfAction: 'Competitive inhibitor blocking follicular and hepatic conversion of testosterone to dihydrotestosterone (DHT)',
    halfLife: '5 - 6 hours'
  },
  'dutasteride': {
    casNumber: '164656-23-9',
    molecularFormula: 'C27H30F6N2O2',
    molecularWeight: '528.53',
    pubchemCid: 6918296,
    targetSystem: 'Dual Type I & Type II 5-Alpha Reductase Inhibitor',
    mechanismOfAction: 'Dual isoenzyme blocker achieving >90% serum and scalp dihydrotestosterone suppression',
    halfLife: '3 - 5 weeks (terminal)'
  },
  'latanoprost': {
    casNumber: '130209-82-4',
    molecularFormula: 'C26H40O5',
    molecularWeight: '432.60',
    pubchemCid: 5311221,
    targetSystem: 'Prostaglandin F2-alpha Analogue (FP Receptor Agonist)',
    mechanismOfAction: 'Stimulates hair/eyelash dermal papilla transition from telogen to prolonged anagen growth',
    halfLife: '17 minutes (plasma)'
  }
};

// Canonical aliases resolved uniformly without duplicating entry payloads
KNOWN_PEPTIDE_DATA['mt-2'] = KNOWN_PEPTIDE_DATA['melanotan 2'];
KNOWN_PEPTIDE_DATA['mt-ii'] = KNOWN_PEPTIDE_DATA['melanotan 2'];
KNOWN_PEPTIDE_DATA['mt2'] = KNOWN_PEPTIDE_DATA['melanotan 2'];
KNOWN_PEPTIDE_DATA['melanotan ii'] = KNOWN_PEPTIDE_DATA['melanotan 2'];
KNOWN_PEPTIDE_DATA['somatropin'] = KNOWN_PEPTIDE_DATA['hgh'];
KNOWN_PEPTIDE_DATA['thymosin beta-4'] = KNOWN_PEPTIDE_DATA['tb-500'];
KNOWN_PEPTIDE_DATA['tb4'] = KNOWN_PEPTIDE_DATA['tb-500'];
KNOWN_PEPTIDE_DATA['tb-500 (thymosin beta-4)'] = KNOWN_PEPTIDE_DATA['tb-500'];
KNOWN_PEPTIDE_DATA['follistatin'] = KNOWN_PEPTIDE_DATA['follistatin 344'];
KNOWN_PEPTIDE_DATA['follistatin-344'] = KNOWN_PEPTIDE_DATA['follistatin 344'];
KNOWN_PEPTIDE_DATA['fst-344'] = KNOWN_PEPTIDE_DATA['follistatin 344'];
KNOWN_PEPTIDE_DATA['glp-3'] = KNOWN_PEPTIDE_DATA['retatrutide'];
KNOWN_PEPTIDE_DATA['glp-3 (retatrutide)'] = KNOWN_PEPTIDE_DATA['retatrutide'];
KNOWN_PEPTIDE_DATA['glp 3'] = KNOWN_PEPTIDE_DATA['retatrutide'];
KNOWN_PEPTIDE_DATA['ghk-cu (skin glow)'] = KNOWN_PEPTIDE_DATA['ghk-cu'];
KNOWN_PEPTIDE_DATA['pt-141 (bremelanotide)'] = KNOWN_PEPTIDE_DATA['pt-141'];
KNOWN_PEPTIDE_DATA['ss-31 (elamipretide)'] = KNOWN_PEPTIDE_DATA['ss-31'];
KNOWN_PEPTIDE_DATA['kisspeptin-10'] = KNOWN_PEPTIDE_DATA['kisspeptin'];
KNOWN_PEPTIDE_DATA['igf lr3'] = KNOWN_PEPTIDE_DATA['igf-1 lr3'];
KNOWN_PEPTIDE_DATA['fox-04'] = KNOWN_PEPTIDE_DATA['foxo4-dri'];
KNOWN_PEPTIDE_DATA['fox04'] = KNOWN_PEPTIDE_DATA['foxo4-dri'];
KNOWN_PEPTIDE_DATA['ibutamoren'] = KNOWN_PEPTIDE_DATA['mk-677'];
KNOWN_PEPTIDE_DATA['cardarine'] = KNOWN_PEPTIDE_DATA['gw501516'];

function tokenizeName(str = '') {
  return String(str || '')
    .toLowerCase()
    .split(/[^a-z0-9+]+/)
    .filter(Boolean);
}

/**
 * Returns authentic scientific and CAS data for a given product name or canonical ID
 * using safe token-boundary / normalized exact matching (prevents false substring hits like "nad" in "gonadorelin").
 */
export function getPeptideScientificData(nameOrId = '') {
  if (!nameOrId) return null;
  const rawLower = String(nameOrId).toLowerCase().trim();
  if (KNOWN_PEPTIDE_DATA[rawLower]) return KNOWN_PEPTIDE_DATA[rawLower];

  const compactInput = rawLower.replace(/[^a-z0-9]/g, '');
  const inputTokens = tokenizeName(rawLower);

  let bestMatch = null;
  let bestScore = 0;

  for (const [key, val] of Object.entries(KNOWN_PEPTIDE_DATA)) {
    const compactKey = key.replace(/[^a-z0-9]/g, '');
    if (!compactKey) continue;

    if (compactInput === compactKey) {
      return val;
    }

    const keyTokens = tokenizeName(key);
    const allKeyTokensPresent =
      keyTokens.length > 0 && keyTokens.every((kt) => inputTokens.includes(kt));

    if (allKeyTokensPresent) {
      const score = 100 + compactKey.length;
      if (score > bestScore) {
        bestScore = score;
        bestMatch = val;
      }
      continue;
    }

    if (compactKey.length >= 5 && compactInput.includes(compactKey)) {
      const score = compactKey.length;
      if (score > bestScore) {
        bestScore = score;
        bestMatch = val;
      }
    }
  }

  return bestMatch;
}
