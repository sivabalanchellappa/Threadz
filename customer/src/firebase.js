// Customer Web App — THREADZ & LOOMS Firebase client.
import { customerFirebaseConfig as firebaseConfig } from '../../shared/firebase/config.js';
export { firebaseConfig };
export const firebaseConfigured = true;
let services = null;

export async function connectFirebase() {
  if (services) return services;
  const version = '13.4.0';
  const [appSdk, authSdk, dbSdk, storageSdk, analyticsSdk] = await Promise.all([
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'),
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js'),
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js'),
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js'),
  ]);
  const app = appSdk.initializeApp(firebaseConfig);
  const auth = authSdk.initializeAuth(app, {
    persistence: [authSdk.browserLocalPersistence, authSdk.inMemoryPersistence],
    popupRedirectResolver: authSdk.browserPopupRedirectResolver,
  });
  const db = dbSdk.initializeFirestore(app, { experimentalForceLongPolling: true });
  const storage = storageSdk.getStorage(app);
  let analytics = null;
  try {
    if (await analyticsSdk.isSupported()) analytics = analyticsSdk.getAnalytics(app);
  } catch (error) {
    console.info('Firebase Analytics unavailable in this browser.', error);
  }
  services = { app, auth, db, storage, analytics, authSdk, dbSdk, storageSdk };
  return services;
}
