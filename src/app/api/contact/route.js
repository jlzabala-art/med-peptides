import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';

export async function POST(req) {
  try {
    const body = await req.json();
    const name = String(body?.name || '').trim().slice(0, 160);
    const email = String(body?.email || '').trim().slice(0, 180);
    const organization = String(body?.organization || '').trim().slice(0, 180);
    const message = String(body?.message || '').trim().slice(0, 3000);
    const type = ['supplier', 'clinic', 'patient'].includes(body?.type) ? body.type : 'clinic';

    if (!name || !email || !message) {
      return NextResponse.json({ error: 'Name, email, and message are required.' }, { status: 400 });
    }

    const db = getAdminDb();
    const docRef = await db.collection('contact_inquiries').add({
      type,
      name,
      email,
      organization,
      message,
      source: String(body?.source || 'contact_page').slice(0, 64),
      status: 'pending',
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, id: docRef.id });
  } catch (err) {
    console.error('[/api/contact] Error:', err);
    return NextResponse.json({ error: 'Failed to submit inquiry.' }, { status: 500 });
  }
}
