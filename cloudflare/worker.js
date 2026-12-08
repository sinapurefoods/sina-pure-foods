const PROJECT_ID = "sina-pure";
const ALLOWED_ORIGINS = new Set(["https://sinapurefoods.github.io"]);
const ALLOWED_EMAILS = new Set([
  "mahehoud012@gmail.com",
  "hawaryfresh10@gmail.com",
  "m27046790@gmail.com",
  "sinapurefoods@gmail.com"
]);
const FIREBASE_JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

function response(data, status = 200, origin = "") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
      "access-control-allow-headers": "Authorization,Content-Type",
      "vary": "Origin"
    }
  });
}
function b64url(input) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")), c => c.charCodeAt(0));
}
async function verifyFirebaseToken(token) {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("invalid-token");
  const header = JSON.parse(new TextDecoder().decode(b64url(parts[0])));
  const claims = JSON.parse(new TextDecoder().decode(b64url(parts[1])));
  const now = Math.floor(Date.now() / 1000);
  if (header.alg !== "RS256" || !header.kid) throw new Error("invalid-token-header");
  if (claims.aud !== PROJECT_ID || claims.iss !== `https://securetoken.google.com/${PROJECT_ID}`) throw new Error("invalid-token-issuer");
  if (!claims.sub || claims.sub.length > 128 || claims.exp <= now || claims.iat > now || claims.auth_time > now) throw new Error("expired-token");
  if (claims.email_verified !== true || typeof claims.email !== "string") throw new Error("unverified-email");
  const jwksResponse = await fetch(FIREBASE_JWKS, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!jwksResponse.ok) throw new Error("key-fetch-failed");
  const jwks = await jwksResponse.json();
  const jwk = jwks.keys.find(key => key.kid === header.kid && key.kty === "RSA");
  if (!jwk) throw new Error("unknown-signing-key");
  const publicKey = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", publicKey, b64url(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!valid) throw new Error("invalid-signature");
  return { uid: claims.sub, email: claims.email.toLowerCase().trim() };
}
async function authenticate(request) {
  const header = request.headers.get("authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new Error("missing-auth");
  return verifyFirebaseToken(match[1]);
}
async function resolveOwner(env, user) {
  if (ALLOWED_EMAILS.has(user.email)) return { ownerUid: user.uid, isOwner: true };
  const link = await env.DB.prepare(
    "SELECT owner_uid FROM viewer_access WHERE viewer_email = ? AND active = 1"
  ).bind(user.email).first();
  if (!link || !link.owner_uid) throw new Error("not-authorized");
  return { ownerUid: link.owner_uid, isOwner: false };
}
async function handle(request, env, origin) {
  if (!env.DB) return response({ error: "database-binding-missing" }, 500, origin);
  const url = new URL(request.url);
  if (url.pathname === "/api/health" && request.method === "GET") return response({ ok: true, service: "sina-pure-foods-api" }, 200, origin);

  let user;
  try { user = await authenticate(request); }
  catch (error) { return response({ error: "unauthorized", detail: error.message }, 401, origin); }

  let access;
  try { access = await resolveOwner(env, user); }
  catch (_) { return response({ error: "not-authorized" }, 403, origin); }

  if (url.pathname === "/api/state" && request.method === "GET") {
    const row = await env.DB.prepare(
      "SELECT state_json, version, updated_at FROM account_state WHERE user_id = ?"
    ).bind(access.ownerUid).first();
    if (!row) return response({ data: null, version: 0 }, 200, origin);
    let data;
    try { data = JSON.parse(row.state_json); } catch (_) { return response({ error: "stored-data-invalid" }, 500, origin); }
    return response({ data, version: row.version, updatedAt: row.updated_at }, 200, origin);
  }

  if (url.pathname === "/api/state" && request.method === "PUT") {
    if (!access.isOwner) return response({ error: "read-only" }, 403, origin);
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 1800000) return response({ error: "payload-too-large" }, 413, origin);
    let body;
    try { body = await request.json(); } catch (_) { return response({ error: "invalid-json" }, 400, origin); }
    if (!body || !body.data || typeof body.data !== "object" || Array.isArray(body.data)) return response({ error: "invalid-data" }, 400, origin);
    const expected = Number(body.version);
    if (!Number.isInteger(expected) || expected < 0) return response({ error: "version-required" }, 400, origin);
    const serialized = JSON.stringify(body.data);
    if (new TextEncoder().encode(serialized).length > 1800000) return response({ error: "payload-too-large" }, 413, origin);
    const result = await env.DB.prepare(
      "INSERT INTO account_state (user_id, state_json, version, updated_at) VALUES (?, ?, 1, CURRENT_TIMESTAMP) ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, version = account_state.version + 1, updated_at = CURRENT_TIMESTAMP WHERE account_state.version = ?"
    ).bind(access.ownerUid, serialized, expected).run();
    if (!result.meta || result.meta.changes !== 1) {
      const current = await env.DB.prepare("SELECT version FROM account_state WHERE user_id = ?").bind(access.ownerUid).first();
      return response({ error: "version-conflict", version: current?.version ?? 0 }, 409, origin);
    }
    const row = await env.DB.prepare("SELECT version, updated_at FROM account_state WHERE user_id = ?").bind(access.ownerUid).first();
    return response({ ok: true, version: row.version, updatedAt: row.updated_at }, 200, origin);
  }

  if (url.pathname === "/api/viewers" && request.method === "GET") {
    if (!access.isOwner) return response({ error: "read-only" }, 403, origin);
    const result = await env.DB.prepare(
      "SELECT viewer_email AS email, active, created_at AS createdAt FROM viewer_access WHERE owner_uid = ? ORDER BY viewer_email"
    ).bind(access.ownerUid).all();
    return response({ viewers: result.results || [] }, 200, origin);
  }

  if (url.pathname === "/api/viewers" && request.method === "POST") {
    if (!access.isOwner) return response({ error: "read-only" }, 403, origin);
    let body;
    try { body = await request.json(); } catch (_) { return response({ error: "invalid-json" }, 400, origin); }
    const email = String(body?.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@gmail\.com$/.test(email)) return response({ error: "invalid-email" }, 400, origin);
    if (ALLOWED_EMAILS.has(email)) return response({ error: "primary-account" }, 409, origin);
    try {
      await env.DB.prepare(
        "INSERT INTO viewer_access (viewer_email, owner_uid, active, created_at) VALUES (?, ?, 1, CURRENT_TIMESTAMP)"
      ).bind(email, access.ownerUid).run();
    } catch (_) { return response({ error: "viewer-already-linked" }, 409, origin); }
    return response({ ok: true }, 201, origin);
  }

  if (url.pathname === "/api/viewers" && request.method === "DELETE") {
    if (!access.isOwner) return response({ error: "read-only" }, 403, origin);
    const email = String(url.searchParams.get("email") || "").trim().toLowerCase();
    if (!email) return response({ error: "email-required" }, 400, origin);
    const result = await env.DB.prepare(
      "DELETE FROM viewer_access WHERE viewer_email = ? AND owner_uid = ?"
    ).bind(email, access.ownerUid).run();
    return response({ ok: true, removed: Boolean(result.meta?.changes) }, 200, origin);
  }

  return response({ error: "not-found" }, 404, origin);
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (!ALLOWED_ORIGINS.has(origin)) return new Response("Origin not allowed", { status: 403 });
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: {
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
        "access-control-allow-headers": "Authorization,Content-Type",
        "access-control-max-age": "86400",
        "vary": "Origin"
      }});
    }
    try { return await handle(request, env, origin); }
    catch (error) {
      return response({ error: "internal-error" }, 500, origin);
    }
  }
};
