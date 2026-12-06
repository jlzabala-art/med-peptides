import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { checkRateLimit, rateLimitExceededResponse } from '@/utils/rateLimiter';
import { generateWithResilientGemini, AI_TIER } from '@/lib/ai/geminiModelRouter';
import {
  REGISTERED_SKIN_HAIR_SAMPLES,
  SKIN_HAIR_TRAIT_CATALOG,
  evaluateSkinHair24g,
  PRACTICE_MODES,
} from '@/data/genomics/skinHairEngine24g';

function getGeminiApiKey() {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY ||
    ''
  );
}

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
const VALID_TRAIT_KEYS = Object.keys(SKIN_HAIR_TRAIT_CATALOG);

export async function POST(request) {
  const rateInfo = checkRateLimit(request, { limit: 20, windowMs: 60 * 1000, tier: 'extract-24g-skin-hair' });
  if (!rateInfo.allowed) {
    return rateLimitExceededResponse(rateInfo);
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const sampleKey = String(formData.get('sample') || '').trim().toLowerCase();
    const practiceMode = formData.get('practiceMode') === PRACTICE_MODES.MEDICAL_RX
      ? PRACTICE_MODES.MEDICAL_RX
      : PRACTICE_MODES.AESTHETIC_CLINIC;
    const lang = formData.get('lang') === 'en' ? 'en' : 'es';

    if (sampleKey && REGISTERED_SKIN_HAIR_SAMPLES[sampleKey]) {
      const reg = REGISTERED_SKIN_HAIR_SAMPLES[sampleKey];
      const evaluation = evaluateSkinHair24g({
        sampleId: reg.sampleId,
        patientName: reg.patientName,
        gender: reg.gender,
        traits: reg.traits,
        practiceMode,
        lang,
      });
      return NextResponse.json({
        success: true,
        source: '24genetics_skin_hair_registered',
        patientName: reg.patientName,
        sampleCode: reg.sampleId,
        gender: reg.gender,
        traits: reg.traits,
        evaluation,
      });
    }

    if (!file || typeof file === 'string') {
      return NextResponse.json(
        { success: false, error: 'Missing PDF file or registered sample ID.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, error: 'File size exceeds maximum 25 MB limit.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = file.type || 'application/pdf';
    const apiKey = getGeminiApiKey();

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: 'Gemini API key is not configured for PDF extraction.' },
        { status: 503 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const schema = {
      type: Type.OBJECT,
      properties: {
        patientName: { type: Type.STRING, description: 'Patient name from the cover or page headers' },
        sampleCode: { type: Type.STRING, description: 'Numeric or alphanumeric report/sample ID from headers' },
        gender: { type: Type.STRING, enum: ['Female', 'Male'], description: 'Inferred biological sex of the report' },
        traits: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              key: {
                type: Type.STRING,
                enum: VALID_TRAIT_KEYS,
                description: 'Canonical trait key matching the 24Genetics Skin and Hair section',
              },
              level: {
                type: Type.INTEGER,
                description: '24Genetics 5-tier scale: -2 (red/unfavorable), -1 (red-orange/slightly unfavorable), 0 (orange/average), 1 (yellow-green/slightly favorable), 2 (green/favorable)',
              },
              verdict: { type: Type.STRING, description: 'Short summary sentence under "What do your genetics say?"' },
              markers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    gene: { type: Type.STRING },
                    gt: { type: Type.STRING },
                  },
                  required: ['gene', 'gt'],
                },
              },
            },
            required: ['key', 'level', 'markers'],
          },
        },
      },
      required: ['patientName', 'sampleCode', 'gender', 'traits'],
    };

    const prompt = `You are a clinical genetics extraction engine parsing a 24Genetics "Skin and Hair test" PDF report.
STRICT SCIENTIFIC INTEGRITY RULES:
- Extract ONLY traits, genes, and genotypes actually printed in the PDF.
- NEVER invent missing traits (for instance, female reports often omit "androgenetic_alopecia" and "freckles"; male reports often omit "vitamin_b12", "vitamin_c", "photoaging", "crows_feet", "cellulite", "pigment_spots_arms").
- NEVER fabricate rsIDs or pharmacogenetic genes (do not invent SULT1A1, SRD5A1, SRD5A2, CYP19A1, PTGFR).
- Map each trait page to one of these canonical keys: ${VALID_TRAIT_KEYS.join(', ')}.
- Convert the red-to-green slider dot to integer level: -2 (leftmost red), -1 (red-orange), 0 (center orange), 1 (yellow-green), 2 (rightmost green).
- Transcribe every Gene + Genotype pair from "Your genetic map" on each page.`;

    const { text } = await generateWithResilientGemini({
      tier: AI_TIER.REASONING,
      aiClient: ai,
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            { inlineData: { mimeType, data: buffer.toString('base64') } },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: schema,
        temperature: 0.1,
      },
    });

    if (!text) {
      throw new Error('Empty extraction response from Gemini.');
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = JSON.parse(text.replace(/```json/gi, '').replace(/```/g, '').trim());
    }

    const traitsMap = {};
    for (const item of Array.isArray(parsed.traits) ? parsed.traits : []) {
      if (!item?.key || !SKIN_HAIR_TRAIT_CATALOG[item.key]) continue;
      const lvl = Math.max(-2, Math.min(2, Math.round(Number(item.level) || 0)));
      traitsMap[item.key] = {
        level: lvl,
        verdict: String(item.verdict || ''),
        markers: Array.isArray(item.markers)
          ? item.markers.filter((m) => m?.gene && m?.gt).map((m) => ({ gene: String(m.gene).trim(), gt: String(m.gt).trim().toUpperCase() }))
          : [],
      };
    }

    const evaluation = evaluateSkinHair24g({
      sampleId: parsed.sampleCode || '24G-SH-UPLOAD',
      patientName: parsed.patientName || 'Patient',
      gender: parsed.gender || 'Female',
      traits: traitsMap,
      practiceMode,
      lang,
    });

    return NextResponse.json({
      success: true,
      source: '24genetics_skin_hair_extracted',
      fileName: file.name,
      patientName: evaluation.patient.name,
      sampleCode: evaluation.patient.sampleId,
      gender: evaluation.patient.gender,
      traits: traitsMap,
      evaluation,
    });
  } catch (error) {
    console.error('[parse-24genetics-skin-hair] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to parse 24Genetics Skin & Hair PDF.' },
      { status: 500 }
    );
  }
}
