---
name: atlas-release-gatekeeper
description: >-
  Enforces Atlas Health's pre-commit CI gates (audit:rules, unit tests,
  invariants, Next.js build), selective git staging, and GitHub Actions
  production deployment verification.
  (ES: commit, push, pruebas, deploy, subir a producción).
---

# Atlas Release & CI Gatekeeper Standard

Use this skill before committing, pushing to `main`, or deploying to production.

## 1. Mandatory Local CI Sequence (Never Skip)
Run in order before pushing:
1. `npm run audit:rules` (must report 0 violations — checks Rule #73, `.gcp-btn-*` CSS collisions, `window.confirm/alert`, i18n, and drawer invariants).
2. `npm test` (all `tests/*.test.mjs` suites must pass).
3. `npm run test:invariants` (routes, pricing, surface policy, `lint:core` with `--max-warnings 0`, rx/dna/dashboard/clinical guards).
4. `npm run build` (Next.js 16 Turbopack production build must exit 0).

## 2. Selective Staging & Sanctioned Cloud Deploy
- Check `git status --short` first and **stage only the files belonging to the current task** — never sweep unrelated local work-in-progress edits into a release commit.
- Push to `origin main` to trigger `.github/workflows/firebase-hosting-merge.yml` (Cloud Run + Firebase Hosting CDN atomic deploy).
- Monitor the workflow until `conclusion: "success"` using:
  ```bash
  gh run list --limit 1 --json databaseId,status,conclusion,url
  gh run watch <runId> --exit-status
  ```
- Note: `.github/dependabot.yml` manages weekly grouped dependency PRs; keep `@pdfme/*` pinned below `6.0.0` until `pako@^3.0.2` is resolved upstream.
- Run `npm run test:e2e` (Playwright desktop + mobile `390x844` smoke suite in `e2e/smoke.spec.mjs`) against staging or production URLs when verifying live UI changes.
