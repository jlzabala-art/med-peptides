#!/usr/bin/env bash
set -euo pipefail

# Atomic Production Deploy for Atlas Health / Med-Peptides:
#   1. Run clinical & prescription regression guards (`npm run test:rx-guards`)
#   2. Compile ONCE (`npm run build`)
#   3. Deploy Next.js standalone container to Cloud Run (`ssrmedpeptidesapp27a3a`)
#   4. Sync `.next/static` from THAT EXACT BUILD to Firebase Hosting CDN
#
# Guarantees zero chunk-hash mismatch (404s) and saves a full redundant build (~90s).

if [ -f "/Users/joseluiszabala/.local/share/uv/python/cpython-3.10.17-macos-aarch64-none/bin/python3.10" ]; then
  export CLOUDSDK_PYTHON="/Users/joseluiszabala/.local/share/uv/python/cpython-3.10.17-macos-aarch64-none/bin/python3.10"
fi

PROJECT_ID="med-peptides-app"
REGION="us-central1"
SERVICE_NAME="ssrmedpeptidesapp27a3a"
IMAGE_TAG="gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest"

echo "🔍 [deploy:prod] Step 1/4 — Running prescription & clinical guards..."
npm run test:rx-guards

echo "🏗️ [deploy:prod] Step 2/4 — Single Next.js production build..."
npm run build

echo "🚀 [deploy:prod] Step 3/4 — Staging & deploying Cloud Run (${SERVICE_NAME})..."
STAGE_DIR=$(mktemp -d /tmp/cloudrun-ctx-XXXXXX)
cleanup() {
  rm -rf "${STAGE_DIR}"
}
trap cleanup EXIT

cp Dockerfile "${STAGE_DIR}/Dockerfile"
mkdir -p "${STAGE_DIR}/.next"
cp -R .next/standalone "${STAGE_DIR}/.next/standalone"
rm -rf "${STAGE_DIR}/.next/standalone/public"
cp -R .next/static "${STAGE_DIR}/.next/static"
mkdir -p "${STAGE_DIR}/public"
rsync -a \
  --exclude='videos/' \
  --exclude='reports/' \
  --exclude='images/' \
  --exclude='labels/' \
  --exclude='docs/' \
  --exclude='assets/' \
  --exclude='documents/' \
  --exclude='prescriptions/' \
  --exclude='eterna/' \
  --exclude='test-screenshots/' \
  public/ "${STAGE_DIR}/public/"

echo "📦 [deploy:prod] Staging context size: $(du -sh "${STAGE_DIR}" | cut -f1)"
gcloud builds submit --quiet --project="${PROJECT_ID}" --tag="${IMAGE_TAG}" "${STAGE_DIR}"

gcloud run deploy "${SERVICE_NAME}" \
  --quiet \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --image="${IMAGE_TAG}" \
  --platform="managed" \
  --allow-unauthenticated

echo "🌐 [deploy:prod] Step 4/4 — Syncing matching static chunks to Firebase Hosting CDN..."
node scripts/prepare-hosting.mjs
npx firebase-tools deploy --only hosting --non-interactive

echo "✅ [deploy:prod] Atomic production release complete (Cloud Run + Hosting CDN in sync)!"
