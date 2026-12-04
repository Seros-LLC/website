#!/usr/bin/env node
/** Copy current, tracked public sources only; never deploy the repository root. */
import { cp, mkdir, rm, lstat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUT = path.join(ROOT, 'dist-cloudflare');
const pages = new Set(['404.html', 'acceptable-use.html', 'ai.html', 'billing.html', 'contact.html', 'cookies.html', 'dpa.html', 'index.html', 'offerings.html', 'packages.html', 'pricing.html', 'privacy.html', 'security.html', 'services.html', 'subprocessors.html', 'terms.html', 'toolkit.html', 'work.html']);
const files = new Set(['favicon.ico', 'manifest.json', 'robots.txt', 'sitemap.xml', '.well-known/security.txt']);
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);
const selected = tracked.filter(name => pages.has(name) || files.has(name) || /^assets\/(?:fonts\/)?[a-zA-Z0-9._-]+\.(?:css|js|png|jpg|jpeg|svg|webp|ico|woff2|txt|mp4)$/.test(name));
// Validate the whole manifest before touching the generated output. Reject symlink ancestors too.
for (const name of selected) {
  const parts = name.split('/');
  for (let i = 1; i <= parts.length; i++) {
    const st = await lstat(path.join(ROOT, ...parts.slice(0, i)));
    if (st.isSymbolicLink() || (i === parts.length && !st.isFile())) throw new Error(`Unsafe asset: ${name}`);
  }
}
for (const name of [...pages, ...files]) if (!selected.includes(name)) throw new Error(`Missing required asset: ${name}`);
await rm(OUT, { recursive: true, force: true });
for (const name of selected) {
  const destination = path.join(OUT, name);
  await mkdir(path.dirname(destination), { recursive: true });
  await cp(path.join(ROOT, name), destination);
}
console.log(`Built ${selected.length} allowlisted assets in ${OUT}`);
