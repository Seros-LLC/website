/* Seros animated ASCII artwork.
   Local only: no storage, no network, no dependencies.
   Each piece is a pure frame function of time (seconds), so the same frame
   renders identically in the browser, in tests, and in the terminal player.

   Use it:
     <pre class="ascii" data-ascii-anim="laurel" aria-hidden="true"></pre>
   or call AsciiAnim.render('laurel', t) / AsciiAnim.mount(el, 'laurel').

   Decorative: mounted elements are hidden from assistive tech by the author,
   motion stops for prefers-reduced-motion, hidden tabs and offscreen elements. */
(function (global) {
  'use strict';

  function Canvas(w, h) {
    this.w = w; this.h = h; this.g = [];
    for (var y = 0; y < h; y++) { var row = []; for (var x = 0; x < w; x++) row.push(' '); this.g.push(row); }
  }
  Canvas.prototype.set = function (x, y, ch) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.g[y][x] = ch;
  };
  Canvas.prototype.toString = function () {
    return this.g.map(function (r) { return r.join('').replace(/\s+$/, ''); }).join('\n');
  };
  function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  /* Direction glyph for a vector. */
  function dirCh(dx, dy) {
    if (Math.abs(dy) > Math.abs(dx) * 1.8) return '|';
    if (Math.abs(dx) > Math.abs(dy) * 2.2) return '-';
    return (dx * dy < 0) ? '/' : '\\';
  }

  /* 1. Laurel wreath: a light runs around the leaves; the word sits in the ring. */
  function laurel(t) {
    var c = new Canvas(47, 17), cx = 23, cy = 8, rx = 17, ry = 5.6, leaves = 15;
    var nodes = [];
    /* Heavier leaves lie low; the ring thins toward the open top. */
    function leafWidth(d) { return 1.25 - 0.45 * d * d; }
    function point(side, d) {
      var a = Math.PI / 2 + side * d * 2.58;
      var sway = Math.sin(t * 1.2 + d * 5 + side * 1.3) * 0.3 * d;
      return { x: cx + (rx + sway) * Math.cos(a), y: cy + (ry + sway * 0.5) * Math.sin(a), ox: Math.cos(a), oy: Math.sin(a) };
    }
    for (var side = -1; side <= 1; side += 2) {
      for (var i = 0; i < leaves; i++) {
        var d = 0.03 + (i / (leaves - 1)) * 0.94;
        var o = point(side, d), o2 = point(side, d + 0.02);
        o.fx = o2.x - o.x; o.fy = o2.y - o.y; o.d = d; o.side = side;
        nodes.push(o);
      }
    }
    /* Direction glyph for a vector. */
    function dirCh(dx, dy) {
      if (Math.abs(dy) > Math.abs(dx) * 1.8) return '|';
      if (Math.abs(dx) > Math.abs(dy) * 2.2) return '-';
      return (dx * dy < 0) ? '/' : '\\';
    }
    var n = nodes.length;
    var glint = (t * 9) % n;
    nodes.forEach(function (o, idx) {
      var lw = leafWidth(o.d), px = o.x, py = o.y, ox = o.ox, oy = o.oy;
      c.set(px, py, ',');
      var lx = px + (ox * 1.4) * lw, ly = py + (oy * 1.05 - 0.25) * lw;
      var ix = px - (ox * 1.3) * lw, iy = py - (oy * 1.0 - 0.25) * lw;
      var lch = dirCh(o.fx + ox * 0.9, o.fy + oy * 0.9 - 0.5);
      var ich = dirCh(o.fx - ox * 0.9, o.fy - oy * 0.9 - 0.5);
      c.set(lx, ly, lch); c.set(ix, iy, ich);
      var dist = Math.abs(idx - glint);
      dist = Math.min(dist, n - dist);
      if (dist < 1.1) { c.set(lx, ly, '*'); c.set(ix, iy, '*'); }
      else if (dist < 2.3) { c.set(lx, ly, 'o'); }
    });
    /* Ribbon knot at the foot of the wreath. */
    var ry2 = Math.round(cy + ry + 1);
    var knot = ['\\', '_', '_', '_', '_', '_', '_', '/'];
    var kx = cx - 4;
    knot.forEach(function (ch, k) { c.set(kx + k, ry2, ch); });
    /* Word in the ring. */
    var word = 'SEROS', wx = cx - 2;
    for (var k2 = 0; k2 < word.length; k2++) c.set(wx + k2, cy, word[k2]);
    /* Slow breath marks above and below the word. */
    var br = Math.sin(t * 2.2) > 0.2 ? '+' : '.';
    c.set(cx, cy - 2, br); c.set(cx, cy + 2, br);
    return c.toString();
  }

  /* 2. Aqueduct: flowing channel on top, leaking drops under the arches. */
  function aqueduct(t) {
    var W = 61, H = 14, c = new Canvas(W, H);
    var x, y, i;
    var WATER = ' ~-=*';
    for (x = 1; x < W - 1; x++) {
      c.set(x, 2, '=');
      var v = Math.sin(x * 0.55 - t * 5) + 0.6 * Math.sin(x * 0.23 - t * 3.1);
      var idx = clamp(Math.floor((v + 1.6) / 3.2 * WATER.length), 0, WATER.length - 1);
      var ch = WATER[idx];
      if (hash(x, Math.floor(t * 6)) > 0.93) ch = 'o';
      c.set(x, 3, ch);
      c.set(x, 4, '=');
    }
    c.set(0, 2, '['); c.set(W - 1, 2, ']');
    c.set(0, 4, '['); c.set(W - 1, 4, ']');
    var arches = [10, 23, 36, 49];
    for (y = 5; y <= 12; y++) {
      for (x = 1; x < W - 1; x++) {
        var open = false;
        for (i = 0; i < arches.length; i++) {
          var ax = arches[i], dx = x - ax;
          if (y >= 8) { if (Math.abs(dx) <= 4) open = true; }
          else if (dx * dx + (y - 8) * (y - 8) <= 4.6 * 4.6) open = true;
        }
        if (open) continue;
        if (y === 5 || y === 8 || y === 12) c.set(x, y, '=');
        else if (x % 7 === 0) c.set(x, y, ':');
        else c.set(x, y, '#');
      }
    }
    /* Falling drops inside two arches. */
    for (i = 0; i < 2; i++) {
      var dxp = arches[i * 3] + (i ? 1 : -1);
      var ph = (t * 1.5 + i * 0.5) % 1;
      var dy = Math.floor(6 + ph * 7);
      c.set(dxp, dy, ph < 0.2 ? ':' : ph < 0.5 ? "'" : '.');
    }
    /* Two birds drifting over the top. */
    for (i = 0; i < 2; i++) {
      var bx = (t * 5 + i * 29) % (W + 8) - 4;
      var by = i === 0 ? 0 : 1;
      var flap = Math.floor(t * 4 + i) % 2 ? 'v' : '^';
      c.set(bx, by, flap);
      if (Math.floor(t * 4 + i) % 2) c.set(bx - 1, by, '^'), c.set(bx + 1, by, '^');
    }
    return c.toString();
  }

  /* 3. Hourglass: sand drains from the top bulb into a growing pile, then flips. */
  function hourglass(t) {
    var W = 35, H = 15, c = new Canvas(W, H), cx = 17;
    var x, y;
    for (x = cx - 9; x <= cx + 9; x++) {
      c.set(x, 0, x === cx - 9 || x === cx + 9 ? '+' : '-');
      c.set(x, 14, x === cx - 9 || x === cx + 9 ? '+' : '-');
    }
    for (y = 1; y <= 13; y++) { c.set(cx - 9, y, '|'); c.set(cx + 9, y, '|'); }
    var T = 6, ph = (t % T) / T;
    var hwAt = function (yy) {
      var d = Math.abs(yy - 7);
      return Math.round(6 * Math.pow(d / 6, 0.72));
    };
    var topSurface = 1 + ph * 5.6;          /* sand line moves down from row 1 to row 6 */
    var pileTop = 13 - ph * 5.4;            /* pile rises from the bottom */
    for (y = 1; y <= 13; y++) {
      var hw = hwAt(y);
      var lx = cx - hw - 1, rx2 = cx + hw + 1;
      var lc, rc;
      if (y < 7) { lc = '\\'; rc = '/'; }
      else if (y > 7) { lc = '/'; rc = '\\'; }
      else { lc = ')'; rc = '('; }
      c.set(lx, y, lc); c.set(rx2, y, rc);
      for (x = cx - hw; x <= cx + hw; x++) {
        if (y < 7 && y >= topSurface) {
          var edge = y - topSurface;
          if (edge < 0.6 && hash(x, y) < 0.45) continue;
          var dens = 1 - (y - 1) / 6;
          c.set(x, y, dens > 0.66 ? '#' : dens > 0.33 ? ':' : '.');
        }
        if (y > 7 && y >= pileTop) {
          var wPile = Math.max(1, Math.round((y - pileTop + 1) * 1.35));
          if (Math.abs(x - cx) <= wPile) {
            var dp = 1 - (13 - y) / 6;
            c.set(x, y, dp > 0.5 ? '#' : dp > 0.22 ? ':' : '.');
          }
        }
      }
    }
    /* Falling stream from the neck to the pile. */
    var streamEnd = Math.max(8, Math.min(13, Math.ceil(pileTop) - 1));
    for (y = 7; y <= streamEnd; y++) {
      var tc = Math.floor(t * 14 + y * 2) % 4;
      c.set(cx, y, ['|', ':', '.', "'"][tc > 3 ? 3 : tc]);
    }
    /* Brief glint before the flip. */
    if (ph > 0.93) {
      for (y = 1; y <= 13; y++) for (x = cx - 8; x <= cx + 8; x++) {
        if (c.g[y][x] !== ' ' && hash(x + t * 30, y) > 0.86) c.set(x, y, '*');
      }
    }
    return c.toString();
  }

  /* 4. Armillary: three projected rings turn around a fixed axis, stars twinkle. */
  function armillary(t) {
    var W = 45, H = 17, c = new Canvas(W, H), cx = 22, cy = 8;
    var R = 7.4, RY = 3.7, x, y, i, k;
    /* Outer sphere, drawn per grid cell so every frame is exact. */
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var dx = (x - cx) / R, dy = (y - cy) / RY, rr = Math.sqrt(dx * dx + dy * dy);
      if (Math.abs(rr - 1) > 0.155) continue;
      var gx = dx / rr, gy = dy / rr;
      if (Math.abs(gy) > 0.86) c.set(x, y, '-');
      else if (Math.abs(gx) > 0.86) c.set(x, y, '|');
      else c.set(x, y, (-gy * gx > 0) ? '\\' : '/');
    }
    
    /* Vertical axis. */
    for (y = cy - 5; y <= cy + 5; y++) if (!c.g[y][cx] || c.g[y][cx] === ' ') c.set(cx, y, '|');
    c.set(cx, cy - 6, '+'); c.set(cx, cy + 6, '+');
    /* Turning rings: an equatorial band and a polar ring, projected flat. */
    function ring(tilt, spin, rScale, nearCh, farCh, body) {
      var r = R * rScale, ry = RY * rScale;
      for (var j = 0; j < 190; j++) {
        var a = j / 190 * Math.PI * 2;
        var vx = Math.cos(a + spin);
        var vy = Math.sin(a + spin) * Math.cos(tilt);
        var vz = Math.sin(a + spin) * Math.sin(tilt);
        c.set(cx + r * vx, cy + ry * vy, vz >= 0 ? nearCh : farCh);
      }
      if (body) {
        var ab = spin + t * 1.25;
        var bx = Math.cos(ab), by = Math.sin(ab) * Math.cos(tilt), bz = Math.sin(ab) * Math.sin(tilt);
        c.set(cx + r * bx, cy + ry * by, bz >= 0 ? '*' : '+');
      }
    }
    ring(0.45 + 0.35 * Math.sin(t * 0.5), t * 0.2, 0.84, '=', '.', true);
    ring(1.45 + 0.25 * Math.cos(t * 0.4), 1.2 + t * 0.15, 0.7, 'o', ':', false);
    /* Fixed stars, twinkling. */
    for (i = 0; i < 16; i++) {
      var stx = Math.floor(hash(i, 1) * W);
      var sty = Math.floor(hash(i, 2) * H);
      if (c.g[sty][stx] !== ' ') continue;
      var b = Math.sin(t * 2.1 + i * 1.7);
      c.set(stx, sty, b > 0.55 ? '*' : b > -0.2 ? '+' : '.');
    }
    return c.toString();
  }

  /* 5. Torch: a breathing flame, a bronze bowl and rising sparks. */
  function torch(t) {
    var W = 35, H = 17, c = new Canvas(W, H), cx = 17, x, y, i;
    /* Bowl and stem. */
    c.set(cx - 6, 12, '\\');
    for (x = cx - 5; x <= cx + 4; x++) c.set(x, 12, '_');
    c.set(cx + 5, 12, '/');
    c.set(cx - 4, 13, '\\');
    for (x = cx - 3; x <= cx + 2; x++) c.set(x, 13, '_');
    c.set(cx + 3, 13, '/');
    for (y = 14; y <= 15; y++) { c.set(cx - 2, y, '|'); c.set(cx + 2, y, '|'); }
    c.set(cx - 2, 16, '|'); c.set(cx - 1, 16, '_'); c.set(cx, 16, '_'); c.set(cx + 1, 16, '_'); c.set(cx + 2, 16, '|');
    /* Flame: a breathing body with a wandering tongue. */
    var RAMP = ['.', '.', ':', ':', '+', '+', '*', '*', '#', '#'];
    for (y = 1; y <= 11; y++) {
      var u = (11 - y) / 10;
      var baseW = 4.4 * Math.pow(Math.sin(Math.PI * (0.16 + 0.78 * u)), 0.65);
      var w = baseW * (1 + 0.1 * Math.sin(t * 9 + y * 1.3));
      var xc = cx + Math.sin(t * 3.1 + u * 2.2) * 1.6 * u + Math.sin(t * 5.3 + u * 4) * 0.6 * u;
      var flick = 0.88 + 0.12 * Math.sin(t * 12 + y * 2.1);
      for (x = Math.floor(xc - w); x <= Math.ceil(xc + w); x++) {
        var rel = Math.abs(x - xc) / Math.max(0.6, w);
        if (rel > 1) continue;
        var dens = (1 - rel * rel * 0.9) * (1.06 - 0.34 * u) * flick;
        dens += (hash(x, y + Math.floor(t * 12)) - 0.5) * 0.2;
        if (dens <= 0.08) continue;
        var ci = clamp(Math.round(dens * (RAMP.length - 1)), 0, RAMP.length - 1);
        c.set(x, y, RAMP[ci]);
      }
    }
    c.set(Math.round(cx + Math.sin(t * 3.1) * 1.2), 1, '^');
    /* Sparks. */
    for (i = 0; i < 12; i++) {
      var life = (t * 0.5 + i * 0.173 + hash(i, 3) * 0.3) % 1;
      var sy = Math.round(10 - life * 10);
      var sx2 = Math.round(cx + Math.sin(i * 7.3 + life * 6) * (2 + life * 6) + (hash(i, 1) - 0.5) * 2);
      if (sy >= 0) c.set(sx2, sy, life < 0.34 ? '*' : life < 0.68 ? '+' : '.');
    }
    return c.toString();
  }

  /* 6. Galley: a trireme rows through moving water; oars sweep and a pennant flies. */
  function galley(t) {
    var W = 63, H = 15, c = new Canvas(W, H), x, y, i;
    var WATER = ' .:-=+*';
    var mast = 38;
    for (y = 1; y <= 8; y++) c.set(mast, y, '|');
    var pen = Math.sin(t * 5);
    c.set(mast + 1, 0, pen > 0.3 ? '~' : pen > -0.4 ? '>' : '-');
    if (pen > 0.3) c.set(mast + 2, 0, '>');
    if (pen > 0.6) c.set(mast + 3, 0, '~');
    /* Square sail with ribs. */
    for (x = mast - 7; x <= mast + 7; x++) { c.set(x, 1, '='); c.set(x, 5, '='); }
    c.set(mast - 7, 1, '+'); c.set(mast + 7, 1, '+'); c.set(mast - 7, 5, '+'); c.set(mast + 7, 5, '+');
    for (y = 2; y <= 4; y++) {
      c.set(mast - 7, y, '|'); c.set(mast + 7, y, '|');
      for (x = mast - 5; x <= mast + 5; x += 2) c.set(x, y, ':');
    }
    /* Oars sweep in and out below the hull. */
    for (i = 0; i < 9; i++) {
      var ox = 18 + i * 4;
      var dx = Math.round(Math.sin(t * 3.4 + i * 0.55) * 1.6);
      var ch = dx < 0 ? '/' : dx > 0 ? '\\' : '|';
      c.set(ox, 11, ch);
      if (dx !== 0) c.set(ox + dx * 0.6, 11, ch);
    }
    /* Deck and curved hull. */
    c.set(11, 7, '\\');
    for (x = 12; x <= 52; x++) c.set(x, 7, '_');
    c.set(53, 7, '/');
    var L = [10, 13, 17], R = [54, 50, 45];
    for (y = 8; y <= 10; y++) {
      var k = y - 8, lx = L[k], rx = R[k];
      for (x = lx + 1; x < rx; x++) {
        if (y === 8) c.set(x, y, '=');
        else if (y === 9) c.set(x, y, x % 3 === 0 ? ':' : '#');
        else c.set(x, y, x % 2 === 0 ? ':' : '.');
      }
      c.set(lx, y, y === 8 ? '/' : '\\');
      c.set(rx, y, y === 8 ? '\\' : '/');
    }
    /* Ram at the bow and rising stern post. */
    c.set(55, 8, '>'); c.set(56, 8, '='); c.set(57, 8, '>');
    c.set(11, 6, '\\'); c.set(10, 5, '\\'); c.set(9, 4, '\\'); c.set(8, 3, '\\'); c.set(7, 2, '_'); c.set(8, 1, '/');
    /* Water. */
    for (y = 12; y <= 14; y++) {
      for (x = 0; x < W; x++) {
        var v = Math.sin(x * 0.42 - t * (4.2 - y * 0.5) + y * 1.7) + 0.7 * Math.sin(x * 0.17 + t * 1.6 + y);
        var idx = clamp(Math.floor((v + 1.7) / 3.4 * WATER.length), 0, WATER.length - 1);
        var wch = WATER[idx];
        if (y === 12 && hash(x, Math.floor(t * 5)) > 0.955) wch = 'o';
        if (y === 14 && wch !== ' ') wch = wch === '*' ? '+' : wch;
        c.set(x, y, wch);
      }
    }
    /* Two gulls. */
    for (i = 0; i < 2; i++) {
      var bx = (t * 4 + i * 31) % (W + 8) - 4, by = i === 0 ? 1 : 2;
      if (bx > 1 && bx < W - 2) {
        if (Math.floor(t * 4 + i) % 2) { c.set(bx, by, '^'); c.set(bx - 1, by + 1, 'v'); c.set(bx + 1, by + 1, 'v'); }
        else { c.set(bx, by, 'v'); c.set(bx - 1, by - 1, '^'); c.set(bx + 1, by - 1, '^'); }
      }
    }
    return c.toString();
  }

  /* 7. Fountain: water arcs from a nozzle into a rippling basin. */
  function fountain(t) {
    var W = 45, H = 17, c = new Canvas(W, H), cx = 22, x, y, i;
    /* Basin. */
    c.set(6, 13, '\\'); for (x = 7; x <= 37; x++) c.set(x, 13, '_'); c.set(38, 13, '/');
    c.set(7, 14, '|'); c.set(37, 14, '|');
    for (x = 8; x <= 36; x++) {
      var v = Math.sin(x * 0.55 - t * 4) + 0.5 * Math.sin(x * 0.22 + t * 2.1);
      c.set(x, 14, v > 0.65 ? '~' : v > 0.1 ? '-' : v > -0.5 ? '.' : ' ');
    }
    c.set(10, 15, '\\'); for (x = 11; x <= 33; x++) c.set(x, 15, '_'); c.set(34, 15, '/');
    c.set(14, 16, '\\'); for (x = 15; x <= 29; x++) c.set(x, 16, '_'); c.set(30, 16, '/');
    /* Nozzle bowl. */
    for (y = 11; y <= 12; y++) { c.set(cx - 2, y, '|'); c.set(cx + 2, y, '|'); }
    c.set(cx - 3, 11, '\\'); for (x = cx - 2; x <= cx + 2; x++) c.set(x, 11, '_'); c.set(cx + 3, 11, '/');
    /* Water arcs: ballistic particles, seeded so every frame is repeatable. */
    for (i = 0; i < 110; i++) {
      var x0 = cx + (hash(i, 0) - 0.5) * 1.2, y0 = 10.6;
      var vx = (hash(i, 1) - 0.5) * 9.4, vy = 8.6 + hash(i, 2) * 6.4, g = 12.0;
      var fall = (vy + Math.sqrt(vy * vy + 2 * g * 2.8)) / g;
      var age = (t + hash(i, 3) * fall) % fall;
      var px = x0 + vx * age, py = y0 - vy * age + 0.5 * g * age * age;
      if (py > 13.35) continue;
      var u = age / fall;
      var ch = u < 0.14 ? "'" : u < 0.38 ? (hash(i, 4) > 0.5 ? '.' : ':') : u < 0.74 ? (hash(i, 5) > 0.4 ? 'o' : ':') : (hash(i, 6) > 0.5 ? ':' : '.');
      if (py < 3.6 && hash(i, 7) > 0.6) ch = '*';
      c.set(px, py, ch);
    }
    /* Central jet. */
    for (y = 3; y <= 10; y++) {
      var uu = (10 - y) / 7;
      var jx = cx + Math.sin(t * 5.2 - y * 0.85) * 0.9 * uu;
      c.set(jx, y, y <= 3 ? "'" : y <= 5 ? (hash(Math.floor(y), Math.floor(t * 8)) > 0.5 ? '*' : 'o') : y <= 7 ? ':' : '|');
    }
    /* Ripples spreading on the basin surface. */
    for (i = 0; i < 5; i++) {
      var a = (t * 0.9 + i * 0.2) % 1;
      var side = i % 2 ? 1 : -1;
      c.set(cx + side * (3 + a * 13), 14, 'o');
    }
    return c.toString();
  }

  /* 8. Eclipse: the moon crosses the sun; corona shimmer and stars at totality. */
  function eclipse(t) {
    var W = 49, H = 17, c = new Canvas(W, H), cx = 24, cy = 8, R = 6.0, x, y, i;
    var ph = (t % 10) / 10;
    var mx = cx + (ph * 2 - 1) * 17, my = cy + (ph * 2 - 1) * 0.8;
    var cover = clamp(1 - Math.abs(mx - cx) / (R + 1.2), 0, 1);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var dx = x - cx, dy = (y - cy) * 2.05;
      var d = Math.sqrt(dx * dx + dy * dy);
      var mdx = x - mx, mdy = (y - my) * 2.05;
      var dm = Math.sqrt(mdx * mdx + mdy * mdy);
      if (d <= R) {
        if (dm <= R - 0.18) continue;
        if (dm <= R) c.set(x, y, '.');
        else if (dm <= R + 0.55) c.set(x, y, '*');
        else c.set(x, y, d > R - 1 ? '#' : '@');
        continue;
      }
      if (cover > 0.04 && d <= R + 3.6) {
        var ang = Math.atan2(dy, dx);
        var wob = 0.5 + 0.5 * Math.sin(ang * 13 + t * 2.6) * Math.sin(ang * 7 - t * 1.7);
        var len = 0.8 + 2.6 * cover * cover * (0.35 + wob);
        if (d <= R + len) {
          var rel = (d - R) / len;
          var base = dirCh(Math.cos(ang), Math.sin(ang));
          c.set(x, y, rel < 0.22 ? '*' : rel < 0.55 ? base : rel < 0.8 ? '+' : '.');
        }
      }
    }
    /* Diamond-ring bead at the sun limb away from the moon. */
    if (Math.abs(mx - cx) < R + 1.6) {
      var side2 = mx < cx ? 1 : -1;
      c.set(cx + side2 * R, cy, '*'); c.set(cx + side2 * (R - 1), cy, '#');
    }
    /* Stars come out as the light drops. */
    for (i = 0; i < 24; i++) {
      var sx = Math.floor(hash(i, 11) * W), sy = Math.floor(hash(i, 12) * H);
      if (c.g[sy][sx] !== ' ') continue;
      var b = Math.sin(t * 2.2 + i * 1.6) * 0.5 + 0.5;
      if (b > 0.78 - cover * 0.6) c.set(sx, sy, (cover > 0.5 && b > 0.55) ? '*' : '+');
    }
    return c.toString();
  }

  /* 9. Pharos: a lighthouse turns its beam over a night sea. */
  function pharos(t) {
    var W = 49, H = 17, c = new Canvas(W, H), cx = 24, x, y, i;
    var RAMP = ' .:-=+*#%@';
    var sx = cx, sy = 3.5;
    /* Stars. */
    for (i = 0; i < 16; i++) {
      var stx = Math.floor(hash(i, 1) * W), sty = 1 + Math.floor(hash(i, 2) * 10);
      var b = Math.sin(t * 1.8 + i * 1.3);
      if (sty < 12) c.set(stx, sty, b > 0.5 ? '*' : b > -0.3 ? '+' : '.');
    }
    /* Rotating beam: two opposite cones around the lantern. */
    var A = t * 1.15;
    for (y = 0; y <= 12; y++) for (x = 0; x < W; x++) {
      var dx = x - sx, dy = (y - sy) * 2.05;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 3.2 || dist > 19) continue;
      var ang = Math.atan2(dy, dx);
      var val = 0;
      for (var k = 0; k < 2; k++) {
        var diff = ang - (A + k * Math.PI);
        while (diff > Math.PI) diff -= 2 * Math.PI;
        while (diff < -Math.PI) diff += 2 * Math.PI;
        var v = Math.exp(-(diff * diff) / (2 * 0.15 * 0.15)) * Math.exp(-dist / 12);
        if (v > val) val = v;
      }
      if (val > 0.1 && c.g[y][x] === ' ') {
        var ci = clamp(Math.round(val * 9), 1, 9);
        c.set(x, y, RAMP[ci]);
      }
    }
    /* Water. */
    var WATER = ' .:-=+*';
    for (y = 14; y <= 16; y++) for (x = 0; x < W; x++) {
      var wv = Math.sin(x * 0.5 - t * 3.4 + y * 1.9) + 0.6 * Math.sin(x * 0.2 + t * 1.5 + y * 2);
      var idx = clamp(Math.floor((wv + 1.6) / 3.2 * WATER.length), 0, WATER.length - 1);
      var wch = WATER[idx];
      if (y === 14 && hash(x, Math.floor(t * 5)) > 0.95) wch = 'o';
      if (y === 16 && wch !== ' ') wch = '.';
      c.set(x, y, wch);
    }
    /* Island rock. */
    c.set(15, 13, '/');
    for (x = 16; x <= 32; x++) c.set(x, 13, hash(x, 2) > 0.72 ? '#' : '=');
    c.set(33, 13, '\\');
    /* Tapered tower. */
    for (y = 6; y <= 12; y++) {
      var hw = Math.round(2.2 + (y - 6) * 0.72);
      var lx = cx - hw, rx = cx + hw;
      c.set(lx, y, '/'); c.set(rx, y, '\\');
      for (x = lx + 1; x < rx; x++) {
        if (y === 8 || y === 11) c.set(x, y, '=');
        else if (y === 12) c.set(x, y, x === cx - 1 ? '[' : x === cx ? '#' : x === cx + 1 ? ']' : '.');
        else if (y === 9 && Math.abs(x - cx) <= 1) c.set(x, y, x === cx ? 'o' : ' ');
        else c.set(x, y, ((x + y) % 4 === 0) ? ':' : '.');
      }
    }
    /* Lantern room. */
    c.set(cx - 2, 2, '/'); c.set(cx - 1, 1, '/'); c.set(cx, 0, '_'); c.set(cx + 1, 1, '\\'); c.set(cx + 2, 2, '\\');
    for (y = 3; y <= 4; y++) { c.set(cx - 2, y, '|'); c.set(cx + 2, y, '|'); c.set(cx - 1, y, ' '); c.set(cx + 1, y, ' '); }
    c.set(cx - 3, 5, '+'); for (x = cx - 2; x <= cx + 2; x++) c.set(x, 5, '='); c.set(cx + 3, 5, '+');
    var flame = Math.floor(t * 9) % 3;
    c.set(cx, 3, flame === 0 ? '*' : flame === 1 ? '#' : '*');
    c.set(cx, 4, flame === 0 ? '#' : '*');
    return c.toString();
  }

  /* 10. Aquila: the legion eagle beats its wings above SPQR. */
  function aquila(t) {
    var W = 47, H = 17, c = new Canvas(W, H), cx = 23, x, y, i;
    /* Wings: eleven primary feathers per side, fanned by a slow flap. */
    for (var side = -1; side <= 1; side += 2) {
      for (var j = 0; j < 11; j++) {
        var a = -0.8 + j * 0.135 + Math.sin(t * 2.2) * 0.13 + Math.sin(t * 2.2 - j * 0.28) * 0.05;
        var L = 8 + j * 0.72;
        var sx0 = cx + side * 1.8, sy0 = 5.5 - j * 0.08;
        var prevX = null, prevY = null;
        for (var k = 3.2; k <= L; k += 0.45) {
          var px = sx0 + side * Math.cos(a) * k;
          var py = sy0 + Math.sin(a) * k * 0.62;
          if (px < 1 || px > W - 2 || py < 1 || py > 13) break;
          c.set(px, py, k > L - 0.5 ? "'" : prevX === null ? ',' : dirCh(px - prevX, py - prevY));
          prevX = px; prevY = py;
        }
      }
    }
    /* Body and head. */
    var body = [[4, 1], [5, 2], [6, 3], [7, 3], [8, 2], [9, 1]];
    for (i = 0; i < body.length; i++) {
      var yy = body[i][0], hw = body[i][1];
      for (x = cx - hw; x <= cx + hw; x++) c.set(x, yy, Math.abs(x - cx) === hw ? ':' : '#');
    }
    c.set(cx - 1, 2, '('); c.set(cx, 2, 'o'); c.set(cx + 1, 2, '>'); c.set(cx - 1, 3, '#');
    /* Tail. */
    c.set(cx - 2, 10, '/'); c.set(cx - 1, 10, '|'); c.set(cx, 10, '|'); c.set(cx + 1, 10, '|'); c.set(cx + 2, 10, '\\');
    c.set(cx - 2, 11, "'"); c.set(cx, 11, "'"); c.set(cx + 2, 11, "'");
    /* Standard bar and letters. */
    for (x = cx - 5; x <= cx + 5; x++) c.set(x, 14, '=');
    var txt = 'S P Q R';
    for (i = 0; i < txt.length; i++) c.set(cx - 3 + i, 15, txt[i]);
    return c.toString();
  }

  /* 11. Inscription: SEROS resolves out of noise, holds, then crumbles; loops. */
  function inscription(t) {
    var W = 43, H = 13, c = new Canvas(W, H), x, y, i;
    var GLYPHS = {
      S: ['.###.', '#...#', '#....', '.###.', '....#', '#...#', '.###.'],
      E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
      R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
      O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.']
    };
    var word = 'SEROS', gw = 5, gap = 1, total = word.length * gw + (word.length - 1) * gap;
    var x0 = Math.floor((W - total) / 2), y0 = 2;
    var ph = t % 9;
    var noise = '.:+=*#%@IVX';
    var frame = Math.floor(t * 16);
    var cells = [];
    for (i = 0; i < word.length; i++) {
      var g = GLYPHS[word[i]];
      for (y = 0; y < 7; y++) for (x = 0; x < 5; x++) {
        if (g[y][x] === '#') cells.push({ x: x0 + i * (gw + gap) + x, y: y0 + y, gx: i * (gw + gap) + x });
      }
    }
    var glintX = x0 + ((t * 13) % (total + 12)) - 6;
    for (i = 0; i < cells.length; i++) {
      var q = cells[i], ch = ' ';
      if (ph < 7) {
        var resolve = 0.25 + (q.gx / total) * 1.9 + hash(q.x, q.y) * 1.1;
        if (ph < resolve) ch = noise[Math.floor(hash(q.x * 3 + frame, q.y * 7) * noise.length)];
        else ch = Math.abs(q.x - glintX) < 0.9 ? '@' : '#';
      } else {
        var th = (ph - 7) / 2;
        if (hash(q.x, q.y + 31) < th * 1.15) ch = ' ';
        else if (ph > 7.8 && hash(q.x + frame * 3, q.y) < th * 1.4 && hash(q.x, q.y + 7) < th) ch = noise[Math.floor(hash(q.x + frame, q.y * 5) * 6)];
        else ch = '#';
      }
      c.set(q.x, q.y, ch);
    }
    /* Rule under the word. */
    var ry = y0 + 8;
    c.set(x0 - 1, ry, '['); c.set(x0 + total, ry, ']');
    for (x = x0; x < x0 + total; x++) {
      var qch = (x - x0) % 2 === 0 ? '=' : '-';
      if (ph < 7 && Math.abs(x - glintX) < 1) qch = '*';
      if (ph >= 7 && hash(x, ry + frame) > (ph - 7) / 2) qch = ' ';
      c.set(x, ry, qch);
    }
    return c.toString();
  }

  var PIECES = {
    laurel: { title: 'Laurel', cols: 47, rows: 17, frame: laurel },
    aqueduct: { title: 'Aqueduct', cols: 61, rows: 14, frame: aqueduct },
    hourglass: { title: 'Hourglass', cols: 35, rows: 15, frame: hourglass },
    armillary: { title: 'Armillary', cols: 45, rows: 17, frame: armillary },
    torch: { title: 'Torch', cols: 35, rows: 17, frame: torch },
    galley: { title: 'Galley', cols: 63, rows: 15, frame: galley },
    fountain: { title: 'Fountain', cols: 45, rows: 17, frame: fountain },
    eclipse: { title: 'Eclipse', cols: 49, rows: 17, frame: eclipse },
    pharos: { title: 'Pharos', cols: 49, rows: 17, frame: pharos },
    aquila: { title: 'Aquila', cols: 47, rows: 17, frame: aquila },
    inscription: { title: 'Inscription', cols: 43, rows: 13, frame: inscription }
  };

  function render(name, t) {
    var p = PIECES[name];
    if (!p) return '';
    return p.frame(typeof t === 'number' ? t : 0);
  }
  function names() { return Object.keys(PIECES); }
  function info(name) {
    var p = PIECES[name]; if (!p) return null;
    return { title: p.title, cols: p.cols, rows: p.rows };
  }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function shade(ch) {
    if (ch === ' ') return '';
    if ('*#%@'.indexOf(ch) >= 0) return 'a2';
    if ('+=:;-/\\|_~<>"\'()[]'.indexOf(ch) >= 0) return 'a1';
    if ('.,`^o'.indexOf(ch) >= 0) return 'a0';
    return '';
  }
  /* Convert a frame to HTML with density classes a0 / a1 / a2 (see .ascii in styles.css). */
  function toHtml(text) {
    var out = '', cls = null, run = '';
    function flush() {
      if (!run) return;
      out += cls ? '<span class="' + cls + '">' + esc(run) + '</span>' : esc(run);
      run = '';
    }
    for (var i = 0; i < text.length; i++) {
      var ch = text[i], k = shade(ch);
      if (k !== cls) { flush(); cls = k; }
      run += ch;
    }
    flush();
    return out;
  }

  /* ---------- Browser mounting ---------- */
  function canUseDom() { return typeof document !== 'undefined' && typeof window !== 'undefined'; }
  var viewers = [];
  function still() {
    if (!canUseDom()) return true;
    if (document.documentElement.classList.contains('motion-paused')) return true;
    return document.hidden || (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function mount(el, name, opts) {
    if (!canUseDom() || !el) return null;
    name = name || el.getAttribute('data-ascii-anim');
    if (!PIECES[name]) return null;
    opts = opts || {};
    var fps = Number(el.getAttribute('data-fps')) || opts.fps || 10;
    var interval = 1000 / Math.max(1, Math.min(30, fps));
    var start = (typeof opts.start === 'number') ? opts.start : (Number(el.getAttribute('data-start')) || 0);
    var v = { el: el, name: name, visible: true, last: 0, raf: 0 };
    function draw(now) {
      var t = start + (now || 0) / 1000;
      el.innerHTML = toHtml(render(v.name, t));
    }
    function tick(now) {
      v.raf = 0;
      if (!v.visible) return;
      if (still()) { v.last = now; return; }
      if (!v.last) v.last = now;
      if (now - v.last >= interval) { v.last = now; draw(now); }
      v.raf = requestAnimationFrame(tick);
    }
    function play() { if (!v.raf && v.visible && !still()) { v.last = 0; v.raf = requestAnimationFrame(tick); } }
    function redrawStill() {
      if (still() || !v.visible) el.innerHTML = toHtml(render(v.name, start));
    }
    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(function (es) {
        v.visible = es[0].isIntersecting;
        if (v.visible) { if (still()) redrawStill(); else play(); }
      }).observe(el);
    }
    v.start = play; v.stop = function () { if (v.raf) cancelAnimationFrame(v.raf); v.raf = 0; };
    viewers.push(v);
    el.innerHTML = toHtml(render(v.name, start));
    if (still()) el.innerHTML = toHtml(render(v.name, start)); else play();
    return v;
  }
  function boot() {
    if (!canUseDom()) return;
    var list = document.querySelectorAll('[data-ascii-anim]');
    for (var i = 0; i < list.length; i++) {
      if (!list[i].getAttribute('data-ascii-ready')) {
        list[i].setAttribute('data-ascii-ready', '1');
        mount(list[i]);
      }
    }
  }
  if (canUseDom()) {
    var reduced = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;
    if (reduced && reduced.addEventListener) reduced.addEventListener('change', function () {
      viewers.forEach(function (v) { if (still()) { v.stop(); v.el.innerHTML = toHtml(render(v.name, v.start || 0)); } else v.start(); });
    });
    document.addEventListener('visibilitychange', function () {
      if (still()) viewers.forEach(function (v) { v.stop(); v.el.innerHTML = toHtml(render(v.name, 0)); });
      else viewers.forEach(function (v) { v.start(); });
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  }

  var api = { names: names, info: info, render: render, frame: render, toHtml: toHtml, mount: mount, boot: boot, pieces: PIECES };
  global.AsciiAnim = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
