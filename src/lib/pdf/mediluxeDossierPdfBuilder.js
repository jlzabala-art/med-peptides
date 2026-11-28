import { jsPDF } from 'jspdf';
import autoTableImport from 'jspdf-autotable';

const autoTable = typeof autoTableImport === 'function' ? autoTableImport : autoTableImport?.default;

/**
 * Generates a 2-page A4 Portrait Executive Corporate Dossier PDF Blob for
 * Mediluxe Health Solutions so it can be previewed in DocumentPreviewModal
 * and downloaded in 1 click (zero window.print() dependency).
 */
export function buildMediluxeDossierPdfBlob({
  preparedFor = '',
} = {}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 210
  const pageH = doc.internal.pageSize.getHeight(); // 297
  const margin = 14;
  const contentW = pageW - margin * 2;
  const issuedDate = new Date().toISOString().slice(0, 10);

  const NAVY = [0, 54, 102];
  const BLUE = [26, 115, 232];
  const TEAL = [13, 148, 136];
  const VIOLET = [124, 58, 237];
  const GREEN = [30, 142, 62];
  const AMBER = [217, 119, 6];
  const INK = [32, 33, 36];
  const MUTED = [95, 99, 104];
  const BORDER = [218, 220, 224];
  const CANVAS = [248, 249, 250];

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 1 — EXECUTIVE PROFILE, 5 SERVICE PILLARS & TWO DIGITAL PLATFORMS
  // ═══════════════════════════════════════════════════════════════════════════

  // Top institutional banner
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageW, 34, 'F');

  // Monogram badge
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin, 7, 11, 11, 2, 2, 'F');
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('M', margin + 5.5, 14.5, { align: 'center' });

  // Title & tagline
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('MEDILUXE HEALTH SOLUTIONS', margin + 15, 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(191, 219, 254);
  doc.text('BIOTECH  ·  EU GMP COMPOUNDING  ·  ATLAS & ETERNA PLATFORMS  ·  IMPORT/EXPORT & COLD-CHAIN', margin + 15, 18);

  doc.setFontSize(7.2);
  doc.setTextColor(226, 232, 240);
  doc.text('Mediluxe Medical Supplies L.L.C.  ·  Est. 2011  ·  Europe (Spain) <-> UAE (Abu Dhabi & Dubai) & GCC', margin, 26.5);

  // Right meta
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(255, 255, 255);
  doc.text('DOC-MEDILUXE-EXEC-2026', pageW - margin, 11.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(191, 219, 254);
  doc.text(`Issued: ${issuedDate}`, pageW - margin, 16.5, { align: 'right' });
  if (preparedFor && preparedFor.trim()) {
    doc.text(`Prepared for: ${preparedFor.trim().slice(0, 32)}`, pageW - margin, 26.5, { align: 'right' });
  } else {
    doc.text('Executive Corporate Dossier', pageW - margin, 26.5, { align: 'right' });
  }

  let y = 40;

  // 4-KPI Strip
  const kpis = [
    { label: 'INTEGRATED SERVICES', value: '5 Pillars', sub: 'Portfolio, GMP, Platforms, Trade', color: NAVY },
    { label: 'CLINICAL PORTFOLIO', value: '580+ SKUs', sub: 'Peptides, Pellets & Compounding', color: BLUE },
    { label: 'DIGITAL PLATFORMS', value: 'Atlas + Eterna', sub: 'B2B Supply & Wellness Care', color: TEAL },
    { label: 'HERITAGE & REACH', value: '14+ Years', sub: 'Est. 2011 · EU <-> UAE / GCC', color: VIOLET },
  ];
  const kpiGap = 3.5;
  const kpiW = (contentW - kpiGap * 3) / 4;
  kpis.forEach((k, idx) => {
    const x = margin + idx * (kpiW + kpiGap);
    doc.setFillColor(...CANVAS);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, y, kpiW, 18, 1.8, 1.8, 'FD');

    // Top accent bar
    doc.setFillColor(...k.color);
    doc.rect(x, y, kpiW, 1.3, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.8);
    doc.setTextColor(...MUTED);
    doc.text(k.label, x + 3, y + 5.2);

    doc.setFontSize(10.5);
    doc.setTextColor(...INK);
    doc.text(k.value, x + 3, y + 11.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.8);
    doc.setTextColor(...MUTED);
    doc.text(k.sub, x + 3, y + 15.5);
  });

  y += 23.5;

  // Section 1: 5 Integrated Service Pillars
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text('1. FIVE INTEGRATED SERVICE PILLARS', margin, y);
  y += 2.5;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.4,
      cellPadding: { top: 2.8, right: 3, bottom: 2.8, left: 3 },
      textColor: INK,
      lineColor: BORDER,
      lineWidth: 0.2,
      valign: 'top',
    },
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.2,
    },
    columnStyles: {
      0: { cellWidth: 10, fontStyle: 'bold', textColor: BLUE, halign: 'center' },
      1: { cellWidth: 44, fontStyle: 'bold', textColor: INK },
      2: { cellWidth: 'auto' },
    },
    head: [['#', 'Service Pillar', 'Institutional Scope & Core Capabilities']],
    body: [
      [
        '01',
        'Innovative Clinical Portfolio\n(Peptides & Hormone Pellets)',
        'Flagship regenerative portfolio led by clinical peptides (RP-HPLC >=99% lyophilized vials & 3 mL pre-filled pens), EU GMP subcutaneous hormone pellets (BHRT) with surgical trocar kits, cellular cosmeceuticals, aesthetic injectables, and preventative genomic profiling (non-diagnostic).',
      ],
      [
        '02',
        'EU GMP Sterile & Custom\nCompounding Services',
        'Personalized sterile and non-sterile compounding in accredited European GMP / USP <797> cleanrooms: custom sterile vials, bioidentical hormone pellets, liposomal topicals, and batch-level Certificate of Analysis (CoA) governance.',
      ],
      [
        '03',
        'Two Connected Digital\nPlatforms (Atlas & Eterna)',
        'Atlas Health (B2B) connects verified European suppliers with clinics & physicians (multi-currency tariffs, consolidated POs, 100+ protocols, Atlas AI). Eterna (Wellness) connects patients with physicians for preventative longevity & non-diagnostic DNA wellness journeys.',
      ],
      [
        '04',
        'Global Import / Export &\nRegulatory Market Access',
        'Turnkey EU (Spain) <-> UAE & GCC cross-border trade execution, Importer of Record services, customs clearance, technical dossier structuring, and alignment with MOHAP, DHA, MOPH Qatar, Kuwait MOH, and SFDA.',
      ],
      [
        '05',
        'Specialized Healthcare\nCold-Chain Logistics',
        'Validated 2-8 C and controlled-ambient pharmaceutical air freight, multi-supplier European consolidation into single B2B shipments, 2-5 business day express delivery, and end-to-end lot & BUD traceability.',
      ],
    ],
  });

  y = doc.lastAutoTable.finalY + 7;

  // Section 2: Two Connected Digital Platforms (Side-by-Side Cards)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text('2. TWO COMPLEMENTARY DIGITAL PLATFORMS', margin, y);
  y += 3.5;

  const cardGap = 4;
  const cardW = (contentW - cardGap) / 2;
  const cardH = 44;

  // Left card: Atlas B2B
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(margin, y, cardW, cardH, 2, 2, 'FD');
  doc.setFillColor(...NAVY);
  doc.rect(margin, y, cardW, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...TEAL);
  doc.text('ATLAS HEALTH · B2B PLATFORM', margin + 4, y + 7);
  doc.setFontSize(9.5);
  doc.setTextColor(...INK);
  doc.text('Suppliers <-> Clinics & Physicians', margin + 4, y + 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.1);
  doc.setTextColor(...MUTED);
  const atlasLines = [
    '• For Physicians & Clinics: 580+ SKUs, peptides, pellets,',
    '  interactive dosing guides, patient QR refills & Atlas AI.',
    '• For Suppliers & Labs: 72h onboarding, consolidated POs,',
    '  role-gated price protection & EU <-> GCC market access.',
    '• Web: atlashealth-services.com/partners/doctors & /suppliers',
  ];
  atlasLines.forEach((line, i) => {
    doc.text(line, margin + 4, y + 19.5 + i * 4.5);
  });

  // Right card: Eterna Wellness
  const rightX = margin + cardW + cardGap;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(rightX, y, cardW, cardH, 2, 2, 'FD');
  doc.setFillColor(...VIOLET);
  doc.rect(rightX, y, cardW, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...VIOLET);
  doc.text('ETERNA · PREVENTATIVE WELLNESS PLATFORM', rightX + 4, y + 7);
  doc.setFontSize(9.5);
  doc.setTextColor(...INK);
  doc.text('Patients <-> Physicians (Longevity)', rightX + 4, y + 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.1);
  doc.setTextColor(...MUTED);
  const eternaLines = [
    '• Preventative genomic & epigenetic wellness profiling',
    '  (non-diagnostic biological age & lifestyle insights).',
    '• Continuous patient <-> physician longevity follow-up,',
    '  nutrition personalization & adherence dashboards.',
    '• Web: atlashealth-services.com/eterna',
  ];
  eternaLines.forEach((line, i) => {
    doc.text(line, rightX + 4, y + 19.5 + i * 4.5);
  });

  y += cardH + 7;

  // Section 3: 4-Step End-to-End Operational Flow
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text('3. END-TO-END OPERATIONAL WORKFLOW', margin, y);
  y += 3.5;

  const steps = [
    { code: '01 · PROFILING', title: 'Preventative DNA & Eterna', desc: 'Non-diagnostic DNA & lifestyle profiling via EU labs integrated with Eterna.' },
    { code: '02 · COMPOUNDING', title: 'Peptides, Pellets & GMP', desc: 'EU GMP sterile compounding, lyophilized peptides & hormone pellets + CoA.' },
    { code: '03 · ATLAS B2B', title: 'Suppliers <-> Clinics', desc: 'Live multi-currency tariffs, consolidated POs, protocols & Atlas AI.' },
    { code: '04 · LOGISTICS', title: 'Import/Export & 2-8 C', desc: 'Customs clearance, MOH/DHA/SFDA alignment & 2-5 day cold-chain delivery.' },
  ];
  const stepGap = 3;
  const stepW = (contentW - stepGap * 3) / 4;
  steps.forEach((st, idx) => {
    const sx = margin + idx * (stepW + stepGap);
    doc.setFillColor(...CANVAS);
    doc.setDrawColor(...BORDER);
    doc.roundedRect(sx, y, stepW, 27, 1.8, 1.8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(...BLUE);
    doc.text(st.code, sx + 2.8, y + 5.2);

    doc.setFontSize(7.6);
    doc.setTextColor(...INK);
    doc.text(st.title, sx + 2.8, y + 10.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...MUTED);
    const wrapped = doc.splitTextToSize(st.desc, stepW - 5.6);
    doc.text(wrapped, sx + 2.8, y + 14.8);
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 2 — FLAGSHIP PORTFOLIO, MIX CHART, EU <-> GCC NETWORK & EXECUTIVE DESK
  // ═══════════════════════════════════════════════════════════════════════════
  doc.addPage();

  // Compact Page 2 Header Band
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageW, 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('MEDILUXE HEALTH SOLUTIONS — PORTFOLIO, EU <-> GCC NETWORK & EXECUTIVE DESK', margin, 11.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(191, 219, 254);
  doc.text('Page 2 of 2', pageW - margin, 11.5, { align: 'right' });

  y = 25;

  // Section 4: Flagship Product & Service Highlights
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text('4. FLAGSHIP CLINICAL PORTFOLIO & INNOVATIONS', margin, y);
  y += 2.5;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.4,
      cellPadding: { top: 2.6, right: 3, bottom: 2.6, left: 3 },
      textColor: INK,
      lineColor: BORDER,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: TEAL,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.2,
    },
    columnStyles: {
      0: { cellWidth: 46, fontStyle: 'bold' },
      1: { cellWidth: 28, fontStyle: 'bold', textColor: NAVY },
      2: { cellWidth: 'auto' },
    },
    head: [['Flagship Category', 'Standard / Format', 'Clinical & Commercial Highlights']],
    body: [
      [
        'Clinical Peptides\n(Vials & Pre-Filled Pens)',
        'RP-HPLC >=99%\nVials & 3 mL Pens',
        '100+ longevity, mitochondrial, metabolic & tissue-repair protocols; click-dial U-100 pen matrices and Pack x10 clinic tiers.',
      ],
      [
        'Subcutaneous Hormone\nPellets (BHRT)',
        'EU GMP Sterile\nPellets & Trocars',
        '17b-Estradiol, Testosterone, Progesterone & T+Anastrozole pellets paired with sterile surgical trocar implantation kits.',
      ],
      [
        'EU GMP Sterile &\nCustom Compounding',
        'EU GMP / USP <797>\nBatch CoA',
        'Tailored sterile injectables, liposomal transdermal creams, trichology foams, and individualized clinic formulations.',
      ],
      [
        'Preventative Genomic\nProfiling (Non-Diagnostic)',
        'ISO Partner Labs\nBuccal DNA Swab',
        'Biological age (telomere), weight/metabolism, skincare, trichology & sports predisposition panels integrated with Eterna.',
      ],
      [
        'Aesthetic Injectables &\nLab Equipment',
        'CE-Marked\nEU Manufacturers',
        'Dermal fillers, biostimulators, skin boosters, cellular cosmeceuticals, and clinical freeze-drying laboratory systems.',
      ],
    ],
  });

  y = doc.lastAutoTable.finalY + 7;

  // Section 5: Vector Portfolio Allocation Chart
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text('5. CLINICAL PORTFOLIO & DEMAND MIX (580+ ACTIVE SKUS)', margin, y);
  y += 3.5;

  const mix = [
    { label: 'Clinical Peptides & Pre-Filled Pens', pct: 34, color: TEAL },
    { label: 'Subcutaneous Hormone Pellets (BHRT) & Trocars', pct: 24, color: BLUE },
    { label: 'EU GMP Sterile & Custom Compounding', pct: 18, color: GREEN },
    { label: 'Preventative Genomic & Epigenetic Profiling (Non-Diagnostic)', pct: 14, color: VIOLET },
    { label: 'Aesthetic Injectables, Cosmeceuticals & Lab Equipment', pct: 10, color: AMBER },
  ];

  doc.setFillColor(...CANVAS);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(margin, y, contentW, 38, 2, 2, 'FD');

  mix.forEach((item, idx) => {
    const rowY = y + 6.5 + idx * 6.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...INK);
    doc.text(item.label, margin + 4, rowY);

    const barX = margin + 96;
    const barMaxW = contentW - 114;
    doc.setFillColor(232, 234, 237);
    doc.roundedRect(barX, rowY - 3, barMaxW, 3.2, 1, 1, 'F');
    doc.setFillColor(...item.color);
    doc.roundedRect(barX, rowY - 3, (barMaxW * item.pct) / 40, 3.2, 1, 1, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...INK);
    doc.text(`${item.pct}%`, pageW - margin - 4, rowY, { align: 'right' });
  });

  y += 45;

  // Section 6: EU <-> GCC Distribution & Regulatory Network
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text('6. INTERNATIONAL DISTRIBUTION & REGULATORY FOOTPRINT (EU <-> GCC)', margin, y);
  y += 2.5;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.2,
      cellPadding: { top: 2.3, right: 3, bottom: 2.3, left: 3 },
      textColor: INK,
      lineColor: BORDER,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.1,
    },
    columnStyles: {
      0: { cellWidth: 28, fontStyle: 'bold' },
      1: { cellWidth: 46 },
      2: { cellWidth: 34, fontStyle: 'bold', textColor: BLUE },
      3: { cellWidth: 'auto' },
    },
    head: [['Market', 'Operating Hub', 'Regulatory Alignment', 'Commercial & Logistics Model']],
    body: [
      ['Spain (EU)', 'European Biotech & Compounding Hub', 'EU GMP / ISO', 'Source consolidation, sterile compounding & cold-chain export'],
      ['UAE', 'Abu Dhabi HQ (Est. 2011) & Dubai (2024)', 'MOHAP / DOH / DHA', 'Licensed Importer of Record, direct hospital & clinic supply'],
      ['Qatar', 'Doha Authorized Distribution', 'MOPH Qatar', 'Authorized partner network for longevity & wellness lines'],
      ['Kuwait', 'Kuwait City Clinical Network', 'MOH Kuwait', 'Strategic longevity, dermatology & aesthetic clinic alliances'],
      ['Saudi Arabia', 'Riyadh & Eastern Province', 'SFDA Compliant', 'Institutional market access & regional distributor onboarding'],
    ],
  });

  y = doc.lastAutoTable.finalY + 7;

  // Section 7: Executive Contact & Direct Booking Box
  doc.setFillColor(240, 246, 255);
  doc.setDrawColor(...BLUE);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, y, contentW, 33, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...NAVY);
  doc.text('EXECUTIVE PARTNERSHIP DESK — DIRECT CONTACT', margin + 4, y + 6.5);

  doc.setFontSize(8.2);
  doc.setTextColor(...INK);
  doc.text('Jose Luis Zabala  ·  Managing Partner  ·  Mediluxe Medical Supplies L.L.C.', margin + 4, y + 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...MUTED);
  doc.text('Email: jose@mediluxeme.com   |   UAE: +971 56 417 9256   |   Spain: +34 654 314 490', margin + 4, y + 18.2);
  doc.text('Corporate Profile: atlashealth-services.com/mediluxe   |   Web: www.mediluxegulf.com', margin + 4, y + 23.2);
  doc.setTextColor(...BLUE);
  doc.text('Book Executive Meeting: us.bigin.online/org900319019/bookings/mediluxe', margin + 4, y + 28.5);

  // Regulatory note + running footer on all pages
  const totalPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.2);
    doc.line(margin, pageH - 15, pageW - margin, pageH - 15);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.2);
    doc.setTextColor(...MUTED);
    doc.text(
      'Regulatory Note: Preventative genomic & epigenetic profiling panels are non-diagnostic and designed for wellness & longevity personalization; not intended to diagnose, treat, or cure disease.',
      margin,
      pageH - 11
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.text('Mediluxe Health Solutions (Mediluxe Medical Supplies L.L.C.) · Powered by Atlas Health Services', margin, pageH - 6.5);
    doc.text(`Page ${p} of ${totalPages}`, pageW - margin, pageH - 6.5, { align: 'right' });
  }

  return doc.output('blob');
}
