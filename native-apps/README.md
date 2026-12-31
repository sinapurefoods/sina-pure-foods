# Native applications migration

This branch is the isolated work area for the native-app conversion. The production `main` branch is intentionally untouched.

## Target deliverables

- Android: two installable APKs, one for the main accounting book and one for the daily ledger.
- Desktop: standalone Windows installer(s), with Linux/macOS builds considered after the Windows build is verified.
- Both applications bundle their HTML/CSS/JS locally. They must not launch Chrome or open the hosted website as their main UI.
- Firebase Authentication remains the identity provider; Cloudflare D1 remains the shared synchronized data service.
- Local persistence and queued offline edits must remain available when the network is unavailable.

## Work completed on this branch

- Replaced the old Android Custom Tabs launcher with an in-app Android WebView.
- Added two Android product flavors: `mainBook` (دفتر حساب) and `dailyLedger` (دفتر اليومية), with separate Android application IDs.
- Added a GitHub Actions workflow that packages the repository's current `index.html` and `daily-app/index.html` into Android assets and builds both debug APK variants.
- The build workflow is configured to upload both APKs as one Actions artifact.

## Existing integration points

- Main book: `/index.html`; Firebase web auth and Cloudflare API integration are currently in this page.
- Daily ledger: `/daily-app/index.html`; it already contains an `AndroidAuth` bridge hook and a `window.nativeLogin(idToken,email)` entry point.
- Firebase project: `sina-pure`; auth domain: `sina-pure.firebaseapp.com`.
- Both apps must continue to use the existing Cloudflare D1-backed API and authorization allowlists.

## Security and configuration gate

Native Google sign-in needs an Android OAuth client registered for the final Android application IDs and signing certificate SHA-1/SHA-256 fingerprints. The client configuration must be supplied by Firebase/Google Cloud project settings (normally through `google-services.json` or an equivalent verified OAuth client ID). Do not commit private signing keys or keystore passwords. Do not weaken the existing owner/viewer authorization checks.

The current WebView change does **not** complete native Google sign-in. Until the Android OAuth client and native sign-in bridge are configured, the authentication flow inside the packaged apps is not release-ready. Do not distribute these debug builds as finished production apps.

## Desktop

No Windows desktop installer has been implemented or built yet. A desktop packaging target still needs to be added and tested against local-file loading, Firebase sign-in, offline persistence, and shared Cloudflare synchronization.

## Acceptance checks before release

1. APKs launch bundled local app files without opening an external browser.
2. Both apps sign in with the existing approved Google accounts and preserve viewer/read-only rules.
3. Both apps read/write the same Cloudflare-backed account data.
4. Offline changes persist locally and synchronize after connectivity returns.
5. Main-book and daily-ledger data remain compatible with the existing production schema.
6. Test clean install, update install, logout/login, denied account, viewer account, airplane mode, and reconnect.

## Current status

Android local-shell and dual-flavor build configuration are committed on this branch. The workflow has not yet been confirmed successful and no tested APK artifact is available in this conversation. Native Google OAuth, the native sign-in bridge, desktop packaging, and end-to-end offline/sync testing remain outstanding.
