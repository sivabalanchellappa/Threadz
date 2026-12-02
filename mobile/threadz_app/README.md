# THREADZ Flutter app

Flutter client foundation for the THREADZ customer experience. The app will use Firebase project `threadz-garments` and authenticated FastAPI endpoints.

## Prerequisites
- Flutter stable SDK
- Firebase CLI and FlutterFire CLI

## Setup
1. Run `flutter create . --platforms=android,ios` from this directory if platform folders are not present.
2. Run `flutter pub get`.
3. Run `dart pub global activate flutterfire_cli` then `flutterfire configure --project=threadz-garments`.
4. Supply the API URL with `--dart-define=THREADZ_API_BASE_URL=https://your-api-host`.
5. Never commit Firebase service-account credentials or production secrets.

This milestone adds the package and branded app shell; shopping screens and device QA remain subsequent work.
