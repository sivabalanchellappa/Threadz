const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

initializeApp();

const OWNER_EMAIL = 'sivabalanchellappa0404@gmail.com';
const REGION = 'asia-south1';

/**
 * First-owner bootstrap.
 * Only the exact, email-verified owner identity can receive admin role.
 * Admin SDK writes bypass client Firestore rules; no client can self-promote.
 */
exports.bootstrapThreadzOwner = onCall({ region: REGION, enforceAppCheck: false }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in before requesting owner access.');
  }

  const token = request.auth.token || {};
  const email = String(token.email || '').trim().toLowerCase();

  if (email !== OWNER_EMAIL || token.email_verified !== true) {
    throw new HttpsError('permission-denied', 'This verified account is not the configured THREADZ store owner.');
  }

  const uid = request.auth.uid;
  const db = getFirestore();
  const userRef = db.collection('users').doc(uid);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    const existing = snap.exists ? snap.data() : {};

    // Refuse to overwrite another user's identity data; preserve profile fields.
    tx.set(userRef, {
      displayName: existing.displayName || token.name || '',
      email: OWNER_EMAIL,
      role: 'admin',
      owner: true,
      ownerApprovedAt: existing.ownerApprovedAt || FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp()
    }, { merge: true });
  });

  return { ok: true, role: 'admin' };
});
