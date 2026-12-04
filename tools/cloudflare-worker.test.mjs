import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloudflare-worker.mjs';
import config from '../vercel.json' with { type: 'json' };
import { readFile, lstat, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

test('canonical aliases preserve paths and CRM points at the replacement console', async () => {
  for (const host of ['www.seros.dev', 'dashboard.seros.dev']) {
    const response = await worker.fetch(new Request(`https://${host}/pricing?a=1`), {});
    assert.equal(response.status, 308);
    assert.equal(response.headers.get('location'), 'https://seros.dev/pricing?a=1');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
  }
  const response = await worker.fetch(new Request('https://crm.seros.dev/old?token=private'), {});
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), 'https://os.seros.dev/clients');
});

const staticEnv = { ASSETS: { fetch: async request => new Response(new URL(request.url).pathname === '/absent' ? 'not found' : 'asset', { status: new URL(request.url).pathname === '/absent' ? 404 : 200 }) } };

test('static and error responses preserve every global security header and asset caching rule', async () => {
  for (const path of ['/', '/contact', '/absent', '/assets/styles.css', '/assets/contact-form.js', '/assets/icon-192.png']) {
    const response = await worker.fetch(new Request(`https://seros.dev${path}`), staticEnv);
    assert.equal(response.status, path === '/absent' ? 404 : 200);
    for (const { key, value } of config.headers[0].headers) assert.equal(response.headers.get(key), value, `${path}: ${key}`);
    if (path.startsWith('/assets/')) assert.equal(response.headers.get('cache-control'), /\.(css|js)$/.test(path) ? 'public, max-age=0, must-revalidate' : 'public, max-age=31536000, immutable');
  }
});

test('all existing legacy redirects run before assets and preserve query strings', async () => {
  for (const route of config.redirects) {
    const path = route.source.replace('(.*)', 'nested/path');
    const response = await worker.fetch(new Request(`https://seros.dev${path}?a=1`), staticEnv);
    assert.equal(response.status, 307, path);
    assert.equal(new URL(response.headers.get('location'), 'https://seros.dev').pathname, '/work');
    assert.equal(new URL(response.headers.get('location'), 'https://seros.dev').search, '?a=1');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
  }
});

test('asset build is repeatable, uses current tracked sources and excludes private paths', async () => {
  for (let run = 0; run < 2; run++) execFileSync(process.execPath, ['tools/build-cloudflare-staging.mjs'], { cwd: new URL('../', import.meta.url) });
  const root = new URL('../dist-cloudflare/', import.meta.url);
  const actual = [];
  async function walk(dir, prefix = '') {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const name = prefix + entry.name;
      assert.equal((await lstat(new URL(name, root))).isSymbolicLink(), false);
      if (entry.isDirectory()) await walk(new URL(name + '/', root), name + '/');
      else actual.push(name);
    }
  }
  await walk(root);
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: new URL('../', import.meta.url), encoding: 'utf8' }).split('\0').filter(Boolean);
  const expected = tracked.filter(name => /^[^/]+\.html$/.test(name) || name.startsWith('assets/') || ['favicon.ico', 'manifest.json', 'robots.txt', 'sitemap.xml', '.well-known/security.txt'].includes(name));
  assert.deepEqual(actual.sort(), expected.sort());
  for (const name of actual) assert.deepEqual(await readFile(new URL(name, root)), await readFile(new URL('../' + name, import.meta.url)), name);
});

