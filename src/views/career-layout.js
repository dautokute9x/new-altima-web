import { esc, page } from '../html.js';
import { LANGS, t } from '../i18n/index.js';
import { careerUrl, corpUrl } from '../urls.js';

const NAMES = { vi: 'Tiếng Việt', id: 'Bahasa Indonesia', my: 'မြန်မာ', en: 'English', ja: '日本語' };

// path is the current request path, e.g. /vi/apply/J1; body is trusted HTML.
export function careerLayout({ lang, path, title, description, body, canonical, alternates }) {
  const rest = path.replace(/^\/(?:vi|id|my|en|ja)(?=\/|$)/, '') || '/';
  const here = (p) => path === p || path.startsWith(p + '/');
  const menu = [
    ['nav.search', `/${lang}/`, path === `/${lang}/` || path === `/${lang}` || here(`/${lang}/jobs`)],
    ['nav.apply', `/${lang}/apply`, here(`/${lang}/apply`)],
    ['nav.tokutei', `/${lang}/tokutei`, here(`/${lang}/tokutei`)],
  ].map(([k, href, on]) => `<a href="${esc(careerUrl(href))}"${on ? ' aria-current="page"' : ''}>${esc(t(lang, k))}</a>`);
  menu.push(`<a href="${esc(corpUrl('/contact'))}">${esc(t(lang, 'nav.contact'))}</a>`);
  const langs = LANGS.map((l) => `<a href="${esc(careerUrl(`/${l}${rest}`))}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${esc(NAMES[l])}</a>`).join('');
  const html = `<a class="skip" href="#main">${esc(t(lang, 'a11y.skip'))}</a>
<header class="site-header"><div class="wrap head">
<a class="logo" href="${esc(careerUrl(`/${lang}/`))}">ALTIMA <span>CAREER</span></a>
<nav class="menu" aria-label="${esc(t(lang, 'a11y.menu'))}">${menu.join('')}</nav>
<nav class="langs" aria-label="${esc(t(lang, 'a11y.lang'))}"><details class="fold"><summary>${esc(NAMES[lang])}</summary><div>${langs}</div></details></nav>
</div></header>
${body}
<footer class="site-footer"><div class="wrap foot">
<div><div class="logo">ALTIMA <span>CAREER</span></div><p>${esc(t(lang, 'footer.tagline'))}</p></div>
<ul>
<li><a href="${esc(corpUrl('/privacy'))}">${esc(t(lang, 'footer.privacy'))}</a></li>
<li><a href="${esc(corpUrl('/'))}">${esc(t(lang, 'footer.company'))}</a></li>
</ul>
<p class="copy">${esc(t(lang, 'footer.copy'))}</p>
</div></footer>`;
  return page({
    site: 'career', lang, title, description,
    canonical: canonical ?? careerUrl(path),
    alternates: alternates ?? [...LANGS.map((l) => ({ hreflang: l, href: careerUrl(`/${l}${rest}`) })), { hreflang: 'x-default', href: careerUrl(`/vi${rest}`) }],
    body: html,
  });
}
