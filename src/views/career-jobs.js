import { esc } from '../html.js';
import { t } from '../i18n/index.js';
import { careerUrl } from '../urls.js';
import { REGION_KEYS, regionOf, placeName } from '../regions.js';
import { careerLayout } from './career-layout.js';

// Lower-case, strip Latin diacritics (đ too) so "dieu duong" finds "Điều dưỡng".
export const norm = (s = '') => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();
export const jlptNum = (label = '') => Number(String(label).match(/N([1-5])/i)?.[1]) || 0; // 0 = no requirement

export function filterJobs(items, { q = '', linh_vuc = '', vung = '', nhan = '', jlpt = '', ktx = '' }) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  const maxLevel = jlptNum(jlpt); // job requirement must be this level or easier (higher N number)
  return items.filter((j) => {
    const text = norm(`${j.tieu_de ?? ''} ${j.mo_ta ?? ''} ${j.linh_vuc ?? ''}`);
    return words.every((w) => text.includes(w))
      && (!linh_vuc || j.linh_vuc === linh_vuc)
      && (!vung || regionOf(j.tinh_thanh) === vung)
      && (!nhan || j.nhan_ung_vien === 'ca_hai' || j.nhan_ung_vien === nhan)
      && (!maxLevel || !jlptNum(j.tieng_nhat) || jlptNum(j.tieng_nhat) >= maxLevel)
      && (ktx !== '1' || j.ky_tuc_xa);
  });
}

const where = (lang, v) => (['trong_nhat', 'ngoai_nhat', 'ca_hai'].includes(v) ? t(lang, `jobs.where.${v}`) : '');

function card(lang, j) {
  const data = `data-ma="${esc(j.ma)}" data-linh-vuc="${esc(norm(j.linh_vuc ?? ''))}" data-vung="${esc(regionOf(j.tinh_thanh))}" data-nhan="${esc(j.nhan_ung_vien ?? '')}" data-jlpt="${jlptNum(j.tieng_nhat) || ''}" data-ktx="${j.ky_tuc_xa ? 1 : 0}" data-text="${esc(norm(`${j.tieu_de ?? ''} ${j.mo_ta ?? ''} ${j.linh_vuc ?? ''}`))}"`;
  const fact = (k, v) => `<div><dt>${esc(t(lang, k))}</dt><dd>${esc(v || '-')}</dd></div>`;
  return `<article class="job" ${data}>
<div class="tags"><span class="tag">${esc(j.linh_vuc)}</span>${j.tu_cach ? `<span class="tag warm">${esc(j.tu_cach)}</span>` : ''}${j.ky_tuc_xa ? `<span class="tag">${esc(t(lang, 'jobs.ktx'))}</span>` : ''}</div>
<h3><a href="${esc(careerUrl(`/${lang}/jobs/${encodeURIComponent(j.ma)}`))}">${esc(j.tieu_de)}</a></h3>
<p class="place">${esc(placeName(lang, j.tinh_thanh))}</p>
<dl class="facts">${fact('jobs.salary', j.luong)}${fact('jobs.jlpt', j.tieng_nhat)}${fact('jobs.cand', where(lang, j.nhan_ung_vien))}</dl>
<div class="actions"><a class="btn btn-primary" href="${esc(careerUrl(`/${lang}/apply/${encodeURIComponent(j.ma)}`))}">${esc(t(lang, 'jobs.apply'))}</a><a class="btn btn-line" href="${esc(careerUrl(`/${lang}/jobs/${encodeURIComponent(j.ma)}`))}">${esc(t(lang, 'jobs.detail'))}</a></div>
</article>`;
}

export function careerJobs({ lang, path, all, shown, unavailable, query }) {
  const T = (k, v) => esc(t(lang, k, v));
  const opt = (value, label, cur) => `<option value="${esc(value)}"${value === cur ? ' selected' : ''}>${esc(label)}</option>`;
  const fields = [...new Set(all.map((j) => j.linh_vuc).filter(Boolean))].sort();
  const active = !!(query.nhan || query.jlpt || query.ktx);
  const radio = (name, value, label) => `<label class="check"><input type="radio" name="${name}" value="${esc(value)}"${(query[name] ?? '') === value ? ' checked' : ''}> ${esc(label)}</label>`;
  const main = unavailable
    ? `<p class="notice unavailable" role="status">${T('jobs.unavailable')}</p>`
    : `${shown.length ? shown.map((j) => card(lang, j)).join('\n') : `<p class="notice empty">${T('jobs.empty')}</p>`}`;
  const body = `<form method="get" action="${esc(careerUrl(`/${lang}/`))}">
<section class="hero"><div class="wrap">
<h1>${T('jobs.title')}</h1>
<p>${T('footer.tagline')}</p>
<div class="searchbar">
<label class="field grow">${T('jobs.q')}<input type="search" name="q" value="${esc(query.q ?? '')}" placeholder="${T('jobs.q.ph')}"></label>
<label class="field">${T('jobs.field')}<select name="linh_vuc">${opt('', t(lang, 'jobs.all'), query.linh_vuc ?? '')}${fields.map((f) => opt(f, f, query.linh_vuc)).join('')}</select></label>
<label class="field">${T('jobs.region')}<select name="vung">${opt('', t(lang, 'jobs.all.region'), query.vung ?? '')}${REGION_KEYS.map((k) => opt(k, t(lang, `region.${k}`), query.vung)).join('')}</select></label>
<button class="btn btn-gold" type="submit">${T('jobs.search')}</button>
</div></div></section>
<main id="main" class="wrap layout">
<aside class="filters"><details class="fold"${active ? ' open' : ''}>
<summary>${T('jobs.filter')}</summary>
<fieldset><legend>${T('jobs.where')}</legend>${radio('nhan', '', t(lang, 'jobs.all'))}${radio('nhan', 'trong_nhat', t(lang, 'jobs.where.trong_nhat'))}${radio('nhan', 'ngoai_nhat', t(lang, 'jobs.where.ngoai_nhat'))}</fieldset>
<fieldset><legend>${T('jobs.jlpt')}</legend>${radio('jlpt', '', t(lang, 'jobs.all'))}${['N4', 'N3', 'N2'].map((n) => radio('jlpt', n, n)).join('')}</fieldset>
<fieldset><legend>${T('jobs.cond')}</legend><label class="check"><input type="checkbox" name="ktx" value="1"${query.ktx === '1' ? ' checked' : ''}> ${T('jobs.ktx')}</label></fieldset>
<button class="btn btn-primary" type="submit">${T('jobs.filter')}</button>
</details></aside>
<div class="results">
${unavailable ? '' : `<div class="results-head"><p>${T('jobs.count', { n: `${shown.length}` }).replace(/\b\d+\b/, '<strong>$&</strong>')}</p></div>`}
${main}
<div class="notice cv"><div><b>${T('jobs.cv.title')}</b><span>${T('jobs.cv.text')}</span></div><a class="btn btn-dark" href="${esc(careerUrl(`/${lang}/apply`))}">${T('jobs.cv.btn')}</a></div>
</div>
</main>
</form>`;
  return careerLayout({ lang, path, title: `${t(lang, 'jobs.title')} | ALTIMA CAREER`, description: t(lang, 'footer.tagline'), body });
}
