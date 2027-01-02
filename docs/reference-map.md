# Legacy reference map (read-only)

Repository reference: `main`.

- `index.html`: current دفتر الحساب browser implementation. The source contains the Firebase project configuration, four-owner allowlist, and the production Cloudflare Worker base URL. It is reference material only; do not copy the browser UI or popup login flow.
- `daily-app/index.html`: current دفتر اليومية browser implementation. It uses the same Firebase project and production API base URL.
- `firestore.rules`: documents a Firestore viewer-access model from an earlier configuration. Do not assume it is the active data store for the current apps without checking the live API and current worker implementation.
- `android-app/`: legacy Android wrapper; not the foundation for the new native build.

## Confirmed identifiers in public client code
- Firebase project ID: `sina-pure`
- Firebase auth domain: `sina-pure.firebaseapp.com`
- Firebase sender ID: `33166435438`
- Worker base URL: `https://sina-pure-api-2026.sinapurefoods.workers.dev`
- Authorized owner emails are defined in the source. Keep them server-validated and do not broaden access in the new client.

Firebase web API keys are public client identifiers, not server credentials. Do not add service-account JSON, private OAuth secrets, or Cloudflare API tokens to this repository.
