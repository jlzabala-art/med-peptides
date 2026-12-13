import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  FORMULARY_PALETTE,
  sanitizePdfText,
  formatPdfMoney,
  generateQrDataUrl,
  drawFullBleedEditorialCover,
  drawEditorialCoverHeader,
  drawAnalyticalSpecStrip,
  drawEditorialBriefBox,
  drawCommercialLogisticsBox,
  drawPelletZeroOrderCurveDiagram,
  drawAppendixHeading,
  drawReferenceCardsGrid,
  drawCitationsList,
  drawB2BOrderingGuideBox,
  applyPdfOutlineBookmarks,
  applyInstitutionalFooters,
} from '@/lib/pdf/atlasClinicalFormularyKit';
import { enrichAndOrderPellets } from '@/lib/pdf/hormonePelletClinicalResolver';
import { filterActivePublicPellets } from '@/lib/supplierSanitizer';

/**
 * Renders Vol. III (EU GMP Subcutaneous Hormone Pellets & Surgical Trocars)
 * into an existing jsPDF document (used standalone and by the 3-in-1 Compendium).
 */
export function renderPelletsVolumeIntoDoc(
  doc,
  {
    products = [],
    currency = 'EUR',
    currencySymbol = '€',
    formatPrice,
    isEs = false,
    includePricing = true,
    showShippingBox = true,
    documentRef = 'ATL-FORM-PEL-2026',
    issuedDate = new Date().toISOString().slice(0, 10),
  } = {}
) {
  const activeProducts = filterActivePublicPellets(products);
  const cleanRef = String(documentRef || 'ATL-FORM-PEL-2026').replace(/^PHARM-/i, 'ATL-');

  const formatMoney = (val) => formatPdfMoney(val, currencySymbol, formatPrice);

  // ── 1. Editorial Cover Header ──
  const editionLabel = includePricing
    ? isEs
      ? 'FORMULARIO + TARIFA INSTITUCIONAL'
      : 'FORMULARY + INSTITUTIONAL SCHEDULE'
    : isEs
      ? 'DOSSIER CIENTÍFICO · SIN TARIFA'
      : 'SCIENTIFIC DOSSIER · NON-COMMERCIAL';

  let cursorY = drawEditorialCoverHeader(doc, {
    eyebrow: isEs
      ? 'VOL. III · ATLAS HEALTH SERVICES · ENDOCRINOLOGÍA Y FORMULACIÓN EU GMP'
      : 'VOL. III · ATLAS HEALTH SERVICES · EU GMP ENDOCRINOLOGY FORMULARY',
    title: isEs
      ? 'Formulario de Pellets Hormonales Subcutáneos'
      : 'Subcutaneous Hormone Pellets Formulary',
    subtitle: isEs
      ? 'Cilindros cristalinos bioidénticos sin aglutinantes · Esterilización terminal E-Beam (SAL 10^-6) · Liberación de orden cero'
      : 'Binder-free bioidentical crystalline implants · Terminal E-Beam sterilization (SAL 10^-6) · Zero-order release kinetics',
    documentRef: cleanRef,
    issuedDate,
    editionLabel,
    audienceLabel: isEs ? 'Uso Médico / Clínicas' : 'Licensed Physicians & Clinics',
  });

  // ── 2. Analytical & Pharmaceutical Standards Strip (Non-Commercial) ──
  cursorY = drawAnalyticalSpecStrip(doc, {
    startY: cursorY,
    specs: [
      {
        label: isEs ? 'ESTÁNDAR FARMACÉUTICO' : 'PHARMACEUTICAL GRADE',
        value: 'EU GMP / Ph. Eur.',
        sub: isEs ? 'Pureza API >=99.5% HPLC' : 'API purity >=99.5% HPLC',
        accent: FORMULARY_PALETTE.navyMid,
      },
      {
        label: isEs ? 'ESTERILIDAD TERMINAL' : 'TERMINAL STERILITY',
        value: 'E-Beam SAL 10^-6',
        sub: isEs ? 'Endotoxinas <0.25 EU/mg' : 'Endotoxins <0.25 EU/mg',
        accent: FORMULARY_PALETTE.teal,
      },
      {
        label: isEs ? 'PERFIL FARMACOCINÉTICO' : 'PHARMACOKINETICS',
        value: isEs ? 'Orden Cero · 3.5-6 m' : 'Zero-Order · 3.5-6 mo',
        sub: isEs ? '0% primer paso hepático' : '0% hepatic first-pass bypass',
        accent: FORMULARY_PALETTE.navyMid,
      },
      {
        label: includePricing
          ? isEs
            ? 'FORMULARIO ACTIVO'
            : 'ACTIVE FORMULARY'
          : isEs
            ? 'ALCANCE CLÍNICO'
            : 'CLINICAL SCOPE',
        value: includePricing ? `${activeProducts.length} SKUs · ${currency}` : `${activeProducts.length} ${isEs ? 'Formulaciones' : 'Formulations'}`,
        sub: includePricing
          ? isEs
            ? 'Blíster monodosis y Pack x10'
            : 'Single-dose blister & Pack x10'
          : isEs
            ? '6 familias + kits trócar'
            : '6 hormone families + trocars',
        accent: FORMULARY_PALETTE.teal,
      },
    ],
  });

  // ── 3. Pharmacokinetic & Galenic Brief ──
  cursorY = drawEditorialBriefBox(doc, {
    startY: cursorY,
    title: isEs
      ? 'Fundamento Galeno-Farmacocinético e Instrumental de Implantación'
      : 'Galenic Pharmacokinetics & Implantation Instrumentation',
    columns: [
      {
        heading: isEs ? 'Cinética de Liberación de Orden Cero' : 'Zero-Order Subcutaneous Dissolution',
        items: isEs
          ? [
              'Microdisolución capilar constante regulada por el flujo sanguíneo subcutáneo: Tmax en 24-72 h y meseta fisiológica estable (3.5-6 meses).',
              'Evita el metabolismo de primer paso hepático (sin elevación de SHBG ni factores procoagulantes) y elimina fluctuaciones pico-valle.',
            ]
          : [
              'Steady capillary micro-dissolution governed by subcutaneous blood flow: Tmax in 24-72 h with physiological steady-state plateau (3.5-6 months).',
              'Bypasses hepatic first-pass metabolism (preserving physiological SHBG and coagulation balance) and eliminates peak-and-trough fluctuations.',
            ],
      },
      {
        heading: isEs ? 'Composición, Almacenaje y Selección de Trócar' : 'Matrix Composition, Storage & Trocar Sizing',
        items: isEs
          ? [
              'Cilindro microcristalino sin aglutinantes sintéticos (<0.5% ácido esteárico); blíster estéril conservado a temperatura ambiente (15-25 °C, sin cadena de frío).',
              'Trócar 3.2 mm: E2 <=30 mg, Bi-Est, P4, Gestrinona y T <=50 mg · Trócar 4.5 mm: T >=62.5 mg (bloques TRT varón: 600-1,200 mg totales) y E2 >=37.5 mg.',
            ]
          : [
              'Binder-free compressed microcrystalline cylinder (<0.5% pharmaceutical stearic acid) in sterile blister; stored at controlled ambient 15-25 °C (no cold chain).',
              '3.2 mm Trocar: E2 <=30 mg, Bi-Est, P4, Gestrinone & T <=50 mg · 4.5 mm Trocar: T >=62.5 mg (male TRT stacks: 600-1,200 mg total) & E2 >=37.5 mg.',
            ],
      },
    ],
  });

  if (includePricing && showShippingBox) {
    cursorY = drawCommercialLogisticsBox(doc, {
      startY: cursorY,
      currency,
      currencySymbol,
      isEs,
      volumeType: 'pellets',
    });
  }

  // ── 4. Normalize, Enrich & Group Products by Hormone Family (SSOT Resolver) ──
  const normalizedPellets = enrichAndOrderPellets(activeProducts, { isEs });
  const estrogenItems = normalizedPellets.filter((p) => p.hormoneFamily === 'estrogen' || p.hormoneFamily === 'biest');
  const androgenItems = normalizedPellets.filter((p) => p.hormoneFamily === 'androgen');
  const progestItems = normalizedPellets.filter((p) => p.hormoneFamily === 'progesterone');
  const synergyItems = normalizedPellets.filter((p) => p.hormoneFamily === 'synergy');
  const gestrinoneItems = normalizedPellets.filter((p) => p.hormoneFamily === 'gestrinone');
  const trocarItems = normalizedPellets.filter((p) => p.hormoneFamily === 'instrument');
  const otherItems = normalizedPellets.filter(
    (p) =>
      !estrogenItems.includes(p) &&
      !androgenItems.includes(p) &&
      !progestItems.includes(p) &&
      !synergyItems.includes(p) &&
      !gestrinoneItems.includes(p) &&
      !trocarItems.includes(p)
  );

  const groups = [
    {
      title: isEs
        ? '17-BETA ESTRADIOL Y BI-EST (ESTRÓGENOS BIOIDÉNTICOS)  ·  Tmax 24-72 h · Meseta 4.5-6 meses'
        : '17-BETA ESTRADIOL & BI-EST (BIOIDENTICAL ESTROGENS)  ·  Tmax 24-72 h · Plateau 4.5-6 mo',
      items: estrogenItems,
    },
    {
      title: isEs
        ? 'TESTOSTERONA BIOIDÉNTICA (TRT / BHRT)  ·  Tmax 24-72 h · Meseta 3.5-6 meses'
        : 'BIOIDENTICAL TESTOSTERONE (TRT / BHRT)  ·  Tmax 24-72 h · Plateau 3.5-6 mo',
      items: androgenItems,
    },
    {
      title: isEs
        ? 'PROGESTERONA BIOIDÉNTICA (P4)  ·  Soporte Lúteo y Protección Endometrial'
        : 'BIOIDENTICAL PROGESTERONE (P4)  ·  Luteal & Endometrial Support',
      items: progestItems,
    },
    {
      title: isEs
        ? 'TESTOSTERONA + ANASTROZOL  ·  Control Integrado de Aromatización (Ratio Fijo)'
        : 'TESTOSTERONE + ANASTROZOLE  ·  Fixed-Ratio Aromatase Control',
      items: synergyItems,
    },
    {
      title: isEs
        ? 'GESTRINONA (MODULADOR ANTIGONADOTRÓPICO)  ·  Endometriosis y Preservación Endometrial'
        : 'GESTRINONE (ANTIGONADOTROPIC PROGESTIN)  ·  Endometriosis & Endometrial Suppression',
      items: gestrinoneItems,
    },
    {
      title: isEs
        ? 'INSTRUMENTAL QUIRÚRGICO ESTÉRIL  ·  Kits de Trócar Desechables Monouso'
        : 'STERILE SURGICAL INSTRUMENTATION  ·  Single-Use Disposable Trocar Kits',
      items: trocarItems,
    },
    {
      title: isEs ? 'OTRAS FORMULACIONES ENDOCRINAS' : 'ADDITIONAL ENDOCRINE FORMULATIONS',
      items: otherItems,
    },
  ].filter((g) => g.items.length > 0);

  const colSpanCount = 6;
  const head = includePricing
    ? [[
        'Ref.',
        isEs ? 'Formulación, Perfil Clínico y Calidad' : 'Formulation, Clinical Profile & Quality',
        isEs ? 'Ventana Sérica / Especif.' : 'Target Serum / Spec',
        isEs ? 'Cánula / Trócar' : 'Cannula / Trocar',
        isEs ? `Unidad\nEXW ${currency}` : `Unit\nEXW ${currency}`,
        isEs ? `Pack x10\nEXW ${currency}` : `Pack x10\nEXW ${currency}`,
      ]]
    : [[
        'Ref.',
        isEs ? 'Formulación y Concentración' : 'Formulation & Strength',
        isEs ? 'Indicación Clínica / Perfil' : 'Clinical Profile / Indication',
        isEs ? 'Ventana Sérica / Especif.' : 'Target Serum / Spec',
        isEs ? 'Duración' : 'Duration',
        isEs ? 'Cánula / Trócar' : 'Cannula / Trocar',
      ]];

  const body = [];

  groups.forEach((group) => {
    body.push([
      {
        content: `${sanitizePdfText(group.title)}  (${group.items.length})`,
        colSpan: colSpanCount,
        styles: {
          fillColor: FORMULARY_PALETTE.catBg,
          textColor: FORMULARY_PALETTE.navyDark,
          fontStyle: 'bold',
          fontSize: 7.2,
          cellPadding: { top: 2.4, bottom: 2.4, left: 3, right: 3 },
        },
      },
    ]);

    group.items.forEach((p) => {
      const isInstrument = p.hormoneFamily === 'instrument';
      const refCode = p.atlasRefCode;
      const rawName = sanitizePdfText(p.name || p.canonicalName || 'Hormone Pellet');
      const strength = sanitizePdfText(p.strength || '');
      const roleDetail = sanitizePdfText(p.resolvedRole);
      const trocar = sanitizePdfText(p.trocarSize || '3.2 mm');
      const targetSerum = sanitizePdfText(p.targetSerum);
      const duration = sanitizePdfText(p.duration);
      const qualityBadge = p.qualityStandard ? `  [${sanitizePdfText(p.qualityStandard)}]` : '';

      if (includePricing) {
        const unitP = Number(p.pricing?.wholesalePriceEur ?? p.pricing?.price_eur ?? p.costPriceEur ?? 50);
        const pack10P = Number(p.pricing?.pack10PriceEur ?? unitP * 10 * 0.9);
        const perUnit10 = pack10P / 10;

        body.push([
          { content: refCode, styles: { halign: 'center', fontStyle: 'bold', fontSize: 6.4, textColor: FORMULARY_PALETTE.navyMid } },
          { content: `${rawName}${qualityBadge}\n${roleDetail}`, styles: { textColor: FORMULARY_PALETTE.slate900 } },
          { content: isInstrument ? duration : `${targetSerum}\n${duration}`, styles: { textColor: FORMULARY_PALETTE.slate700 } },
          { content: trocar, styles: { halign: 'center', fontStyle: 'bold', textColor: FORMULARY_PALETTE.navyMid } },
          { content: formatMoney(unitP), styles: { halign: 'right', fontStyle: 'bold', textColor: FORMULARY_PALETTE.slate900 } },
          {
            content: `${formatMoney(pack10P)}\n(${formatMoney(perUnit10)}/u)`,
            styles: { halign: 'right', fontStyle: 'bold', textColor: FORMULARY_PALETTE.navyDark },
          },
        ]);
      } else {
        const nameDisplay = strength && !rawName.toLowerCase().includes(strength.toLowerCase()) ? `${rawName} (${strength})` : rawName;
        body.push([
          { content: refCode, styles: { halign: 'center', fontStyle: 'bold', fontSize: 6.4, textColor: FORMULARY_PALETTE.navyMid } },
          { content: `${nameDisplay}${qualityBadge}`, styles: { fontStyle: 'bold', textColor: FORMULARY_PALETTE.slate900 } },
          { content: roleDetail, styles: { textColor: FORMULARY_PALETTE.slate700 } },
          { content: targetSerum, styles: { textColor: FORMULARY_PALETTE.slate700 } },
          { content: duration, styles: { halign: 'center', textColor: FORMULARY_PALETTE.slate700 } },
          { content: trocar, styles: { halign: 'center', fontStyle: 'bold', textColor: FORMULARY_PALETTE.navyMid } },
        ]);
      }
    });
  });

  autoTable(doc, {
    startY: cursorY,
    head,
    body,
    theme: 'grid',
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    margin: { left: 12, right: 12, top: 14, bottom: 16 },
    styles: {
      fontSize: 7.0,
      cellPadding: { top: 2.3, bottom: 2.3, left: 2.2, right: 2.2 },
      valign: 'middle',
      overflow: 'linebreak',
      lineColor: FORMULARY_PALETTE.border,
      lineWidth: 0.18,
    },
    headStyles: {
      fillColor: FORMULARY_PALETTE.navyDark,
      textColor: FORMULARY_PALETTE.white,
      fontStyle: 'bold',
      fontSize: 7.1,
      cellPadding: { top: 2.8, bottom: 2.8, left: 2.2, right: 2.2 },
    },
    alternateRowStyles: {
      fillColor: FORMULARY_PALETTE.surface,
    },
    columnStyles: includePricing
      ? {
          0: { cellWidth: 18 },
          1: { cellWidth: 52 },
          2: { cellWidth: 38 },
          3: { cellWidth: 16 },
          4: { cellWidth: 26 },
          5: { cellWidth: 36 },
        }
      : {
          0: { cellWidth: 18 },
          1: { cellWidth: 50 },
          2: { cellWidth: 46 },
          3: { cellWidth: 30 },
          4: { cellWidth: 24 },
          5: { cellWidth: 18 },
        },
  });

  // ── 5. Scientific Appendix: Implantation, Monitoring & Pharmacopoeia Standards ──
  doc.addPage();
  let appY = drawAppendixHeading(doc, {
    startY: 18,
    kicker: isEs ? 'APÉNDICE CLÍNICO Y FARMACOCINÉTICO' : 'CLINICAL & PHARMACOKINETIC APPENDIX',
    title: isEs
      ? 'Protocolo de Implantación, Monitorización y Calidad EU GMP'
      : 'Implantation Protocol, Monitoring & EU GMP Quality Standards',
    subtitle: isEs
      ? 'Referencia clínica resumida para médicos prescriptores de terapia hormonal bioidéntica subcutánea (BHRT / TRT).'
      : 'Concise clinical reference for physicians prescribing subcutaneous bioidentical hormone replacement therapy (BHRT / TRT).',
  });

  appY = drawPelletZeroOrderCurveDiagram(doc, { startY: appY, isEs });

  appY = drawReferenceCardsGrid(doc, {
    startY: appY,
    cards: [
      {
        title: isEs ? 'Técnica de Implantación Subcutánea' : 'Subcutaneous Implantation Technique',
        bullets: isEs
          ? [
              'Plano anatómico: tejido adiposo subcutáneo del cuadrante glúteo superior externo (4-5 cm lateral a línea media) o abdomen inferior.',
              'Procedimiento ambulatorio bajo anestesia local (lidocaína 1-2% con epinefrina), incisión de 3-4 mm y cierre con tiras adhesivas estériles.',
              'Reposo relativo de tren inferior e inmersión en agua durante 5-7 días para minimizar riesgo de extrusión.',
            ]
          : [
              'Anatomical plane: subcutaneous adipose layer of the upper outer gluteal quadrant (4-5 cm lateral to midline) or lower flank.',
              'In-office sterile procedure under local anesthesia (1-2% lidocaine), 3-4 mm skin incision, closed with sterile adhesive strips.',
              'Avoid vigorous lower-body exercise and water immersion for 5-7 days post-insertion to minimize pellet extrusion risk.',
            ],
      },
      {
        title: isEs ? 'Calendario de Monitorización Analítica' : 'Laboratory Monitoring Schedule',
        bullets: isEs
          ? [
              'Basal (pre-implante): E2, T total/libre, FSH/LH, SHBG, hemograma, perfil lipídico, función hepática, PSA (varones) y excluir embarazo en Gestrinona.',
              'Control de meseta (semanas 4-6): validar T femenina 100-200 ng/dL, T masculina 500-900 ng/dL (E2 20-35 pg/mL con IA) y E2 femenino 50-150 pg/mL.',
              'Seguridad: en útero intacto con estrógeno es obligatoria progesterona micronizada oral (100-200 mg/noche) o DIU-LNG (el pellet SQ P4 es solo adyuvante); vigilar hematocrito (<52-54%).',
            ]
          : [
              'Baseline (pre-implant): E2, Total/Free T, FSH/LH, SHBG, CBC/Hct, lipid panel, hepatic enzymes, PSA (males), and pregnancy exclusion for Gestrinone.',
              'Steady-state check (weeks 4-6): confirm female T 100-200 ng/dL, male T 500-900 ng/dL (E2 20-35 pg/mL with AI), and female E2 50-150 pg/mL.',
              'Safety: intact uterus on systemic estrogen requires oral micronized progesterone (100-200 mg nightly) or LNG-IUD (SQ P4 pellets are adjunctive only); monitor Hct (<52-54%).',
            ],
      },
    ],
  });

  const endY = drawCitationsList(doc, {
    startY: appY + 2,
    heading: isEs
      ? 'Referencias Científicas y Estándares Normativos'
      : 'Selected Clinical Literature & Pharmacopoeial Standards',
    citations: [
      'Glaser RL, Dimitrakakis C. Reduced breast cancer incidence in women treated with subcutaneous testosterone, or testosterone with anastrozole: a prospective, observational study. Maturitas. 2013;76(4):342-349. PMID: 24075126.',
      'Donovitz GS. Low complication rates of testosterone and estradiol implants for androgen and estrogen replacement therapy in over 1 million procedures. Therapeutic Advances in Endocrinology and Metabolism. 2021;12:20420188211015238. PMID: 34104400.',
      'Handelsman DJ, Conway AJ, Boylan LM. Pharmacokinetics and pharmacodynamics of testosterone pellets in man. Journal of Clinical Endocrinology & Metabolism. 1990;71(1):216-222. PMID: 2115044.',
      'European Pharmacopoeia (Ph. Eur.) 11th Edition · Parenteral Preparations & Sterility Assurance Level (SAL 10^-6); USP <85> Bacterial Endotoxins (<0.25 EU/mg); USP <467> Residual Solvents.',
    ],
  });
  return { endY };
}

