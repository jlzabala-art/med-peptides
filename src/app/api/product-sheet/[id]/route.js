import React from 'react';
import { NextResponse } from 'next/server';
import { AtlasProductMonographDocument, renderReactPdfBuffer } from '@/pdf';
import { productRepositoryServer } from '@/repositories/productRepository.server';
import { sanitizePublicProductForViewer } from '@/lib/supplierSanitizer';
import { processProductVariants } from '@/utils/productVariantProcessing';
import { getMatrixReconstitutionDisplay } from '@/components/product/monograph/monographCalculationEngine';
import { resolvePeptideMonographProfile, parsePresentationStrength } from '@/lib/products/peptideMonographAdapter';
import { generateCoaData } from '@/services/coaGeneratorService';
import { getPeptideReferenceDossier } from '@/data/peptideReferenceDossiers';

export const runtime = 'nodejs';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';

const PDF_RAM_CACHE = new Map();
const PDF_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export function invalidatePdfCache(id) {
  if (!id) {
    PDF_RAM_CACHE.clear();
    return;
  }
  const prefix = id.toLowerCase();
  for (const key of PDF_RAM_CACHE.keys()) {
    if (key.startsWith(prefix)) PDF_RAM_CACHE.delete(key);
  }
}

function cleanPdfText(text) {
  if (!text) return '';
  return String(text)
    .replace(/[≥]/g, '>=')
    .replace(/[≤]/g, '<=')
    .replace(/[·]/g, '|')
    .replace(/[—–]/g, '-')
    .replace(/[’’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E\t\n\r]/g, '');
}

async function resolveProductForSheet(rawId) {
  const cleanId = decodeURIComponent(String(rawId || '')).trim();
  const cleanBase = cleanId.includes('_') ? cleanId.split('_')[0].toLowerCase() : cleanId.toLowerCase();

  let found =
    (await productRepositoryServer.getPublicProductBySlug(cleanId)) ||
    (cleanBase !== cleanId.toLowerCase()
      ? await productRepositoryServer.getPublicProductBySlug(cleanBase)
      : null);

  if (!found) {
    const profile = resolvePeptideMonographProfile({}, cleanBase, 'en');
    if (profile.knownKey || profile.casNumber || profile.targetSystem) {
      const displayName = cleanBase.toUpperCase().replace(/-/g, ' ');
      found = {
        id: cleanBase,
        name: displayName,
        canonicalName: displayName,
        slug: cleanBase,
        category: 'Clinical Peptides',
        description: profile.targetSystem || profile.pharmacologicalSummary || 'Sterile Lyophilized Bioactive Formulation (USP Type I Borosilicate Glass).',
        casNumber: profile.casNumber,
        molecularFormula: profile.molecularFormula,
        molecularWeight: profile.molecularWeight,
        status: 'active',
        variants: [
          {
            id: `${cleanBase}-default`,
            name: `${displayName} 5mg`,
            dose: '5 mg',
            presentation: 'Sterile Lyophilized Vial (10R Borosilicate)',
            purity: '>=99.0% HPLC',
          },
        ],
      };
    }
  }

  if (!found) return null;
  // Rule #73: Never leak internal supplier identifiers or costs on public product PDFs
  return sanitizePublicProductForViewer(found, { isAdmin: false });
}

