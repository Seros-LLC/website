# Cloudflare website adapter

`seros.dev` is served through the Cloudflare Worker `seros-website-worker`
(`cloudflare-worker.mjs`). `wrangler.toml` configures the Worker routes for
`seros.dev/*`, `www.seros.dev/*`, and `dashboard.seros.dev/*`; workers.dev and preview
URLs remain disabled. The Worker applies the security headers and redirects from
`vercel.json` and serves the built static assets. The Vercel project `seros-website`
remains as rollback.

## Contact form delivery

`POST /api/contact` and `POST /api/contact.mjs` are handled by `api/contact.mjs` in the
Worker. The handler validates the same-origin request, checks the honeypot, limits size
and rate, then sends the enquiry through the Cloudflare Email Service binding `EMAIL`.
`wrangler.toml` sets `CONTACT_EMAIL_TO`, `CONTACT_EMAIL_FROM`, and the `send_email`
binding for `website@seros.dev` to `jrdurham54@gmail.com`.

No shared secret or external ingestion endpoint is required. If the `EMAIL` binding or
recipient is not configured, the endpoint fails closed with 503 and asks the visitor to
email `team@seros.dev`. The browser keeps the email option.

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

The runtime smoke test runs locally without the Email binding or routes. It confirms
missing setup returns 503, not delivery. It must not be run against production; it checks
private paths and expects local unconfigured state. Stop the local dev server after testing.

For bundling without upload:

```
CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV=false npx --yes wrangler@4.160.0 deploy --dry-run
```

Wrangler can otherwise load unrelated Vercel credentials from `.env.local`. Disable that
implicit load during validation. Do not place real values in this guide, Git, CLI arguments,
or the static asset bundle.

## Contract

- The browser uses POST `/api/contact.mjs`; the Worker accepts `/api/contact` and `/api/contact.mjs`.
- Shared validation and delivery live in `api/contact.mjs`.
- Cloudflare client IP extraction uses only `cf-connecting-ip`; spoofable forwarding headers
  are ignored. Local missing-IP requests use the shared `unknown` bucket.
- Warm-isolate throttles are supplemental and are not shared across Worker instances.
  Duplicate submissions with the same ID are acknowledged without sending a second email.
- All responses run through the Worker for the existing global security headers,
  legacy redirects, and asset-cache rules in `vercel.json`.
- Workers Assets serves clean URLs, a true 404 page, and `.well-known/security.txt`.
- The build takes current tracked public sources from the root and `assets/`, never a
  stale copied `public/` tree. It rejects symlinks and missing mandatory files. Output is
  `dist-cloudflare/`; internal JSON, Markdown, source, tooling and credentials are excluded.
- Rejected initial `public/` and weak test artifacts were moved outside the repository.

## Rollback

Remove the three website Worker routes, restore apex DNS-only to its existing Vercel
target, and remove the explicit www/dashboard CNAMEs to restore the old wildcard. Keep old
hosting available while DNS caches settle.
