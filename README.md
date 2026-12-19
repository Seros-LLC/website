# seros.dev — Marketing & Legal Site Source

[![Live Site](https://img.shields.io/badge/Live_Site-seros.dev-1b3b6f?style=for-the-badge&labelColor=14223b&color=1b3b6f)](https://seros.dev)
[![Architecture](https://img.shields.io/badge/Architecture-Frameworkless_HTML%2FCSS-4f5a6b?style=for-the-badge&labelColor=14223b)](https://seros.dev)
[![Legal Pipeline](https://img.shields.io/badge/Legal_Pipeline-Python_Rendered-2f6b45?style=for-the-badge&labelColor=14223b)](https://seros.dev)

Static HTML source for [seros.dev](https://seros.dev), the public web presence for Seros, LLC (AI and agentic consulting). There is no framework, no runtime bundle, and no client-side build step for the marketing pages. Legal pages are generated from Markdown sources in the private `legal` repository so there is one authoritative source.

> **Status (16 December 2026):** `seros.dev` remains live.

## Layout

| Path | What it is |
|---|---|
| `index.html`, `services.html`, `offerings.html`, `packages.html`, `toolkit.html`, `work.html`, `pricing.html`, `contact.html`, `ai.html` | Public pages for services, offerings, packages, toolkit, work, pricing, contact and AI disclosure |
| `assets/styles.css` | The whole design system: tokens, type, components. The canonical palette |
| `assets/site.js`, `assets/site-tools.js`, `assets/offerings.js`, `assets/package-builder.js`, `assets/contact-form.js` | Local UI, approval demonstration, offerings, package builder and contact form |
| `assets/seros-hero.png` | Discobolus engraving (legacy art, not the icon) |
| `assets/favicon.svg` | Animated icon: ASCII temple from the hero, with a light sweep (CSS animation) |
| `assets/icon-192.png`, `assets/icon-512.png`, `assets/apple-touch-icon.png`, `favicon.ico` | Static icon fallbacks rendered from the same temple art |
| `tools/build-icons.py` | Rebuilds `assets/favicon.svg` and every static icon; run after icon changes |
| `assets/og-card-2026-09.jpg` | 1200x630 social card. Rename it on change, because assets are cached as immutable |
| `api/contact.mjs`, `cloudflare-worker.mjs`, `wrangler.toml` | Contact handler, Cloudflare Worker front door, routes and build |
| `vercel.json` | Security headers, asset caching and legacy-path redirects |
| `site.json` | Company facts used to fill `[[PLACEHOLDER]]` tokens in the legal pages |
| `tools/build.py` | Renders `../legal/*.md` into themed HTML pages |
| `privacy.html`, `terms.html`, ... | **Generated. Do not edit by hand.** |
| `DESIGN.md`, `PRODUCT.md`, `CLOUDFLARE.md`, `.impeccable/` | Repository context. Not deployed (see `.vercelignore`) |

## Build and check

```bash
python3 tools/build.py              # render the legal pages (needs ../legal and `pip install markdown`)
python3 tools/build.py --check      # report unresolved placeholders, write nothing
python3 tools/check-links.py        # every href/src resolves; legacy app paths redirect to /work
python3 tools/check-positioning.py  # current positioning on the studio pages
node --test tools/test_package_builder.mjs tools/test_site_tools.mjs
node --test tools/cloudflare-worker.test.mjs tools/test_contact.mjs
```

For a local preview, start `python3 tools/preview.py 8081`.

With an existing Playwright installation and Chromium binary, run the browser suites:

```bash
PREVIEW_URL=http://127.0.0.1:8081 \
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs \
CHROME_PATH=/path/to/chrome \
node tools/test_browser.mjs
```

Optional `AXE_PATH=/path/to/axe.min.js` adds automated accessibility checks at phone and desktop widths. `SCREENSHOT_DIR=/path/to/screenshots` saves full-page captures. The browser suite covers all HTML routes at four viewport sizes and exercises keyboard access, approve/hold/restart, package selection, reduced motion and the no-JavaScript fallback. It does not install browser dependencies automatically.

CI runs the renderer, links, positioning and unit checks on every push. Browser checks are an additional local gate. CI also fails on stale generated pages, missing `<title>`/viewport/description tags, and committed secrets.

`site.json` has `"draft": false`, because counsel has reviewed the published pack. With draft off, the build refuses to run while any placeholder in a published page is unfilled. Templates write `[[GA_COUNTY]] County, Georgia`, so `GA_COUNTY` holds only the county name (`Murray`).

Bump `styles.css?v=N` in every HTML file **and** in `tools/build.py` together. Otherwise the stale-generated-pages check fails.

## Design system

`assets/styles.css` (`:root`) is the source of truth, and `DESIGN.md` describes the intent. The current **Imperium** system uses a parchment ground (`#f4f0e6`), warm surfaces (`#ebe5d6`), navy ink (`#14223b`), navy accent (`#1b3b6f`), bronze rules and focus (`#845a1b`), and muted text (`#4f5a6b`). Headings and wordmark use self-hosted Cinzel; body copy, navigation and labels use self-hosted Plex Mono; ASCII panels use JetBrains Mono. The hero uses its local ASCII temple as an interactive, rounded background that respects reduced motion. The site icon is a vector ASCII temple in the same palette, with an animated light sweep in `assets/favicon.svg` and static PNG/ICO fallbacks for places that cannot animate. Rebuild icons with `python3 tools/build-icons.py`. No stock photography, invented client proof or certifications. The header stays in document flow and every navigation route remains available on small screens.

## Deploy

`seros.dev` is served through the Cloudflare Worker `seros-website-worker` (`cloudflare-worker.mjs`, routes and build in `wrangler.toml`). The Worker applies the security headers and redirects from `vercel.json` and serves the built static assets. The Vercel project `seros-website` remains as rollback. See `CLOUDFLARE.md` for cutover details, checks and rollback. Do not deploy manually without checking that document.

`.vercelignore` keeps repository internals (`*.md`, `tools/`, `site.json`, `.impeccable/`) off the public site.

After deploy, check the live page: `curl -sS -o /dev/null -w '%{http_code}' https://seros.dev/`.

## Contact enquiry form

`contact.html` keeps the email option and provides a same-origin form handled by `api/contact.mjs`. The production route is `POST /api/contact` through the Cloudflare Worker. Delivery uses the Cloudflare Email binding configured in `wrangler.toml` (`EMAIL`, `CONTACT_EMAIL_TO`, `CONTACT_EMAIL_FROM`). No ingest secret or endpoint is required. See `CLOUDFLARE.md` for deployment and runtime details. Never put secrets in HTML or assets.

Contact-only checks never submit real data:

```sh
node --test tools/test_contact.mjs tools/test_contact_form.mjs
```

They include a loopback HTTP harness for the real exported handler and a retry behavior fixture, but do not replace a hosted adapter or browser rendering check.

## Imperium and ASCII design

The Imperium direction keeps the editorial layout and uses parchment, navy ink and bronze rules with a local ASCII engraving. Open `/` for the visual system and `/toolkit` for optional business planning helpers. Nothing is deployed automatically by editing locally.

Design scope: `docs/roman-ascii-design.md`. Motion respects reduced motion and has an original-image fallback. Tool entries are not sent to a server or written to persistent storage.

Additional checks:

```bash
node --test tools/test_business_tools.mjs
node tools/test_toolkit_browser.mjs
```

### Mobile accessibility suite

`tools/test_mobile_browser.mjs` loads every route at 320x640, 375x812, 390x844, 412x915 and landscape 812x375 with touch emulation, plus 200% text at 375px. It fails on horizontal overflow, touch targets under 44x44 (24px floor at 200% text), form controls under 16px (iOS focus zoom), text under 12px, ASCII `pre` blocks exposed to screen readers, a header taking more than 28% of the first screen, axe WCAG 2.2 AA violations (when `AXE_PATH` is set), offerings filters that are sticky or unusable by touch, motion under `prefers-reduced-motion`, and primary navigation that is not reachable by keyboard and tap.

```bash
python3 tools/preview.py 8081 &
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs \
CHROME_PATH=~/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome \
AXE_PATH=/path/to/axe-core/axe.min.js \
node tools/test_mobile_browser.mjs
```

When changing `assets/styles.css`, bump `styles.css?v=` in every HTML page, `tools/build.py`, `tools/build_offerings.py` and the pinned version in `tools/test_business_tools.mjs` and `tools/test_package_builder.mjs`.

### Visual polish review — 2026-11-09

The before/after visual polish was approved for release. Review fixes preserve form-focus outlines in forced colors and suppress button and package-option hover/press movement with reduced motion, without changing the normal styling. Verified in Chromium: focused package/toolkit fields retain a 3px outline with forced colors, and package, navigation, primary, demo and toolkit controls do not move on hover with reduced motion. Earlier local checks passed (build, links, positioning, 34 Node tests; browser suites: 72 main, 1057 mobile, 158 secondary).
