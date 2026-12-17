/* Seros site behaviour. Local only: no storage of form data, no third-party requests.
   Decorative ASCII is aria-hidden and stops for reduced motion, hidden tabs and the pause toggle. */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var MOTION_KEY = 'seros-motion';
  function readMotion() {
    try {
      var value = localStorage.getItem(MOTION_KEY);
      return value === 'paused' || value === 'running' ? value : null;
    } catch (_) { return null; }
  }
  function saveMotion(value) {
    try { localStorage.setItem(MOTION_KEY, value); } catch (_) {}
  }
  var userChoice = readMotion();
  var paused = userChoice ? userChoice === 'paused' : reduced.matches;
  var still = function () { return paused || document.hidden; };
  function syncMotion() {
    root.classList.toggle('motion-paused', paused);
    [].slice.call(document.querySelectorAll('[data-motion-toggle]')).forEach(function (tog) {
      tog.setAttribute('aria-pressed', String(paused));
      tog.setAttribute('aria-label', paused ? 'Play background animation' : 'Pause background animation');
      var label = tog.querySelector('[data-motion-label]');
      if (label) label.textContent = paused ? 'Play motion' : 'Pause motion';
    });
  }
  [].slice.call(document.querySelectorAll('[data-motion-toggle]')).forEach(function (tog) {
    tog.addEventListener('click', function () {
      paused = !paused;
      userChoice = paused ? 'paused' : 'running';
      saveMotion(userChoice);
      syncMotion();
    });
  });
  reduced.addEventListener('change', function () {
    if (userChoice) return;
    paused = reduced.matches;
    syncMotion();
  });
  syncMotion();
  if (document.querySelector('[data-motion-toggle]')) root.classList.add('js-motion');
  var NUM = 'IVXLCDM';
  var pick = function (s) { return s[(Math.random() * s.length) | 0]; };
  var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };

  /* Header state + progress */
  var header = document.querySelector('.site-header');
  /* Mobile primary navigation disclosure. No-JS keeps the wrapped nav links visible. */
  if (header) (function () {
    var nav = header.querySelector('.nav');
    var wrap = header.querySelector('.wrap');
    if (!nav || !wrap) return;
    if (!nav.id) nav.id = 'primary-nav';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-toggle';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', nav.id);
    btn.setAttribute('aria-label', 'Open menu');
    var icon = document.createElement('span');
    icon.className = 'nav-toggle-icon'; icon.setAttribute('aria-hidden', 'true');
    var label = document.createElement('span');
    label.className = 'nav-toggle-text'; label.textContent = 'Menu';
    btn.appendChild(icon); btn.appendChild(label);
    wrap.insertBefore(btn, nav);
    root.classList.add('js-nav');
    function setOpen(open) {
      nav.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      label.textContent = open ? 'Close' : 'Menu';
    }
    function close() { if (btn.getAttribute('aria-expanded') === 'true') setOpen(false); }
    btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && btn.getAttribute('aria-expanded') === 'true') {
        setOpen(false); btn.focus();
      }
    });
    document.addEventListener('pointerdown', function (e) {
      if (btn.getAttribute('aria-expanded') === 'true' && !header.contains(e.target)) setOpen(false);
    }, true);
    var wide = matchMedia('(min-width: 901px)');
    if (wide.addEventListener) wide.addEventListener('change', close);
  }());
  /* Collapsible in-page contents rail on small screens. */
  if (document.querySelector('.rail')) (function () {
    var rails = [].slice.call(document.querySelectorAll('.rail'));
    var enhanced = false;
    rails.forEach(function (rail, i) {
      var label = null, list = null;
      [].forEach.call(rail.children, function (child) {
        if (child.tagName === 'P' && !label) label = child;
        if (child.tagName === 'OL' && !list) list = child;
      });
      if (!label || !list) return;
      if (!list.id) list.id = 'rail-list-' + (i + 1);
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'rail-toggle';
      btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', list.id);
      var text = document.createElement('span'); text.textContent = label.textContent;
      var icon = document.createElement('span'); icon.className = 'rail-toggle-icon'; icon.setAttribute('aria-hidden', 'true');
      btn.appendChild(text); btn.appendChild(icon);
      rail.insertBefore(btn, list);
      function setOpen(open) {
        rail.classList.toggle('rail-open', open);
        btn.setAttribute('aria-expanded', String(open));
      }
      btn.addEventListener('click', function () { setOpen(!rail.classList.contains('rail-open')); });
      rail.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('a[href^="#"]')) setOpen(false);
      });
      rail.addEventListener('keydown', function (e) {
        if ((e.key === 'Escape' || e.key === 'Esc') && rail.classList.contains('rail-open')) {
          setOpen(false); btn.focus();
        }
      });
      enhanced = true;
    });
    if (enhanced) root.classList.add('js-rail');
  }());
  var bar = document.createElement('div');
  bar.className = 'progress'; bar.setAttribute('aria-hidden', 'true');
  document.body.prepend(bar);
  var ticking = false;
  function onScroll() {
    ticking = false;
    var max = root.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
    if (header) header.classList.toggle('is-scrolled', scrollY > 8);
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* Reveal */
  var rv = [].slice.call(document.querySelectorAll('.rv,.rv-rule'));
  var groups = new Map();
  rv.forEach(function (el) {
    var p = el.parentElement, n = groups.get(p) || 0;
    groups.set(p, n + 1);
    if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', Math.min(n, 5) * 90 + 'ms');
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.05, rootMargin: '40px 0px 40px 0px' });
  function revealVisible() {
    var h = innerHeight + 40;
    rv.forEach(function (el) {
      if (!el.classList.contains('in') && el.getBoundingClientRect().top <= h) {
        el.classList.add('in');
        io.unobserve(el);
      }
    });
  }
  rv.forEach(function (el) { io.observe(el); });
  addEventListener('scroll', revealVisible, { passive: true });
  addEventListener('hashchange', revealVisible);
  revealVisible();

  /* Kicker decode */
  var dec = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      dec.unobserve(e.target);
      if (still()) return;
      var el = e.target, node = [].slice.call(el.childNodes).reverse().find(function (n) { return n.nodeType === 3 && n.textContent.trim(); });
      if (!node) return;
      var txt = node.textContent, f = 0, total = 20;
      el.setAttribute('aria-label', txt.trim());
      (function step() {
        var done = Math.floor(f / total * txt.length);
        node.textContent = txt.split('').map(function (c, i) { return i < done || c === ' ' ? c : pick('.:+=*#' + NUM); }).join('');
        if (++f <= total) requestAnimationFrame(step); else { node.textContent = txt; el.removeAttribute('aria-label'); }
      })();
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('.kicker').forEach(function (k) { dec.observe(k); });

  /* Pointer glow on cards */
  document.querySelectorAll('a.card').forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* Rail active section */
  var rail = document.querySelector('.rail');
  if (rail) {
    var links = [].slice.call(rail.querySelectorAll('a[href^="#"]'));
    var map = new Map();
    links.forEach(function (a) { var t = document.getElementById(decodeURIComponent(a.hash.slice(1))); if (t) map.set(t, a); });
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('is-active'); a.removeAttribute('aria-current'); });
        var a = map.get(e.target); if (a) { a.classList.add('is-active'); a.setAttribute('aria-current', 'location'); }
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    map.forEach(function (_, t) { ro.observe(t); });
  }

  /* ---------- Hero temple: pointer is a light source, press sends a ripple of numerals ---------- */
  var stage = document.querySelector('[data-temple]');
  if (stage) (function () {
    var pre = stage.querySelector('pre');
    if (!pre) return;
    var W = 74, H = 29, C = 37;
    var cells = [];
    function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
    for (var y = 0; y < H; y++) { cells.push([]); for (var x = 0; x < W; x++) cells[y].push({ k: 0, ch: ' ', s: 1 }); }
    function set(x, y, k, ch, s) { if (x >= 0 && x < W && y >= 0 && y < H) cells[y][x] = { k: k, ch: ch || ' ', s: s == null ? 1 : s }; }
    // pediment
    for (var p = 0; p < 8; p++) {
      var hw = Math.round(1 + p * 4.3);
      for (var x2 = C - hw; x2 <= C + hw; x2++) set(x2, p, 1, null, 0.85);
      set(C - hw, p, 2, '/'); set(C + hw, p, 2, '\\');
    }
    for (var x3 = C - 33; x3 <= C + 33; x3++) { set(x3, 8, 2, '='); set(x3, 9, ((x3 - C + 99) % 6 < 2) ? 2 : 1, '|', 0.7); set(x3, 10, 2, '='); }
    set(C - 33, 9, 2, '['); set(C + 33, 9, 2, ']');
    var cols = [];
    for (var i = 0; i < 6; i++) cols.push(Math.round(C - 27.5 + i * 11));
    cols.forEach(function (cx) {
      for (var xx = cx - 3; xx <= cx + 3; xx++) set(xx, 11, 2, xx === cx - 3 ? '[' : xx === cx + 3 ? ']' : '_');
      for (var yy = 12; yy < 24; yy++) for (var x4 = cx - 2; x4 <= cx + 2; x4++) {
        if (x4 === cx - 2 || x4 === cx + 2) set(x4, yy, 2, '|');
        else set(x4, yy, 1, null, Math.cos((x4 - cx) / 2.2 * Math.PI / 2) * 0.9 + 0.1);
      }
      for (var x5 = cx - 3; x5 <= cx + 3; x5++) set(x5, 24, 2, x5 === cx - 3 ? '[' : x5 === cx + 3 ? ']' : '_');
    });
    [[25, 34], [26, 35], [27, 36]].forEach(function (r) {
      for (var x6 = C - r[1]; x6 <= C + r[1]; x6++) set(x6, r[0], x6 === C - r[1] || x6 === C + r[1] ? 2 : 1, x6 === C - r[1] ? '[' : ']', 0.55);
    });
    for (var x7 = 0; x7 < W; x7++) set(x7, 28, 2, '~');

    var RAMP = ' .,:;-=+*#%@';
    var lx = C, ly = 14, tx = C, ty = 13, over = false, ripples = [], last = 0, visible = true, clock = 0;
    function frame(t) {
      if (!over) { tx = C + Math.sin(t * 0.35) * 26; ty = 13 + Math.sin(t * 0.52) * 9; }
      lx += (tx - lx) * 0.12; ly += (ty - ly) * 0.12;
      ripples = ripples.filter(function (r) { r.r += 0.9; return r.r < 60; });
      var out = '', cls = null, run = '';
      function push(c, ch) { if (c !== cls) { if (run) out += cls ? '<span class="' + cls + '">' + esc(run) + '</span>' : esc(run); run = ''; cls = c; } run += ch; }
      for (var y = 0; y < H; y++) {
        for (var x = 0; x < W; x++) {
          var cell = cells[y][x], dx = x - lx, dy = (y - ly) * 2.1;
          var L = Math.exp(-(dx * dx + dy * dy) / (2 * 15 * 15));
          var rip = null;
          for (var k = 0; k < ripples.length; k++) {
            var rr = ripples[k], d = Math.hypot(x - rr.x, (y - rr.y) * 2.1);
            if (Math.abs(d - rr.r) < 1.3) { rip = rr; break; }
          }
          if (rip && cell.k) { push('a2', pick(NUM)); continue; }
          if (cell.k === 0) {
            var n = hash(x, y);
            if (L > 0.35 && n > 0.965) push('a0', n > 0.99 ? '+' : '.'); else push(null, ' ');
          } else if (cell.k === 1) {
            var v = 0.16 + L * 0.86 * cell.s + (hash(x, y) - 0.5) * 0.14;
            var idx = Math.max(1, Math.min(RAMP.length - 1, Math.round(v * (RAMP.length - 1))));
            push(L > 0.62 ? 'a1' : null, RAMP[idx]);
          } else if (cell.k === 2) push(L > 0.55 ? 'a1' : null, cell.ch);
          else push('a2', cell.ch);
        }
        push(cls, '\n');
      }
      push('__end', '');
      pre.innerHTML = out;
    }
    function loop(now) {
      requestAnimationFrame(loop);
      if (!visible || still()) return;
      if (last && now - last < 40) return;
      if (last) clock += Math.min(0.1, (now - last) / 1000);
      last = now;
      frame(clock);
    }
    function toCell(e) {
      var r = stage.getBoundingClientRect();
      var cw = r.width / W, chh = r.height / H;
      return { x: (e.clientX - r.left) / cw, y: (e.clientY - r.top) / chh };
    }
    function isControl(e) {
      return !!(e.target && e.target.closest && e.target.closest('a, button, input, textarea, select, label, summary'));
    }
    stage.addEventListener('pointermove', function (e) {
      if (still()) return;
      var c = toCell(e); over = true; tx = c.x; ty = c.y;
    }, { passive: true });
    stage.addEventListener('pointerleave', function () { over = false; });
    stage.addEventListener('pointerdown', function (e) {
      if (still() || isControl(e)) return;
      var c = toCell(e); over = true; tx = c.x; ty = c.y; ripples.push({ x: c.x, y: c.y, r: 0 });
    }, { passive: true });
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(stage);
    frame(0);
    requestAnimationFrame(loop);
  })();

  /* ---------- Card glyphs: animate on hover / focus ---------- */
  var GLY = {
    compass: function (t) {
      var n = '|/-\\'[Math.floor(t / 3) % 4];
      return ["   .-'''-.", "  /   " + n + "   \\", " |    o    |", "  \\       /", "   '-...-'"].join('\n');
    },
    nodes: function (t) {
      var p = Math.floor(t / 2) % 12, top = '------'.split(''), bot = '------'.split('');
      if (p < 6) top[p] = 'o'; else bot[11 - p] = 'o';
      return [' [A]' + top.join('') + '[B]', '  |        |', '  |        |', ' [C]' + bot.join('') + '[D]'].join('\n');
    },
    pulse: function (t) {
      var pat = '___/\\_________', o = Math.floor(t / 1.5) % pat.length;
      return [' +--------------+', ' |' + pat.slice(o) + pat.slice(0, o) + '|', ' +--------------+', '   ' + (Math.floor(t / 5) % 2 ? '*' : '.') + ' monitoring'].join('\n');
    }
  };
  document.querySelectorAll('[data-glyph]').forEach(function (pre) {
    var fn = GLY[pre.getAttribute('data-glyph')]; if (!fn) return;
    var card = pre.closest('.card') || pre, t = 0, timer = null;
    pre.textContent = fn(0);
    function start() { if (timer || still()) return; timer = setInterval(function () { if (still()) { stop(); return; } t++; pre.textContent = fn(t); }, 90); }
    function stop() { clearInterval(timer); timer = null; }
    card.addEventListener('pointerenter', start); card.addEventListener('focusin', start);
    card.addEventListener('pointerleave', stop); card.addEventListener('focusout', stop);
    // one short play when first seen, so touch users see it move
    var once = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { once.disconnect(); start(); setTimeout(stop, 2600); } }, { threshold: 0.6 });
    once.observe(pre);
  });

  /* ---------- Typed tree (delivery record) ---------- */
  document.querySelectorAll('[data-type]').forEach(function (pre) {
    var full = pre.textContent;
    if (still()) return;
    var lines = full.split('\n');
    var started = false;
    function run() {
      if (started) return;
      started = true;
      pre.textContent = '';
      var n = 0;
      var iv = setInterval(function () { n++; pre.textContent = lines.slice(0, n).join('\n'); if (n >= lines.length) clearInterval(iv); }, 140);
    }
    var tio = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      tio.disconnect();
      run();
    }, { threshold: 0.1 });
    tio.observe(pre);
    addEventListener('scroll', function onSc() {
      if (pre.getBoundingClientRect().top <= innerHeight) {
        removeEventListener('scroll', onSc);
        tio.disconnect();
        run();
      }
    }, { passive: true });
  });

  /* ---------- Closing inscription wave, follows the pointer ---------- */
  document.querySelectorAll('[data-wave]').forEach(function (el) {
    var host = el.closest('section') || el, px = 0.5, py = 0.5, vis = false, last = 0;
    var CH = ' .:-=+*';
    host.addEventListener('pointermove', function (e) { var r = host.getBoundingClientRect(); px = (e.clientX - r.left) / r.width; py = (e.clientY - r.top) / r.height; });
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }).observe(el);
    function draw(t) {
      var cols = Math.max(24, Math.floor(el.clientWidth / 6.7)), rows = 6, out = [];
      for (var y = 0; y < rows; y++) {
        var s = '';
        for (var x = 0; x < cols; x++) {
          var v = Math.sin(x * 0.16 + t / 650 + y * 0.6) + Math.sin(x * 0.05 - t / 1400) + Math.cos((x / cols - px) * 7) * (1.2 - py * 0.6);
          s += CH[Math.max(0, Math.min(CH.length - 1, Math.floor((v + 3) / 6 * CH.length)))];
        }
        out.push(s);
      }
      el.textContent = out.join('\n');
    }
    draw(0);
    (function loop(t) { if (vis && !still() && t - last > 70) { last = t; draw(t); } requestAnimationFrame(loop); })(0);
    addEventListener('resize', function () { draw(performance.now()); });
  });

  /* ---------- Human boundary demonstration ---------- */
  var demo = document.querySelector('[data-demo]');
  if (demo) (function () {
    var SC = {
      invoice: { label: 'Supplier invoice', log: [
        ['> inbox: invoice #INV-2207 from "Northgate Paper" (fictional)', '  amount: $1,840.00   due: 14 days'],
        ['> extract:', '  supplier ..... Northgate Paper', '  po match ..... PO-1182', '  lines ........ 3'],
        ['> policy:', '  [ok]   supplier on approved list', '  [ok]   matches purchase order', '  [flag] amount above auto-pay limit'],
        ['> awaiting approval: accounts@example', '  payment drafted, not scheduled', '  1 flag attached'],
        ['> record:', '  invoice #INV-2207', '  decision ..... {D}', '  by ........... a person, not the agent'] ] },
      support: { label: 'Customer complaint', log: [
        ['> inbox: message from "R. Okafor" (fictional)', '  subject: "Second late delivery this month"'],
        ['> extract:', '  order ........ #44817', '  issue ........ late delivery (2nd)', '  tone ......... frustrated'],
        ['> policy:', '  [ok]   order found', '  [ok]   refund within policy', '  [flag] repeat issue: offer goodwill?'],
        ['> awaiting approval: support@example', '  apology and refund drafted', '  1 flag attached'],
        ['> record:', '  ticket for order #44817', '  decision ..... {D}', '  by ........... a person, not the agent'] ] },
      intake: { label: 'New client intake', log: [
        ['> form: new enquiry from "Linden Accounting" (fictional)', '  service: document follow-ups'],
        ['> extract:', '  firm ......... Linden Accounting', '  size ......... 6 staff', '  systems ...... client portal, email'],
        ['> policy:', '  [ok]   in a service area we offer', '  [ok]   no client records in the message', '  [flag] financial records: needs an NDA first'],
        ['> awaiting approval: owner@example', '  reply and call slot drafted', '  1 flag attached'],
        ['> record:', '  enquiry from Linden Accounting', '  decision ..... {D}', '  by ........... a person, not the agent'] ] }
    };
    var STEPS = [
      { name: 'Received', title: 'A request arrives', body: 'A fictional request is read and logged. Nothing has been decided.', next: 'Read and extract' },
      { name: 'Extracted', title: 'The details are pulled out', body: 'The agent turns the message into fields a person can read at a glance.', next: 'Check against policy' },
      { name: 'Checked', title: 'Checked against your rules', body: 'History and limits are compared with the rules you set. Anything unusual is flagged.', next: 'Send for review' },
      { name: 'Human review', title: 'A person makes the call', body: 'The draft and the flag go to a named person. Nothing moves until they decide.' },
      { name: 'Recorded', title: 'The decision is written down', body: 'What was asked, what was checked and who decided are kept in a plain record.' }
    ];
    var scen = 'invoice', step = 0, decision = null, typeTimer = null, pipeTimer = null, tk = 0;
    var $ = function (s) { return demo.querySelector(s); };
    var status = $('[data-demo-status]'), title = $('[data-demo-title]'), bodyEl = $('[data-demo-body]'), log = $('[data-demo-log]'), pipe = $('[data-demo-pipe]');
    var nextB = $('[data-demo-next]'), yesB = $('[data-demo-yes]'), noB = $('[data-demo-no]'), againB = $('[data-demo-restart]');
    var stages = [].slice.call(demo.querySelectorAll('[data-demo-stage]'));
    demo.querySelectorAll('[hidden][data-enhance]').forEach(function (n) { n.hidden = false; });
    function lines() {
      var L = SC[scen].log[step].map(function (l) { return l.replace('{D}', decision === 'held' ? 'held with a note' : 'approved'); });
      if (step === 4) L.push(decision === 'held' ? '  ~ held by a person' : '  + approved by a person');
      return L;
    }
    function render() {
      var s = STEPS[step];
      demo.setAttribute('data-demo-state', step === 0 ? 'proposed' : step === 3 ? 'review' : step === 4 ? (decision || 'approved') : s.name.toLowerCase());
      status.textContent = 'Step ' + (step + 1) + ' of 5 / ' + s.name;
      title.textContent = s.title;
      bodyEl.textContent = s.body;
      stages.forEach(function (li, i) { if (i === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      nextB.hidden = step >= 3; if (s.next) nextB.querySelector('span').textContent = s.next;
      yesB.hidden = noB.hidden = step !== 3;
      againB.hidden = step !== 4;
      typeLog(lines());
    }
    function typeLog(L) {
      clearInterval(typeTimer);
      log.setAttribute('aria-label', L.join(' '));
      var full = L.join('\n');
      var paint = function (n) {
        var txt = full.slice(0, n);
        log.innerHTML = esc(txt).replace(/\[flag\][^\n]*/g, '<span class="flag">$&</span>').replace(/(\+ approved[^\n]*|~ held[^\n]*)/g, '<span class="ok">$1</span>') + (n < full.length || true ? '<span class="caret" aria-hidden="true"></span>' : '');
      };
      if (reduced.matches) { paint(full.length); return; }
      var n = 0;
      typeTimer = setInterval(function () { n += 3; paint(n); if (n >= full.length) clearInterval(typeTimer); }, 16);
    }
    function drawPipe() {
      var segs = [];
      for (var i = 0; i < 5; i++) {
        segs.push(i === step ? (tk % 8 < 4 ? '[#]' : '[ ]') : i < step ? '[x]' : '[ ]');
        if (i < 4) segs.push('--------');
      }
      if (step > 0) {
        var total = step * 8, pos = tk % (total + 6);
        if (pos < total) { var si = Math.floor(pos / 8) * 2 + 1, a = segs[si].split(''); a[pos % 8] = 'o'; segs[si] = a.join(''); }
      }
      pipe.textContent = segs.join('');
    }
    clearInterval(pipeTimer);
    pipeTimer = setInterval(function () { if (!still()) { tk++; drawPipe(); } }, 110);
    function go(n) { step = Math.max(0, Math.min(4, n)); render(); drawPipe(); }
    nextB.addEventListener('click', function () { go(step + 1); });
    yesB.addEventListener('click', function () { decision = 'approved'; go(4); againB.focus(); });
    noB.addEventListener('click', function () { decision = 'held'; go(4); againB.focus(); });
    againB.addEventListener('click', function () { decision = null; go(0); nextB.focus(); });
    demo.querySelectorAll('[data-scenario]').forEach(function (b) {
      b.addEventListener('click', function () {
        scen = b.getAttribute('data-scenario'); decision = null;
        demo.querySelectorAll('[data-scenario]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        go(0);
      });
    });
    demo.addEventListener('keydown', function (e) {
      if (e.target.matches('input,textarea,select')) return;
      var k = e.key.toLowerCase();
      if (step === 3 && k === 'y') { e.preventDefault(); yesB.click(); }
      else if (step === 3 && k === 'n') { e.preventDefault(); noB.click(); }
      else if (k === 'arrowright' && step < 3) { e.preventDefault(); go(step + 1); }
      else if (k === 'arrowleft' && step > 0 && step < 4) { e.preventDefault(); go(step - 1); }
    });
    window.SerosDemo = { scenarios: Object.keys(SC), run: function (s) { if (SC[s]) { scen = s; decision = null; go(0); } return STEPS.map(function (x) { return x.name; }); } };
    go(0);
  })();
})();
