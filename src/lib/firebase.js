import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';

const RUNTIME_CONFIG_KEY = 'nfs_garage_firebase_runtime_config';

function getRuntimeConfig() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(RUNTIME_CONFIG_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const runtimeConfig = getRuntimeConfig();

export const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    runtimeConfig.apiKey ||
    'AIzaSyD_KqGEUgJHgbPjLRRncUlhFcYrD_XTKJ4',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    runtimeConfig.authDomain ||
    'carshowroom-c5e42.firebaseapp.com',
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID ||
    runtimeConfig.projectId ||
    'carshowroom-c5e42',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    runtimeConfig.storageBucket ||
    'carshowroom-c5e42.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    runtimeConfig.messagingSenderId ||
    '56231552284',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    runtimeConfig.appId ||
    '1:56231552284:web:02be7eb9f07d21040646d9',
  measurementId:
    import.meta.env.VITE_FIREBASE_MEASUREMENT_ID ||
    runtimeConfig.measurementId ||
    'G-6QCY3W3HXT',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let app = null;
let auth = null;
let db = null;
let storage = null;
let analytics = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);

  if (typeof window !== 'undefined') {
    isSupported()
      .then((supported) => {
        if (supported && app) {
          analytics = getAnalytics(app);
        }
      })
      .catch(() => {
        // Analytics unavailable in unsupported environments
      });
  }
}

export function saveRuntimeFirebaseConfig(configObj) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(RUNTIME_CONFIG_KEY, JSON.stringify(configObj));
}

export function clearRuntimeFirebaseConfig() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(RUNTIME_CONFIG_KEY);
}

export { app, auth, db, storage, analytics };
