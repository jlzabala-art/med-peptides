import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { checkRateLimit, rateLimitExceededResponse } from '@/utils/rateLimiter';
import { generateWithResilientGemini, AI_TIER } from '@/lib/ai/geminiModelRouter';
import {
  GALENIC_COMPATIBILITY_ANALYSIS,
  CLINICAL_PILLARS,
  THREE_CAPSULE_PROTOCOL,
  CONCRETE_DIET_GUIDELINES,
  TREATMENT_CYCLE
} from '@/data/genomics/clinicalNutrigenomicEngine';

function getGeminiApiKey() {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY ||
    ''
  );
}

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB for multi-page 24Genetics reports

export async function POST(request) {
  const rateInfo = checkRateLimit(request, { limit: 20, windowMs: 60 * 1000, tier: 'extract-24genetics' });
  if (!rateInfo.allowed) {
    return rateLimitExceededResponse(rateInfo);
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const isSample = formData.get('sample') === 'true';

    // Sample fallback or mock demonstration if requested
    if (isSample || !file) {
      return NextResponse.json({
        success: true,
        source: '24genetics_sample',
        patientName: 'Hossam Ahmed',
        sampleCode: '24G-QA-90421',
        reportType: '24Genetics Nutrition & Clinical Nutrigenomics Report',
        clinicalPillars: CLINICAL_PILLARS,
        galenicCompatibility: GALENIC_COMPATIBILITY_ANALYSIS,
        threeCapsuleProtocol: THREE_CAPSULE_PROTOCOL,
        treatmentCycle: TREATMENT_CYCLE,
        dietAndWeight: {
          effectiveDietType: 'low_carb',
          predispositionToOverweight: 'high',
          easeOfWeightLoss: 'moderate',
          emotionalEating: 'high',
          snackingTendency: 'high',
          sweetTooth: 'high',
          carbSensitivity: 'high',
          fatSensitivity: 'normal',
          hypocaloricAppetite: 'high'
        },
        metabolism: {
          caffeineMetabolism: 'slow',
          saltSensitivity: 'high'
        },
        vitaminDeficiencies: {
          vitaminD: 'reduced_assimilation',
          folateB9: 'impaired_methylation',
          vitaminB12: 'normal',
          antioxidantCapacity: 'low'
        },
        microbiotaAndGut: {
          lactoseIntolerance: 'confirmed_hypolactasia',
          microbiomeDiversityTendency: 'reduced_bifidobacteria',
          mucosalPermeabilityRisk: 'elevated'
        },
        concreteDietGuidelines: CONCRETE_DIET_GUIDELINES.map(g => `${g.step}. ${g.titleEn}: ${g.ruleEn}`),
        clinicalNutrigenomicNotes: [
          'Evaluated by Atlas Health medical geneticists and compounding pharmacists.',
          'Physical and biochemical compatibility requires a 3-capsule partitioned regimen rather than an unstable single mega-capsule.',
          'Capsule A protects fragile live probiotics in acid-resistant DRcaps® taken fasting without botanical interference.',
          'Capsule B activates daytime glycemic sensitivity (berberine/chromium) and micellar absorption of vitamin D3/K2 with breakfast fats.',
          'Capsule C supports nighttime insulin stability, completes 1,000 mcg methylation, and promotes restorative sleep via chelated magnesium.'
        ]
      });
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
    const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

    const schema = {
      type: Type.OBJECT,
      properties: {
        patientName: { type: Type.STRING, description: 'Patient name from the cover or headers' },
        sampleCode: { type: Type.STRING, description: 'Sample ID or barcode, e.g. G000943554' },
        effectiveDietType: {
          type: Type.STRING,
          enum: ['low_carb', 'low_fat', 'mediterranean', 'high_protein', 'balanced'],
          description: 'The most effective diet type identified in the Summary / Diet and Weight section'
        },
        predispositionToOverweight: {
          type: Type.STRING,
          enum: ['high', 'moderate', 'low'],
          description: 'Genetic predisposition to overweight / obesity'
        },
        easeOfWeightLoss: {
          type: Type.STRING,
          enum: ['easy', 'moderate', 'difficult'],
          description: 'Genetically predicted ease of losing weight'
        },
        emotionalEating: {
          type: Type.STRING,
          enum: ['high', 'moderate', 'low'],
          description: 'Predisposition to emotional eating or stress eating'
        },
        snackingTendency: {
          type: Type.STRING,
          enum: ['high', 'moderate', 'low'],
          description: 'Predisposition to snacking between meals'
        },
        sweetTooth: {
          type: Type.STRING,
          enum: ['high', 'moderate', 'low'],
          description: 'Predisposition to consume sweets / sugar craving'
        },
        carbSensitivity: {
          type: Type.STRING,
          enum: ['high', 'moderate', 'low'],
          description: 'Predisposition to carbohydrate intake and glycemic response'
        },
        fatSensitivity: {
          type: Type.STRING,
          enum: ['high', 'moderate', 'low'],
          description: 'Predisposition to fat intake and sensitivity to saturated fats'
        },
        caffeineAnxiety: {
          type: Type.STRING,
          enum: ['high', 'moderate', 'low'],
          description: 'Caffeine-induced anxiety predisposition (ADORA2A gene in 24Genetics Nutrition)'
        },
        caffeineAddiction: {
          type: Type.STRING,
          enum: ['high', 'moderate', 'low'],
          description: 'Caffeine consumption/addiction predisposition (GCKR/ABCG2/POR cluster)'
        },
        lipidsProfile: {
          type: Type.OBJECT,
          properties: {
            hdlLevel: { type: Type.STRING, enum: ['favorable', 'average', 'unfavorable'] },
            ldlLevel: { type: Type.STRING, enum: ['favorable', 'average', 'unfavorable'] },
            triglyceridesLevel: { type: Type.STRING, enum: ['favorable', 'average', 'unfavorable'] },
            triglyceridesMedDiet: { type: Type.STRING, enum: ['favorable', 'average', 'unfavorable'] },
            omega6Level: { type: Type.STRING, enum: ['favorable', 'average', 'unfavorable'] },
          },
          description: '24Genetics Biomarkers section (HDL, LDL, Triglycerides, TG-Med Diet, Omega-6)'
        },
        pathologiesAndIntolerances: {
          type: Type.OBJECT,
          properties: {
            lactose: { type: Type.STRING, enum: ['favorable', 'average', 'unfavorable'] },
            coeliacNonHla: { type: Type.STRING, enum: ['favorable', 'average', 'unfavorable'] },
            daoHistamine: { type: Type.STRING, enum: ['favorable', 'average', 'unfavorable'] },
            type2Diabetes: { type: Type.STRING, enum: ['favorable', 'average', 'unfavorable'] },
            hypothyroidism: { type: Type.STRING, enum: ['favorable', 'average', 'unfavorable'] },
            saltHypertension: { type: Type.STRING, enum: ['favorable', 'average', 'unfavorable'] },
          },
          description: '24Genetics Pathologies & Intolerances section (MCM6, Coeliac non-HLA, AOC1 DAO, T2D, Hypothyroidism, Salt BP)'
        },
        vitaminD: {
          type: Type.STRING,
          enum: ['reduced_assimilation', 'normal'],
          description: 'Vitamin D genetic predisposition (GC gene in 24Genetics Nutrition)'
        },
        folateB9: {
          type: Type.STRING,
          enum: ['impaired_methylation', 'normal'],
          description: 'Folate / Vitamin B9 & Homocysteine genetic predisposition (MTHFR)'
        },
        vitaminESupplementation: {
          type: Type.STRING,
          enum: ['abnormal_response', 'normal'],
          description: 'Vitamin E response to supplementation (ZPR1 / CYP4F2)'
        },
        microbiotaAndGut: {
          type: Type.OBJECT,
          properties: {
            lactoseIntolerance: { type: Type.STRING, description: 'Lactase MCM6 status' },
            gutMicrobiomeTendency: { type: Type.STRING, description: 'Digestive/DAO/Lactose barrier summary' },
            mucosalPermeabilityRisk: { type: Type.STRING, description: 'Digestive tolerance predisposition' }
          },
          description: 'Digestive tolerance and intolerance predispositions strictly from 24Genetics Nutrition'
        },
        concreteDietGuidelines: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Concrete, actionable dietary rules for the patient based exclusively on 24Genetics Nutrition markers'
        },
        clinicalNutrigenomicNotes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3 to 5 key clinical nutrigenomic conclusions for personalized nutrition & compounding design'
        }
      },
      required: [
        'patientName',
        'sampleCode',
        'effectiveDietType',
        'predispositionToOverweight',
        'carbSensitivity',
        'caffeineAnxiety',
        'concreteDietGuidelines',
        'clinicalNutrigenomicNotes'
      ]
    };

    const prompt = `You are a medical geneticist and compounding pharmacist from the Atlas Health clinical genomics team evaluating a 24Genetics Nutrition 2.0 DNA report.
Use ONLY information actually present in the uploaded 24Genetics PDF. Do NOT invent genes that are not printed in the document (for example, do not fabricate CYP1A2 or VDR if they are absent).
Carefully inspect Section 2 "Summary" and all 5 categories ("Diet and weight", "Pathologies and intolerances", "Vitamins and minerals", "Biomarkers", "Other").
Extract:
1. Patient name and sample ID.
2. Most effective diet type (mediterranean, high_protein, low_carb, low_fat, or balanced).
3. Weight, appetite, emotional eating, snacking, sweet tooth, carbohydrate/fat intake predispositions.
4. Pathologies & intolerances: Lactose (MCM6), Coeliac (non-HLA polygenic), DAO histamine (AOC1), Type 2 diabetes, Hypothyroidism, Salt-sensitive hypertension (AGT/AGTR1/ADD1/SLC4A5).
5. Biomarkers: HDL, LDL, Triglycerides, Triglycerides & Mediterranean Diet, Omega-6.
6. Vitamins & minerals: Vitamin D (GC), Folate/Homocysteine (MTHFR), Vitamin E supplementation response (ZPR1/CYP4F2).
7. Caffeine anxiety (ADORA2A) and Caffeine addiction/consumption (GCKR/ABCG2/POR).
8. 4-5 concrete dietary instructions and 3-5 clinical notes strictly anchored to 24Genetics markers.`;

    const { text } = await generateWithResilientGemini({
      tier: AI_TIER.REASONING,
      aiClient: ai,
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: buffer.toString('base64')
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: schema,
        temperature: 0.1
      }
    });

    if (!text) {
      throw new Error('Could not extract nutrigenomic data from 24Genetics document.');
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
      parsed = JSON.parse(cleaned);
    }

    return NextResponse.json({
      success: true,
      source: '24genetics_extracted',
      fileName: file.name,
      patientName: parsed.patientName || 'Patient',
      sampleCode: parsed.sampleCode || '24G-DNA',
      reportType: '24Genetics Nutrition Report',
      dietAndWeight: {
        effectiveDietType: parsed.effectiveDietType || 'low_carb',
        predispositionToOverweight: parsed.predispositionToOverweight || 'high',
        easeOfWeightLoss: parsed.easeOfWeightLoss || 'moderate',
        emotionalEating: parsed.emotionalEating || 'high',
        snackingTendency: parsed.snackingTendency || 'high',
        sweetTooth: parsed.sweetTooth || 'high',
        carbSensitivity: parsed.carbSensitivity || 'high',
        fatSensitivity: parsed.fatSensitivity || 'normal',
        hypocaloricAppetite: 'high'
      },
      metabolism: {
        caffeineAnxiety: parsed.caffeineAnxiety || 'moderate',
        caffeineAddiction: parsed.caffeineAddiction || 'low',
        saltSensitivity: parsed.pathologiesAndIntolerances?.saltHypertension || 'average'
      },
      lipidsProfile: parsed.lipidsProfile || null,
      pathologiesAndIntolerances: parsed.pathologiesAndIntolerances || null,
      vitaminDeficiencies: {
        vitaminD: parsed.vitaminD || 'normal',
        folateB9: parsed.folateB9 || 'normal',
        vitaminESupplementation: parsed.vitaminESupplementation || 'normal',
      },
      clinicalNutrigenomicNotes: parsed.clinicalNutrigenomicNotes || []
    });
  } catch (error) {
    console.error('[parse-24genetics] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Error parsing 24Genetics report.' },
      { status: 500 }
    );
  }
}

