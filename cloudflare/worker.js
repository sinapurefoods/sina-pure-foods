const FIREBASE_JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const MAX_ACCOUNT_BYTES = 1_000_000;
let jwksCache = { keys: [], expiresAt: 0 };

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = new Set([
    "https://sinapurefoods.github.io",
    "http://localhost:8787",
    "http://127.0.0.1:8787"
  ]);
  const headers = {
    "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
    "access-control-allow-headers": "Authorization,Content-Type",
    "access-control-max-age": "86400",
    "vary": "Origin"
  };
  if (allowed.has(origin) || (env.EXTRA_ALLOWED_ORIGIN && origin === env.EXTRA_ALLOWED_ORIGIN)) {
    headers["access-control-allow-origin"] = origin;
  }
  return headers;
}

function decodeBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

async function getFirebaseKeys() {
  if (jwksCache.keys.length && Date.now() < jwksCache.expiresAt) return jwksCache.keys;
  const response = await fetch(FIREBASE_JWKS_URL, { cf: { cacheTtl: 3000, cacheEverything: true } });
  if (!response.ok) throw new Error("Unable to retrieve Firebase signing keys");
  const body = await response.json();
  jwksCache = { keys: body.keys || [], expiresAt: Date.now() + 50 * 60 * 1000 };
  return jwksCache.keys;
}

async function verifyFirebaseToken(request, env) {
  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token) throw new Response("Missing Firebase bearer token", { status: 401 });

  const parts = token.split(".");
  if (parts.length !== 3) throw new Response("Invalid Firebase token", { status: 401 });

  let header, claims;
  try {
    header = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[0])));
    claims = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[1])));
  } catch {
    throw new Response("Invalid Firebase token encoding", { status: 401 });
  }

  const projectId = env.FIREBASE_PROJECT_ID || "sina-pure";
  const now = Math.floor(Date.now() / 1000);
  if (
    header.alg !== "RS256" ||
    claims.aud !== projectId ||
    claims.iss !== `https://securetoken.google.com/${projectId}` ||
    typeof claims.sub !== "string" || !claims.sub ||
    typeof claims.exp !== "number" || claims.exp <= now ||
    typeof claims.iat !== "number" || claims.iat > now + 60 ||
    claims.email_verified !== true ||
    typeof claims.email !== "string"
  ) {
    throw new Response("Firebase token claims are not valid", { status: 401 });
  }

  const jwk = (await getFirebaseKeys()).find(key => key.kid === header.kid && key.kty === "RSA");
  if (!jwk) throw new Response("Firebase signing key not found", { status: 401 });

  let valid = false;
  try {
    const publicKey = await crypto.subtle.importKey(
      "jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]
    );
    const signed = new TextEncoder().encode(parts[0] + "." + parts[1]);
    valid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5", publicKey, decodeBase64Url(parts[2]), signed
    );
  } catch {
    valid = false;
  }
  if (!valid) throw new Response("Firebase token signature is invalid", { status: 401 });

  return { uid: claims.sub, email: claims.email.trim().toLowerCase() };
}

function ownerEmails(env) {
  return new Set((env.OWNER_EMAILS || "").split(",").map(value => value.trim().toLowerCase()).filter(Boolean));
}

async function resolvePrincipal(user, env) {
  if (ownerEmails(env).has(user.email)) return { ...user, role: "owner", ownerUid: user.uid };
  const viewer = await env.DB.prepare(
    "SELECT owner_uid FROM viewers WHERE viewer_email = ?"
  ).bind(user.email).first();
  if (viewer?.owner_uid) return { ...user, role: "viewer", ownerUid: viewer.owner_uid };
  throw new Response("This Google account is not authorized for this application", { status: 403 });
}

async function readJson(request) {
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_ACCOUNT_BYTES) {
    throw new Response("Request is too large", { status: 413 });
  }
  try { return JSON.parse(text); }
  catch { throw new Response("Request body must be valid JSON", { status: 400 }); }
}

function validViewerEmail(email) {
  return typeof email === "string" &&
    email.length <= 254 &&
    /^[^\\s@]+@gmail\\.com$/i.test(email);
}

