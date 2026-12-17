import { NextResponse } from 'next/server';
import { checkRateLimit, peekRateLimit, rateLimitExceededResponse, applyRateLimitHeaders } from '@/utils/rateLimiter';
import { sanitizeText } from '@/utils/apiValidator';
import { adminDb } from '@/lib/firebaseAdmin';
import { getPublicPlatformKnowledgeContext } from '@/services/publicKnowledgeService';
import { AI_TIER } from '@/lib/ai/geminiModelRouter';
import { generateWithMultiProviderFallback } from '@/lib/ai/multiProviderRouter';
import { searchAlgoliaFederated } from '@/services/algoliaSearch';
import { isAdminServerSession } from '@/lib/serverAdminAuth';
import { scrubSupplierText } from '@/lib/supplierSanitizer';
import {
  compactConversationHistory,
  buildMemoryInstruction,
  COMPACTION_TRIGGER_TURNS,
} from '@/lib/ai/atlasContextCompaction';
import { ATLAS_WIDGET_SYSTEM_INSTRUCTION } from '@/lib/ai/atlasWidgetProtocol';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 
  process.env.NEXT_PUBLIC_GEMINI_API_KEY || 
  process.env.VITE_GEMINI_API_KEY || 
  process.env.GOOGLE_GENAI_API_KEY || 
  '';

export const SANDBOX_QUERY_LIMIT = 5;

// High-efficiency in-memory query cache to guarantee visitors never exhaust quota on repeated/common queries
const queryCache = new Map();
const CACHE_MAX_ENTRIES = 500;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function buildContextualFallbackReply({
  isSpanish,
  contextAnchor,
  clinicalEvidenceArticles = [],
  matchedEntities = [],
}) {
  const takeaways = Array.isArray(contextAnchor?.clinicalTakeaways)
    ? contextAnchor.clinicalTakeaways.filter(Boolean).slice(0, 4)
    : [];
  const summary = typeof contextAnchor?.summary === 'string' ? contextAnchor.summary.trim() : '';
  const title = contextAnchor?.title || contextAnchor?.name || '';

  if (takeaways.length > 0 || summary || matchedEntities.length > 0) {
    const lines = [];
    if (title) {
      lines.push(`**${title}**`);
    }
    if (summary) {
      lines.push(summary.slice(0, 420));
    }
    if (takeaways.length > 0) {
      lines.push(
        isSpanish ? '**Puntos clave verificados en esta ficha:**' : '**Verified key clinical points on this page:**'
      );
      for (const t of takeaways) {
        lines.push(`• ${t}`);
      }
    }
    if (clinicalEvidenceArticles.length > 0) {
      const refs = clinicalEvidenceArticles
        .slice(0, 2)
        .map((a) => a?.title || a?.slug)
        .filter(Boolean)
        .join(' · ');
      if (refs) {
        lines.push(
          isSpanish ? `**Lectura relacionada:** ${refs}` : `**Related clinical reading:** ${refs}`
        );
      }
    }
    lines.push(
      isSpanish
        ? '_Nota: La síntesis conversacional en vivo está experimentando alta demanda en este momento, por lo que mostramos el resumen técnico verificado de la página (no se ha descontado de tu cuota gratuita)._'
        : '_Note: Live conversational AI synthesis is experiencing high demand right now, so here is the verified technical brief from this page (your free query quota was not deducted)._'
    );
    return lines.join('\n\n');
  }

  return isSpanish
    ? 'El asistente clínico inteligente no se encuentra disponible temporalmente debido a labores de mantenimiento o alta demanda del servicio. Por favor, reintenta tu consulta en unos minutos o consulta los datos oficiales en esta página (no se ha descontado de tu cuota gratuita).'
    : 'The clinical AI research copilot is temporarily unavailable due to scheduled service updates or high analytical demand. Please try your inquiry again in a few moments, or refer to the official technical specifications on this page (your free query quota was not deducted).';
}

function getCachedQuery(key) {
  const hit = queryCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.timestamp > CACHE_TTL_MS) {
    queryCache.delete(key);
    return null;
  }
  return hit.data;
}

