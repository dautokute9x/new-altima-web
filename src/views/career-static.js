import { esc } from '../html.js';
import { t } from '../i18n/index.js';
import { careerUrl } from '../urls.js';
import { careerLayout } from './career-layout.js';

// c = content module: { title, lead, draft?, sections: [[heading, [paragraphs], [bullets]?]] }
export function careerStatic({ lang, path, c, cta }) {
  const body = `<main id="main" class="prose">
<h1>${esc(c.title)}</h1>
${c.draft ? `<p class="draft">${esc(c.draft)}</p>` : ''}
<p class="lead">${esc(c.lead)}</p>
${c.sections.map(([h, ps, ul]) => `<h2>${esc(h)}</h2>${ps.map((p) => `<p>${esc(p)}</p>`).join('')}${ul ? `<ul>${ul.map((li) => `<li>${esc(li)}</li>`).join('')}</ul>` : ''}`).join('\n')}
${cta ? `<p><a class="btn btn-primary" href="${esc(careerUrl(`/${lang}/`))}">${esc(t(lang, 'static.cta'))}</a></p>` : ''}
</main>`;
  return careerLayout({ lang, path, title: `${c.title} | ALTIMA CAREER`, description: c.lead, body });
}
