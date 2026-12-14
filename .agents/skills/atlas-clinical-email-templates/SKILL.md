---
name: atlas-clinical-email-templates
description: >-
  Enforces declarative React Email templates (AtlasEmailLayout and
  renderAtlasEmail) for patient, physician, pharmacy, and B2B notifications
  instead of hand-concatenated HTML strings.
  (ES: correo electrónico, email, notificación a paciente/médico/farmacia/B2B).
---

# Atlas Clinical & B2B Email Templates Standard

Use this skill whenever creating or updating transactional or operational emails (prescription updates, refill reminders, B2B quotations, clinic/supplier notifications).

## 1. Declarative React Email Architecture
- Build templates in `src/emails/` wrapping `<AtlasEmailLayout>` (`src/emails/AtlasEmailLayout.js`) using `@react-email/components` (`Html`, `Head`, `Preview`, `Body`, `Container`, `Section`, `Text`, `Button`, `Hr`).
- Render both HTML and plain-text variants via `@react-email/render` inside `src/emails/renderAtlasEmail.js` (`return { html, text }`) before passing to `nodemailer` or Cloud Functions.

## 2. Node.js & Test Compatibility
- Write shared `src/emails/*.js` modules using `React.createElement` and relative `.js` imports (no JSX syntax, no `@/` path aliases) so they execute identically in Next.js, Node.js Cloud Functions, and `node --test`.

## 3. Visual & Privacy Standards
- Use Atlas Navy (`#003666`) header, `#dadce0` hairline border, GCP Blue (`#1a73e8`) primary CTA button, and the institutional footer.
- **Rule #73 & Privacy**: Never include supplier-confidential pricing or unnecessary sensitive clinical PHI in email subjects or previews; link to the authenticated portal dossier instead.
