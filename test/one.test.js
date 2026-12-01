import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createOne } from '../src/one.js';

async function fake(handler) {
  const hits = [];
  const srv = http.createServer((req, res) => {
    let b = '';
    req.on('data', (c) => (b += c));
    req.on('end', () => {
      hits.push({ url: req.url, auth: req.headers.authorization, body: b });
      const [status, json] = handler(req, hits.length);
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(json));
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { hits, url: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() };
}
const jobs = (v) => [200, { ok: true, value: v }];

test('jobs are cached for ttl and refetched after (per lang, de-duplicated)', async (t) => {
  const f = await fake(() => jobs([{ ma: 'A' }]));
  t.after(f.close);
  let t0 = 0;
  const one = createOne({ baseUrl: f.url, apiKey: 'k', now: () => t0 });
  const rs = await Promise.all([one.jobs('ja'), one.jobs('ja'), one.jobs('ja')]);
  assert.equal(f.hits.length, 1);
  assert.deepEqual(rs[0], { items: [{ ma: 'A' }], stale: false, unavailable: false });
  await one.jobs('ja');
  assert.equal(f.hits.length, 1);
  await one.jobs('vi');
  assert.equal(f.hits.length, 2);
  assert.match(f.hits[1].url, /lang=vi/);
  t0 = 60_001;
  await one.jobs('ja');
  assert.equal(f.hits.length, 3);
});

test('when ONE fails, stale cache is returned up to 24h, then unavailable', async (t) => {
  let fail = false;
  const f = await fake(() => (fail ? [500, { ok: false }] : [200, { ok: true, value: [{ ma: 'N' }] }]));
  t.after(f.close);
  let t0 = 0;
  const one = createOne({ baseUrl: f.url, apiKey: 'k', now: () => t0 });
  assert.equal((await one.news()).stale, false);
  fail = true;
  t0 = 120_000;
  assert.deepEqual(await one.news(), { items: [{ ma: 'N' }], stale: true, unavailable: false });
  t0 = 86_400_001;
  assert.deepEqual(await one.news(), { items: [], stale: false, unavailable: true });
  assert.deepEqual(await createOne({ baseUrl: 'http://127.0.0.1:1', apiKey: 'k' }).jobs('ja'), { items: [], stale: false, unavailable: true });
});

test('submit maps VALIDATION|… to field/code and never throws', async (t) => {
  const f = await fake((req, n) => {
    if (n === 1) return [200, { ok: true, value: { ma: 'M1', duplicate: true } }];
    if (n === 2) return [400, { ok: false, error: 'VALIDATION|{"field":"email","code":"invalid"}' }];
    if (n === 3) return [429, { ok: false }];
    return [502, { ok: false }];
  });
  t.after(f.close);
  const one = createOne({ baseUrl: f.url, apiKey: 'k' });
  assert.deepEqual(await one.submit({ x: 1 }), { ok: true, ma: 'M1', duplicate: true });
  assert.deepEqual(await one.submit({}), { ok: false, field: 'email', code: 'invalid', status: 400 });
  assert.deepEqual(await one.submit({}), { ok: false, status: 429 });
  assert.deepEqual(await one.submit({}), { ok: false, status: 503 });
  assert.deepEqual(await createOne({ baseUrl: 'http://127.0.0.1:1', apiKey: 'k' }).submit({}), { ok: false, status: 503 });
  assert.equal(JSON.parse(f.hits[0].body).x, 1);
});

test('apiKey is sent as Bearer and never appears in returned objects', async (t) => {
  const f = await fake((req) => (req.method === 'POST' ? [500, {}] : jobs([])));
  t.after(f.close);
  const one = createOne({ baseUrl: f.url, apiKey: 'SECRET-KEY' });
  const out = [await one.jobs('ja'), await one.submit({}), await createOne({ baseUrl: 'http://127.0.0.1:1', apiKey: 'SECRET-KEY' }).news()];
  assert.equal(f.hits[0].auth, 'Bearer SECRET-KEY');
  assert.equal(f.hits[1].auth, 'Bearer SECRET-KEY');
  assert.ok(!JSON.stringify(out).includes('SECRET-KEY'));
});

async function capture(fn) {
  const orig = console.error, lines = [];
  console.error = (...a) => lines.push(a.join(' '));
  try { await fn(); } finally { console.error = orig; }
  return lines.join('\n');
}

test('401 logs a PUBLIC_API_KEY hint without the key value', async (t) => {
  const f = await fake(() => [401, { ok: false }]);
  t.after(f.close);
  const one = createOne({ baseUrl: f.url, apiKey: 'SECRET-KEY' });
  const out = await capture(async () => { await one.jobs('ja'); await one.submit({}); });
  assert.match(out, /ONE GET \/api\/public\/jobs -> 401/);
  assert.match(out, /ONE POST \/api\/public\/submissions -> 401/);
  assert.match(out, /PUBLIC_API_KEY/);
  assert.ok(!out.includes('SECRET-KEY'));
  const net = await capture(() => createOne({ baseUrl: 'http://127.0.0.1:1', apiKey: 'k' }).news());
  assert.match(net, /ONE GET \/api\/public\/news -> /);
});

test('after a failed fetch the next call retries', async (t) => {
  let fail = true;
  const f = await fake(() => (fail ? [500, {}] : jobs([{ ma: 'R' }])));
  t.after(f.close);
  const one = createOne({ baseUrl: f.url, apiKey: 'k' });
  await capture(async () => assert.equal((await one.jobs('ja')).unavailable, true));
  fail = false;
  assert.deepEqual((await one.jobs('ja')).items, [{ ma: 'R' }]);
  assert.equal(f.hits.length, 2);
});

test('malformed VALIDATION json gives status 400 without throwing', async (t) => {
  const f = await fake(() => [400, { ok: false, error: 'VALIDATION|{oops' }]);
  t.after(f.close);
  assert.deepEqual(await createOne({ baseUrl: f.url, apiKey: 'k' }).submit({}), { ok: false, status: 400 });
});
