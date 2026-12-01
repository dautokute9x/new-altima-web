import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { regionOf, REGION_KEYS } from '../src/regions.js';

const JOBS = [
  { ma: 'J1', tieu_de: '<script>x</script>', mo_ta: 'Chăm sóc người cao tuổi', linh_vuc: 'Điều dưỡng', tinh_thanh: '神奈川県', luong: '¥200,000', tieng_nhat: 'N4', tu_cach: 'Tokutei 1', nhan_ung_vien: 'ca_hai', ky_tuc_xa: true },
  { ma: 'J2', tieu_de: 'Công nhân cốp pha', mo_ta: 'Xây nhà', linh_vuc: 'Xây dựng', tinh_thanh: '埼玉県', luong: '¥230,000', tieng_nhat: 'N3', tu_cach: 'Tokutei 1', nhan_ung_vien: 'trong_nhat', ky_tuc_xa: false },
  { ma: 'J3', tieu_de: 'Thợ hàn', mo_ta: 'Hàn bán tự động', linh_vuc: 'Chế tạo', tinh_thanh: '大阪府', luong: '¥210,000', tieng_nhat: 'N5', tu_cach: 'Tokutei 1', nhan_ung_vien: 'ngoai_nhat', ky_tuc_xa: true },
];

async function withApp(one, fn) {
  const app = createApp({ one, corpHost: 'altima-co.com', careerHost: 'career.altima-co.com' });
  await new Promise((r) => app.listen(0, '127.0.0.1', r));
  const { port } = app.address();
  const get = (path) => new Promise((resolve, reject) => {
    http.get({ port, host: '127.0.0.1', path, headers: { host: 'career.altima-co.com' } }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, location: res.headers.location, headers: res.headers, body }));
    }).on('error', reject);
  });
  try { await fn(get); } finally { await new Promise((r) => app.close(r)); app.closeAllConnections?.(); }
}
const one = (extra = {}) => ({ jobs: async () => ({ items: JOBS, stale: false, unavailable: false }), ...extra });
const mas = (body) => [...body.matchAll(/data-ma="(\w+)"/g)].map((m) => m[1]);

test('regions: 47 prefectures map to 8 regions', () => {
  assert.equal(REGION_KEYS.length, 8);
  assert.equal(regionOf('東京都'), 'kanto');
  assert.equal(regionOf('東京'), 'kanto');
  assert.equal(regionOf('沖縄県'), 'kyushu');
  assert.equal(regionOf('nowhere'), '');
});

test('job list renders jobs from ONE, escaped, in the requested language', () => withApp(one(), async (get) => {
  const r = await get('/vi/');
  assert.equal(r.status, 200);
  assert.match(r.body, /<html lang="vi">/);
  assert.match(r.body, /&lt;script&gt;x&lt;\/script&gt;/);
  assert.ok(!r.body.includes('<script>x'));
  assert.deepEqual(mas(r.body), ['J1', 'J2', 'J3']);
  assert.match(r.body, /href="https:\/\/career\.altima-co\.com\/vi\/apply\/J1"/);
  assert.match(r.body, /href="https:\/\/career\.altima-co\.com\/vi\/jobs\/J1"/);
  assert.match(r.body, /data-linh-vuc="[^"]+" data-vung="kanto" data-nhan="ca_hai" data-jlpt="4" data-ktx="1" data-text="/);
  const en = await get('/en/');
  assert.match(en.body, /<html lang="en">/);
  assert.match(en.body, /Apply/);
}));

test('filters: region, field, keyword without diacritics, nhan with ca_hai, jlpt, dormitory', () => withApp(one(), async (get) => {
  assert.deepEqual(mas((await get('/vi/?vung=kinki')).body), ['J3']);
  assert.deepEqual(mas((await get('/vi/?linh_vuc=' + encodeURIComponent('Xây dựng'))).body), ['J2']);
  assert.deepEqual(mas((await get('/vi/?q=dieu+duong')).body), ['J1']);
  assert.deepEqual(mas((await get('/vi/?q=CHAM+SOC')).body), ['J1']);
  assert.deepEqual(mas((await get('/vi/?nhan=trong_nhat')).body), ['J1', 'J2']);
  assert.deepEqual(mas((await get('/vi/?nhan=ngoai_nhat')).body), ['J1', 'J3']);
  assert.deepEqual(mas((await get('/vi/?jlpt=N4')).body), ['J1', 'J3']);
  assert.deepEqual(mas((await get('/vi/?jlpt=N2')).body), ['J1', 'J2', 'J3']);
  assert.deepEqual(mas((await get('/vi/?ktx=1')).body), ['J1', 'J3']);
  assert.deepEqual(mas((await get('/vi/?ktx=1&vung=kanto&q=cham')).body), ['J1']);
  assert.match((await get('/vi/?q=zzz')).body, /class="notice empty"/);
}));

