const PROJECT_ID = "sina-pure";
const ALLOWED_EMAILS = new Set([
  "mahehoud012@gmail.com",
  "hawaryfresh10@gmail.com",
  "m27046790@gmail.com",
  "sinapurefoods@gmail.com"
]);
const SITE_ORIGIN = "https://sinapurefoods.github.io";
const KEY_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
let keyCache = null;
let keyCacheUntil = 0;
let schemaReady = null;

function response(data, status, origin) {
  const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Vary": "Origin" };
  if (origin === SITE_ORIGIN) {
    headers["Access-Control-Allow-Origin"] = SITE_ORIGIN;
    headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return new Response(JSON.stringify(data), { status: status || 200, headers: headers });
}
function decodeBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
function decodeJsonPart(value) {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value)));
}
async function getSigningKeys(forceRefresh) {
  const now = Date.now();
  if (!forceRefresh && keyCache && now < keyCacheUntil) return keyCache;
  const res = await fetch(KEY_URL);
  if (!res.ok) throw new Error("Unable to retrieve Firebase signing keys");
  const body = await res.json();
  if (!body || !Array.isArray(body.keys)) throw new Error("Invalid Firebase signing keys");
  const cacheControl = res.headers.get("Cache-Control") || "";
  const match = cacheControl.match(/max-age=(\d+)/i);
  const ttl = match ? Math.max(60, Math.min(Number(match[1]), 21600)) : 3600;
  keyCache = body.keys;
  keyCacheUntil = now + ttl * 1000;
  return keyCache;
}
async function verifyFirebaseToken(request) {
  const authHeader = request.headers.get("Authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new Error("Unauthorized");
  const parts = match[1].split(".");
  if (parts.length !== 3) throw new Error("Unauthorized");
  const header = decodeJsonPart(parts[0]);
  const claims = decodeJsonPart(parts[1]);
  if (header.alg !== "RS256" || !header.kid) throw new Error("Unauthorized");
  const now = Math.floor(Date.now() / 1000);
  if (claims.aud !== PROJECT_ID ||
      claims.iss !== "https://securetoken.google.com/" + PROJECT_ID ||
      typeof claims.sub !== "string" || !claims.sub || claims.sub.length > 128 ||
      typeof claims.exp !== "number" || claims.exp <= now ||
      typeof claims.iat !== "number" || claims.iat > now + 60 ||
      typeof claims.auth_time !== "number" || claims.auth_time > now + 60 ||
      claims.email_verified !== true ||
      typeof claims.email !== "string" || !claims.email) throw new Error("Unauthorized");
  let keys = await getSigningKeys(false);
  let jwk = keys.find(function (key) { return key.kid === header.kid; });
  if (!jwk) {
    keys = await getSigningKeys(true);
    jwk = keys.find(function (key) { return key.kid === header.kid; });
  }
  if (!jwk) throw new Error("Unauthorized");
  const publicKey = await crypto.subtle.importKey("jwk", jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", publicKey,
    decodeBase64Url(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!valid) throw new Error("Unauthorized");
  return { uid: claims.sub, email: claims.email.toLowerCase().trim() };
}
function textArg(value) { return { type: "text", value: String(value) }; }
function integerArg(value) { return { type: "integer", value: String(Math.trunc(Number(value))) }; }
function cellValue(cell) { return !cell || cell.type === "null" ? null : cell.value; }

async function tursoExecute(env, sql, args) {
  const rawUrl = String(env.TURSO_DATABASE_URL || "").trim();
  const token = String(env.TURSO_AUTH_TOKEN || "").trim();
  if (!rawUrl || !token) throw new Error("Database configuration missing");
  const parsed = new URL(rawUrl.replace(/^libsql:/i, "https:"));
  if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".turso.io")) throw new Error("Invalid database URL");
  const res = await fetch(parsed.origin + "/v3/pipeline", {
    method: "POST",
    headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ baton: null, requests: [
      { type: "execute", stmt: { sql: sql, args: args || [] } },
      { type: "close" }
    ] })
  });
  if (!res.ok) throw new Error("Database request rejected");
  const payload = await res.json();
  const first = payload.results && payload.results[0];
  if (!first || first.type !== "ok" || !first.response ||
      first.response.type !== "execute" || !first.response.result) throw new Error("Database query failed");
  return first.response.result;
}
async function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = (async function () {
      await tursoExecute(env, "CREATE TABLE IF NOT EXISTS books (owner_uid TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER NOT NULL, owner_email TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1)", []);
      const columns = await tursoExecute(env, "PRAGMA table_info(books)", []);
      const hasRevision = (columns.rows || []).some(function (row) {
        return String(cellValue(row[1])) === "revision";
      });
      if (!hasRevision) {
        await tursoExecute(env, "ALTER TABLE books ADD COLUMN revision INTEGER NOT NULL DEFAULT 1", []);
      }
      await tursoExecute(env, "CREATE TABLE IF NOT EXISTS viewers (viewer_email TEXT PRIMARY KEY, owner_uid TEXT NOT NULL, owner_email TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL)", []);
    })().catch(function (err) { schemaReady = null; throw err; });
  }
  return schemaReady;
}
async function resolveAccess(env, identity) {
  if (ALLOWED_EMAILS.has(identity.email)) return { ownerUid: identity.uid, isAdmin: true, readOnly: false };
  const result = await tursoExecute(env,
    "SELECT owner_uid FROM viewers WHERE viewer_email = ? AND active = 1 LIMIT 1",
    [textArg(identity.email)]);
  const row = result.rows && result.rows[0];
  if (!row) return null;
  return { ownerUid: String(cellValue(row[0])), isAdmin: false, readOnly: true };
}
function isObject(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }

