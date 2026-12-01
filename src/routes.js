import { send } from './http.js';

const LANGS = ['vi', 'id', 'my', 'en', 'ja'];

export function pickLang(header = '') {
  let best = 'vi', bestQ = 0;
  for (const part of header.split(',')) {
    const [tagRaw, ...params] = part.split(';');
    const tag = tagRaw.trim().toLowerCase().split('-')[0];
    const qp = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    const q = qp ? Number(qp.slice(2)) : 1;
    if (LANGS.includes(tag) && q > bestQ) { best = tag; bestQ = q; } // strict > keeps first on ties; q<=0 never wins
  }
  return best;
}

// Page modules push [method, pattern(RegExp|string), handler(req, res, params, ctx)] once, at import time.
export const routes = {
  corp: [['GET', '/', (req, res) => send(res, 200, '<!doctype html><html lang="ja"><meta charset="utf-8"><title>ALTIMA</title>')]],
  career: [['GET', '/', (req, res) => { res.writeHead(302, { Location: `/${pickLang(req.headers['accept-language'])}/` }); res.end(); }]],
};
