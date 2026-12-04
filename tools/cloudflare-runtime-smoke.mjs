#!/usr/bin/env node
/** Exercise workerd/Workers Assets over real loopback HTTP. No production requests. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import config from '../vercel.json' with { type: 'json' };
const base = process.env.CF_SMOKE_URL || 'http://127.0.0.1:18787';
const cases = [
  ['/', 200], ['/contact', 200], ['/contact.html', 307], ['/contact/', 307],
  ['/not-a-page-for-migration-test', 404], ['/site.json', 404], ['/README.md', 404],
  ['/.env.local', 404], ['/api/contact.mjs', 405], ['/.well-known/security.txt', 200],
  ['/assets/styles.css', 200], ['/assets/contact-form.js', 200], ['/assets/icon-192.png', 200],
  ...config.redirects.map(route => [route.source.replace('(.*)', 'nested/path'), 307]),
];
for (const [path, expected] of cases) {
  const response = await fetch(base + path, { redirect: 'manual' });
  assert.equal(response.status, expected, path);
  for (const { key, value } of config.headers[0].headers) assert.equal(response.headers.get(key), value, `${path}: ${key}`);
  if (path.startsWith('/assets/')) {
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), await readFile(new URL('../' + path.slice(1), import.meta.url)), path);
    assert.equal(response.headers.get('cache-control'), /\.(css|js)$/.test(path) ? 'public, max-age=0, must-revalidate' : 'public, max-age=31536000, immutable');
  } else if (expected === 404) assert.equal(await response.text(), await readFile(new URL('../404.html', import.meta.url), 'utf8'), path);
  if (expected === 307) assert.equal(new URL(response.headers.get('location'), base).pathname, path.startsWith('/contact') ? '/contact' : '/work');
  console.log(`${path} ${response.status} PASS`);
}
for (const [origin, expected] of [['https://evil.test', 403], ['https://seros.dev', 503]]) {
  const response = await fetch(base + '/api/contact.mjs', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: '{}' });
  assert.equal(response.status, expected);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  console.log(`contact POST ${expected} PASS`);
}
console.log(`PASS: ${cases.length + 2} runtime checks (no production delivery attempted)`);
