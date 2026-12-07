# THREADZ & LOOMS

Premium fashion commerce monorepo with two independently deployed Vite applications sharing one Firebase project.

## Applications
- `customer/` — public shopping experience: Men, Women, Kids, New Arrivals, Accessories, product search, product details, wishlist, cart, checkout, account and order history.
- `admin/` — separate protected admin workspace for catalogue, inventory, orders, customers, promotions, sales and store settings.
- `shared/firebase/config.js` — the two Firebase Web App configurations for the same Firebase project `threadz-looms`.
- `firebase/` — Firestore and Storage security rules.

## Firebase configuration
Both Web Apps use project `threadz-looms`, the same Auth tenant, Firestore database and Storage bucket. Their Firebase App IDs and Measurement IDs are intentionally distinct:
- Customer App ID: `1:852713282391:web:19bcaff234c028d963fc12`
- Admin App ID: `1:852713282391:web:ed69a6219ebf73f963fc12`

The browser Firebase configuration is public project metadata, not a service-account credential. Security is enforced by Firestore and Storage rules. Do not put Firebase Admin service-account JSON or Razorpay secrets in source control.

## Local development
Use Node.js 20+.

```bash
cd customer
npm install
npm run dev
```

For the admin app, open a second terminal:
```bash
cd admin
npm install
npm run dev
```

## Vercel monorepo projects
Both Vercel projects are linked to this same GitHub repository and production branch `main`.
- Customer Vercel project: Root Directory = `customer`; Build = `npm run build`; Output = `dist`.
- Admin Vercel project: Root Directory = `admin`; Build = `npm run build`; Output = `dist`.

Enable access to files outside the project root if Vercel asks, because both apps import the shared config at `../shared/firebase/config.js`. The Vercel project setting `sourceFilesOutsideRootDirectory` should be enabled.

Add the deployed hostnames to Firebase Console → Authentication → Settings → Authorized domains. Enable Email/Password, Google and Phone providers. For Phone Auth, allow India in the SMS region policy and configure reCAPTCHA as required.

## First admin account
1. Create an account from the customer site or the admin login form.
2. In Firebase Console → Firestore → `users` → the account's UID, change `role` from `user` to `admin`.
3. Sign out and sign in again at the admin website.

The admin app checks the Firestore user role after authentication. Customers cannot change their own role through client writes. Keep admin role assignment limited to the store owner.

## Firestore and Storage rules
Deploy from the repository root:
```bash
npm install -g firebase-tools
firebase login
firebase use threadz-looms
firebase deploy --only firestore:rules,storage
```

## Orders and payments
The customer app includes the existing server endpoints under `customer/api`. Configure `FIREBASE_SERVICE_ACCOUNT_JSON` in the customer Vercel project's server environment. For Razorpay, add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` as server-side environment variables only. Do not use a test key for live orders. Cash on Delivery can be offered without a gateway; online payment requires a correctly configured Razorpay account and verified payment callbacks.

## Launch checks
- Test email/password, Google and phone authentication on both deployed hostnames.
- Confirm both sites read the same Firestore products and orders.
- Confirm a normal customer cannot enter the admin workspace or write product records.
- Confirm the admin account can create/edit products and upload product images.
- Test COD and Razorpay test-mode checkout before enabling production payments.
