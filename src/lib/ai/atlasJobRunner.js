/**
 * @fileoverview Atlas Remote Background Job & Multi-Step Pipeline Runner (server-only)
 *
 * Implements Golden Rule #25 (Non-blocking async operations) and Golden Rule #1
 * (all Firestore reads bounded with .limit(50)).
 *
 * Supported pipelines:
 *  - catalog_audit: scans up to 50 products for missing clinical metadata / pricing gaps.
 *  - protocol_enrichment_scan: scans up to 50 protocols and drafts concise missing fields for human review.
 *  - ask_atlas_brief: synthesizes recent orders, prescriptions, and protocols into an operational brief.
 */

import { adminDb } from '@/lib/firebaseAdmin';
import { FieldValue } from 'firebase-admin/firestore';
import { generateWithResilientGemini, AI_TIER } from '@/lib/ai/geminiModelRouter';

export const ALLOWED_JOB_TYPES = ['catalog_audit', 'protocol_enrichment_scan', 'ask_atlas_brief'];

const PIPELINE_STEPS = {
  catalog_audit: [
    { id: 'fetch', label: 'Fetch catalog sample (max 50)' },
    { id: 'analyze', label: 'Check clinical & commercial fields' },
    { id: 'summarize', label: 'Generate prioritized audit report' },
  ],
  protocol_enrichment_scan: [
    { id: 'fetch', label: 'Fetch protocols (max 50)' },
    { id: 'detect', label: 'Detect incomplete sections' },
    { id: 'draft', label: 'Draft AI enrichment proposals' },
  ],
  ask_atlas_brief: [
    { id: 'fetch', label: 'Sample orders, Rx & protocols (max 50)' },
    { id: 'synthesize', label: 'Synthesize executive priorities' },
  ],
};

export function buildInitialSteps(type) {
  return (PIPELINE_STEPS[type] || []).map((s) => ({ ...s, status: 'pending', detail: '' }));
}

