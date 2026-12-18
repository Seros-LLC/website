import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(ROOT, 'assets/site-tools.js'), 'utf8');
const context = { window: {} };
vm.createContext(context);
vm.runInContext(source, context);
const tools = context.window.SerosSiteTools;

test('workflow demo supports proposed, review, approve, and hold states without claiming real actions', () => {
  const proposed = JSON.parse(JSON.stringify(tools.getDemoState('proposed')));
  assert.equal(proposed.stage, 'proposed');
  assert.equal(proposed.status, 'Draft only');
  assert.equal(tools.getDemoState('review').status, 'Waiting for a person');
  assert.equal(tools.getDemoState('approved').status, 'Approved in this demonstration');
  assert.equal(tools.getDemoState('held').status, 'Held in this demonstration');
  assert.equal(tools.getDemoState('delete-everything').stage, 'proposed');
});

test('workflow fit notes reflect only selected process characteristics and never score viability', () => {
  const empty = tools.buildFitNote({});
  assert.equal(empty.title, 'Start with the process, not the tool.');
  assert.equal(empty.points.length, 1);
  const selected = tools.buildFitNote({ repeatable: true, digital: true, exceptions: true, consequential: true });
  assert.equal(selected.title, 'Bring the process and its exceptions.');
  assert.deepEqual(JSON.parse(JSON.stringify(selected.points)), [
    'Write down the repeated steps and the inputs they use.',
    'List the exceptions that need a person to decide.',
    'Name what must never happen without approval.',
  ]);
  assert.equal(JSON.stringify(selected).match(/\b(score|percent|guarantee|savings)\b/gi), null);
  assert.equal(tools.buildFitNote({ repeatable: true }).title, 'Describe the repeated work.');
});

test('homepage and package page expose accessible, progressive-enhancement hooks for the tools', () => {
  const home = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const packages = readFileSync(join(ROOT, 'packages.html'), 'utf8');
  assert.match(home, /id="workflow-demo"/);
  assert.match(home, /aria-live="polite"/);
  assert.match(home, /data-demo-state="proposed"/);
  assert.match(home, /This is an illustrative demonstration/);
  assert.match(home, /src="\/assets\/site-tools\.js\?v=4" defer/);
  assert.match(packages, /id="workflow-fit-check"/);
  assert.match(packages, /src="\/assets\/site-tools\.js\?v=4" defer/);
  assert.match(packages, /name="fit-repeatable"/);
  assert.match(packages, /name="fit-digital"/);
  assert.match(packages, /name="fit-exceptions"/);
  assert.match(packages, /name="fit-consequential"/);
  assert.match(packages, /Nothing you select here is sent or stored/);
});

test('hero motion background has no visible pause button and respects reduced motion', () => {
  const home = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const site = readFileSync(join(ROOT, 'assets/site.js'), 'utf8');
  const css = readFileSync(join(ROOT, 'assets/styles.css'), 'utf8');
  assert.match(home, /<section class="hero" data-temple/);
  assert.match(home, /class="hero-bg" aria-hidden="true"/);
  assert.match(home, /class="[^"]*hero-ascii[^"]*" data-ascii aria-hidden="true"/);
  assert.doesNotMatch(home, /data-motion-toggle|motion-toggle|Pause motion|Play motion|Resume motion|hero-top/);
  assert.match(site, /prefers-reduced-motion/);
  assert.match(site, /reduced\.matches \|\| document\.hidden/);
  assert.match(site, /motion-paused/);
  assert.match(site, /pointermove/);
  assert.match(site, /pointerdown/);
  assert.match(site, /ripples\.push/);
  assert.match(site, /requestAnimationFrame/);
  assert.doesNotMatch(site, /data-motion-toggle|motion-toggle|seros-motion|localStorage|js-motion/);
  assert.doesNotMatch(css, /\.motion-toggle\b|js-motion/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{[\s\S]*?animation:none!important/);
  const heroStart = home.indexOf('<section class="hero"');
  const heroEnd = home.indexOf('</section>', heroStart);
  const hero = home.slice(heroStart, heroEnd);
  assert.ok(heroStart >= 0 && heroEnd > heroStart);
  assert.doesNotMatch(hero, /S\s*E\s*R\s*O\s*S/i);
  assert.doesNotMatch(site, /S E R O S/);
  assert.match(home, /class="brand-name">SEROS<\/span>/);
});

test('every page keeps adaptive theme-color meta and rounded page-edge border without panel corners', () => {
  const css = readFileSync(join(ROOT, 'assets/styles.css'), 'utf8');
  assert.match(css, /--chrome-border:#f1f3f4/);
  assert.match(css, /prefers-color-scheme:dark\)\{:root\{--chrome-border:#35363a\}\}/);
  assert.match(css, /html\{[^}]*background:var\(--chrome-border\)/);
  assert.match(css, /body\{[^}]*padding:var\(--chrome-radius\) 0[^}]*border-top-color:var\(--chrome-border\)[^}]*border-bottom-color:var\(--chrome-border\)[^}]*border-radius:var\(--chrome-radius\)[^}]*corner-shape:squircle/);
  assert.match(css, /body::after\{content:""\;position:fixed;inset:0;z-index:130;pointer-events:none;border:1px solid transparent;border-top-color:var\(--chrome-border\);border-bottom-color:var\(--chrome-border\);border-radius:var\(--chrome-radius\);corner-shape:squircle;box-shadow:0 0 0 100vmax var\(--chrome-border\)\}/);
  assert.match(css, /\.site-header\{position:sticky;top:0;[^}]*(?!border-radius)/);
  assert.doesNotMatch(css, /\.site-header\{[^}]*(border-radius|corner-shape)/);
  assert.doesNotMatch(css, /\.site-footer\{[^}]*(border-radius|corner-shape)/);
  const light = '<meta name="theme-color" content="#f1f3f4" media="(prefers-color-scheme: light)">';
  const dark = '<meta name="theme-color" content="#35363a" media="(prefers-color-scheme: dark)">';
  for (const name of readdirSync(ROOT).filter(n => n.endsWith('.html'))) {
    const page = readFileSync(join(ROOT, name), 'utf8');
    assert.ok(page.includes(light), `${name} light theme-color`);
    assert.ok(page.includes(dark), `${name} dark theme-color`);
    assert.ok(page.includes('styles.css?v=30'), `${name} stylesheet version`);
    assert.ok(page.includes('site.js?v=5'), `${name} site script version`);
  }
  for (const name of ['tools/build.py', 'tools/build_offerings.py']) {
    const generator = readFileSync(join(ROOT, name), 'utf8');
    assert.ok(generator.includes(light), `${name} light theme-color`);
    assert.ok(generator.includes(dark), `${name} dark theme-color`);
    assert.ok(generator.includes('styles.css?v=30'), `${name} stylesheet version`);
    assert.ok(generator.includes('site.js?v=5'), `${name} site script version`);
  }
});

