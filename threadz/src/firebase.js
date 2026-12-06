// Threadz Firebase web app configuration.
// Firebase web config values identify the project; protect data with Auth + Rules.
export const firebaseConfig = {
  apiKey: 'AIzaSyDhPMPumPH7ZraxNfvGLZPg-aAeDYrn0Qo',
  authDomain: 'threadz-garments.firebaseapp.com',
  projectId: 'threadz-garments',
  storageBucket: 'threadz-garments.firebasestorage.app',
  messagingSenderId: '756411704363',
  appId: '1:756411704363:web:9f16a28cdebc00ac42b66e',
  measurementId: 'G-73RL19BK04',
};

export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId &&
  firebaseConfig.storageBucket && firebaseConfig.appId
);

let services = null;
export async function connectFirebase() {
  if (!firebaseConfigured) return null;
  if (services) return services;

  // Use literal CDN imports so Vite leaves the Firebase SDK URLs intact.
  const [appSdk, authSdk, dbSdk, storageSdk, analyticsSdk, appCheckSdk] = await Promise.all([
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'),
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js'),
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js'),
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js'),
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js'),
  ]);

  const app = appSdk.initializeApp(firebaseConfig);
  // App Check must be initialized before Firebase Auth, Firestore, and Storage.
  const appCheckProvider = new appCheckSdk.ReCaptchaEnterpriseProvider(
    '6LeCPTsuAAAAABYRx_598y9gLcPRhpGfJtb_xN3n'
  );
  const appCheck = appCheckSdk.initializeAppCheck(app, {
    provider: appCheckProvider,
    isTokenAutoRefreshEnabled: true,
  });

  // Prefer browser-local persistence and fall back to in-memory storage on
  // browsers where local storage is unavailable. This avoids IndexedDB-only
  // persistence failures that can surface as auth/internal-error on mobile.
  const auth = authSdk.initializeAuth(app, {
    persistence: [authSdk.browserLocalPersistence, authSdk.inMemoryPersistence],
    popupRedirectResolver: authSdk.browserPopupRedirectResolver,
  });
  // Use long-polling transport for better compatibility with restrictive mobile networks/proxies.
  const db = dbSdk.initializeFirestore(app, { experimentalForceLongPolling: true });
  const storage = storageSdk.getStorage(app);

  // Analytics is optional and is not supported in every browser/environment.
  let analytics = null;
  try {
    if (await analyticsSdk.isSupported()) analytics = analyticsSdk.getAnalytics(app);
  } catch (error) {
    console.info('Firebase Analytics is unavailable in this environment.', error);
  }

  services = { app, appCheck, auth, db, storage, analytics, authSdk, dbSdk, storageSdk };
  return services;
}
