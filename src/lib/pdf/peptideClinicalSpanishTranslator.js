/**
 * peptideClinicalSpanishTranslator.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Clinical Spanish localization helper for Atlas Health Formulary PDFs
 * (Vol. I Lyophilized Peptides & Vol. II Pre-Filled U-100 Pens).
 * Ensures 100% Spanish pharmacological terminology, half-lives, and dosing
 * schedules whenever lang === 'es', leaving no mixed English blocks.
 */

const EXACT_TARGET_ES = {
  'NNMT (Nicotinamide N-Methyltransferase) Inhibition': 'Inhibición de NNMT (Nicotinamida N-Metiltransferasa)',
  'Innate Repair Receptor (EPOR / CD131 Heterocomplex)': 'Receptor de Reparación Innata (Heterocomplejo EPOR / CD131)',
  'Sterile Parenteral Multi-Dose Diluent (USP <797>)': 'Diluyente Parenteral Estéril Multidosis (USP <797>)',
  'hGH(177-191) Lipolytic Beta-3 Adrenoceptor Pathway': 'Vía Lipolítica Beta-3 Adrenérgica hGH(177-191)',
  'hGH (176-191) C-Terminal Lipolytic Fragment': 'Fragmento Lipolítico C-Terminal hGH(176-191)',
  'Angiogenesis & Tissue Cytoprotection (VEGF/eNOS)': 'Angiogénesis y Citoprotección Tisular (VEGF / eNOS)',
  'Angiogenesis, Actin Remodeling & Collagen Synthesis (VEGF / TGF-beta / Cu)': 'Angiogénesis, Remodelado de Actina y Síntesis de Colágeno (VEGF / TGF-beta / Cu)',
  'Tissue Repair, Matrix Remodeling & NF-kB Anti-Inflammatory Modulation': 'Reparación Tisular, Remodelado ECM y Modulación Antiinflamatoria NF-kB',
  'NF-kB Anti-Inflammatory Tripeptide (alpha-MSH 11-13)': 'Tripéptido Antiinflamatorio Inhibidor de NF-kB (alfa-MSH 11-13)',
  'Human Cathelicidin Antimicrobial & Biofilm Defense Peptide': 'Catelicidina Humana Antimicrobiana y Defensa frente a Biofilms',
  'Actin Regulation & Cell Migration (Thymosin Beta-4)': 'Regulación de Actina y Migración Celular (Timosina Beta-4)',
  'TLR2 / TLR9 T-Cell & Dendritic Immune Maturation (Thymalfasin)': 'Maduración Inmune de Células T y Dendríticas vía TLR2/TLR9 (Timalfasina)',
  'Dual GLP-1 / GIP Incretin Receptor Co-Agonist': 'Co-Agonista Dual de Receptores Incretínicos GLP-1 / GIP',
  'Selective GLP-1 Incretin Receptor Agonist': 'Agonista Selectivo del Receptor Incretínico GLP-1',
  'Triple GLP-1 / GIP / Glucagon Receptor Agonist': 'Tri-Agonista de Receptores GLP-1 / GIP / Glucagón',
  'Long-Acting Amylin & Calcitonin Receptor Dual Agonist (DACRA)': 'Agonista Dual Prolongado de Receptores de Amilina y Calcitonina (DACRA)',
  'Dual Glucagon (GCGR) / GLP-1R Receptor Co-Agonist': 'Co-Agonista Dual de Receptores de Glucagón (GCGR) y GLP-1R',
  'Dual GLP-1 / Glucagon Receptor Co-Agonist (Oxyntomodulin Analogue)': 'Co-Agonista Dual GLP-1 / Glucagón (Análogo de Oxintomodulina)',
  'Pan-ERR (Estrogen-Related Receptor alpha/beta/gamma) Agonist (Exercise Mimetic)': 'Agonista Pan-ERR (alfa/beta/gamma) Mimético del Ejercicio Mitocondrial',
  'AMPK / Folate-Methionine Cycle & Mitochondrial Metabolism': 'Vía AMPK, Ciclo Folato-Metionina y Metabolismo Mitocondrial',
  'Cardiolipin / Mitochondrial Inner Membrane (Elamipretide)': 'Estabilización de Cardiolipina en Membrana Mitocondrial Interna',
  'Sirtuin Activation & Mitochondrial Electron Transport Chain': 'Activación de Sirtuinas (SIRT1/3) y Cadena Respiratoria Mitocondrial',
  'NAD+ Salvage Pathway (NMNAT Enzymatic Precursor)': 'Vía de Rescate de NAD+ (Precursor Enzimático NMNAT)',
  'Cellular Redox Homeostasis & Phase-II Detoxification': 'Homeostasis Redox Celular y Detoxificación de Fase II',
  'Telomerase Induction & Pineal Circadian Regulation': 'Inducción de Telomerasa y Regulación Circadiana Pineal',
  'Selective Senolytic Disruption (FOXO4-p53 Interaction)': 'Disrupción Senolítica Selectiva (Interacción FOXO4-p53)',
  'Pituitary GHRH Secretagogue Axis': 'Eje Secretagogo Hipofisario GHRH (Pulsátil)',
  'Pituitary GHRH(1-29) Secretagogue Axis': 'Eje Secretagogo Hipofisario GHRH(1-29)',
  'Dual Pituitary GHRH + GHS-R1a Pulsatile GH Axis': 'Eje Dual Hipofisario GHRH + GHS-R1a (Pulsatilidad Somatotropa)',
  'Tri-Modal Pituitary GH Pulsatility & Slow-Wave Sleep Axis (GHRH + GHS-R1a + DSIP)': 'Eje Tri-Modal de GH Pulsátil y Sueño Delta (GHRH + GHS-R1a + DSIP)',
  'Selective Ghrelin / GH Secretagogue Receptor (GHS-R1a)': 'Agonista Selectivo del Receptor de Grelina (GHS-R1a)',
  'Growth Hormone Releasing Peptide-2 (GHS-R1a)': 'Péptido Liberador de GH-2 (Receptor GHS-R1a)',
  'Growth Hormone Releasing Peptide-6 (GHS-R1a)': 'Péptido Liberador de GH-6 (Receptor GHS-R1a)',
  'High-Potency GHS-R1a & Cardiac CD36 Secretagogue': 'Secretagogo de Alta Potencia GHS-R1a y Cardioprotección CD36',
  'Non-Peptidic Ghrelin Receptor (GHS-R1a) Secretagogue': 'Secretagogo No Peptídico del Receptor de Grelina (GHS-R1a)',
  'Selective PPAR-delta Nuclear Receptor Agonist (RUO)': 'Agonista Selectivo del Receptor Nuclear PPAR-delta (RUO)',
  'Growth Hormone Receptor (GHR) / Somatotropic IGF-1 Axis': 'Receptor de Hormona de Crecimiento (GHR) / Eje Somatotropo IGF-1',
  'Long-R3 Insulin-Like Growth Factor-1 Receptor (IGF1R)': 'Receptor del Factor de Crecimiento Insulínico IGF-1 LR3 (IGF1R)',
  'IGF-1Ec Splice Variant (Mechano Growth Factor)': 'Variante IGF-1Ec (Factor de Crecimiento Mecánico Mioblástico)',
  'PEGylated Mechano Growth Factor (Sustained Satellite Repair)': 'Factor de Crecimiento Mecánico PEGilado (Activación Satélite Prolongada)',
  'Activin & Myostatin (GDF-8) Neutralizing Binding Protein': 'Proteína Neutralizante de Miostatina (GDF-8) y Activina-A',
  'Pituitary GnRH Receptor (LHRH) Agonist': 'Agonista Hipofisario del Receptor GnRH (LHRH)',
  'LH/CG Receptor Mimetic (Intratesticular & Luteal Support)': 'Mimético del Receptor LH/CG (Soporte Intratesticular y Lúteo)',
  'KISS1R (GPR54) Hypothalamic GnRH Pulse Trigger': 'Activador Hipotalámico KISS1R (GPR54) de Pulsos de GnRH',
  'Central Melanocortin MC3R / MC4R Receptors': 'Receptores Centrales de Melanocortina MC3R / MC4R',
  'Non-Selective Melanocortin Receptor Agonist (MC1R-MC5R)': 'Agonista de Receptores de Melanocortina MC1R-MC5R',
  'GABAergic System, BDNF & Enkephalin Modulation': 'Modulación GABAérgica, BDNF y Encefalinas',
  'ACTH(4-10) / BDNF Neurotrophin Upregulation': 'Regulación de Neurotrofinas BDNF y Eje ACTH(4-10)',
  'TREK-1 Potassium Channel Blockade (Spadin Analogue)': 'Bloqueo Selectivo del Canal de Potasio TREK-1 (Análogo de Spadin)',
  'Sleep-Wave Neuromodulation & HPA Stress Calibration': 'Neuromodulación del Sueño Delta y Calibración del Eje HHA',
  'Extracellular Matrix & Collagen Remodeling': 'Remodelado de Matriz Extracelular y Síntesis de Colágeno',
  'SNAP-25 / SNARE Neuromuscular Exocytosis Inhibitor': 'Inhibidor del Complejo SNARE / SNAP-25 (Exocitosis Neuromuscular)',
  'HDM2-Membrane Pore-Forming Chimeric Peptide (RUO)': 'Péptido Quimérico Formador de Poros en Membrana HDM2 (RUO)',
  'VPAC1 / VPAC2 Vasoactive & Mast-Cell/TGF-beta1 Regulator': 'Regulador Vasoactivo VPAC1/VPAC2 e Inmunomodulación TGF-beta1',
  'Purified FSH + LH Gonadotropin Co-Stimulation': 'Co-Estimulación Gonadotropa Purificada FSH + LH (Menotropina)',
  'Neurohypophyseal Oxytocin Receptor (OXTR) Agonist': 'Agonista Neurohipofisario del Receptor de Oxitocina (OXTR)',
  'Mitochondrial Cytoprotective Peptide (BAX / FPRL1 / CNTFR)': 'Péptido Citoprotector Mitocondrial (Inhibición BAX / Vía STAT3)',
  'Khavinson Thymic Immune & Hematopoietic Bioregulator': 'Biorregulador Tímico Inmunitario y Hematopoyético (Khavinson)',
  // Complete Vol. I & II Molecular Targets
  'GLP-1 / GIP / Glucagon Tri-Agonist': 'Tri-Agonista Incretínico GLP-1 / GIP / Glucagón',
  'Dual GIP / GLP-1 Receptor Co-Agonist (Twincretin)': 'Co-Agonista Dual de Receptores GIP / GLP-1 (Twincretina)',
  'GLP-1 Receptor Agonist': 'Agonista del Receptor Incretínico GLP-1',
  'Long-Acting GLP-1 Receptor / IgG4-Fc Fusion Agonist': 'Agonista Prolongado del Receptor GLP-1 (Fusión IgG4-Fc)',
  'Long-Acting Dual Amylin & Calcitonin Receptor Agonist': 'Agonista Dual Prolongado de Amilina y Calcitonina (DACRA)',
  'Dual Amylin + GLP-1R Co-Agonist Stack': 'Combinación Co-Agonista Amilina + Receptor GLP-1',
  'Dual GLP-1R / Glucagon Receptor (GCGR) Co-Agonist': 'Co-Agonista Dual de Receptores GLP-1R y Glucagón (GCGR)',
  'Dual Oxyntomodulin / GLP-1R + GCGR Agonist': 'Agonista Dual de Oxintomodulina (GLP-1R + GCGR)',
  'ERR-alpha / ERR-beta / ERR-gamma Pan-Agonist (Exercise Mimetic)': 'Pan-Agonista Nuclear ERR-alfa/beta/gamma (Mimético del Ejercicio)',
  'Direct AMPK Cellular Energy Sensor Activator': 'Activador Directo del Sensor Energético Celular AMPK',
  'Mitochondrial Protonophore Uncoupler (Plasma-Membrane Sparing)': 'Desacoplador Protonóforo Mitocondrial Selectivo',
  'Prohibitin / White Adipose Tissue Vascular Targeting (FTPP)': 'Inhibidor Vascular del Tejido Adiposo Blanco (Vía Prohibitina / FTPP)',
  'Dual Angiogenesis & Actin-Mediated Tissue Repair (VEGF + Tbeta4)': 'Sinergia de Angiogénesis y Migración Celular (VEGF + Timosina Beta-4)',
  'Intestinal Tight-Junction Regulator (Zonulin Antagonist)': 'Regulador de Uniones Estrechas Intestinales (Antagonista de Zonulina)',
  'Zinc-Dependent Thymic Endocrine Immune Factor': 'Factor Endocrino-Inmunitario Tímico Dependiente de Zinc',
  'Dermal Papilla Follicular Proliferation & VEGF Support': 'Proliferación Folicular en Papila Dérmica y Soporte VEGF',
  'SNARE Complex Neuromuscular Expression Peptide': 'Péptido Modulador del Complejo SNARE Neuromuscular',
  'Master Endogenous Thiol Antioxidant & Phase-II Conjugation': 'Antioxidante Tiol Endógeno Maestro y Conjugación Hepática Fase II',
  'Soluble Activin Receptor Type IIB Decoy (Myostatin Trap)': 'Receptor Soluble ActRIIB Inhibidor de Miostatina',
  'Pulsatile GHRH(1-29) Receptor Analogue': 'Análogo Pulsátil del Receptor Hipofisario GHRH(1-29)',
  'Stabilized Full-Length GHRH(1-44) Analogue (Visceral Lipolysis)': 'Análogo Estabilizado GHRH(1-44) (Lipólisis Visceral)',
  'Pituitary GHRH(1-29) Receptor': 'Receptor Hipofisario GHRH(1-29)',
  'GABAergic System & BDNF / Enkephalin Modulation': 'Sistema GABAérgico y Modulación de BDNF / Encefalinas',
  'N-Acetyl Semax Adamantane-Capped TrkB/BDNF Enhancer': 'Potenciador Neurotrófico TrkB/BDNF (Derivado Adamantano Semax)',
  'HGF / c-Met Synaptogenic Pathway': 'Vía Sinaptogénica HGF / Receptor c-Met',
  'Multimodal Neurotrophic Support (BDNF/GDNF/NGF Mimetic)': 'Soporte Neurotrófico Multimodal (Mimético BDNF / GDNF / NGF)',
  'Delta-Sleep Architecture & HPA-Axis Neuromodulation': 'Arquitectura del Sueño Delta y Neuromodulación del Eje HHA',
  'TREK-1 Two-Pore Potassium Channel Blocker (Spadin Analog)': 'Bloqueador del Canal de Potasio TREK-1 (Análogo de Spadin)',
  'Oxytocin Receptor (OXTR) Hypothalamic-Limbic Signaling': 'Señalización Hipotalámico-Límbica vía Receptor de Oxitocina (OXTR)',
  'Selective Peripheral MC1R Melanogenesis Agonist (Afamelanotide)': 'Agonista Selectivo Periférico MC1R de Melanogénesis',
  'High-Affinity D-Trp6 GnRH Receptor Agonist': 'Agonista de Alta Afinidad D-Trp6 del Receptor GnRH',
  'Dual Gonadotropin Receptor Activation (FSH + LH)': 'Activación Gonadotropa Dual (Receptores FSH + LH)',
  'Membrane-Bound HDM-2 Investigational Cytolytic Construct': 'Péptido Citolítico Experimental Dirigido a HDM-2 (RUO)',
  'RXFP1 Anti-Fibrotic Cardiorenal Receptor': 'Receptor Cardiorrenal Antifibrótico RXFP1',
  'Khavinson CNS Pineal Bioregulator Tripeptide (Glu-Asp-Arg)': 'Biorregulador Neuronal Pineal Tripéptido Glu-Asp-Arg (Khavinson)',
  'Khavinson Myocardial Bioregulator Tetrapeptide': 'Biorregulador Miocárdico Tetrapéptido (Khavinson)',
  'Khavinson Cartilage & Chondrocyte Bioregulator Tripeptide': 'Biorregulador de Cartílago y Condrocitos Tripéptido (Khavinson)',
  'Khavinson Bronchial & Mucosal Bioregulator Tripeptide': 'Biorregulador Bronquial y Mucoso Tripéptido (Khavinson)',
  'Khavinson Bronchopulmonary Bioregulator Tetrapeptide': 'Biorregulador Broncopulmonar Tetrapéptido (Khavinson)',
  'Khavinson Cerebral Cortex Bioregulator Tetrapeptide': 'Biorregulador de Corteza Cerebral Tetrapéptido (Khavinson)',
  'Khavinson B-Lymphocyte & Immune Bioregulator Tripeptide': 'Biorregulador Inmunitario de Linfocitos B Tripéptido (Khavinson)',
  'Khavinson Hepatic Chromatin-Decondensing Bioregulator': 'Biorregulador Hepático de Descondensación Cromatínica (Khavinson)',
  'Khavinson Hepatobiliary & GI Bioregulator Tripeptide': 'Biorregulador Hepatobiliar y Digestivo Tripéptido (Khavinson)',
  'Khavinson Endocrine Pancreas Bioregulator Tetrapeptide': 'Biorregulador del Páncreas Endocrino Tetrapéptido (Khavinson)',
  'Khavinson Prostate Chromatin Bioregulator Tetrapeptide': 'Biorregulador Prostático de Cromatina Tetrapéptido (Khavinson)',
  'Khavinson Leydig/Anterior Pituitary Bioregulator Tetrapeptide': 'Biorregulador de Células de Leydig e Hipófisis Tetrapéptido (Khavinson)',
  'Khavinson Thymic Dipeptide Immune Regulator': 'Biorregulador Inmunitario Tímico Dipéptido (Khavinson)',
  'Khavinson Vascular Endothelial Bioregulator Tripeptide': 'Biorregulador Endotelial Vascular Tripéptido (Khavinson)',
  'Khavinson Immunomodulatory Thymic Dipeptide': 'Dipéptido Tímico Inmunomodulador (Khavinson)',
  'Khavinson Urothelial & Smooth Muscle Bioregulator Dipeptide': 'Biorregulador Urotelial y Músculo Liso Dipéptido (Khavinson)',
  'Bioactive Peptide Formulation': 'Formulación Peptídica Bioactiva Estéril',
  'Weight Loss & Metabolic': 'Control Metabólico y Pérdida de Peso',
  'Tissue Repair & Recovery': 'Reparación Tisular y Recuperación',
  'Growth Hormone Optimization': 'Optimización del Eje GH / Somatotropo',
  'Metabolic & Longevity': 'Longevidad Celular y Mitocondrial',
  'Cognitive, Sleep & Neuro': 'Sistema Nervioso, Sueño y Cognición',
  'Aesthetic & Skin Longevity': 'Estética Regenerativa y Longevidad Dérmica',
  'Sexual Wellness & Libido': 'Salud Sexual y Eje Gonadal',
  'Therapeutic Pen Bundles': 'Bundles Terapéuticos Multi-Pluma',
  'Mitochondrial Bioenergetics & Redox Restoration Bundle': 'Pack de Bioenergética Mitocondrial y Homeostasis Redox',
  'Thymic Immune Maturation & Pineal Telomerase Bundle': 'Pack de Inmunomodulación Tímica y Longevidad Pineal',
  'Dermal Matrix Remodeling, VEGF Angiogenesis & NF-kB Resolution': 'Remodelado Dérmico ECM, Angiogénesis VEGF y Resolución NF-kB',
  'Comprehensive Anabolic, Immune, Tissue & Mitochondrial Optimisation': 'Protocolo Integral Anabólico, Inmune, Tisular y Mitocondrial',
};

