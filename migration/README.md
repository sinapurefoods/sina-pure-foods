# Sina Pure Foods — Turso migration staging

This branch is an isolated staging area. The published GitHub Pages site and the existing Firebase project remain unchanged.

## Current architecture

- Firebase Authentication remains the identity provider (Google sign-in).
- The browser sends the Firebase ID token to the Cloudflare Worker over HTTPS.
- The Worker verifies the Firebase token signature and claims, then authorizes the four primary email accounts or a viewer email linked to an owner.
- Turso stores one JSON book per owner and the read-only viewer links.
- The existing browser localStorage offline copy is intended to remain in place.

## Worker source

`migration/worker-sina-pure-api.js` is the staged API source. It expects these Cloudflare Worker bindings:

- `TURSO_DATABASE_URL` — the libsql database URL
- `TURSO_AUTH_TOKEN` — a Turso read/write token stored as a Secret

It creates these tables lazily and idempotently:

- `books(owner_uid, data, updated_at, owner_email)`
- `viewers(viewer_email, owner_uid, owner_email, active, created_at)`

Routes:

- `GET /health` — public health check
- `GET /api/me` — verified identity and access role
- `GET /api/book` — owner or viewer reads the owner's book
- `PUT /api/book` — primary account saves its book
- `GET /api/viewers` — primary account lists viewers
- `POST /api/viewers` — primary account adds a viewer
- `DELETE /api/viewers?email=...` — primary account revokes a viewer
- `POST /api/migrate` — primary account imports the old book if no Turso book exists and imports viewer links idempotently

## Important migration safeguards

- Do not point the live site at this Worker yet.
- Do not disable or delete Firebase.
- Do not delete Firestore documents or viewerAccess records.
- The frontend adapter and migration flow are not yet implemented.
- The current API book write is last-write-wins; concurrency/version checks and a full multi-device sync test are still required before production.
- The Worker source has been syntax-checked, but it has not yet been deployed to Cloudflare or tested against the user's live Turso database.
- A real migration must preserve dirty local data and must not clear the local dirty marker until Turso confirms the save.

## Required next work

1. Add a frontend API adapter that keeps Firebase Google sign-in and obtains `user.getIdToken()`.
2. Replace Firestore book/viewer reads and writes with the Worker API, preserving the existing local offline backup.
3. On first owner login, read the Firestore book and viewer links, then call `POST /api/migrate`; the endpoint must not overwrite an existing Turso book.
4. Test primary accounts, read-only viewers, revocation, offline save/reconnect, simultaneous devices, and restoration from Firebase.
5. Only after all tests pass, review and merge this branch and deploy the production Worker.
