import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import vm from 'node:vm';
import ts from 'typescript';

function proxy(fetch, origin = 'http://localhost:8080') {
  const code = ts.transpileModule(readFileSync(new URL('../app/api/[...path]/route.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  const process = { env: { API_GATEWAY_URL: origin } };
  vm.runInNewContext(code, { exports, process, URL, Headers, Response, AbortSignal, fetch });
  return { handlers: exports, env: process.env };
}
const context = (...path) => ({ params: Promise.resolve({ path }) });

test('proxy preserves Gateway path, query, bearer and role denial', async () => {
  const bearer = randomBytes(48).toString('base64url');
  let captured;
  const { handlers } = proxy(async (url, init) => {
    captured = { url: url.toString(), init };
    return Response.json({ detail: 'Forbidden' }, { status: 403, headers: { 'X-GridPulse-Instance': '8081' } });
  });
  const response = await handlers.GET(new Request('http://frontend/api/usage/meter/MTR-1001/report?from=2026-01-01T00:00:00Z', {
    headers: { Authorization: `Bearer ${bearer}`, Cookie: 'private-cookie=value' },
  }), context('usage', 'meter', 'MTR-1001', 'report'));
  assert.equal(captured.url, 'http://localhost:8080/api/usage/meter/MTR-1001/report?from=2026-01-01T00:00:00Z');
  assert.equal(captured.init.headers.get('authorization') === `Bearer ${bearer}`, true);
  assert.equal(captured.init.headers.has('cookie'), false);
  assert.equal(response.status, 403);
  assert.equal(response.headers.get('x-gridpulse-instance'), '8081');
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('Gateway host changes at runtime without rebuilding browser assets', async () => {
  const seen = [];
  const { handlers, env } = proxy(async (url) => { seen.push(url.hostname); return Response.json([]); });
  const request = new Request('http://frontend/api/meters');
  await handlers.GET(request, context('meters'));
  env.API_GATEWAY_URL = 'http://api-gateway:8080';
  await handlers.GET(request, context('meters'));
  assert.deepEqual(seen, ['localhost', 'api-gateway']);
});

test('login body and write methods pass through unchanged', async () => {
  const password = randomBytes(24).toString('base64url');
  const body = JSON.stringify({ username: 'configured-user', password });
  const { handlers } = proxy(async (url, init) => {
    assert.equal(url.pathname, '/api/auth/login');
    assert.equal(init.method, 'POST');
    assert.equal(Buffer.from(init.body).toString() === body, true);
    return new Response('', { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } });
  });
  const response = await handlers.POST(new Request('http://frontend/api/auth/login', { method: 'POST', body, headers: { 'Content-Type': 'application/json' } }), context('auth', 'login'));
  assert.equal(response.status, 401);
  assert.equal(response.headers.get('www-authenticate'), 'Bearer');
});

test('204 responses remain empty', async () => {
  const { handlers } = proxy(async () => new Response(null, { status: 204 }));
  const response = await handlers.DELETE(new Request('http://frontend/api/meters/test', { method: 'DELETE' }), context('meters', 'test'));
  assert.equal(response.status, 204);
  assert.equal(await response.text(), '');
});

test('unsupported routes and traversal cannot become an open proxy', async () => {
  let calls = 0;
  const { handlers } = proxy(async () => { calls++; return Response.json({}); });
  assert.equal((await handlers.GET(new Request('http://frontend/api/private'), context('private'))).status, 404);
  assert.equal((await handlers.GET(new Request('http://frontend/api/meters/test'), context('meters', '..', 'auth'))).status, 404);
  assert.equal(calls, 0);
});

test('connection errors and invalid configuration return a safe 503', async () => {
  const { handlers, env } = proxy(async () => { throw new Error('private network diagnostic'); });
  const response = await handlers.GET(new Request('http://frontend/api/meters'), context('meters'));
  assert.equal(response.status, 503);
  assert.equal((await response.text()).includes('private'), false);
  env.API_GATEWAY_URL = 'file:///private';
  assert.equal((await handlers.GET(new Request('http://frontend/api/meters'), context('meters'))).status, 503);
});
