# Cloudflare website adapter

Website cutover verified 2026-11-11. Cloudflare Worker `seros-website-worker` serves
`seros.dev/*`, `www.seros.dev/*`, and `dashboard.seros.dev/*`; workers.dev and preview
URLs remain disabled. Last deployed version: `ddea1cc6-124a-44f1-95ed-38ae9dec274f`.

Homepage, CSS, icon and security.txt matched local bytes through Cloudflare. Private/source
paths returned 404, contact GET returned 405, and canonical aliases preserved path/query.
A real POST replay of an existing enquiry returned its durable receipt (200), with the
receiver row count unchanged. No new prospect was created. Fifteen unit tests, 739 HTML
references, and the positioning gate passed.

The contact secret was provisioned from the existing server environment without printing
its value. The receiver remains `os.seros.dev` through the existing Vercel identity proxy
and Cloudflare Tunnel. Therefore the website is migrated, but the complete Vercel exit
is NOT finished. Retain Vercel deployments for rollback until SerosOS authentication is
replaced and verified.

Rollback: remove the three website Worker routes, restore apex DNS-only to its existing
Vercel target, and remove the explicit www/dashboard CNAMEs to restore the old wildcard.
Keep old hosting available while DNS caches settle. Mail is separate: as of this cutover,
MX/SPF/DMARC remain ImprovMX; Email Routing migration is now requested but not applied.

## Local checks

From this repository:

```
node --check cloudflare-worker.mjs
node --test tools/cloudflare-worker.test.mjs tools/test_contact.mjs
python3 tools/check-links.py
python3 tools/check-positioning.py
CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV=false npx --yes wrangler@4.160.0 dev --local --ip 127.0.0.1 --port 18787
# In another terminal:
node tools/cloudflare-runtime-smoke.mjs
```

The runtime smoke test deliberately has no ingest secret. It confirms missing setup returns
503, not delivery. It must not be run against production; it checks private paths and expects
local unconfigured state. Stop the local dev server after testing.

For bundling without upload:

```
CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV=false npx --yes wrangler@4.160.0 deploy --dry-run
```

Wrangler can otherwise load unrelated Vercel credentials from `.env.local`. Disable that
implicit load during validation. Do not place real values in this guide, Git, CLI arguments,
or the static asset bundle.

## Contract

- The browser uses POST `/api/contact.mjs`, not `/api/contact`.
- Shared validation/forwarding lives in `api/contact.mjs`; its Vercel default is preserved.
- Cloudflare client hashing uses only `cf-connecting-ip`; spoofable forwarding headers
  are ignored. Local missing-IP requests use the shared `unknown` bucket.
- Warm-isolate throttles are supplemental. Authoritative rate limits, idempotency and
  successful durable receipt remain the SerosOS receiver's responsibility.
- All responses run through the Worker for the existing global security headers,
  legacy redirects, and asset-cache rules in `vercel.json`.
- Workers Assets serves clean URLs, a true 404 page, and `.well-known/security.txt`.
- The build takes current tracked public sources from the root and `assets/`, never a
  stale copied `public/` tree. It rejects symlinks and missing mandatory files. Output is
  `dist-cloudflare/`; internal JSON, Markdown, source, tooling and credentials are excluded.
- Rejected initial `public/` and weak test artifacts were moved outside the repository.

## Remaining migration gates

The website secret and live receipt replay are verified as described above. The Worker
transport uses `redirect: 'manual'`: workerd rejects `redirect: 'error'`. The shared handler
still rejects every response except a valid 200/201 matching receipt, so it never follows
an authentication redirect or falsely confirms delivery. Regression coverage asserts this.

SerosOS identity migration, signed-in verification, CRM retirement/routing resolution,
origin lockdown and old-host retirement are still pending. The user confirmed the exact
SerosOS email allowlist on 2026-11-11. Do not infer a broader domain policy.

ImprovMX replacement is newly approved. Inventory its real aliases, catch-all behavior,
verified destinations and any outbound SMTP dependencies before changing mail DNS.
Cloudflare Email Routing currently reports disabled with no destinations/rules; its
suggested DNS response is not evidence of applied mail records. Keep the old MX/SPF
until equivalent delivery is configured and destination verification is complete.
