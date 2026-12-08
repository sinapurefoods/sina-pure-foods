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
- A frontend adapter and first-login migration flow are staged in `index.html` on this branch. They are configured to use the test Worker URL and are not live.
- Book writes use a revision check so a stale device cannot silently overwrite a newer version. Conflict recovery/UI and a full multi-device sync test are still required before production.
- The Worker source and app module have passed JavaScript syntax checks, but the Worker source has not yet been deployed to Cloudflare and the branch app has not been runtime-tested against the live Turso database.
- A real migration must preserve dirty local data and must not clear the local dirty marker until Turso confirms the save.

## Required next work

1. Add a frontend API adapter that keeps Firebase Google sign-in and obtains `user.getIdToken()`.
2. Replace Firestore book/viewer reads and writes with the Worker API, preserving the existing local offline backup.
3. On first owner login, read the Firestore book and viewer links, then call `POST /api/migrate`; the endpoint must not overwrite an existing Turso book.
4. Test primary accounts, read-only viewers, revocation, offline save/reconnect, simultaneous devices, and restoration from Firebase.
5. Only after all tests pass, review and merge this branch and deploy the production Worker.

## Staging deployment order

1. Deploy the Worker source from `migration/worker-sina-pure-api.js` to the separate test Worker, keeping the same two Turso bindings.
2. Confirm `GET /health` returns success.
3. Confirm a primary Google-authenticated session can call `GET /api/me`, read `GET /api/book`, and perform a test save with revision checks.
4. Do not open a real primary account on a preview build before cutover: the first login imports the current Firestore book into the configured Turso database. If a preview test is needed, use a separate test Turso database and test data.
5. Do not merge this branch until all account, viewer, offline, and cross-device tests pass.

## Deploy the test Worker without manual code copying

The repository includes `migration/wrangler.toml` and the Worker source so the existing test Worker can deploy from GitHub:

1. In Cloudflare, open **Workers & Pages** and select only `sina-pure-api-test` (not the original `sina-pure-api`).
2. Open **Settings > Builds > Connect** and authorize the GitHub integration if prompted.
3. Select repository `sinapurefoods/sina-pure-foods`.
4. Set the repository branch to `turso-migration-staging`.
5. Set the project path/root directory to `migration`.
6. Set the deploy command to `npx wrangler deploy`; no build command is needed.
7. Confirm the Worker name is `sina-pure-api-test`, matching `wrangler.toml`.
8. Confirm the existing Production bindings `TURSO_DATABASE_URL` and Secret `TURSO_AUTH_TOKEN` are still configured on this test Worker, then save/connect.

Do not connect the original production Worker. Connecting the separate test Worker lets Cloudflare deploy the staged Worker source from this branch without pasting a long file in the mobile editor.
