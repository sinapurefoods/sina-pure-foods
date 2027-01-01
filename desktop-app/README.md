# Sina Pure Foods Windows apps

This folder builds two separate Windows installers:

- **Daftar Hesab** — opens the main ledger.
- **Daftar El Yawmia** — opens the daily ledger.

Both use separate persistent Chromium profiles, so each app retains its own web sign-in/session and local site storage. The original repository PNG icons are converted to Windows ICO files during the build.

## Build

Run from this folder:

```sh
npm install
npm run build:windows
```

The NSIS installers are written under `dist/main` and `dist/daily`.

## Important deployment note

This first desktop wrapper loads the existing hosted app URLs. It is a native Windows window with its own installer and persistent storage, but it is **not yet a fully self-contained offline package**: the first launch and updates still require the current GitHub Pages hosting. The app data API and Firebase sign-in remain on their existing services. Do not remove or disable the current hosting until a later local-asset build has been implemented and tested against Firebase OAuth and the Cloudflare API.

The Windows build workflow uploads both installers as GitHub Actions artifacts. It does not deploy or change Cloudflare Workers, Firebase, or Cloudflare D1.