async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\\/+$/, "") || "/";

  if (path === "/api/health" && request.method === "GET") {
    return json({ ok: true, service: "sina-pure-d1", database: Boolean(env.DB) });
  }
  if (!env.DB) return json({ error: "D1 binding DB is missing" }, 500);

  const user = await verifyFirebaseToken(request, env);
  const principal = await resolvePrincipal(user, env);

  if (path === "/api/account" && request.method === "GET") {
    const row = await env.DB.prepare(
      "SELECT data_json, updated_at FROM accounts WHERE owner_uid = ?"
    ).bind(principal.ownerUid).first();
    return json({
      data: row ? JSON.parse(row.data_json) : null,
      updatedAt: row?.updated_at ?? null,
      role: principal.role
    });
  }

  if (path === "/api/account" && request.method === "PUT") {
    if (principal.role !== "owner") return json({ error: "Read-only account" }, 403);
    const body = await readJson(request);
    if (!body || !body.data || typeof body.data !== "object" || Array.isArray(body.data)) {
      return json({ error: "The data field must be an object" }, 400);
    }
    const dataJson = JSON.stringify(body.data);
    if (new TextEncoder().encode(dataJson).byteLength > MAX_ACCOUNT_BYTES) {
      return json({ error: "Account data is too large" }, 413);
    }
    const updatedAt = Date.now();
    await env.DB.prepare(
      `INSERT INTO accounts (owner_uid, owner_email, data_json, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(owner_uid) DO UPDATE SET
         owner_email = excluded.owner_email,
         data_json = excluded.data_json,
         updated_at = excluded.updated_at`
    ).bind(principal.uid, principal.email, dataJson, updatedAt).run();
    return json({ ok: true, updatedAt });
  }

  if (path === "/api/viewers" && request.method === "GET") {
    if (principal.role !== "owner") return json({ error: "Owner access required" }, 403);
    const result = await env.DB.prepare(
      "SELECT viewer_email AS email, created_at AS createdAt FROM viewers WHERE owner_uid = ? ORDER BY viewer_email"
    ).bind(principal.uid).all();
    return json({ viewers: result.results || [] });
  }

  if (path === "/api/viewers" && request.method === "POST") {
    if (principal.role !== "owner") return json({ error: "Owner access required" }, 403);
    const body = await readJson(request);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!validViewerEmail(email)) return json({ error: "A valid Gmail address is required" }, 400);
    if (ownerEmails(env).has(email)) return json({ error: "This is already an owner account" }, 409);
    const existing = await env.DB.prepare(
      "SELECT owner_uid FROM viewers WHERE viewer_email = ?"
    ).bind(email).first();
    if (existing && existing.owner_uid !== principal.uid) {
      return json({ error: "This viewer is already linked to another owner" }, 409);
    }
    await env.DB.prepare(
      "INSERT INTO viewers (viewer_email, owner_uid, created_at) VALUES (?, ?, ?) ON CONFLICT(viewer_email) DO NOTHING"
    ).bind(email, principal.uid, Date.now()).run();
    return json({ ok: true, email });
  }

  if (path === "/api/viewers" && request.method === "DELETE") {
    if (principal.role !== "owner") return json({ error: "Owner access required" }, 403);
    const email = (url.searchParams.get("email") || "").trim().toLowerCase();
    if (!validViewerEmail(email)) return json({ error: "A valid Gmail address is required" }, 400);
    await env.DB.prepare(
      "DELETE FROM viewers WHERE viewer_email = ? AND owner_uid = ?"
    ).bind(email, principal.uid).run();
    return json({ ok: true });
  }

  return json({ error: "Not found" }, 404);
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    try {
      const response = await handleApi(request, env);
      const headers = new Headers(response.headers);
      for (const [key, value] of Object.entries(cors)) headers.set(key, value);
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    } catch (error) {
      if (error instanceof Response) {
        const headers = new Headers(error.headers);
        for (const [key, value] of Object.entries(cors)) headers.set(key, value);
        return new Response(JSON.stringify({ error: await error.text() }), {
          status: error.status,
          headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...Object.fromEntries(headers) }
        });
      }
      console.error("Sina Pure D1 Worker error:", error);
      return json({ error: "Internal server error" }, 500, cors);
    }
  }
};
