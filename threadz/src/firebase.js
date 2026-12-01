// Threadz Firebase web app configuration.
// VITE_ variables are injected by Vite at build time. Firebase web config is public;
// protect access with Firebase Authentication and Firestore/Storage Security Rules.
const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || '',
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.storageBucket &&
  firebaseConfig.appId
);

let services = null;
export async function connectFirebase() {
  if (!firebaseConfigured) throw new Error('Firebase web configuration is incomplete. Add the VITE_FIREBASE_* variables to the Vercel project and rebuild.');
  if (services) return services;

  // Core services are required. Analytics is optional so a browser/network restriction
  // cannot prevent authentication, Firestore, or checkout from initializing.
  const version = '13.4.0';
  const [appSdk, authSdk, dbSdk, storageSdk] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${version}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${version}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${version}/firebase-firestore.js`),
    import(`https://www.gstatic.com/firebasejs/${version}/firebase-storage.js`),
  ]);
  const app = appSdk.initializeApp(firebaseConfig);

  // App Check uses the public reCAPTCHA Enterprise site key. Register the same
  // key for this web app in Firebase Console > App Check before enforcing it.
  let appCheck = null;
  const recaptchaEnterpriseSiteKey = env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY || '';
  if (recaptchaEnterpriseSiteKey) {
    try {
      const appCheckSdk = await import(`https://www.gstatic.com/firebasejs/${version}/firebase-app-check.js`);
      appCheck = appCheckSdk.initializeAppCheck(app, {
        provider: new appCheckSdk.ReCaptchaEnterpriseProvider(recaptchaEnterpriseSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    } catch (error) {
      console.error('Threadz: Firebase App Check initialization failed.', error);
    }
  }

  const auth = authSdk.getAuth(app);
  const db = dbSdk.getFirestore(app);
  const storage = storageSdk.getStorage(app);

  let analytics = null;
  try {
    const analyticsSdk = await import(`https://www.gstatic.com/firebasejs/${version}/firebase-analytics.js`);
    if (await analyticsSdk.isSupported()) analytics = analyticsSdk.getAnalytics(app);
  } catch (error) {
    console.info('Threadz: Analytics unavailable; core Firebase services remain active.', error);
  }
  services = { app, auth, db, storage, analytics, authSdk, dbSdk, storageSdk };
  return services;
}
