/**
 * Canonical GMP Label Chronological Date Rules (Single Source of Truth)
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure ESM module (zero React / Firebase / Next.js dependencies) used across:
 *  - Label Studio editor & preset offsets (PharmacyLabelsModal, BatchLotBudPopover)
 *  - Pre-flight & SVG render guards (LabelsPreflightBar, PharmapolisLabelSvg)
 *  - Label resolution & persistence (pharmapolisLabelsMap, /api/labels/save)
 *
 * Hard clinical invariant:
 *   Use-by date / BUD (expDate / expiryDate / bud) MUST be strictly AFTER
 *   Date of preparation (prodDate / mfgDate).
 */

const MONTH_NAMES_FULL = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

const MONTH_NAMES_SHORT = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
];

const MONTH_NAMES_DISPLAY = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function buildUtcDateRecord(year, month, day, monthOnly = false) {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  if (y < 1900 || y > 2150 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  const iso = `${y}-${pad2(m)}-${pad2(d)}`;
  const dmy = `${pad2(d)}-${pad2(m)}-${y}`;
  return {
    year: y,
    month: m,
    day: d,
    monthOnly,
    iso,
    dmy,
    timeMs: dt.getTime(),
  };
}

function resolveMonthNumber(token = '') {
  const clean = String(token || '').trim().toLowerCase().replace(/\./g, '');
  if (!clean) return 0;
  const fullIdx = MONTH_NAMES_FULL.indexOf(clean);
  if (fullIdx >= 0) return fullIdx + 1;
  const shortIdx = MONTH_NAMES_SHORT.indexOf(clean.slice(0, 3));
  if (shortIdx >= 0) return shortIdx + 1;
  return 0;
}

/**
 * Parses flexible pharmacy date formats into a normalized UTC date descriptor:
 *  - YYYY-MM-DD / YYYY/MM/DD (with optional ISO timestamp suffix)
 *  - DD-MM-YYYY / DD/MM/YYYY / DD.MM.YYYY
 *  - Firestore Timestamp objects ({ _seconds } or { seconds } or Date)
 *  - Natural text ("07 July 2026", "July 7, 2026", "January 2026")
 *
 * Note on month-year strings like "January 2026":
 *   Represented as the last day of that month (monthOnly: true) so comparing
 *   "January 2026" against "07 July 2026" accurately detects BUD < Mfg.
 */
export function parseFlexibleLabelDate(raw) {
  if (!raw) return null;

  if (raw instanceof Date) {
    if (Number.isNaN(raw.getTime())) return null;
    return buildUtcDateRecord(raw.getUTCFullYear(), raw.getUTCMonth() + 1, raw.getUTCDate());
  }

  if (typeof raw === 'object') {
    if (typeof raw.toDate === 'function') {
      return parseFlexibleLabelDate(raw.toDate());
    }
    const secs = raw._seconds ?? raw.seconds;
    if (typeof secs === 'number' && Number.isFinite(secs)) {
      const dt = new Date(secs * 1000);
      return buildUtcDateRecord(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
    }
    return null;
  }

  const s = String(raw).trim();
  if (!s) return null;

  // YYYY-MM-DD (or ISO timestamp)
  const ymd = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/);
  if (ymd) {
    return buildUtcDateRecord(ymd[1], ymd[2], ymd[3]);
  }

  // DD-MM-YYYY / DD/MM/YYYY / DD.MM.YYYY
  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) {
    const first = Number(dmy[1]);
    const second = Number(dmy[2]);
    const year = Number(dmy[3]);
    // Guard MM/DD/YYYY only if second > 12 (otherwise DD-MM-YYYY is canonical EU/pharmacy standard)
    if (second > 12 && first >= 1 && first <= 12) {
      return buildUtcDateRecord(year, first, second);
    }
    return buildUtcDateRecord(year, second, first);
  }

  // "07 July 2026"
  const dayMonthYear = s.match(/^(\d{1,2})\s+([A-Za-z]+)\.?,?\s+(\d{4})$/);
  if (dayMonthYear) {
    const m = resolveMonthNumber(dayMonthYear[2]);
    if (m) return buildUtcDateRecord(dayMonthYear[3], m, dayMonthYear[1]);
  }

  // "July 07, 2026"
  const monthDayYear = s.match(/^([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})$/);
  if (monthDayYear) {
    const m = resolveMonthNumber(monthDayYear[1]);
    if (m) return buildUtcDateRecord(monthDayYear[3], m, monthDayYear[2]);
  }

  // "January 2026" (month-year BUD format) -> last valid day of that month
  const monthYear = s.match(/^([A-Za-z]+)\.?\s+(\d{4})$/);
  if (monthYear) {
    const m = resolveMonthNumber(monthYear[1]);
    const y = Number(monthYear[2]);
    if (m && y >= 1900 && y <= 2150) {
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      return buildUtcDateRecord(y, m, lastDay, true);
    }
  }

  return null;
}

export function formatIsoToDmy(raw) {
  const parsed = parseFlexibleLabelDate(raw);
  return parsed ? parsed.dmy : String(raw || '').trim();
}

/**
 * Formats any supported label date (ISO YYYY-MM-DD, timestamp, Firestore Timestamp,
 * DD-MM-YYYY, or Month YYYY) into clinical EU GMP DD-MM-YYYY display format,
 * preserving explicit month-year BUD strings like "November 2027".
 */
