'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { z } from 'zod';
import { canonicalFormResolver } from '@/schemas/firestoreConverters';

const inquiryValidationSchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().email(),
  message: z.string().trim().min(1),
});
import {
  X,
  Mail,
  Send,
  Check,
  Building2,
  FlaskConical,
  FileText,
  Search,
  ExternalLink,
  ShieldCheck,
  Loader2,
  Clock,
  Sparkles,
  Dna,
  Tag,
  RefreshCw
} from 'lucide-react';
import { useAlgoliaSearch } from '@/hooks/data/useAlgoliaSearch';
import { triggerHaptic } from '@/utils/haptics';
import toast from '@/lib/toast';
import InternationalPhoneInput from '@/components/ui/InternationalPhoneInput';
import { getCachedDetectedCountry, getDetectedCountry } from '@/utils/geoIp';
import '@/styles/publicDesignSystem.css';

const INQUIRY_TOPICS_ETERNA = [
  {
    id: 'eterna_b2b_beta',
    labelEn: 'Free Clinic Beta & B2B Portal Onboarding (until 31 Jan 2027)',
    labelEs: 'Beta Clínica Gratuita y Alta Portal B2B (hasta 31 ene 2027)',
    icon: Building2,
    placeholderEn: 'Share your clinic name, estimated active patients/month, number of clinicians, and preferred onboarding timeline...',
    placeholderEs: 'Indique el nombre de su clínica, pacientes activos/mes estimados, número de profesionales y fecha preferida...'
  },
  {
    id: 'eterna_dna_genage',
    labelEn: 'GEN age / ProGen (DNA ~700K SNPs) & Raw File Import',
    labelEs: 'GEN age / ProGen (ADN ~700K SNPs) e Importación de Archivo',
    icon: Dna,
    placeholderEn: 'Ask about at-home saliva kits, importing raw .TXT/.CSV files (23andMe, Ancestry, MyHeritage, TellmeGen), or pharmacogenetics (>400 drugs)...',
    placeholderEs: 'Consulte sobre kits de saliva, importación de archivos .TXT/.CSV (23andMe, Ancestry, MyHeritage, TellmeGen) o farmacogenética (>400 fármacos)...'
  },
  {
    id: 'eterna_proage_agescan',
    labelEn: 'ProAge™ Biological Age & AgeScan 35/48 Panels',
    labelEs: 'Edad Biológica ProAge™ y Paneles AgeScan 35/48',
    icon: Sparkles,
    placeholderEn: 'Ask about the GrimAge proteomic clock (>1,000 proteins, 12p PDF), AgeScan 35/48 blood biomarkers, or retest cadence...',
    placeholderEs: 'Consulte sobre el reloj proteómico GrimAge (>1.000 proteínas, PDF 12p), biomarcadores AgeScan 35/48 o frecuencia de repetición...'
  },
  {
    id: 'eterna_wearables',
    labelEn: 'Open Wearables (8 platforms) & Smart Rings',
    labelEs: 'Wearables Abiertos (8 plataformas) y Anillos Inteligentes',
    icon: RefreshCw,
    placeholderEn: 'Ask about Apple Health, Health Connect, Garmin, Oura, Fitbit, Polar, Withings, Dexcom CGM, or native ETERNA smart rings...',
    placeholderEs: 'Consulte sobre Apple Health, Health Connect, Garmin, Oura, Fitbit, Polar, Withings, Dexcom CGM o anillos ETERNA...'
  },
  {
    id: 'eterna_gdpr_general',
    labelEn: 'EU GDPR Privacy & General ETERNA® Inquiry',
    labelEs: 'Privacidad RGPD (UE) y Consulta General ETERNA®',
    icon: ShieldCheck,
    placeholderEn: 'Ask about EU-GDPR pseudonymization, partner EU labs, pricing in EUR/USD/AED, or anything else about ETERNA®...',
    placeholderEs: 'Consulte sobre seudonimización RGPD europeo, laboratorios UE, tarifas en EUR/USD/AED o cualquier otra duda sobre ETERNA®...'
  }
];

const INQUIRY_TOPICS_PEPTIDES = [
  {
    id: 'coa_specs',
    labelEn: 'Analytical CoA & Batch Purity Verification',
    labelEs: 'Certificado de Análisis (CoA) y Pureza de Lote',
    icon: ShieldCheck,
    placeholderEn: 'Please specify required lot numbers, HPLC/MS test requirements, or analytical documentation needed...',
    placeholderEs: 'Indique número de lote, requerimientos de ensayos HPLC/MS o documentación analítica necesaria...'
  },
  {
    id: 'clinical_dosing',
    labelEn: 'Clinical Dosing, Titration & Protocols',
    labelEs: 'Dosificación Clínica, Titulación y Protocolos',
    icon: FileText,
    placeholderEn: 'Describe your clinical application, patient population context, or titration schedule query...',
    placeholderEs: 'Describa su aplicación clínica, perfil de pacientes o consulta sobre pauta de titulación...'
  },
  {
    id: 'wholesale_access',
    labelEn: 'Wholesale Pricing & Practitioner Account',
    labelEs: 'Tarifas Mayoristas y Cuenta Profesional',
    icon: Building2,
    placeholderEn: 'Tell us about your clinic volume, compounding frequency, or wholesale onboarding questions...',
    placeholderEs: 'Indique volumen estimado de su clínica, frecuencia de formulación o dudas de registro...'
  },
  {
    id: 'custom_synthesis',
    labelEn: 'Custom Peptide Synthesis & Lyophilization',
    labelEs: 'Síntesis Personalizada y Liofilización',
    icon: FlaskConical,
    placeholderEn: 'Specify amino acid sequence, desired mass (mg/g), purity threshold (≥98-99%), and salt form...',
    placeholderEs: 'Especifique secuencia de aminoácidos, masa requerida (mg/g), pureza mínima y sal deseada...'
  },
  {
    id: 'general_inquiry',
    labelEn: 'General Institutional Inquiry',
    labelEs: 'Consulta Institucional General',
    icon: Mail,
    placeholderEn: 'How can the Atlas Services medical & scientific affairs desk assist your practice?',
    placeholderEs: '¿En qué puede asistirle el equipo médico y científico de Atlas Services?'
  }
];

const INQUIRY_TOPICS_PELLETS_B2B_SCHEDULE = [
  {
    id: 'pellets_pack10_quote',
    labelEn: 'Wholesale Pack ×10 & Clinic Volume Quote',
    labelEs: 'Cotización Mayorista Pack ×10 y Volumen',
    icon: Tag,
    placeholderEn: 'Request official wholesale quotation for bioidentical hormone pellets, Pack ×10 (-10%) volume tiers, or clinic account pricing...',
    placeholderEs: 'Solicite cotización mayorista de pellets hormonales bioidénticos, descuentos Pack ×10 (-10%) o tarifas para su clínica...'
  },
  {
    id: 'pellets_female_bhrt',
    labelEn: 'Female BHRT / Gynecology Pellet Dosing & Protocols',
    labelEs: 'Protocolos Ginecología y THS Femenina (BHRT)',
    icon: FileText,
    placeholderEn: 'Inquire about 17β-Estradiol, Bi-Est 50:50, Progesterone (P4), or female low-dose Testosterone pellet selection and target serum ranges...',
    placeholderEs: 'Consulte sobre selección de dosis en 17β-Estradiol, Bi-Est 50:50, Progesterona o Testosterona femenina y rangos séricos objetivo...'
  },
  {
    id: 'pellets_male_trt',
    labelEn: 'Male TRT & Testosterone + Anastrozole Protocols',
    labelEs: 'Protocolos TRT Masculino y Testosterona + Anastrozol',
    icon: FlaskConical,
    placeholderEn: 'Specify target testosterone ranges, multi-pellet implantation totals, or T + Anastrozole synergy formulations...',
    placeholderEs: 'Especifique rangos séricos objetivo, dosificación total multi-pellet o formulaciones sinérgicas de Testosterona + Anastrozol...'
  },
  {
    id: 'pellets_trocars',
    labelEn: 'Surgical Trocar Kits (3.2 mm / 4.5 mm) & Implantation',
    labelEs: 'Kits Quirúrgicos de Trócar (3.2 mm / 4.5 mm)',
    icon: RefreshCw,
    placeholderEn: 'Ask about sterile single-use 3.2 mm vs 4.5 mm trocar kit compatibility, cannula sizing, or implantation training support...',
    placeholderEs: 'Consulte compatibilidad de trócares desechables de 3.2 mm frente a 4.5 mm, calibre de cánula o soporte técnico de implantación...'
  },
  {
    id: 'pellets_eu_gmp_coa',
    labelEn: 'EU GMP Quality Dossiers (E-Beam SAL 10⁻⁶ & CoA)',
    labelEs: 'Dossiers EU GMP (E-Beam SAL 10⁻⁶ y CoA)',
    icon: ShieldCheck,
    placeholderEn: 'Request batch Certificates of Analysis (≥99.5% HPLC), endotoxin (<0.25 EU/mg), sterility SAL 10⁻⁶ docs, or cold-chain logistics...',
    placeholderEs: 'Solicite Certificados de Análisis (HPLC ≥99.5%), endotoxinas (<0.25 EU/mg), esterilidad SAL 10⁻⁶ o logística de envío...'
  }
];

