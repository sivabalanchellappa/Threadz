# Threadz — fashion storefront

A responsive, editorial-style fashion storefront inspired by modern Indian fashion marketplaces. The supplied Threadz ribbon artwork is used in the brand mark. The project is a lightweight Vite website with Firebase Authentication, Cloud Firestore, Firebase Storage, protected admin routes, and a Razorpay-ready checkout API.

## What's included

- Customer storefront, category browsing for Men, Women and Kids, search, product detail and quick-view panels.
- Email/password sign-up and sign-in, Google sign-in, phone-number sign-in with Firebase SMS OTP + invisible reCAPTCHA, password reset, account page and wishlist.
- Shopping bag with quantity controls, delivery calculation and checkout.
- Cash on delivery, plus Razorpay Checkout for UPI, cards, wallets and net banking after gateway setup.
- Hidden `/admin` route. A customer account cannot open it unless its Firestore profile has `role: "admin"`.
- Admin product creation with Men, Women and Kids categories, manual image upload to Firebase Storage, Firestore product records, product removal and recent orders.
- Firestore and Storage security rules. Customers cannot grant themselves admin access or write order/payment records directly.
- Vercel serverless order endpoints. Prices are read from Firestore on the server rather than trusted from the browser.
- Local preview mode so the UI and COD checkout can be reviewed before credentials are connected.

## Sample clothing photos

The homepage includes locally bundled sample lookbook photos for Men, Women and Kids in `assets/category-men.jpg`, `assets/category-women.jpg`, and `assets/category-kids.jpg`. Three matching sample products are included in the starter catalogue. These are AI-generated demo visuals; replace them with approved product photography before launch. See `SAMPLE-CLOTHING-PHOTOS.md`.

## Preview locally

A no-install interactive demo is included as `preview.html`. Open that file in a modern browser to review the storefront, sign-up flow, bag, local COD checkout, and local-only admin product form. It uses browser-local demo data and does not connect to Firebase or collect real payments.


Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). You can also serve the folder with Python for a simple static preview:

```bash
python -m http.server 4173
```

Then open `http://localhost:4173`.

### Preview the customer journey

1. Open **Create an account** and make a local preview account.
2. Browse the collection, save a product, add items to the bag and continue to checkout.
3. Select **Cash on delivery** to test the local order confirmation flow.
4. Demo accounts and orders are stored only in that browser's local storage. They are not real accounts or real orders.

### Preview the admin workspace (local preview only)

The admin route is intentionally not linked from the customer storefront. To inspect the admin design before Firebase is configured, open the browser developer console on the local preview and run:

```js
localStorage.setItem('threadz-preview-admin', 'enabled');
location.hash = '#admin';
```

This local-only switch is ignored as soon as Firebase is configured. Never use it as a production access-control mechanism.

## Connect Firebase

1. Create a Firebase project and register a **Web app** in Project settings.
2. Enable **Email/Password**, **Google**, and **Phone** under Authentication → Sign-in method. For phone sign-in, configure the SMS region policy (allow India), add your deployed Vercel domain under Authentication → Settings → Authorized domains, and configure billing/SMS quotas as required. Firebase Phone Auth uses an invisible reCAPTCHA challenge before sending an SMS. For development, add Firebase test phone numbers in Authentication → Sign-in method → Phone numbers for testing (these do not send real SMS).
3. Create a Cloud Firestore database and a Firebase Storage bucket.
4. The customer Firebase Web App config is centrally defined in `../shared/firebase/config.js` and imported by `src/firebase.js`. It uses the `threadz-looms` project and the customer Web App ID. It initializes Firebase App, Authentication, Firestore, Storage, and Analytics (Analytics starts only where the browser supports it). These browser config values are public identifiers; the security rules protect your data.
5. Install and sign in to the Firebase CLI, then deploy the included Firestore and Storage rules from this project folder:

   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use threadz-looms
   firebase deploy --only firestore:rules,storage
   ```

   The repository already contains `firebase.json`; you do not need to run `firebase init` again unless you intentionally want to change the Firebase services configured for this project.

6. Sign up once on the live site. In Firebase Console → Firestore, open `users/{your-auth-uid}` and change its `role` field from `user` to `admin`. Do this only for trusted staff. Sign out and sign back in. The `/#admin` route will then be available to that account only.
7. On the first admin session, the starter catalogue is seeded into Firestore if the `products` collection is empty. New products can then be added from the admin page. Product image uploads are saved in Firebase Storage.