export function formatLabelDateDmy(raw, fallback = '') {
  const fallbackFormatted = fallback ? formatLabelDateDmy(fallback, '') : '';
  if (raw === undefined || raw === null || raw === '') {
    return fallbackFormatted;
  }
  const str = String(raw).trim();
  if (!str) {
    return fallbackFormatted;
  }
  const parsed = parseFlexibleLabelDate(raw);
  if (parsed) {
    if (parsed.monthOnly) {
      return `${MONTH_NAMES_DISPLAY[parsed.month - 1]} ${parsed.year}`;
    }
    return parsed.dmy;
  }
  return str || fallbackFormatted;
}

export function getTodayIsoDate(now = new Date()) {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

/**
 * Adds N calendar days from an anchor date (defaults to today if baseDate is omitted/invalid).
 * Always returns canonical YYYY-MM-DD.
 */
export function addDaysToDate(baseDate, days = 180) {
  const safeDays = Number.isFinite(Number(days)) ? Math.round(Number(days)) : 180;
  const parsed = parseFlexibleLabelDate(baseDate) || parseFlexibleLabelDate(getTodayIsoDate());
  const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  dt.setUTCDate(dt.getUTCDate() + safeDays);
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function addMonthsToDate(baseDate, months = 6) {
  const safeMonths = Number.isFinite(Number(months)) ? Math.round(Number(months)) : 6;
  const parsed = parseFlexibleLabelDate(baseDate) || parseFlexibleLabelDate(getTodayIsoDate());
  const targetMonthZero = parsed.month - 1 + safeMonths;
  const targetYear = parsed.year + Math.floor(targetMonthZero / 12);
  const normMonthZero = ((targetMonthZero % 12) + 12) % 12;
  const maxDayInMonth = new Date(Date.UTC(targetYear, normMonthZero + 1, 0)).getUTCDate();
  const clampedDay = Math.min(parsed.day, maxDayInMonth);
  return `${targetYear}-${pad2(normMonthZero + 1)}-${pad2(clampedDay)}`;
}

export function getNextDayIso(mfgDate) {
  return addDaysToDate(mfgDate, 1);
}

/**
 * Validates that Use-by date / BUD is strictly after Date of preparation.
 */
export function validateLabelDates(label = {}, options = {}) {
  const rawMfg = label?.prodDate || label?.mfgDate || '';
  const rawExp = label?.expDate || label?.expiryDate || label?.bud || '';
  const mfg = parseFlexibleLabelDate(rawMfg);
  const exp = parseFlexibleLabelDate(rawExp);

  const defaultDays = Number.isFinite(Number(options.defaultDays)) ? Number(options.defaultDays) : 180;
  const todayParsed = parseFlexibleLabelDate(options.todayIso || getTodayIsoDate());

  if (mfg && exp && exp.timeMs <= mfg.timeMs) {
    return {
      valid: false,
      code: 'BUD_BEFORE_OR_EQUAL_MFG',
      messageEn: `Use-by date / BUD (${exp.iso}) must be strictly after Date of preparation (${mfg.iso}).`,
      messageEs: `La fecha de caducidad / BUD (${exp.dmy}) debe ser estrictamente posterior a la fecha de fabricación (${mfg.dmy}).`,
      mfgIso: mfg.iso,
      mfgDmy: mfg.dmy,
      expIso: exp.iso,
      expDmy: exp.dmy,
      suggestedExpIso: addDaysToDate(mfg.iso, defaultDays),
      suggestedExpDmy: formatIsoToDmy(addDaysToDate(mfg.iso, defaultDays)),
      isExpiredToday: Boolean(todayParsed && exp.timeMs < todayParsed.timeMs),
    };
  }

  return {
    valid: true,
    code: 'OK',
    messageEn: '',
    messageEs: '',
    mfgIso: mfg?.iso || '',
    mfgDmy: mfg?.dmy || '',
    expIso: exp?.iso || '',
    expDmy: exp?.dmy || '',
    suggestedExpIso: mfg ? addDaysToDate(mfg.iso, defaultDays) : addDaysToDate(null, defaultDays),
    suggestedExpDmy: formatIsoToDmy(mfg ? addDaysToDate(mfg.iso, defaultDays) : addDaysToDate(null, defaultDays)),
    isExpiredToday: Boolean(exp && todayParsed && exp.timeMs < todayParsed.timeMs),
  };
}

/**
 * Enforces chronological integrity when loading/hydrating historical labels:
 * if expDate <= prodDate (or expDate is missing), repairs it to prodDate + defaultDays
 * formatted in DMY (standard clinical label format) unless preserveIso is true.
 */
export function enforceValidLabelDates(label = {}, options = {}) {
  const defaultDays = Number.isFinite(Number(options.defaultDays)) ? Number(options.defaultDays) : 365;
  const format = options.format === 'iso' ? 'iso' : 'dmy';
  const rawMfg = label?.prodDate || label?.mfgDate || '';
  const rawExp = label?.expDate || label?.expiryDate || label?.bud || '';

  const mfg = parseFlexibleLabelDate(rawMfg);
  const exp = parseFlexibleLabelDate(rawExp);

  if (!mfg) {
    return {
      prodDate: rawMfg,
      expDate: rawExp,
      autoCorrected: false,
    };
  }

  const formatDate = (desc) => (format === 'iso' ? desc.iso : desc.dmy);

  if (!exp || exp.timeMs <= mfg.timeMs) {
    const repairedIso = addDaysToDate(mfg.iso, defaultDays);
    const repaired = parseFlexibleLabelDate(repairedIso);
    return {
      prodDate: formatDate(mfg),
      expDate: repaired ? formatDate(repaired) : repairedIso,
      autoCorrected: true,
    };
  }

  return {
    prodDate: formatDate(mfg),
    expDate: rawExp ? String(rawExp).trim() : formatDate(exp),
    autoCorrected: false,
  };
}
