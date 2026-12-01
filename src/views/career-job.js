import { esc } from '../html.js';
import { t } from '../i18n/index.js';
import { placeName } from '../regions.js';
import { careerUrl } from '../urls.js';
import { careerLayout } from './career-layout.js';

export function careerJob({ lang, path, job: j }) {
  const T = (k) => esc(t(lang, k));
  const ma = encodeURIComponent(j.ma);
  const jaUrl = careerUrl(`/ja/jobs/${ma}`);
  const translate = ['id', 'my', 'en'].includes(lang)
    ? `<a class="btn btn-line" href="${esc(`https://translate.google.com/translate?sl=ja&tl=${lang}&u=${encodeURIComponent(jaUrl)}`)}" target="_blank" rel="noopener">${T('job.translate')}</a>`
    : '';
  const fact = (k, v) => `<div><dt>${T(k)}</dt><dd>${esc(v || '-')}</dd></div>`;
  const desc = String(j.mo_ta ?? '').split(/\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('');
  const body = `<main id="main" class="wrap jobdetail">
<p class="back"><a href="${esc(careerUrl(`/${lang}/`))}">${T('job.back')}</a></p>
<article class="job">
<div class="tags"><span class="tag">${esc(j.linh_vuc)}</span>${j.tu_cach ? `<span class="tag warm">${esc(j.tu_cach)}</span>` : ''}${j.ky_tuc_xa ? `<span class="tag">${T('jobs.ktx')}</span>` : ''}</div>
<h1>${esc(j.tieu_de)}</h1>
<dl class="facts">${fact('job.place', placeName(lang, j.tinh_thanh))}${fact('jobs.salary', j.luong)}${fact('jobs.jlpt', j.tieng_nhat)}</dl>
<h2>${T('job.desc')}</h2>
<div class="desc">${desc}</div>
<div class="actions"><a class="btn btn-primary" href="${esc(careerUrl(`/${lang}/apply/${ma}`))}">${T('jobs.apply')}</a>${translate}</div>
${translate ? `<p class="hint">${T('job.translate.note')}</p>` : ''}
</article>
</main>`;
  return careerLayout({
    lang, path, title: `${j.tieu_de} | ALTIMA CAREER`, description: String(j.mo_ta ?? '').slice(0, 160), body,
    canonical: ['id', 'my', 'en'].includes(lang) ? jaUrl : undefined,
  });
}