/**
 * buildPelletsPriceSchedulePdfBlob
 * Generates standalone Vol. III A4 Clinical Formulary PDF with full-bleed cover,
 * zero-order pharmacokinetic curve diagram, QR code, and optional clinic personalization.
 */
export async function buildPelletsPriceSchedulePdfBlob(opts = {}) {
  const {
    isEs = false,
    includePricing = true,
    includeCover = true,
    recipientName = '',
    documentRef = 'ATL-FORM-PEL-2026',
  } = opts;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const issuedDate = new Date().toISOString().slice(0, 10);
  const activeProducts = filterActivePublicPellets(products);
  const cleanRef = String(documentRef || 'ATL-FORM-PEL-2026').replace(/^PHARM-/i, 'ATL-');

  doc.setProperties({
    title: isEs
      ? includePricing
        ? 'Formulario Clinico de Pellets Hormonales EU GMP · Tarifa Institucional - Atlas Health'
        : 'Dossier Cientifico de Pellets Hormonales Subcutaneos EU GMP - Atlas Health'
      : includePricing
        ? 'EU GMP Subcutaneous Hormone Pellets Formulary · Institutional Schedule - Atlas Health'
        : 'EU GMP Subcutaneous Hormone Pellets Scientific Dossier - Atlas Health',
    subject: 'Sterile Binder-Free Bioidentical Hormone Pellets & Disposable Surgical Trocar Kits',
    author: 'Atlas Health Services · European Compounding & Endocrinology Division',
    keywords: 'hormone pellets, BHRT, TRT, 17-beta estradiol, testosterone, EU GMP, zero-order kinetics, atlas health',
    creator: 'Atlas Health Clinical Formulary Engine',
  });

  const publicUrl = includePricing
    ? 'https://www.atlashealth-services.com/pricing/pellets'
    : 'https://www.atlashealth-services.com/guides/hormone-pellets-implantation';

  const skipPages = [];
  if (includeCover) {
    const qrDataUrl = await generateQrDataUrl(publicUrl);
    drawFullBleedEditorialCover(doc, {
      collectionTag: 'ATLAS CLINICAL FORMULARY COLLECTION',
      volumeLabel: isEs ? 'VOLUMEN III · IMPLANTES SUBCUTÁNEOS EU GMP' : 'VOLUME III · EU GMP SUBCUTANEOUS IMPLANTS',
      title: isEs ? 'Pellets Hormonales Bioidénticos' : 'Bioidentical Hormone Pellets',
      subtitle: isEs
        ? 'Cilindros cristalinos sin aglutinantes, esterilización terminal E-Beam (SAL 10^-6), farmacocinética de orden cero e instrumental quirúrgico de trócar.'
        : 'Binder-free crystalline subcutaneous implants, terminal E-Beam sterility (SAL 10^-6), zero-order release kinetics, and sterile surgical trocar kits.',
      recipientName,
      documentRef: cleanRef,
      issuedDate,
      editionLabel: includePricing
        ? isEs
          ? 'FORMULARIO + TARIFA INSTITUCIONAL'
          : 'FORMULARY + INSTITUTIONAL SCHEDULE'
        : isEs
          ? 'DOSSIER CIENTÍFICO · SIN TARIFA'
          : 'SCIENTIFIC DOSSIER · NON-COMMERCIAL',
      pillars: [
        { k: isEs ? 'FARMACOPEA' : 'PHARMACOPOEIA', v: 'EU GMP / Ph. Eur. · >=99.5%' },
        { k: isEs ? 'ESTERILIDAD' : 'STERILITY', v: 'E-Beam SAL 10^-6 · <0.25 EU/mg' },
        { k: isEs ? 'LIBERACIÓN' : 'RELEASE KINETICS', v: isEs ? 'Orden Cero · 3.5-6 Meses' : 'Zero-Order · 3.5-6 Months' },
      ],
      qrDataUrl,
      qrUrlLabel: includePricing
        ? 'atlashealth-services.com/pricing/pellets'
        : 'atlashealth-services.com/guides/hormone-pellets-implantation',
      isEs,
    });
    skipPages.push(1);
    doc.addPage();
  }

  const volStartPage = doc.internal.getNumberOfPages();
  const res = renderPelletsVolumeIntoDoc(doc, { ...opts, documentRef: cleanRef, issuedDate });
  if (res?.endY) {
    drawB2BOrderingGuideBox(doc, {
      startY: res.endY + 4,
      currency: opts.currency || 'EUR',
      isEs,
      includePricing,
      activeVolumes: ['pellets'],
    });
  }

  applyPdfOutlineBookmarks(doc, [
    ...(includeCover ? [{ title: isEs ? 'Portada Vol. III' : 'Cover Vol. III', pageNumber: 1 }] : []),
    { title: isEs ? 'Pellets Hormonales EU GMP' : 'EU GMP Hormone Pellets', pageNumber: volStartPage },
    { title: isEs ? 'Curva Orden Cero y Pedido' : 'Zero-Order PK & Ordering', pageNumber: doc.internal.getNumberOfPages() },
  ]);

  applyInstitutionalFooters(doc, {
    rightUrl: publicUrl,
    isEs,
    includePricing,
    skipPages,
  });

  return doc.output('blob');
}
