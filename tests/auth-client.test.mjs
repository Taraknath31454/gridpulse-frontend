import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';

function loadSource(relativePath, globals = {}) {
  const source = readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), 'utf8');
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, process: { env: {} }, AbortSignal, atob, TextDecoder, ...globals });
  return exports;
}

function fixture(responseStatus = 200) {
  const storage = new Map();
  const events = [];
  const requests = [];
  const nextToken = randomBytes(48).toString('base64url');
  const client = loadSource('../lib/services/api/api-http-client.ts', {
    sessionStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    window: { dispatchEvent: (event) => events.push(event.type) },
    Event,
    fetch: async (url, init) => {
      requests.push({ url, init });
      return { ok: responseStatus === 200, status: responseStatus,
        text: async () => responseStatus === 200 ? JSON.stringify({ token: nextToken }) : 'Unauthorized' };
    },
  });
  return { client, events, requests, nextToken };
}

test('API calls send the stored bearer token through the same-origin Gateway proxy', async () => {
  const { client, requests } = fixture();
  const token = randomBytes(48).toString('base64url');
  client.setStoredToken(token);
  await client.http.get('/api/meters');
  assert.equal(requests[0].url, '/api/meters');
  assert.equal(requests[0].init.headers.Authorization === `Bearer ${token}`, true);
});

test('401 clears the token and asks LoginGate to show login again', async () => {
  const { client, events } = fixture(401);
  client.setStoredToken(randomBytes(48).toString('base64url'));
  await assert.rejects(client.http.get('/api/meters'), (error) => error.status === 401);
  assert.equal(client.getStoredToken(), null);
  assert.deepEqual(events, ['gridpulse:unauthorized']);
});

test('login discards a stale token before sending credentials', async () => {
  const { client, requests, nextToken } = fixture();
  client.setStoredToken(randomBytes(48).toString('base64url'));
  const auth = loadSource('../lib/services/api/auth-service.ts', {
    require: () => client,
  }).authService;
  await auth.login('configured-user', randomBytes(24).toString('base64url'));
  assert.equal(requests[0].init.headers.Authorization === undefined, true);
  assert.equal(requests[0].url, '/api/auth/login');
  assert.equal(client.getStoredToken() === nextToken, true);
});

test('403 preserves the session and explains missing permissions', async () => {
  const { client, events } = fixture(403);
  const token = randomBytes(48).toString('base64url');
  client.setStoredToken(token);
  await assert.rejects(client.http.put('/api/meters/test', {}), (error) => {
    assert.match(client.apiErrorMessage(error), /permission/);
    return error.status === 403;
  });
  assert.equal(client.getStoredToken() === token, true);
  assert.deepEqual(events, []);
});

test('CRUD methods use the existing HTTP verbs and never cache readings', async () => {
  const { client, requests } = fixture();
  await client.http.put('/api/meters/test', { voltage: 230 });
  await client.http.delete('/api/meters/test');
  assert.equal(requests[0].init.method, 'PUT');
  assert.equal(requests[1].init.method, 'DELETE');
  assert.equal(requests[0].init.cache, 'no-store');
});

const claimToken = (claims) => `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`;
test('restored sessions use USER/ADMIN claims and reject expired or malformed sessions', () => {
  const auth = loadSource('../lib/services/api/auth-service.ts', { require: () => fixture().client });
  const valid = { sub: 'configured-user', role: 'USER', iss: 'gridpulse-auth-service',
    iat: Math.floor(Date.now() / 1000) - 1, exp: Math.floor(Date.now() / 1000) + 300 };
  assert.equal(auth.readSession(claimToken(valid)).role, 'USER');
  assert.equal(auth.readSession(claimToken({ ...valid, role: 'ADMIN' })).role, 'ADMIN');
  assert.equal(auth.readSession(claimToken({ ...valid, sub: 'Müller' })).username, 'Müller');
  assert.equal(auth.readSession(claimToken({ ...valid, exp: 1 })), null);
  assert.equal(auth.readSession(claimToken({ ...valid, role: 'OPERATOR' })), null);
  assert.equal(auth.readSession(claimToken({ ...valid, iss: 'wrong-issuer' })), null);
  assert.equal(auth.readSession(claimToken({ ...valid, iat: valid.exp + 1 })), null);
  assert.equal(auth.readSession(claimToken({ ...valid, iat: undefined })), null);
  assert.equal(auth.readSession('malformed'), null);
});

