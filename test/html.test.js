import test from 'node:test';
import assert from 'node:assert/strict';
import { esc, attrs, page } from '../src/html.js';
import { configureUrls, careerUrl, corpUrl } from '../src/urls.js';
import { careerLayout } from '../src/views/career-layout.js';
import { corpLayout } from '../src/views/corp-layout.js';

test('esc escapes all five characters and handles null', () => {
  assert.equal(esc(`<a href="x" onclick='y'>&</a>`), '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  assert.equal(esc(null), '');
  assert.equal(esc(undefined), '');
  assert.equal(esc(0), '0');
});

test('attrs escapes values and drops false/null', () => {
  assert.equal(attrs({ href: 'a"b', hidden: true, rel: null, x: false }), ' href="a&quot;b" hidden');
});

test('page() sets html lang, title, canonical and hreflang alternates incl. x-default=vi', () => {
  const html = page({ site: 'career', lang: 'id', title: 'A <b>', canonical: 'https://c/id/', alternates: [{ hreflang: 'vi', href: 'https://c/vi/' }, { hreflang: 'x-default', href: 'https://c/vi/' }], body: '<p>x</p>' });
  assert.match(html, /<html lang="id">/);
  assert.match(html, /<title>A &lt;b&gt;<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/c\/id\/">/);
  assert.match(html, /hreflang="x-default" href="https:\/\/c\/vi\/"/);
  assert.doesNotMatch(html, /<script/);
});

test('careerLayout: menu, 5 hreflang + x-default, language links keep the rest of the path', () => {
  configureUrls({ corpBase: 'https://altima-co.com', careerBase: 'https://career.altima-co.com' });
  const html = careerLayout({ lang: 'en', path: '/en/apply/J1', title: 'T', body: '<main id="main">B</main>' });
  assert.match(html, /<html lang="en">/);
  for (const l of ['vi', 'id', 'my', 'en', 'ja', 'x-default']) assert.match(html, new RegExp(`hreflang="${l}"`));
  assert.match(html, /hreflang="x-default" href="https:\/\/career\.altima-co\.com\/vi\/apply\/J1"/);
  assert.match(html, /href="https:\/\/career\.altima-co\.com\/ja\/apply\/J1"/);
  assert.match(html, /href="https:\/\/altima-co\.com\/contact"/);
  assert.match(html, /href="https:\/\/career\.altima-co\.com\/en\/tokutei"/);
  assert.match(html, /rel="canonical" href="https:\/\/career\.altima-co\.com\/en\/apply\/J1"/);
});

test('corpLayout: ja, two offices and three licences', () => {
  configureUrls({ corpBase: '', careerBase: '/career' });
  const html = corpLayout({ path: '/', title: 'ALTIMA', body: '<main id="main">B</main>' });
  assert.match(html, /<html lang="ja">/);
  for (const s of ['03-6712-7910', '06-4560-6161', '13-ユ-310858', '19登-001097', '派13-316361', '〒107-0052', '〒530-0001']) assert.ok(html.includes(s), s);
  assert.equal(careerUrl('/vi/'), '/career/vi/');
  assert.equal(corpUrl('/x'), '/x');
});
