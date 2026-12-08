import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const dynamic = 'force-dynamic';

export const POST = withApiHandler(
  async ({ body, db }) => {
    const email = String(body?.email || '').trim().toLowerCase();
    const lang = body?.lang === 'es' ? 'es' : 'en';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ ok: false, error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const docId = email.replace(/[^a-z0-9._-]/g, '_');
    await db.collection('journalSubscribers').doc(docId).set(
      {
        email,
        lang,
        source: String(body?.source || 'clinical-journal'),
        status: 'active',
        updatedAt: new Date(),
      },
      { merge: true }
    );

    return NextResponse.json({ ok: true, email });
  },
  { auth: 'public', requireDb: true }
);
