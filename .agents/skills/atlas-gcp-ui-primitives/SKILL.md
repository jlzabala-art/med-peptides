---
name: atlas-gcp-ui-primitives
description: >-
  Enforces Atlas Health's Google Cloud UX / Material 3 tokens and owned Radix,
  cmdk, Vaul, and Sonner primitives whenever creating or refactoring modals,
  drawers, mobile bottom sheets, dropdown menus, tabs, or destructive dialogs.
  (ES: modal, cajón, móvil, menú, pestañas, notificaciones toast, confirmación).
---

# Atlas GCP UI Primitives & Mobile UX Standard

Use this skill whenever building or updating interactive overlays, menus, tabs, command palettes, mobile bottom sheets, or toast notifications.

## 1. Owned Primitives Only (No Ad-Hoc Overlays)
Import from `@/components/ui/primitives` (re-exported by `@/components/ui`):
- **Side Drawers**: `<GcpSideDrawer>` (`src/components/ui/GcpSideDrawer.jsx`, backed by `@radix-ui/react-dialog`). Never hand-roll `window.addEventListener('keydown')` tab traps or `document.body.style.overflow` hacks.
- **Mobile Bottom Sheets**: `<GcpMobileSheet>` / `<GcpMobileSheetContent>` (backed by `vaul` with iOS swipe-down & `env(safe-area-inset-bottom)`).
- **Centered Modals**: `<GcpDialog>` / `<GcpDialogContent>` (`@radix-ui/react-dialog`).
- **Destructive Actions (Golden Rule #10)**: `<GcpCriticalConfirmDialog resourceName="..." />` (`@radix-ui/react-alert-dialog`). Never use `window.confirm()` or `window.alert()`.
- **Menus, Popovers, Tooltips, Tabs, ⌘K**: `<GcpDropdownMenu>`, `<GcpPopover>`, `<GcpTooltip>`, `<GcpTabs>`, `<GcpCommandPalette>`.
- **Mobile-First Toasts**: `<GcpToaster>` / `gcpToast` (`sonner`).

## 2. CSS & Token Discipline
- Use tokens from `src/styles/gcp-m3-tokens.css` (`--m3-*`, `--gcp-hairline`, `--gcp-focus-ring`, `--gcp-elevation-*`) and scoped `.gcp-p-*` classes in `src/styles/gcp-primitives.css`.
- **NEVER** redefine `.gcp-btn-primary` or `.gcp-btn-secondary` outside `src/styles/gcp-theme.css` (`npm run audit:rules` enforces 0 collisions).
- **NEVER** import Tailwind Preflight (`@import "tailwindcss";`) globally; it breaks legacy stylesheets.
- Keep touch targets `>= 44px` on mobile (`@media (max-width: 768px)`) and English UI copy by default (`atlas-i18n-single-language`).