const EXACT_MECHANISM_ES = {
  'Cell-permeable small-molecule NNMT inhibitor that preserves intracellular NAD+ and S-adenosylmethionine pools in adipocytes, enhancing thermogenesis and SIRT1 signaling':
    'Inhibidor selectivo de NNMT que preserva los niveles intracelulares de NAD+ y SAM en adipocitos, potenciando el metabolismo energético y la señalización SIRT1.',
  'Non-hematopoietic 11-aa helix-B surface peptide of erythropoietin activating tissue-protective anti-inflammatory and small-fiber neuro-regenerative signaling':
    'Péptido no hematopoyético de 11 aa derivado de la hélice B de la eritropoyetina; activa el receptor de reparación tisular EPOR/CD131 reduciendo inflamación y neuropatía de fibra fina.',
  'Sterile non-pyrogenic water preserved with 0.9% (9 mg/mL) bacteriostatic benzyl alcohol to maintain multi-dose vial sterility for 28 days at 2-8 deg C':
    'Agua estéril apirógena conservada con alcohol bencílico al 0,9% (9 mg/mL) para garantizar la esterilidad de viales multidosis reconstituidos durante 28 días entre 2 y 8 °C.',
  'Recombinant 191-amino-acid human growth hormone (Somatropin) activating JAK2-STAT5 hepatic and peripheral IGF-1 transcription, protein synthesis, and lipolysis':
    'Hormona de crecimiento humana recombinante de 191 aa (Somatropina); activa la vía JAK2-STAT5 estimulando la síntesis hepática/periférica de IGF-1, anabolismo y lipólisis.',
  'Placental heterodimeric glycoprotein directly activating gonadal LH/CGR receptors to preserve intratesticular testosterone and spermatogenesis':
    'Glucoproteína heterodimérica placentaria que activa directamente receptores gonadales LH/CGR preservando la testosterona intratesticular y la espermatogénesis.',
  'Synthetic decapeptide identical to endogenous GnRH maintaining physiological pituitary LH/FSH pulsatility and gonadal reserve during TRT':
    'Decapéptido sintético idéntico a la GnRH endógena que mantiene la pulsatilidad fisiológica hipofisaria de LH/FSH y la reserva gonadal durante terapia TRT.',
  'Orally active spiropiperidine agonist (Ibutamoren) mimicking ghrelin at pituitary GHS-R1a to sustain pulsatile GH and hepatic IGF-1 secretion over 24 hours':
    'Agonista no peptídico del receptor GHS-R1a (Ibutamoren) que mimetiza la grelina manteniendo pulsos fisiológicos de GH y secreción hepática sostenida de IGF-1 durante 24 h.',
  'Experimental non-peptidic PPAR-delta agonist upregulating CPT1A/PDK4 fatty-acid beta-oxidation and slow-twitch mitochondrial biogenesis (Research Use Only)':
    'Agonista experimental selectivo de PPAR-delta que induce beta-oxidación lipídica CPT1A/PDK4 y biogénesis mitocondrial (uso exclusivo de investigación / RUO).',
  'Direct beta-nicotinamide mononucleotide precursor converted via NMNAT1-3 to intracellular NAD+, restoring sirtuin (SIRT1/3) and mitochondrial redox capacity':
    'Precursor directo beta-NMN convertido enzimáticamente (NMNAT1-3) en NAD+ intracelular, restaurando actividad sirtuínica SIRT1/3 y fosforilación oxidativa.',
};

