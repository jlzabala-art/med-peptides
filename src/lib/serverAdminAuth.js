import { cookies, headers } from 'next/headers';
import { getTokens } from 'next-firebase-auth-edge';
import { serverConfig } from '@/authConfig';
import { adminAuth, adminDb } from '@/lib/firebaseAdmin';

export const ADMIN_EMAILS = [
  'jlzabala@gmail.com',
  'jose@mediluxeme.com',
  'jose@mediluxem.com',
  'jose@mediluxe.com',
  'admin@atlashealth-services.com',
  'admin@regenpept.test',
  'kasia@mediluxeme.com',
  'business@mediluxeme.com',
];

/**
 * Resolves the authenticated Firebase user from:
 * 1. `__session` cookie (forwarded through Firebase Hosting CDN -> Cloud Run)
 * 2. Legacy `AuthToken` cookie (next-firebase-auth-edge)
 * 3. `Authorization: Bearer <idToken>` header
 */
export async function getServerSessionUser() {
  try {
    const cookieStore = await cookies();

    const sessionVal = cookieStore.get('__session')?.value;
    if (sessionVal && adminAuth) {
      try {
        return await adminAuth.verifySessionCookie(sessionVal, true);
      } catch {
        try {
          return await adminAuth.verifySessionCookie(sessionVal, false);
        } catch {
          try {
            return await adminAuth.verifyIdToken(sessionVal);
          } catch {
            // Fall through to legacy cookie / bearer header
          }
        }
      }
    }

    if (cookieStore.has(serverConfig.cookieName)) {
      try {
        const tokens = await getTokens(cookieStore, {
          apiKey: serverConfig.firebaseApiKey,
          cookieName: serverConfig.cookieName,
          cookieSignatureKeys: serverConfig.cookieSignatureKeys,
          serviceAccount: serverConfig.serviceAccount,
        });
        if (tokens?.decodedToken) return tokens.decodedToken;
      } catch {
        // Ignore invalid legacy cookie
      }
    }
  } catch (err) {
    if (err?.digest?.startsWith('DYNAMIC_SERVER_USAGE') || err?.message?.includes('Dynamic server usage')) {
      throw err;
    }
  }

  try {
    const headerStore = await headers();
    const authHeader = headerStore.get('Authorization') || headerStore.get('authorization') || '';
    if (authHeader.startsWith('Bearer ') && adminAuth) {
      const bearer = authHeader.slice(7).trim();
      if (bearer) {
        return await adminAuth.verifyIdToken(bearer);
      }
    }
  } catch (err) {
    if (err?.digest?.startsWith('DYNAMIC_SERVER_USAGE') || err?.message?.includes('Dynamic server usage')) {
      throw err;
    }
  }

  return null;
}

/**
 * Checks on the server whether the current request belongs to an authenticated Admin.
 * Returns false for unauthenticated visitors, doctors, patients, wholesalers, or competitors.
 */
export async function isAdminServerSession() {
  try {
    const decoded = await getServerSessionUser();
    if (!decoded) return false;

    const role = String(decoded.role || '').toLowerCase().trim();
    const email = String(decoded.email || '').toLowerCase().trim();
    if (role === 'admin' || decoded.admin === true || ADMIN_EMAILS.includes(email)) {
      return true;
    }

    if (adminDb && decoded.uid) {
      const userDoc = await adminDb.collection('users').doc(decoded.uid).get().catch(() => null);
      if (userDoc?.exists) {
        const data = userDoc.data();
        if (
          String(data?.role || '').toLowerCase().trim() === 'admin' ||
          data?.isAdmin === true ||
          (Array.isArray(data?.roles) && data.roles.map((r) => String(r).toLowerCase().trim()).includes('admin'))
        ) {
          return true;
        }
      }
    }

    return false;
  } catch (err) {
    if (err?.digest?.startsWith('DYNAMIC_SERVER_USAGE') || err?.message?.includes('Dynamic server usage')) {
      throw err;
    }
    return false;
  }
}
