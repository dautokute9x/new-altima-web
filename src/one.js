// ALTIMA ONE public API client: per-key TTL cache, in-flight de-dup, stale fallback.
export function createOne({ baseUrl, apiKey, ttlMs = 60_000, staleMs = 86_400_000, fetchImpl = fetch, now = Date.now }) {
  const cache = new Map(); // key -> { items, at }
  const inflight = new Map(); // key -> Promise<items>
  const call = (path, init, timeout) =>
    fetchImpl(String(baseUrl).replace(/\/+$/, '') + path, {
      ...init,
      headers: { ...init?.headers, authorization: `Bearer ${apiKey}`, accept: 'application/json' },
      signal: AbortSignal.timeout(timeout),
    });

  async function fetchItems(path) {
    const r = await call(path, {}, 8000);
    const body = await r.json();
    if (!r.ok || !body?.ok || !Array.isArray(body.value)) throw new Error('upstream');
    return body.value;
  }

  async function list(key, path) {
    const hit = cache.get(key);
    if (hit && now() - hit.at < ttlMs) return { items: hit.items, stale: false, unavailable: false };
    if (!inflight.has(key)) {
      inflight.set(key, fetchItems(path).then(
        (items) => { cache.set(key, { items, at: now() }); return true; },
        () => false,
      ).finally(() => inflight.delete(key)));
    }
    if (await inflight.get(key)) return { items: cache.get(key).items, stale: false, unavailable: false };
    const old = cache.get(key);
    if (old && now() - old.at < staleMs) return { items: old.items, stale: true, unavailable: false };
    return { items: [], stale: false, unavailable: true };
  }

  return {
    jobs: (lang) => list(`jobs:${lang}`, `/api/public/jobs?lang=${encodeURIComponent(lang)}`),
    news: () => list('news', '/api/public/news'),
    async submit(payload) {
      try {
        const r = await call('/api/public/submissions', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
        }, 30_000);
        const body = await r.json().catch(() => null);
        if (r.ok && body?.ok) return { ok: true, ma: body.value?.ma, duplicate: !!body.value?.duplicate };
        if (r.status === 429) return { ok: false, status: 429 };
        if (r.status === 400 && typeof body?.error === 'string' && body.error.startsWith('VALIDATION|')) {
          try {
            const { field, code } = JSON.parse(body.error.slice(11));
            return { ok: false, field, code, status: 400 };
          } catch { /* fall through */ }
        }
        return { ok: false, status: r.status === 400 ? 400 : 503 };
      } catch {
        return { ok: false, status: 503 };
      }
    },
  };
}
