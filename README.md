# Sina Pure Foods — Native Rebuild

A clean Flutter foundation for four standalone deliverables:

- دفتر الحساب — Android and Windows
- دفتر اليومية — Android and Windows

## User-facing goals
- Launch directly from the Android app icon or Windows Start/Desktop shortcut.
- No hosted website, PWA, GitHub Pages, or Chrome-based app shell.
- Retain the existing Firebase identity, authorized owner accounts, viewer permissions, and production data service.
- Work offline locally and synchronize safely when connectivity returns.

## Source entry points
- `lib/main_accounts.dart`
- `lib/main_daily.dart`

## Run locally
Install Flutter stable, then:

```sh
flutter pub get
flutter run -d windows -t lib/main_accounts.dart
flutter run -d <android-device-id> -t lib/main_accounts.dart
flutter run -d windows -t lib/main_daily.dart
flutter run -d <android-device-id> -t lib/main_daily.dart
```

## Important status
This is the initial UI foundation only. It is not yet connected to Firebase, the production API, or the live database. Do not use it for real accounting until authentication, persistence, sync, calculations, and recovery tests are complete.

See `docs/architecture.md`, `docs/reference-map.md`, `docs/api-contract.md`, `docs/native-google-auth.md`, and `docs/app-identities.md`.
