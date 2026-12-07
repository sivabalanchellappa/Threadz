// Public Firebase web configuration for the two independent Vercel apps.
// These values identify the Firebase project; Firestore and Storage Rules enforce access.
const common = {
  apiKey: 'AIzaSyBF37WvXS_PdNSG98XC4jSnxjPCvR7R5Sw',
  authDomain: 'threadz-looms.firebaseapp.com',
  projectId: 'threadz-looms',
  storageBucket: 'threadz-looms.firebasestorage.app',
  messagingSenderId: '852713282391',
};
export const customerFirebaseConfig = {
  ...common,
  appId: '1:852713282391:web:19bcaff234c028d963fc12',
  measurementId: 'G-ST0TWZLNT0',
};
export const adminFirebaseConfig = {
  ...common,
  appId: '1:852713282391:web:ed69a6219ebf73f963fc12',
  measurementId: 'G-Y1BSL9G1FK',
};
