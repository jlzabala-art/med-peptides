---
name: atlas-video-production
description: >-
  Standard workflow for generating, branding, hosting, and distributing short
  healthcare videos for Atlas Health Services and Mediluxe Health Solutions
  (HeyGen Computer MCP, Gemini API, Kling AI, invideo): brand assets SSOT,
  watermark-free handling, instant-play email GIF generation, Firebase Storage
  upload, and Zoho Bigin React Email integration.
  (ES: vídeo, video, HeyGen, Kling, invideo, GIF, watermark, campaña Navidad, Bigin).
---

# Atlas & Mediluxe Video Production Standard

Use this skill whenever generating, branding, optimizing, or embedding short videos for campaigns, emails, LinkedIn, Instagram Reels, or WhatsApp.

## 1. Supported Video Engines
- **HeyGen Computer MCP:** Connect `https://mcp.heygen.com/mcp/v1/` (OAuth, uses existing HeyGen plan credits; paid plans avoid bottom-right watermarks).
- **Gemini API (`gemini-api`):** Use installed `gemini-omni-flash-api` skill for CLI-based video generation/editing.
- **Optional Marketplace complements:** `invideo` (real timeline editing/trimming/captions/music) and `kling-ai` (cinematic b-roll / HDR scenes).

## 2. Brand Assets & Visual Palette (SSOT)
- **Mediluxe Health Solutions logo (email & badge):** `public/images/mediluxe-logo-email.png` (`360×86`)
- **Atlas Health Services logos:** `public/brand/atlas-logo-horizontal.svg` and `public/brand/atlas-logo-horizontal-dark.svg`
- **Palette:** Atlas Navy (`#003666`), GCP Blue (`#1a73e8`), Champagne Gold (`#c9a24b`), Clinical White (`#ffffff`).
- **Formats:**
  - `16:9` (`1280×720` or `1344×768`): email campaigns, web pages, LinkedIn.
  - `9:16` (`1080×1920`): Instagram Reels, WhatsApp Status.
- **Tone & Compliance:** Sober, human, healthcare-appropriate copy. Never include unapproved medical claims, patient PHI, or supplier-confidential pricing (Rule #73).

## 3. Watermark Handling & Branding Badge
- Prefer watermark-free renders directly from paid tiers / clean engines.
- If a supplied `.mp4` has a corner watermark (e.g., HeyGen Free bottom-right):
  1. Generate a rounded white institutional badge PNG (`sharp` SVG → PNG, subtle `#dadce0` border, `#c9a24b` hairline, official Mediluxe logo + `Mediluxe Health Solutions · Dubai · Atlas Platform`).
  2. Overlay via `ffmpeg` (`-filter_complex "overlay=<x>:<y>" -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -c:a copy -movflags +faststart`).
  3. Extract 2 verification frames (`t=1s` and near end) and inspect them visually with `read_file` to confirm 100% watermark coverage and zero overlap with closing-card text.

## 4. Instant-Play Email Preview GIF
- Email clients (Gmail, Outlook, Apple Mail, Zoho Mail) block `<video>` autoplay. Generate a lightweight looping GIF preview from the branded MP4:
  - Target **≤ 2.0–2.5 MB** (`setpts=0.5*PTS,fps=5,scale=440:-1:flags=lanczos` + 2-pass `palettegen=max_colors=96:stats_mode=diff` / `paletteuse=dither=bayer:bayer_scale=3`).
  - Wrap the GIF in `<a href="<mp4Url>">` so opening the email plays immediately and tapping opens the full HD MP4 with sound.

## 5. Firebase Storage Hosting
- Upload both `.mp4` and `.gif` to `campaigns/<slug>/` in `med-peptides-app.firebasestorage.app` using `firebase-admin` with `cacheControl: 'public, max-age=31536000'` and a `firebaseStorageDownloadTokens` UUID.
- Verify both `https://firebasestorage.googleapis.com/v0/b/<bucket>/o/...?alt=media&token=<token>` URLs return HTTP `200` via `curl -sI`.

## 6. Email Template & Zoho Bigin Delivery
- Build the email in `src/emails/` wrapping `AtlasEmailLayout.js` (per `atlas-clinical-email-templates`: `React.createElement`, no JSX, relative `.js` imports).
- Use Zoho Bigin merge tags (`${Contacts.First Name}`), render HTML via `@react-email/render`, and copy to macOS clipboard via `pbcopy` for instant paste into **Bigin → Settings → Email → Email Templates → + New Template → Insert HTML**.
- Never send emails automatically without explicit user approval of recipients and final draft.
