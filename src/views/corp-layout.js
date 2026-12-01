import { esc, page } from '../html.js';
import { corpUrl, careerUrl } from '../urls.js';

// Japanese only. Section paths are placeholders owned by Task 6 (pages).
const NAV = [['企業の方へ', '/services'], ['支援の現場', '/field'], ['導入事例', '/cases'], ['ニュース', '/news'], ['会社概要', '/company']];

export function corpLayout({ path, title, description, body, canonical }) {
  const html = `<a class="skip" href="#main">本文へスキップ</a>
<header class="site-header"><div class="wrap head">
<a class="logo" href="${esc(corpUrl('/'))}">ALTIMA</a>
<nav class="menu" aria-label="メインメニュー">${NAV.map(([l, p]) => `<a href="${esc(corpUrl(p))}"${path === p || path.startsWith(p + '/') ? ' aria-current="page"' : ''}>${esc(l)}</a>`).join('')}</nav>
<a class="btn btn-gold" href="${esc(corpUrl('/contact'))}">相談・資料請求</a>
</div></header>
${body}
<footer class="site-footer"><div class="wrap foot">
<div><div class="logo">ALTIMA</div>有料職業紹介 13-ユ-310858<br>登録支援機関 19登-001097<br>労働者派遣事業 派13-316361</div>
<div>東京本社<br>〒107-0052 東京都港区赤坂4-9-19 赤坂TOタマビル2階<br>TEL <a href="tel:0367127910">03-6712-7910</a></div>
<div>大阪支社<br>〒530-0001 大阪市北区梅田1-12-12 東京建物梅田ビル12階<br>TEL <a href="tel:0645606161">06-4560-6161</a></div>
<div><a href="${esc(careerUrl('/vi/'))}">ALTIMA CAREER</a><br><a href="${esc(corpUrl('/privacy'))}">プライバシーポリシー</a></div>
</div></footer>`;
  return page({ site: 'corp', lang: 'ja', title, description, canonical: canonical ?? corpUrl(path), body: html });
}
