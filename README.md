# Threadz — premium fashion commerce platform

**Brand:** THREADZ — *Style That Moves With You.*

## Repository layout

- `threadz/` — customer storefront (existing Vite application and Firebase integration).
- `admin-site/` — separately deployable admin portal; admin access is controlled by the Firestore user role.
- `services/python-api/` — FastAPI service. Milestone 1 adds Firebase ID-token verification, Firestore-backed admin authorization, product read/admin write routes, and admin order listing.
- `mobile/threadz_app/` — Flutter/Dart application foundation for Android and iOS.
- `firestore.rules` — existing restrictive Firestore rules.

## Current implementation status

See [MILESTONES.md](./MILESTONES.md) for delivery status and release gates.

The customer and admin web applications are existing Vite/JavaScript applications with TypeScript model/entry-point files. They have not yet been migrated to the requested React + TypeScript architecture. The Flutter directory is currently an app shell, not a complete shopping app.

The Python API is a foundation, not yet a production deployment. It requires Firebase Application Default Credentials (or `GOOGLE_APPLICATION_CREDENTIALS`) and environment configuration. Do not put service-account JSON files in the repository.

## Firebase

Project ID: `threadz-garments`

Configure Firebase Authentication, Firestore, Storage and App Check in the Firebase console. The Firebase web configuration is a public client identifier; authorization must be enforced through Firebase Authentication, App Check and restrictive Security Rules. Never expose Admin SDK credentials or private payment secrets in frontend code.

## Local development

### Customer storefront
```bash
cd threadz
npm install
npm run dev
npm run build
```

### Admin portal
```bash
cd admin-site
npm install
npm run dev
npm run build
```

### Python API
```bash
cd services/python-api
python -m venv .venv
# Activate the virtual environment, then:
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

Set `GOOGLE_APPLICATION_CREDENTIALS` to a secure local service-account file, or use the hosting provider's workload identity. The API's interactive documentation is available at `/docs` when running locally.

### Flutter
See [mobile/threadz_app/README.md](./mobile/threadz_app/README.md). Configure the app with FlutterFire for project `threadz-garments` before running on a device.

## Deployment

- Deploy `threadz/` and `admin-site/` as separate Vercel projects with their own root directories and environment settings.
- Deploy `services/python-api/` to a Python-compatible host and configure the exact production CORS origins.
- Build Android APK/AAB only after FlutterFire configuration and device testing.
- Verify Firebase authorized domains, App Check registration/enforcement and all production environment variables before release.

A payment option in the interface is not proof of payment. Live online payments require a configured gateway and server-side signature/webhook verification.
