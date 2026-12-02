# THREADZ delivery milestones

## Milestone 1 — repository audit and platform foundations
- [x] Review uploaded ZIP and current `main` branch structure.
- [x] Preserve existing storefront, separate admin app, Firebase rules, brand assets and payment API source.
- [x] Create isolated branch `rebuild/production-platform`.
- [x] Add FastAPI foundation with Firebase ID-token verification and Firestore-backed admin authorization.
- [x] Add authenticated profile, public product listing and admin product/order API foundations.
- [x] Add Flutter app package and initial branded app shell.
- [ ] Run frontend builds, Python tests and Flutter analysis in a configured build environment.
- [ ] Deploy API and mobile app; verify production secrets, App Check and payment gateway.

## Next milestones
2. Convert the existing customer storefront and admin dashboard to React + TypeScript without losing working features.
3. Complete customer shopping, profile, order, address and checkout workflows against shared Firebase data.
4. Complete admin catalog, inventory, customers, orders, reports and content management.
5. Complete Flutter authentication and shopping workflows.
6. Security rules, App Check enforcement verification, automated tests, deployment and release QA.

## Release gates
A feature is production-ready only after tests, authorization checks and deployment verification. Payment UI alone is not evidence of a captured payment.
