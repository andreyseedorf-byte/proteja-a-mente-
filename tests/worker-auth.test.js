import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { importPKCS8, SignJWT } from 'jose';
import worker from '../src/worker.js';

const origin = 'https://proteja.example';
const projectId = 'proteja-a-mente-test';
const certsUrl = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const keyId = 'unit-test-key';
let privateKey;
let certificate;
let temporaryDirectory;
let originalFetch;
let originalHTMLRewriter;

const environment = () => ({
  FIREBASE_API_KEY: 'public-test-key',
  FIREBASE_AUTH_DOMAIN: 'proteja-a-mente-test.firebaseapp.com',
  FIREBASE_PROJECT_ID: projectId,
  FIREBASE_APP_ID: 'test-app-id',
  ASSETS: {
    async fetch(request) {
      const pathname = new URL(request.url).pathname;
      const contentType = pathname.endsWith('.webp') ? 'image/webp' : pathname.endsWith('.css') ? 'text/css' : 'text/html';
      return new Response('asset test body', { headers: { 'content-type': contentType } });
    },
  },
});

async function call(pathname, init = {}) {
  return worker.fetch(new Request(new URL(pathname, origin), init), environment());
}

async function signedToken({ issuedAtOffset = 0, expiresAtOffset = 3600, extraClaims = {} } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const issuedAt = now + issuedAtOffset;
  return new SignJWT({
    sub: 'user-test-123',
    email: 'user@example.test',
    email_verified: false,
    auth_time: issuedAt,
    ...extraClaims,
  })
    .setProtectedHeader({ alg: 'RS256', kid: keyId })
    .setIssuer(`https://securetoken.google.com/${projectId}`)
    .setAudience(projectId)
    .setIssuedAt(issuedAt)
    .setExpirationTime(now + expiresAtOffset)
    .sign(privateKey);
}

async function createSession(token, returnTo = '/teste.html?origem=1') {
  return call('/auth/session', {
    method: 'POST',
    headers: {
      Origin: origin,
      'Sec-Fetch-Site': 'same-origin',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ idToken: token, returnTo }),
  });
}

before(async () => {
  temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), 'proteja-worker-test-'));
  const keyPath = path.join(temporaryDirectory, 'private.pem');
  const certPath = path.join(temporaryDirectory, 'certificate.pem');
  execFileSync('openssl', [
    'req', '-x509', '-newkey', 'rsa:2048', '-nodes',
    '-keyout', keyPath,
    '-out', certPath,
    '-subj', '/CN=Proteja-A-Mente-Unit-Test',
    '-days', '2',
  ], { stdio: 'ignore' });
  const privatePem = await readFile(keyPath, 'utf8');
  certificate = await readFile(certPath, 'utf8');
  privateKey = await importPKCS8(privatePem, 'RS256');

  originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const requestedUrl = typeof input === 'string' ? input : input.url;
    if (requestedUrl === certsUrl) {
      return Response.json({ [keyId]: certificate }, {
        headers: { 'cache-control': 'public, max-age=3600', etag: '"unit-test"' },
      });
    }
    return originalFetch(input, init);
  };

  originalHTMLRewriter = globalThis.HTMLRewriter;
  globalThis.HTMLRewriter = class TestHTMLRewriter {
    on() { return this; }
    transform(response) { return response; }
  };
});

after(async () => {
  globalThis.fetch = originalFetch;
  if (originalHTMLRewriter === undefined) delete globalThis.HTMLRewriter;
  else globalThis.HTMLRewriter = originalHTMLRewriter;
  if (temporaryDirectory) await rm(temporaryDirectory, { recursive: true, force: true });
});

test('página HTML sem sessão vai ao login e preserva caminho e query em next', async () => {
  const response = await call('/mural.html?aba=canais', { headers: { Accept: 'text/html' } });
  assert.equal(response.status, 302);
  const location = new URL(response.headers.get('location'));
  assert.equal(location.origin, origin);
  assert.equal(location.pathname, '/login.html');
  assert.equal(location.searchParams.get('next'), '/mural.html?aba=canais');
  assert.equal(response.headers.get('cache-control'), 'no-store, private');
});

test('home sem sessão redireciona, enquanto requisição não HTML e HEAD recebem 401', async () => {
  const home = await call('/', { headers: { Accept: 'text/html' } });
  assert.equal(home.status, 302);
  assert.equal(new URL(home.headers.get('location')).searchParams.get('next'), '/');

  const assetLike = await call('/style.css', { headers: { Accept: 'text/css' } });
  assert.equal(assetLike.status, 401);

  const headPage = await call('/teste.html', { method: 'HEAD', headers: { Accept: 'text/html' } });
  assert.equal(headPage.status, 401);
});