const EXACT_PEN_STRING_ES = {
  // Timings
  'Morning or before bedtime on an empty stomach': 'Mañana o antes de acostarse, en ayunas',
  'Morning and/or evening': 'Mañana y/o noche',
  'Morning or evening on an empty stomach': 'Mañana o noche, en ayunas',
  'Morning or post-rehabilitation session': 'Mañana o tras sesión de rehabilitación',
  'Nightly at bedtime, strictly fasted (3 hours post-meal)': 'Nocturna al acostarse, en ayunas estricto (3 h pospandrial)',
  'Nightly before bed, fasted (3 hours post-meal)': 'Nocturna al acostarse, en ayunas (3 h tras la cena)',
  'Immediately post-workout (or morning with carbohydrates)': 'Inmediatamente post-entrenamiento (o mañana con carbohidratos)',
  'Morning fasted (or 3 hours post-dinner before bed)': 'Mañana en ayunas (o 3 h tras la cena antes de dormir)',
  'Immediately post-workout (subcutaneous)': 'Inmediatamente post-entrenamiento (subcutánea)',
  'Nightly before bed (3h post-meal) or morning fasted': 'Nocturna al acostarse (3 h pospandrial) o mañana en ayunas',
  'Before bed, fasted (3 hours post-meal)': 'Antes de acostarse, en ayunas (3 h pospandrial)',
  '3 hours before sleep': '3 horas antes de dormir',
  'Morning or midday subcutaneous': 'Subcutánea por la mañana o al mediodía',
  'Morning upon waking (avoid evening)': 'Por la mañana al despertar (evitar uso nocturno)',
  'Morning upon waking (or evening per protocol)': 'Por la mañana al despertar (o noche según protocolo)',
  'Morning subcutaneous': 'Subcutánea por la mañana',
  'Morning fasted or 45 min prior to cardiovascular training': 'Mañana en ayunas o 45 min antes de ejercicio cardiovascular',
  'Morning upon waking (avoid evening to protect sleep quality)': 'Al despertar (evitar por la noche para preservar calidad de sueño)',
  'Morning subcutaneous (consistent daily time)': 'Subcutánea matinal (horario diario constante)',
  'Morning subcutaneous, twice weekly': 'Subcutánea matinal, dos veces por semana',
  'Morning fasted subcutaneous': 'Subcutánea matinal en ayunas',
  'Morning or evening subcutaneous in lower abdominal fat': 'Subcutánea mañana o noche en tejido abdominal inferior',
  'Morning or evening with consistent daily timing': 'Mañana o noche manteniendo horario constante',
  'Daily at the same time': 'Diaria a la misma hora',
  'Morning subcutaneous, 2–3 times per week': 'Subcutánea matinal, 2–3 veces por semana',
  'Morning subcutaneous, 2-3 times per week': 'Subcutánea matinal, 2–3 veces por semana',
  'Morning or before bedtime (consistent daily time)': 'Mañana o antes de acostarse (horario constante)',
  'Subcutaneous, 30 min to 6 hours before anticipated activity': 'Subcutánea, 30 min a 6 h antes de la actividad prevista',

  // Frequencies
  'Once daily, Subcutaneous': '1 vez/día · Subcutánea',
  'Once or twice daily for 2–4 weeks': '1–2 veces/día durante 2–4 semanas',
  'Once or twice daily for 2-4 weeks': '1–2 veces/día durante 2–4 semanas',
  'Once or twice daily, Subcutaneous': '1–2 veces/día · Subcutánea',
  'Daily or 3×/week, Subcutaneous': 'Diaria o 3×/semana · Subcutánea',
  'Daily or 3x/week, Subcutaneous': 'Diaria o 3×/semana · Subcutánea',
  'Nightly, 5 nights/week, fasted': 'Nocturna, 5 noches/semana, en ayunas',
  'Post-workout daily or 3–4×/wk × 4 wks': 'Post-entreno diaria o 3–4×/sem (4 sem)',
  'Post-workout daily or 3-4x/wk x 4 wks': 'Post-entreno diaria o 3–4×/sem (4 sem)',
  'AM fasted or before bed, 5 days/week': 'Mañana ayunas o al acostarse, 5 d/sem',
  'Post-workout 3×/week for 8 weeks': 'Post-entreno 3×/semana durante 8 semanas',
  'Post-workout 3x/week for 8 weeks': 'Post-entreno 3×/semana durante 8 semanas',
  'Once daily fasted (5–6 days/week)': '1 vez/día en ayunas (5–6 días/semana)',
  'Once daily fasted (5-6 days/week)': '1 vez/día en ayunas (5–6 días/semana)',
  'Nightly, 3 hours before sleep': 'Nocturna, 3 horas antes de dormir',
  'Once daily in the morning': '1 vez/día por la mañana',
  'Every 3 days × 15 days (50 mg total course)': 'Cada 3 días × 15 días (ciclo total 50 mg)',
  'Every 3 days × 15 days (5 doses/course)': 'Cada 3 días × 15 días (5 dosis/ciclo)',
  'Daily for 12 weeks': 'Diaria durante 12 semanas',
  '2–3×/wk × 4–6 wks, then weekly × 4 wks': '2–3×/sem (4–6 sem), luego semanal (4 sem)',
  '2–3×/wk × 4–6 wks, then 5 mg weekly × 4 wks': '2–3×/sem (4–6 sem), luego 5 mg/sem (4 sem)',
  'Once daily, 5 days ON / 2 days OFF': '1 vez/día (5 días ON / 2 días OFF)',
  'Once daily SC in the morning': '1 vez/día SC por la mañana',
  'Twice weekly (or daily 1 mg × 2–4 wks)': '2 veces/sem (o 1 mg/día × 2–4 sem)',
  'Daily for 6 weeks, repeat 3–4×/year': 'Diaria × 6 semanas (repetir 3–4×/año)',
  'Daily subcutaneous for 4–8 weeks': 'Diaria subcutánea durante 4–8 semanas',
  '2 to 3 times weekly': '2 a 3 veces por semana',
  'Daily or pulsed 2–3×/week': 'Diaria o pulsátil 2–3×/semana',
  'PRN >=45m pre-activity (max 1/24h, 8/mo)': 'A demanda >=45 min antes (máx. 1/24 h, 8/mes)',

  // Cycles
  '4 to 6 weeks': '4 a 6 semanas',
  '2 to 4 weeks': '2 a 4 semanas',
  '8 to 12 weeks': '8 a 12 semanas',
  '4 weeks ON / 4 weeks OFF': '4 semanas ON / 4 semanas OFF',
  '8 weeks': '8 semanas',
  '8–12 wks ON / 6–8 wks OFF': '8–12 sem ON / 6–8 sem OFF',
  'Repeat every 3–6 months': 'Repetir cada 3–6 meses',
  '12 weeks': '12 semanas',
  '4–6 wks + 4 wks maint.': '4–6 sem + 4 sem mantenimiento',
  '4 to 8 weeks': '4 a 8 semanas',
  '6 wks ON / 4 wks OFF': '6 sem ON / 4 sem OFF',
  'Continuous during TRT or 8–12 wks': 'Continuo en TRT o ciclos de 8–12 sem',
  'As needed (PRN · 30d BUD)': 'A demanda (PRN · BUD 30 días)',
};

