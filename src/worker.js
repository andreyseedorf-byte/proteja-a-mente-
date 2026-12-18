import { importX509, jwtVerify } from "jose";

const FIREBASE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const SESSION_COOKIE = "__Host-pm_session";
const MAX_TOKEN_AGE_SECONDS = 60 * 60;
const MAX_TOKEN_LENGTH = 3800;
const MAX_SESSION_BODY_BYTES = 16 * 1024;
const UNKNOWN_KID_REFRESH_WINDOW_MS = 10 * 1000;

let certificateCache = { values: null, expiresAt: 0, etag: "", lastUnknownKidRefreshAt: 0 };
let importedKeyCache = new Map();
let certificateRefreshPromise;

function responseJson(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, private",
      "x-content-type-options": "nosniff",
      ...headers,
    },
  });
}

function publicFirebaseConfig(env) {
  const projectId = env.FIREBASE_PROJECT_ID || "";
  const apiKey = env.FIREBASE_API_KEY || "";
  const appId = env.FIREBASE_APP_ID || "";
  const authDomain = env.FIREBASE_AUTH_DOMAIN || (projectId ? `${projectId}.firebaseapp.com` : "");
  const configured = Boolean(projectId && apiKey && appId && authDomain);
  return {
    configured,
    config: configured ? { apiKey, authDomain, projectId, appId } : null,
  };
}

function getCookie(request, name) {
  const cookieHeader = request.headers.get("Cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim();
    }
  }
  return "";
}

