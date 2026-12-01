import { routes } from '../routes.js';
import { send, notFound } from '../http.js';
import { t } from '../i18n/index.js';
import { esc } from '../html.js';
import { careerLayout } from '../views/career-layout.js';
import { careerJobs, filterJobs } from '../views/career-jobs.js';
import { careerJob } from '../views/career-job.js';
import { careerStatic } from '../views/career-static.js';
import tokutei from '../content/tokutei.index.js';
import privacy from '../content/privacy.index.js';

const L = '(?<lang>vi|id|my|en|ja)';
const path = (req) => new URL(req.url, 'http://x').pathname;

routes.career.push(
  ['GET', new RegExp(`^/${L}$`), (req, res, { lang }) => {
    res.writeHead(301, { Location: `/${lang}/${new URL(req.url, 'http://x').search}` });
    res.end();
  }],
  ['GET', new RegExp(`^/${L}/$`), async (req, res, { lang }, ctx) => {
    const query = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
    const { items, unavailable } = await ctx.one.jobs(lang);
    send(res, 200, careerJobs({ lang, path: path(req), all: items, shown: filterJobs(items, query), unavailable, query }));
  }],
  ['GET', new RegExp(`^/${L}/jobs/(?<ma>[^/]+)$`), async (req, res, { lang, ma }, ctx) => {
    try { ma = decodeURIComponent(ma); } catch { return notFound(res, 'career', lang); }
    const { items, unavailable } = await ctx.one.jobs(lang);
    const job = items.find((j) => j.ma === ma);
    if (!job && unavailable) {
      const body = `<main id="main" class="prose"><p class="notice unavailable" role="status">${esc(t(lang, 'jobs.unavailable'))}</p></main>`;
      return send(res, 503, careerLayout({ lang, path: path(req), title: `${t(lang, 'jobs.title')} | ALTIMA CAREER`, body }), { 'Retry-After': '60', 'Cache-Control': 'no-store' });
    }
    if (!job) return notFound(res, 'career', lang);
    send(res, 200, careerJob({ lang, path: path(req), job }));
  }],
  ['GET', new RegExp(`^/${L}/tokutei$`), (req, res, { lang }) => send(res, 200, careerStatic({ lang, path: path(req), c: tokutei[lang], cta: true }))],
  ['GET', new RegExp(`^/${L}/privacy$`), (req, res, { lang }) => send(res, 200, careerStatic({ lang, path: path(req), c: privacy[lang] }))],
);