test('a stale 401 cannot clear a newer authenticated session', async () => {
  const storage = new Map();
  const events = [];
  let complete;
  const client = loadSource('../lib/services/api/api-http-client.ts', {
    sessionStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: (key) => storage.delete(key) },
    window: { dispatchEvent: (event) => events.push(event.type) }, Event,
    fetch: () => new Promise((resolve) => { complete = resolve; }),
  });
  client.setStoredToken(randomBytes(48).toString('base64url'));
  const pending = client.http.get('/api/meters');
  const next = randomBytes(48).toString('base64url');
  client.setStoredToken(next);
  complete({ ok: false, status: 401, text: async () => '' });
  await assert.rejects(pending, (error) => error.status === 401);
  assert.equal(client.getStoredToken() === next, true);
  assert.deepEqual(events, []);
});

test('backend validation details are shown without dumping server failures', () => {
  const { client } = fixture();
  assert.match(client.apiErrorMessage(new client.ApiError(400, JSON.stringify({ detail: 'A valid device name is required.' }))), /device name/);
  assert.equal(client.apiErrorMessage(new client.ApiError(500, 'private server diagnostic')).includes('private'), false);
});

test('anomaly actions use only the existing Gateway endpoints', async () => {
  const paths = [];
  const { energyService } = loadSource('../lib/services/api/energy-service.ts', {
    require: () => ({ http: { get: async (path) => paths.push(path), post: async (path) => paths.push(path) } }),
  });
  await energyService.anomalies();
  await energyService.updateAnomaly('ANM-1001', 'investigate');
  await energyService.updateAnomaly('ANM-1001', 'resolve');
  await energyService.meter('MTR-1001');
  assert.deepEqual(paths, ['/api/anomalies', '/api/anomalies/ANM-1001/investigate', '/api/anomalies/ANM-1001/resolve', '/api/meters/MTR-1001']);
});

test('report requests encode meter IDs and use inclusive UTC bounds', async () => {
  const calls = [];
  const { energyService } = loadSource('../lib/services/api/energy-service.ts', {
    URLSearchParams, require: () => ({ http: { get: async (path) => { calls.push(path); return {}; } } }),
  });
  await energyService.report('meter/one', '2026-11-01', '2026-11-29');
  const url = new URL(calls[0], 'http://localhost:8080');
  assert.equal(url.pathname, '/api/usage/meter/meter%2Fone/report');
  assert.equal(url.searchParams.get('from'), '2026-11-01T00:00:00.000Z');
  assert.equal(url.searchParams.get('to'), '2026-11-29T23:59:59.999999Z');
});

test('charts sum actual interval energy by UTC day without filling missing days', () => {
  const { dailyEnergy, latestReadings, powerSeries } = loadSource('../lib/energy-data.ts');
  const readings = [
    { id: 'r1', meterId: 'a', timestamp: '2026-11-01T23:30:00Z', energyKwh: 2, powerKw: 10 },
    { id: 'r2', meterId: 'b', timestamp: '2026-11-01T23:30:00Z', energyKwh: 3, powerKw: 20 },
    { id: 'r3', meterId: 'a', timestamp: '2026-11-03T00:00:00Z', energyKwh: 4, powerKw: 15 },
  ];
  assert.equal(JSON.stringify(dailyEnergy(readings)), JSON.stringify([{ date: '2026-11-01', energyKwh: 5 }, { date: '2026-11-03', energyKwh: 4 }]));
  assert.equal(latestReadings(readings).reduce((sum, item) => sum + item.powerKw, 0), 35);
  const chart = powerSeries(readings);
  assert.equal(chart.points.length, 2);
  assert.equal(chart.points[1].meter1, undefined);
  assert.equal(chart.points[1].meter0, 15);
  assert.equal(dailyEnergy([]).length, 0);
});
