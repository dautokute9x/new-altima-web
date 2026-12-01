import path from 'node:path';

export const CSP = "default-src 'self'; img-src 'self' https:; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; form-action 'self'; frame-ancestors 'none'";
export const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

export function isPathInside(directory, target, pathApi = path) {
  const within = pathApi.relative(directory, target);
  return within !== '' && within !== '..' && !within.startsWith('..' + pathApi.sep) && !pathApi.isAbsolute(within);
}

export function send(res, status, html, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', ...headers });
  res.end(html);
}

// Task 8 may swap in styled/localized pages; plain text-free minimal body for now.
export function notFound(res, site, lang = 'ja') {
  send(res, 404, `<!doctype html><html lang="${lang === 'vi' || lang === 'id' || lang === 'my' || lang === 'en' || lang === 'ja' ? lang : 'ja'}"><meta charset="utf-8"><title>404</title><h1>404</h1>`);
}

export function clientIp(req, trustProxy) {
  const xff = trustProxy && req.headers['x-forwarded-for'];
  if (xff) return String(xff).split(',').at(-1).trim();
  return req.socket.remoteAddress;
}
