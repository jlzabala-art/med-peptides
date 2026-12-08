// Server-only editorial image generator for Atlas Clinical Journal.
// Produces natural, magazine-grade photography (never plastic AI 3D renders).
import { GoogleGenAI } from '@google/genai';
import sharp from 'sharp';

const IMAGE_MODELS = [
  'gemini-2.5-flash-image',
  'gemini-3.1-flash-image-preview',
  'gemini-3-pro-image-preview',
  'gemini-3.1-flash-lite-image',
];

const EDITORIAL_STYLES = [
  (topic) =>
    `Authentic editorial macro photograph shot on a Leica SL2 with an 85mm f/2.8 lens in soft natural window light inside a Swiss compounding laboratory, subtly representing "${topic}". Clear borosilicate glass vials, brushed stainless steel tray, subtle natural reflections and realistic micro-textures, muted slate-navy and clinical off-white palette, gentle analog film grain, shallow depth of field. Strictly NO text, NO labels, NO logos, NO neon glow, NO 3D CGI spheres, NO people.`,
  (topic) =>
    `Editorial architectural and still-life photograph of a quiet European medical research suite, subtly evoking "${topic}". Soft overcast morning daylight through frosted glass, travertine stone worktop, dark walnut and matte steel instruments, calm institutional atmosphere, Hasselblad medium format realism, natural shadows. Strictly NO text, NO letters, NO numbers, NO people, NO sci-fi glow.`,
  (topic) =>
    `Authentic scientific journal cover photograph (Nature / NEJM editorial style) showing optical phase-contrast microscopy of organic crystalline and lipid structures in muted deep teal, slate blue, and warm ivory tones, subtly representing "${topic}". Real optical glass depth, subtle natural lens vignette, organic asymmetry. Strictly NO text, NO watermarks, NO cartoonish 3D renders.`,
  (topic) =>
    `Documentary editorial photograph of a modern cleanroom pharmacy workbench, subtly related to "${topic}". Frosted amber and clear glass ampoules arranged naturally on cool stone, stainless steel precision pipette, diffused natural daylight, realistic shadows and subtle film grain, restrained editorial color grading. Strictly NO text, NO printed labels, NO logos, NO people.`,
];

export function buildEditorialImagePrompt(title = '', styleIndex = null) {
  const idx =
    typeof styleIndex === 'number'
      ? Math.abs(styleIndex) % EDITORIAL_STYLES.length
      : Math.floor(Math.random() * EDITORIAL_STYLES.length);
  return EDITORIAL_STYLES[idx](String(title || 'clinical peptide research').slice(0, 140));
}

/**
 * Generate a 1280x720 (16:9) editorial photograph buffer and apply subtle
 * natural color grading via sharp so it looks like real editorial photography.
 */
export async function generateEditorialHeroBuffer({ title, apiKey, styleIndex = null } = {}) {
  const resolvedKey = apiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY;
  if (!resolvedKey) throw new Error('GEMINI_API_KEY is not configured');

  const ai = new GoogleGenAI({ apiKey: resolvedKey });
  const prompt = buildEditorialImagePrompt(title, styleIndex);
  let rawBuffer = null;
  let modelUsed = null;
  let lastError = null;

  for (const model of IMAGE_MODELS) {
    try {
      const resp = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseModalities: ['IMAGE'],
          imageConfig: { aspectRatio: '16:9' },
        },
      });
      const parts = resp?.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p) => p?.inlineData?.data);
      if (imgPart?.inlineData?.data) {
        rawBuffer = Buffer.from(imgPart.inlineData.data, 'base64');
        modelUsed = model;
        break;
      }
    } catch (err) {
      lastError = err;
      console.warn(`[EditorialImage] Model ${model} failed:`, err?.message || err);
    }
  }

  if (!rawBuffer) {
    throw lastError || new Error('All editorial image models failed');
  }

  // Subtle editorial color grading: slightly desaturated, crisp 1280x720 JPEG
  const buffer = await sharp(rawBuffer)
    .resize(1280, 720, { fit: 'cover', position: 'centre' })
    .modulate({ saturation: 0.9, brightness: 0.98 })
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();

  return { buffer, modelUsed };
}