The included Firestore rules prevent customers from changing their own role. Admin access is determined by the profile document at `users/{uid}`; it is not based on a hidden link or a browser-only flag.

## Payments and server environment

The preview checkout supports local Cash on Delivery. Live UPI/card/net-banking/wallet payments use Razorpay Checkout and require a Razorpay account and server credentials.

Add the following environment variables in **Vercel → Project → Settings → Environment Variables** for Preview and Production:

- `FIREBASE_SERVICE_ACCOUNT_JSON` — the complete Firebase Admin service-account JSON as a single-line JSON value. Generate this from Firebase/Google Cloud service-account credentials. Keep it private; never commit it to GitHub or add it to browser code.
- `RAZORPAY_KEY_ID` — `rzp_test_U6Pspc3zg3viE8` is preconfigured as the source default; you can also set it in Vercel to override it.
- `RAZORPAY_KEY_SECRET` — the matching test secret. Add it in Vercel environment variables only; keep it server-side and never commit it to GitHub.

The `/api/orders` endpoint verifies the Firebase ID token, reads product prices from Firestore, calculates shipping and creates the order. For online payments it creates a Razorpay order. `/api/verify-payment` validates the Razorpay signature, then fetches the payment from Razorpay and checks the order ID, INR amount and captured status before marking an order paid. Switch to live Razorpay keys only after completing test orders and checking your Razorpay account's activation requirements.

## GitHub and Vercel deployment

1. Create a GitHub repository and upload the contents of this folder (do not upload `.env`, service-account JSON, or secrets).
2. In Vercel, import that GitHub repository.
3. Use the Vite defaults: **Build command** `npm run build`, **Output directory** `dist`, **Install command** `npm install`.
4. Add the Firebase and Razorpay server environment variables above. Update the customer Web App values in `../shared/firebase/config.js`, commit, and redeploy. Do not create a second hard-coded Firebase config in the customer source.
5. Deploy the Firebase rules and add the Vercel deployment hostname to Firebase Authentication's authorized domains.
6. Test sign-up, Google sign-in, admin product upload, COD, and Razorpay test payments on the Vercel Preview URL before promoting to Production.

## Project structure

```text
threadz-storefront/
├── api/
│   ├── _firebase.js
│   ├── orders.js
│   └── verify-payment.js
├── assets/                 # Threadz logo and local editorial/product artwork
├── src/
│   ├── data.js             # Starter product catalogue
│   ├── firebase.js         # Firebase web app config + SDK bootstrap
│   └── main.js             # Storefront, auth, cart, checkout and admin UI
├── firestore.rules
├── storage.rules
├── firebase.json
├── vercel.json
└── styles.css
```

## Before launch checklist

- Confirm Email/Password, Google and Phone providers are enabled; allow India in the SMS region policy; deploy the included Firestore and Storage rules; then test email, Google, and phone/SMS sign-in. Test phone auth with Firebase fictional phone numbers before using real SMS.
- Add at least one trusted admin profile in Firestore.
- Add real product data, approved product photography, size charts, inventory, delivery policy and return policy.
- Set Firebase Admin and Razorpay test secrets in Vercel, then test end-to-end.
- Add Razorpay webhooks and operational order notifications before accepting production payments.
- Review privacy, terms, tax invoices, shipping charges and consumer support details for your business.

This is a working starter storefront and integration scaffold, not a live commerce account. Real sign-in, product sync, uploads and payment collection become active only after the corresponding Firebase and Razorpay setup is completed.

## Currency

Threadz is configured for India-only pricing in Indian Rupees (INR). The storefront formats every product, cart, order, and checkout amount with the Indian locale (`en-IN`) and `₹` symbol. Razorpay orders are created with `currency: 'INR'`; no USD or dollar pricing is used.
