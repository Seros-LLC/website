import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { Readable } from 'node:stream';
import contactFunction, { createContactHandler } from '../api/contact.mjs';

const data = { id: 'f519910f-bbd0-4931-aad9-203b0c3e6d98', name: 'Alex Taylor', business: 'Example Studio', email: 'alex@example.test', message: 'Please help us improve our onboarding process.', website: '' };
function request(body = data, headers = {}) {
  return new Request('https://seros.dev/api/contact', { method: 'POST', headers: { origin: 'https://seros.dev', 'content-type': 'application/json', 'x-vercel-forwarded-for': '192.0.2.1', ...headers }, body: JSON.stringify(body) });
}
function emailEnv(sent, overrides = {}) {
  return {
    CONTACT_EMAIL_TO: 'jrdurham54@gmail.com',
    CONTACT_EMAIL_FROM: 'website@seros.dev',
    EMAIL: { send: async (msg) => { sent.push(msg); return { messageId: '<msg-1@seros.dev>' }; } },
    ...overrides,
  };
}

test('refuses foreign or missing origin, honeypot, invalid fields and oversized bodies without sending', async () => {
  let calls = 0;
  const handler = createContactHandler({
    env: emailEnv([], { EMAIL: { send: async () => { calls++; throw new Error('must not send'); } } }),
  });
  for (const origin of ['https://evil.test', 'null', '', 'https://seros.dev.evil.test', 'toString']) assert.equal((await handler(request(data, { origin }))).status, 403);
  assert.equal((await handler(request({ ...data, website: 'https://spam.test' }))).status, 400);
  assert.equal((await handler(request({ ...data, email: 'not-email' }))).status, 400);
  assert.equal((await handler(request({ ...data, message: '' }))).status, 400);
  assert.equal((await handler(request({ ...data, message: 'x'.repeat(25000) }))).status, 413);
  assert.equal(calls, 0);
});

test('fails closed when Email delivery is not configured', async () => {
  assert.equal((await createContactHandler({ env: {} })(request())).status, 503);
  const noBinding = createContactHandler({ env: { CONTACT_EMAIL_TO: 'jrdurham54@gmail.com' } });
  assert.equal((await noBinding(request())).status, 503);
  const noTo = createContactHandler({ env: { EMAIL: { send: async () => ({ messageId: '1' }) } } });
  assert.equal((await noTo(request())).status, 503);
  const badTo = createContactHandler({ env: { CONTACT_EMAIL_TO: 'not-an-email', EMAIL: { send: async () => ({ messageId: '1' }) } } });
  assert.equal((await badTo(request())).status, 503);
});

test('limits repeated attempts in a warm handler instance', async () => {
  const sent = [];
  const handler = createContactHandler({ env: emailEnv(sent) });
  for (let attempt = 0; attempt < 10; attempt++) assert.ok([200, 201].includes((await handler(request())).status));
  assert.equal((await handler(request())).status, 429);
  assert.equal(sent.length, 1);
});

test('the deployed web-standard export handles a real loopback HTTP request', async () => {
  const server = createServer(async (incoming, outgoing) => {
    try {
      const request = new Request(`http://127.0.0.1${incoming.url}`, { method: incoming.method, headers: incoming.headers, ...(incoming.method !== 'GET' && incoming.method !== 'HEAD' ? { body: Readable.toWeb(incoming), duplex: 'half' } : {}) });
      const response = await contactFunction.fetch(request);
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      outgoing.end(Buffer.from(await response.arrayBuffer()));
    } catch { outgoing.writeHead(500); outgoing.end(); }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/api/contact`, { method: 'POST', headers: { origin: 'https://foreign.test', 'content-type': 'application/json' }, body: JSON.stringify(data) });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { error: 'Origin refused.' });
  } finally { server.close(); await once(server, 'close'); }
});

test('delivers a valid enquiry via Cloudflare Email Service without external fetch', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('must not call external fetch'); };
  try {
    const sent = [];
    const handler = createContactHandler({ env: emailEnv(sent) });
    const first = await handler(request(data, { cookie: 'private=not-sent', authorization: 'Bearer not-sent' }));
    assert.equal(first.status, 201);
    assert.deepEqual(await first.json(), { ok: true, id: data.id });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, 'jrdurham54@gmail.com');
    assert.deepEqual(sent[0].from, { email: 'website@seros.dev', name: 'Seros Website' });
    assert.deepEqual(sent[0].replyTo, { email: 'alex@example.test', name: 'Alex Taylor' });
    assert.match(sent[0].subject, /Example Studio/);
    assert.match(sent[0].text, /Please help us improve our onboarding process\./);
    assert.equal(sent[0].text.includes('private=not-sent'), false);

    const retry = await handler(request(data));
    assert.equal(retry.status, 200);
    assert.equal(sent.length, 1);
  } finally { globalThis.fetch = original; }
});

test('Email Service mode fails closed when send throws', async () => {
  const failing = createContactHandler({
    env: {
      CONTACT_EMAIL_TO: 'jrdurham54@gmail.com',
      EMAIL: { send: async () => { throw new Error('smtp down'); } },
    },
  });
  assert.equal((await failing(request(data))).status, 503);
});
