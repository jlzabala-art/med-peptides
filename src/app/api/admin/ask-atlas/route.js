import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { isAdminServerSession } from '@/lib/serverAdminAuth';
import { generateWithResilientGemini, AI_TIER } from '@/lib/ai/geminiModelRouter';
import { sanitizeText } from '@/utils/apiValidator';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY || '';

/**
 * POST /api/admin/ask-atlas
 * Admin-only intent router + live operational answer for AskAtlasBar.
 * Replaces the legacy client-side keyword stub with bounded Firestore counts
 * (limit 50 per Golden Rule #1) and Gemini-backed routing.
 */
export async function POST(req) {
  const isAdmin = await isAdminServerSession();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const query = sanitizeText(body?.query, 600);
  if (!query) {
    return NextResponse.json({ error: 'Query is required' }, { status: 400 });
  }

  // Bounded operational snapshot (Golden Rule #1)
  const snapshot = { pendingOrders: 0, pendingRx: 0, activeProtocols: 0, productsSampled: 0 };
  if (adminDb) {
    const [ordersSnap, rxSnap, protoSnap, prodSnap] = await Promise.all([
      adminDb.collection('orders').where('status', 'in', ['pending', 'awaiting payment', 'processing']).limit(50).get().catch(() => ({ size: 0 })),
      adminDb.collection('prescriptions').where('status', 'in', ['pending', 'draft']).limit(50).get().catch(() => ({ size: 0 })),
      adminDb.collection('protocols').where('status', '==', 'active').limit(50).get().catch(() => ({ size: 0 })),
      adminDb.collection('products').limit(50).get().catch(() => ({ size: 0 })),
    ]);
    snapshot.pendingOrders = ordersSnap.size || 0;
    snapshot.pendingRx = rxSnap.size || 0;
    snapshot.activeProtocols = protoSnap.size || 0;
    snapshot.productsSampled = prodSnap.size || 0;
  }

  const fallbackRoute = () => {
    const q = query.toLowerCase();
    const workspaceId =
      q.includes('revenue') || q.includes('profit') || q.includes('finance') || q.includes('margin')
        ? 'ceo'
        : q.includes('order') || q.includes('task') || q.includes('supplier') || q.includes('catalog')
        ? 'operations'
        : 'medical';
    return {
      workspaceId,
      answer: `Switched to **${workspaceId.toUpperCase()}** workspace. Snapshot (capped at 50): ${snapshot.pendingOrders} pending orders, ${snapshot.pendingRx} pending/draft prescriptions, ${snapshot.activeProtocols} active protocols.`,
      suggestedJobType: q.includes('catalog') || q.includes('product') ? 'catalog_audit' : q.includes('protocol') ? 'protocol_enrichment_scan' : null,
      snapshot,
    };
  };

  if (!GEMINI_API_KEY) {
    return NextResponse.json(fallbackRoute());
  }

  try {
    const prompt = `You route an Admin Command Center query to the best workspace and answer concisely using the live snapshot.
Query: "${query}"
Live Snapshot (each query capped at 50 docs): ${JSON.stringify(snapshot)}

Return ONLY valid JSON:
{
  "workspaceId": "ceo" | "operations" | "medical",
  "answer": "1-2 concise sentences answering the admin with exact numbers from the snapshot when relevant",
  "suggestedJobType": null | "catalog_audit" | "protocol_enrichment_scan" | "ask_atlas_brief",
  "suggestedRoute": null | "/admin"
}`;

    const { text } = await generateWithResilientGemini({
      tier: AI_TIER.LITE,
      apiKey: GEMINI_API_KEY,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { temperature: 0.1, maxOutputTokens: 320, responseMimeType: 'application/json' },
    });

    const parsed = JSON.parse(String(text || '').replace(/^```(?:json)?/i, '').replace(/```$/, '').trim());
    const validWs = ['ceo', 'operations', 'medical'].includes(parsed?.workspaceId) ? parsed.workspaceId : 'ceo';
    const validJobs = ['catalog_audit', 'protocol_enrichment_scan', 'ask_atlas_brief'];
    return NextResponse.json({
      workspaceId: validWs,
      answer: parsed?.answer || fallbackRoute().answer,
      suggestedJobType: validJobs.includes(parsed?.suggestedJobType) ? parsed.suggestedJobType : null,
      suggestedRoute: typeof parsed?.suggestedRoute === 'string' && parsed.suggestedRoute.startsWith('/admin') ? parsed.suggestedRoute : null,
      snapshot,
    });
  } catch {
    return NextResponse.json(fallbackRoute());
  }
}
