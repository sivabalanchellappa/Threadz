# Threadz — responsive fashion commerce platform

## Applications
- `threadz/` — customer storefront with separate login, registration, account, wishlist, cart and checkout flows.
- `admin-site/` — separately deployed admin portal for product, order and customer management. Admin access is checked using the Firestore `users/{uid}.role === "admin"` profile.

## Frontend stack
- Vite + JavaScript, with TypeScript domain models and typed entry points.
- Bootstrap 5 utilities and responsive layout foundations.
- Custom CSS design system for the Threadz editorial fashion UI.
- Firebase Authentication, Firestore and Storage remain the production identity/data layer.

## Backend services
- `services/python-api`: FastAPI recommendation service starter.
- `services/java-api`: Java 21 / Spring Boot service starter.
- The Python and Java services are scaffolded source modules. They are **not yet deployed or wired to production Firestore**. Deploy them to a backend host, configure Firebase ID-token verification and set the frontend API URLs before enabling calls from the live storefront.
- Never expose service-account credentials in browser code.

## Vercel
| Project | Root directory | Production domain |
|---|---|---|
| Storefront | `threadz` | https://threadz-kappa.vercel.app |
| Admin | `admin-site` | https://threadz-admin.vercel.app |

Both Vercel apps build using `npm install`, `npm run build`, output directory `dist`.

## Local development
Run `npm install && npm run dev` separately inside `threadz/` and `admin-site/`.
Run the Python API with `uvicorn main:app --reload --port 8000` from `services/python-api/`.
Run the Java API with `mvn spring-boot:run` from `services/java-api/`.

## Security and payments
Keep Firestore rules restrictive and grant the admin role only to trusted accounts. A payment option in the UI is not proof of payment; live UPI/card payments require a verified payment-gateway integration and server-side signature verification.
