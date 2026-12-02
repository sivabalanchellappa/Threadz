# THREADZ delivery milestones

## Milestone 1 — repository audit and platform foundations
- [x] Review uploaded ZIP and current `main` branch structure.
- [x] Preserve existing storefront, separate admin app, Firebase rules, brand assets and payment API source.
- [x] Create isolated branch `rebuild/production-platform`.
- [x] Add FastAPI foundation with Firebase ID-token verification and Firestore-backed admin authorization.
- [x] Add authenticated profile, public product listing and admin product/order API foundations.
- [x] Add Flutter app package and initial branded app shell.
- [ ] Run frontend builds, Python tests and Flutter analysis in a configured build environment.

## Milestone 2 — React + TypeScript migration (preview implementation)
- [x] Add React 19, TypeScript and Vite React plugin to the customer and admin apps.
- [x] Add a React/TypeScript storefront preview with category filtering, search, sorting, product quick view, wishlist state and local cart.
- [x] Add a separate React/TypeScript admin preview with Firebase email/Google sign-in, Firestore role gate, catalogue create/delete, inventory, customers and order status management.
- [x] Keep the existing production entry points intact; React previews are enabled only with `?react-preview=1` until feature parity and security QA are complete.
- [ ] Build and test both React previews on Vercel; resolve any compile/runtime issues.
- [ ] Port the remaining legacy customer account, phone auth, address, checkout/payment and tracking workflows before switching the default entry point.
- [ ] Verify admin App Check initialization and role-gated Firestore rules before switching the default admin entry point.

## Remaining milestones
3. Complete customer shopping, profile, order, address and checkout workflows against shared Firebase data.
4. Complete admin catalog, inventory, customers, orders, reports and content management.
5. Complete Flutter authentication and shopping workflows.
6. Security rules, App Check enforcement verification, automated tests, deployment and release QA.

## Release gates
A feature is production-ready only after tests, authorization checks and deployment verification. Payment UI alone is not evidence of a captured payment. React previews do not replace the current production experience until parity and release checks pass.
