#!/usr/bin/env node
/**
 * Golden Rules Automated Audit (`npm run audit:rules`)
 * ─────────────────────────────────────────────────────────────────────────────
 * Enforces key architectural invariants from .agents/AGENTS.md in CI & local:
 *  FAILS (exit 1) on:
 *   1. Duplicate rule numbers in .agents/AGENTS.md
 *   2. Any window.confirm() / window.alert() in src/ (Rules #10, #25)
 *   3. Any ad-hoc <header> tag in src/app/ (Rule #63)
 *  REPORTS (inventory) on:
 *   4. Raw <table> tags outside DataTable.jsx / PDF / print / email templates (Rule #3)
 *   5. Client-root page.jsx files ("use client" at route root, Rule #21)
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) files.push(full);
  }
  return files;
}

// 1. Check AGENTS.md for duplicate rule numbers
const agentsPath = path.join(ROOT, '.agents', 'AGENTS.md');
const agentsText = fs.readFileSync(agentsPath, 'utf8');
const ruleNums = [...agentsText.matchAll(/^## (\d+)\. /gm)].map((m) => Number(m[1]));
const seen = new Set();
const dupes = [];
for (const n of ruleNums) {
  if (seen.has(n)) dupes.push(n);
  seen.add(n);
}

// 2. Scan src/
const srcFiles = walk(path.join(ROOT, 'src'));
const nativeDialogs = [];
const rawTables = [];
const bespokeHeaders = [];
const clientRootPages = [];
const supplierLeaks = [];

const PUBLIC_WHITE_LABEL_PATHS = [
  'src/app/p/',
  'src/app/pricing/',
  'src/app/guides/',
  'src/app/vials/',
  'src/app/catalog/',
  'src/app/collection/',
  'src/components/product/',
  'src/components/ui/HelpDrawer.jsx',
];

for (const file of srcFiles) {
  const rel = path.relative(ROOT, file);
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n');

  if (/^src\/app\/.*\/page\.(js|jsx|ts|tsx)$/.test(rel)) {
    const head = lines.slice(0, 5).join('\n');
    if (/['"]use client['"]/.test(head)) {
      clientRootPages.push(rel);
    }
  }

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    const ln = i + 1;

    if (
      !trimmed.startsWith('//') &&
      !trimmed.startsWith('*') &&
      /\bwindow\.(confirm|alert)\s*\(/.test(line)
    ) {
      nativeDialogs.push(`${rel}:${ln}`);
    }
    if (
      !trimmed.startsWith('//') &&
      !trimmed.startsWith('*') &&
      /<table[\s>]/.test(line) &&
      !line.includes('role="presentation"') &&
      !(lines[i - 1] && lines[i - 1].includes('no-restricted-syntax')) &&
      !rel.includes('DataTable') &&
      !rel.includes('pdf') &&
      !rel.includes('Pdf') &&
      !rel.includes('print') &&
      !rel.includes('Print') &&
      !rel.includes('email') &&
      !rel.includes('Email') &&
      !rel.includes('Mailer') &&
      !rel.includes('Notifier') &&
      !rel.includes('Generator') &&
      !rel.includes('/api/')
    ) {
      rawTables.push(`${rel}:${ln}`);
    }
    if (rel.startsWith('src/app/') && /<header[\s>]/.test(line)) {
      bespokeHeaders.push(`${rel}:${ln}`);
    }
    if (
      PUBLIC_WHITE_LABEL_PATHS.some((prefix) => rel.startsWith(prefix)) &&
      !trimmed.startsWith('import ') &&
      !trimmed.startsWith('//') &&
      !trimmed.startsWith('*') &&
      /['"`][^'"`]*pharmapolis[^'"`]*['"`]/i.test(line) &&
      !/getAllPharmapolis|isPharmapolisPelletSlug|getPharmapolis|enrichedPharmapolisProducts/i.test(line) &&
      !/['"`](supplier-pharmapolis|pharmapolis|pharmapolis-hormone-|pharmapolis-hrt|pharmapolis_all|pharmapolis_bulk)['"`]/i.test(line)
    ) {
      supplierLeaks.push(`${rel}:${ln}`);
    }
  });
}

console.log('=== Atlas Golden Rules Audit ===');
console.log(`Total rules in AGENTS.md : ${ruleNums.length} (duplicates: ${dupes.length})`);
console.log(`window.confirm/alert     : ${nativeDialogs.length} (enforced = 0)`);
console.log(`Ad-hoc <header> in app/  : ${bespokeHeaders.length} (enforced = 0)`);
console.log(`Supplier leaks (Rule #73): ${supplierLeaks.length} (enforced = 0)`);

// 3. Enforce canonical CSS button SSOT (no global .gcp-btn-primary/.gcp-btn-secondary redefinitions outside gcp-theme.css / mobile.css)
const cssBtnCollisions = [];
function walkCss(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkCss(full);
    else if (entry.name.endsWith('.css')) {
      const rel = path.relative(ROOT, full);
      if (rel === 'src/styles/gcp-theme.css' || rel === 'src/styles/mobile.css') continue;
      const lines = fs.readFileSync(full, 'utf8').split('\n');
      lines.forEach((line, i) => {
        if (/^\s*\.gcp-btn-(primary|secondary)\b/.test(line)) {
          cssBtnCollisions.push(`${rel}:${i + 1}`);
        }
      });
    }
  }
}
walkCss(path.join(ROOT, 'src'));

// 4. Enforce canonical brand domain across all src/ & manifest.json (no legacy atlas-services.com)
const legacyBrandRefs = [];
for (const file of srcFiles) {
  const rel = path.relative(ROOT, file);
  const text = fs.readFileSync(file, 'utf8');
  if (/atlas-services\.com/i.test(text)) {
    legacyBrandRefs.push(rel);
  }
}
const manifestFull = path.join(ROOT, 'public/manifest.json');
if (fs.existsSync(manifestFull) && /atlas-services\.com/i.test(fs.readFileSync(manifestFull, 'utf8'))) {
  legacyBrandRefs.push('public/manifest.json');
}

// 5. Enforce @/lib/icons export integrity (prevents Turbopack build failures on missing icon exports)
const missingIconImports = [];
const iconsFile = path.join(ROOT, 'src/lib/icons.js');
if (fs.existsSync(iconsFile)) {
  const iconsSource = fs.readFileSync(iconsFile, 'utf8');
  const exportedIcons = new Set([
    ...[...iconsSource.matchAll(/export\s+\{\s*default\s+as\s+(\w+)\s*\}/g)].map((m) => m[1]),
    ...[...iconsSource.matchAll(/export\s+(?:const|function|let|var)\s+(\w+)/g)].map((m) => m[1]),
  ]);
  for (const file of srcFiles) {
    const rel = path.relative(ROOT, file);
    if (rel === 'src/lib/icons.js') continue;
    const text = fs.readFileSync(file, 'utf8');
    const importMatches = text.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]@\/lib\/icons['"]/g);
    for (const m of importMatches) {
      const names = m[1]
        .split(',')
        .map((s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').trim())
        .filter(Boolean)
        .map((s) => s.split(/\s+as\s+/)[0].trim());
      for (const name of names) {
        if (name && !exportedIcons.has(name)) {
          missingIconImports.push(`${rel} -> ${name}`);
        }
      }
    }
  }
}

console.log(`CSS .gcp-btn-* collisions: ${cssBtnCollisions.length} (enforced = 0)`);
console.log(`Legacy brand domain SSOT : ${legacyBrandRefs.length} (enforced = 0)`);
console.log(`Missing @/lib/icons exp. : ${missingIconImports.length} (enforced = 0)`);
console.log(`Raw <table> (non-PDF)    : ${rawTables.length} (inventory)`);
console.log(`Client-root page.jsx     : ${clientRootPages.length} (inventory)`);

// 6. Enforced Firestore-in-UI Ratchet (Golden Rule #2) — covers all runtime src/ outside src/repositories/
const MAX_FIRESTORE_UI_IMPORTS = 0;
const firestoreUiImports = srcFiles
  .map((f) => path.relative(ROOT, f))
  .filter((rel) =>
    !rel.startsWith('src/repositories/') &&
    !rel.startsWith('src/scripts/') &&
    rel !== 'src/firebase.js'
  )
  .filter((rel) => !rel.includes('__tests__/') && !/\.test\.[jt]sx?$/.test(rel))
  .filter((rel) => {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    // Match ES imports or runtime dynamic imports, skipping JSDoc @type/@returns {import(...)}
    return /(?:from\s+|await\s+import\s*\(\s*)['"]firebase\/firestore['"]/.test(text);
  });
console.log(`Firestore-in-UI imports  : ${firestoreUiImports.length} (ratchet <= ${MAX_FIRESTORE_UI_IMPORTS})`);

// 6a. Enforced uiDataRepository Ratchet (encourage domain repositories over low-level pass-through)
const MAX_UI_DATA_REPO_IMPORTS = 195;
const uiDataRepoImports = srcFiles
  .map((f) => path.relative(ROOT, f))
  .filter((rel) => !rel.startsWith('src/repositories/') && !rel.includes('__tests__/') && !/\.test\.[jt]sx?$/.test(rel))
  .filter((rel) => /from\s+['"]@\/repositories\/uiDataRepository['"]|from\s+['"]\.\.?\/.*uiDataRepository['"]/.test(fs.readFileSync(path.join(ROOT, rel), 'utf8')));
console.log(`uiDataRepository imports : ${uiDataRepoImports.length} (ratchet <= ${MAX_UI_DATA_REPO_IMPORTS})`);

// 6a-2. Enforced direct collection(db,) & adminDb.collection( Ratchets outside src/repositories/
const MAX_DIRECT_CLIENT_COLLECTIONS = 320;
const MAX_DIRECT_ADMIN_COLLECTIONS = 737;
let directClientCollectionCalls = 0;
let directAdminCollectionCalls = 0;
for (const f of srcFiles) {
  const rel = path.relative(ROOT, f);
  if (rel.startsWith('src/repositories/') || rel.includes('__tests__/') || /\.test\.[jt]sx?$/.test(rel)) continue;
  const text = fs.readFileSync(f, 'utf8');
  directClientCollectionCalls += (text.match(/collection\s*\(\s*db\s*,/g) || []).length;
  directAdminCollectionCalls += (text.match(/adminDb\.collection\s*\(/g) || []).length;
}
console.log(`Direct collection(db,)   : ${directClientCollectionCalls} (ratchet <= ${MAX_DIRECT_CLIENT_COLLECTIONS})`);
console.log(`Direct adminDb.collect.  : ${directAdminCollectionCalls} (ratchet <= ${MAX_DIRECT_ADMIN_COLLECTIONS})`);

// 6b. Enforced jsPDF & react-hot-toast Migration Ratchets
const MAX_JSPDF_IMPORTS = 0;
const jspdfImports = srcFiles
  .map((f) => path.relative(ROOT, f))
  .filter((rel) => /jspdf/i.test(fs.readFileSync(path.join(ROOT, rel), 'utf8')));
console.log(`jsPDF references         : ${jspdfImports.length} (ratchet <= ${MAX_JSPDF_IMPORTS})`);

const MAX_REACT_HOT_TOAST_IMPORTS = 0;
const hotToastImports = srcFiles
  .map((f) => path.relative(ROOT, f))
  .filter((rel) => /['"]react-hot-toast['"]/.test(fs.readFileSync(path.join(ROOT, rel), 'utf8')));
console.log(`react-hot-toast imports  : ${hotToastImports.length} (ratchet <= ${MAX_REACT_HOT_TOAST_IMPORTS})`);

// 6c. Safari-safe replaceState ratchet (use safeReplaceState from src/hooks/useSafeUrlState.js)
const MAX_RAW_REPLACE_STATE = 27;
const rawReplaceStateFiles = srcFiles
  .map((f) => path.relative(ROOT, f))
  .filter((rel) => rel !== 'src/hooks/useSafeUrlState.js')
  .reduce((acc, rel) => {
    const matches = fs.readFileSync(path.join(ROOT, rel), 'utf8').match(/window\.history\.replaceState\s*\(/g);
    return acc + (matches ? matches.length : 0);
  }, 0);
console.log(`Raw history.replaceState : ${rawReplaceStateFiles} (ratchet <= ${MAX_RAW_REPLACE_STATE})`);

// 7. Enforced GcpSideDrawer CSS SSOT (no inline <style> in canonical drawer shells)
const drawerStyleViolations = [
  'src/components/ui/GcpSideDrawer.jsx',
  'src/components/ui/StandardDrawer.jsx',
  'src/components/ui/HighDensityDrawer.jsx',
  'src/components/admin/GCPSplitDrawer.jsx',
  'src/components/ui/UnifiedFiltersDrawer.jsx',
].filter((rel) => {
  const full = path.join(ROOT, rel);
  return fs.existsSync(full) && /<style[\s>]/.test(fs.readFileSync(full, 'utf8'));
});
console.log(`Drawer inline <style>    : ${drawerStyleViolations.length} (enforced = 0)`);

// 8. Admin tabs must never duplicate PanelShell/PortalLayout chrome
const adminDir = path.join(ROOT, 'src/components/admin');
const adminChromeDupes = [];
if (fs.existsSync(adminDir)) {
  const adminFiles = walk(adminDir);
  for (const f of adminFiles) {
    const content = fs.readFileSync(f, 'utf8');
    if (/(PublicUnifiedHeader|PublicUnifiedFooter|PharmacyOpsWorkspaceBar|AtlasAiFooterBar)/.test(content)) {
      adminChromeDupes.push(path.relative(ROOT, f));
    }
  }
}
console.log(`Admin chrome duplicates  : ${adminChromeDupes.length} (enforced = 0)`);

// 9. Single-Language Integrity & Zero Hardcoded Spanish UI Ratchet (Rule #79)
const SPANISH_UI_LEAK_RE = /\b(Nueva Prescripci[oó]n|Alta Expr[eé]s|Formulario Cl[ií]nico|Sin Paciente Asignado|Sin Doctor Asignado|Depuraci[oó]n|Directorio Pacientes|Mis Prescripciones|Protocolos Validados|Buscar por|Indicaci[oó]n Cl[ií]nica|Enfoque cl[ií]nico|Todas las Especialidades|Sala de Espera|Guardar cambios|Completamente Asignadas|Cerrar sesi[oó]n|Seleccionar paciente)\b/i;

const OLA1_STRICT_FILES = new Set([
  'src/data/doctorSpecialtyCatalog.js',
  'src/components/doctor/overview/DoctorCockpitHeader.jsx',
  'src/components/doctor/overview/DoctorCuratedProductsSection.jsx',
  'src/components/doctor/DoctorPatientsTab.jsx',
  'src/components/doctor/DoctorRecommendationsTab.jsx',
  'src/components/doctor/QuickPatientDrawer.jsx',
  'src/components/shared/UniversalPrescriptionsTable.jsx',
  'src/components/shared/GcpUserBadge.jsx',
  'src/components/prescription/PrescriptionStatusQuickAction.jsx',
  'src/components/prescription/DoctorRxSwitcherModal.jsx',
  'src/components/prescription/PatientRxSwitcherModal.jsx',
  'src/app/labels/components/QuickManualRxModal.jsx',
]);

function scanHardcodedSpanishLeaks(rel, content) {
  if (
    rel.startsWith('src/locales/') ||
    /i18n/i.test(rel) ||
    !(rel.startsWith('src/components/') || rel.startsWith('src/app/') || rel === 'src/data/doctorSpecialtyCatalog.js')
  ) {
    return [];
  }
  const lines = content.split('\n');
  const hits = [];
  let esBlockDepth = 0;
  let inAiPrompt = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (esBlockDepth > 0) {
      for (const ch of line) {
        if (ch === '{') esBlockDepth++;
        else if (ch === '}') esBlockDepth--;
      }
      continue;
    }

    if (/^\s*const\s+(?:instructions|aiPrompt)\s*=\s*`/.test(line)) {
      inAiPrompt = true;
      continue;
    }
    if (inAiPrompt) {
      if (/`\s*;?\s*$/.test(line)) inAiPrompt = false;
      continue;
    }

    if (/^\s*es\s*:\s*\{/.test(line)) {
      esBlockDepth = 0;
      for (const ch of line) {
        if (ch === '{') esBlockDepth++;
        else if (ch === '}') esBlockDepth--;
      }
      continue;
    }

    if (trimmed.startsWith('//') || trimmed.startsWith('*')) continue;
    if (/^\s*es\s*:|\b(?:labelEs|dimEs|aEs|bEs|titleEs)\s*:/.test(line) || /\b(isEs|isSpanish)\b|\blang\s*===?\s*['"]es['"]/.test(line)) continue;

    // Skip multi-line `isEs\n  ? ...` / `isSpanish ? ...` ternary branches
    const prevContext = lines.slice(Math.max(0, i - 4), i + 1).join('\n');
    if (/\b(?:isEs|isSpanish|lang\s*===?\s*['"]es['"])[\s\S]{0,60}\?/.test(prevContext)) continue;

    const m = line.match(SPANISH_UI_LEAK_RE);
    if (m) hits.push(`${rel}:${i + 1} (${m[0]})`);
  }
  return hits;
}

const spanishLeakFiles = [];
const ola1Violations = [];
for (const file of srcFiles) {
  const rel = path.relative(ROOT, file);
  const hits = scanHardcodedSpanishLeaks(rel, fs.readFileSync(file, 'utf8'));
  if (hits.length > 0) {
    spanishLeakFiles.push(rel);
    if (OLA1_STRICT_FILES.has(rel)) {
      ola1Violations.push(...hits);
    }
  }
}
const MAX_SPANISH_LEAK_FILES = 0;
console.log(`Ola 1 i18n strict files  : ${ola1Violations.length} (enforced = 0)`);
console.log(`Hardcoded ES UI files    : ${spanishLeakFiles.length} (ratchet <= ${MAX_SPANISH_LEAK_FILES})`);

let failed = false;

if (dupes.length > 0) {
  console.error('❌ Duplicate rule numbers found in .agents/AGENTS.md:', dupes);
  failed = true;
}

if (nativeDialogs.length > 0) {
  console.error('❌ window.confirm/alert found (Rules #10/#25):');
  nativeDialogs.forEach((x) => console.error('  -', x));
  failed = true;
}

if (bespokeHeaders.length > 0) {
  console.error('❌ Ad-hoc <header> in src/app/ found (Rule #63):');
  bespokeHeaders.forEach((x) => console.error('  -', x));
  failed = true;
}

if (supplierLeaks.length > 0) {
  console.error('❌ Public supplier string leak found (Rule #73):');
  supplierLeaks.forEach((x) => console.error('  -', x));
  failed = true;
}

if (cssBtnCollisions.length > 0) {
  console.error('❌ Duplicate global .gcp-btn-primary/.gcp-btn-secondary CSS found:');
  cssBtnCollisions.forEach((x) => console.error('  -', x));
  failed = true;
}

if (legacyBrandRefs.length > 0) {
  console.error('❌ Legacy atlas-services.com domain found in brand SSOT:');
  legacyBrandRefs.forEach((x) => console.error('  -', x));
  failed = true;
}

if (missingIconImports.length > 0) {
  console.error('❌ Missing icon exports in src/lib/icons.js (will break Next.js build):');
  missingIconImports.forEach((x) => console.error('  -', x));
  failed = true;
}

if (firestoreUiImports.length > MAX_FIRESTORE_UI_IMPORTS) {
  console.error(`❌ Firestore-in-UI ratchet exceeded (${firestoreUiImports.length} > ${MAX_FIRESTORE_UI_IMPORTS}):`);
  firestoreUiImports.forEach((x) => console.error('  -', x));
  failed = true;
}

if (uiDataRepoImports.length > MAX_UI_DATA_REPO_IMPORTS) {
  console.error(`❌ uiDataRepository ratchet exceeded (${uiDataRepoImports.length} > ${MAX_UI_DATA_REPO_IMPORTS}): use domain repositories instead.`);
  failed = true;
}

if (directClientCollectionCalls > MAX_DIRECT_CLIENT_COLLECTIONS) {
  console.error(`❌ Direct collection(db,) ratchet exceeded (${directClientCollectionCalls} > ${MAX_DIRECT_CLIENT_COLLECTIONS}): add methods to src/repositories/.`);
  failed = true;
}

if (directAdminCollectionCalls > MAX_DIRECT_ADMIN_COLLECTIONS) {
  console.error(`❌ Direct adminDb.collection( ratchet exceeded (${directAdminCollectionCalls} > ${MAX_DIRECT_ADMIN_COLLECTIONS}): add methods to src/repositories/*.server.js.`);
  failed = true;
}

if (jspdfImports.length > MAX_JSPDF_IMPORTS) {
  console.error(`❌ jsPDF ratchet exceeded (${jspdfImports.length} > ${MAX_JSPDF_IMPORTS}): migrate to @react-pdf/renderer (src/pdf/AtlasPdfKit.jsx).`);
  failed = true;
}

if (hotToastImports.length > MAX_REACT_HOT_TOAST_IMPORTS) {
  console.error(`❌ react-hot-toast ratchet exceeded (${hotToastImports.length} > ${MAX_REACT_HOT_TOAST_IMPORTS}): use sonner (GcpToaster / NotificationService).`);
  failed = true;
}

if (rawReplaceStateFiles > MAX_RAW_REPLACE_STATE) {
  console.error(`❌ Raw window.history.replaceState ratchet exceeded (${rawReplaceStateFiles} > ${MAX_RAW_REPLACE_STATE}): use safeReplaceState() from src/hooks/useSafeUrlState.js.`);
  failed = true;
}

if (drawerStyleViolations.length > 0) {
  console.error('❌ Inline <style> tag found inside canonical drawer shell (use src/styles/gcp-drawer.css):');
  drawerStyleViolations.forEach((x) => console.error('  -', x));
  failed = true;
}

if (adminChromeDupes.length > 0) {
  console.error('❌ Duplicate PanelShell header/footer chrome found in src/components/admin/:');
  adminChromeDupes.forEach((x) => console.error('  -', x));
  failed = true;
}

if (ola1Violations.length > 0) {
  console.error('❌ Hardcoded Spanish UI found in Ola 1 remediated modules (Rule #79):');
  ola1Violations.forEach((x) => console.error('  -', x));
  failed = true;
}

if (spanishLeakFiles.length > MAX_SPANISH_LEAK_FILES) {
  console.error(`❌ Hardcoded Spanish UI ratchet exceeded (${spanishLeakFiles.length} > ${MAX_SPANISH_LEAK_FILES}):`);
  spanishLeakFiles.forEach((x) => console.error('  -', x));
  failed = true;
}

if (failed) {
  process.exit(1);
}

console.log('\n✓ All enforced Golden Rules checks passed (0 violations).');
