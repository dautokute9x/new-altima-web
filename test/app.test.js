import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { clientIp } from '../src/http.js';

async function withApp(fn, options = {}) {
  const app = createApp({ one: {}, corpHost: 'altima-co.com', careerHost: 'career.altima-co.com', ...options });
  await new Promise((r) => app.listen(0, '127.0.0.1', r));
  const { port } = app.address();
  // fetch() ignores a custom Host header, so use node:http.
  const get = (path, host, headers = {}) => new Promise((resolve, reject) => {
    http.get({ port, host: '127.0.0.1', path, headers: { host, ...headers } }, (res) => {
      res.resume();
      res.on('end', () => resolve({ status: res.statusCode, headers: { get: (k) => res.headers[k.toLowerCase()] ?? null } }));
    }).on('error', reject);
  });
  try { await fn(get); } finally { await new Promise((r) => app.close(r)); app.closeAllConnections?.(); }
}

test('routes by Host: corp, career, www→301, unknown host→404', () => withApp(async (get) => {
  assert.equal((await get('/', 'altima-co.com')).status, 200);
  const www = await get('/x?y=1', 'www.altima-co.com');
  assert.equal(www.status, 301);
  assert.equal(www.headers.get('location'), 'https://altima-co.com/x?y=1');
  const c = await get('/', 'career.altima-co.com');
  assert.equal(c.status, 302);
  assert.equal(c.headers.get('location'), '/vi/');
  for (const l of ['id', 'my', 'en', 'ja']) {
    const r = await get('/', 'career.altima-co.com', { 'accept-language': `${l};q=0.9, fr;q=0.5` });
    assert.equal(r.headers.get('location'), `/${l}/`);
  }
  assert.equal((await get('/', 'evil.example')).status, 404);
}));

test('security headers on every response', () => withApp(async (get) => {
  for (const [p, h] of [['/', 'altima-co.com'], ['/nope', 'altima-co.com'], ['/', 'evil.example'], ['/', 'career.altima-co.com']]) {
    const r = await get(p, h);
    assert.equal(r.headers.get('content-security-policy'), "default-src 'self'; img-src 'self' https:; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; form-action 'self'; frame-ancestors 'none'");
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(r.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.ok(r.headers.get('strict-transport-security'));
  }
}));

test('static files are served from public/ without path traversal', () => withApp(async (get) => {
  for (const p of ['/../package.json', '/%2e%2e/package.json', '/assets/%2e%2e/%2e%2e/package.json', '/..%2fpackage.json', '/%2e%2e%2fpackage.json', '/assets/..%5c..%5cpackage.json', '/%00', '/.gitkeep', '/assets/%2egit/x']) {
    assert.equal((await get(p, 'career.altima-co.com')).status, 404, p);
  }
  const css = await get('/assets/career.css', 'career.altima-co.com');
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type'), /^text\/css/);
}));

test('Accept-Language honours q-values; malformed URL is 400', () => withApp(async (get) => {
  const loc = async (al) => (await get('/', 'career.altima-co.com', { 'accept-language': al })).headers.get('location');
  assert.equal(await loc('en;q=0.1, ja;q=0.9'), '/ja/');
  assert.equal(await loc('ja;q=0, en'), '/en/');
  assert.equal(await loc('fr, de'), '/vi/');
  assert.equal((await get('http://[', 'altima-co.com')).status, 400);
}));

test('clientIp uses last X-Forwarded-For only when trusted', () => {
  const req = { headers: { 'x-forwarded-for': '1.1.1.1, 2.2.2.2' }, socket: { remoteAddress: '9.9.9.9' } };
  assert.equal(clientIp(req, true), '2.2.2.2');
  assert.equal(clientIp(req, false), '9.9.9.9');
});
