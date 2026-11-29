import { NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebaseAdmin';

const SESSION_DURATION_MS = 12 * 24 * 60 * 60 * 1000; // 12 days (Firebase max is 14 days)
const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store, max-age=0' };

async function extractIdToken(request) {
  const authHeader =
    request.headers.get('Authorization') || request.headers.get('authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  if (request.method === 'POST') {
    try {
      const body = await request.json();
      if (body && typeof body.idToken === 'string' && body.idToken.trim()) {
        return body.idToken.trim();
      }
    } catch {
      // ignore empty/non-JSON body
    }
  }

  return null;
}

async function handleLogin(request) {
  const idToken = await extractIdToken(request);
  if (!idToken) {
    return NextResponse.json(
      { ok: false, error: 'Missing Authorization Bearer token' },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  if (!adminAuth) {
    return NextResponse.json(
      { ok: false, error: 'Auth service unavailable' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn: SESSION_DURATION_MS,
    });

    const response = NextResponse.json(
      {
        ok: true,
        uid: decoded.uid,
        email: decoded.email || null,
        role: decoded.role || null,
        admin: Boolean(decoded.admin),
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );

    // Firebase Hosting strips all cookies except `__session` before forwarding to Cloud Run.
    response.cookies.set('__session', sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: Math.floor(SESSION_DURATION_MS / 1000),
    });

    return response;
  } catch (err) {
    console.warn('[api/login] Token verification or session cookie creation failed:', err?.message || err);
    return NextResponse.json(
      { ok: false, error: 'Invalid authentication token' },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }
}

export async function GET(request) {
  return handleLogin(request);
}

export async function POST(request) {
  return handleLogin(request);
}