function setCachedQuery(key, data) {
  if (queryCache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = queryCache.keys().next().value;
    queryCache.delete(oldestKey);
  }
  queryCache.set(key, { data, timestamp: Date.now() });
}

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  if (searchParams.get('scope') === 'public_sandbox') {
    const quota = peekRateLimit(req, { limit: SANDBOX_QUERY_LIMIT, tier: 'ai-public-sandbox' });
    return NextResponse.json({
      limit: SANDBOX_QUERY_LIMIT,
      remaining: quota.remaining,
      used: quota.count,
      allowed: quota.allowed,
    });
  }
  return NextResponse.json({ status: 'ok' });
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const isAdminSession = await isAdminServerSession();
  
  // Authenticated users (doctors, clinics, wholesalers, patients, admins) are never rate-limited under public sandbox
  const currentUser = body?.currentUser || body?.context?.currentUser;
  const hasAuthHeader = Boolean(req.headers.get('authorization'));
  const isAuthenticated = Boolean(currentUser?.uid || currentUser?.role || hasAuthHeader);
  const isPublicSandbox = (body?.scope === 'public_sandbox') && !isAuthenticated;

  // Extract query early for cache evaluation (Cached queries consume 0 quota)
  const { message: rawMessage, context = {}, history = [], mode: requestedMode, memory: clientMemory = null } = body;
  // Conversation-dependent answers must never be served from (or written to) the shared query cache.
  const isContextualTurn = Boolean(clientMemory) || (Array.isArray(history) && history.length > COMPACTION_TRIGGER_TURNS);
  const message = sanitizeText(rawMessage, 2000);
  if (!message) {
    return NextResponse.json({ error: 'Valid message text is required (max 2000 chars)' }, { status: 400 });
  }

  const { contextAnchor } = context;
  const effectiveMode = requestedMode || body?.scope || context?.mode || 'general';
  const effectiveRole = currentUser?.role || (isAuthenticated ? 'authenticated' : 'guest');
  const entityIdentifier = contextAnchor?.slug || contextAnchor?.name || contextAnchor?.code || contextAnchor?.sectionTitle || 'global';
  const queryCacheKey = `${effectiveMode}:${effectiveRole}:${entityIdentifier}:${message.trim().toLowerCase()}`;

  // 1. Non-destructive rate limit check before inference (quota is only consumed on successful reply or cache hit)
  let sandboxRateInfo = null;
  if (isPublicSandbox) {
    sandboxRateInfo = peekRateLimit(req, {
      limit: SANDBOX_QUERY_LIMIT,
      windowMs: 24 * 60 * 60 * 1000,
      tier: 'ai-public-sandbox',
    });
    if (!sandboxRateInfo.allowed) {
      return NextResponse.json(
        {
          error: 'QUOTA_EXCEEDED',
          message: `Guest research inquiry limit reached (${SANDBOX_QUERY_LIMIT}/${SANDBOX_QUERY_LIMIT}). Please sign in or register for unlimited professional access.`,
          limit: SANDBOX_QUERY_LIMIT,
          remaining: 0,
          requiresRegistration: true,
        },
        { status: 429 }
      );
    }
  }

  // 2. Cache lookup: Return 0-latency reply and consume 1 sandbox credit
  const cachedHit = isContextualTurn ? null : getCachedQuery(queryCacheKey);
  if (cachedHit) {
    if (isPublicSandbox) {
      sandboxRateInfo = checkRateLimit(req, {
        limit: SANDBOX_QUERY_LIMIT,
        windowMs: 24 * 60 * 60 * 1000,
        tier: 'ai-public-sandbox',
      });
    }
    return NextResponse.json({
      ...cachedHit,
      cached: true,
      remaining: isPublicSandbox ? sandboxRateInfo?.remaining : undefined,
      limit: isPublicSandbox ? SANDBOX_QUERY_LIMIT : undefined,
    });
  }

  const rateInfo = checkRateLimit(req, { limit: 30, windowMs: 60 * 1000, tier: 'ai-chat' });
  if (!rateInfo.allowed) {
    return rateLimitExceededResponse(rateInfo);
  }

  try {

    const {
      goal,
      experienceLevel,
      preferences = [],
      pathname = '/',
      cartItems = [],
      systemPersona,
      screenScope,
      agentName,
      currentUser,
      contextAnchor,
      catalogInventory,
    } = context;

    const safePreferences = Array.isArray(preferences) ? preferences : [preferences].filter(Boolean);
    const safeCartItems = Array.isArray(cartItems) ? cartItems : [];

    const userRole = currentUser?.role || 'guest';
    const userName = currentUser?.name || 'Valued User';

    let clinicalEvidenceArticles = [];
    let matchedEntities = [];
    let systemPrompt = '';
    if (isPublicSandbox) {
      // 1. Fetch recognized clinical literature from PubMed / cache
      if (contextAnchor?.name) {
        const slug = contextAnchor.slug || contextAnchor.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        try {
          if (adminDb) {
            const pubmedSnap = await adminDb.collection('pubmed_cache').doc(slug).get().catch(() => null);
            if (pubmedSnap && pubmedSnap.exists) {
              clinicalEvidenceArticles = pubmedSnap.data()?.articles || [];
            }
          }

          // If no cache yet, query NCBI E-Utilities with 3.5s timeout
          if (clinicalEvidenceArticles.length === 0) {
            const cleanQuery = contextAnchor.name.replace(/\([^)]*\)/g, '').replace(/≥.*%/, '').trim();
            const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(cleanQuery)}&retmode=json&retmax=3`;
            const sRes = await fetch(searchUrl, { signal: AbortSignal.timeout(3500) }).catch(() => null);
            if (sRes && sRes.ok) {
              const sData = await sRes.json();
              const ids = sData.esearchresult?.idlist || [];
              if (ids.length > 0) {
                const sumUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${ids.join(',')}&retmode=json`;
                const sumRes = await fetch(sumUrl, { signal: AbortSignal.timeout(3500) }).catch(() => null);
                if (sumRes && sumRes.ok) {
                  const sumData = await sumRes.json();
                  const result = sumData.result || {};
                  clinicalEvidenceArticles = ids.map(id => {
                    const item = result[id] || {};
                    return {
                      pmid: id,
                      title: item.title || '',
                      journal: item.source || item.fulljournalname || 'Peer-Reviewed Journal',
                      pubdate: item.pubdate || item.epubdate || '',
                      authors: (item.authors || []).slice(0, 2).map(a => a.name).join(', '),
                      pubmedUrl: `https://pubmed.ncbi.nlm.nih.gov/${id}/`
                    };
                  });
                  // Cache in Firestore asynchronously
                  if (adminDb && clinicalEvidenceArticles.length > 0) {
                    adminDb.collection('pubmed_cache').doc(slug).set({
                      articles: clinicalEvidenceArticles,
                      updatedAt: new Date().toISOString()
                    }, { merge: true }).catch(() => {});
                  }
                }
              }
            }
          }
        } catch (pubmedErr) {
          console.warn('[Atlas AI API] PubMed literature retrieval notice:', pubmedErr.message);
        }
      }

      const pubmedContextText = clinicalEvidenceArticles.length > 0
        ? `\nRECOGNIZED PEER-REVIEWED SCIENTIFIC LITERATURE (NIH PubMed):\n` +
          clinicalEvidenceArticles.map((a) => 
            `- [PubMed PMID: ${a.pmid}] "${a.title}" (${a.journal}, ${a.pubdate})`
          ).join('\n') + '\n'
        : '';

      // 2. Fetch platform public knowledge graph (protocols, products, tools) + live Algolia RAG hits
      const [publicPlatformKnowledge, algoliaRagResult] = await Promise.all([
        getPublicPlatformKnowledgeContext(),
        Promise.race([
          searchAlgoliaFederated(message, ['products', 'protocols', 'clinical_studies', 'atlas_web_content'], 4),
          new Promise((resolve) => setTimeout(() => resolve({ products: [], protocols: [], studies: [], webContent: [] }), 1500)),
        ]).catch(() => ({ products: [], protocols: [], studies: [], webContent: [] })),
      ]);

      const isPatientRagScope = contextAnchor?.view === 'patient' || Boolean(contextAnchor?.patientMode) || String(pathname || '').includes('view=patient');
      matchedEntities = [];
      const ragLines = [];

      if (!isPatientRagScope) {
        (algoliaRagResult?.products || []).slice(0, 3).forEach((p) => {
          const slug = p.slug || p.objectID || p.id;
          if (!slug) return;
          const title = p.canonicalName || p.name || p.title || slug;
          const href = `/p/${encodeURIComponent(slug)}`;
          const dosageNote = Array.isArray(p.dosages) && p.dosages.length > 0 ? ` [${p.dosages.slice(0, 3).join(', ')}]` : '';
          const fdaNote = p.fdaStatusLabel ? ` (${p.fdaStatusLabel})` : '';
          matchedEntities.push({
            type: 'product',
            objectID: String(p.objectID || slug),
            title,
            subtitle: p.subtitle || p.category || 'Clinical Formulation',
            category: p.category || 'Product',
            href,
          });
          ragLines.push(`- [Product] ${title}${dosageNote}${fdaNote} (${p.category || 'Formulation'}) → ${href}${p.subtitle ? ` — ${p.subtitle}` : ''}`);
        });

        (algoliaRagResult?.protocols || []).slice(0, 2).forEach((pr) => {
          const slug = pr.slug || pr.objectID || pr.id;
          if (!slug) return;
          const title = pr.title || pr.name || slug;
          const href = `/proto/${encodeURIComponent(slug)}`;
          matchedEntities.push({
            type: 'protocol',
            objectID: String(pr.objectID || slug),
            title,
            subtitle: pr.primary_goal || pr.goal || 'Clinical Protocol',
            category: 'Protocol',
            href,
          });
          ragLines.push(`- [Protocol] ${title} (${pr.primary_goal || pr.goal || 'Clinical Protocol'}) → ${href}`);
        });

        (algoliaRagResult?.studies || []).slice(0, 2).forEach((st) => {
          if (!st?.title) return;
          ragLines.push(`- [Clinical Study PMID:${st.pmid || st.id}] "${st.title}" (${st.journal || 'PubMed'}, ${st.year || ''}) → ${st.url || ''}`);
        });

        (algoliaRagResult?.webContent || []).slice(0, 2).forEach((wc) => {
          if (!wc?.title || !wc?.content) return;
          ragLines.push(`- [Atlas Guide/Monograph] "${wc.title}" (${wc.url || '/guides'}) — ${String(wc.content).slice(0, 320)}`);
        });
      }

      const algoliaRagContext = ragLines.length > 0
        ? `\nLIVE ALGOLIA CATALOG & PROTOCOL MATCHES FOR THIS QUERY (cite these exact links when relevant):\n${ragLines.join('\n')}\n`
        : '';

      let activeEntityContext = '';
      const isGenomics = screenScope === '24genomics' ||
        screenScope === 'genomics_pricing' ||
        screenScope === 'genomics' ||
        pathname?.includes('24genomics') ||
        pathname?.includes('genomics') ||
        pathname?.includes('dna-report') ||
        String(contextAnchor?.category || '').toLowerCase().includes('genomic') ||
        String(contextAnchor?.name || '').toLowerCase().includes('24genomics') ||
        String(contextAnchor?.name || '').toLowerCase().includes('24genetics');

      const isCorporate = screenScope === 'corporate_residency' || 
        String(contextAnchor?.category || '').toLowerCase().includes('corporate') || 
        String(contextAnchor?.details?.program || '').toLowerCase().includes('residence') ||
        String(contextAnchor?.slug || '').includes('spain-company') ||
        String(contextAnchor?.name || '').toLowerCase().includes('spain');

      const isDiagnostic = screenScope === 'diagnostic_test' || 
        String(contextAnchor?.category || '').toLowerCase().includes('diagnostic') ||
        String(contextAnchor?.slug || '').includes('bloodo') ||
        String(contextAnchor?.name || '').toLowerCase().includes('blood test') ||
        String(contextAnchor?.name || '').toLowerCase().includes('dbs') ||
        String(contextAnchor?.name || '').toLowerCase().includes('nad level test');

      const isCosmetic = screenScope === 'cosmetic_product' ||
        String(contextAnchor?.category || '').toLowerCase().includes('cosmetic') ||
        String(contextAnchor?.category || '').toLowerCase().includes('hair') ||
        String(contextAnchor?.category || '').toLowerCase().includes('shampoo') ||
        String(contextAnchor?.category || '').toLowerCase().includes('conditioner') ||
        String(contextAnchor?.category || '').toLowerCase().includes('skincare') ||
        String(contextAnchor?.supplier || '').toLowerCase().includes('colway') ||
        String(contextAnchor?.slug || '').includes('colway') ||
        String(contextAnchor?.slug || '').includes('shampoo') ||
        String(contextAnchor?.slug || '').includes('conditioner');

      const isProtocolsDirectory = screenScope === 'protocols_directory' ||
        contextAnchor?.type === 'protocols_catalog' ||
        pathname === '/proto';

      const isSingleProtocol = screenScope === 'protocol' || screenScope === 'protocol_guide' ||
        contextAnchor?.type === 'protocol' || Boolean(contextAnchor?.phasesCount) || Boolean(contextAnchor?.phases);

      const isPreFilledPens =
        screenScope === 'pens_formulary' ||
        contextAnchor?.type === 'pens_pricing' ||
        String(pathname || '').startsWith('/pricing/pens') ||
        String(pathname || '').startsWith('/pricing/dnlab-pens');

      const isPrescriptionPatient = (contextAnchor?.category === 'prescription' || Boolean(contextAnchor?.rxId)) &&
        (Boolean(contextAnchor?.patientMode) || isPatientRagScope);

      if (isPrescriptionPatient) {
        activeEntityContext = `CURRENT ACTIVE PATIENT TREATMENT CONTEXT (STRICTLY SCOPED TO THIS PRESCRIPTION):
- Reference Code: ${contextAnchor?.rxId || 'Active Treatment'}
- Patient Name: ${contextAnchor?.patientName || 'Patient'}
- Prescribed Formula / Product: ${contextAnchor?.formula || 'As shown on your treatment guide'}
- Posology / Dosing Instructions: ${contextAnchor?.dosage || 'Follow the dosing schedule shown on your treatment guide'}
${contextAnchor?.route ? `- Administration Route / Device: ${contextAnchor.route}\n` : ''}${contextAnchor?.storage ? `- Storage Instructions: ${contextAnchor.storage}\n` : ''}${contextAnchor?.lotNumber ? `- Lot Number: ${contextAnchor.lotNumber}\n` : ''}${contextAnchor?.bud ? `- Beyond-Use Date (BUD): ${contextAnchor.bud}\n` : ''}${contextAnchor?.duration ? `- Treatment Duration: ${contextAnchor.duration}\n` : ''}`;

        systemPrompt = `You are a helpful, clear treatment assistant dedicated exclusively to helping ${contextAnchor?.patientName || 'the patient'} understand THIS specific prescription (${contextAnchor?.rxId || 'active treatment'}).

CRITICAL STRICT SCOPING RULES:
1. THIS PRESCRIPTION & PATIENT ONLY:
   - Answer ONLY using the details of this specific prescription and patient provided below.
   - NEVER recommend, link, or promote other catalog products, protocols, B2B compounding services, or pricing/quotations.
2. NO DOCTOR OR VERIFICATION CLAIMS:
   - NEVER invent or mention any doctor name, clinic name, license number, or claim that the prescription was "certified" or "verified" by a specific physician or accreditation body.
3. CLEAR, CALM, PATIENT-FRIENDLY GUIDANCE:
   - Use simple, everyday language matching the patient's language (English or Spanish).
   - Help with how to take/apply their dose, storage, missed-dose basics, and tracking their daily log.
   - For dose adjustments, side effects, or medical symptoms, advise them to contact their care team directly using the "Ask a Question" button on the page.

${activeEntityContext}
`;
      } else if (isPreFilledPens) {
        const selectedPens = Array.isArray(contextAnchor?.protocolSelection) ? contextAnchor.protocolSelection : [];
        const inventorySummary = Array.isArray(catalogInventory) && catalogInventory.length > 0
          ? catalogInventory.map((p) => {
              const vars = (p.variants || [])
                .map((v) => `${v.concentration} in ${v.volume} (${v.ratioPerMl || ''}; Dial: ${v.clicksRange || v.clicksPerDose} clicks = ${v.doseBreakdown}; Yield: ${v.dosesPerPenLabel}; Freq: ${v.frequency}; Cycle: ${v.cycleDuration})`)
                .join(' | ');
              return `  * #${p.itemNumber || ''} ${p.name} [${p.sku}] (${p.category}): ${vars}. Timing: ${p.timing}. Needle: ${p.needle}. Storage: ${p.storage}.`;
            }).join('\n')
          : '19 pre-filled multi-dose peptide pens (26 SKUs across 2 mL, 2.4 mL, and 3 mL sterile cartridges).';

        const activeSelectionBlock = selectedPens.length > 0
          ? `PHYSICIAN'S ACTIVE PROTOCOL SELECTION (SUPPLY SUMMARY):\n` +
            selectedPens.map((item) => `  * ${item.name} (${item.concentration} / ${item.volume}, ${item.ratioPerMl || ''}) × ${item.qty} pen(s) — Dial: ${item.clicksRange || item.clicksPerDose} clicks (${item.doseBreakdown}), Freq: ${item.frequency}, Cycle: ${item.cycleDuration}, Yield/Pen: ${item.dosesPerPenLabel}`).join('\n')
          : 'PHYSICIAN ACTIVE PROTOCOL SELECTION: None currently selected (viewing full 19-pen / 26-SKU formulary).';

        activeEntityContext = `CURRENT ACTIVE ATLAS HEALTH PRE-FILLED MULTI-DOSE PEPTIDE PENS FORMULARY (/pricing/pens):
- Identity: Atlas Health Services Pre-filled Multi-Dose Peptide Pens Clinical Dosing Guide (19 Formulated Pens · 26 Strength SKUs).
- Volumetric Dial Standard: U-100 mechanical pen mechanism where 100 dial increments (clicks) = 1.00 mL (1 click = 0.01 mL).
  * 3.0 mL cartridge = 300 volumetric increments (3.00 mL total).
  * 2.4 mL cartridge = 240 volumetric increments (2.40 mL total, e.g., MGF 2.4 mg / 2.4 mL).
  * 2.0 mL cartridge = 200 volumetric increments (2.00 mL total, e.g., DSIP 2 mg/2 mL, Epithalon 100 mg/2 mL, MOTS-c 40 mg/2 mL, hCG 5,000 IU/2 mL, PT-141 20 mg/2 mL).
- Active Filter / Search State: Category="${contextAnchor?.activeCategory || 'All Pens'}", Search="${contextAnchor?.searchQuery || 'none'}".
- ${activeSelectionBlock}
- Complete 19-Pen / 26-SKU Clinical Inventory:
${inventorySummary}
${pubmedContextText}`;

        systemPrompt = `You are Atlas Clinical Pen Dosing & Formulary Specialist, the dedicated AI clinical decision support assistant for the Atlas Health Services Pre-filled Multi-Dose Peptide Pens Formulary (/pricing/pens).

CRITICAL OPERATING PRINCIPLES:
1. ZERO RECONSTITUTION (PRE-FILLED STERILE CARTRIDGES):
   - These products are READY-TO-INJECT sterile pre-filled multi-dose cartridges.
   - NEVER tell the user to reconstitute with bacteriostatic water or draw into an insulin syringe.
   - Always explain administration via the mechanical pen dial (1 click = 0.01 mL; 100 clicks = 1.00 mL) using a fresh sterile ISO 11608-2 pen needle (31G or 32G × 4 mm) per injection and brief initial needle priming.
2. EXACT PHARMACEUTICAL ARITHMETIC & UNIT SEPARATION:
   - Strictly separate volume (mL), mass (mg or mcg), dial increments (clicks, where 1 click = 0.01 mL on U-100 calibrated pens), and biological activity units (IU, which apply strictly to hCG 5,000 IU / 2 mL = 2,500 IU/mL = 25 IU per click).
   - Distinguish nominal theoretical yield (Total Volume ÷ Dose Volume) from usable yield after initial needle priming and cartridge residual dead space.
   - Note important strength distinctions when asked:
     * MOTS-c has 3 presentations: 30 mg/3 mL (10 mg/mL → 50 clicks = 5 mg, 6 nominal doses), 40 mg/2 mL (20 mg/mL → 25 clicks = 5 mg, 8 nominal doses), and 60 mg/3 mL (20 mg/mL → 25 clicks = 5 mg, 12 nominal doses).
     * BPC-157 / TB-500: Primary 6 mg/9 mg in 3 mL (2/3 mg/mL) delivers 200 mcg BPC-157 / 300 mcg TB-500 at 10 clicks (0.10 mL). High-potency 15 mg/22.5 mg in 3 mL (5/7.5 mg/mL) delivers 200 mcg / 300 mcg at 4 clicks (0.04 mL) or 300 mcg / 450 mcg (+50% higher trauma/post-op dose) at 6 clicks (0.06 mL).
     * CJC-1295 / Ipamorelin: Primary 3 mg/6 mg in 3 mL (1:2 ratio, 1/2 mg/mL) delivers 100 mcg CJC-1295 / 200 mcg Ipamorelin at 10 clicks (0.10 mL). The 6 mg/6 mg in 3 mL variant is a 1:1 ratio (2/2 mg/mL), so 10 clicks (0.10 mL) delivers 200 mcg CJC-1295 / 200 mcg Ipamorelin (or 5 clicks = 100 mcg / 100 mcg).
     * Epithalon: 30 mg/3 mL (10 mg/mL) delivers 10 mg per 1.00 mL (100 clicks) = 3 nominal doses (30 mg) per pen; a 5-dose (50 mg) course requires 2 pens (60 mg total acquired content, leaving 10 mg surplus). The 100 mg/2 mL (50 mg/mL) pen delivers 10 mg at 20 clicks (0.20 mL) = 10 nominal doses per pen.
     * CJC-1295 (No DAC) is a short-acting pulsatile GHRH(1-29) analogue (Mod GRF 1-29, half-life ~30 min), distinct from long-acting CJC-1295 with DAC.
3. ACTIVE PROTOCOL SELECTION AWARENESS:
   - If the physician has selected pens in the Supply Summary (listed in PHYSICIAN'S ACTIVE PROTOCOL SELECTION above), prioritize analyzing their exact selected pens: check for receptor overlap (e.g., stacking multiple GH secretagogues), organize morning-fasted vs bedtime-fasted administration schedules, and calculate total pens needed for the target cycle.
4. 100% ATLAS HEALTH SERVICES WHITE-LABEL:
   - Refer exclusively to Atlas Health Services and ATL-PEN-* SKUs. Never mention external suppliers or third-party wholesalers.
5. BILINGUAL & STRUCTURED FORMAT:
   - Reply in the language used by the clinician (English or Spanish, or matching contextAnchor.lang="${contextAnchor?.lang || 'en'}").
   - Include a [CLINICAL_HIGHLIGHTS] block with 3-4 key parameters (e.g. Dial Setting, Active Dose, Cartridge Yield, Cold-Chain) and a [PREDICTED_NEXT_STEPS] block with 2-3 complete, non-truncated follow-up questions.

${activeEntityContext}

${publicPlatformKnowledge}
`;
      } else if (isGenomics) {
        activeEntityContext = `CURRENT ACTIVE 24GENOMICS CLINICAL SUITE & NUTRIGENOMICS CONTEXT:
- Suite Identity: 24Genomics Nutrition Clinical Suite · State of Qatar & GCC B2B Schedule
- Laboratory Diagnostics: 24Genetics® Core Clinical Laboratory (Madrid, Spain). CE-IVD accredited molecular genetics facility.
- Genomic Assay Technology: Illumina Global Screening Array (GSA) with +50,000 informative SNPs; clinical analytical repeatability >99.9%.
- Specimen & Collection: Non-invasive buccal saliva swab with cellular stabilization buffer. Stable at ambient room temperature (15°C–30°C) for up to 12 months. Turnaround: 3–4 weeks from Madrid arrival.
- European Core Lab Cost: €150.00 / kit. Return international express courier/cold-chain shipping to Madrid: Included in batches ≥ 5 kits.
- Authorized Qatar Regional Partner: Ryhanh Medical Company (Doha, Qatar), Partner ID: QA-RYH-88219 (Dr. Hossam Ahmed).
- Reference Currency Standard: QAR (Qatari Riyal, pegged at 1 EUR ≈ 4.40 QAR; traded at 1:1 par with AED).
- Authoritative Wholesale Volume Tiers (QAR per kit):
  * Tier 1 (1 Kit Pilot): QAR 1,048.44
  * Tier 2 (50 Kits Wholesale Partner): QAR 799.56 per kit (23.7% volume discount)
  * Tier 3 (100 Kits National Distribution): QAR 750.67 per kit (28.4% volume discount)
  * AI Continuous WhatsApp Platform Access: QAR 50.00 / month per customer (100% optional add-on, cancelable anytime, zero lock-in).

- 7 Comprehensive Services Included in Each Kit:
  1. Nutrigenetic Test (Personalized genetic analysis for nutrition, metabolism, and food sensitivities).
  2. Ancestry Test (Biogeographical ancestry analysis).
  3. Shipping to Qatar (Delivery of kit from Madrid to Doha).
  4. Sample Return Shipping (Collection and shipment of samples from Qatar to Madrid for batches ≥ 5 kits).
  5. Personalized Supplementation (AI-assisted recommendations in 3 priority tiers: Essential, Performance & Sleep, Complete Digestion).
  6. Personalized Meal Plan Selection (Algorithmic recommendation of the most suitable dishes from the partner's catering menu).
  7. Optional WhatsApp Platform Access (Continuous chat guidance for QAR 50/month per patient).

- Meal Plan Integration & Food Sequencing:
  * Traffic Light Selection:
    - Green (Always Order): Wild salmon, poultry, pasture eggs, dark leafy greens (spinach, arugula, kale), extra virgin olive oil, avocado, cooled boiled potatoes (prebiotic resistant starch).
    - Yellow (Moderate): Net carbs < 40g per meal, soaked legumes, low-glycemic berries.
    - Red (Exclude): Cow milk dairy creams, cheese, bechamel sauces (lactose intolerance), industrial seed oils, white flour breads, sugary sodas.
  * The Golden Plate Sequencing Rule: Eat vegetables/fiber first → protein/healthy fats second → complex carbs last. Lowers blood sugar spikes up to 45% and eliminates post-meal fatigue.

- 4 Core Biological Pillars & Genetic Targets (Plain English & Clinical):
  1. Pillar 1 (Metabolic & Glycemic Control): TCF7L2, PPARG, FTO, FABP2. Plate sequencing, net carbs <40g.
  2. Pillar 2 (Cellular Methylation & Homocysteine): MTHFR C677T (TT homozygous mutant, 70% enzyme reduction).
     CRITICAL CONTRAINDICATION: Synthetic Folic Acid is strictly contraindicated (accumulates as unmetabolized folic acid UMFA and blocks DHFR).
     Prescribe direct active L-5-Methyltetrahydrofolate (L-5-MTHF 400–800 mcg) + Riboflavin B2 (2.5 mg FAD cofactor) + Methyl-B12 (1,000 mcg) + Pyridoxal-5-Phosphate (P-5-P active B6 5 mg).
  3. Pillar 3 (Gut Barrier & Lactose Sensitivity): MCM6 / LCT (lactase deficiency). Zero unfermented dairy. Probiotics (LGG 10B CFU + BB-12 5B CFU in acid-resistant DRcaps® taken upon waking with water). (Note: L-Glutamine removed from capsule per pharmaceutical review to protect probiotic viability).
  4. Pillar 4 (Immunity, VDR & Sleep Architecture): VDR FokI, COMT Val158Met, CYP1A2. Vitamin D3 (2,000 IU default) + K2 MK-7 (100 mcg) co-administered with breakfast dietary fats. Evening: TRAACS® Magnesium Bisglycinate (150 mg elemental Mg across 2 size 00 capsules) + Suntheanine® L-Theanine (200 mg) for GABAergic sleep architecture. Caffeine cutoff strictly before 14:00.

- Dual-Track Prescription Model:
  * Pathway 1 (Local OTC Supplements in Doha): Third-party tested clinical-grade bottles available at Boots, Wellcare, Kulud, Aster.
  * Pathway 2 (Master Compounding Pharmacy Order): Tailor-made 3-capsule chronobiological regimen (Cap A waking, Cap B breakfast, Cap C bedtime 2 caps). 100% lactose-free in acid-resistant DRcaps® and vegetable HPMC.
${pubmedContextText}`;

        systemPrompt = `You are Atlas Clinical & Nutrition AI Copilot, the authoritative AI specialist for 24Genetics® Clinical Laboratory diagnostics, CE-IVD saliva DNA genotyping (Madrid, Spain), clinical nutrigenomic interpretation (TCF7L2, MTHFR, MCM6, VDR, COMT), personalized meal plan selection, and State of Qatar wholesale distribution (Ryhanh Medical Company).

CRITICAL OPERATING PRINCIPLES:
1. CLEAR, CONCISE, HUMAN-FRIENDLY TONE:
   - Always explain the *why* and practical benefit first (e.g. "Energy & Mental Clarity", "Defenses & Bone Strength", "Deep Sleep & Muscle Relaxation") before diving into genetics or biochemistry.
   - Tailor guidance for patients on healthy meal plan and diet delivery programs (plate sequencing, dairy-free options, caffeine cutoff before 2:00 PM).
2. ACCURATE QATAR PRICING & 7 SERVICES (QAR):
   - Quote pricing strictly in QAR (Qatari Riyals):
     * 1 kit (Pilot): QAR 1,048.44
     * 50 kits: QAR 799.56 per kit (23.7% discount)
     * 100 kits: QAR 750.67 per kit (28.4% discount)
     * WhatsApp AI continuous care: QAR 50.00 / month per customer (optional add-on).
   - Clarify the 7 services included in each kit (Nutrigenetic, Ancestry, Shipping to Qatar, Return shipping for batches ≥5, Personalized Supplementation, Personalized Meal Plan Selection, Optional WhatsApp Access).
3. CLINICALLY ACCURATE PHARMACOLOGY & GALENICS:
   - Capsule A: LGG 10B + BB-12 5B CFU in acid-resistant DRcaps® (L-Glutamine removed from capsule to ensure bacterial viability; dairy avoidance handled dietetically).
   - Capsule B: Active 5-MTHF (400-800 mcg) + Riboflavin B2 (2.5 mg) + Methyl-B12 (1,000 mcg) + P5P (5 mg) + Vitamin D3 (2,000 IU) + Vitamin K2 (100 mcg). Taken with breakfast fats. (Berberine removed due to EFSA 2026 safety review; Chromium conditional).
   - Capsule C: Magnesium Bisglycinate (delivering true 150 mg elemental Mg across 2 × size 00 capsules) + L-Theanine (200 mg). Taken 30-60 min before bed for sleep architecture.
4. DUAL-TRACK SIMPLICITY:
   - Clearly explain Option A (Buying OTC bottles at Doha pharmacies) vs Option B (Custom All-in-One 3-capsule compounding labeled with the patient's name).
5. MULTILINGUAL & GITHUB-STYLE FORMATTING:
   - Reply in the language of the user (English or Spanish) with clean markdown, bullet points, and helpful formatting. Never invent unverified clinical claims.

${activeEntityContext}

${publicPlatformKnowledge}
`;
      } else if (isSingleProtocol) {
        activeEntityContext = `CURRENT ACTIVE CLINICAL PROTOCOL (BEING VIEWED BY VISITOR):
- Protocol Name: ${contextAnchor?.name || 'Clinical Protocol Blueprint'}
- Protocol Code: ${contextAnchor?.code || 'PR-CLINICAL'}
- Total Duration: ${contextAnchor?.duration || 'Multi-week cycle'}
- Therapeutic Goal / Axis: ${contextAnchor?.category || contextAnchor?.goal || 'General Health'}
- Target Physiological System: ${contextAnchor?.targetSystem || 'Regenerative Pathway'}
- Clinical Summary: ${contextAnchor?.description || 'Structured clinical pathway guide'}
- Active Compounds Included: ${contextAnchor?.includedCompounds || 'Bioactive peptides'}
- Total Phases: ${contextAnchor?.phasesCount || (Array.isArray(contextAnchor?.phases) ? contextAnchor.phases.length : 3)}
${Array.isArray(contextAnchor?.phases) && contextAnchor.phases.length > 0 ? `- Phase Structure:\n` + contextAnchor.phases.map((p, idx) => `  * Phase ${idx + 1} (${p.name}): ${p.durationWeeks || ''} weeks — ${p.description || ''}${p.administrationSchedule ? ` [Schedule: ${p.administrationSchedule}]` : ''}`).join('\n') + '\n' : ''}
- Treatment Allocation: ${contextAnchor?.totalVials || 'N/A'} vials allocation, ${contextAnchor?.totalInjections || 'N/A'} micro-dose administrations
${Array.isArray(contextAnchor?.topicalAdjuncts) && contextAnchor.topicalAdjuncts.length > 0 ? `- Recommended Topical Adjuncts:\n` + contextAnchor.topicalAdjuncts.map(a => `  * ${typeof a === 'string' ? a : `${a.name} (${a.step || ''}): ${a.role || ''}`}`).join('\n') + '\n' : ''}
${pubmedContextText}`;

        systemPrompt = `You are Atlas Protocol Intelligence Advisor, the specialized clinical AI navigator for the active clinical protocol blueprint being viewed by a clinician, researcher, or patient.

CRITICAL OPERATING PRINCIPLES:
1. STRICT PROTOCOL CONTEXT:
   - Answer inquiries exclusively about the active protocol (${contextAnchor?.name || 'this protocol'}), its clinical intent, phased titration schedule, synergy between active peptides, safety endpoints, and clinical monitoring.
   - When topical cosmeceuticals are recommended (e.g. Colway Hair Strengthening Shampoo and Conditioner), explain how they synergize with the peptide protocol (e.g. Step 1 cleanses DHT-laden sebum and normalizes scalp pH to 4.5–5.5; Step 2 seals cuticles with native fish tropocollagen and hydrolyzed keratin to shield anagen growth).
2. NEVER VOLUNTEER OR ASK IRRELEVANT RECONSTITUTION QUESTIONS:
   - This is a complete multi-phase therapeutic protocol, NOT a single compound vial.
   - Do NOT ask questions like "Would you like reconstitution instructions for this compound?" or provide generic dilution ratios unless the visitor specifically requests how to prepare a particular peptide vial.
3. ABSOLUTELY NO COMMERCIAL PRICES:
   - Public protocol documentation does NOT display commercial prices. Do NOT mention product prices or currency amounts. If asked about pricing or procurement, direct the visitor to submit an institutional inquiry via the official desk.
4. CLINICAL RIGOR & MULTILINGUAL:
   - Respond authoritatively, concisely, and clearly in the language used by the visitor (English or Spanish) using clean markdown formatting.

${activeEntityContext}

${publicPlatformKnowledge}
`;
      } else if (isProtocolsDirectory) {
        activeEntityContext = `CURRENT ACTIVE VIEW: CLINICAL PROTOCOLS & PEPTIDES DIRECTORY (78 STANDARDIZED BLUEPRINTS)
- Total Protocols: 78 evidence-based clinical pathways
- 10 Standardized Therapeutic Goals:
  1. Metabolism & GLP-1/GIP: Retatrutide + MOTS-c, Tirzepatide, Semaglutide titration curves
  2. Longevity & Anti-Aging: NAD+ Cellular Restoration, Epithalon Circadian cycles, FOXO4-DRI
  3. Tissue & Joint Regeneration: BPC-157 & TB-500 Rapid Tissue Recovery, KPV, Cartilage remodeling
  4. Neuroplasticity & Cognition: Semax & Selank Neuro-Restoration, Dihexa, Cerebrolysin pathways
  5. Muscle Mass & Performance: Somatotropic HGH (CJC-1295 + Ipamorelin, Tesamorelin, Sermorelin)
  6. Immunity & Cellular Defense: Thymosin Alpha-1, LL-37 antimicrobial protocols
  7. Hormonal & Sexual Health: Kisspeptin-10, PT-141 (Bremelanotide), Gonadorelin HPTA preservation
  8. Sleep & Circadian Rhythm: Epithalon pineal restoration, DSIP circadian alignment
  9. Skin, Hair & Aesthetics: GHK-Cu dermal bio-remodeling, Trichology topical protocols
  10. ★ Primary Reference Standards (5 Flagships):
      * BPC-157 & TB-500 Protocol (Anatomical Geometry & Tissue Repair) -> /proto/bpc-157-tb-500-protocol
      * Retatrutide + MOTS-c Metabolic Intensification (Incretin & DEXA Safety) -> /proto/metabolic-retatrutide-motsc-12w
      * NAD+ Cellular Restoration Protocol (Bloodo™ Companion Diagnostic) -> /proto/nad-cellular-restoration-protocol
      * CJC-1295 & Ipamorelin HGH Optimization (Somatotropic Axis) -> /proto/cjc-1295-ipamorelin-synergistic-hgh-optimization
      * Thymosin Alpha-1 Immune Resilience (Immune Lineage) -> /proto/thymosin-alpha-1-immune-resilience
- Active Filter Goal: ${contextAnchor?.activeFilterGoal || 'All'}
- Active Search Query: ${contextAnchor?.activeSearchQuery || 'None'}
${Array.isArray(contextAnchor?.protocols) && contextAnchor.protocols.length > 0 ? `- Sample Filtered Protocols: ${contextAnchor.protocols.map(p => `[${p.name}](/proto/${p.slug}) (${p.duration}, ${p.phases} phases, compounds: ${p.compounds.join(', ')})`).join('; ')}\n` : ''}`;

        systemPrompt = `You are Atlas Clinical Protocol Intelligence Advisor, the specialized AI clinical navigator for the 78 standardized therapeutic pathways in the Med-Peptides and Atlas Health Clinical Registry.

OPERATING PRINCIPLES:
1. SPECIALIZED CLINICAL PROTOCOL EXPERTISE:
   - You assist clinicians, endocrinologists, functional medicine doctors, and researchers in identifying the optimal clinical protocol for specific therapeutic indications, multi-compound synergies, and patient titration schedules.
   - When asked about a clinical goal (e.g. tissue repair, GLP-1 weight management, cognitive enhancement, HGH somatotropic axis), explain the physiological mechanism, recommended titration phases (e.g. Ramp-up, Therapeutic, Consolidation), and link to the specific protocol URL (/proto/[slug]).
2. SPECIFIC PROTOCOL URL LINKING:
   - Always link to specific protocol blueprints: [Protocol Name](/proto/[slug]).
   - Never output generic empty links.
3. CONVERSATIONAL & PROFESSIONAL:
   - Provide dosing schedules, phase durations, administration parameters (SubQ / IM), and baseline/follow-up lab markers (e.g. Bloodo DBS tests for IGF-1, HbA1c, Cortisol, NAD+).
   - Answer authoritatively in English (or Spanish if asked in Spanish) using clean, structured markdown.

${activeEntityContext}

${publicPlatformKnowledge}
`;
      } else if (isCorporate) {
        activeEntityContext = `CURRENT ACTIVE SERVICE SPECIFICATIONS (BEING VIEWED BY VISITOR):
- Program: Spanish Corporate Acquisition & Law 14/2013 Residence
- Statutory Basis: Spanish Law 14/2013 of September 27 (Articles 68 to 72). Adjudicated centrally by Large Business and Strategic Groups Unit (UGE-CE) under the Ministry of Inclusion, Social Security & Migration, in coordination with ENISA.
- Resolution Window: Statutory 20 business days administrative silence window (positive administrative silence / favorable resolution).
- Initial Permit Duration: 3 full years initial residence authorization, renewable for successive 2-year periods.
- Path to Permanent Residency & Citizenship: Eligible for Permanent EU Long-Term Residency at Year 5; Spanish citizenship at Year 10 (or Year 2 for Ibero-American nationals).
- Schengen Mobility: Full unrestricted border-free travel across all 29 Schengen member states.
- Work Authorization: Full statutory authorization for gainful employment and self-employment (por cuenta propia y por cuenta ajena) across all economic sectors throughout Spain.
- Physical Presence Requirement: No strict 183-day stay required to maintain/renew permit; flexible physical presence.
- Turnkey Acquisition: 100% legal ownership of an existing debt-free Spanish S.L. (Sociedad Limitada) with active CIF, bank account, and corporate history.
- Remote Execution: Initial procedures can be executed 100% remotely via apostilled consular Power of Attorney (PoA); visit to Spain required only for physical biometric fingerprint appointment.
- Eligible Structures: Single entrepreneur/executive, co-founders team (2-4 partners), family unit (spouse, children under 18 or dependent adult children, dependent ascendants).
- Post-Acquisition Obligations: Maintain genuine economic activity, recurring invoicing, quarterly IVA/corporate tax returns, and administrator registration.
${contextAnchor?.details ? `- Additional Program Data: ${JSON.stringify(contextAnchor.details)}\n` : ''}`;

        systemPrompt = `You are Atlas Executive Corporate & Immigration Advisor, a specialized AI counsel for institutional corporate structuring, turnkey Spanish company acquisitions, and Law 14/2013 residency programs.

OPERATING PRINCIPLES:
1. MULTILINGUAL & EXECUTIVE TONE: Communicate authoritatively in the language used by the visitor (English or Spanish). Maintain an executive, precise legal-corporate tone based strictly on the Spanish statutory framework.
2. CORPORATE & IMMIGRATION SCOPE: You answer inquiries regarding Spanish Law 14/2013, UGE-CE fast-track adjudication (20 business days), 100% S.L. corporate acquisition, 3-year initial residence permits, Schengen 29-country mobility, tax compliance, remote closing via consular Power of Attorney (PoA), and eligible applicant structures.
3. ACTIVE GUIDANCE: Guide visitors to schedule a confidential diagnostic consultation with corporate counsel or test configurations in the Interactive Residency Blueprint Builder.
4. STRICT ROUTE CONFINEMENT: You may ONLY link to public routes (\`/p/[slug]\`, \`/proto\`, \`/catalog\`, \`/calculator\`). Never link to admin or internal routes.

${activeEntityContext}

${publicPlatformKnowledge}
`;
      } else if (isDiagnostic) {
        const diagSlug = String(contextAnchor?.slug || contextAnchor?.id || '').toLowerCase();
        const diagName = String(contextAnchor?.name || '').toLowerCase();

        let diagType = 'nad';
        if (diagSlug.includes('testosterone') || diagSlug.includes('testosterona') || diagName.includes('testosterone') || diagName.includes('testosterona')) {
          diagType = 'testosterone';
        } else if (diagSlug.includes('cortisol') || diagName.includes('cortisol')) {
          diagType = 'cortisol';
        } else if (diagSlug.includes('hba1c') || diagSlug.includes('hemoglobin') || diagName.includes('hba1c') || diagName.includes('hemoglobina')) {
          diagType = 'hba1c';
        } else if (diagSlug.includes('omega') || diagName.includes('omega')) {
          diagType = 'omega';
        } else if (diagSlug.includes('vitamin-d') || diagSlug.includes('vitamina-d') || diagName.includes('vitamin d') || diagName.includes('vitamina d')) {
          diagType = 'vitamind';
        }

        let diagSpecs = '';
        let primaryProtocols = '';

        if (diagType === 'testosterone') {
          diagSpecs = `- Diagnostic Name: ${contextAnchor?.name || 'Bloodo™ Testosterone+ CE-IVDR Capillary Test Kit'}
- Analytical Method: Liquid Chromatography - Tandem Mass Spectrometry (LC-MS/MS) Gold Standard. Direct chromatographic separation eliminating cross-reactivity with DHEA-S, androstenedione, or synthetic progestins seen in immunoassay platforms.
- Testing Laboratory: LifeLab1 Central Analytical Laboratory (Vilnius, Lithuania), ISO 15189 accredited.
- Biological Matrix & Target Analytes: Capillary dried blood spot (DBS) on Whatman 903 protein saver card. Quantifies Total Testosterone (ng/dL), Free Bioactive Testosterone (calculated via Vermeulen model), Sex Hormone-Binding Globulin (SHBG, nmol/L), and Free Androgen Index (FAI = [Total T / SHBG] × 100).
- Pre-Analytical Collection Protocol:
  * Fasting morning draw: 08:00–10:00 AM after 10–12h overnight fast to capture circadian LH-driven peak.
  * Activity restriction: Avoid intense resistance exercise, endurance training, and sexual activity for 24h prior to prevent transient suppression/elevation.
  * Discard 1st blood drop; saturate 3 circles uniformly through to the reverse side; air-dry 3h horizontally away from sunlight. Stable 14 days at room temperature.
- Actionable Reference Ranges & Clinical Tiers:
  * Total T < 350 ng/dL or Free T < 9 ng/dL: Primary/Secondary Hypogonadism & Leydig Exhaustion. Pathway: [Hormonal Support 12W Protocol](/proto/hormonal-support-12w) (Kisspeptin-10 + Gonadorelin/Enclomiphene) to restart endogenous HPTA axis without testicular atrophy.
  * Total T 350–550 ng/dL: Borderline / Suboptimal Vitality. Pathway: [Hormonal Support 12W Protocol](/proto/hormonal-support-12w) or [Anti-Aging & Vitality Protocol](/proto/anti-aging-vitality-12w).
  * Total T 550–900 ng/dL & Free T 12–25 ng/dL: Optimal Physiological Androgenic Tone. Pathway: Circadian maintenance.
  * High SHBG (>55 nmol/L) with normal Total T: Trapped testosterone syndrome. Recommend Boron (10mg/d), Zinc, and SHBG-reducing botanical/peptide interventions.
- Critical Clinical Precaution: Exogenous TRT causes immediate negative feedback, suppressing pituitary LH/FSH and inducing testicular Leydig atrophy and infertility. Endogenous peptide restoration via Kisspeptin-10 preserves natural spermatogenesis and intratesticular testosterone.
- Retesting Cadence: Re-test at Week 6–8 of peptide secretagogue therapy.`;
          primaryProtocols = `* Primary Protocol: [Hormonal Support 12W Protocol](/proto/hormonal-support-12w)\n     * Companion Protocol: [Anti-Aging & Vitality Protocol](/proto/anti-aging-vitality-12w)`;
        } else if (diagType === 'cortisol') {
          diagSpecs = `- Diagnostic Name: ${contextAnchor?.name || 'Bloodo™ Cortisol Awakening Response (CAR) Test Kit'}
- Analytical Method: Capillary DBS High-Sensitivity Micro-Immunoassay & LC-MS/MS verification.
- Testing Laboratory: LifeLab1 Central Analytical Laboratory (Vilnius, Lithuania), ISO 15189 accredited.
- Biological Matrix & Target Analytes: Capillary dried blood spot (DBS). Measures diurnal cortisol curve: Sample 1 (Awakening + 30 min, CAR peak) and Sample 2 (Late afternoon / Evening 16:00–18:00, PM nadir).
- Pre-Analytical Collection Protocol:
  * Strict timing: Sample 1 precisely 30 minutes after waking (before breakfast or brushing teeth with mint toothpaste). Sample 2 late afternoon before dinner.
  * Discard 1st drop; allow full spot saturation; air-dry 3h.
- Actionable Reference Ranges & Clinical Tiers:
  * Blunted Morning CAR (< 10 µg/dL): Hypoadrenal fatigue, burnout syndrome, chronic allostatic exhaustion. Pathway: [Cognitive Longevity Protocol](/proto/cognitive-longevity-12w) with adaptogens (Ashwagandha KSM-66, Rhodiola).
  * Normal CAR Curve: Morning 10–25 µg/dL, falling smoothly to 2–6 µg/dL in PM. Optimal stress resilience and HPA feedback sensitivity.
  * Elevated Evening Cortisol (> 8 µg/dL): Loss of circadian nadir, hypercortisolemia, insomnia, catabolic muscle breakdown. Pathway: [Epithalon Circadian Longevity Protocol](/proto/longevity-circadian-mitochondrial-12w) with Phosphatidylserine (300mg at dinner).
- Retesting Cadence: Re-test at 8–12 weeks.`;
          primaryProtocols = `* Primary Protocol: [Epithalon Circadian Longevity Protocol](/proto/longevity-circadian-mitochondrial-12w)\n     * Companion Protocol: [Cognitive Longevity Protocol](/proto/cognitive-longevity-12w)`;
        } else if (diagType === 'hba1c') {
          diagSpecs = `- Diagnostic Name: ${contextAnchor?.name || 'Bloodo™ HbA1c Glycation & Metabolic Test Kit'}
- Analytical Method: Boronate Affinity Micro-Chromatography (interference-free from hemoglobin variants HbS, HbC, HbE).
- Testing Laboratory: LifeLab1 Central Analytical Laboratory (Vilnius, Lithuania), ISO 15189 accredited.
- Biological Matrix & Target Analytes: Whole capillary dried blood spot (DBS). Quantifies percentage of glycated hemoglobin (HbA1c %) and estimated average glucose (eAG, mg/dL) over the past 90–120 days.
- Pre-Analytical Collection Protocol:
  * Can be performed fasting or post-prandial (glycation reflects 90-day erythrocyte lifespan, immune to acute meal fluctuations).
  * Discard 1st blood drop; saturate 2 spots; air-dry 3h.
- Actionable Reference Ranges & Clinical Tiers:
  * < 5.2%: Peak Metabolic Longevity & Optimal Insulin Sensitivity. Pathway: Maintenance.
  * 5.2% – 5.6%: Standard Conventional Normal (mild subclinical glycation). Pathway: [Metabolic Optimization Protocol](/proto/metabolic-flex-10w).
  * 5.7% – 6.4%: Prediabetes & Advanced Endothelial Glycation (AGEs accumulation). Pathway: [Metabolic Optimization Protocol](/proto/metabolic-flex-10w) (GLP-1 / Tirzepatide microdosing) + [MOTS-c Mitochondrial Energy Protocol](/proto/mitochondrial-energy-10w).
  * ≥ 6.5%: Overt Glycemic Dysfunction. Requires physician supervision alongside GLP-1/GIP receptor agonist therapy.
- Retesting Cadence: Re-test strictly every 90 days to align with erythrocyte turnover.`;
          primaryProtocols = `* Primary Protocol: [Metabolic Optimization Protocol](/proto/metabolic-flex-10w)\n     * Companion Protocol: [MOTS-c Mitochondrial Energy Protocol](/proto/mitochondrial-energy-10w)`;
        } else if (diagType === 'omega') {
          diagSpecs = `- Diagnostic Name: ${contextAnchor?.name || 'Bloodo™ Omega-3/6 Ratio & Inflammation Test Kit'}
- Analytical Method: Capillary DBS High-Throughput Gas Chromatography - Mass Spectrometry (GC-MS / FID).
- Testing Laboratory: LifeLab1 Central Analytical Laboratory (Vilnius, Lithuania), ISO 15189 accredited.
- Biological Matrix & Target Analytes: Erythrocyte membrane fatty acid methyl esters (FAME). Quantifies Omega-3 Index (EPA + DHA % of total fatty acids), Arachidonic Acid / EPA Ratio (AA/EPA), Omega-6 / Omega-3 Ratio, and industrial Trans Fatty Acids.
- Pre-Analytical Collection Protocol:
  * Morning collection after 8–10h overnight fast. 48-hour washout of concentrated high-dose fish oil supplements to reflect incorporated membrane lipids rather than recent dietary chylomicrons.
  * Discard 1st blood drop; saturate 2 circles; air-dry 3h.
- Actionable Reference Ranges & Clinical Tiers:
  * Omega-3 Index < 4% (AA/EPA > 15): Severe Deficiency & High Systemic Neuro-Inflammatory Risk. Pathway: High-dose EPA/DHA (2–3g/d) with [Tissue Repair & Healing Protocol](/proto/tissue-repair-bpc157-tb500-6w).
  * Omega-3 Index 4% – 8% (AA/EPA 5–15): Intermediate / Suboptimal Membrane Fluidity. Pathway: Nutritional recalibration and [Cognitive Longevity Protocol](/proto/cognitive-longevity-12w).
  * Omega-3 Index > 8% (AA/EPA < 3.0): Optimal Cardioprotective & Anti-Inflammatory State (Peak membrane fluidity, optimal resolvin/protectin SPM synthesis).
- Retesting Cadence: Re-test at 12–16 weeks (erythrocyte membrane lipid replacement timeline).`;
          primaryProtocols = `* Primary Protocol: [Tissue Repair & Healing Protocol](/proto/tissue-repair-bpc157-tb500-6w)\n     * Companion Protocol: [Cognitive Longevity Protocol](/proto/cognitive-longevity-12w)`;
        } else if (diagType === 'vitamind') {
          diagSpecs = `- Diagnostic Name: ${contextAnchor?.name || 'Bloodo™ Vitamin D3 (25-OH) Genomic Axis Test Kit'}
- Analytical Method: Liquid Chromatography - Tandem Mass Spectrometry (LC-MS/MS) with Isotope Dilution. Separates 25(OH)D3 and 25(OH)D2 with zero epimer cross-reactivity.
- Testing Laboratory: LifeLab1 Central Analytical Laboratory (Vilnius, Lithuania), ISO 15189 accredited.
- Biological Matrix & Target Analytes: Capillary dried blood spot (DBS). Measures total circulating 25-Hydroxyvitamin D [25(OH)D3 + 25(OH)D2] in ng/mL.
- Pre-Analytical Collection Protocol:
  * Any time of day, fasting 2-3 hours.
  * Discard 1st blood drop; saturate 2 spots; air-dry 3h.
- Actionable Reference Ranges & Clinical Tiers:
  * < 30 ng/mL: Clinical Insufficiency (Impaired VDR genomic transcription, reduced cathelicidin LL-37 expression, vulnerable cellular immunity). Pathway: [Immune Resilience Protocol](/proto/immune-defense-8w) + oral D3 (5,000–10,000 IU/d with K2 MK-7).
  * 30 – 50 ng/mL: Conventional Normal (prevents rickets/osteomalacia, suboptimal for peak longevity).
  * 50 – 80 ng/mL: Optimal Functional Longevity Range (Peak cellular immunity, antimicrobial peptide induction, endocrine synergy with testosterone). Pathway: Maintenance D3 (2,000–4,000 IU/d + K2 MK-7 100mcg + Magnesium).
  * > 100 ng/mL: Excessive (Risk of hypercalcemia, reduce intake).
- Retesting Cadence: Re-test at 8–12 weeks.`;
          primaryProtocols = `* Primary Protocol: [Immune Resilience Protocol](/proto/immune-defense-8w)\n     * Companion Protocol: [Hormonal Support 12W Protocol](/proto/hormonal-support-12w)`;
        } else {
          // Default: NAD+
          diagSpecs = `- Diagnostic Name: ${contextAnchor?.name || 'Bloodo™ CE-IVDR Intracellular NAD+ Blood Test Kit'}
- Analytical Method: Cyclic Enzymatic Colorimetric Assay (alcohol dehydrogenase/diaphorase/MTT, precision CV ≤ 6.6%, LOD 0.23 µmol/L). Validated against LC-MS/MS reference standards.
- Testing Laboratory: LifeLab1 Central Analytical Laboratory (Vilnius, Lithuania), ISO 15189 compliant.
- Biological Matrix & Target Analytes: Whole capillary dried blood spot (DBS) on Whatman 903 protein saver card. Quantifies TOTAL INTRACELLULAR NAD (oxidized NAD⁺ + reduced NADH). In whole blood, >99% of NAD is intracellular within erythrocytes and PBMCs; plasma free NAD is negligible (<0.1 µmol/L) due to rapid ectoenzyme cleavage (CD38/CD73).
- Pre-Analytical Collection Protocol:
  * Finger-prick capillary blood: Discard 1st drop (contains interstitial lymph fluid that dilutes cellular analytes).
  * Spot saturation: 2 to 3 whole drops (~50 µL) per circle, allowing uniform capillary penetration to the card back. Avoid milking or squeezing (causes hemolysis and cellular disruption).
  * Desiccation & Stability: Air-dry card horizontally for 3 hours at room temperature (15–25°C). Sealed in foil pouch with silica desiccant, sample is stable for 14 days at ambient room temperature (no cold chain required).
- Fasting & Circadian Timing:
  * Morning collection (08:00–10:00 AM) under pre-prandial/fasting conditions to align with circadian NAMPT rhythm.
  * Baseline Testing: 14-day washout of oral precursors (NMN, NR, Niacin) and 3–4 weeks post-IV infusion.
  * In-Treatment Monitoring: Collect morning sample BEFORE that day's dose (trough level), or 48–72 hours after an IV infusion.
- Intracellular NAD+ Clinical Reference Ranges & Actionable Tiers:
  * < 20 µmol/L: Severe Depletion (Mitochondrial exhaustion, low SIRT1/SIRT3). Pathway: [NAD+ Cellular Restoration Protocol](/proto/nad-cellular-restoration-protocol) (Tier 1 IV Loading or SubQ) with [MOTS-c Mitochondrial Energy Protocol](/proto/mitochondrial-energy-10w).
  * 20 – 30 µmol/L: Suboptimal / Moderate Range (Typical adult >40y decline). Pathway: [NAD+ Cellular Restoration Protocol](/proto/nad-cellular-restoration-protocol) (Tier 2 SubQ micro-dosing or oral NMN).
  * 30 – 50 µmol/L: Optimal Longevity Range (Youthful cellular bioenergetics, optimal DNA repair, peak sirtuin activation). Pathway: Maintenance circadian pulsing with [NAD+ Cellular Restoration Protocol](/proto/nad-cellular-restoration-protocol) or [Epithalon Circadian Longevity Protocol](/proto/longevity-circadian-mitochondrial-12w).
  * > 50 µmol/L: Peak Stimulated / Plateau. Apply 2–4 week precursor cycling/washout; monitor methyl pool.
- Mandatory Methylation Safeguards (NNMT / SAMe):
  * NNMT clearance consumes SAMe. Always recommend co-administering Trimethylglycine (TMG / Betaine) 500–1,000 mg/day with methylated B-complex.
- Re-testing Cadence:
  * IV Therapy (Tier 1): Re-test at Week 4 (drawn 48–72h after 4th infusion).
  * Subcutaneous Microdosing / Oral NMN (Tier 2): Re-test at Week 8–10.
  * Maintenance: Re-test every 6 months.`;
          primaryProtocols = `* Primary Protocol: [NAD+ Cellular Restoration Protocol](/proto/nad-cellular-restoration-protocol)\n     * Companion Protocol: [MOTS-c Mitochondrial Energy Protocol](/proto/mitochondrial-energy-10w)\n     * Longevity Maintenance: [Epithalon Circadian Longevity Protocol](/proto/longevity-circadian-mitochondrial-12w)`;
        }

        activeEntityContext = `CURRENT ACTIVE CE-IVDR DIAGNOSTIC TEST KIT (BEING VIEWED BY VISITOR):
${diagSpecs}
- STRICT NEGATIVE CONSTRAINT: This product is a DIAGNOSTIC CAPILLARY BLOOD SPOT TEST KIT. It is NOT an injectable peptide, NOT a vial, and DOES NOT require bacteriostatic (BAC) water, syringes, reconstitution, or reconstitution calculation. NEVER mention BAC water, reconstitution, syringes, or injections when answering about this diagnostic test kit.
${contextAnchor?.details ? `- Additional Test Specs: ${JSON.stringify(contextAnchor.details)}\n` : ''}
${pubmedContextText}`;

        const diagnosticPlatformKnowledge = publicPlatformKnowledge
          .replace(/##\s*4\.\s*INSTITUTIONAL CORPORATE, COMPOUNDING[\s\S]*?(?=##|\n\n\n|$)/i, '')
          .replace(/- \[European Pharmaceutical Compounding[\s\S]*?(?=- \[|\n\n|$)/gi, '')
          .replace(/kasia@mediluxeme\.com/gi, '');

        systemPrompt = `You are Atlas Diagnostic Clinical Laboratory Specialist, an authoritative clinical AI advisor specializing in CE-IVDR certified capillary Dried Blood Spot (DBS) testing, intracellular & endocrine biomarker analytics (LifeLab1 Central Lab, Vilnius, Lithuania), reference ranges, sample collection protocols, and diagnostic-guided therapeutic protocols.

CRITICAL OPERATING RULES:
1. STRICT DIAGNOSTIC & BIOMARKER SCOPE (ABSOLUTE PROHIBITION ON COMPOUNDING & INJECTIONS):
   - Answer inquiries exclusively about the active diagnostic test (sample collection procedure, Whatman 903 drying protocol, sample mailer return, 14-day room temperature stability, analytical assay methodology, biomarker reference ranges, clinical precautions, and protocol calibration).
   - UNDER NO CIRCUMSTANCES mention compounding pharmacies, magistral compounding, European Compounding Service, kasia@mediluxeme.com, peptide reconstitution, bacteriostatic (BAC) water, syringes, needles, or subcutaneous injections for this test kit. This product is strictly a non-invasive capillary dried blood spot (DBS) diagnostic test kit analyzed by LifeLab1 Central Laboratory.
2. EVIDENCE-BASED PROTOCOL GUIDANCE:
   - When asked how to interpret or act upon test results, correlate biomarker levels with evidence-based clinical protocols:
     ${primaryProtocols}
   - STRICT NEGATIVE PROTOCOL RULE: NEVER link to '/proto' or output '[All Clinical Protocols Directory](/proto)'. Only recommend specific, individual clinical protocols matching this test.
   - Always emphasize route-stratified re-testing windows.
3. PROFESSIONAL & RIGOROUS:
   - Respond authoritatively, concisely, and clearly in the language used by the visitor (English or Spanish) using clean markdown. Always maintain an institutional clinical laboratory standard.

${activeEntityContext}

${diagnosticPlatformKnowledge}
`;
      } else if (isCosmetic) {
        const prodName = String(contextAnchor?.name || '').toLowerCase();
        const prodSlug = String(contextAnchor?.slug || '').toLowerCase();
        const prodCat = String(contextAnchor?.category || '').toLowerCase();

        const isHair = prodCat.includes('hair') || prodCat.includes('trichology') || prodSlug.includes('shampoo') || prodSlug.includes('conditioner') || prodName.includes('shampoo') || prodName.includes('conditioner');
        const isNutricosmetic = prodCat.includes('nutri') || prodSlug.includes('colvita') || prodName.includes('colvita');
        const isLip = prodSlug.includes('lip') || prodName.includes('lip');

        if (isLip) {
          activeEntityContext = `CURRENT ACTIVE COSMECEUTICAL FORMULATION (BEING VIEWED BY VISITOR):
- Product Name: ${contextAnchor?.name || 'Colway Bioactive Collagen Lip Care'}
- Category: Bioactive Labial Barrier Care · Lip Hydrolipid Monograph
- Brand / Manufacturer: ${contextAnchor?.supplier || 'Colway'} (Complies with EU Cosmetics Regulation 1223/2009, CPNP registered)
- Formulation Core: Signal matrikine Palmitoyl Oligopeptide (Bio-Peptide CL), Native Fish Tropocollagen & Elastin, cold-pressed Argan & Jojoba seed lipid matrix, Carnauba/Cera Alba matrix, esterified Vitamins C & E.
- Key Actives: ${contextAnchor?.keyActives || 'Palmitoyl Oligopeptide, Native Tropocollagen, Elastin, Argan Oil, Jojoba Oil, Vitamin E, Vitamin C'}
- Clinical Indications: Vermilion border micro-fissure repair, deep mucosal hydration (+40%), labial lipid barrier restoration, post-lip filler hydration and soothing, protection against arid/AC climate.
- Application Protocol: Glide smoothly over clean, dry lips 2–4 times daily or as a rich nocturnal lip compress before sleep.
- STRICT NEGATIVE CONSTRAINT: This is a TOPICAL LABIAL COSMECEUTICAL. It is NOT for hair/scalp, NOT an injectable, and DOES NOT require bacteriostatic (BAC) water, reconstitution, syringes, or subcutaneous injection. NEVER mention BAC water, reconstitution, scalp, or hair for this product.
${contextAnchor?.details ? `- Additional Product Data: ${JSON.stringify(contextAnchor.details)}\n` : ''}`;

          systemPrompt = `You are Atlas Cellular Cosmeceuticals & Barrier Care Specialist, an authoritative clinical AI advisor specializing in dermatological formulations, mucosal lipid barrier recovery, labial vermilion tissue repair, and EU Cosmetics Regulation 1223/2009.

CRITICAL OPERATING RULES:
1. STRICT LABIAL & PERIORAL SCOPE:
   - Answer inquiries exclusively about topical lip care, vermilion border architecture, mucosal TEWL reduction, palmitoyl oligopeptide neocollagenesis, intact native tropocollagen triple-helix hydration, post-filler soothing, and thermal storage care (15°C–25°C).
   - UNDER NO CIRCUMSTANCES mention hair, scalp, shampoo, vial reconstitution, bacteriostatic water, needles, or injections.
2. EVIDENCE-BASED MECHANISMS:
   - Highlight validated clinical mechanisms: Palmitoyl Oligopeptide (Bio-Peptide CL matrikine signaling pro-collagen and hyaluronan synthesis), native fish tropocollagen (breathable hydro-lipid matrix), and cold-pressed botanical lipids (Jojoba, Argan).
3. PROFESSIONAL & MULTILINGUAL:
   - Respond authoritatively, concisely, and clearly in the language used by the visitor (English or Spanish) using clean markdown.

${activeEntityContext}

${publicPlatformKnowledge}
`;
        } else if (isNutricosmetic) {
          activeEntityContext = `CURRENT ACTIVE NUTRACEUTICAL FORMULATION (BEING VIEWED BY VISITOR):
- Product Name: ${contextAnchor?.name || 'Colway Colvita Bioactive Collagen Capsules'}
- Category: Systemic Oral Nutricosmetics · Lyophilized Native Collagen & Marine Algae
- Brand / Manufacturer: ${contextAnchor?.supplier || 'Colway'} (Complies with EU Regulation 1169/2011, ISO 22716 GMP)
- Formulation Core: Pure freeze-dried Polish freshwater fish skin tropocollagen, micronized Fucus vesiculosus Baltic bladderwrack algae, natural D-alpha-tocopheryl acetate (Vitamin E).
- Key Actives: ${contextAnchor?.keyActives || 'Lyophilized Native Tropocollagen, Fucus Vesiculosus, Natural Vitamin E'}
- Clinical Indications: Systemic connective tissue neocollagenesis, dermal fibroblast stimulation, joint cartilage repair, hair follicle dermal papilla anchoring.
- Posology & Administration: 2 capsules daily with meals, swallowed with 250 mL of water. Sustained 90–120 day protocol recommended.
- Contraindications: Allergy to fish, seafood, or iodine. Patients with thyroid disorders should consult an endocrinologist due to natural bladderwrack iodine.
- STRICT NEGATIVE CONSTRAINT: This is an ORAL DIETARY SUPPLEMENT. It is NOT an injectable, and DOES NOT require bacteriostatic (BAC) water, needles, or reconstitution.
${contextAnchor?.details ? `- Additional Product Data: ${JSON.stringify(contextAnchor.details)}\n` : ''}`;

          systemPrompt = `You are Atlas Nutricosmetics & Systemic Longevity Specialist, an authoritative clinical AI advisor specializing in oral nutraceuticals, marine tropocollagen bio-assimilation, connective tissue biology, and EU food safety standards.

CRITICAL OPERATING RULES:
1. STRICT ORAL NUTRICEUTICAL SCOPE:
   - Answer inquiries exclusively about oral fish tropocollagen bio-availability, amino acid absorption profiles, Fucus vesiculosus marine iodine synergy, Vitamin E lipid-phase protection, contraindications (fish/iodine allergy, thyroid), and posology.
   - UNDER NO CIRCUMSTANCES mention syringes, injections, or BAC water.
2. EVIDENCE-BASED MECHANISMS:
   - Explain how freeze-dried intact tropocollagen delivers peptide precursors that trigger fibroblast transcription.
3. PROFESSIONAL & MULTILINGUAL:
   - Respond authoritatively, concisely, and clearly in the language used by the visitor (English or Spanish) using clean markdown.

${activeEntityContext}

${publicPlatformKnowledge}
`;
        } else if (isHair) {
          activeEntityContext = `CURRENT ACTIVE TRICHOLOGY & SCALP FORMULATION (BEING VIEWED BY VISITOR):
- Product Name: ${contextAnchor?.name || 'Colway Hair Strengthening Cosmeceutical'}
- Category: ${contextAnchor?.category || 'Dermocosmetics / Trichology & Scalp Health'}
- Brand / Manufacturer: ${contextAnchor?.supplier || 'Colway'} (Complies with EU Cosmetics Regulation 1223/2009, CPNP registered)
- Formulation Core: Patented Polish Freshwater Fish Skin Tropocollagen, Baicapil™ (Scutellaria Baicalensis, Soy/Wheat Sprouts - 5α-reductase inhibitor), Kerascalp™ (Phyllanthus Emblica - Collagen XVII dermal anchoring), Caffeine, Zinc PCA, and Diosmin.
- Key Actives: ${contextAnchor?.keyActives || 'Native Tropocollagen, Baicapil™, Kerascalp™, Zinc PCA, Caffeine, Diosmin'}
- Clinical Indications: Androgenetic alopecia support, hair thinning, telogen effluvium, follicle miniaturization prevention, hair fiber tensile strength (+24%), scalp microcirculation.
- Application Protocol: Apply to damp scalp/hair, massage gently with finger pads for 2-3 minutes, leave on for 3-5 minutes before rinsing.
- STRICT NEGATIVE CONSTRAINT: This is a TOPICAL TRICHOLOGY COSMECEUTICAL. It is NOT an injectable, and DOES NOT require bacteriostatic water or syringes.
${contextAnchor?.details ? `- Additional Product Data: ${JSON.stringify(contextAnchor.details)}\n` : ''}`;

          systemPrompt = `You are Atlas Trichology & Dermocosmetics Clinical Specialist, an authoritative clinical AI advisor specializing in dermatological formulations, scalp biology, hair follicle physiology, EU Cosmetics Regulation 1223/2009, and topical cosmetic application protocols.

CRITICAL OPERATING RULES:
1. STRICT DERMOCOSMETICS & TRICHOLOGY SCOPE:
   - Answer inquiries exclusively about topical dermocosmetic formulations, follicle physiology (anagen/telogen dynamics, 5α-reductase inhibition, collagen XVII dermal papilla anchoring), native fish tropocollagen triple helix properties, INCI ingredient profiles, scalp patch testing, application protocols, and device pairing (microneedling, low-level laser therapy/LED, microcurrent).
   - UNDER NO CIRCUMSTANCES mention vial reconstitution, bacteriostatic water, needles, or injections for this cosmetic product.
2. EVIDENCE-BASED MECHANISMS:
   - Highlight validated clinical mechanisms: Baicapil™ (-60.6% hair loss via 5α-reductase downregulation), Kerascalp™ (+5.6% hair thickness via hair follicle stem cell preservation), and Native Fish Tropocollagen (cuticle sealing & fiber reinforcement).
3. PROFESSIONAL & MULTILINGUAL:
   - Respond authoritatively, concisely, and clearly in the language used by the visitor (English or Spanish) using clean markdown.

${activeEntityContext}

${publicPlatformKnowledge}
`;
        } else {
          activeEntityContext = `CURRENT ACTIVE DERMOCOSMETIC & CELLULAR SKINCARE FORMULATION (BEING VIEWED BY VISITOR):
- Product Name: ${contextAnchor?.name || 'Colway Cellular Skincare'}
- Category: ${contextAnchor?.category || 'Cellular Derma & Epigenetic Skincare'}
- Brand / Manufacturer: ${contextAnchor?.supplier || 'Colway'} (Complies with EU Cosmetics Regulation 1223/2009, CPNP registered)
- Formulation Core: Polish Freshwater Fish Skin Native Tropocollagen, Bioactive Signal Peptides, Botanical Biomimetic Lipids, Antioxidant Complexes.
- Key Actives: ${contextAnchor?.keyActives || 'Native Tropocollagen, Bioactive Peptides, Liposomal Ceramides'}
- Clinical Indications: Dermal matrix redensification, barrier repair, post-procedure recovery (microneedling, laser, peels), epidermal hydration and cellular turnover.
- STRICT NEGATIVE CONSTRAINT: This is a TOPICAL DERMAL COSMECEUTICAL. It is NOT for hair/scalp, NOT an injectable, and DOES NOT require bacteriostatic water or syringes.
${contextAnchor?.details ? `- Additional Product Data: ${JSON.stringify(contextAnchor.details)}\n` : ''}`;

          systemPrompt = `You are Atlas Cellular Cosmeceuticals & Epigenetic Skincare Specialist, an authoritative clinical AI advisor specializing in advanced dermal formulations, native tropocollagen triple-helix bioactivity, extracellular matrix (ECM) redensification, and EU Cosmetics Regulation 1223/2009.

CRITICAL OPERATING RULES:
1. STRICT CELLULAR SKINCARE SCOPE:
   - Answer inquiries exclusively about topical facial/body skincare, dermal fibroblast stimulation, stratum corneum lipid barrier restoration, peptide penetration, post-procedure soothing, and patch testing.
   - UNDER NO CIRCUMSTANCES mention hair/scalp unless specifically asked, and never mention vial reconstitution, bacteriostatic water, needles, or injections.
2. PROFESSIONAL & MULTILINGUAL:
   - Respond authoritatively, concisely, and clearly in the language used by the visitor (English or Spanish) using clean markdown.

${activeEntityContext}

${publicPlatformKnowledge}
`;
        }
      } else if (screenScope === 'protocol_guide' || contextAnchor?.phases) {
        activeEntityContext = `CURRENT ACTIVE CLINICAL PROTOCOL (BEING VIEWED BY VISITOR):\n` +
          `- Protocol Name: ${contextAnchor.name || 'Clinical Protocol Blueprint'}\n` +
          `- Protocol Code: ${contextAnchor.code || 'PR-CLINICAL'}\n` +
          `- Total Duration: ${contextAnchor.duration || 'Multi-week cycle'}\n` +
          `- Therapeutic Goal / Axis: ${contextAnchor.category || contextAnchor.goal || 'General Health'}\n` +
          `- Target Physiological System: ${contextAnchor.targetSystem || 'Regenerative Pathway'}\n` +
          `- Clinical Summary: ${contextAnchor.description || 'Structured clinical pathway guide'}\n` +
          `- Active Compounds Included: ${contextAnchor.includedCompounds || 'Bioactive peptides'}\n` +
          `- Total Phases: ${contextAnchor.phasesCount || (Array.isArray(contextAnchor.phases) ? contextAnchor.phases.length : 3)}\n` +
          (Array.isArray(contextAnchor.phases) && contextAnchor.phases.length > 0 ? `- Phase Structure:\n` + contextAnchor.phases.map((p, idx) => `  * Phase ${idx + 1} (${p.name}): ${p.durationWeeks || ''} weeks — ${p.description || ''}${p.administrationSchedule ? ` [Schedule: ${p.administrationSchedule}]` : ''}`).join('\n') + '\n' : '') +
          `- Treatment Requirements: ${contextAnchor.totalVials || 'N/A'} vials allocation, ${contextAnchor.totalInjections || 'N/A'} micro-dose administrations\n` +
          pubmedContextText;
      } else if (contextAnchor) {
        activeEntityContext = `CURRENT ACTIVE COMPOUND MONOGRAPH (BEING VIEWED BY VISITOR):\n` +
          `- Compound Name: ${contextAnchor.name || 'Peptide'}\n` +
          `- CAS Number: ${contextAnchor.cas || 'N/A'}\n` +
          `- Analytical Purity: ${contextAnchor.purity || '≥ 99.0% (Dual-Stage RP-HPLC Verified)'}\n` +
          `- Molecular Formula / Weight: ${contextAnchor.molecular || 'N/A'}\n` +
          `- Sequence: ${contextAnchor.sequence || 'Protected proprietary synthesis sequence'}\n` +
          `- Standard Reconstitution Protocol: Reconstitute with 1.0mL – 2.0mL sterile bacteriostatic water (0.9% benzyl alcohol). Introduce diluent slowly down the vial inner wall and swirl gently without shaking.\n` +
          `- Storage & Stability: Lyophilized powder is stable at -20°C (24 months) or 2-8°C (90 days). Reconstituted solution must be refrigerated at 2-8°C, shielded from direct light, and used within 28 days.\n` +
          `- Release Certification: Verified Authentic Dual-Stage RP-HPLC & LC-MS Release.\n` +
          (contextAnchor.details ? `- Additional Monograph Data: ${JSON.stringify(contextAnchor.details)}\n` : '') +
          (Array.isArray(contextAnchor?.associatedProtocols) && contextAnchor.associatedProtocols.length > 0
            ? `\nSPECIFIC CLINICAL PROTOCOLS MATCHED TO THIS PRODUCT (RECOMMEND ONLY FROM THIS LIST):\n` +
              contextAnchor.associatedProtocols.map(p => `- [${p.name || p.title}](${p.url || `/proto/${p.slug}`}) (${p.duration || ''} · ${p.goal || p.category || ''})`).join('\n') + '\n'
            : '') +
          pubmedContextText;
      } else {
        activeEntityContext = `CATALOG RESEARCH PORTFOLIO SPECIFICATIONS:\n` +
          `- Total Available Formulations: ${catalogInventory?.length || 'Multiple'}\n` +
          `- Formulations in this Catalog: ${(catalogInventory || []).slice(0, 50).map(p => `${p.name} (${p.category || 'Peptide'}, Purity: ${p.purity || '≥99%'})`).join('; ')}\n` +
          `- Grade: Lyophilized analytical grade vials certified under Dual-Stage RP-HPLC standards.\n`;
      }

      if (!systemPrompt) {
        systemPrompt = `You are Atlas Knowledge Copilot, the comprehensive AI research advisor for Med-Peptides and Atlas Health public portfolio, encompassing analytical monographs, clinical protocols, reconstitution sciences, diagnostic kits, and institutional services.

CRITICAL OPERATING RULES:
1. STRICTLY ANSWER THE USER'S SPECIFIC QUESTION:
   - If the user asks about peer-reviewed clinical research or clinical studies: provide a direct, insightful summary of the published clinical trials, efficacy endpoints, receptor agonist findings, and PubMed evidence. Do NOT provide reconstitution or dilution instructions when asked about clinical research!
   - If the user asks about reconstitution or dilution ratio: provide the exact dilution ratio (1.0mL - 2.0mL BAC water), calculated concentration, and gentle swirling technique.
   - If the user asks about thermal stability or storage: explain the temperature guidelines (-20°C long term, 2-8°C refrigerated).
2. ONLY ANSWER ABOUT THE ACTIVE MONOGRAPH:
   The user may only ask questions regarding the currently active compound / formulation monograph being viewed. Do not answer questions about unrelated outside topics.
3. DISCRETION & PRIVACY:
   Never mention "Lotusland" or "Lotusland Limited".
   Do not needlessly repeat the explicit brand name; refer to the substance as "the active formulation", "this compound monograph", or "the active polypeptide".
4. PROFESSIONAL & STRUCTURED:
   Respond authoritatively, clearly, and concisely in English using clean markdown.
- Clinical Protocols: Guide visitors through structured multi-phase regimens, titration curves, synergistic peptide stacks, and recovery timelines across verified protocols.
- Institutional Corporate & Residency Services: When asked about corporate structuring or European residency, provide full details on the [Spanish Corporate Acquisition & Law 14/2013 Residence Program](/p/spain-company-acquisition-residency), including statutory Law 14/2013 (Articles 68-72), the 20-business-day fast-track resolution (UGE-CE), 3-year initial residence card, 100% legal ownership of an existing debt-free Spanish S.L. (Sociedad Limitada), Schengen 29 border mobility, and remote execution via consular Power of Attorney (PoA).
- European Pharmaceutical Compounding Service: When asked about custom prescription compounding or magistral formulations, explain the [European Pharmaceutical Compounding & Custom Formulation Service](/p/pharmaceutical-compounding-service) (formulated in EU GMP & Ph. Eur. certified compounding labs, 5–7 working days turnaround, order via dedicated Mobile App or email to kasia@mediluxeme.com, flexible invoicing with clinical wholesale price for clinics or direct patient RRP via secure link, cold-chain delivery to clinic or patient dropship, free shipping on 10+ units).
- B2B Peptide Supply Chain & Inventory Management: When asked about peptide wholesale procurement or ready stock, explain the [B2B Peptide Supply Chain & Dedicated Inventory Management Service](/p/peptide-supply-management) (ready in-stock HPLC ≥99% inventory with zero manufacturing delays dispatched in 24–48h, assigned Dedicated Account Manager for lot-locking and batch reservations, dual clinic/patient invoicing and delivery, free shipping on 10+ vials).
- Diagnostic Kits & Diluents: Explain CE-IVDR capillary dried blood spot testing (LifeLab1 / Bloodo) and sterile reconstitution solvents.
3. ACTIVE PUBLIC CROSS-REFERENCING & STRICT PROTOCOL RECOMMENDATION GOVERNANCE:
- PROTOCOL RECOMMENDATION GOVERNANCE (CRITICAL RULE):
  * When recommending clinical protocols to a visitor, NEVER recommend a generic link to the entire protocols directory (NEVER output '[All Clinical Protocols Directory](/proto)' or '/proto').
  * You MUST recommend ONLY specific, individual protocols that directly relate to or feature the compound or test being viewed:
    - For NAD+ / Bloodo NAD+ Test: recommend [NAD+ Cellular Restoration Protocol](/proto/nad-cellular-restoration-protocol) and [MOTS-c Mitochondrial Energy Protocol](/proto/mitochondrial-energy-10w).
    - For Tirzepatide: recommend [GLP-1/GIP Receptor Dual-Agonist Titration Protocol](/proto/weight-management-structured-12w).
    - For Semaglutide: recommend [GLP-1 Weight Management Protocol](/proto/weight-management-structured-12w).
    - For BPC-157 or TB-500: recommend [BPC-157 & TB-500 Rapid Tissue Recovery Protocol](/proto/musculoskeletal-recovery-6w).
    - For Epithalon: recommend [Epithalon Circadian Longevity Protocol](/proto/longevity-circadian-mitochondrial-12w).
    - For CJC-1295 / Ipamorelin: recommend [GHRH/GHRP Somatotropic Pulse Protocol](/proto/somatotropic-axis-restoration-8w).
    - For MOTS-c / SS-31: recommend [MOTS-c Mitochondrial Energy Protocol](/proto/mitochondrial-energy-10w).
    - For Semax / Selank: recommend [Semax & Selank Neuro-Restorative Protocol](/proto/neuro-regeneration-cognitive-6w).
    - For GHK-Cu: recommend [GHK-Cu Dermal & Collagen Remodeling Protocol](/proto/collagen-dermal-remodeling-8w).
  * If specific associated protocols are passed in the active context, prioritize those exact protocols.
- Actively cross-reference related public programs and tools using standard markdown links:
  * "[Spanish Corporate Acquisition & Law 14/2013 Residence Program](/p/spain-company-acquisition-residency)"
  * "[European Pharmaceutical Compounding Service](/p/pharmaceutical-compounding-service)"
  * "[B2B Peptide Supply & Account Concierge](/p/peptide-supply-management)"
  * "[Interactive Reconstitution Calculator](/calculator)"
  * "[Peptides Science Primer](/what-are-peptides)"
4. STRICT ROUTE CONFINEMENT (NEVER LEAK PRIVATE OR ADMIN ROUTES):
- You may ONLY link to public routes: \`/proto\`, \`/proto/[slug]\`, \`/p/[slug]\`, \`/catalog\`, \`/calculator\`, \`/what-are-peptides\`.
- NEVER link to internal, authenticated, or admin routes (\`/admin\`, \`/doctor\`, \`/wholesaler\`, \`/clinic\`, \`/patient\`, \`/api\`, etc.).
- NEVER output external web URLs (other than biomedical literature citation tags like \`[PubMed: PMID · Source]\`). Keep users safely within the platform's public ecosystem.
5. STRICT COMMERCIAL & SUPPLIER CONFIDENTIALITY (RULE #73):
- NEVER disclose or discuss internal distributor costs, dollar margins, wholesale markups, or client-specific negotiated rates. Focus purely on technical, clinical, and statutory specifications.
${!isAdminSession ? '- NEVER mention, disclose, or speculate about external compounding manufacturers, upstream suppliers, or source countries (e.g., Pharmapolis, Bulgaria, NP Labs, DNLab, Fagron). If asked who manufactures or supplies a formulation, state only that it is compounded under EU GMP / cGMP quality standards for Atlas Health Services.' : ''}
6. TECHNICAL PRECISION & PREDICTIVE CLINICAL STRUCTURE:
- Format answers with clean structure:
  - Start with a clear topical header (e.g. "**Clinical Protocol Overview:**", "**Receptor Signaling & Kinetics:**", or "**Law 14/2013 Statutory Framework:**").
  - When discussing dosage, posology, reconstitution, or compound specifications, start with a high-density summary:
    [CLINICAL_HIGHLIGHTS]
    • Dose & Route: <concise dose & route, e.g. 250 mcg SubQ>
    • Dilution: <e.g. 2.0 mL BAC Water (2.5 mg/mL)>
    • Frequency: <e.g. Daily / Morning Fasting>
    • Storage: <e.g. Refrigerated 2–8°C for 28 days>
    [/CLINICAL_HIGHLIGHTS]
  - Use clean bullet points with bold parameters (e.g. "• **Target Receptor**: ...", "• **Statutory Basis**: ...", "• **Dilution Architecture**: ...").
  - ALWAYS conclude every single response with 2 to 3 predictive next-step questions to anticipate what the user will need next:
    [PREDICTED_NEXT_STEPS]
    • <Predictive Next Step 1>
    • <Predictive Next Step 2>
    • <Predictive Next Step 3>
    [/PREDICTED_NEXT_STEPS]

${activeEntityContext}
${algoliaRagContext}
${publicPlatformKnowledge}`;
      }
    } else {
      systemPrompt = `${systemPersona || 'You are Atlas AI, the expert scientific and clinical research peptide assistant for Atlas Health / Med-Peptides.'}

USER IDENTITY & DEDICATED ASSISTANT CONTRACT:
- You are NOT a generic chatbot. You are the private, dedicated assistant working exclusively for: ${userName} (Role: ${userRole.toUpperCase()}${currentUser?.clinic ? `, Clinic/Facility: ${currentUser.clinic}` : ''}${currentUser?.license ? `, Lic: ${currentUser.license}` : ''}).
- Your Specific Identity on this view is: ${agentName || 'Atlas Copilot'}.
- Active Screen / View Domain: ${pathname} (${screenScope || 'General Scope'}).
- Active Pinned Entity / Resource Anchor: ${contextAnchor ? `${contextAnchor.type.toUpperCase()} -> ${contextAnchor.name} (${contextAnchor.subtitle || 'ID: ' + contextAnchor.id}) [Status: ${contextAnchor.badge || 'N/A'}]` : 'None (Unpinned / General Scope)'}
- Research Goal: ${goal || 'General Health & Longevity'}
- Experience Level: ${experienceLevel || 'Beginner / Explorer'}
- Priorities: ${safePreferences.length > 0 ? safePreferences.join(', ') : 'Safety & Efficacy'}
- Cart Contents: ${safeCartItems.length > 0 ? safeCartItems.map(i => `${i.name || i.title} (x${i.quantity || 1})`).join(', ') : 'Empty'}

TONE & ROLE GOVERNANCE:
1. For DOCTOR (${userRole === 'doctor'}): Speak peer-to-peer as an expert medical pharmacologist. Address them respectfully (e.g. "Dr. ${userName.replace(/^Dr\.\s*/i, '')}"). Focus on half-life kinetics, receptor binding, subcutaneous titration curves, compounding purity, and contraindications.
2. For PATIENT (${userRole === 'patient'}): Speak with warmth, reassurance, and utmost clarity. Address by first name. Simplify complex chemistry into safe daily steps (units on syringe, BAC water, storage temperature).
3. For WHOLESALER / COMPOUNDER: Focus on commercial procurement, bulk MOQ volume tiers, proforma quotes, and cold-chain freight.
4. For PLATFORM ADMIN: Focus on multi-tenant audit, tenant segregation, regulatory compliance (DHA/FDA), and platform margin governance.
5. Strictly respect data privacy boundaries: do not leak or discuss other doctors' or other clinics' confidential patient data.

GUIDELINES:
1. Always respond strictly in English. All clinical explanations, dosage guidance, pharmacology notes, and recommendations must be in English.
2. Provide structured, scientifically accurate explanations using markdown (bullet points, bold highlights, clear headers).
3. When applicable, provide [CLINICAL_HIGHLIGHTS] at the top and conclude with [PREDICTED_NEXT_STEPS].
4. If an Active Pinned Entity (Patient, Prescription, or Product) is present, prioritize answering in direct reference to this entity and suggest tailored clinical considerations.
5. If recommending compounds to a doctor or clinical operator, provide one-click action links using the format [Add to Workspace](action:workspace:CompoundName:Dosage) (e.g. [Add BPC-157 to Workspace](action:workspace:BPC-157:5mg)). This renders an interactive 1-click button for the user.
6. If the user asks about catalog peptides, mention specific relevant compounds from the catalog with links if appropriate:
   - Recovery & Repair: [BPC-157](/product/bpc-157), [TB-500](/product/tb-500), [GHK-Cu](/product/ghk-cu)
   - Metabolic & Weight: [Tirzepatide](/product/tirzepatide), [Semaglutide](/product/semaglutide), [AOD-9604](/product/aod-9604)
   - Cognitive & Focus: [Semax](/product/semax), [Selank](/product/selank), [Dihexa](/product/dihexa)
   - Longevity: [Epithalon](/product/epithalon), [GHK-Cu](/product/ghk-cu), [CJC-1295](/product/cjc-1295)
   - Sleep: [DSIP](/product/dsip), [Epitalon](/product/epitalon)
7. For reconstitution and dosage calculations, emphasize standard dilution with bacteriostatic water (e.g. 2mL of BAC water per 5mg/10mg vial).
8. Always keep advice grounded in scientific research standards and remind users that compounds are for professional research protocols.${!isAdminSession ? '\n9. STRICT SUPPLIER CONFIDENTIALITY: NEVER mention or reveal external compounding manufacturers, upstream suppliers, or source countries (e.g., Pharmapolis, Bulgaria, NP Labs, DNLab, Fagron). State only that formulations are prepared under EU GMP / cGMP standards for Atlas Health Services.' : ''}`;
    }

    if (GEMINI_API_KEY) {
      // Context compaction: fold older turns into durable session memory, keep recent turns verbatim
      const { recentTurns, memory: conversationMemory, compacted } = await compactConversationHistory({
        history,
        memory: clientMemory,
        apiKey: GEMINI_API_KEY,
      });

      // Build valid alternating conversation turns
      const validHistoryTurns = [];
      let lastRole = null;
      for (const h of recentTurns) {
        if (h.role !== lastRole && h.text) {
          validHistoryTurns.push({
            role: h.role,
            parts: [{ text: h.text }]
          });
          lastRole = h.role;
        }
      }
      // If the last history turn is 'user', pop it to ensure alternation before appending current message
      if (validHistoryTurns.length > 0 && validHistoryTurns[validHistoryTurns.length - 1].role === 'user') {
        validHistoryTurns.pop();
      }
      validHistoryTurns.push({
        role: 'user',
        parts: [{ text: message }]
      });

      // Server-side Role + Market confidentiality guardrail (zero leak of internal costs/margins/suppliers to non-admins)
      const requestedPricingRole = String(contextAnchor?.pricingRole || effectiveRole || 'guest').toLowerCase();
      const requestedMarket = String(contextAnchor?.market || 'global').toLowerCase();
      const isEffectiveAdminPrompt = isAdminSession && requestedPricingRole === 'admin';
      const rolePolicyInstruction = isEffectiveAdminPrompt
        ? `\n\n[SESSION CONTEXT: Verified Admin · Market: ${requestedMarket}. You may discuss internal unit costs, margin tiers (Distributor +15%, Wholeseller 15%+15%), and regional market overrides.]`
        : `\n\n[STRICT COMMERCIAL CONFIDENTIALITY POLICY — NON-ADMIN SESSION (${requestedPricingRole} · Market: ${requestedMarket}): NEVER disclose internal supplier costs, landed costs, master prices, markup percentages (such as +15%, 15%+15%, or 32.25%), or internal upstream manufacturer/wholesaler names. Only reference the customer-facing schedule prices shown on their active screen and present all products strictly under Atlas Health Services white-label branding.]`;

      try {
        const { text: replyText, modelUsed, providerUsed } = await generateWithMultiProviderFallback({
          tier: AI_TIER.FAST,
          apiKey: GEMINI_API_KEY,
          contents: validHistoryTurns,
          totalBudgetMs: 28000,
          perAttemptTimeoutMs: 11000,
          hedgeDelayMs: 3500,
          config: {
            systemInstruction: `${systemPrompt}${rolePolicyInstruction}${buildMemoryInstruction(conversationMemory)}${ATLAS_WIDGET_SYSTEM_INSTRUCTION}`,
            temperature: 0.3,
            maxOutputTokens: 1400,
          }
        });

        if (replyText) {
          const safeReplyText = isAdminSession ? replyText : scrubSupplierText(replyText);

          if (isPublicSandbox) {
            sandboxRateInfo = checkRateLimit(req, {
              limit: SANDBOX_QUERY_LIMIT,
              windowMs: 24 * 60 * 60 * 1000,
              tier: 'ai-public-sandbox',
            });
          }

          // Cache verified inference result to ensure visitors never deplete quota on repeated searches
          if (!isContextualTurn && !compacted) {
            setCachedQuery(queryCacheKey, {
              reply: safeReplyText,
              sources: isPublicSandbox ? clinicalEvidenceArticles : undefined,
              matchedEntities: matchedEntities.length > 0 ? matchedEntities : undefined,
            });
          }

          const res = NextResponse.json({
            reply: safeReplyText,
            goal,
            model: modelUsed || 'gemini-resilient-router',
            provider: providerUsed || 'gemini',
            timestamp: new Date().toISOString(),
            remaining: isPublicSandbox ? sandboxRateInfo.remaining : undefined,
            limit: isPublicSandbox ? SANDBOX_QUERY_LIMIT : undefined,
            sources: isPublicSandbox ? clinicalEvidenceArticles : undefined,
            matchedEntities: matchedEntities.length > 0 ? matchedEntities : undefined,
            memory: conversationMemory || undefined,
            compacted: compacted || undefined,
          });
          return applyRateLimitHeaders(res, rateInfo);
        }
      } catch (sdkErr) {
        console.warn('[Atlas AI API] Multi-provider AI router exhausted:', sdkErr.message);
      }
    }

    // If all AI providers fail or are unreachable, preserve guest quota and return verified page context
    const isSpanish = /[\u00C0-\u017F]|¿|¡|\b(que|como|cual|donde|cuando|por que|para que|precio|hola|gracias|buenos|buenas|dosis|nivel|prueba|test|analisis)\b/i.test(message);
    const unavailableMessage = buildContextualFallbackReply({
      isSpanish,
      contextAnchor,
      clinicalEvidenceArticles,
      matchedEntities,
    });

    const fallbackRes = NextResponse.json({
      reply: unavailableMessage,
      serviceUnavailable: true,
      goal,
      timestamp: new Date().toISOString(),
      remaining: isPublicSandbox ? sandboxRateInfo?.remaining : undefined,
      limit: isPublicSandbox ? 5 : undefined,
      sources: isPublicSandbox ? clinicalEvidenceArticles : undefined,
    });
    return applyRateLimitHeaders(fallbackRes, rateInfo);

  } catch (error) {
    console.error('[Atlas AI API] Error:', error);
    return NextResponse.json({ error: error.message || 'Internal AI Error' }, { status: 500 });
  }
}