const INQUIRY_TOPICS_PEPTIDES_B2B_SCHEDULE = [
  {
    id: 'b2b_pack10_volume_quote',
    labelEn: 'Wholesale Pack ×10 & Volume Tier Quote',
    labelEs: 'Cotización Mayorista Pack ×10 y Volumen',
    icon: Tag,
    placeholderEn: 'Request official wholesale proforma quotation for Pack ×10 boxes, multi-pack clinic tiers (50+ / 100+ vials), or institutional pricing in your selected currency...',
    placeholderEs: 'Solicite cotización formal mayorista para formatos Pack ×10, niveles de volumen para clínicas (50+ / 100+ viales) o tarifas institucionales en la divisa seleccionada...'
  },
  {
    id: 'coa_hplc_batch_verification',
    labelEn: 'Analytical COA (≥99.0% HPLC & MS) & Batch Docs',
    labelEs: 'Certificados Analíticos COA (≥99.0% HPLC) y Lotes',
    icon: ShieldCheck,
    placeholderEn: 'Request lot-specific HPLC chromatograms (≥99.0% purity), Mass Spectrometry (MS) identity reports, endotoxin (<0.05 EU/mg), and sterility release dossiers...',
    placeholderEs: 'Solicite cromatogramas HPLC por lote (pureza ≥99.0%), espectrometría de masas (MS), control de endotoxinas (<0.05 EU/mg) y certificados de esterilidad...'
  },
  {
    id: 'fda_503a_compounding_status',
    labelEn: '503A Compounding & Regulatory Classification',
    labelEs: 'Estatus Regulatorio FDA 503A y Formulación Magistral',
    icon: FileText,
    placeholderEn: 'Inquire about HHS/FDA 503A enforcement discretion categories, USP/EP monograph compliance, or regulatory documentation for licensed clinics and pharmacies...',
    placeholderEs: 'Consulte sobre la elegibilidad bajo discreción de ejecución 503A (HHS/FDA), cumplimiento de monografías USP/EP y respaldo regulatorio para clínicas y farmacias...'
  },
  {
    id: 'international_dispatch_customs',
    labelEn: 'International Express Dispatch, Customs & Lead Times',
    labelEs: 'Envío Internacional Express, Aduanas y Plazos',
    icon: Clock,
    placeholderEn: 'Inquire about guaranteed international courier dispatch (US, EU, UK, UAE/GCC, LATAM), door-to-door customs clearance, and estimated transit lead times...',
    placeholderEs: 'Consulte sobre envíos internacionales garantizados (EE. UU., Europa, Reino Unido, EAU/GCC, Latinoamérica), despacho aduanero puerta a puerta y tiempos estimados de tránsito...'
  },
  {
    id: 'clinical_reconstitution_synergies',
    labelEn: 'Clinical Reconstitution, Dosing & Synergies',
    labelEs: 'Protocolos de Reconstitución, Posología y Sinergias',
    icon: Sparkles,
    placeholderEn: 'Consult our medical affairs team on bacteriostatic water (BAC) reconstitution volumes, U-100 syringe unit conversions, titration schedules, or peptide stacking...',
    placeholderEs: 'Consulte con dirección médica sobre volúmenes de reconstitución con agua bacteriostática (BAC), conversión a unidades U-100, pautas de titulación o sinergias...'
  },
  {
    id: 'clinic_distributor_onboarding',
    labelEn: 'Clinic / Distributor Account & Custom Synthesis',
    labelEs: 'Alta de Cuenta Clínica / Distribuidor y Marca Propia',
    icon: Building2,
    placeholderEn: 'Apply for a recurring wholesale clinic or regional distributor account, commercial terms, or custom contract lyophilization / private label vials...',
    placeholderEs: 'Solicite apertura de cuenta institucional recurrente para clínica o distribuidor, condiciones comerciales o liofilización por contrato / marca propia...'
  }
];

const INQUIRY_TOPICS_NUTRIGEN = [
  {
    id: 'quotation_request',
    labelEn: 'Prescription Quotation & Compounding Pricing',
    labelEs: 'Cotización de Prescripción y Precio Oficial',
    icon: Tag,
    placeholderEn: 'Request official quotation, dispensary fulfillment costs, insurance reimbursement support, or shipping delivery options...',
    placeholderEs: 'Solicite presupuesto oficial, costes de formulación magistral, documentación para reembolso o plazos de entrega...'
  },
  {
    id: 'prescription_renewal',
    labelEn: 'Treatment Refill & Direct Prescription Renewal',
    labelEs: 'Renovación y Reposición Directa de Prescripción',
    icon: RefreshCw,
    placeholderEn: 'Confirm current posological adherence, remaining capsule count, preferred refill delivery address, and renewal authorization...',
    placeholderEs: 'Confirme adherencia a la pauta, cápsulas restantes en el frasco, dirección de entrega para la reposición y solicitud de renovación...'
  },
  {
    id: 'genomics_correlation',
    labelEn: 'Fagron Genomics NutriGen™ & DNA Correlation',
    labelEs: 'Correlación de Fagron Genomics NutriGen™ & ADN',
    icon: Dna,
    placeholderEn: 'Inquire about how your NutriGen genetic analysis (metabolism, detoxification, inflammation, oxidative stress) determined the active ingredients and dosages...',
    placeholderEs: 'Consulte cómo su análisis genético NutriGen (metabolismo, detoxificación, inflamación, estrés oxidativo) determinó los principios activos y dosis...'
  },
  {
    id: 'rx_details',
    labelEn: 'Prescription Details & Treatment Protocol Support',
    labelEs: 'Detalles de la Prescripción y Soporte del Tratamiento',
    icon: ShieldCheck,
    placeholderEn: 'Inquire about the sequential 3-phase progression (Detox 1, Detox 2, Cellular Supplementation), active compound synergies, or clinical targets...',
    placeholderEs: 'Consulte sobre la progresión secuencial en 3 fases (Detox 1, Detox 2, Suplementación Celular), sinergias de activos o dianas clínicas...'
  },
  {
    id: 'compounding_formulation',
    labelEn: 'Compounding Formulation, Actives & Oral Capsules',
    labelEs: 'Fórmula Magistral, Principios Activos y Cápsulas Orales',
    icon: FlaskConical,
    placeholderEn: 'Ask regarding active compounds (GreenSelect™, Silymarin, Quercetin, Resveratrol, Curcumin, Melatonin), peptide synthesis, excipients, or tolerability...',
    placeholderEs: 'Consulte sobre los principios activos (GreenSelect™, Silimarina, Quercetina, Resveratrol, Curcumina, Melatonina), síntesis de péptidos, excipientes o tolerancia...'
  },
  {
    id: 'posology_schedule',
    labelEn: 'Posology Protocol, Administration Window & Morning Routine',
    labelEs: 'Pauta Posológica, Horario de Administración y Rutina Matutina',
    icon: Clock,
    placeholderEn: 'Inquire about daily morning capsule administration with meals, missed dose guidelines, or phase transitions...',
    placeholderEs: 'Consulte sobre la toma matutina diaria de cápsulas con comida, pautas para dosis olvidadas o transición entre fases...'
  },
  {
    id: 'cycle_refill',
    labelEn: 'Prescription Cycle Refill & Dispensary Logistics',
    labelEs: 'Renovación de Ciclo de Prescripción y Envío de Farmacia',
    icon: Building2,
    placeholderEn: 'Inquire about dispensing sequential monthly bottles (30 capsules per bottle), international express delivery, or cycle renewal...',
    placeholderEs: 'Consulte sobre la dispensación de frascos mensuales secuenciales (30 cápsulas por frasco), envío con mensajería o renovación del ciclo...'
  },
  {
    id: 'prescribing_physician',
    labelEn: 'Direct Consultation with Prescribing Clinic Team',
    labelEs: 'Consulta Directa con el Equipo Médico de la Clínica',
    icon: Mail,
    placeholderEn: 'Submit clinical questions directly to Dr. Haytham Salem and the Arthregen Clinic clinical team...',
    placeholderEs: 'Envíe sus consultas clínicas directamente al Dr. Haytham Salem y al equipo médico de Arthregen Clinic...'
  }
];

const INQUIRY_TOPICS_TRICHOTEST = [
  {
    id: 'quotation_request',
    labelEn: 'Prescription Quotation & Compounding Pricing',
    labelEs: 'Cotización de Prescripción y Precio Oficial',
    icon: Tag,
    placeholderEn: 'Request official quotation, dispensary fulfillment costs, insurance reimbursement support, or shipping delivery options...',
    placeholderEs: 'Solicite presupuesto oficial, costes de formulación magistral, documentación para reembolso o plazos de entrega...'
  },
  {
    id: 'prescription_renewal',
    labelEn: 'Treatment Refill & Direct Prescription Renewal',
    labelEs: 'Renovación y Reposición Directa de Prescripción',
    icon: RefreshCw,
    placeholderEn: 'Confirm current posological adherence, remaining supply, preferred refill delivery address, and renewal authorization...',
    placeholderEs: 'Confirme adherencia a la pauta, producto restante, dirección de entrega para la reposición y solicitud de renovación...'
  },
  {
    id: 'genomics_correlation',
    labelEn: 'Fagron Genomics TrichoTest™ & DNA Correlation',
    labelEs: 'Correlación Fagron Genomics TrichoTest™ & ADN',
    icon: Dna,
    placeholderEn: 'Inquire about how your TrichoTest™ genetic analysis (SULT1A1, AR, SRD5A, prostaglandins, IGF-1) determined your active ingredients, concentrations, and vehicle...',
    placeholderEs: 'Consulte cómo su informe genético TrichoTest (SULT1A1, AR, SRD5A, prostaglandinas, IGF-1) determinó sus principios activos, concentraciones y vehículo...'
  },
  {
    id: 'compounding_formulation',
    labelEn: 'Compounding Formulation & TrichoSol™ / TrichoFoam™ Vehicle',
    labelEs: 'Fórmula Magistral y Vehículo TrichoSol™ / TrichoFoam™',
    icon: FlaskConical,
    placeholderEn: 'Ask regarding compounded actives (Minoxidil, Finasteride, Dutasteride, Latanoprost, 17-α-Estradiol), TrichoSol™ lipid carrier, alcohol-free tolerability, or excipients...',
    placeholderEs: 'Consulte sobre principios activos (Minoxidil, Finasterida, Dutasterida, Latanoprost, 17-α-Estradiol), vehículo lipídico TrichoSol™, tolerancia sin alcohol o excipientes...'
  },
  {
    id: 'rx_details',
    labelEn: 'Prescription Details & Hair Density Evolution Support',
    labelEs: 'Detalles de la Prescripción y Soporte de Densidad Capilar',
    icon: ShieldCheck,
    placeholderEn: 'Inquire about follicular therapeutic targets, early shedding phase management, synergy of compounded actives, or long-term growth evolution...',
    placeholderEs: 'Consulte sobre dianas foliculares, manejo del shedding inicial, sinergias de activos formulados o evolución del crecimiento a largo plazo...'
  },
  {
    id: 'posology_schedule',
    labelEn: 'Posology Protocol, Scalp Application & Nightly Routine',
    labelEs: 'Pauta Posológica, Aplicación en Cuero Cabelludo y Rutina Nocturna',
    icon: Clock,
    placeholderEn: 'Inquire about the 1.0 ml nightly application protocol, dry scalp requirements, graduated pipette dosing, missed doses, or hair washing intervals...',
    placeholderEs: 'Consulte sobre la pauta de 1.0 ml nocturno en cuero cabelludo seco, dosificación con pipeta graduada, dosis olvidada o tiempos de lavado...'
  },
  {
    id: 'cycle_refill',
    labelEn: 'Prescription Cycle Refill & Dispensary Logistics',
    labelEs: 'Renovación de Ciclo de Prescripción y Envío de Farmacia',
    icon: Building2,
    placeholderEn: 'Inquire about sequential 100ml topical bottles, international express delivery, temperature-stable transport, or cycle renewal...',
    placeholderEs: 'Consulte sobre dispensación de frascos tópicos de 100 ml, mensajería internacional urgente, estabilidad térmica o renovación de ciclo...'
  },
  {
    id: 'prescribing_physician',
    labelEn: 'Direct Consultation with Prescribing Clinic Team',
    labelEs: 'Consulta Directa con el Equipo Médico de la Clínica',
    icon: Mail,
    placeholderEn: 'Submit clinical evolution questions directly to the prescribing physician and clinical medical team...',
    placeholderEs: 'Envíe sus consultas de evolución clínica directamente al médico prescriptor y al equipo médico de la clínica...'
  }
];

