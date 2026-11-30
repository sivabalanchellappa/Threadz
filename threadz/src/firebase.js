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

  // Keep all modular Firebase SDK imports on the same version.
  const version = '13.4.0';
  const [appSdk, authSdk, dbSdk, storageSdk, analyticsSdk] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${version}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${version}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${version}/firebase-firestore.js`),
    import(`https://www.gstatic.com/firebasejs/${version}/firebase-storage.js`),
    import(`https://www.gstatic.com/firebasejs/${version}/firebase-analytics.js`),
  ]);

  const app = appSdk.initializeApp(firebaseConfig);
  const auth = authSdk.getAuth(app);
  const db = dbSdk.getFirestore(app);
  const storage = storageSdk.getStorage(app);

  // Analytics is optional and is not supported in every browser/environment.
  let analytics = null;
  try {
    if (await analyticsSdk.isSupported()) analytics = analyticsSdk.getAnalytics(app);
  } catch (error) {
    console.info('Firebase Analytics is unavailable in this environment.', error);
  }

  services = { app, auth, db, storage, analytics, authSdk, dbSdk, storageSdk };
  return services;
}