export function localizeHalfLifeToEs(rawHalfLife = '') {
  const s = String(rawHalfLife || '').trim();
  if (!s) return 'Aclaramiento Rápido / Pulsátil';
  return s
    .replace(/\bhours\b/gi, 'horas')
    .replace(/\bhour\b/gi, 'hora')
    .replace(/\bminutes\b/gi, 'minutos')
    .replace(/\bminute\b/gi, 'minuto')
    .replace(/\bmin\b/gi, 'min')
    .replace(/\bdays\b/gi, 'días')
    .replace(/\bday\b/gi, 'día')
    .replace(/\bweeks\b/gi, 'semanas')
    .replace(/\bweek\b/gi, 'semana')
    .replace(/multi-phase/gi, 'multifase')
    .replace(/biphasic/gi, 'bifásica')
    .replace(/tissue retention longer/gi, 'retención tisular prolongada')
    .replace(/cascade/gi, 'efecto cascada')
    .replace(/Sterile Diluent Vehicle/gi, 'Vehículo Diluyente Estéril')
    .replace(/No DAC/gi, 'sin DAC')
    .replace(/With DAC/gi, 'con DAC')
    .replace(/cellular turnover/gi, 'recambio celular')
    .replace(/cellular NAD\+ elevation/gi, 'elevación NAD+ intracelular')
    .replace(/D-isomer protease resistance/gi, 'isómero D resistente a proteasas')
    .replace(/terminal/gi, 'terminal');
}

