---
name: Seros Imperium
description: An independent consulting studio. Written advice, useful systems, human control.
colors:
  bg: "#f4f0e6"
  surface: "#ebe5d6"
  surface-2: "#e3dccb"
  ink: "#14223b"
  muted: "#4f5a6b"
  accent: "#1b3b6f"
  accent-ink: "#f4f0e6"
  bronze: "#845a1b"
  line: "#cfc6b2"
  line-soft: "#dcd4c2"
  ok: "#2f6b45"
  err: "#9b2c1f"
typography:
  display: "Cinzel, Georgia, serif (600)"
  body: "Plex Mono, ui-monospace, Menlo, Consolas, monospace (400)"
  label: "Plex Mono, ui-monospace, Menlo, Consolas, monospace (500/600)"
  ascii: "JetBrains Mono, Plex Mono, ui-monospace, Menlo, Consolas, monospace (400)"
---

# Seros / Imperium

## Intent

Seros is an AI and agentic consulting firm, not a SaaS sign-up page. The site should help a business owner understand the offer, inspect the approach and start a free discovery conversation by email or the contact form. Read `PRODUCT.md` before changing claims.

The Imperium system keeps the editorial layout and uses the ancient Roman ASCII direction with contemporary control polish. See `docs/roman-ascii-design.md` for scope and motion behavior.

## Visual language

- Palette: parchment `#f4f0e6`, warm surface `#ebe5d6`, navy ink `#14223b`, navy accent `#1b3b6f`, bronze rules/focus `#845a1b`, muted `#4f5a6b`.
- Navy ink and actions, bronze rules and kickers, parchment reading sections, softly rounded panels and controls.
- Monospace headings and body copy, with Cinzel reserved for the wordmark, Roman numerals and classical labels.
- Small monospace section numbers and record labels, never dashboard ornament.
- Fine inscription rules, an arched sculpture frame, restrained shadows.
- The real engraving becomes a local ASCII sculpture with slow orbital motion, pause/resume and reduced-motion support. The original engraving remains the site icon and fallback.
- No stock imagery, invented customer logos, fabricated metrics or testimonials.

`assets/styles.css` is the token source of truth. Supporting aliases remain for the package builder. Do not reintroduce cascades of historical overrides.

## Layout and hierarchy

- Main frame: 1120px maximum. Fluid gutters.
- Desktop hero: promise on the left, ASCII sculpture on the right. Narrow screens place the copy and action before the illustration.
- Homepage sequence: offer, service paths, human approval demonstration, engagement process, engineering evidence, discovery invitation.
- Service paths map to real anchors on `/services`: `#strategy`, `#automation`, `#care`.
- Documents use measured prose, clear section headings, ruled service entries and scrollable tables.
- Header stays in normal document flow. Primary navigation remains reachable at every width without a JavaScript-dependent mobile menu.

## Type and interaction

- Cinzel for the wordmark, Roman numerals and classical labels; Plex Mono for headings, body copy, labels and forms; JetBrains Mono for ASCII panels and record logs. All fonts are self-hosted with `font-display: swap`. No external font requests.
- Body line-height 1.65. Use 16px or larger for main mobile prose. Supporting metadata may be smaller, but remains high contrast.
- Semantic links for navigation and native buttons for state changes.
- One primary action per local context. The contact page offers both email and a same-origin form; neither sends marketing subscriptions.
- The hero ASCII engraving is an interactive background layer behind the copy. Decorative motion pauses offscreen, on hidden tabs or by user control. The visible pause/play accessibility toggle uses `aria-pressed`, remembers its state in localStorage, and defaults to paused under reduced motion. Main copy never moves.
- Focus is bronze (`#845a1b`) on light surfaces. Never remove outlines.

## Demonstration

The homepage model is explicitly illustrative. It makes no network requests and stores nothing. Visitors send a draft to review, then approve or hold, then restart. Current stage is exposed through `aria-current`; changes are announced by the record's polite live region. Focus moves to the next available control before a hidden control can strand the visitor.

The package builder remains a local email-draft helper. No lead form, CRM submission or analytics is added by it.

## Trust and generated documents

Legal Markdown in `../legal` remains authoritative. Do not edit generated policies manually. Use `tools/build.py` to regenerate after changing the stylesheet cache pin in its template. Regeneration can expose pre-existing source/output drift, so inspect the resulting diff rather than assuming it contains only style links.

No new certifications, security guarantees, client outcomes or product availability claims are permitted. The in-house application is paused and appears only as engineering evidence on `/work`.

## Validation

Run:

```sh
python3 tools/build.py --check
python3 tools/build.py
python3 tools/check-links.py
python3 tools/check-positioning.py
node --test tools/test_package_builder.mjs tools/test_site_tools.mjs
```

`tools/test_browser.mjs` accepts an existing Playwright installation and Chromium executable. It checks all HTML routes at 375x812, 812x375, 768x1024 and 1440x1000, navigation hit areas, horizontal overflow, the approval state machine, keyboard skip link, package summary, no-JavaScript fallback and reduced motion. Optional `AXE_PATH` runs axe on every route at phone and desktop widths. These automated checks support, but do not certify, WCAG conformance.

Keep deployment separate from local verification. Pushing `main` may publish the site through the existing deployment pipeline; see `CLOUDFLARE.md`.
