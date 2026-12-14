---
name: atlas-clinical-blog-authoring
description: >-
  Enforces Atlas Health's Clinical Journal authoring and rendering standards
  using Tiptap (AtlasBlogEditor), MDX/Remark (AtlasMdxRenderer), clinical
  shortcodes, automatic TOC/reading time, and PDF brief compatibility.
  (ES: blog, artículo clínico, editor de texto, MDX, tabla de contenidos).
---

# Atlas Clinical Journal (Tiptap + MDX/Remark) Standard

Use this skill whenever creating, editing, or refactoring `/blog` authoring tools, MDX rendering, or clinical articles.

## 1. Authoring & Canonical Block Storage
- Use `AtlasBlogEditor` (`src/components/blog/AtlasBlogEditor.jsx`, powered by `@tiptap/react`) for Admin authoring.
- Always persist or convert Tiptap ProseMirror JSON via `convertTiptapJsonToBlogBlocks(json)` (`src/lib/blog/mdxClinicalUtils.js`) so articles remain 100% compatible with existing `/blog/[slug]` views and `exportBlogBriefPdf`.
- Keep `src/lib/blog/mdxClinicalUtils.js` free of JSX and `@/` aliases so Node's native test runner can test it directly.

## 2. Interactive MDX Rendering
- Render rich MDX articles through `AtlasMdxRenderer` (`src/components/blog/AtlasMdxRenderer.jsx`, `next-mdx-remote/rsc` + `remark-gfm` + `rehype-slug`).
- Use built-in clinical shortcodes where helpful:
  - `<PeptideStructure slug="bpc-157" name="BPC-157" />` (renders 2D/3D `PeptideStructureViewer`)
  - `<BiomarkerChart title="..." unit="..." dataPoints={[...]} optimalRange={[...]} />` (renders ECharts `ClinicalBiomarkerRangeChart`)
- Generate Table of Contents anchors via `extractMdxHeadings(markdown)` and reading time via `estimateReadingTimeMinutes(text)`.

## 3. Editorial & Compliance Guardrails
- Include concise 30-second clinical takeaways (`post.takeaways`) for PDF brief export.
- **Rule #73**: Never mention internal supplier names or net supplier costs in public blog posts.
