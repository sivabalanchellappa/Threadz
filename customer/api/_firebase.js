import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

let cached = null;
export function adminServices() {
  if (cached) return cached;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('Server is missing FIREBASE_SERVICE_ACCOUNT_JSON.');
  let serviceAccount;
  try { serviceAccount = JSON.parse(raw); }
  catch { throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON must contain valid service-account JSON.'); }
  const app = getApps().length ? getApps()[0] : initializeApp({ credential: cert(serviceAccount) });
  cached = { auth: getAuth(app), db: getFirestore(app) };
  return cached;
}

export async function requireUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw Object.assign(new Error('Sign in to continue.'), { status: 401 });
  const { auth } = adminServices();
  try { return await auth.verifyIdToken(token); }
  catch { throw Object.assign(new Error('Your session has expired. Please sign in again.'), { status: 401 }); }
}

export function sendError(res, error) {
  const status = Number(error?.status) || 500;
  res.status(status).json({ error: status === 500 ? 'Something went wrong on the server. Check the deployment environment variables.' : error.message });
}
