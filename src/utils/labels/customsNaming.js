/**
 * Customs-safe naming & date formatting for Shipping labels (pure functions, no React).
 * STRICT OPERATIONAL RULE: All Shipping Label suggestions belong strictly to the
 * Hair Care / Hair Vitamins family (e.g., "Hair Vitamins 60 caps", "Hair Mask 60ml").
 * Generic botanical/nutricosmetic names are deprecated and never suggested.
 */
import { parseFlexibleLabelDate } from '../../constants/labelDateRules.js';
import { getLegacyLabelSuggestions } from '../legacyLabels.js';

export const DEPRECATED_BOTANICAL_SHIPPING_RE =
  /\b(botanical|nutricosmetic|daily\s+wellness|lipid\s+balancing|phytosterol|rejuvenating\s+dermal|cellular\s+longevity|exfoliating\s+botanical|multi-fruit|biochemical\s+peptide|bio-nutrient|protective\s+amino|essential\s+nutrient\s+scalp|dermal\s+botanical|metabolic\s+nutrient|botanical\s+enzyme|protective\s+botanical|precision\s+dermal|cosmetic\s+serum\s+cartridge|cosmetic\s+ampoule|isotonic\s+saline)\b/i;

/**
 * Returns true if a shippingTitle contains deprecated botanical/nutricosmetic naming.
 */
export function isDeprecatedBotanicalShippingTitle(title = '') {
  return DEPRECATED_BOTANICAL_SHIPPING_RE.test(String(title || '').trim());
}

/**
 * Formats dates for customs and shipping bottle labels (e.g. "30 September 2026" or "September 2027").
 */
export function formatCustomsDate(dateStr, style = 'full') {
  if (!dateStr) return style === 'bud' ? 'September 2027' : '30 September 2026';

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const parsed = parseFlexibleLabelDate(dateStr);
  if (parsed) {
    const monthName = MONTHS[parsed.month - 1];
    if (style === 'bud' || parsed.monthOnly) {
      return `${monthName} ${parsed.year}`;
    }
    return `${parsed.day} ${monthName} ${parsed.year}`;
  }

  const str = String(dateStr).trim();
  if (/[a-zA-Z]{3,}/.test(str)) return str;
  return str;
}

/**
 * Generates Hair-family customs-friendly shipping label suggestions.
 * Delegates strictly to getLegacyLabelSuggestions so all shipping names
 * stay consistent with Hair Vitamins / Hair Mask / Hair Serum / Hair Lotion / Hair Shampoo.
 */
export function getCustomsFriendlySuggestions(item = {}, siblingItems = []) {
  const suggestions = getLegacyLabelSuggestions(item, siblingItems);
  return suggestions.length > 0 ? suggestions : ['Hair Vitamins 60 caps', 'Hair Mask 60ml', 'Hair Serum 60ml'];
}

export function getCustomsFriendlyDefault(item = {}, siblingItems = []) {
  const suggestions = getCustomsFriendlySuggestions(item, siblingItems);
  return suggestions[0] || 'Hair Vitamins 60 caps';
}

const RISK_TERMS = [
  'rx', 'prescription', 'pharmaceutical', 'pharmacy compounded', 'compounded', 'compounding',
  'drug', 'medicine', 'medication', 'medicinal', 'api', 'injection', 'injectable',
  'formula medica', 'fórmula médica', 'receta', 'medicamento', 'fármaco', 'farmaco'
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Detects wording that can trigger customs retention on a Shipping label.
 * @param {object} item  label data (uses shippingTitle, directions, storage, apis)
 * @returns {{ field: string, term: string }[]} list of findings (empty = clean)
 */
export function findCustomsRisks(item = {}) {
  const fields = {
    shippingTitle: item.shippingTitle || item.shippingName || getCustomsFriendlyDefault(item),
    directions: item.directions || item.instructions || '',
    storage: item.storage || ''
  };

  const ingredientNames = (Array.isArray(item.apis) ? item.apis : [])
    .map((a) => (typeof a === 'string' ? a.split(':')[0] : (a.drugName || a.drug || a.name || '')))
    .map((n) => String(n).trim().toLowerCase())
    .filter((n) => n.length >= 4);

  const terms = [...RISK_TERMS, ...ingredientNames];
  const findings = [];
  Object.entries(fields).forEach(([field, value]) => {
    const text = String(value || '').toLowerCase();
    if (!text) return;
    terms.forEach((term) => {
      if (new RegExp(`(^|[^a-záéíóúñ])${escapeRe(term)}([^a-záéíóúñ]|$)`, 'i').test(text)) {
        findings.push({ field, term });
      }
    });
  });
  return findings;
}
