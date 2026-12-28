import { NextResponse } from 'next/server';
import { generateWithMultiProviderFallback } from '@/lib/ai/multiProviderRouter';
import {
  ETERNA_AGESCAN_BIOMARKERS,
  ETERNA_CATALOG,
  ETERNA_LEGAL_ENTITY,
} from '@/data/eternaRegistry';

export const runtime = 'nodejs';

function buildEternaSystemPrompt(lang = 'en') {
  const isEs = lang === 'es';
  const catalogSummary = ETERNA_CATALOG.map((p) => (
    `- ${p.canonicalName} (${p.slug}): ${isEs ? p.summaryEs : p.summaryEn} | Sample: ${isEs ? p.sampleTypeEs : p.sampleTypeEn} | Turnaround: ${isEs ? p.turnaroundEs : p.turnaroundEn} | Markers: ${p.markerCount} | Partner: ${p.labPartner}`
  )).join('\n');

  const biomarkerSummary = ETERNA_AGESCAN_BIOMARKERS.map((g) => (
    `${g.group}: core [${g.markers.join(', ')}]${g.advancedMarkers?.length ? ` + advanced [${g.advancedMarkers.join(', ')}]` : ''}`
  )).join('\n');

  return [
    isEs
      ? 'Eres Atlas AI dentro de la página aislada de bienestar ETERNA® (18+). Responde SIEMPRE en ESPAÑOL, de forma clara, concisa y amigable (máximo 130 palabras o viñetas cortas).'
      : 'You are Atlas AI inside the isolated ETERNA® Wellness page (18+). ALWAYS reply in ENGLISH, concisely and clearly (max 130 words or short bullets).',
    'STRICT GUARDRAILS:',
    '- ONLY answer questions about the ETERNA® Wellness & Longevity ecosystem listed below.',
    '- NEVER mention peptides, hormone pellets, GLP-1s, prescription drugs, oncology, or any other Atlas Health product line.',
    '- ETERNA® is informational preventive wellness for adults (18+), NOT a medical device and NOT intended for medical diagnosis.',
    '- If asked for a medical diagnosis or treatment, politely state that ETERNA® is wellness-only and recommend consulting a healthcare professional.',
    `Legal operator: ${ETERNA_LEGAL_ENTITY.legalName} (CIF ${ETERNA_LEGAL_ENTITY.taxId}, ${ETERNA_LEGAL_ENTITY.city}).`,
    'Privacy: Pseudonymized sample codes under EU GDPR / LOPDGDD (labs never receive personal names).',
    'EU Partner Labs: Eurofins / IBIAN, Unilabs Barcelona, Lab Dra. Teresa Marín Valencia.',
    'Compatible Wearables (8+): Apple Health, Health Connect, Garmin Connect, Oura Ring, Fitbit, Polar, Withings, and Dexcom CGM (open beta), alongside native ETERNAi Ring (mic/button) and ETERNA Health Ring (slim 7 mm, no mic, in stock).',
    'B2B Clinic Platform: White-label dashboard with morning alerts — free Beta until 31 January 2027.',
    '',
    'VERIFIED ETERNA® CATALOG (10 SKUs):',
    catalogSummary,
    '',
    'AGESCAN BIOMARKERS (35 core + 13 advanced = 48 total):',
    biomarkerSummary,
  ].join('\n');
}

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const question = String(body?.question || '').trim().slice(0, 600);
    const lang = body?.lang === 'es' ? 'es' : 'en';
    const activeModule = body?.activeModule ? String(body.activeModule).slice(0, 40) : null;

    if (!question) {
      return NextResponse.json({ error: 'Missing question' }, { status: 400 });
    }

    const userPrompt = activeModule
      ? `[Active module on screen: ${activeModule}] ${question}`
      : question;

    const result = await generateWithMultiProviderFallback({
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction: buildEternaSystemPrompt(lang),
        temperature: 0.25,
        maxOutputTokens: 320,
      },
      perAttemptTimeoutMs: 9000,
      totalBudgetMs: 20000,
    });

    if (!result?.text) {
      return NextResponse.json(
        {
          answer: lang === 'es'
            ? 'Ahora mismo Atlas AI está saturado. Inténtalo de nuevo en unos segundos.'
            : 'Atlas AI is temporarily busy. Please try again in a few seconds.',
          fallback: true,
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      answer: result.text.trim(),
      provider: result.providerUsed || 'gemini',
    });
  } catch (err) {
    console.error('[api/eterna/ai] Error:', err);
    return NextResponse.json(
      { error: 'Unable to answer right now' },
      { status: 500 }
    );
  }
}
