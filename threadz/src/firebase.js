// Threadz Firebase web app configuration.
// Firebase web config values identify the project; protect data with Auth + Rules.
export const firebaseConfig = {
  apiKey: 'AIzaSyBpQDmmLMwa8WxuAUCZOVyIv4bDOGxchhc',
  authDomain: 'threadz-clothes.firebaseapp.com',
  projectId: 'threadz-clothes',
  storageBucket: 'threadz-clothes.firebasestorage.app',
  messagingSenderId: '1022110511583',
  appId: '1:1022110511583:web:fb26b7b93f090275ba946a',
  measurementId: 'G-PNMWY43K98',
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
  const db = dbSdk.getFirestore(app);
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
