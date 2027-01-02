# Existing production API contract (confirmed from main branch client)

Base URL:
`https://sina-pure-api-2026.sinapurefoods.workers.dev`

Every request uses the signed-in Firebase user's ID token:
`Authorization: Bearer <Firebase ID token>`

## Account book
- `GET /api/account`
  - Existing client expects `role`, `data`, and `updatedAt`.
  - `role` is checked as `owner` or `viewer`.
  - `data` is the shared account-book document.
  - `updatedAt` is used by the existing client for remote-change detection.
- `PUT /api/account`
  - JSON body: `{ "data": <complete account-book object> }`.
  - Existing client uses this to save the account book and to initialize a missing owner book.

## Viewer access
- `GET /api/viewers`
  - Existing client expects a `viewers` array (or an array response).
- `POST /api/viewers`
  - JSON body: `{ "email": "<viewer Gmail>" }`.
- `DELETE /api/viewers?email=<encoded-email>`
  - Revokes a linked viewer.

## Native-client requirements
- Keep the same base URL and routes unless the Worker owner deliberately versions the API.
- Never trust a client-side email allowlist as the sole authorization check. Preserve server-side owner/viewer role enforcement.
- Treat the account-book `data` value as a complete shared document. Before enabling concurrent writes, add or verify a server-supported revision/ETag or compare-and-swap mechanism; the legacy clients perform read-then-write and can otherwise overwrite a newer concurrent change.
- Retry an expired Firebase ID token once after refreshing it, as the legacy main client does.
- Do not use Firestore as a substitute: the current main and daily clients explicitly state that Cloudflare D1 is the only cloud data store and call this Worker API.

## Still to verify against the live Worker
- Exact error response schema and HTTP status codes.
- Whether GET returns a null/missing data field for a first-time owner.
- Server-side conflict handling and maximum document size.
- Viewer permissions and any owner-to-viewer link edge cases.
