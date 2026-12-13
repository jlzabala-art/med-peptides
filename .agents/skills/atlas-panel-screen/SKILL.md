---
name: atlas-panel-screen
description: >-
  Enforces the unified Atlas Health PanelShell, PageHeader, KPI, Search, DataTable,
  and Footer architecture whenever building, refactoring, or embedding a screen
  in Admin, Doctor, Patient, or Wholesaler portals.
---

# Atlas Portal Screen Standard (Header, Body & Footer)

Use this skill whenever creating a new portal tab (`src/components/admin/*`, `doctor`, `patient`, `wholesaler`) or embedding a standalone route inside `PanelShell`.

## 1. Shell & Chrome Ownership (Never Duplicate)
`PanelShell` (`src/components/shell/PanelShell.jsx`) and `PortalLayout` (`src/components/ui/PortalLayout.jsx`) **already render**:
- Global TopBar (`Search everything... ⌘K`, language/currency, notifications, workspace switcher, user menu)
- Left Sidebar (`SidebarGadget`)
- Bottom `PublicUnifiedFooter` (`hideAiBar={true}`)
- Sticky `AtlasAiFooterBar` (`compact={true}`)

Therefore, **child screens inside `PanelShell` MUST NEVER render**:
- `PublicUnifiedHeader`
- `PublicUnifiedFooter`
- `AtlasAiFooterBar`
- `PharmacyOpsWorkspaceBar` (unless gated behind `!embedded`)
- Standalone `BrandLogo` or duplicate `EN | ES` / `?` chrome

## 2. Standard Vertical Hierarchy
Every portal tab follows this exact top-to-bottom structure:
1. **`<PageHeader>`** (`src/components/ui/PageHeader.jsx`): sticky header with `title`, `subtitle`, `panel` (`admin | doctor | patient | wholeseller`), optional `breadcrumbs`, and `actions` (`gcp-btn-primary` for 1 primary CTA, `gcp-btn-secondary` for secondary actions).
2. **KPI Scope Bar + 4 KPI Cards**: `Filtered View` vs `Global DB` switcher + 4 `MetricCard`s.
3. **`<GlobalSearchBar>`** (`src/components/ui/GlobalSearchBar.jsx`): with removable filter chips and default time range.
4. **`<DataTable>`** (`src/components/ui/DataTable.jsx`): with `<StatusBadge />`, `<CopyableId />`, `<EmptyState />`, and mobile card reflow.

## 3. Embedding Standalone Routes (`embedded={true}`)
When reusing a standalone page (e.g., `/labels` via `AdminLabelsStudioTab`):
- Do **not** wrap in `minHeight: 'calc(100vh - ...)'`, `border`, `borderRadius`, or `overflow: hidden` (which clips sticky `<PageHeader>` and pushes `PortalLayout`'s footer off-screen).
- Gate standalone top bars (`PharmacyOpsWorkspaceBar`, `PublicUnifiedHeader`, `PublicUnifiedFooter`) with `!embedded`.
- Pass `hideTopChrome={true}` to sub-headers when `embedded={true}` and render `<PageHeader>` on the worklist root.
