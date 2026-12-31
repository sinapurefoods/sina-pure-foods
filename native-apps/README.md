# Native applications migration

This branch is the isolated work area for the native-app conversion. The production `main` branch is intentionally untouched.

## Target deliverables

- Android: two installable APKs, one for the main accounting book and one for the daily ledger.
- Desktop: standalone Windows installer(s), with Linux/macOS builds considered after the Windows build is verified.
- Both applications bundle their HTML/CSS/JS locally. They must not launch Chrome or open the hosted website as their main UI.
- Firebase Authentication remains the identity provider; Cloudflare D1 remains the shared synchronized data service.
- Local persistence and queued offline edits must remain available when the network is unavailable.

## Existing integration points

- Main book: `/index.html`; Firebase web auth and Cloudflare API integration are currently in this page.
- Daily ledger: `/daily-app/index.html`; it already contains an `AndroidAuth` bridge hook and a `window.nativeLogin(idToken,email)` entry point.
- Existing Android module currently launches the hosted daily-ledger URL using Custom Tabs. That implementation does not meet the native/offline requirement and must be replaced.
- Firebase project: `sina-pure`; auth domain: `sina-pure.firebaseapp.com`.

## Security and configuration gate

Native Google sign-in needs an Android OAuth client registered for the final Android application ID and signing certificate SHA-1/SHA-256 fingerprints. The client configuration must be supplied by Firebase/Google Cloud project settings (normally through `google-services.json` or an equivalent verified OAuth client ID). Do not commit private signing keys or keystore passwords. Do not weaken the existing owner/viewer authorization checks.

## Acceptance checks before release

1. APKs launch bundled local app files without opening an external browser.
2. Both apps sign in with the existing approved Google accounts and preserve viewer/read-only rules.
3. Both apps read/write the same Cloudflare-backed account data.
4. Offline changes persist locally and synchronize after connectivity returns.
5. Main-book and daily-ledger data remain compatible with the existing production schema.
6. Test clean install, update install, logout/login, denied account, viewer account, airplane mode, and reconnect.

## Current status

The isolated branch has been created. The old Custom Tabs launcher is identified as a blocker. Native Google OAuth registration and signing-certificate configuration are not yet verified, so no claim of a working authenticated APK should be made until those checks pass.