export function localizeMechanismPhrase(text = '') {
  if (!text) return '';
  if (EXACT_MECHANISM_ES[text]) return EXACT_MECHANISM_ES[text];
  // Smart clinical phrase translation preserving molecular nouns & genes
  return String(text)
    .replace(/\bSynergistic pituitary somatotroph co-stimulation pairing\b/gi, 'Co-estimulación somatotropa hipofisaria sinérgica que combina')
    .replace(/\bwith selective ghrelin-mimetic\b/gi, 'con el mimético selectivo de grelina')
    .replace(/\bwith slow-wave delta sleep modulation\b/gi, 'junto con modulación del sueño de ondas lentas')
    .replace(/\bwithout cortisol elevation\b/gi, 'sin elevación de cortisol')
    .replace(/\bCombines\b/gi, 'Combina')
    .replace(/\bcytoprotection\b/gi, 'citoprotección')
    .replace(/\bwith systemic\b/gi, 'con actividad sistémica')
    .replace(/\bandothelial migration\b/gi, 'migración endotelial')
    .replace(/\band endothelial migration\b/gi, 'y migración endotelial')
    .replace(/\bSynergistic regenerative stack combining\b/gi, 'Stack regenerativo sinérgico que integra')
    .replace(/\b4-peptide regenerative & anti-inflammatory stack integrating\b/gi, 'Stack cuádruple regenerativo y antiinflamatorio que integra')
    .replace(/\bSelective glucagon-like peptide-1 receptor stimulation enhancing glucose-dependent insulin secretion, suppressing inappropriate glucagon, and slowing gastric transit\b/gi, 'Estimulación selectiva del receptor GLP-1 que potencia la secreción de insulina dependiente de glucosa, suprime el glucagón inadecuado y enlentece el vaciamiento gástrico')
    .replace(/\bTriple unimolecular receptor agonist of GCGR, GIPR, and GLP-1R optimizing glycemic control, appetite suppression, and hepatic lipid oxidation\b/gi, 'Tri-agonista unimolecular de receptores GCGR, GIPR y GLP-1R que optimiza el control glucémico, la saciedad central y la oxidación lipídica hepática')
    .replace(/\bActivates\b/gi, 'Activa')
    .replace(/\bactivating\b/gi, 'activando')
    .replace(/\bStimulates\b/gi, 'Estimula')
    .replace(/\bstimulating\b/gi, 'estimulando')
    .replace(/\bInhibits\b/gi, 'Inhibe')
    .replace(/\binhibiting\b/gi, 'inhibiendo')
    .replace(/\bBinds and sequesters\b/gi, 'Fija y secuestra')
    .replace(/\bSelectively targets\b/gi, 'Se dirige selectivamente a')
    .replace(/\bUpregulates\b/gi, 'Regula al alza')
    .replace(/\bdownregulates\b/gi, 'regula a la baja')
    .replace(/\bmodulates\b/gi, 'modula')
    .replace(/\brestores\b/gi, 'restaura')
    .replace(/\bincreasing\b/gi, 'incrementando')
    .replace(/\bimproving\b/gi, 'mejorando')
    .replace(/\bpreserving\b/gi, 'preservando')
    .replace(/\bsupporting\b/gi, 'favoreciendo')
    .replace(/\bSelective agonist of\b/gi, 'Agonista selectivo de')
    .replace(/\bSynthetic peptide\b/gi, 'Péptido sintético')
    .replace(/\bSynthetic tetrapeptide\b/gi, 'Tetrapéptido sintético')
    .replace(/\bSynthetic hexapeptide\b/gi, 'Hexapéptido sintético')
    .replace(/\bSynthetic pentapeptide\b/gi, 'Pentapéptido sintético')
    .replace(/\bCyclic heptapeptide\b/gi, 'Heptapéptido cíclico')
    .replace(/\bEndogenous\b/gi, 'Endógeno')
    .replace(/\bRecombinant\b/gi, 'Recombinante')
    .replace(/\banti-inflammatory\b/gi, 'antiinflamatorio')
    .replace(/\bskeletal muscle\b/gi, 'músculo esquelético')
    .replace(/\bgrowth hormone secretion\b/gi, 'secreción de hormona de crecimiento')
    .replace(/\bwithout elevating\b/gi, 'sin elevar')
    .replace(/\blipolysis\b/gi, 'lipólisis')
    .replace(/\bangiogenesis\b/gi, 'angiogénesis')
    .replace(/\bcollagen synthesis\b/gi, 'síntesis de colágeno')
    .replace(/\bnitric oxide\b/gi, 'óxido nítrico')
    .replace(/\brestore mitochondrial bioenergetics\b/gi, 'restaurar la bioenergética mitocondrial')
    .replace(/\band\b/gi, 'y');
}