test('tela de login, configuração Firebase pública e logo WebP são acessíveis sem abrir imagens protegidas', async () => {
  const login = await call('/login?next=%2Fteste.html', { headers: { Accept: 'text/html' } });
  assert.equal(login.status, 302);
  assert.equal(new URL(login.headers.get('location')).searchParams.get('next'), '/teste.html');

  const loginPage = await call('/login.html');
  assert.equal(loginPage.status, 200);
  assert.equal(loginPage.headers.get('cache-control'), 'no-store, private');

  const config = await call('/auth/config');
  assert.equal(config.status, 200);
  assert.equal((await config.json()).configured, true);

  const logo = await call('/img/optimized/logo-proteja-a-mente-860.webp');
  assert.equal(logo.status, 200);
  assert.equal(logo.headers.get('content-type'), 'image/webp');

  const protectedImage = await call('/img/optimized/hero-768.webp', { headers: { Accept: 'image/webp' } });
  assert.equal(protectedImage.status, 401);
});

test('sessão bloqueia origens externas, cabeçalho fetch cross-site e content-type inválido', async () => {
  const externalOrigin = await call('/auth/session', {
    method: 'POST',
    headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
    body: '{}',
  });
  assert.equal(externalOrigin.status, 403);

  const crossSite = await call('/auth/session', {
    method: 'POST',
    headers: { Origin: origin, 'Sec-Fetch-Site': 'cross-site', 'Content-Type': 'application/json' },
    body: '{}',
  });
  assert.equal(crossSite.status, 403);

  const wrongContentType = await call('/auth/session', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'text/plain' },
    body: '{}',
  });
  assert.equal(wrongContentType.status, 415);
});

test('token de teste válido cria cookie seguro e destino permanece same-origin', async () => {
  const token = await signedToken();
  const response = await createSession(token, '/teste.html?aba=resultado#secao');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, redirectTo: '/teste.html?aba=resultado#secao' });
  assert.equal(response.headers.get('cache-control'), 'no-store, private');

  const cookie = response.headers.get('set-cookie');
  assert.ok(cookie.startsWith(`__Host-pm_session=${token}; Path=/; Max-Age=`));
  for (const attribute of ['Secure', 'HttpOnly', 'SameSite=Lax']) assert.ok(cookie.includes(attribute));
  assert.ok(!/;\s*Domain=/i.test(cookie));
  const maxAge = Number(cookie.match(/Max-Age=(\d+)/)?.[1]);
  assert.ok(maxAge > 0 && maxAge <= 3600);

  const authenticatedPage = await call('/teste.html', {
    headers: { Accept: 'text/html', Cookie: `__Host-pm_session=${token}` },
  });
  assert.equal(authenticatedPage.status, 200);
  assert.equal(authenticatedPage.headers.get('cache-control'), 'no-store, private');
});

test('destinos inválidos caem na home e nunca produzem redirect externo', async () => {
  const token = await signedToken();
  for (const returnTo of ['https://evil.example/', '//evil.example/', '/\\evil.example/', '/login.html', '/login', '/../login.html']) {
    const response = await createSession(token, returnTo);
    assert.equal(response.status, 200, returnTo);
    const result = await response.json();
    assert.equal(result.redirectTo, '/', returnTo);
    assert.equal(new URL(result.redirectTo, origin).origin, origin, returnTo);
  }
});

test('token expirado, token antigo, token grande e cookie inválido são recusados', async () => {
  const expired = await createSession(await signedToken({ expiresAtOffset: -60 }));
  assert.equal(expired.status, 401);

  const old = await createSession(await signedToken({ issuedAtOffset: -3700, expiresAtOffset: 600 }));
  assert.equal(old.status, 401);

  const oversized = await createSession(await signedToken({ extraClaims: { oversized_test_claim: 'x'.repeat(5000) } }));
  assert.equal(oversized.status, 401);

  const invalidCookiePage = await call('/teste.html', {
    headers: { Accept: 'text/html', Cookie: '__Host-pm_session=invalid' },
  });
  assert.equal(invalidCookiePage.status, 302);
  assert.match(invalidCookiePage.headers.get('set-cookie'), /Max-Age=0/);
});

test('logout valida origem e remove cookie apenas em requisição same-origin', async () => {
  const blocked = await call('/auth/logout', {
    method: 'POST',
    headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
    body: '{}',
  });
  assert.equal(blocked.status, 403);

  const logout = await call('/auth/logout', {
    method: 'POST',
    headers: { Origin: origin, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' },
    body: '{}',
  });
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get('set-cookie'), /__Host-pm_session=; Path=\/; Max-Age=0; Secure; HttpOnly; SameSite=Lax/);
});

test('rotas não autorizadas preservam 404/405', async () => {
  assert.equal((await call('/auth/desconhecida')).status, 404);
  assert.equal((await call('/teste.html', { method: 'POST' })).status, 405);
});