function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax`;
}

function sessionCookie(token, maxAge) {
  return `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${maxAge}; Secure; HttpOnly; SameSite=Lax`;
}

function originIsSameSite(request) {
  const requestOrigin = new URL(request.url).origin;
  const origin = request.headers.get("Origin");
  const fetchSite = request.headers.get("Sec-Fetch-Site");
  return origin === requestOrigin && (!fetchSite || fetchSite === "same-origin");
}

function safeReturnPath(candidate, origin) {
  if (
    typeof candidate !== "string" ||
    candidate.length > 2048 ||
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\")
  ) {
    return "/";
  }
  try {
    const parsed = new URL(candidate, origin);
    if (parsed.origin !== origin || ["/login.html", "/login", "/login/"].includes(parsed.pathname)) return "/";
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}

async function loadFirebaseCertificates(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && certificateCache.values && certificateCache.expiresAt > now) {
    return certificateCache.values;
  }
  if (
    forceRefresh && certificateCache.values && certificateCache.lastUnknownKidRefreshAt &&
    now - certificateCache.lastUnknownKidRefreshAt < UNKNOWN_KID_REFRESH_WINDOW_MS
  ) {
    return certificateCache.values;
  }
  if (certificateRefreshPromise) return certificateRefreshPromise;
  if (forceRefresh) certificateCache.lastUnknownKidRefreshAt = now;

  certificateRefreshPromise = (async () => {
    const headers = {};
    if (!forceRefresh && certificateCache.etag) headers["If-None-Match"] = certificateCache.etag;
    const response = await fetch(FIREBASE_CERTS_URL, { headers });

    if (response.status === 304 && certificateCache.values) {
      const maxAge = Number(response.headers.get("Cache-Control")?.match(/max-age=(\d+)/i)?.[1] || 3600);
      certificateCache.expiresAt = Date.now() + maxAge * 1000;
      return certificateCache.values;
    }
    if (!response.ok) throw new Error("Não foi possível obter os certificados públicos do Firebase.");

    const certs = await response.json();
    const maxAge = Number(response.headers.get("Cache-Control")?.match(/max-age=(\d+)/i)?.[1] || 3600);
    certificateCache = {
      values: certs,
      expiresAt: Date.now() + maxAge * 1000,
      etag: response.headers.get("ETag") || "",
      lastUnknownKidRefreshAt: certificateCache.lastUnknownKidRefreshAt,
    };
    importedKeyCache = new Map();
    return certs;
  })();

  try {
    return await certificateRefreshPromise;
  } finally {
    certificateRefreshPromise = undefined;
  }
}

async function publicKeyFor(kid) {
  let certs = await loadFirebaseCertificates();
  if (!certs[kid]) certs = await loadFirebaseCertificates(true);
  const certificate = certs[kid];
  if (!certificate) throw new Error("A chave do token não corresponde às chaves atuais do Firebase.");
  if (!importedKeyCache.has(kid)) {
    importedKeyCache.set(kid, await importX509(certificate, "RS256"));
  }
  return importedKeyCache.get(kid);
}

async function verifyFirebaseIdToken(token, projectId) {
  if (typeof token !== "string" || token.length < 100 || token.length > MAX_TOKEN_LENGTH) {
    throw new Error("Token ausente ou malformado.");
  }

  const { payload, protectedHeader } = await jwtVerify(token, (header) => {
    if (header.alg !== "RS256" || typeof header.kid !== "string") {
      throw new Error("Cabeçalho JWT inválido.");
    }
    return publicKeyFor(header.kid);
  }, {
    algorithms: ["RS256"],
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
    clockTolerance: 60,
  });

  const now = Math.floor(Date.now() / 1000);
  if (
    protectedHeader.alg !== "RS256" ||
    typeof payload.sub !== "string" || payload.sub.length === 0 ||
    typeof payload.email !== "string" || payload.email.length === 0 ||
    typeof payload.exp !== "number" || payload.exp <= now ||
    typeof payload.iat !== "number" || payload.iat <= 0 || payload.iat > now + 60 || payload.iat >= payload.exp ||
    now - payload.iat > MAX_TOKEN_AGE_SECONDS + 60 ||
    typeof payload.auth_time !== "number" || payload.auth_time <= 0 || payload.auth_time > now + 60 || payload.auth_time > payload.iat + 60
  ) {
    throw new Error("Claims de autenticação inválidas.");
  }
  return payload;
}

function isPageRequest(request) {
  return request.method === "GET" && (request.headers.get("Accept") || "").includes("text/html");
}

function addSecurityHeaders(response, { noStore = false } = {}) {
  const headers = new Headers(response.headers);
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  if (noStore) headers.set("cache-control", "no-store, private");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function serveAsset(request, env, { injectSessionScript = false, noStore = false } = {}) {
  const assetUrl = new URL(request.url);
  if (assetUrl.pathname === "/") assetUrl.pathname = "/index.html";
  const assetRequest = assetUrl.href === request.url ? request : new Request(assetUrl, request);
  const response = await env.ASSETS.fetch(assetRequest);
  let result = response;
  if (injectSessionScript && response.ok && (response.headers.get("content-type") || "").includes("text/html")) {
    result = new HTMLRewriter()
      .on("body", {
        element(element) {
          element.append('<script type="module" src="/session.js"></script>', { html: true });
        },
      })
      .transform(response);
  }
  return addSecurityHeaders(result, { noStore });
}

async function readRequestBodyLimited(request, maxBytes) {
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    const error = new Error("Corpo da solicitação muito grande.");
    error.status = 413;
    throw error;
  }
  if (!request.body) return "";

  const reader = request.body.getReader();
  const chunks = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel().catch(() => {});
      const error = new Error("Corpo da solicitação muito grande.");
      error.status = 413;
      throw error;
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

async function handleAuthRoute(request, env, url) {
  if (url.pathname === "/auth/config" && request.method === "GET") {
    return responseJson(publicFirebaseConfig(env));
  }

  if (url.pathname === "/auth/session" && request.method === "POST") {
    if (!originIsSameSite(request)) return responseJson({ error: "Origem não permitida." }, 403);
    const firebase = publicFirebaseConfig(env);
    if (!firebase.configured) return responseJson({ error: "Firebase ainda não foi configurado neste Worker." }, 503);
    if (!(request.headers.get("content-type") || "").toLowerCase().includes("application/json")) {
      return responseJson({ error: "Formato de solicitação inválido." }, 415);
    }

    let body;
    try {
      const raw = await readRequestBodyLimited(request, MAX_SESSION_BODY_BYTES);
      body = JSON.parse(raw);
    } catch (error) {
      if (error?.status === 413) return responseJson({ error: "Solicitação muito grande." }, 413);
      return responseJson({ error: "Solicitação inválida." }, 400);
    }

    try {
      const claims = await verifyFirebaseIdToken(body.idToken, env.FIREBASE_PROJECT_ID);
      const now = Math.floor(Date.now() / 1000);
      const maxAge = Math.min(MAX_TOKEN_AGE_SECONDS, claims.exp - now);
      if (maxAge <= 0) return responseJson({ error: "Sua sessão expirou. Entre novamente." }, 401);
      return responseJson(
        { ok: true, redirectTo: safeReturnPath(body.returnTo, url.origin) },
        200,
        { "set-cookie": sessionCookie(body.idToken, maxAge) },
      );
    } catch {
      return responseJson({ error: "Não foi possível validar a sessão. Entre novamente." }, 401);
    }
  }

  if (url.pathname === "/auth/logout" && request.method === "POST") {
    if (!originIsSameSite(request)) return responseJson({ error: "Origem não permitida." }, 403);
    return responseJson({ ok: true }, 200, { "set-cookie": clearSessionCookie() });
  }

  return null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const authResponse = await handleAuthRoute(request, env, url);
    if (authResponse) return authResponse;
    if (url.pathname.startsWith("/auth/")) return responseJson({ error: "Rota não encontrada." }, 404);

    if (url.pathname === "/login" && (request.method === "GET" || request.method === "HEAD")) {
      const login = new URL("/login.html", url.origin);
      login.search = url.search;
      return Response.redirect(login.toString(), 302);
    }

    const publicPaths = new Set([
      "/login.html",
      "/login.css",
      "/login.js",
      "/img/logo-proteja-a-mente.png",
      "/img/optimized/logo-proteja-a-mente-860.webp",
    ]);
    if (publicPaths.has(url.pathname) && (request.method === "GET" || request.method === "HEAD")) {
      return serveAsset(request, env, { noStore: true });
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Método não permitido.", {
        status: 405,
        headers: { allow: "GET, HEAD", "cache-control": "no-store" },
      });
    }

    const token = getCookie(request, SESSION_COOKIE);
    let authenticated = false;
    if (token && env.FIREBASE_PROJECT_ID) {
      try {
        await verifyFirebaseIdToken(token, env.FIREBASE_PROJECT_ID);
        authenticated = true;
      } catch {
        authenticated = false;
      }
    }

    if (!authenticated) {
      const headers = new Headers({
        "cache-control": "no-store, private",
        "x-content-type-options": "nosniff",
      });
      if (token) headers.set("set-cookie", clearSessionCookie());
      if (isPageRequest(request)) {
        const next = `${url.pathname}${url.search}`;
        const login = new URL("/login.html", url.origin);
        login.searchParams.set("next", next);
        return new Response(null, { status: 302, headers: { ...Object.fromEntries(headers), location: login.toString() } });
      }
      return new Response("Autenticação obrigatória.", { status: 401, headers });
    }

    return serveAsset(request, env, {
      injectSessionScript: request.method === "GET",
      noStore: true,
    });
  },
};