const INQUIRY_TOPICS_HORMONES = [
  {
    id: 'endocrine_biomarkers',
    labelEn: 'Endocrine Biomarker Monitoring & Lab Panels',
    labelEs: 'Monitorización de Biomarcadores Endocrinos y Analíticas',
    icon: ShieldCheck,
    placeholderEn: 'Inquire about mandatory follow-up blood work: Total/Free Testosterone, Sensitive Estradiol (E2), SHBG, Hematocrit/CBC, PSA, Lipid Panel, DHEA-S, or liver enzymes...',
    placeholderEs: 'Consulte sobre analíticas de control periódicas: Testosterona Total/Libre, Estradiol ultrasensible (E2), SHBG, Hematocrito/Hemograma, PSA, Perfil Lipídico o enzimas hepáticas...'
  },
  {
    id: 'dose_titration',
    labelEn: 'Dose Titration, Trough Levels & Symptom Balance',
    labelEs: 'Titulación de Dosis, Niveles Valle y Equilibrio Clínico',
    icon: Sparkles,
    placeholderEn: 'Inquire about clinical dosage fine-tuning, steady-state trough levels vs peak values, and optimizing androgenic/estrogenic balance...',
    placeholderEs: 'Consulte sobre el ajuste progresivo de dosis, niveles séricos valle frente a picos y optimización del equilibrio androgénico/estrogénico...'
  },
  {
    id: 'transdermal_administration',
    labelEn: 'Transdermal (Lipoderm / Topi-Pump) & Troche Routine',
    labelEs: 'Aplicación Transdérmica (Lipoderm / Topi-Pump) y Troches',
    icon: Clock,
    placeholderEn: 'Inquire about precise application technique (hairless skin rotation, Topi-Pump clicks), secondary contact transfer prevention, or sublingual troche dissolution...',
    placeholderEs: 'Consulte sobre técnica de aplicación (rotación en zonas sin vello, pulsaciones Topi-Pump), prevención de transferencia dérmica o disolución de troches...'
  },
  {
    id: 'symptom_side_effects',
    labelEn: 'Symptom Resolution & Side Effect Management',
    labelEs: 'Evolución de Síntomas y Manejo de Efectos Secundarios',
    icon: FlaskConical,
    placeholderEn: 'Inquire about aromatization management, fluid retention, androgenic skin balance, mood and energy stabilization, or fertility preservation...',
    placeholderEs: 'Consulte sobre modulación de aromatasa, retención de líquidos, salud cutánea, estabilización del estado de ánimo y energía o preservación de fertilidad...'
  },
  {
    id: 'controlled_refill',
    labelEn: 'Dispensary Logistics, Controlled Substance & Refill Protocol',
    labelEs: 'Logística de Farmacia, Sustancias Reguladas y Renovación',
    icon: Building2,
    placeholderEn: 'Inquire about compounding lead times, dispensing controlled substances, specialized packaging, or prescription cycle extensions...',
    placeholderEs: 'Consulte sobre tiempos de formulación magistral, dispensación de sustancias reguladas, envase Topi-Pump o extensiones de ciclo...'
  },
  {
    id: 'prescribing_physician',
    labelEn: 'Direct Consultation with Prescribing Endocrinologist',
    labelEs: 'Consulta Directa con el Facultativo Especialista en BHRT',
    icon: Mail,
    placeholderEn: 'Submit your endocrine and clinical inquiries directly to the prescribing physician and clinical team...',
    placeholderEs: 'Envíe sus consultas clínicas y endocrinas directamente al médico prescriptor y al equipo clínico...'
  }
];

const INQUIRY_TOPICS_PRESCRIPTION = [
  {
    id: 'quotation_request',
    labelEn: 'Prescription Quotation & Compounding Pricing',
    labelEs: 'Cotización de Prescripción y Precio Oficial',
    icon: Tag,
    placeholderEn: 'Request official quotation, dispensary fulfillment costs, insurance reimbursement support, or shipping delivery options...',
    placeholderEs: 'Solicite presupuesto oficial, costes de formulación magistral, documentación para reembolso o plazos de entrega...'
  },
  {
    id: 'prescription_renewal',
    labelEn: 'Treatment Refill & Direct Prescription Renewal',
    labelEs: 'Renovación y Reposición Directa de Prescripción',
    icon: RefreshCw,
    placeholderEn: 'Confirm current posological adherence, remaining capsule count, preferred refill delivery address, and renewal authorization...',
    placeholderEs: 'Confirme adherencia a la pauta, cápsulas restantes en el frasco, dirección de entrega para la reposición y solicitud de renovación...'
  },
  {
    id: 'rx_details',
    labelEn: 'Prescription Details & Treatment Protocol Support',
    labelEs: 'Detalles de la Prescripción y Soporte del Tratamiento',
    icon: ShieldCheck,
    placeholderEn: 'Inquire about prescription specifics, active compound ratios, or treatment guidelines...',
    placeholderEs: 'Consulte sobre especificaciones de la prescripción, proporciones de activos o pauta del tratamiento...'
  },
  {
    id: 'compounding_formulation',
    labelEn: 'Compounding Formulation, Actives & Vehicle',
    labelEs: 'Fórmula Magistral, Principios Activos y Vehículo',
    icon: FlaskConical,
    placeholderEn: 'Ask regarding compounded active ingredients, vehicle choice, excipients, tolerability, or pharmaceutical stability...',
    placeholderEs: 'Consulte sobre principios activos formulados, vehículo empleado, excipientes, tolerancia o estabilidad farmacéutica...'
  },
  {
    id: 'posology_schedule',
    labelEn: 'Posology Protocol, Administration Window & Routine',
    labelEs: 'Pauta Posológica, Horario de Administración y Rutina',
    icon: Clock,
    placeholderEn: 'Inquire about administration timing, dosage instructions, missed doses, or routine alignment...',
    placeholderEs: 'Consulte sobre horario de tomas/aplicación, instrucciones de dosis, dosis olvidada o compatibilidad de rutina...'
  },
  {
    id: 'cycle_refill',
    labelEn: 'Prescription Cycle Refill & Dispensary Logistics',
    labelEs: 'Renovación de Ciclo de Prescripción y Envío de Farmacia',
    icon: Building2,
    placeholderEn: 'Inquire about dispensing remaining units, international courier delivery, or cycle renewal...',
    placeholderEs: 'Consulte sobre la dispensación de unidades restantes, envío con mensajería o renovación del ciclo...'
  },
  {
    id: 'prescribing_physician',
    labelEn: 'Direct Consultation with Prescribing Clinic Team',
    labelEs: 'Consulta Directa con el Equipo Médico de la Clínica',
    icon: Mail,
    placeholderEn: 'Submit clinical evolution questions directly to the prescribing physician and medical clinic team...',
    placeholderEs: 'Envíe sus consultas de evolución clínica directamente al médico prescriptor y al equipo de la clínica...'
  }
];

const INQUIRY_TOPICS_COLWAY = [
  {
    id: 'salon_wholesale',
    labelEn: 'Wholesale Pricing & Salon / Clinic Accounts',
    labelEs: 'Tarifas Mayoristas y Cuentas para Salones/Clínicas',
    icon: Building2,
    placeholderEn: 'Specify your salon, spa, or clinical practice type, estimated monthly unit volume, or B2B account onboarding...',
    placeholderEs: 'Indique el tipo de salón, centro o clínica, volumen mensual estimado o solicitud de cuenta profesional B2B...'
  },
  {
    id: 'cpnp_safety',
    labelEn: 'CPNP Dossier & EU Cosmetic Safety Compliance',
    labelEs: 'Dossier CPNP y Cumplimiento Normativo UE (Reg. 1223/2009)',
    icon: ShieldCheck,
    placeholderEn: 'Request official CPNP registration dossier, toxicological safety sheets, or non-bovine native tropocollagen certificates...',
    placeholderEs: 'Solicite dossier oficial CPNP, fichas toxicológicas de seguridad o certificados de colágeno nativo de agua dulce...'
  },
  {
    id: 'trichology_protocols',
    labelEn: 'In-Clinic Trichology & Application Protocols',
    labelEs: 'Protocolos en Cabina y Tricología Clínica',
    icon: Sparkles,
    placeholderEn: 'Inquire about in-clinic hair protocol pairing (microneedling, LED, scalp therapy), contact times, or post-treatment care...',
    placeholderEs: 'Consulte sobre protocolos en cabina, combinación con aparatología (microneedling, LED), tiempos de pose o cuidados post-tratamiento...'
  },
  {
    id: 'sample_merchandising',
    labelEn: 'Professional Samples & Retail Merchandising',
    labelEs: 'Muestras Profesionales y Expositores Punto de Venta',
    icon: FileText,
    placeholderEn: 'Request professional sample testing kits, retail display stands, or promotional clinic collateral...',
    placeholderEs: 'Solicite kits de prueba profesional, expositores de mostrador o material promocional para su centro...'
  },
  {
    id: 'general_cosmetics',
    labelEn: 'General Dermocosmetics & Colway Inquiry',
    labelEs: 'Consulta General de Dermocosmética Colway',
    icon: Mail,
    placeholderEn: 'How can the Colway clinical & aesthetic affairs desk assist your practice or salon?',
    placeholderEs: '¿En qué puede asistirle el equipo clínico y estético de Colway?'
  }
];

