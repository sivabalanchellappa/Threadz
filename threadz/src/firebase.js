// Threadz Firebase web app configuration.
// These web configuration values identify the Firebase project; protect data with Auth + Firestore Rules.
export const firebaseConfig = {
  apiKey: 'AIzaSyBpQDmmLMwa8WxuAUCZOVyIv4bDOGxchhc',
  authDomain: 'threadz-clothes.firebaseapp.com',
  projectId: 'threadz-clothes',
  storageBucket: 'threadz-clothes.firebasestorage.app',
  messagingSenderId: '1022110511583',
  appId: '1:1022110511583:web:fb26b7b93f090275ba946a',
  measurementId: 'G-PNMWY43K98',
};

export const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.storageBucket && firebaseConfig.appId);

let services = null;
export async function connectFirebase() {
  if (!firebaseConfigured) throw new Error('Firebase web configuration is incomplete. Check src/firebase.js.');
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
