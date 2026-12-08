# Sina Pure Foods — Cloudflare D1 staging backend

This folder is a **separate staging backend**. It does not change the GitHub Pages app or its Firebase behavior. Do not merge or switch the live app until the migration and browser tests pass.

## What this backend preserves

- Firebase Google sign-in remains the identity provider.
- The existing Firestore account document is represented as one JSON object in the D1 `accounts` table, so the app's current `db` structure can be migrated without redesigning its business data.
- Read-only viewer links are represented in the D1 `viewers` table.
- Owners can read/write their account. Linked viewers can read only.
- The Worker verifies Firebase ID-token signatures and claims before allowing access.

## 1. Configure the existing D1 database

1. In Cloudflare Dashboard, open **Workers & Pages → D1 SQL Database → sina-pure-db**.
2. Copy the database ID. Do not share account tokens or API keys.
3. Edit `wrangler.toml` and replace `PASTE_YOUR_EXISTING_D1_DATABASE_ID_HERE` with that database ID.
4. In the Cloudflare Worker settings, set the secret `OWNER_EMAILS` to the four approved owner Gmail addresses already configured in the existing app, separated by commas. Do not commit this value to GitHub.
5. Keep `FIREBASE_PROJECT_ID=sina-pure`.

## 2. Create the tables

From this folder, run:

```sh
npx wrangler d1 execute sina-pure-db --remote --file=./schema.sql
```

This creates only the two new tables. It does not delete or alter Firebase data.

## 3. Deploy the staging Worker

From this folder:

```sh
npx wrangler secret put OWNER_EMAILS
npx wrangler deploy
```

When prompted, enter the four approved owner Gmail addresses separated by commas. The secret must remain in Cloudflare and must not be added to Git.

## 4. Smoke test

Open the Worker URL with `/api/health`. It should return JSON with `ok: true` and `database: true`.

Account and viewer routes require an Authorization header containing a fresh Firebase ID token. They are not public endpoints.

## 5. Migration status

**Not migrated yet.** The production app still reads and writes Firestore. Before changing it, the next step is to add a controlled one-time copy of each owner's existing Firestore document to D1, then compare the copied JSON with the source. Only after that should the app be switched to the Worker API.

## Safety notes

- Never delete the Firestore database or its `users` / `viewerAccess` documents during staging.
- Never put Firebase service-account credentials, Cloudflare API tokens, or the `OWNER_EMAILS` secret in this repository.
- D1 currently stores the same single-account JSON payload used by the app. The request body is capped at 1,000,000 bytes, close to the current Firestore document-size ceiling.
- The Worker only allows the GitHub Pages origin plus localhost development origins by default. Add any custom production domain explicitly in Worker environment variable `EXTRA_ALLOWED_ORIGIN`.
