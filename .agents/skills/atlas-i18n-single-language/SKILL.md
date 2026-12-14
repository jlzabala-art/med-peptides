---
name: atlas-i18n-single-language
description: >-
  Enforces single-language UI integrity (English default SSOT, zero hardcoded Spanish in JSX/catalogs outside useSyncedLanguage() / i18next / *I18n.js) across all Atlas Health portals (Admin, Doctor, Patient, Wholesaler, Labels, and public pages).
---

# Atlas Single-Language UI Standard (Zero Hardcoded Spanglish)

Use this skill whenever creating, updating, or auditing any portal screen (`src/components/*`, `src/app/*`), data catalog (`src/data/*`), or shared UI widget so that active language selection (`🌐 EN` vs `ES`) renders 100% consistently without mixed-language leaks.

## 1. Single-Language Contract (SSOT)
- **English (`en`) is the default source-of-truth language** across every portal (`Admin`, `Doctor`, `Patient`, `Wholesaler`, `Labels`, and public routes).
- **Never hardcode Spanish strings** directly in JSX text, placeholders, buttons, filter labels, status badges, tooltips, or static catalog fields.
- Spanish text may ONLY appear inside:
  1. `src/locales/es/*.json` (`useTranslation()`),
  2. Dedicated `*I18n.js` dictionary modules, OR
  3. Explicit conditional branches gated on `lang === 'es'` (`isEs ? 'Español' : 'English'`) or an `es: { ... }` property resolved at runtime via `lang`.

## 2. Canonical Component Wiring
Always read the active language from `useSyncedLanguage()` (`src/hooks/useSyncedLanguage.js`):

```jsx
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';

export default function MyPortalWidget() {
  const { lang } = useSyncedLanguage();
  const isEs = lang === 'es';

  return (
    <button type="button">
      {isEs ? 'Nueva Prescripción' : 'New Prescription'}
    </button>
  );
}
```

## 3. Data Catalogs & Formulary Files
Any data module rendered directly in UI (e.g., `src/data/doctorSpecialtyCatalog.js`) MUST store **English** in primary fields (`name`, `description`, `format`, `clinicalIndication`, `whyRecommended`, `standardDose`, etc.) and optional Spanish overrides in an `es: { ... }` object, resolved via a helper accepting `lang`:

```js
export function localizeCatalogItem(item, lang = 'en') {
  if (!item || lang !== 'es' || !item.es) return item;
  return { ...item, ...item.es };
}
```

## 4. Preserve Internal Keys & Contracts
- **Never translate** URL query parameters (`assignment=unassigned_patient`), Firestore status enums (Rule #28: `draft`, `pending`, `approved`), or internal filter/tab keys. Translate ONLY the human-visible display labels.

## 5. Mandatory Verification
Before finishing any UI or catalog edit, run:
```bash
npm run audit:rules
```
CI enforces `0` Spanish UI leaks on all remediated modules and blocks regressions via Rule #79.
