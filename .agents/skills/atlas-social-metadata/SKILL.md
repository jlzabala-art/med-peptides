---
name: atlas-social-metadata
description: >-
  Enforces Atlas social/OG metadata and editorial image standards for blog posts,
  products and share links (WhatsApp EN/ES, LinkedIn, Instagram): canonical 16:9
  editorial hero in blog-assets/atlas-v2, buildAtlasSocialMetadata, single
  author byline "Atlas Editorial Board", safe date parsing.
  (ES: metadatos, compartir, WhatsApp, Open Graph, imagen del post, social media, autor).
---

# Atlas Social & Editorial Metadata Standard

## 1. Metadata
- All `generateMetadata` for shareable pages go through `buildAtlasSocialMetadata` (`@/lib/social/socialMetadataBuilder`) with `resolveMetadataLang` so EN/ES is chosen from `?lang`, cookie, then `Accept-Language`.
- `og:image` must be a real JPG/PNG (never SVG, never `/api/og-card` for blog posts).

## 2. Editorial hero image (blog)
- Format: `1280x720` (16:9) JPEG stored at `blog-assets/atlas-v2/{slug}.jpg`, public URL `https://storage.googleapis.com/<bucket>/blog-assets/atlas-v2/{slug}.jpg`.
- Generate via `POST /api/admin/social-media/generate-image` (admin auth) which uses `generateEditorialHeroBuffer` (4 canonical styles). If the Gemini image quota is exhausted (429), generate the picture with the same prompt (`buildEditorialImagePrompt`), resize with `sharp`, upload with firebase-admin and set `heroImageUrl` + `imageUrl`.
- Never publish a post without a hero image; never ship the text-card placeholder.

## 3. Byline & dates
- Author is always **`Atlas Editorial Board`** (no "Clinical"); `normalizeBlogAuthor` enforces it in render and JSON-LD.
- Firestore timestamps (`Timestamp`, `{_seconds}`, ISO) are read only through `parseBlogDate`; never `new Date(post.updatedAt)` directly (causes "Invalid Date").

## 4. Product naming
- Aliases collapse to the canonical product: `BPC` -> `BPC-157`, `TB-4` -> `TB-500`, `GHK` -> `GHK-Cu` (see `canonicalProductRegistry.js` and `canonicalProductDedupeKey`).
- Blog cards for products use clinical icons, never product photos, and never raw APIs.

## 5. Verification
- `curl -4 -A "WhatsApp/2.23" <url>` must return 200 with the expected `og:title`, `og:image`, `og:locale`.
- Guards live in `tests/blogUxGuards.test.mjs`.
