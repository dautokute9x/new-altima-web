import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANGS, DICTS, t } from '../src/i18n/index.js';

test('all five CAREER dictionaries have identical keys and no empty values', () => {
  assert.deepEqual(LANGS, ['vi', 'id', 'my', 'en', 'ja']);
  const keys = Object.keys(DICTS.vi).sort();
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(DICTS[l]).sort(), keys, l);
    for (const [k, v] of Object.entries(DICTS[l])) assert.ok(typeof v === 'string' && v.trim(), `${l}.${k}`);
  }
});

test('non-vi/ja dictionaries carry the REVIEW header line', () => {
  for (const l of ['id', 'my', 'en', 'ja']) {
    const first = readFileSync(new URL(`../src/i18n/${l}.js`, import.meta.url), 'utf8').split('\n')[0];
    assert.equal(first, '// REVIEW: bản dịch máy — nhân viên bản xứ đọc soát trước khi ra mắt', l);
  }
});

test('t(): vars, vi fallback, throws on unknown key in tests', () => {
  assert.equal(t('en', 'nav.search'), 'Find jobs');
  DICTS.vi['x.vars'] = 'Hi {name} {other}';
  assert.equal(t('en', 'x.vars', { name: 'A' }), 'Hi A {other}');
  delete DICTS.vi['x.vars'];
  assert.throws(() => t('vi', 'no.such.key'), /missing i18n key/);
  const saved = process.env.NODE_TEST_CONTEXT;
  delete process.env.NODE_TEST_CONTEXT;
  assert.equal(t('vi', 'no.such.key'), 'no.such.key');
  if (saved) process.env.NODE_TEST_CONTEXT = saved;
});
