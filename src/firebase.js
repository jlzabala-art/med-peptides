import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { getAnalytics } from 'firebase/analytics';
import { initStorageQuotaGuard } from './utils/storageQuotaGuard.js';

// NEXT_PUBLIC_* vars are baked into the bundle at build time.
// If the env var is missing, the hardcoded fallback below covers local/CI environments.
// Only warn (not error) so the console doesn't alarm users unnecessarily.
if (typeof window !== 'undefined' && !process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
  console.warn('[Firebase] NEXT_PUBLIC_FIREBASE_API_KEY not found in bundle — using built-in fallback config. Set this in GitHub Actions secrets > production environment to silence this warning.');
}

const isAtlasProdHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'www.atlashealth-services.com' ||
    window.location.hostname === 'atlashealth-services.com');

const firebaseConfig = {
  // Non-secret identifiers — safe to have fallbacks for local dev convenience
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyDOV2zFeLGtPsE_O2b-gR3NHZygPspiSws",
  // Use same-origin authDomain on Atlas production hosts so iOS Safari / WebKit ITP
  // does not partition or drop signInWithRedirect state across firebaseapp.com.
  authDomain: isAtlasProdHost
    ? window.location.hostname
    : (process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "med-peptides-app-27a3a.firebaseapp.com"),
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "med-peptides-app",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "med-peptides-app.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "514143707883",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:514143707883:web:6c12470433ef6c992714ae",
};

let app;
let firestoreDb;

if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
  if (typeof window !== 'undefined') {
    initStorageQuotaGuard();
    try {
      // In Safari/WebKit, persistentMultipleTabManager causes WebLocks deadlocks
      // and IndexedDB quota contention that forces Firestore into offline error state.
      const isSafari = typeof navigator !== 'undefined' && 
        (/^((?!chrome|android).)*safari/i.test(navigator.userAgent) || 
         (/AppleWebKit/i.test(navigator.userAgent) && !/Chrome/i.test(navigator.userAgent)));

      if (isSafari) {
        // Safari/WebKit: use memoryLocalCache() with long-polling to avoid both WebLocks
        // multi-tab deadlocks AND single-tab IndexedDB exclusive lock failed-precondition warnings
        // when multiple Safari tabs are open (repository 4-layer RAM + localStorage cache handles persistence).
        firestoreDb = initializeFirestore(app, {
          localCache: memoryLocalCache(),
          experimentalForceLongPolling: true
        });
      } else {
        firestoreDb = initializeFirestore(app, {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager()
          })
        });
      }
    } catch (e) {
      console.warn('[Firebase] Fallback to standard/memory Firestore instance:', e?.message || e);
      try {
        firestoreDb = initializeFirestore(app, {
          localCache: memoryLocalCache()
        });
      } catch {
        firestoreDb = getFirestore(app);
      }
    }
  } else {
    firestoreDb = getFirestore(app);
  }
} else {
  app = getApp();
  firestoreDb = getFirestore(app);
}

export const auth = getAuth(app);
export const db = firestoreDb;
export const functions = getFunctions(app, 'europe-west3');
export const storage = getStorage(app);

// Messaging (only supported in browsers)
let messagingInstance = null;
if (typeof window !== 'undefined') {
  import('firebase/messaging').then(({ getMessaging, isSupported }) => {
    isSupported().then((supported) => {
      if (supported) {
        messagingInstance = getMessaging(app);
      }
    });
  });
}
export const getMessagingInstance = () => messagingInstance;

// Mock analytics for server-side
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;

export { ref, uploadBytes, getDownloadURL };
export default app;