const INQUIRY_TOPICS_BLOODO = [
  {
    id: 'home_dbs_kit',
    labelEn: 'Home DBS Test Kit Dispatch & Patient Sampling',
    labelEs: 'Envío de Kit a Domicilio y Toma Capilar (DBS)',
    icon: FlaskConical,
    placeholderEn: 'Specify home or clinic delivery address, sample collection instructions, or expedited courier dispatch requirements...',
    placeholderEs: 'Indique dirección de envío para el kit, dudas sobre la toma capilar con lanceta o solicitud de entrega urgente...'
  },
  {
    id: 'clinic_b2b',
    labelEn: 'Clinic B2B Panel Packages & Volume Orders',
    labelEs: 'Tarifas B2B por Volumen y Packs para Clínicas',
    icon: Building2,
    placeholderEn: 'Inquire about recurring clinic diagnostic subscriptions, volume pricing on biomarker panels, or partner lab dashboard access...',
    placeholderEs: 'Consulte sobre paquetes recurrentes para clínicas de longevidad, descuentos por volumen o acceso al portal médico...'
  },
  {
    id: 'lab_specs',
    labelEn: 'LC-MS/MS Methodology & Biomarker Ranges',
    labelEs: 'Metodología Analítica LC-MS/MS y Rangos de Referencia',
    icon: ShieldCheck,
    placeholderEn: 'Inquire about capillary Dried Blood Spot (DBS) methodology, reference ranges, or ISO 15189 laboratory validation...',
    placeholderEs: 'Consulte sobre metodología de micro-gota capilar seca (DBS), rangos de referencia o validación analítica ISO 15189...'
  },
  {
    id: 'kit_logistics',
    labelEn: 'Kit Logistics, Sample Stability & Turnaround',
    labelEs: 'Logística de Kits, Estabilidad de Muestra y Plazos',
    icon: Clock,
    placeholderEn: 'Ask about sample temperature stability, prepaid return logistics, courier dispatch, or 48-72h result turnaround...',
    placeholderEs: 'Consulte sobre estabilidad de la muestra, logística de devolución postal, mensajería o plazos de entrega de resultados...'
  },
  {
    id: 'decision_support',
    labelEn: 'Clinical Decision Support & Biomarker Consultation',
    labelEs: 'Soporte de Interpretación Médica y Decisión Clínica',
    icon: Sparkles,
    placeholderEn: 'Request clinician-to-clinician consultation on biomarker correlation (intracellular NAD+, diurnal cortisol, FAI) with therapeutics...',
    placeholderEs: 'Solicite soporte médico inter-colegial para correlacionar biomarcadores (NAD+ intracelular, cortisol, FAI) con tratamientos...'
  },
  {
    id: 'general_diagnostic',
    labelEn: 'General Diagnostic & Lab Inquiry',
    labelEs: 'Consulta General de Diagnóstico Bloodo',
    icon: Mail,
    placeholderEn: 'How can the Bloodo laboratory & diagnostics desk assist your clinical practice?',
    placeholderEs: '¿En qué puede asistirle el equipo de laboratorio y diagnóstico de Bloodo?'
  }
];

const INQUIRY_TOPICS_ULTRAPERSON = [
  {
    id: 'wholesale_clinic',
    labelEn: 'Wholesale Pricing & Practitioner Dispensary Accounts',
    labelEs: 'Tarifas Mayoristas y Cuentas para Dispensario Médico',
    icon: Building2,
    placeholderEn: 'Inquire about clinic volume discounts, recurring practitioner fulfillment, or wholesale account onboarding...',
    placeholderEs: 'Consulte sobre descuentos por volumen para clínicas, suministro recurrente a consultas o alta de cuenta mayorista...'
  },
  {
    id: 'formulation_specs',
    labelEn: 'Active Compound Synergies & Galenic Specifications',
    labelEs: 'Sinergias de Principios Activos y Especificaciones Galénicas',
    icon: FlaskConical,
    placeholderEn: 'Ask regarding standardized extracts, bio-enhanced delivery (phytosomes, CoQ10/PQQ, Ashwagandha KSM-66), excipients, or vegan HPMC capsules...',
    placeholderEs: 'Consulte sobre extractos estandarizados, biodisponibilidad optimizada (fitosomas, CoQ10/PQQ, Ashwagandha KSM-66), excipientes o cápsulas HPMC...'
  },
  {
    id: 'quality_testing',
    labelEn: 'EU GMP Quality, Heavy Metals & Purity Verification',
    labelEs: 'Certificación EU GMP, Metales Pesados y Verificación de Pureza',
    icon: ShieldCheck,
    placeholderEn: 'Request third-party analytical assay verification, microbiological release testing (USP <61>/<62>), or elemental purity certificates...',
    placeholderEs: 'Solicite certificados analíticos de terceros, ensayos microbiológicos (USP <61>/<62>) o análisis de pureza elemental...'
  },
  {
    id: 'protocol_integration',
    labelEn: 'Clinical Protocol Integration & Longevity Stacking',
    labelEs: 'Integración en Protocolos Clínicos y Sinergias de Longevidad',
    icon: Sparkles,
    placeholderEn: 'Inquire about clinical integration with regenerative therapies, peptide stacks, biomarker monitoring, or patient dosing schedules...',
    placeholderEs: 'Consulte sobre integración clínica con terapias regenerativas, sinergia con péptidos, monitorización o pautas de dosificación...'
  },
  {
    id: 'general_nutraceutical',
    labelEn: 'General Nutraceutical & Supplement Inquiry',
    labelEs: 'Consulta General sobre Suplementación y Nutracéuticos',
    icon: Mail,
    placeholderEn: 'How can the UltraPerson™ scientific and clinical formulation desk assist your practice?',
    placeholderEs: '¿En qué puede asistirle el equipo científico y de formulación clínica de UltraPerson™?'
  }
];

