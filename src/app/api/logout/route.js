import { NextResponse } from 'next/server';

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store, max-age=0' };

function handleLogout() {
  const response = NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });

  for (const name of ['__session', 'AuthToken']) {
    response.cookies.set(name, '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
  }

  return response;
}

export async function GET() {
  return handleLogout();
}

export async function POST() {
  return handleLogout();
}