async function handle(request, env) {
  const url = new URL(request.url);
  const origin = request.headers.get("Origin") || "";
  if (request.method === "OPTIONS") {
    if (origin && origin !== SITE_ORIGIN) return response({ ok: false, error: "Origin not allowed" }, 403, "");
    const headers = new Headers({
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    });
    if (origin === SITE_ORIGIN) headers.set("Access-Control-Allow-Origin", SITE_ORIGIN);
    return new Response(null, { status: 204, headers: headers });
  }
  if (origin && origin !== SITE_ORIGIN) return response({ ok: false, error: "Origin not allowed" }, 403, "");
  if (url.pathname === "/health" && request.method === "GET") return response({ ok: true, service: "sina-pure-api" }, 200, origin);

  let identity;
  try { identity = await verifyFirebaseToken(request); }
  catch (_) { return response({ ok: false, error: "Unauthorized" }, 401, origin); }
  await ensureSchema(env);
  let access;
  try { access = await resolveAccess(env, identity); }
  catch (error) {
    console.error("Access lookup failed:", error && error.message ? error.message : "Unknown error");
    return response({ ok: false, error: "Access check failed" }, 500, origin);
  }
  if (!access) return response({ ok: false, error: "Forbidden" }, 403, origin);

  if (url.pathname === "/api/me" && request.method === "GET") {
    return response({ ok: true, uid: identity.uid, email: identity.email,
      ownerUid: access.ownerUid, isAdmin: access.isAdmin, readOnly: access.readOnly }, 200, origin);
  }
  if (url.pathname === "/api/migrate" && request.method === "POST") {
    if (!access.isAdmin || access.ownerUid !== identity.uid) {
      return response({ ok: false, error: "Not allowed" }, 403, origin);
    }
    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > 5 * 1024 * 1024) return response({ ok: false, error: "Migration payload is too large" }, 413, origin);
    let body;
    try { body = await request.json(); }
    catch (_) { return response({ ok: false, error: "Invalid JSON" }, 400, origin); }
    if (!isObject(body)) return response({ ok: false, error: "Invalid migration payload" }, 400, origin);

    let bookImported = false;
    if (body.data !== undefined) {
      if (!isObject(body.data)) return response({ ok: false, error: "Invalid book data" }, 400, origin);
      const serialized = JSON.stringify(body.data);
      if (serialized.length > 5 * 1024 * 1024) return response({ ok: false, error: "Book is too large" }, 413, origin);
      const existing = await tursoExecute(env,
        "SELECT owner_uid FROM books WHERE owner_uid = ? LIMIT 1", [textArg(identity.uid)]);
      if (!existing.rows || existing.rows.length === 0) {
        const inserted = await tursoExecute(env,
          "INSERT OR IGNORE INTO books (owner_uid, data, updated_at, owner_email) VALUES (?, ?, ?, ?)",
          [textArg(identity.uid), textArg(serialized), integerArg(Date.now()), textArg(identity.email)]);
        bookImported = Number(inserted.affected_row_count || 0) === 1;
      }
    }

    let viewersImported = 0;
    const viewerList = Array.isArray(body.viewers) ? body.viewers.slice(0, 500) : [];
    for (const item of viewerList) {
      const email = String(item && (item.email || item.viewerEmail) || "").trim().toLowerCase();
      if (!/^[^\s@]+@gmail\.com$/.test(email) || ALLOWED_EMAILS.has(email)) continue;
      const inserted = await tursoExecute(env,
        "INSERT OR IGNORE INTO viewers (viewer_email, owner_uid, owner_email, active, created_at) VALUES (?, ?, ?, 1, ?)",
        [textArg(email), textArg(identity.uid), textArg(identity.email), integerArg(Number(item.createdAt) || Date.now())]);
      viewersImported += Number(inserted.affected_row_count || 0);
    }
    return response({ ok: true, bookImported: bookImported, viewersImported: viewersImported }, 200, origin);
  }

  if (url.pathname === "/api/book" && request.method === "GET") {
    const result = await tursoExecute(env, "SELECT data, updated_at, revision FROM books WHERE owner_uid = ? LIMIT 1", [textArg(access.ownerUid)]);
    const row = result.rows && result.rows[0];
    if (!row) return response({ ok: true, exists: false, data: null, updatedAt: null, revision: 0 }, 200, origin);
    let data;
    try { data = JSON.parse(String(cellValue(row[0]))); }
    catch (_) { return response({ ok: false, error: "Stored data is invalid" }, 500, origin); }
    return response({ ok: true, exists: true, data: data, updatedAt: Number(cellValue(row[1])), revision: Number(cellValue(row[2]) || 1) }, 200, origin);
  }
  if (url.pathname === "/api/book" && request.method === "PUT") {
    if (!access.isAdmin || access.ownerUid !== identity.uid) return response({ ok: false, error: "Read-only account" }, 403, origin);
    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > 5 * 1024 * 1024) return response({ ok: false, error: "Book is too large" }, 413, origin);
    let body;
    try { body = await request.json(); } catch (_) { return response({ ok: false, error: "Invalid JSON" }, 400, origin); }
    if (!isObject(body) || !isObject(body.data)) return response({ ok: false, error: "Invalid book data" }, 400, origin);
    const serialized = JSON.stringify(body.data);
    if (serialized.length > 5 * 1024 * 1024) return response({ ok: false, error: "Book is too large" }, 413, origin);
    const expectedRevision = Number(body.expectedRevision);
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
      return response({ ok: false, error: "A valid expected revision is required" }, 400, origin);
    }
    const updatedAt = Date.now();
    const saved = await tursoExecute(env,
      "INSERT INTO books (owner_uid, data, updated_at, owner_email, revision) VALUES (?, ?, ?, ?, 1) ON CONFLICT(owner_uid) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at, owner_email = excluded.owner_email, revision = books.revision + 1 WHERE books.revision = ?",
      [textArg(access.ownerUid), textArg(serialized), integerArg(updatedAt), textArg(identity.email), integerArg(expectedRevision)]);
    if (Number(saved.affected_row_count || 0) !== 1) {
      return response({ ok: false, error: "Revision conflict. Reload the latest book before saving.", conflict: true }, 409, origin);
    }
    return response({ ok: true, saved: true, updatedAt: updatedAt, revision: expectedRevision + 1 }, 200, origin);
  }
  if (url.pathname === "/api/viewers" && request.method === "GET") {
    if (!access.isAdmin || access.ownerUid !== identity.uid) return response({ ok: false, error: "Not allowed" }, 403, origin);
    const result = await tursoExecute(env,
      "SELECT viewer_email, owner_uid, owner_email, active, created_at FROM viewers WHERE owner_uid = ? ORDER BY viewer_email",
      [textArg(identity.uid)]);
    const viewers = (result.rows || []).map(function (row) {
      return { email: String(cellValue(row[0])), ownerUid: String(cellValue(row[1])),
        ownerEmail: String(cellValue(row[2])), active: Number(cellValue(row[3])) === 1,
        createdAt: Number(cellValue(row[4])) };
    }).filter(function (item) { return item.active; });
    return response({ ok: true, viewers: viewers }, 200, origin);
  }
  if (url.pathname === "/api/viewers" && request.method === "POST") {
    if (!access.isAdmin || access.ownerUid !== identity.uid) return response({ ok: false, error: "Not allowed" }, 403, origin);
    let body;
    try { body = await request.json(); } catch (_) { return response({ ok: false, error: "Invalid JSON" }, 400, origin); }
    const email = String(body && body.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@gmail\.com$/.test(email)) return response({ ok: false, error: "Invalid Gmail address" }, 400, origin);
    if (ALLOWED_EMAILS.has(email)) return response({ ok: false, error: "Primary account cannot be a viewer" }, 400, origin);
    const result = await tursoExecute(env,
      "INSERT OR IGNORE INTO viewers (viewer_email, owner_uid, owner_email, active, created_at) VALUES (?, ?, ?, 1, ?)",
      [textArg(email), textArg(identity.uid), textArg(identity.email), integerArg(Date.now())]);
    if (Number(result.affected_row_count || 0) !== 1) return response({ ok: false, error: "This email is already linked" }, 409, origin);
    return response({ ok: true, created: true }, 201, origin);
  }
  if (url.pathname === "/api/viewers" && request.method === "DELETE") {
    if (!access.isAdmin || access.ownerUid !== identity.uid) return response({ ok: false, error: "Not allowed" }, 403, origin);
    const email = String(url.searchParams.get("email") || "").trim().toLowerCase();
    if (!email) return response({ ok: false, error: "Email is required" }, 400, origin);
    const result = await tursoExecute(env,
      "DELETE FROM viewers WHERE viewer_email = ? AND owner_uid = ?", [textArg(email), textArg(identity.uid)]);
    return response({ ok: true, revoked: Number(result.affected_row_count || 0) === 1 }, 200, origin);
  }
  return response({ ok: false, error: "Not found" }, 404, origin);
}
export default {
  async fetch(request, env) {
    try { return await handle(request, env); }
    catch (error) {
      console.error("Sina Pure API error:", error && error.message ? error.message : "Unknown error");
      return response({ ok: false, error: "Internal server error" }, 500, request.headers.get("Origin") || "");
    }
  }
};