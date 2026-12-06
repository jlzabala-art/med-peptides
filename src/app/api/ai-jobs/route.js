import { NextResponse, after } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { FieldValue } from 'firebase-admin/firestore';
import { getServerSessionUser, isAdminServerSession } from '@/lib/serverAdminAuth';
import { ALLOWED_JOB_TYPES, buildInitialSteps, executeAtlasJob } from '@/lib/ai/atlasJobRunner';

/**
 * GET /api/ai-jobs
 * Admin-only: lists up to 25 recent Atlas background jobs, or fetches `?id=<jobId>`.
 */
export async function GET(req) {
  const isAdmin = await isAdminServerSession();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (!adminDb) {
    return NextResponse.json({ error: 'Firestore Admin unavailable' }, { status: 503 });
  }

  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get('id');

  if (jobId) {
    const snap = await adminDb.collection('ai_jobs').doc(jobId).get();
    if (!snap.exists) return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    return NextResponse.json({ job: { id: snap.id, ...snap.data() } });
  }

  const snap = await adminDb
    .collection('ai_jobs')
    .orderBy('createdAt', 'desc')
    .limit(25)
    .get();

  const jobs = snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      type: data.type,
      status: data.status,
      progress: data.progress ?? 0,
      steps: data.steps || [],
      result: data.result || null,
      error: data.error || null,
      createdBy: data.createdBy || null,
      createdAt: data.createdAt?.toDate?.()?.toISOString?.() || null,
      completedAt: data.completedAt?.toDate?.()?.toISOString?.() || null,
    };
  });

  return NextResponse.json({ jobs });
}

/**
 * POST /api/ai-jobs
 * Admin-only: creates a background pipeline job and executes it asynchronously via `after()`.
 * Returns 202 Accepted immediately so the UI remains non-blocking (Golden Rule #25).
 */
export async function POST(req) {
  const isAdmin = await isAdminServerSession();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (!adminDb) {
    return NextResponse.json({ error: 'Firestore Admin unavailable' }, { status: 503 });
  }

  const body = await req.json().catch(() => ({}));
  const type = String(body?.type || '').trim();
  if (!ALLOWED_JOB_TYPES.includes(type)) {
    return NextResponse.json(
      { error: `Invalid job type. Allowed: ${ALLOWED_JOB_TYPES.join(', ')}` },
      { status: 400 }
    );
  }

  const user = await getServerSessionUser().catch(() => null);
  const steps = buildInitialSteps(type);
  const docRef = await adminDb.collection('ai_jobs').add({
    type,
    status: 'processing',
    progress: 5,
    steps,
    params: body?.params && typeof body.params === 'object' ? body.params : {},
    createdBy: user?.email || user?.uid || 'admin',
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  after(() => executeAtlasJob(docRef.id, type, body?.params || {}));

  return NextResponse.json(
    {
      job: {
        id: docRef.id,
        type,
        status: 'processing',
        progress: 5,
        steps,
      },
    },
    { status: 202 }
  );
}