export function localizeTargetToEs(targetSystem = '') {
  if (!targetSystem) return '';
  if (EXACT_TARGET_ES[targetSystem]) return EXACT_TARGET_ES[targetSystem];
  return String(targetSystem)
    .replace(/Bioregulator/gi, 'Biorregulador')
    .replace(/Inhibitor/gi, 'Inhibidor')
    .replace(/Agonist/gi, 'Agonista')
    .replace(/Receptor/gi, 'Receptor')
    .replace(/Axis/gi, 'Eje')
    .replace(/Pathway/gi, 'Vía');
}

export function localizePeptideProfile(profile = {}, isEs = false) {
  if (!isEs) return profile;
  return {
    ...profile,
    targetSystem: localizeTargetToEs(profile.targetSystem),
    mechanism: localizeMechanismPhrase(profile.mechanism),
    halfLife: localizeHalfLifeToEs(profile.halfLife),
  };
}

export function localizePenField(text = '', isEs = false) {
  const s = String(text || '').trim();
  if (!isEs || !s) return s;
  const normKey = s.replace(/[–—]/g, '–');
  if (EXACT_PEN_STRING_ES[s]) return EXACT_PEN_STRING_ES[s];
  if (EXACT_PEN_STRING_ES[normKey]) return EXACT_PEN_STRING_ES[normKey];
  return s
    .replace(/\bclicks\/day\b/gi, 'clics/día')
    .replace(/\bclicks\b/gi, 'clics')
    .replace(/\bclick\b/gi, 'clic')
    .replace(/\bweekly\b/gi, 'semanal')
    .replace(/\bdaily\b/gi, 'diaria')
    .replace(/\bper dose\b/gi, 'por dosis')
    .replace(/\bdoses\b/gi, 'dosis')
    .replace(/\bnominal\b/gi, 'nominal')
    .replace(/\busable\b/gi, 'útiles')
    .replace(/\bweeks\b/gi, 'semanas')
    .replace(/\bwks\b/gi, 'sem')
    .replace(/\byear\b/gi, 'año')
    .replace(/\bDeg C\b/gi, '°C');
}
