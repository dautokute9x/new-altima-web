import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECURITY_HEADERS, isPathInside, send, notFound } from './http.js';
import { routes } from './routes.js';
import { configureUrls } from './urls.js';
import './career/pages.js'; // page modules push into routes at import time

const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const TYPES = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2' };
function match(table, method, pathname) {
  for (const [m, pattern, handler] of table) {
    if (m !== method && !(m === 'GET' && method === 'HEAD')) continue;
    if (typeof pattern === 'string') { if (pattern === pathname) return [handler, {}]; continue; }
    const hit = pathname.match(pattern);
    if (hit) return [handler, hit.groups ?? {}];
  }
  return null;
}

async function serveStatic(site, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return false; }
  if (rel.split('/').some((seg) => seg.startsWith('.'))) return false;
  for (const root of [path.join(PUBLIC, site), PUBLIC]) {
    const target = path.join(root, rel);
    if (!isPathInside(root, target)) continue;
    try {
      if (!(await stat(target)).isFile()) continue;
      const body = await readFile(target);
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(target)] ?? 'application/octet-stream', 'Cache-Control': 'public, max-age=3600' });
      res.end(body);
      return true;
    } catch { /* try next root */ }
  }
  return false;
}

export function createApp({ one, corpHost = 'altima-co.com', careerHost = 'career.altima-co.com', trustProxy = false, now = () => new Date(), urls } = {}) {
  configureUrls(urls ?? { corpBase: `https://${corpHost}`, careerBase: `https://${careerHost}` });
  const ctx = { one, trustProxy, now };
  return http.createServer(async (req, res) => {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
    try {
      const host = (req.headers.host ?? '').split(':')[0].toLowerCase();
      let url;
      try { url = new URL(req.url, 'http://x'); } catch { return send(res, 400, '<!doctype html><meta charset="utf-8"><title>400</title>'); }
      if (host === `www.${corpHost}`) {
        res.writeHead(301, { Location: `https://${corpHost}${url.pathname}${url.search}` });
        return res.end();
      }
      const site = host === corpHost ? 'corp' : host === careerHost ? 'career' : null;
      if (!site) return notFound(res, 'corp', 'ja');
      const hit = match(routes[site], req.method, url.pathname);
      if (hit) return await hit[0](req, res, hit[1], ctx);
      if ((req.method === 'GET' || req.method === 'HEAD') && await serveStatic(site, res, url.pathname)) return;
      notFound(res, site, site === 'corp' ? 'ja' : url.pathname.split('/')[1]);
    } catch (err) {
      console.error(err);
      if (!res.headersSent) send(res, 500, '<!doctype html><meta charset="utf-8"><title>500</title>');
      else res.end();
    }
  });
}