async function updateJob(jobId, patch) {
  if (!adminDb || !jobId) return;
  await adminDb
    .collection('ai_jobs')
    .doc(jobId)
    .set({ ...patch, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}

async function notifyAdmins(message, link = '/admin') {
  if (!adminDb) return;
  await adminDb.collection('notifications').add({
    message,
    type: 'ai_job',
    link,
    targetRoles: ['admin'],
    userId: null,
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  });
}

async function runCatalogAudit(jobId, steps) {
  steps[0] = { ...steps[0], status: 'processing' };
  await updateJob(jobId, { steps: [...steps], progress: 15 });

  const snap = await adminDb.collection('products').limit(50).get();
  const products = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  steps[0] = { ...steps[0], status: 'completed', detail: `${products.length} products sampled` };

  steps[1] = { ...steps[1], status: 'processing' };
  await updateJob(jobId, { steps: [...steps], progress: 50 });

  const issues = [];
  for (const p of products) {
    const missing = [];
    if (!p.description && !p.shortDescription) missing.push('description');
    if (!p.category) missing.push('category');
    if (!p.purity && !p.specifications) missing.push('purity/specs');
    if (!p.price && !p.basePrice && !p.clinicPrice) missing.push('pricing');
    if (missing.length > 0) {
      issues.push({ id: p.id, name: p.name || p.title || p.id, missing });
    }
  }
  steps[1] = { ...steps[1], status: 'completed', detail: `${issues.length} items need metadata review` };

  steps[2] = { ...steps[2], status: 'processing' };
  await updateJob(jobId, { steps: [...steps], progress: 80 });

  let summary = `Audited ${products.length} catalog products: ${issues.length} have missing metadata fields.`;
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY;
  if (apiKey && issues.length > 0) {
    try {
      const { text } = await generateWithResilientGemini({
        tier: AI_TIER.LITE,
        apiKey,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Summarize these catalog metadata gaps in 3 concise bullet points for an operations admin:\n${JSON.stringify(issues.slice(0, 15))}`,
              },
            ],
          },
        ],
        config: { temperature: 0.2, maxOutputTokens: 350 },
      });
      if (text) summary = text.trim();
    } catch {
      // keep deterministic summary
    }
  }

  steps[2] = { ...steps[2], status: 'completed', detail: 'Report ready' };
  return {
    summary,
    metrics: { sampled: products.length, flagged: issues.length },
    findings: issues.slice(0, 20),
  };
}

async function runProtocolEnrichmentScan(jobId, steps) {
  steps[0] = { ...steps[0], status: 'processing' };
  await updateJob(jobId, { steps: [...steps], progress: 15 });

  const snap = await adminDb.collection('protocols').limit(50).get();
  const protocols = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  steps[0] = { ...steps[0], status: 'completed', detail: `${protocols.length} protocols sampled` };

  steps[1] = { ...steps[1], status: 'processing' };
  await updateJob(jobId, { steps: [...steps], progress: 45 });

  const incomplete = protocols
    .map((p) => {
      const missing = [];
      if (!p.overview_summary && !p.overview) missing.push('overview');
      if (!p.dosage_schedule && !p.dosage) missing.push('dosage');
      if (!p.contraindications) missing.push('contraindications');
      if (!p.monitoring && !p.biomarkers) missing.push('monitoring');
      return missing.length > 0 ? { id: p.id, name: p.name || p.title || p.id, category: p.therapeutic_category || p.category || '', missing } : null;
    })
    .filter(Boolean);

  steps[1] = { ...steps[1], status: 'completed', detail: `${incomplete.length} protocols missing sections` };

  steps[2] = { ...steps[2], status: 'processing' };
  await updateJob(jobId, { steps: [...steps], progress: 75 });

  const draftProposals = [];
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY;
  if (apiKey && incomplete.length > 0) {
    for (const target of incomplete.slice(0, 3)) {
      try {
        const { text } = await generateWithResilientGemini({
          tier: AI_TIER.LITE,
          apiKey,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `For clinical protocol "${target.name}" (${target.category}), provide a concise draft (1 sentence per missing field) for: ${target.missing.join(', ')}. Return JSON only.`,
                },
              ],
            },
          ],
          config: { temperature: 0.2, maxOutputTokens: 350, responseMimeType: 'application/json' },
        });
        draftProposals.push({ id: target.id, name: target.name, missing: target.missing, draft: text?.trim() || '' });
      } catch {
        draftProposals.push({ id: target.id, name: target.name, missing: target.missing, draft: '' });
      }
    }
  }

  steps[2] = { ...steps[2], status: 'completed', detail: `${draftProposals.length} draft proposals ready` };
  return {
    summary: `Scanned ${protocols.length} protocols: ${incomplete.length} have missing clinical sections. Generated ${draftProposals.length} draft proposals for review.`,
    metrics: { sampled: protocols.length, incomplete: incomplete.length, draftsGenerated: draftProposals.length },
    findings: incomplete.slice(0, 20),
    draftProposals,
  };
}

async function runAskAtlasBrief(jobId, steps, params = {}) {
  steps[0] = { ...steps[0], status: 'processing' };
  await updateJob(jobId, { steps: [...steps], progress: 25 });

  const [ordersSnap, rxSnap, protoSnap] = await Promise.all([
    adminDb.collection('orders').limit(50).get().catch(() => ({ docs: [] })),
    adminDb.collection('prescriptions').limit(50).get().catch(() => ({ docs: [] })),
    adminDb.collection('protocols').limit(50).get().catch(() => ({ docs: [] })),
  ]);

  const countsByStatus = (docs) => {
    const map = {};
    for (const d of docs) {
      const s = String(d.data()?.status || 'unknown').toLowerCase();
      map[s] = (map[s] || 0) + 1;
    }
    return map;
  };

  const metrics = {
    ordersSampled: ordersSnap.docs.length,
    ordersByStatus: countsByStatus(ordersSnap.docs),
    prescriptionsSampled: rxSnap.docs.length,
    prescriptionsByStatus: countsByStatus(rxSnap.docs),
    protocolsSampled: protoSnap.docs.length,
  };
  steps[0] = { ...steps[0], status: 'completed', detail: 'Operational snapshot collected' };

  steps[1] = { ...steps[1], status: 'processing' };
  await updateJob(jobId, { steps: [...steps], progress: 70 });

  let summary = `Sampled ${metrics.ordersSampled} orders, ${metrics.prescriptionsSampled} prescriptions, and ${metrics.protocolsSampled} protocols.`;
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY;
  if (apiKey) {
    try {
      const { text } = await generateWithResilientGemini({
        tier: AI_TIER.LITE,
        apiKey,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `You are Atlas Executive Copilot. Focus: ${params.prompt || 'Daily operational & clinical priorities'}.\nMetrics snapshot (capped at 50 docs/collection): ${JSON.stringify(metrics)}\nProvide 3 concise, actionable bullet points.`,
              },
            ],
          },
        ],
        config: { temperature: 0.2, maxOutputTokens: 350 },
      });
      if (text) summary = text.trim();
    } catch {
      // keep deterministic summary
    }
  }

  steps[1] = { ...steps[1], status: 'completed', detail: 'Brief generated' };
  return { summary, metrics };
}

/**
 * Executes a queued pipeline job and updates its Firestore document + notifies admins.
 */
export async function executeAtlasJob(jobId, type, params = {}) {
  if (!adminDb || !jobId) return;
  const steps = buildInitialSteps(type);
  try {
    let result;
    if (type === 'catalog_audit') result = await runCatalogAudit(jobId, steps);
    else if (type === 'protocol_enrichment_scan') result = await runProtocolEnrichmentScan(jobId, steps);
    else result = await runAskAtlasBrief(jobId, steps, params);

    await updateJob(jobId, {
      status: 'completed',
      progress: 100,
      steps,
      result,
      completedAt: FieldValue.serverTimestamp(),
    });
    await notifyAdmins(`Atlas background job "${type}" completed.`);
  } catch (err) {
    console.error(`[AtlasJobRunner] Job ${jobId} failed:`, err);
    await updateJob(jobId, {
      status: 'failed',
      error: err?.message || 'Pipeline execution failed',
      steps,
    });
    await notifyAdmins(`Atlas background job "${type}" failed: ${err?.message || 'Unknown error'}`);
  }
}