test('actual API rejects wrong method and foreign Origin before forwarding', async () => {
  for (const apiPath of ['/api/contact', '/api/contact.mjs']) {
    assert.equal((await worker.fetch(new Request(`https://seros.dev${apiPath}`), staticEnv)).status, 405);
    const response = await worker.fetch(new Request(`https://seros.dev${apiPath}`, { method: 'POST', headers: { origin: 'https://evil.test' }, body: '{}' }), staticEnv);
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
});

test('actual form endpoint fails closed without secret rather than serving assets', async () => {
  const env = { ASSETS: { fetch: async () => new Response('asset', { status: 200 }) } };
  const r = await worker.fetch(new Request('https://seros.dev/api/contact.mjs', {
    method: 'POST', headers: { origin: 'https://seros.dev', 'content-type': 'application/json' }, body: '{}',
  }), env);
  assert.equal(r.status, 503);
  assert.match((await r.json()).error, /not available/);
});

test('Worker never confirms an invalid upstream receipt, redirect or oversized upstream body', async () => {
  const original = globalThis.fetch;
  try {
    for (const response of [Response.json({ ok: true, id: 'wrong' }), new Response('login', { status: 302 }), new Response('x'.repeat(3000)), Response.json({ ok: false })]) {
      globalThis.fetch = async () => response;
      const result = await worker.fetch(post(), { SEROS_WEBSITE_INGEST_SECRET: 's'.repeat(48) });
      assert.equal(result.status, 503);
      assert.match((await result.json()).error, /could not confirm receipt/);
    }
  } finally { globalThis.fetch = original; }
});

test('Workers transport uses manual redirects and rejects a redirect receipt', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    assert.equal(options.redirect, 'manual', 'workerd does not support redirect:error');
    return new Response(null, { status: 302, headers: { location: 'https://example.test/login' } });
  };
  try {
    const response = await worker.fetch(post(), { SEROS_WEBSITE_INGEST_SECRET: 's'.repeat(48) });
    assert.equal(response.status, 503);
  } finally { globalThis.fetch = original; }
});

test('Worker rejects malformed and oversized input without contacting upstream', async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error('must not forward'); };
  try {
    const env = { SEROS_WEBSITE_INGEST_SECRET: 's'.repeat(48) };
    assert.equal((await worker.fetch(post({}, { ...enquiry, email: 'bad' }), env)).status, 400);
    assert.equal((await worker.fetch(post({}, { ...enquiry, message: 'x'.repeat(25000) }), env)).status, 413);
    assert.equal((await worker.fetch(post({ 'sec-fetch-site': 'cross-site' }), env)).status, 403);
    assert.equal(calls, 0);
  } finally { globalThis.fetch = original; }
});

const enquiry = { id: 'f519910f-bbd0-4931-aad9-203b0c3e6d98', name: 'Test Person', business: 'Test Studio', email: 'test@example.test', message: 'An integration test enquiry.', website: '' };
const post = (headers = {}, body = enquiry) => new Request('https://seros.dev/api/contact.mjs', { method: 'POST', headers: { origin: 'https://seros.dev', 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

test('distinct bindings do not reuse an earlier environment; only Cloudflare IP affects client hash', async () => {
  const original = globalThis.fetch;
  const clients = [];
  globalThis.fetch = async (_url, options) => { clients.push(options.headers['x-seros-website-client']); return Response.json({ ok: true, id: enquiry.id }, { status: 201 }); };
  try {
    const env = { SEROS_WEBSITE_INGEST_SECRET: 's'.repeat(48) };
    assert.equal((await worker.fetch(post({ 'cf-connecting-ip': '192.0.2.1', 'x-forwarded-for': 'evil' }), env)).status, 201);
    assert.equal((await worker.fetch(post({ 'cf-connecting-ip': '192.0.2.1', 'x-forwarded-for': 'other' }), env)).status, 201);
    assert.equal(clients[0], clients[1]);
    await worker.fetch(post({ 'x-forwarded-for': '192.0.2.1' }), env);
    await worker.fetch(post({ 'x-forwarded-for': '192.0.2.2' }), env);
    assert.equal(clients[2], clients[3], 'missing CF header must never fall back to spoofed forwarded headers');
    for (let i = 0; i < 8; i++) assert.equal((await worker.fetch(post({ 'cf-connecting-ip': '192.0.2.1' }), env)).status, 201);
    assert.equal((await worker.fetch(post({ 'cf-connecting-ip': '192.0.2.1' }), env)).status, 429, 'handler rate limit must persist');
  } finally { globalThis.fetch = original; }
});

test('Worker delivers enquiry via EMAIL binding without calling external fetch', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('must not call external fetch in EMAIL mode'); };
  try {
    const sent = [];
    const env = {
      SEROS_WEBSITE_INGEST_SECRET: 's'.repeat(48),
      CONTACT_EMAIL_TO: 'jrdurham54@gmail.com',
      CONTACT_EMAIL_FROM: 'website@seros.dev',
      EMAIL: { send: async msg => { sent.push(msg); return { messageId: 'ok' }; } },
    };
    const response = await worker.fetch(new Request('https://seros.dev/api/contact', {
      method: 'POST',
      headers: { origin: 'https://seros.dev', 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.7' },
      body: JSON.stringify(enquiry),
    }), env);
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { ok: true, id: enquiry.id });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, 'jrdurham54@gmail.com');
  } finally { globalThis.fetch = original; }
});