export default function PublicInstitutionalInquiryDrawer({
  isOpen = false,
  onClose,
  contextType = 'general', // 'product' | 'protocol' | 'catalog' | 'protocols_directory' | 'prescription' | 'eterna' | 'general'
  initialEntity = null,    // { name, slug, code, strength, category, supplier, rxId }
  brandType: propBrandType = null,
  initialTopic = null,
  lang = 'en'
}) {
  const brandType = useMemo(() => {
    // 0. Explicit brandType or prescriptionType passed from caller
    if (contextType === 'peptides_b2b_schedule' || propBrandType === 'peptides_b2b') return 'peptides_b2b';
    if (propBrandType) return propBrandType;
    if (initialEntity?.brandType) return initialEntity.brandType;
    if (initialEntity?.prescriptionType === 'trichotest') return 'trichotest';
    if (initialEntity?.prescriptionType === 'nutrigen') return 'nutrigen';
    if (initialEntity?.prescriptionType === 'hormone' || initialEntity?.prescriptionType === 'hormones') return 'hormone';
    if (initialEntity?.prescriptionType === 'peptide' || initialEntity?.prescriptionType === 'peptides') return 'peptides';

    const rawCat = String(initialEntity?.category || contextType || '').toLowerCase();
    const rawBrand = String(initialEntity?.brandType || initialEntity?.brandSlug || initialEntity?.brand || initialEntity?.supplier || initialEntity?.supplierName || '').toLowerCase();
    const rawSupplier = String(initialEntity?.supplier || '').toLowerCase();
    const rawName = String(initialEntity?.name || initialEntity?.title || initialEntity?.canonicalName || '').toLowerCase();
    const rawSlug = String(initialEntity?.slug || initialEntity?.id || initialEntity?.brandSlug || '').toLowerCase();
    const rawFormula = String(initialEntity?.formula || '').toLowerCase();
    const rawGenomics = String(initialEntity?.genomicsTest || '').toLowerCase();
    const rxId = String(initialEntity?.rxId || initialEntity?.prescriptionNumber || '').toLowerCase();

    // Priority check for explicit brand collection or brand name
    if (
      rawBrand.includes('ultraperson') ||
      rawBrand.includes('ultraman') ||
      rawSupplier.includes('ultraperson') ||
      rawSupplier.includes('pharmapolis') ||
      rawSlug.includes('ultraperson') ||
      rawSlug.includes('ultraman') ||
      rawName.includes('ultraperson') ||
      rawName.includes('ultraman') ||
      propBrandType === 'ultraperson' ||
      propBrandType === 'ultraman'
    ) {
      return 'ultraperson';
    }

    if (
      rawBrand.includes('colway') ||
      rawSupplier.includes('colway') ||
      rawSlug.includes('colway') ||
      rawName.includes('colway') ||
      rawName.includes('colvita') ||
      rawCat.includes('colway')
    ) {
      return 'colway';
    }

    if (
      rawBrand.includes('bloodo') ||
      rawSupplier.includes('bloodo') ||
      rawSlug.includes('bloodo') ||
      rawName.includes('blood test') ||
      rawName.includes('bloodo') ||
      rawName.includes('dbs') ||
      rawName.includes('nad level') ||
      rawCat.includes('bloodo')
    ) {
      return 'bloodo';
    }

    if (
      contextType === 'prescription' ||
      rawCat.includes('prescription') ||
      rawSupplier.includes('prescription') ||
      initialEntity?.rxId ||
      initialEntity?.prescriptionNumber
    ) {
      // 1. TrichoTest first
      const isTricho =
        rawGenomics.includes('tricho') ||
        rawName.includes('tricho') ||
        rawCat.includes('tricho') ||
        rawFormula.includes('trichosol') ||
        rawFormula.includes('trichofoam') ||
        rawFormula.includes('trichotest') ||
        rawFormula.includes('trichooil') ||
        (rawFormula.includes('latanoprost') && (rawFormula.includes('estradiol') || rawFormula.includes('minoxidil')));
      if (isTricho) return 'trichotest';

      // 2. NutriGen
      const isNutriGen = initialEntity?.isNutriGen ||
        rawGenomics.includes('nutrigen') ||
        rawName.includes('nutrigen') ||
        rawCat.includes('nutrigen') ||
        rawFormula.includes('greenselect') ||
        rawFormula.includes('silymarin') ||
        rxId === 'zcxwp3mesaid23osgtbp';
      if (isNutriGen) return 'nutrigen';

      // 3. Hormones / BHRT
      const isHormone =
        rawCat.includes('hormone') ||
        rawCat.includes('bhrt') ||
        rawCat.includes('trt') ||
        rawFormula.includes('testosterone') ||
        rawFormula.includes('progesterone') ||
        rawFormula.includes('bi-est') ||
        rawFormula.includes('biest') ||
        rawFormula.includes('estriol') ||
        rawFormula.includes('dhea') ||
        rawFormula.includes('pregnenolone') ||
        rawFormula.includes('lipoderm') ||
        rawFormula.includes('topi-pump') ||
        rawFormula.includes('troche') ||
        rawFormula.includes('anastrozole') ||
        rawFormula.includes('hcg') ||
        rawFormula.includes('thyroid');
      if (isHormone) return 'hormone';

      // 4. Peptides
      const isPeptide =
        rawCat.includes('peptide') ||
        rawFormula.includes('bpc-157') ||
        rawFormula.includes('tb-500') ||
        rawFormula.includes('cjc') ||
        rawFormula.includes('ipamorelin') ||
        rawFormula.includes('tirzepatide') ||
        rawFormula.includes('semaglutide') ||
        rawFormula.includes('subcutaneous') ||
        rawFormula.includes('vial');
      if (isPeptide) return 'peptides';

      return 'prescription';
    }
    if (
      rawCat.includes('cosmetic') ||
      rawCat.includes('hair') ||
      rawSupplier.includes('colway') ||
      rawSlug.includes('colway') ||
      rawName.includes('shampoo') ||
      rawName.includes('conditioner')
    ) {
      return 'colway';
    }
    if (
      rawCat.includes('diagnostic') ||
      rawSupplier.includes('bloodo') ||
      rawSlug.includes('bloodo') ||
      rawName.includes('blood test') ||
      rawName.includes('dbs') ||
      rawName.includes('nad level')
    ) {
      return 'bloodo';
    }
    if (
      contextType === 'eterna' ||
      propBrandType === 'eterna' ||
      rawName.includes('eterna') ||
      rawName.includes('proage') ||
      rawName.includes('gen age') ||
      rawName.includes('agescan')
    ) {
      return 'eterna';
    }
    return 'peptides';
  }, [initialEntity, contextType, propBrandType]);

  const activeTopics = useMemo(() => {
    if (brandType === 'eterna' || contextType === 'eterna') return INQUIRY_TOPICS_ETERNA;
    if (brandType === 'pellets_schedule' || contextType === 'pellets_b2b_schedule') return INQUIRY_TOPICS_PELLETS_B2B_SCHEDULE;
    if (brandType === 'peptides_b2b') return INQUIRY_TOPICS_PEPTIDES_B2B_SCHEDULE;
    if (brandType === 'ultraperson' || brandType === 'ultraman') return INQUIRY_TOPICS_ULTRAPERSON;
    if (brandType === 'trichotest') return INQUIRY_TOPICS_TRICHOTEST;
    if (brandType === 'nutrigen') return INQUIRY_TOPICS_NUTRIGEN;
    if (brandType === 'hormone' || brandType === 'hormones') return INQUIRY_TOPICS_HORMONES;
    if (brandType === 'peptides') return INQUIRY_TOPICS_PEPTIDES;
    if (brandType === 'colway') return INQUIRY_TOPICS_COLWAY;
    if (brandType === 'bloodo') return INQUIRY_TOPICS_BLOODO;
    return INQUIRY_TOPICS_PRESCRIPTION;
  }, [brandType]);

  const [topic, setTopic] = useState(() => {
    if (initialTopic) return initialTopic;
    if (initialEntity?.inquiryGoal === 'renewal') return 'prescription_renewal';
    if (initialEntity?.inquiryGoal === 'quotation') return 'quotation_request';
    if (brandType === 'eterna') return 'eterna_b2b_beta';
    if (brandType === 'peptides_b2b') return 'b2b_pack10_volume_quote';
    if (brandType === 'ultraperson' || brandType === 'ultraman') return 'wholesale_clinic';
    if (brandType === 'trichotest') return 'genomics_correlation';
    if (brandType === 'nutrigen') return 'genomics_correlation';
    if (brandType === 'hormone' || brandType === 'hormones') return 'endocrine_biomarkers';
    if (brandType === 'peptides') return 'clinical_dosing';
    if (brandType === 'prescription') return 'rx_details';
    if (brandType === 'colway') return 'salon_wholesale';
    if (brandType === 'bloodo') return 'home_dbs_kit';
    if (contextType === 'product') return 'coa_specs';
    if (contextType === 'protocol') return 'clinical_dosing';
    if (contextType === 'catalog') return 'wholesale_access';
    return 'general_inquiry';
  });

  useEffect(() => {
    if (isOpen && initialTopic && activeTopics.some(t => t.id === initialTopic)) {
      setTopic(initialTopic);
    } else if (initialEntity?.inquiryGoal === 'renewal') {
      setTopic('prescription_renewal');
    } else if (initialEntity?.inquiryGoal === 'quotation') {
      setTopic('quotation_request');
    } else if (!activeTopics.some(t => t.id === topic)) {
      setTopic(activeTopics[0]?.id || 'general_inquiry');
    }
  }, [isOpen, initialTopic, activeTopics, topic, initialEntity?.inquiryGoal]);

  const drawerHeaderTitle = useMemo(() => {
    if (initialEntity?.inquiryGoal === 'renewal') {
      return lang === 'es' ? 'Renovación de Prescripción Médica' : 'Prescription Renewal & Refill Request';
    }
    if (initialEntity?.inquiryGoal === 'quotation') {
      return lang === 'es' ? 'Solicitud de Cotización de Prescripción' : 'Prescription Quotation Request';
    }
    if (brandType === 'eterna') {
      return lang === 'es' ? 'Consulta ETERNA® Bienestar y Clínicas' : 'ETERNA® Wellness & Clinic Inquiry';
    }
    if (brandType === 'peptides_b2b') {
      return lang === 'es' ? 'Consulta Institucional · Tarifario B2B Péptidos' : 'B2B Peptide Schedule · Institutional Inquiry';
    }
    if (brandType === 'ultraperson' || brandType === 'ultraman') {
      return lang === 'es' ? 'Consulta UltraPerson™ y Nutracéuticos Clínicos' : 'UltraPerson™ Clinical Nutraceuticals Inquiry';
    }
    if (brandType === 'trichotest') {
      return lang === 'es' ? 'Consulta TrichoTest™ y Protocolo Capilar' : 'TrichoTest™ Protocol & Clinical Inquiry';
    }
    if (brandType === 'nutrigen') {
      return lang === 'es' ? 'Consulta NutriGen™ y Protocolo Clínico' : 'NutriGen™ Protocol & Clinical Inquiry';
    }
    if (brandType === 'hormone' || brandType === 'hormones') {
      return lang === 'es' ? 'Consulta de Protocolo Hormonal y BHRT' : 'BHRT & Hormone Protocol Clinical Inquiry';
    }
    if (brandType === 'peptides') {
      return lang === 'es' ? 'Consulta de Protocolo de Péptidos' : 'Peptide Protocol & Clinical Inquiry';
    }
    if (brandType === 'prescription') {
      return lang === 'es' ? 'Consulta de Prescripción y Protocolo Médico' : 'Prescription & Medical Protocol Inquiry';
    }
    if (brandType === 'colway') {
      return lang === 'es' ? 'Consulta Dermocosmética y Salones' : 'Cosmeceutical & Salon Inquiry';
    }
    if (brandType === 'bloodo') {
      return lang === 'es' ? 'Consulta de Diagnóstico y Laboratorio' : 'Diagnostic & Laboratory Inquiry';
    }
    return lang === 'es' ? 'Consulta Médica e Institucional' : 'Institutional & Clinical Inquiry';
  }, [brandType, lang, initialEntity?.inquiryGoal]);

  const drawerHeaderSubtitle = useMemo(() => {
    const docName = initialEntity?.doctorName || '';
    const clinicName = initialEntity?.clinic || '';
    const deskAttribution = docName && clinicName
      ? `${docName} (${clinicName}) & Atlas Services`
      : 'Atlas Health Services';

    if (brandType === 'eterna') {
      return lang === 'es'
        ? 'ETERNA® Bienestar Preventivo Informativo (18+) • RGPD UE Seudonimizado'
        : 'ETERNA® Informational Preventive Wellness Desk (18+) • EU GDPR Pseudonymized';
    }
    if (brandType === 'peptides_b2b') {
      return lang === 'es'
        ? 'Mesa Mayorista B2B & Asuntos Regulatorios • Viales Liofilizados ≥99.0% HPLC'
        : 'Official B2B Wholesale & Regulatory Desk • ≥99.0% HPLC Lyophilized Vials';
    }
    if (brandType === 'ultraperson' || brandType === 'ultraman') {
      return lang === 'es'
        ? 'Mesa Oficial UltraPerson™ • Fórmulas Magistrales y Nutracéuticos EU GMP'
        : 'Official UltraPerson™ Clinical Desk • EU GMP Nutraceuticals & Formulations';
    }
    if (brandType === 'trichotest') {
      return lang === 'es'
        ? `Mesa Oficial TrichoTest™ • ${deskAttribution}`
        : `Official TrichoTest™ Clinical Desk • ${deskAttribution}`;
    }
    if (brandType === 'nutrigen') {
      return lang === 'es'
        ? `Mesa Oficial NutriGen™ • ${deskAttribution}`
        : `Official NutriGen™ Clinical Desk • ${deskAttribution}`;
    }
    if (brandType === 'hormone' || brandType === 'hormones') {
      return lang === 'es'
        ? `Mesa Clínica de Endocrinología y BHRT • ${deskAttribution}`
        : `Official Hormone & BHRT Clinical Desk • ${deskAttribution}`;
    }
    if (brandType === 'peptides') {
      return lang === 'es'
        ? `Mesa Oficial de Péptidos & Medicina Regenerativa • ${deskAttribution}`
        : `Official Peptides & Regenerative Affairs Desk • ${deskAttribution}`;
    }
    if (brandType === 'prescription') {
      return lang === 'es'
        ? `Mesa Oficial de Asuntos Clínicos • ${deskAttribution}`
        : `Official Clinical Affairs Desk • ${deskAttribution}`;
    }
    if (brandType === 'colway') {
      return lang === 'es' ? 'Mesa Oficial Colway • Cosmética Clínica y Tricología' : 'Official Colway Clinical & Trichology Desk';
    }
    if (brandType === 'bloodo') {
      return lang === 'es' ? 'Mesa de Diagnóstico Bloodo • Red Acreditada ISO 15189' : 'Bloodo Diagnostic Affairs Desk • ISO 15189 Accredited';
    }
    return lang === 'es' ? 'Mesa Oficial de Asuntos Médicos & Científicos' : 'Official Medical & Scientific Affairs Desk';
  }, [brandType, lang, initialEntity]);

  const successDesc = useMemo(() => {
    if (brandType === 'ultraperson' || brandType === 'ultraman') {
      return lang === 'es'
        ? 'Su consulta sobre UltraPerson™ ha sido remitida a la Mesa Científica y de Formulación. Un especialista en nutracéutica clínica le responderá en 24 horas laborables.'
        : 'Your UltraPerson inquiry has been securely routed to the Clinical & Formulation Affairs Desk. A nutraceutical specialist will follow up within 24 business hours.';
    }
    if (
      brandType === 'prescription' ||
      brandType === 'nutrigen' ||
      brandType === 'trichotest' ||
      brandType === 'hormone' ||
      brandType === 'hormones' ||
      brandType === 'peptides'
    ) {
      return lang === 'es'
        ? 'Su consulta médica ha sido remitida con acuse de recibo al equipo clínico de la prescripción y a Atlas Services. Un enlace facultativo se pondrá en contacto en un plazo máximo de 24 horas laborables.'
        : 'Your medical inquiry has been securely routed to the prescription clinical team and Atlas Services Medical Affairs. A clinical liaison will follow up within 24 business hours.';
    }
    if (brandType === 'colway') {
      return lang === 'es'
        ? 'Su mensaje ha sido remitido a la Mesa Clínica y Estética de Colway. Un especialista en dermocosmética se pondrá en contacto en un plazo máximo de 24 horas laborables.'
        : 'Your inquiry has been securely routed to the Colway Clinical & Aesthetic Affairs Desk. A specialist will follow up within 24 business hours.';
    }
    if (brandType === 'bloodo') {
      return lang === 'es'
        ? 'Su mensaje ha sido remitido a la Mesa de Diagnóstico de Bloodo. Un especialista de laboratorio clínico se pondrá en contacto en un plazo máximo de 24 horas laborables.'
        : 'Your inquiry has been securely routed to the Bloodo Diagnostic Affairs Desk. A laboratory specialist will follow up within 24 business hours.';
    }
    return lang === 'es'
      ? 'Su mensaje ha sido remitido con acuse de recibo a la Mesa Científica Oficial de Atlas Services. Un enlace médico colegiado se pondrá en contacto en un plazo máximo de 24 horas laborables.'
      : 'Your inquiry has been securely routed to the Atlas Services Official Medical & Scientific Affairs Desk. A medical liaison will follow up within 24 business hours.';
  }, [brandType, lang]);

  const [attachedEntity, setAttachedEntity] = useState(initialEntity);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [organization, setOrganization] = useState('');
  const [detectedCountry, setDetectedCountry] = useState(() => getCachedDetectedCountry());
  const [phonePrefix, setPhonePrefix] = useState(() => {
    const cached = getCachedDetectedCountry();
    if (cached?.dial_code) return cached.dial_code;
    return lang === 'es' ? '+34' : '+1';
  });
  const [phoneNumber, setPhoneNumber] = useState('');
  const [message, setMessage] = useState('');
  const [messageManuallyEdited, setMessageManuallyEdited] = useState(false);
  const [subscribeNewsletter, setSubscribeNewsletter] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const buildPeptidesB2BDefaultMessage = useCallback((selectedTopicId) => {
    const curr = attachedEntity?.currency || initialEntity?.currency || 'USD';
    const cartSummary = attachedEntity?.cartSummary || initialEntity?.cartSummary || '';
    const refName = attachedEntity?.name || initialEntity?.name || '';
    const isEs = lang === 'es';

    const contextSuffix = cartSummary
      ? (isEs ? `\n\nSelección actual en tarifario (${curr}): ${cartSummary}` : `\n\nSelected schedule items (${curr}): ${cartSummary}`)
      : refName
        ? (isEs ? `\n\nReferencia en tarifario (${curr}): ${refName}` : `\n\nSchedule Reference (${curr}): ${refName}`)
        : '';

    switch (selectedTopicId) {
      case 'b2b_pack10_volume_quote':
        return (isEs
          ? `Solicito cotización oficial mayorista en ${curr} para formatos Pack ×10 y descuentos por volumen para clínica/distribuidor.`
          : `I would like to request an official wholesale quotation in ${curr} for Pack ×10 tiers and institutional clinic volume pricing.`) + contextSuffix;
      case 'coa_hplc_batch_verification':
        return (isEs
          ? `Solicito los Certificados de Análisis (COA ≥99.0% HPLC, espectrometría de masas, esterilidad y endotoxinas <0.05 EU/mg) de los lotes vigentes del tarifario.`
          : `Please provide the lot-specific Analytical Certificates of Analysis (≥99.0% HPLC, Mass Spec, sterility, and endotoxin <0.05 EU/mg) for the current schedule batches.`) + contextSuffix;
      case 'fda_503a_compounding_status':
        return (isEs
          ? `Solicito información regulatoria sobre la clasificación FDA 503A, cumplimiento de monografías USP/EP y documentación para práctica clínica.`
          : `I would like regulatory documentation regarding FDA 503A compounding status, USP/EP monograph compliance, and clinical practice eligibility.`) + contextSuffix;
      case 'international_dispatch_customs':
        return (isEs
          ? `Consulto sobre envíos internacionales express garantizados, gestión aduanera puerta a puerta y plazos estimados de entrega a nuestra ubicación.`
          : `Please share details regarding guaranteed international express dispatch, door-to-door customs clearance, and estimated delivery lead times to our location.`) + contextSuffix;
      case 'clinical_reconstitution_synergies':
        return (isEs
          ? `Solicito orientación del equipo médico sobre protocolos de reconstitución con agua bacteriostática (BAC), dosificación en unidades U-100 y sinergias clínicas.`
          : `I would like clinical guidance regarding bacteriostatic water (BAC) reconstitution volumes, U-100 unit dosing protocols, and therapeutic peptide synergies.`) + contextSuffix;
      case 'clinic_distributor_onboarding':
        return (isEs
          ? `Solicito información para dar de alta una cuenta institucional recurrente de Clínica / Distribuidor y opciones de suministro B2B.`
          : `I would like to apply for a recurring institutional Clinic / Distributor wholesale account and review B2B supply terms.`) + contextSuffix;
      default:
        return '';
    }
  }, [attachedEntity, initialEntity, lang]);

  useEffect(() => {
    if (isOpen && brandType === 'peptides_b2b' && !messageManuallyEdited) {
      const generated = buildPeptidesB2BDefaultMessage(topic);
      if (generated) setMessage(generated);
    }
  }, [isOpen, brandType, topic, messageManuallyEdited, buildPeptidesB2BDefaultMessage]);

  // Auto-detect visitor's country by IP
  useEffect(() => {
    let isMounted = true;
    getDetectedCountry().then((c) => {
      if (!isMounted || !c) return;
      setDetectedCountry(c);
      if (!phoneNumber) {
        setPhonePrefix(c.dial_code);
      }
    }).catch(() => {});
    return () => { isMounted = false; };
  }, [phoneNumber]);

  // Keep form inputs clean and empty on public pages — no workspace pollution
  useEffect(() => {
    if (isOpen && initialEntity) {
      setAttachedEntity(initialEntity);
    }
  }, [isOpen, initialEntity]);

  const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const isEmailValid = useMemo(() => {
    if (!email.trim()) return false;
    return EMAIL_REGEX.test(email.trim());
  }, [email]);

  // Algolia Search states for attaching compounds / protocols dynamically
  const [searchTab, setSearchTab] = useState(contextType === 'protocols_directory' ? 'protocols' : 'products');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchingEntity, setIsSearchingEntity] = useState(false);

  // Sync initial entity if provided
  useEffect(() => {
    if (initialEntity) {
      setAttachedEntity(initialEntity);
    }
  }, [initialEntity]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Algolia hook for products
  const { hits: productHits, loading: productsLoading } = useAlgoliaSearch(
    'products',
    searchTab === 'products' ? searchQuery : '',
    { hitsPerPage: 5 }
  );

  // Algolia hook for protocols
  const { hits: protocolHits, loading: protocolsLoading } = useAlgoliaSearch(
    'protocols',
    searchTab === 'protocols' ? searchQuery : '',
    { hitsPerPage: 5 }
  );

  const activeTopicObj = useMemo(() => {
    return activeTopics.find(t => t.id === topic) || activeTopics[0] || INQUIRY_TOPICS_PEPTIDES[4];
  }, [activeTopics, topic]);

  // Generate pre-filled mailto link for 1-click email client fallback
  const mailtoUrl = useMemo(() => {
    const entityLabel = attachedEntity ? ` [Ref: ${attachedEntity.code || attachedEntity.name}]` : '';
    const subject = encodeURIComponent(`Institutional Inquiry: ${activeTopicObj.labelEn}${entityLabel}`);
    const formattedPhone = phoneNumber.trim() ? `${phonePrefix} ${phoneNumber.trim()}` : '';
    const bodyLines = [
      `From: ${name || 'Prospective Healthcare Practitioner'}`,
      `Organization: ${organization || 'Clinical Practice'}`,
      `Email: ${email || 'N/A'}`,
      `Phone/WhatsApp: ${formattedPhone || 'N/A'}`,
      `Topic: ${activeTopicObj.labelEn}`,
      attachedEntity ? `Referenced Resource: ${attachedEntity.name} (${attachedEntity.code || attachedEntity.slug || ''})` : null,
      '',
      '--- Inquiry Details ---',
      message || '(Inquiry text)',
      '',
      `Source Page: ${typeof window !== 'undefined' ? window.location.href : ''}`,
      'Sent via Atlas Health Services Institutional Portal'
    ].filter(Boolean).join('\n');

    return `mailto:info@atlashealth-services.com?subject=${subject}&body=${encodeURIComponent(bodyLines)}`;
  }, [name, organization, email, phonePrefix, phoneNumber, activeTopicObj, attachedEntity, message]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { errors: zodErrors } = await canonicalFormResolver(inquiryValidationSchema)(
      { name, email, message },
      {},
      { fields: {} }
    );
    if (zodErrors && Object.keys(zodErrors).length > 0) {
      if (zodErrors.email && name.trim() && message.trim()) {
        setEmailTouched(true);
        toast.error(lang === 'es' ? 'Por favor introduzca un email profesional válido.' : 'Please enter a valid professional email address.');
      } else {
        toast.error(lang === 'es' ? 'Por favor complete su nombre, email y mensaje.' : 'Please provide your name, professional email, and inquiry.');
      }
      return;
    }

    const formattedPhone = phoneNumber.trim() ? `${phonePrefix} ${phoneNumber.trim()}` : '';

    let trackingCode = '';
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      trackingCode = urlParams.get('tc') || urlParams.get('code') || urlParams.get('sid') || '';
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/portal/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          organization: organization.trim(),
          phone: formattedPhone,
          topic,
          message: message.trim(),
          contextType,
          attachedEntity,
          subscribeNewsletter,
          trackingCode,
          sourceUrl: typeof window !== 'undefined' ? window.location.href : ''
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setIsSuccess(true);
        triggerHaptic('success');
        toast.success(
          lang === 'es'
            ? 'Consulta enviada a info@atlashealth-services.com. Le responderemos en breve.'
            : 'Inquiry submitted to info@atlashealth-services.com. Medical affairs will respond shortly.'
        );
      } else {
        throw new Error(data.error || 'Submission error');
      }
    } catch (err) {
      console.warn('Inquiry API relay fallback:', err);
      // Fallback: invite user to open default mailto client
      window.location.href = mailtoUrl;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setIsSuccess(false);
    setMessage('');
  };

  if (!isOpen) return null;

  return (
    <div 
      className="atlas-bottom-sheet-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Institutional Inquiry Drawer"
    >
      {/* ── Slide-over Container (GCP Drawer Design) / Mobile Bottom Sheet ── */}
      <div
        className="atlas-bottom-sheet-panel"
        style={{
          maxWidth: '520px',
          marginLeft: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="atlas-bottom-sheet-handle" />

        {/* Drawer Header */}
        <div
          style={{
            padding: '1.15rem 1.4rem',
            background: '#003666',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
            flexShrink: 0
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.14)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#38bdf8'
              }}
            >
              <Mail size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.98rem', letterSpacing: '-0.01em' }}>
                {drawerHeaderTitle}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#93c5fd', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ color: '#a7f3d0', fontWeight: 700 }}>●</span>
                <span>
                  {drawerHeaderSubtitle}
                </span>
                <span>•</span>
                <span style={{ color: '#bae6fd' }}>
                  {lang === 'es' ? 'Canal Institucional' : 'Verified Channel'}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              padding: '6px',
              borderRadius: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.15s ease'
            }}
            aria-label="Close Drawer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Drawer Scrollable Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem 1.4rem' }}>
          {isSuccess ? (
            <div
              style={{
                padding: '2rem 1.5rem',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1rem'
              }}
            >
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  background: '#f0fdf4',
                  border: '2px solid #86efac',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#16a34a'
                }}
              >
                <Check size={28} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.4rem 0' }}>
                  {lang === 'es' ? 'Consulta Registrada con Éxito' : 'Inquiry Successfully Received'}
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#64748b', lineHeight: 1.5, margin: 0 }}>
                  {successDesc}
                </p>
              </div>

              <div
                style={{
                  width: '100%',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '1rem',
                  fontSize: '0.78rem',
                  color: '#475569',
                  textAlign: 'left',
                  marginTop: '0.5rem'
                }}
              >
                <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                  {lang === 'es' ? 'Resumen de Envío:' : 'Transmission Summary:'}
                </div>
                <div><strong>{lang === 'es' ? 'Remitente:' : 'Contact:'}</strong> {name} ({email})</div>
                {organization && <div><strong>{lang === 'es' ? 'Institución:' : 'Institution:'}</strong> {organization}</div>}
                <div><strong>{lang === 'es' ? 'Tema:' : 'Topic:'}</strong> {lang === 'es' ? activeTopicObj.labelEs : activeTopicObj.labelEn}</div>
                {attachedEntity && <div><strong>{lang === 'es' ? 'Referencia:' : 'Reference:'}</strong> {attachedEntity.name}</div>}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', width: '100%', marginTop: '0.75rem' }}>
                <button
                  type="button"
                  onClick={handleResetForm}
                  style={{
                    flex: 1,
                    padding: '0.65rem 1rem',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    color: '#334155',
                    cursor: 'pointer'
                  }}
                >
                  {lang === 'es' ? 'Enviar Otra Consulta' : 'Submit Another Inquiry'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    flex: 1,
                    padding: '0.65rem 1rem',
                    background: '#003666',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    color: '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  {lang === 'es' ? 'Cerrar' : 'Done'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              {/* Context Attachment (Pre-selected or Algolia Search) */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '0.85rem 1rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {lang === 'es' ? 'Recurso Clínico Vinculado' : 'Referenced Clinical Asset'}
                  </span>
                  {attachedEntity ? (
                    <button
                      type="button"
                      onClick={() => setAttachedEntity(null)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#dc2626',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {lang === 'es' ? 'Desvincular' : 'Detach'}
                    </button>
                  ) : brandType !== 'eterna' ? (
                    <button
                      type="button"
                      onClick={() => setIsSearchingEntity(!isSearchingEntity)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#0284c7',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}
                    >
                      <Search size={12} />
                      {isSearchingEntity 
                        ? (lang === 'es' ? 'Cerrar Buscador' : 'Close Search') 
                        : (lang === 'es' ? '+ Buscar Péptido / Protocolo con Algolia' : '+ Attach Compound / Protocol via Algolia')}
                    </button>
                  ) : null}
                </div>

                {attachedEntity ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      padding: '0.6rem 0.85rem',
                      borderRadius: '8px',
                      color: '#1e40af'
                    }}
                  >
                    <FlaskConical size={18} style={{ color: '#2563eb', flexShrink: 0, marginTop: '2px' }} />
                    <div style={{ flex: 1, minWidth: 0, lineHeight: 1.4 }}>
                      <div style={{ fontWeight: 800, fontSize: '0.86rem', color: '#1e3a8a', wordBreak: 'break-word', whiteSpace: 'normal' }}>
                        {attachedEntity.name || attachedEntity.brandName || attachedEntity.title || attachedEntity.canonicalName || (lang === 'es' ? 'Recurso Clínico' : 'Clinical Resource')}
                      </div>
                      {attachedEntity.catalogCount ? (
                        <div style={{ fontSize: '0.74rem', color: '#3b82f6', fontWeight: 600, marginTop: '2px' }}>
                          {lang === 'es' 
                            ? `${attachedEntity.catalogCount} Fórmulas Clínicas en el Catálogo` 
                            : `${attachedEntity.catalogCount} Clinical Formulations in Catalog`}
                        </div>
                      ) : null}
                      {attachedEntity.strength && (
                        <div style={{ fontSize: '0.74rem', color: '#3b82f6', fontWeight: 600, marginTop: '2px' }}>
                          {lang === 'es' ? 'Dosis/Concentración:' : 'Strength/Dose:'} {attachedEntity.strength}
                        </div>
                      )}
                      {attachedEntity.priceFormatted && !attachedEntity.isPatientView && (
                        <div style={{ fontSize: '0.74rem', color: '#15803d', fontWeight: 750, marginTop: '2px' }}>
                          {lang === 'es' ? 'Precio Suministrado:' : 'Supplied Price:'} {attachedEntity.priceFormatted}
                        </div>
                      )}
                    </div>
                    {attachedEntity.code && (
                      <span style={{ fontSize: '0.72rem', fontWeight: 750, background: '#dbeafe', padding: '2px 8px', borderRadius: '4px', color: '#1d4ed8', whiteSpace: 'nowrap', flexShrink: 0 }}>
                        {attachedEntity.code}
                      </span>
                    )}
                  </div>
                ) : isSearchingEntity ? (
                  <div>
                    {/* Algolia Selector Tabs */}
                    <div style={{ display: 'flex', gap: '4px', marginBottom: '8px' }}>
                      <button
                        type="button"
                        onClick={() => setSearchTab('products')}
                        style={{
                          flex: 1,
                          padding: '0.3rem',
                          borderRadius: '6px',
                          border: '1px solid',
                          borderColor: searchTab === 'products' ? '#0284c7' : '#cbd5e1',
                          background: searchTab === 'products' ? '#eff6ff' : '#ffffff',
                          color: searchTab === 'products' ? '#0284c7' : '#475569',
                          fontWeight: 700,
                          fontSize: '0.74rem',
                          cursor: 'pointer'
                        }}
                      >
                        {lang === 'es' ? 'Péptidos' : 'Products'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSearchTab('protocols')}
                        style={{
                          flex: 1,
                          padding: '0.3rem',
                          borderRadius: '6px',
                          border: '1px solid',
                          borderColor: searchTab === 'protocols' ? '#0284c7' : '#cbd5e1',
                          background: searchTab === 'protocols' ? '#eff6ff' : '#ffffff',
                          color: searchTab === 'protocols' ? '#0284c7' : '#475569',
                          fontWeight: 700,
                          fontSize: '0.74rem',
                          cursor: 'pointer'
                        }}
                      >
                        {lang === 'es' ? 'Protocolos' : 'Protocols'}
                      </button>
                    </div>

                    {/* Algolia Search Input */}
                    <div style={{ position: 'relative' }}>
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={
                          searchTab === 'products'
                            ? (lang === 'es' ? 'Buscar producto (ej. BPC-157, Semaglutide)...' : 'Search product (e.g. BPC-157, Semaglutide)...')
                            : (lang === 'es' ? 'Buscar protocolo (ej. WMT-001, Wolverine)...' : 'Search protocol (e.g. Wolverine, Metabolic)...')
                        }
                        style={{
                          width: '100%',
                          padding: '0.45rem 0.65rem 0.45rem 2rem',
                          fontSize: '0.8rem',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                      <Search size={14} style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    </div>

                    {/* Algolia Instant Results List */}
                    {searchQuery.trim().length > 1 && (
                      <div
                        style={{
                          marginTop: '6px',
                          maxHeight: '140px',
                          overflowY: 'auto',
                          background: '#ffffff',
                          border: '1px solid #e2e8f0',
                          borderRadius: '6px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.06)'
                        }}
                      >
                        {(productsLoading || protocolsLoading) && (
                          <div style={{ padding: '0.5rem', textAlign: 'center', fontSize: '0.74rem', color: '#64748b' }}>
                            <Loader2 size={14} className="pds-spinner" style={{ display: 'inline', marginRight: '4px' }} />
                            {lang === 'es' ? 'Consultando índice Algolia...' : 'Searching Algolia index...'}
                          </div>
                        )}

                        {searchTab === 'products' && (
                          productHits.length > 0 ? (
                            productHits.map(h => (
                              <div
                                key={h.objectID || h.id}
                                onClick={() => {
                                  setAttachedEntity({
                                    id: h.objectID || h.id,
                                    name: h.name || h.title,
                                    slug: h.slug || h.id,
                                    strength: h.strength || '',
                                    category: h.category || ''
                                  });
                                  setIsSearchingEntity(false);
                                  setSearchQuery('');
                                }}
                                style={{
                                  padding: '0.45rem 0.65rem',
                                  borderBottom: '1px solid #f1f5f9',
                                  fontSize: '0.78rem',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                                onMouseLeave={(e) => e.currentTarget.style.background = '#ffffff'}
                              >
                                <span style={{ fontWeight: 700, color: '#0f172a' }}>{h.name || h.title}</span>
                                <span style={{ fontSize: '0.7rem', color: '#0284c7', fontWeight: 600 }}>+ Attach</span>
                              </div>
                            ))
                          ) : (
                            !productsLoading && (
                              <div style={{ padding: '0.5rem', fontSize: '0.74rem', color: '#94a3b8', textAlign: 'center' }}>
                                {lang === 'es' ? 'Sin resultados en catálogo' : 'No compounds matched'}
                              </div>
                            )
                          )
                        )}

                        {searchTab === 'protocols' && (
                          protocolHits.length > 0 ? (
                            protocolHits.map(h => (
                              <div
                                key={h.objectID || h.id}
                                onClick={() => {
                                  setAttachedEntity({
                                    id: h.objectID || h.id,
                                    name: h.name || h.title,
                                    slug: h.slug || h.id,
                                    code: h.protocol_id || h.code || '',
                                    category: h.category || ''
                                  });
                                  setIsSearchingEntity(false);
                                  setSearchQuery('');
                                }}
                                style={{
                                  padding: '0.45rem 0.65rem',
                                  borderBottom: '1px solid #f1f5f9',
                                  fontSize: '0.78rem',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                                onMouseLeave={(e) => e.currentTarget.style.background = '#ffffff'}
                              >
                                <span style={{ fontWeight: 700, color: '#0f172a' }}>{h.name || h.title}</span>
                                <span style={{ fontSize: '0.7rem', color: '#0284c7', fontWeight: 600 }}>+ Attach</span>
                              </div>
                            ))
                          ) : (
                            !protocolsLoading && (
                              <div style={{ padding: '0.5rem', fontSize: '0.74rem', color: '#94a3b8', textAlign: 'center' }}>
                                {lang === 'es' ? 'Sin resultados en protocolos' : 'No protocols matched'}
                              </div>
                            )
                          )
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                    {lang === 'es' 
                      ? 'Consulta institucional general sobre el compendio de péptidos o registro clínico.' 
                      : 'General institutional inquiry regarding catalog synthesis, wholesale accounts, or clinical guidelines.'}
                  </div>
                )}
              </div>

              {/* Inquiry Classification Topics */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.45rem' }}>
                  {lang === 'es' ? 'Clasificación de la Consulta *' : 'Inquiry Classification *'}
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.35rem' }}>
                  {activeTopics.map(t => {
                    const isSelected = topic === t.id;
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTopic(t.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '0.5rem 0.75rem',
                          borderRadius: '8px',
                          border: isSelected ? '1.5px solid #003666' : '1px solid #e2e8f0',
                          background: isSelected ? '#f0fdf4' : '#ffffff',
                          color: isSelected ? '#003666' : '#334155',
                          fontSize: '0.78rem',
                          fontWeight: isSelected ? 700 : 500,
                          textAlign: 'left',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <Icon size={14} style={{ color: isSelected ? '#0284c7' : '#64748b', flexShrink: 0 }} />
                        <span>{lang === 'es' ? t.labelEs : t.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Contact Information Fields */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
                    {lang === 'es' ? 'Nombre Completo *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={lang === 'es' ? 'Dr. Carlos Méndez' : 'Dr. Alexander Wright, MD'}
                    style={{
                      width: '100%',
                      padding: '0.5rem 0.65rem',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.82rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                      {lang === 'es' ? 'Email Profesional *' : 'Professional Email *'}
                    </label>
                    {emailTouched && email.trim() && (
                      <span style={{ fontSize: '0.68rem', fontWeight: 750, color: isEmailValid ? '#16a34a' : '#dc2626' }}>
                        {isEmailValid 
                          ? (lang === 'es' ? '✓ Válido' : '✓ Valid format') 
                          : (lang === 'es' ? '⚠ Formato incorrecto' : '⚠ Invalid format')}
                      </span>
                    )}
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={() => setEmailTouched(true)}
                      placeholder="practitioner@clinic.com"
                      style={{
                        width: '100%',
                        padding: '0.5rem 2rem 0.5rem 0.65rem',
                        borderRadius: '6px',
                        border: `1.5px solid ${emailTouched && email.trim() ? (isEmailValid ? '#16a34a' : '#dc2626') : '#cbd5e1'}`,
                        fontSize: '0.82rem',
                        outline: 'none',
                        boxSizing: 'border-box',
                        backgroundColor: '#ffffff'
                      }}
                    />
                    {emailTouched && email.trim() && (
                      <span style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center' }}>
                        {isEmailValid ? (
                          <Check size={14} color="#16a34a" />
                        ) : (
                          <span style={{ color: '#dc2626', fontWeight: 800, fontSize: '0.80rem' }}>!</span>
                        )}
                      </span>
                    )}
                  </div>
                  {emailTouched && email.trim() && !isEmailValid && (
                    <div style={{ fontSize: '0.68rem', color: '#dc2626', marginTop: '3px' }}>
                      {lang === 'es' ? 'Introduce una dirección de email válida.' : 'Please enter a valid professional email address.'}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: attachedEntity?.isPatientView ? '1fr' : '1fr 1fr', gap: '0.75rem' }}>
                {!attachedEntity?.isPatientView && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>
                    {lang === 'es' ? 'Clínica / Institución' : 'Clinic / Institution'}
                  </label>
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder={lang === 'es' ? 'Centro de Medicina Regenerativa' : 'Regenerative Medical Center'}
                    style={{
                      width: '100%',
                      padding: '0.5rem 0.65rem',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.82rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>
                    {lang === 'es' ? 'Teléfono / WhatsApp' : 'Phone / WhatsApp'}
                  </label>
                  <InternationalPhoneInput
                    phonePrefix={phonePrefix}
                    onPrefixChange={setPhonePrefix}
                    phoneNumber={phoneNumber}
                    onPhoneNumberChange={setPhoneNumber}
                    lang={lang}
                    countryHint={detectedCountry?.code?.toUpperCase() || (lang === 'es' ? 'ES' : 'US')}
                  />
                </div>
              </div>

              {/* Message Details (GCP Form Guidelines: permanent helper text + clean placeholder) */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.25rem' }}>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                    {lang === 'es' ? 'Detalle de la Consulta *' : 'Inquiry Specifications *'}
                  </label>
                  <span style={{ fontSize: '0.68rem', color: '#64748b' }}>
                    {message.length > 0 ? `${message.length} chars` : (lang === 'es' ? 'Mín. 10 caracteres' : 'Min. 10 chars')}
                  </span>
                </div>
                
                {/* Visible descriptive helper text above textarea according to GCP standards */}
                <div style={{ fontSize: '0.73rem', color: '#475569', marginBottom: '0.45rem', lineHeight: 1.4, backgroundColor: '#f8fafc', padding: '6px 10px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                  ℹ {lang === 'es' ? activeTopicObj.placeholderEs : activeTopicObj.placeholderEn}
                </div>

                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    setMessageManuallyEdited(true);
                  }}
                  placeholder={
                    lang === 'es'
                      ? 'Escriba aquí los detalles de su consulta clínica o requerimientos...'
                      : 'Enter your clinical inquiry, dosing query, or specific requirements...'
                  }
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.75rem',
                    borderRadius: '8px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '0.82rem',
                    lineHeight: 1.5,
                    fontFamily: 'inherit',
                    outline: 'none',
                    resize: 'vertical',
                    boxSizing: 'border-box',
                    backgroundColor: '#ffffff'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#0284c7';
                    e.target.style.boxShadow = '0 0 0 3px rgba(2, 132, 199, 0.15)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#cbd5e1';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>

              {/* Direct Institutional Routing Note */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '0.65rem 0.85rem',
                  fontSize: '0.72rem',
                  color: '#475569',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Clock size={14} style={{ color: '#0284c7', flexShrink: 0 }} />
                <span>
                  {lang === 'es'
                    ? 'Canal Directo Institucional • Triaje y respuesta médica colegiada < 24h laborables.'
                    : 'Direct Institutional Desk • Average clinical triage & response < 24h.'}
                </span>
              </div>

              {/* Subtle Preconfigured Newsletter Subscription Option */}
              <div
                style={{
                  background: '#f0fdfa',
                  border: '1px solid #ccfbf1',
                  borderRadius: '8px',
                  padding: '0.75rem 0.9rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  cursor: 'pointer',
                  transition: 'background 0.15s ease'
                }}
                onClick={() => setSubscribeNewsletter(!subscribeNewsletter)}
              >
                <input
                  type="checkbox"
                  id="drawer-newsletter-optin"
                  checked={subscribeNewsletter}
                  onChange={(e) => setSubscribeNewsletter(e.target.checked)}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    marginTop: '2px',
                    width: '16px',
                    height: '16px',
                    accentColor: '#0d9488',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                />
                <label
                  htmlFor="drawer-newsletter-optin"
                  style={{
                    fontSize: '0.74rem',
                    color: '#0f766e',
                    lineHeight: 1.45,
                    cursor: 'pointer',
                    fontWeight: 500,
                    userSelect: 'none'
                  }}
                >
                  <strong style={{ display: 'block', color: '#134e4a', fontWeight: 700, marginBottom: '1px' }}>
                    {lang === 'es' ? 'Recibir Digest Científico Mensual (Recomendado)' : 'Receive Monthly Scientific Digest (Recommended)'}
                  </strong>
                  {lang === 'es'
                    ? 'Actualizaciones sobre nuevos péptidos, monografías clínicas y alertas regulatorias. Sin spam. Darse de baja en cualquier momento.'
                    : 'Updates on newly released peptides, clinical dosage blueprints & regulatory alerts. No spam, 1-click unsubscribe.'}
                </label>
              </div>

              {/* Action Buttons Sticky Footer (Google Cloud Drawer Standard) */}
              <div
                className="atlas-bottom-sheet-footer"
                style={{
                  position: 'sticky',
                  bottom: '-1.4rem',
                  background: '#ffffff',
                  borderTop: '1px solid #e2e8f0',
                  padding: '0.9rem 1.4rem',
                  margin: '1.25rem -1.4rem -1.4rem -1.4rem',
                  boxShadow: '0 -4px 16px rgba(0, 0, 0, 0.06)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                  zIndex: 20
                }}
              >
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1.25rem',
                    background: '#003666',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    transition: 'all 0.15s ease',
                    boxShadow: '0 2px 6px rgba(0, 54, 102, 0.25)'
                  }}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={16} className="pds-spinner" />
                      <span>{lang === 'es' ? 'Enviando consulta...' : 'Transmitting inquiry...'}</span>
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      <span>
                        {attachedEntity?.isPatientView
                          ? (lang === 'es' ? 'Enviar a Mi Médico y Clínica' : 'Send to My Doctor & Clinic')
                          : (lang === 'es' ? 'Enviar Consulta Institucional' : 'Submit Institutional Inquiry')}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
