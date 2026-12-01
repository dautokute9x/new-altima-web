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
