import vi from './vi.js';
import id from './id.js';
import my from './my.js';
import en from './en.js';
import ja from './ja.js';

export const LANGS = ['vi', 'id', 'my', 'en', 'ja'];
export const DICTS = { vi, id, my, en, ja };

// Returns plain text (not HTML): callers must esc() it.
// Missing key: throws under `node --test` (NODE_TEST_CONTEXT), returns the key in production.
export function t(lang, key, vars = {}) {
  const s = DICTS[lang]?.[key] ?? vi[key];
  if (s === undefined) {
    if (process.env.NODE_TEST_CONTEXT) throw new Error(`missing i18n key: ${key}`);
    return key;
  }
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}
