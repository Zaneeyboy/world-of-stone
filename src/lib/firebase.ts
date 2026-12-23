import { initializeApp, getApps, getApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { browserLocalPersistence, connectAuthEmulator, getAuth, inMemoryPersistence, initializeAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const storage = getStorage(app);

// Guard auth initialization — getAuth() throws at module-eval time when the
// API key is absent (e.g. Vercel build without env vars). Auth is only used
// in client-side admin pages where NEXT_PUBLIC_* vars are always present.
let authInstance: ReturnType<typeof getAuth> | null = null;

if (process.env.NEXT_PUBLIC_FIREBASE_API_KEY && typeof window !== 'undefined') {
  try {
    // Initialize with local persistence first, with in-memory fallback when storage is blocked.
    authInstance = initializeAuth(app, {
      persistence: [browserLocalPersistence, inMemoryPersistence],
    });
  } catch {
    authInstance = getAuth(app);
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const auth: ReturnType<typeof getAuth> = (authInstance as any) ?? (null as any);

// Local testing against the Firebase emulators, never the live data.
if (process.env.NEXT_PUBLIC_USE_EMULATORS === '1' && typeof window !== 'undefined') {
  connectFirestoreEmulator(db, '127.0.0.1', 8086);
  if (authInstance) connectAuthEmulator(authInstance, 'http://127.0.0.1:9099', { disableWarnings: true });
}

export default app;