test('mobile removes the rounded page-edge frame while desktop keeps it', () => {
  const css = readFileSync(join(ROOT, 'assets/styles.css'), 'utf8');
  const start = css.indexOf('@media (max-width:900px){');
  assert.ok(start >= 0, 'mobile breakpoint exists');
  const mobile = css.slice(start, css.indexOf('\n}', start));
  assert.match(mobile, /html\{background:var\(--bg\)\}/);
  assert.match(mobile, /body\{padding:0;border:0;border-radius:0\}/);
  assert.match(mobile, /body::after\{display:none\}/);
  assert.match(css, /@media \(max-width:720px\)\{\s*\.process/);
  assert.doesNotMatch(css, /--chrome-radius:14px/);
});

test('hero omits the old principles list, hero footer row and frosted copy blur', () => {
  const home = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const css = readFileSync(join(ROOT, 'assets/styles.css'), 'utf8');
  assert.doesNotMatch(home, /class="principles"/);
  assert.doesNotMatch(home, /Built to move work forward/);
  assert.doesNotMatch(home, /S \/ 01/);
  assert.doesNotMatch(css, /\.principles\b/);
  assert.doesNotMatch(css, /\.hero \.foot-row/);
  assert.doesNotMatch(css, /backdrop-filter:blur\(6px\)/);
  assert.match(css, /\.hero-copy\{display:flex;flex-direction:column;gap:22px;max-width:min\(660px,100%\)\}/);
  assert.match(css, /\.hero-bg\{[^}]*container-type:size\}/);
  assert.match(css, /@supports \(font-size:1cqw\)\{\s*\.hero-ascii\{font-size:min\(calc\(\(100cqw - 64px\) \* \.02252\),calc\(\(100cqh - 64px\) \* \.03284\)\)\}/);
  assert.match(css, /@media \(max-width:640px\)\{\s*\.hero-ascii\{[^}]*font-size:calc\(\(100cqh - 64px\) \* \.03284\)/);
});

test('mobile navigation and on-page rail expose accessible disclosure controls', () => {
  const site = readFileSync(join(ROOT, 'assets/site.js'), 'utf8');
  const css = readFileSync(join(ROOT, 'assets/styles.css'), 'utf8');
  assert.match(site, /className = 'nav-toggle'/);
  assert.match(site, /aria-expanded/);
  assert.match(site, /aria-controls/);
  assert.match(site, /setOpen/);
  assert.match(site, /Escape/);
  assert.match(site, /className = 'rail-toggle'/);
  assert.match(css, /@media \(max-width:900px\)\{/);
  assert.match(css, /html\.js-nav \.nav-toggle\{display:inline-flex\}/);
  assert.match(css, /html\.js-nav \.nav\.is-open\{display:flex\}/);
  assert.match(css, /html\.js-rail \.rail\.rail-open > ol\{display:flex\}/);
  assert.match(css, /\.chip\{min-height:44px/);
  assert.match(css, /\.foot-grid \.col a\{[^}]*min-height:44px/);
});
