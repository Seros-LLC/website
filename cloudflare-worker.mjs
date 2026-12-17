/** Cloudflare front door. All responses pass through the Worker for header parity. */
import { createContactHandler } from './api/contact.mjs';
import config from './vercel.json' with { type: 'json' };

// Cloudflare overwrites this header. Never fall back to caller-controlled forwarding headers.
const getClientIp = request => (request.headers.get('cf-connecting-ip') || 'unknown').split(',')[0].trim().slice(0, 128);
const handlers = new WeakMap();
const redirects = config.redirects.map(route => ({
  ...route,
  pattern: new RegExp('^' + route.source.replace('(.*)', '.*') + '$'),
}));

function secure(response, path) {
  const headers = new Headers(response.headers);
  for (const { key, value } of config.headers[0].headers) headers.set(key, value);
  if (path.startsWith('/assets/') && response.status === 200) {
    headers.set('cache-control', /\.(css|js)$/.test(path)
      ? 'public, max-age=0, must-revalidate'
      : 'public, max-age=31536000, immutable');
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// Former Vercel aliases. www and dashboard permanently redirect to the apex.
const HOST_REDIRECTS = new Map([
  ['www.seros.dev', { origin: 'https://seros.dev', status: 308, keepPath: true }],
  ['dashboard.seros.dev', { origin: 'https://seros.dev', status: 308, keepPath: true }],
]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const hostRedirect = HOST_REDIRECTS.get(url.hostname);
    if (hostRedirect) {
      const target = new URL(hostRedirect.keepPath ? url.pathname + url.search : hostRedirect.path, hostRedirect.origin);
      return secure(new Response(null, { status: hostRedirect.status, headers: { location: target.toString() } }), url.pathname);
    }
    let response;
    if (url.pathname === '/api/contact' || url.pathname === '/api/contact.mjs') {
      if (!handlers.has(env)) handlers.set(env, createContactHandler({ env, getClientIp }));
      response = await handlers.get(env)(request);
    } else {
      const redirect = redirects.find(route => route.pattern.test(url.pathname));
      if (redirect) {
        url.pathname = redirect.destination;
        response = new Response(null, { status: redirect.permanent ? 308 : 307, headers: { location: url.toString() } });
      } else {
        response = await env.ASSETS.fetch(request);
      }
    }
    return secure(response, url.pathname);
  },
};