test('job detail: 404 for unknown ma; id/my/en canonical points to /ja/jobs/{ma}; vi/ja canonical to itself', () => withApp(one(), async (get) => {
  assert.equal((await get('/vi/jobs/NOPE')).status, 404);
  assert.equal((await get('/vi/jobs/%E0%A4%A')).status, 404);
  for (const l of ['id', 'my', 'en']) {
    const r = await get(`/${l}/jobs/J2`);
    assert.equal(r.status, 200);
    assert.ok(r.body.includes('<link rel="canonical" href="https://career.altima-co.com/ja/jobs/J2">'), l);
    assert.ok(r.body.includes(`href="https://translate.google.com/translate?sl=ja&amp;tl=${l}&amp;u=https%3A%2F%2Fcareer.altima-co.com%2Fja%2Fjobs%2FJ2" target="_blank" rel="noopener"`), l);
  }
  for (const l of ['vi', 'ja']) {
    const r = await get(`/${l}/jobs/J2`);
    assert.ok(r.body.includes(`<link rel="canonical" href="https://career.altima-co.com/${l}/jobs/J2">`), l);
    assert.ok(!r.body.includes('translate.google.com'));
  }
}));

test('ONE unavailable: list page is 200 with the unavailable notice', () => withApp(one({ jobs: async () => ({ items: [], stale: false, unavailable: true }) }), async (get) => {
  const r = await get('/vi/');
  assert.equal(r.status, 200);
  assert.match(r.body, /class="notice unavailable"/);
}));

test('job detail while ONE is unavailable and ma not cached: 503 with Retry-After, not 404', () => withApp(one({ jobs: async () => ({ items: [], stale: false, unavailable: true }) }), async (get) => {
  const r = await get('/vi/jobs/J1');
  assert.equal(r.status, 503);
  assert.equal(r.headers['retry-after'], '60');
  assert.equal(r.headers['cache-control'], 'no-store');
  assert.match(r.body, /class="notice unavailable"/);
}));

test('place names: romaji plus kanji off ja, kanji only on ja', () => withApp(one(), async (get) => {
  assert.match((await get('/vi/')).body, /Kanagawa \(神奈川県\)/);
  const ja = (await get('/ja/')).body;
  assert.ok(ja.includes('<p class="place">神奈川県</p>'));
}));

test('stale data renders normally', () => withApp(one({ jobs: async () => ({ items: JOBS, stale: true, unavailable: false }) }), async (get) => {
  const r = await get('/vi/');
  assert.deepEqual(mas(r.body), ['J1', 'J2', 'J3']);
  assert.ok(!r.body.includes('unavailable'));
}));

test('unknown lang segment → 404; /{lang} without trailing slash → 301 to /{lang}/', () => withApp(one(), async (get) => {
  assert.equal((await get('/xx/')).status, 404);
  assert.equal((await get('/xx/tokutei')).status, 404);
  const r = await get('/en?q=a');
  assert.equal(r.status, 301);
  assert.equal(r.location, '/en/?q=a');
}));

test('tokutei and privacy pages exist in all five languages', () => withApp(one(), async (get) => {
  for (const l of ['vi', 'id', 'my', 'en', 'ja']) {
    for (const p of ['tokutei', 'privacy']) {
      const r = await get(`/${l}/${p}`);
      assert.equal(r.status, 200, `${l}/${p}`);
      assert.match(r.body, new RegExp(`<html lang="${l}">`));
      assert.match(r.body, /<h1>/);
    }
  }
  assert.match((await get('/vi/privacy')).body, /BẢN NHÁP — chờ pháp lý duyệt/);
}));
