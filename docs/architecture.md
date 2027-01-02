# Native rebuild architecture

## Applications
One Flutter codebase produces two separately launched applications:
- Accounts: `lib/main_accounts.dart` — دفتر الحساب.
- Daily: `lib/main_daily.dart` — دفتر اليومية.

Each target will have its own Android application ID, Windows executable name, display name, and icon. Neither target will embed the old website or require GitHub Pages.

## Platforms
- Android: native Flutter APK.
- Windows: native Flutter desktop executable, distributed with its required runtime files (installer/package to be selected after CI is established).

## Data and security invariants
- Existing production records are authoritative and must never be overwritten during setup.
- Preserve the current four authorized owner emails and linked viewer read-only permissions. Enforce authorization server-side; hiding UI controls is not security.
- Never ship service-account credentials, Cloudflare secrets, or private signing keys in the app.
- Keep local changes in a durable local database and a pending-sync queue. Sync must be idempotent, conflict-aware, and resumable.
- The client must obtain a Firebase ID token from the signed-in user and send it as a Bearer token to the existing API. The API remains the gatekeeper for account ownership and write permissions.

## Authentication
The web implementation currently uses Firebase Google sign-in popup/redirect flows. Those browser flows are not to be reused in the native shell. Android and Windows require platform-appropriate OAuth/native credential handling and explicit validation against the existing Firebase project. Do not claim Windows sign-in is complete until it has been tested on a real Windows device.

## Data transport
The production source identifies Cloudflare D1 as the only cloud data store and uses:
`https://sina-pure-api-2026.sinapurefoods.workers.dev`.
The client contract currently confirmed from the source is documented in [api-contract.md](api-contract.md): `GET/PUT /api/account` and viewer management at `/api/viewers`. The live Worker still needs verification for errors, limits, and conflict handling before production sync is enabled.

## Build outputs
- Android accounts APK
- Android daily APK
- Windows accounts package
- Windows daily package

## Current status
This commit is only a clean Flutter UI foundation. Authentication, local persistence, API transport, business calculations, printing, and synchronization are not implemented yet.