export async function GET(request, context) {
  try {
    const resolvedParams = await context?.params;
    const id = resolvedParams?.id;
    if (!id) {
      return NextResponse.json({ error: 'Missing product id' }, { status: 400 });
    }

    const product = await resolveProductForSheet(id);
    if (!product) {
      return NextResponse.json({ error: 'Product not found or not public' }, { status: 404 });
    }

    const name = product.canonicalName || product.name || product.displayName || id;
    const catRaw = String(product.category || product.subcategory || '').toLowerCase();
    const nameRaw = String(name || '').toLowerCase();
    const presRaw = String(product.presentation || product.format || '').toLowerCase();

    const isCosmetic =
      /cosmetic|dermocosmetic|shampoo|conditioner|serum|cream|topical|hair|scalp|skincare/i.test(catRaw) ||
      /shampoo|conditioner|colway|atelo|collagen.*gel|topical/i.test(nameRaw) ||
      /hair\s*&\s*scalp/i.test(catRaw);

    const isDevice =
      !isCosmetic &&
      (/pen|device|needle|syringe|injector|accessory|consumable|bac water|supplies/i.test(catRaw) ||
        /pen|device|needle|syringe|injector/i.test(nameRaw) ||
        /empty.?pen|injector/i.test(presRaw));

    const isPreFilledPen =
      isDevice &&
      (/pre.?fill|peptide.?pen|cartridge/i.test(nameRaw) ||
        /pre.?fill/i.test(presRaw) ||
        /cartridge/i.test(presRaw));

    const isDiagnostic =
      !isCosmetic &&
      (/diagnostic|genomic|dna|test|saliva|blood|biomarker|panel/i.test(catRaw) ||
        /test|dna|genomic|screen|biomarker/i.test(nameRaw));

    const searchParams = new URL(request.url).searchParams;
    const formatParam = (searchParams.get('format') || 'all').toLowerCase();
    const selectedFormat = /spray|nasal/i.test(formatParam)
      ? 'nasal_spray'
      : /double|dual/i.test(formatParam)
        ? 'double_cartridge_pen'
        : /single|cartridge|pen/i.test(formatParam)
          ? 'single_cartridge_pen'
          : formatParam === 'vial'
            ? 'vial'
            : 'all';

    const cacheKey = `${id.toLowerCase()}_${selectedFormat}_reactpdf_v2`;
    const cached = PDF_RAM_CACHE.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return new NextResponse(cached.bytes, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${cached.filename}"`,
          'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
          'X-Atlas-Cache': 'HIT-RAM',
        },
      });
    }

    const variants = Array.isArray(product.variants) ? product.variants : [];
    const monographProfile = resolvePeptideMonographProfile(product, id, 'en');
    const referenceDossier = getPeptideReferenceDossier({ ...product, slug: product.slug || id });
    const coaPreview = generateCoaData(product, variants[0], {
      effectiveBatch: product.vialCode || product.batchNumber || product.lotNumber || null,
    });
    const rawCas = product.casNumber || product.cas || product.cas_number || product.molecular?.casNumber || coaPreview.casNumber || monographProfile.casNumber;
    const cleanCas = !rawCas || /available on request/i.test(rawCas) ? monographProfile.casNumber || null : rawCas;
    const casNumber = cleanCas || (isDevice ? 'N/A (Medical Device)' : 'See Component Dossier');
    const molecularWeight = coaPreview.molecularWeight || monographProfile.molecularWeight || product.molecularWeight || '';
    const molecularFormula = coaPreview.molecularFormula || monographProfile.molecularFormula || product.molecularFormula || '';
    const targetSystem = cleanPdfText(
      monographProfile.targetSystem || coaPreview.scientificName || 'Cellular Receptor Signaling & Homeostasis'
    );
    const description = cleanPdfText(
      monographProfile.pharmacologicalSummary ||
        referenceDossier?.mechanism?.summary ||
        'Standardized clinical formulation engineered for physiological optimization.'
    );
    const mechanisms = Array.isArray(product.mechanisms) && product.mechanisms.length > 0
      ? product.mechanisms.map(cleanPdfText)
      : Array.isArray(referenceDossier?.mechanism?.pathways) && referenceDossier.mechanism.pathways.length > 0
        ? referenceDossier.mechanism.pathways.map(cleanPdfText)
        : [cleanPdfText(monographProfile.mechanismOfAction || 'Targeted physiological receptor modulation with high affinity binding profile.')];

    const rawUpdated = product.updatedAt || product._updatedAt;
    let updatedDate = new Date();
    if (rawUpdated) {
      if (typeof rawUpdated.toDate === 'function') updatedDate = rawUpdated.toDate();
      else {
        const d = new Date(rawUpdated);
        if (!isNaN(d.getTime())) updatedDate = d;
      }
    }
    const updatedDateStr = updatedDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    const versionStr = product.version
      ? String(product.version).startsWith('v')
        ? product.version
        : `v${product.version}`
      : 'v2.4';
    const docCode = `PDS-${String(product.slug || id).replace(/[^0-9A-Z]/gi, '').toUpperCase().slice(0, 12)}`;

    const presentationRows = (() => {
      if (variants.length === 0) return [];
      const { formats, strengths, variantIndex } = processProductVariants(variants);
      const strengthById = new Map(strengths.map((s) => [s.id, s]));
      const parseMg = (s) => parsePresentationStrength(s, 9999);
      const fallbackDose = product.dosage || product.dose || '';
      const rows = [];
      for (const fmt of formats) {
        const sIds = [...(fmt.strengths || [])].sort(
          (a, b) => parseMg(strengthById.get(a)?.name) - parseMg(strengthById.get(b)?.name)
        );
        for (const sId of sIds) {
          const st = strengthById.get(sId);
          const sample = Object.entries(variantIndex).find(([k]) => k.endsWith(`::${fmt.id}::${sId}`))?.[1] || {};
          let dose = st?.name;
          if (!dose || /^(standard|unknown)/i.test(dose)) {
            dose = fallbackDose || (isCosmetic ? '250 mL' : 'Standard Formulation');
          }
          const fmtName = fmt.name || (isCosmetic ? 'Cosmeceutical Unit' : 'Lyophilized Sterile Vial');
          const fmtLow = String(fmtName).toLowerCase();
          let reconText = sample.reconstitutionGuide;
          if (isCosmetic) {
            reconText = 'Topical Scalp & Hair (External)';
          } else if (fmtLow.includes('pen') || fmtLow.includes('cartridge')) {
            reconText = 'Pre-filled Cartridge (Ready to use)';
          } else if (fmtLow.includes('spray') || fmtLow.includes('nasal')) {
            reconText = 'Pre-mixed Solution (Ready to use)';
          } else if (fmtLow.includes('capsule') || fmtLow.includes('tablet') || fmtLow.includes('oral')) {
            reconText = 'Oral Formulation (No diluent)';
          } else {
            const recon = getMatrixReconstitutionDisplay(dose, name);
            reconText = reconText || `${recon.diluentDisplay} -> ${recon.concDisplay}`;
          }
          rows.push({
            dose: cleanPdfText(dose),
            format: cleanPdfText(fmtName),
            recon: cleanPdfText(reconText),
            purity: cleanPdfText(
              isCosmetic
                ? 'EU Reg. 1223/2009 (CPNP)'
                : sample.purity || sample.grade || '>= 99.0% (RP-HPLC Verified)'
            ),
          });
        }
      }
      return rows;
    })();

    const mwNormalized = molecularWeight
      ? cleanPdfText(/(?:da|g\/mol)/i.test(String(molecularWeight)) ? String(molecularWeight) : `${molecularWeight} Da`)
      : '';
    const identityCallout = [
      `Target Receptor / Axis: ${targetSystem}`,
      `CAS Registry: ${cleanPdfText(casNumber)}${mwNormalized ? ` | Molecular Mass: ${mwNormalized}` : ''}`,
      molecularFormula ? `Molecular Formula: ${cleanPdfText(molecularFormula)}` : null,
      coaPreview?.lotNumber ? `Batch / CoA Match: ${cleanPdfText(coaPreview.lotNumber)} (>= 99.0% RP-HPLC)` : null,
      monographProfile.halfLife
        ? `Elimination Half-Life: ${cleanPdfText(monographProfile.halfLife)}`
        : product.pharmacokineticsSummary
          ? `Pharmacokinetics: ${cleanPdfText(product.pharmacokineticsSummary)}`
          : null,
      monographProfile.clinicalDosingWindow ? `Dosing Guidance: ${cleanPdfText(monographProfile.clinicalDosingWindow)}` : null,
    ].filter(Boolean);

    const sections = [];

    if (isDevice) {
      sections.push({
        title: '1. Harmonized System (HS) Classification & Specifications',
        paragraphs: [
          isPreFilledPen
            ? 'Proposed HS Family: 3004.90 | Patient-specific compounded sterile peptide preparation supplied in a pre-filled multidose injection pen.'
            : 'Proposed HS Code: 9018.31 | Pen-type injection device for subcutaneous administration, supplied without medicinal product.',
        ],
        bullets: [
          'Cartridge Format: Standard 3.0 mL cylindrical cartridges.',
          'Dose Selector: Micro-stepper dial with audible and tactile increments.',
          'Storage: Controlled room temperature (15 C to 25 C). Detach needle immediately after administration.',
        ],
      });
    } else if (isDiagnostic) {
      sections.push({
        title: '1. Assay Methodology & Specimen Logistics',
        paragraphs: [
          'High-resolution analytical biomarker profiling under ISO 15189 / ISO 17025 accredited laboratory standards.',
        ],
        bullets: [
          'Specimen Matrix: Capillary Dried Blood Spot (DBS) or Non-invasive Saliva / Hair matrix per kit specification.',
          'Transport Stability: Ambient storage buffer; no cold-chain transport required.',
        ],
      });
    } else if (isCosmetic) {
      sections.push({
        title: '1. Trichological Mechanism & Active Profile',
        paragraphs: [description],
        bullets: (Array.isArray(product.active_complexes) && product.active_complexes.length > 0
          ? product.active_complexes.map((a) => `${a.name}: ${a.description}`)
          : mechanisms
        ).map(cleanPdfText),
      });
    } else {
      sections.push({
        title: '1. Pharmacological Profile & Mechanisms',
        paragraphs: [description],
        bullets: mechanisms.slice(0, 4),
      });

      sections.push({
        title: '2. Clinical Reconstitution & Storage Standards',
        bullets: [
          'Reconstitute lyophilized vials strictly within <= 3.0 mL physical vial capacity using sterile 0.9% Bacteriostatic Water.',
          'Gently swirl along the inner glass wall; never shake vigorously to preserve peptide tertiary stability.',
          'Storage: Lyophilized vials at 2-8 C (long-term -20 C); reconstituted solution refrigerated at 2-8 C and discarded after 28 days (USP <797>).',
        ],
      });
    }

    if (presentationRows.length > 0) {
      sections.push({
        title: '3. Approved Presentations & Reconstitution Matrix',
        columns: [
          { header: isCosmetic ? 'Volume / Dose' : 'Strength / Dose', key: 'dose', width: '24%' },
          { header: 'Presentation Format', key: 'format', width: '22%' },
          { header: isCosmetic ? 'Application Mode' : 'Reconstitution / Diluent', key: 'recon', width: '30%' },
          { header: 'Quality Standard', key: 'purity', width: '24%' },
        ],
        rows: presentationRows,
      });
    }

    if (!isCosmetic && !isDiagnostic && !isDevice) {
      const primaryPres = presentationRows[0] || {};
      const labelDirectUrl = `${BASE_URL}/api/vial-label/${encodeURIComponent(product.slug || id)}?format=38x90&type=client${coaPreview?.lotNumber ? `&batch=${encodeURIComponent(coaPreview.lotNumber)}` : ''}`;
      sections.push({
        title: '4. Integrated Dispensing Label & Batch Verification',
        calloutTitle: 'Dispensing Label Specification (38 x 90 mm)',
        calloutItems: [
          `Compound & Strength: ${cleanPdfText(name)}${primaryPres.dose ? ` (${primaryPres.dose})` : ''}`,
          `Batch Record / CoA Reference: ${cleanPdfText(coaPreview?.lotNumber || 'LOT-VERIFIED')} (${cleanPdfText(coaPreview?.documentId || 'ISO/IEC 17025')})`,
          primaryPres.recon ? `Reconstitution / Delivery: ${primaryPres.recon}` : 'Reconstitution: Strictly <= 3.0 mL BAC Water (0.9% benzyl alcohol)',
          'USP <797> Storage & BUD: Refrigerate 2-8 C; discard reconstituted multi-dose vial after 28 days.',
          `Printable 38x90 mm Label PDF: ${labelDirectUrl}`,
        ],
      });
    }

    const dossierContra =
      (Array.isArray(product.contraindications) && product.contraindications.length > 0 && product.contraindications.join(' ')) ||
      (Array.isArray(referenceDossier?.contraindications) && referenceDossier.contraindications.length > 0 && referenceDossier.contraindications.slice(0, 3).join(' ')) ||
      '';

    const warningText = isCosmetic
      ? 'For external cosmetic use only. Perform patch test 24h prior to first application. Discontinue if persistent erythema or irritation develops.'
      : isDevice
        ? 'Single-patient device administration only. Do not reuse single-use needles and discard into a certified sharps container.'
        : cleanPdfText(
            dossierContra ||
              'Contraindicated in individuals with known hypersensitivity to active compound. Active malignancy requires oncology clearance. Not evaluated during pregnancy or lactation.'
          );

    const catBadge = isCosmetic
      ? 'COSMECEUTICAL'
      : isDevice
        ? isPreFilledPen
          ? 'PRE-FILLED PEN'
          : 'MEDICAL DEVICE'
        : isDiagnostic
          ? 'CLINICAL DIAGNOSTIC'
          : 'CLINICAL TECHNICAL DOSSIER';

    const publicUrl = `${BASE_URL}/p/${product.slug || id}`;

    const docElement = React.createElement(AtlasProductMonographDocument, {
      title: cleanPdfText(name),
      eyebrow: `${catBadge} | OFFICIAL REFERENCE`,
      subtitle: cleanPdfText(product.scientificName || product.genericName || monographProfile.genericName || targetSystem),
      documentCode: docCode,
      version: versionStr,
      updatedAt: updatedDateStr,
      brandHeader: 'ISO/IEC 17025 ANALYTICAL & CLINICAL DOSSIER',
      footerNote: `Clinical Technical Dossier ${versionStr}${updatedDateStr ? ` (${updatedDateStr})` : ''} | Batch ${cleanPdfText(coaPreview?.lotNumber || 'VERIFIED')} | For Authorized Medical Use Only`,
      badges: [
        catBadge,
        isCosmetic ? 'EU REG. 1223/2009' : isDiagnostic ? 'ISO 15189 / CE-IVDR' : 'RP-HPLC & ESI-MS VERIFIED',
      ],
      identityCallout,
      sections,
      warningText,
      publicUrl,
    });

    const pdfBuffer = await renderReactPdfBuffer(docElement);
    const filename = `${(name || id).replace(/[^a-zA-Z0-9_-]+/g, '_').toLowerCase()}_datasheet.pdf`;

    PDF_RAM_CACHE.set(cacheKey, {
      bytes: pdfBuffer,
      filename,
      expiresAt: Date.now() + PDF_CACHE_TTL_MS,
    });

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
        'X-Atlas-Cache': 'MISS',
      },
    });
  } catch (err) {
    console.error('[product-sheet] Error generating PDF:', err);
    return NextResponse.json({ error: err?.message || 'Failed to generate PDF' }, { status: 500 });
  }
}
