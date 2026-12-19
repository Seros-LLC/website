import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(ROOT, 'assets/ascii-anim.js'), 'utf8');
const context = { window: {} };
vm.createContext(context);
vm.runInContext(source, context);
const art = context.window.AsciiAnim;
const NAMES = ['laurel', 'aqueduct', 'hourglass', 'armillary', 'torch', 'galley', 'fountain', 'eclipse', 'pharos', 'aquila', 'inscription'];

test('every piece renders a stable frame within its declared grid', () => {
  assert.deepEqual(Array.from(art.names()), NAMES);
  for (const name of art.names()) {
    const meta = art.info(name);
    for (const t of [0, 0.37, 1.6, 4.25, 12.5]) {
      const frame = art.render(name, t);
      const lines = frame.split('\n');
      assert.ok(frame.trim().length > 20, `${name} t=${t} is not empty`);
      assert.equal(frame, art.render(name, t), `${name} is deterministic`);
      assert.ok(lines.length <= meta.rows, `${name} rows within ${meta.rows}`);
      for (const line of lines) {
        assert.ok(line.length <= meta.cols, `${name} cols within ${meta.cols}`);
        assert.doesNotMatch(line, /[\t\x1b]/, `${name} has no tabs or ANSI escapes`);
      }
    }
    assert.notEqual(art.render(name, 0), art.render(name, 1.6), `${name} animates`);
  }
});

test('unknown pieces render nothing and info is null', () => {
  assert.equal(art.render('missing', 1), '');
  assert.equal(art.info('missing'), null);
});

test('toHtml classes glyphs by density and escapes markup', () => {
  const html = art.toHtml('a<&>\n*.');
  assert.ok(html.includes('&lt;') && html.includes('&amp;') && html.includes('&gt;'));
  assert.doesNotMatch(html, /<&>/);
  assert.match(html, /<span class="a2">\*<\/span>/);
});

test('the module stays local and respects reduced motion and hidden tabs', () => {
  assert.match(source, /prefers-reduced-motion/);
  assert.match(source, /document\.hidden/);
  assert.match(source, /IntersectionObserver/);
  assert.doesNotMatch(source, /localStorage|sessionStorage|fetch\(|XMLHttpRequest/);
});

test('terminal player mirrors every web piece at several times', () => {
  const times = [0.37, 1.6, 4.25, 7.3];
  const script = [
    'import json, sys',
    'sys.path.insert(0, "tools")',
    'import ascii_art as a',
    'ts = ' + JSON.stringify(times),
    'print(json.dumps({"names": a.names(), "frames": {n: [a.render(n, t) for t in ts] for n in a.names()}}))'
  ].join('; ');
  const out = JSON.parse(execFileSync('python3', ['-c', script], { cwd: ROOT, encoding: 'utf8' }));
  assert.deepEqual(out.names, NAMES);
  for (const name of NAMES) {
    times.forEach((t, i) => {
      assert.equal(out.frames[name][i], art.render(name, t), `${name} matches between JS and Python at t=${t}`);
    });
  }
});

test('terminal CLI lists every piece, honors NO_COLOR, and prints plain text without a TTY', () => {
  const list = execFileSync('python3', ['tools/ascii_art.py', '--list'], { cwd: ROOT, encoding: 'utf8' });
  for (const name of NAMES) assert.match(list, new RegExp(`\\b${name}\\b`));
  const once = execFileSync('python3', ['tools/ascii_art.py', '--once', 'inscription'], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' }
  });
  assert.ok(once.trim().length > 20);
  assert.doesNotMatch(once, /\x1b\[/);
});
