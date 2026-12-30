import 'server-only';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

function app(): App {
  return (
    getApps()[0] ??
    initializeApp(
      process.env.FIRESTORE_EMULATOR_HOST
        ? { projectId: required('FIREBASE_PROJECT_ID') }
        : {
            credential: cert({
              projectId: required('FIREBASE_PROJECT_ID'),
              clientEmail: required('FIREBASE_CLIENT_EMAIL'),
              privateKey: required('FIREBASE_PRIVATE_KEY').replace(/\\n/g, '\n'),
            }),
          },
    )
  );
}

/** Connects on first use, so a build without keys still works. */
function lazy<T extends object>(make: () => T): T {
  let real: T | undefined;
  return new Proxy({} as T, {
    get(_, key) {
      real ??= make();
      const value = Reflect.get(real, key, real);
      return typeof value === 'function' ? value.bind(real) : value;
    },
  });
}

export const adminAuth = lazy<Auth>(() => getAuth(app()));
export const adminDb = lazy<Firestore>(() => {
  const db = getFirestore(app());
  try {
    db.settings({ ignoreUndefinedProperties: true });
  } catch {
    // Already set by an earlier reload.
  }
  return db;
});
