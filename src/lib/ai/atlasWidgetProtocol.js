/**
 * @fileoverview Atlas Generative UI protocol (isomorphic: server + client).
 *
 * The model never emits raw HTML. Instead it may embed small, typed JSON blocks
 * fenced as ```atlas-widget … ``` which the client validates and renders with
 * whitelisted React components (calculator, protocol comparison, titration timeline).
 * Anything that fails validation is silently dropped, so a malformed block can
 * never break the chat or inject markup.
 */

export const ATLAS_WIDGET_TYPES = ['dose_calculator', 'protocol_compare', 'titration_timeline'];

export const ATLAS_WIDGET_SYSTEM_INSTRUCTION = `

[GENERATIVE UI WIDGETS — OPTIONAL, MAX 1 PER RESPONSE]
When (and only when) it materially helps, append ONE interactive widget at the END of your answer as a fenced block:
\`\`\`atlas-widget
{ ...json... }
\`\`\`
Allowed widgets (strict JSON, numbers as numbers, no comments):
1. Reconstitution / U-100 dosing (use when discussing vial reconstitution, syringe units or pen clicks):
   {"type":"dose_calculator","compound":"BPC-157","vialMg":5,"bacWaterMl":2,"doseMcg":250,"device":"syringe"}
   device is "syringe" (U-100 insulin syringe) or "pen" (pre-filled U-100 pen; 1 click = 0.01 mL).
2. Side-by-side comparison of 2–3 protocols or formulations:
   {"type":"protocol_compare","title":"Recovery options","options":[{"name":"...","route":"SubQ","duration":"6 weeks","dose":"250 mcg daily","monitoring":"CRP, CK","note":"...","href":"/proto/slug","compound":"BPC-157","dosage":"5mg"}]}
3. Titration / escalation schedule:
   {"type":"titration_timeline","title":"Tirzepatide titration","compound":"Tirzepatide","phases":[{"label":"Weeks 1–4","dose":"2.5 mg weekly","note":"Tolerance phase"}]}
Rules: always write the full textual answer first; the widget complements it. Only use public routes in "href". Never put prices, supplier names or patient identifiers inside widgets. Omit the widget if the data is uncertain.`;

const WIDGET_BLOCK_RE = /```atlas-widget\s*([\s\S]*?)```/gi;

const str = (v, max = 160) => (v == null ? '' : String(v).replace(/[<>]/g, '').trim().slice(0, max));
const num = (v, min, max) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return Math.min(max, Math.max(min, n));
};
const safeHref = (v) => {
  const s = str(v, 200);
  return /^\/(proto|p|product|catalog|calculator|what-are-peptides)(\/[a-z0-9\-_/]*)?$/i.test(s) ? s : '';
};

function validateWidget(raw) {
  if (!raw || typeof raw !== 'object' || !ATLAS_WIDGET_TYPES.includes(raw.type)) return null;

  if (raw.type === 'dose_calculator') {
    const vialMg = num(raw.vialMg, 0.1, 1000);
    const bacWaterMl = num(raw.bacWaterMl, 0.1, 30);
    const doseMcg = num(raw.doseMcg, 1, 100000);
    if (!vialMg || !bacWaterMl || !doseMcg) return null;
    return {
      type: 'dose_calculator',
      compound: str(raw.compound, 60) || 'Peptide',
      vialMg,
      bacWaterMl,
      doseMcg,
      device: raw.device === 'pen' ? 'pen' : 'syringe',
    };
  }

  if (raw.type === 'protocol_compare') {
    const options = (Array.isArray(raw.options) ? raw.options : [])
      .slice(0, 3)
      .map((o) => ({
        name: str(o?.name, 80),
        route: str(o?.route, 40),
        duration: str(o?.duration, 40),
        dose: str(o?.dose, 80),
        monitoring: str(o?.monitoring, 120),
        note: str(o?.note, 160),
        href: safeHref(o?.href),
        compound: str(o?.compound, 60),
        dosage: str(o?.dosage, 40),
      }))
      .filter((o) => o.name);
    if (options.length < 2) return null;
    return { type: 'protocol_compare', title: str(raw.title, 80), options };
  }

  if (raw.type === 'titration_timeline') {
    const phases = (Array.isArray(raw.phases) ? raw.phases : [])
      .slice(0, 8)
      .map((p) => ({ label: str(p?.label, 40), dose: str(p?.dose, 60), note: str(p?.note, 120) }))
      .filter((p) => p.label && p.dose);
    if (phases.length < 2) return null;
    return { type: 'titration_timeline', title: str(raw.title, 80), compound: str(raw.compound, 60), phases };
  }

  return null;
}

/**
 * Splits an AI reply into clean text + validated widgets.
 * @param {string} text
 * @returns {{ text: string, widgets: Array<object> }}
 */
export function extractAtlasWidgets(text) {
  if (!text || typeof text !== 'string' || !text.includes('atlas-widget')) {
    return { text: text || '', widgets: [] };
  }
  const widgets = [];
  const cleaned = text.replace(WIDGET_BLOCK_RE, (_, body) => {
    try {
      const w = validateWidget(JSON.parse(String(body).trim()));
      if (w && widgets.length < 1) widgets.push(w);
    } catch {
      // Malformed widget JSON → dropped silently
    }
    return '';
  });
  // Also drop an unterminated trailing block (truncated generations)
  const finalText = cleaned.replace(/```atlas-widget[\s\S]*$/i, '').trim();
  return { text: finalText, widgets };
}

/**
 * Pure U-100 math shared by the calculator widget (and unit-testable).
 */
export function computeU100Dose({ vialMg, bacWaterMl, doseMcg }) {
  const concentrationMgPerMl = vialMg / bacWaterMl;
  const volumeMl = doseMcg / 1000 / concentrationMgPerMl;
  const units = volumeMl * 100; // U-100: 100 units = 1 mL; pen: 1 click = 1 unit = 0.01 mL
  const dosesPerVial = Math.floor((vialMg * 1000) / doseMcg);
  return {
    concentrationMgPerMl,
    concentrationMcgPerUnit: (concentrationMgPerMl * 1000) / 100,
    volumeMl,
    units,
    clicks: Math.round(units),
    dosesPerVial,
  };
}
