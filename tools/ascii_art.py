#!/usr/bin/env python3
"""Seros animated ASCII artwork for terminals and future programs.

Same eleven pieces as assets/ascii-anim.js (laurel, aqueduct, hourglass,
armillary, torch, galley, fountain, eclipse, pharos, aquila, inscription).
Every frame is a pure function of time in seconds:

    from ascii_art import render, names
    print(render("hourglass", 1.5))

Run it:
    python3 tools/ascii_art.py                 # play all pieces
    python3 tools/ascii_art.py torch laurel    # play chosen pieces
    python3 tools/ascii_art.py --once laurel   # one frame, then exit
    python3 tools/ascii_art.py --list

No dependencies. Nothing is stored or fetched. Uses only ANSI colour codes.
"""
import argparse
import math
import os
import sys
import time


def _hash(x, y):
    h = math.sin(x * 127.1 + y * 311.7) * 43758.5453
    return h - math.floor(h)


def _clamp(v, lo, hi):
    return lo if v < lo else hi if v > hi else v


def _round(v):
    return int(math.floor(v + 0.5))


def _dir_ch(dx, dy):
    if abs(dy) > abs(dx) * 1.8:
        return '|'
    if abs(dx) > abs(dy) * 2.2:
        return '-'
    return '/' if dx * dy < 0 else '\\'


class Canvas:
    def __init__(self, w, h):
        self.w = w
        self.h = h
        self.g = [[' '] * w for _ in range(h)]

    def set(self, x, y, ch):
        x = _round(x)
        y = _round(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.g[y][x] = ch

    def toString(self):
        return '\n'.join(''.join(row).rstrip() for row in self.g)


def laurel(t):
    c = Canvas(47, 17)
    cx, cy, rx, ry, leaves = 23, 8, 17, 5.6, 15

    def leaf_width(d):
        return 1.25 - 0.45 * d * d

    def point(side, d):
        a = math.pi / 2 + side * d * 2.58
        sway = math.sin(t * 1.2 + d * 5 + side * 1.3) * 0.3 * d
        return [cx + (rx + sway) * math.cos(a), cy + (ry + sway * 0.5) * math.sin(a),
                math.cos(a), math.sin(a)]

    nodes = []
    for side in (-1, 1):
        for i in range(leaves):
            d = 0.03 + (i / (leaves - 1)) * 0.94
            o = point(side, d)
            o2 = point(side, d + 0.02)
            nodes.append({'x': o[0], 'y': o[1], 'ox': o[2], 'oy': o[3],
                          'fx': o2[0] - o[0], 'fy': o2[1] - o[1], 'd': d})

    def dir_ch(dx, dy):
        if abs(dy) > abs(dx) * 1.8:
            return '|'
        if abs(dx) > abs(dy) * 2.2:
            return '-'
        return '/' if dx * dy < 0 else '\\'

    n = len(nodes)
    glint = (t * 9) % n
    for idx, o in enumerate(nodes):
        lw = leaf_width(o['d'])
        px, py, ox, oy = o['x'], o['y'], o['ox'], o['oy']
        c.set(px, py, ',')
        lx, ly = px + (ox * 1.4) * lw, py + (oy * 1.05 - 0.25) * lw
        ix, iy = px - (ox * 1.3) * lw, py - (oy * 1.0 - 0.25) * lw
        lch = dir_ch(o['fx'] + ox * 0.9, o['fy'] + oy * 0.9 - 0.5)
        ich = dir_ch(o['fx'] - ox * 0.9, o['fy'] - oy * 0.9 - 0.5)
        c.set(lx, ly, lch)
        c.set(ix, iy, ich)
        dist = abs(idx - glint)
        dist = min(dist, n - dist)
        if dist < 1.1:
            c.set(lx, ly, '*')
            c.set(ix, iy, '*')
        elif dist < 2.3:
            c.set(lx, ly, 'o')
    ry2 = _round(cy + ry + 1)
    for k, ch in enumerate(['\\', '_', '_', '_', '_', '_', '_', '/']):
        c.set(cx - 4 + k, ry2, ch)
    for k, ch in enumerate('SEROS'):
        c.set(cx - 2 + k, cy, ch)
    br = '+' if math.sin(t * 2.2) > 0.2 else '.'
    c.set(cx, cy - 2, br)
    c.set(cx, cy + 2, br)
    return c.toString()


def aqueduct(t):
    W, H = 61, 14
    c = Canvas(W, H)
    WATER = ' ~-=*'
    for x in range(1, W - 1):
        c.set(x, 2, '=')
        v = math.sin(x * 0.55 - t * 5) + 0.6 * math.sin(x * 0.23 - t * 3.1)
        idx = _clamp(math.floor((v + 1.6) / 3.2 * len(WATER)), 0, len(WATER) - 1)
        ch = WATER[idx]
        if _hash(x, math.floor(t * 6)) > 0.93:
            ch = 'o'
        c.set(x, 3, ch)
        c.set(x, 4, '=')
    c.set(0, 2, '[')
    c.set(W - 1, 2, ']')
    c.set(0, 4, '[')
    c.set(W - 1, 4, ']')
    arches = [10, 23, 36, 49]
    for y in range(5, 13):
        for x in range(1, W - 1):
            open_ = False
            for ax in arches:
                dx = x - ax
                if y >= 8:
                    if abs(dx) <= 4:
                        open_ = True
                elif dx * dx + (y - 8) * (y - 8) <= 4.6 * 4.6:
                    open_ = True
            if open_:
                continue
            if y in (5, 8, 12):
                c.set(x, y, '=')
            elif x % 7 == 0:
                c.set(x, y, ':')
            else:
                c.set(x, y, '#')
    for i in range(2):
        dxp = arches[i * 3] + (1 if i else -1)
        ph = (t * 1.5 + i * 0.5) % 1
        dy = math.floor(6 + ph * 7)
        c.set(dxp, dy, ':' if ph < 0.2 else "'" if ph < 0.5 else '.')
    for i in range(2):
        bx = (t * 5 + i * 29) % (W + 8) - 4
        by = 0 if i == 0 else 1
        flap = 'v' if math.floor(t * 4 + i) % 2 else '^'
        c.set(bx, by, flap)
        if math.floor(t * 4 + i) % 2:
            c.set(bx - 1, by, '^')
            c.set(bx + 1, by, '^')
    return c.toString()


def hourglass(t):
    W, H = 35, 15
    c = Canvas(W, H)
    cx = 17
    for x in range(cx - 9, cx + 10):
        c.set(x, 0, '+' if x in (cx - 9, cx + 9) else '-')
        c.set(x, 14, '+' if x in (cx - 9, cx + 9) else '-')
    for y in range(1, 14):
        c.set(cx - 9, y, '|')
        c.set(cx + 9, y, '|')
    T = 6
    ph = (t % T) / T

    def hw_at(yy):
        d = abs(yy - 7)
        return _round(6 * math.pow(d / 6, 0.72))

    top_surface = 1 + ph * 5.6
    pile_top = 13 - ph * 5.4
    for y in range(1, 14):
        hw = hw_at(y)
        lx, rx2 = cx - hw - 1, cx + hw + 1
        if y < 7:
            lc, rc = '\\', '/'
        elif y > 7:
            lc, rc = '/', '\\'
        else:
            lc, rc = ')', '('
        c.set(lx, y, lc)
        c.set(rx2, y, rc)
        for x in range(cx - hw, cx + hw + 1):
            if y < 7 and y >= top_surface:
                edge = y - top_surface
                if edge < 0.6 and _hash(x, y) < 0.45:
                    continue
                dens = 1 - (y - 1) / 6
                c.set(x, y, '#' if dens > 0.66 else ':' if dens > 0.33 else '.')
            if y > 7 and y >= pile_top:
                w_pile = max(1, _round((y - pile_top + 1) * 1.35))
                if abs(x - cx) <= w_pile:
                    dp = 1 - (13 - y) / 6
                    c.set(x, y, '#' if dp > 0.5 else ':' if dp > 0.22 else '.')
    stream_end = max(8, min(13, math.ceil(pile_top) - 1))
    for y in range(7, stream_end + 1):
        tc = math.floor(t * 14 + y * 2) % 4
        c.set(cx, y, ['|', ':', '.', "'"][tc if tc <= 3 else 3])
    if ph > 0.93:
        for y in range(1, 14):
            for x in range(cx - 8, cx + 9):
                if c.g[y][x] != ' ' and _hash(x + t * 30, y) > 0.86:
                    c.set(x, y, '*')
    return c.toString()


def armillary(t):
    W, H = 45, 17
    c = Canvas(W, H)
    cx, cy = 22, 8
    R, RY = 7.4, 3.7
    for y in range(H):
        for x in range(W):
            dx = (x - cx) / R
            dy = (y - cy) / RY
            rr = math.sqrt(dx * dx + dy * dy)
            if abs(rr - 1) > 0.155:
                continue
            gx = dx / rr
            gy = dy / rr
            if abs(gy) > 0.86:
                c.set(x, y, '-')
            elif abs(gx) > 0.86:
                c.set(x, y, '|')
            else:
                c.set(x, y, '\\' if -gy * gx > 0 else '/')
    for y in range(cy - 5, cy + 6):
        if c.g[y][cx] == ' ':
            c.set(cx, y, '|')
    c.set(cx, cy - 6, '+')
    c.set(cx, cy + 6, '+')

    def ring(tilt, spin, r_scale, near_ch, far_ch, body=False):
        r, ry = R * r_scale, RY * r_scale
        for j in range(190):
            a = j / 190 * math.pi * 2
            vx = math.cos(a + spin)
            vy = math.sin(a + spin) * math.cos(tilt)
            vz = math.sin(a + spin) * math.sin(tilt)
            c.set(cx + r * vx, cy + ry * vy, near_ch if vz >= 0 else far_ch)
        if body:
            ab = spin + t * 1.25
            bx = math.cos(ab)
            by = math.sin(ab) * math.cos(tilt)
            bz = math.sin(ab) * math.sin(tilt)
            c.set(cx + r * bx, cy + ry * by, '*' if bz >= 0 else '+')

    ring(0.45 + 0.35 * math.sin(t * 0.5), t * 0.2, 0.84, '=', '.', True)
    ring(1.45 + 0.25 * math.cos(t * 0.4), 1.2 + t * 0.15, 0.7, 'o', ':', False)
    for i in range(16):
        stx = math.floor(_hash(i, 1) * W)
        sty = math.floor(_hash(i, 2) * H)
        if c.g[sty][stx] != ' ':
            continue
        b = math.sin(t * 2.1 + i * 1.7)
        c.set(stx, sty, '*' if b > 0.55 else '+' if b > -0.2 else '.')
    return c.toString()


def torch(t):
    W, H = 35, 17
    c = Canvas(W, H)
    cx = 17
    c.set(cx - 6, 12, '\\')
    for x in range(cx - 5, cx + 5):
        c.set(x, 12, '_')
    c.set(cx + 5, 12, '/')
    c.set(cx - 4, 13, '\\')
    for x in range(cx - 3, cx + 3):
        c.set(x, 13, '_')
    c.set(cx + 3, 13, '/')
    for y in (14, 15):
        c.set(cx - 2, y, '|')
        c.set(cx + 2, y, '|')
    for k, ch in zip(range(cx - 2, cx + 3), '|___|'):
        c.set(k, 16, ch)
    RAMP = ['.', '.', ':', ':', '+', '+', '*', '*', '#', '#']
    for y in range(1, 12):
        u = (11 - y) / 10
        base_w = 4.4 * math.pow(math.sin(math.pi * (0.16 + 0.78 * u)), 0.65)
        w = base_w * (1 + 0.1 * math.sin(t * 9 + y * 1.3))
        xc = cx + math.sin(t * 3.1 + u * 2.2) * 1.6 * u + math.sin(t * 5.3 + u * 4) * 0.6 * u
        flick = 0.88 + 0.12 * math.sin(t * 12 + y * 2.1)
        for x in range(math.floor(xc - w), math.ceil(xc + w) + 1):
            rel = abs(x - xc) / max(0.6, w)
            if rel > 1:
                continue
            dens = (1 - rel * rel * 0.9) * (1.06 - 0.34 * u) * flick
            dens += (_hash(x, y + math.floor(t * 12)) - 0.5) * 0.2
            if dens <= 0.08:
                continue
            ci = _clamp(_round(dens * (len(RAMP) - 1)), 0, len(RAMP) - 1)
            c.set(x, y, RAMP[ci])
    c.set(_round(cx + math.sin(t * 3.1) * 1.2), 1, '^')
    for i in range(12):
        life = (t * 0.5 + i * 0.173 + _hash(i, 3) * 0.3) % 1
        sy = _round(10 - life * 10)
        sx2 = _round(cx + math.sin(i * 7.3 + life * 6) * (2 + life * 6) + (_hash(i, 1) - 0.5) * 2)
        if sy >= 0:
            c.set(sx2, sy, '*' if life < 0.34 else '+' if life < 0.68 else '.')
    return c.toString()


def galley(t):
    W, H = 63, 15
    c = Canvas(W, H)
    WATER = ' .:-=+*'
    mast = 38
    for y in range(1, 9):
        c.set(mast, y, '|')
    pen = math.sin(t * 5)
    c.set(mast + 1, 0, '~' if pen > 0.3 else '>' if pen > -0.4 else '-')
    if pen > 0.3:
        c.set(mast + 2, 0, '>')
    if pen > 0.6:
        c.set(mast + 3, 0, '~')
    for x in range(mast - 7, mast + 8):
        c.set(x, 1, '=')
        c.set(x, 5, '=')
    for x, y in ((mast - 7, 1), (mast + 7, 1), (mast - 7, 5), (mast + 7, 5)):
        c.set(x, y, '+')
    for y in range(2, 5):
        c.set(mast - 7, y, '|')
        c.set(mast + 7, y, '|')
        for x in range(mast - 5, mast + 6, 2):
            c.set(x, y, ':')
    for i in range(9):
        ox = 18 + i * 4
        dx = _round(math.sin(t * 3.4 + i * 0.55) * 1.6)
        ch = '/' if dx < 0 else '\\' if dx > 0 else '|'
        c.set(ox, 11, ch)
        if dx != 0:
            c.set(ox + dx * 0.6, 11, ch)
    c.set(11, 7, '\\')
    for x in range(12, 53):
        c.set(x, 7, '_')
    c.set(53, 7, '/')
    left, right = [10, 13, 17], [54, 50, 45]
    for y in range(8, 11):
        k = y - 8
        lx, rx = left[k], right[k]
        for x in range(lx + 1, rx):
            if y == 8:
                c.set(x, y, '=')
            elif y == 9:
                c.set(x, y, ':' if x % 3 == 0 else '#')
            else:
                c.set(x, y, ':' if x % 2 == 0 else '.')
        c.set(lx, y, '/' if y == 8 else '\\')
        c.set(rx, y, '\\' if y == 8 else '/')
    c.set(55, 8, '>')
    c.set(56, 8, '=')
    c.set(57, 8, '>')
    c.set(11, 6, '\\')
    c.set(10, 5, '\\')
    c.set(9, 4, '\\')
    c.set(8, 3, '\\')
    c.set(7, 2, '_')
    c.set(8, 1, '/')
    for y in range(12, 15):
        for x in range(W):
            v = math.sin(x * 0.42 - t * (4.2 - y * 0.5) + y * 1.7) + 0.7 * math.sin(x * 0.17 + t * 1.6 + y)
            idx = _clamp(math.floor((v + 1.7) / 3.4 * len(WATER)), 0, len(WATER) - 1)
            wch = WATER[idx]
            if y == 12 and _hash(x, math.floor(t * 5)) > 0.955:
                wch = 'o'
            if y == 14 and wch != ' ':
                wch = '+' if wch == '*' else wch
            c.set(x, y, wch)
    for i in range(2):
        bx = (t * 4 + i * 31) % (W + 8) - 4
        by = 1 if i == 0 else 2
        if 1 < bx < W - 2:
            if math.floor(t * 4 + i) % 2:
                c.set(bx, by, '^')
                c.set(bx - 1, by + 1, 'v')
                c.set(bx + 1, by + 1, 'v')
            else:
                c.set(bx, by, 'v')
                c.set(bx - 1, by - 1, '^')
                c.set(bx + 1, by - 1, '^')
    return c.toString()


def fountain(t):
    W, H = 45, 17
    c = Canvas(W, H)
    cx = 22
    c.set(6, 13, '\\')
    for x in range(7, 38):
        c.set(x, 13, '_')
    c.set(38, 13, '/')
    c.set(7, 14, '|')
    c.set(37, 14, '|')
    for x in range(8, 37):
        v = math.sin(x * 0.55 - t * 4) + 0.5 * math.sin(x * 0.22 + t * 2.1)
        c.set(x, 14, '~' if v > 0.65 else '-' if v > 0.1 else '.' if v > -0.5 else ' ')
    c.set(10, 15, '\\')
    for x in range(11, 34):
        c.set(x, 15, '_')
    c.set(34, 15, '/')
    c.set(14, 16, '\\')
    for x in range(15, 30):
        c.set(x, 16, '_')
    c.set(30, 16, '/')
    for y in (11, 12):
        c.set(cx - 2, y, '|')
        c.set(cx + 2, y, '|')
    c.set(cx - 3, 11, '\\')
    for x in range(cx - 2, cx + 3):
        c.set(x, 11, '_')
    c.set(cx + 3, 11, '/')
    for i in range(110):
        x0 = cx + (_hash(i, 0) - 0.5) * 1.2
        y0 = 10.6
        vx = (_hash(i, 1) - 0.5) * 9.4
        vy = 8.6 + _hash(i, 2) * 6.4
        g = 12.0
        fall = (vy + math.sqrt(vy * vy + 2 * g * 2.8)) / g
        age = (t + _hash(i, 3) * fall) % fall
        px = x0 + vx * age
        py = y0 - vy * age + 0.5 * g * age * age
        if py > 13.35:
            continue
        u = age / fall
        if u < 0.14:
            ch = "'"
        elif u < 0.38:
            ch = '.' if _hash(i, 4) > 0.5 else ':'
        elif u < 0.74:
            ch = 'o' if _hash(i, 5) > 0.4 else ':'
        else:
            ch = ':' if _hash(i, 6) > 0.5 else '.'
        if py < 3.6 and _hash(i, 7) > 0.6:
            ch = '*'
        c.set(px, py, ch)
    for y in range(3, 11):
        uu = (10 - y) / 7
        jx = cx + math.sin(t * 5.2 - y * 0.85) * 0.9 * uu
        if y <= 3:
            ch = "'"
        elif y <= 5:
            ch = '*' if _hash(math.floor(y), math.floor(t * 8)) > 0.5 else 'o'
        elif y <= 7:
            ch = ':'
        else:
            ch = '|'
        c.set(jx, y, ch)
    for i in range(5):
        a = (t * 0.9 + i * 0.2) % 1
        side = 1 if i % 2 else -1
        c.set(cx + side * (3 + a * 13), 14, 'o')
    return c.toString()


def eclipse(t):
    W, H = 49, 17
    c = Canvas(W, H)
    cx, cy, R = 24, 8, 6.0
    ph = (t % 10) / 10
    mx = cx + (ph * 2 - 1) * 17
    my = cy + (ph * 2 - 1) * 0.8
    cover = _clamp(1 - abs(mx - cx) / (R + 1.2), 0, 1)
    for y in range(H):
        for x in range(W):
            dx = x - cx
            dy = (y - cy) * 2.05
            d = math.sqrt(dx * dx + dy * dy)
            mdx = x - mx
            mdy = (y - my) * 2.05
            dm = math.sqrt(mdx * mdx + mdy * mdy)
            if d <= R:
                if dm <= R - 0.18:
                    continue
                if dm <= R:
                    c.set(x, y, '.')
                elif dm <= R + 0.55:
                    c.set(x, y, '*')
                else:
                    c.set(x, y, '#' if d > R - 1 else '@')
                continue
            if cover > 0.04 and d <= R + 3.6:
                ang = math.atan2(dy, dx)
                wob = 0.5 + 0.5 * math.sin(ang * 13 + t * 2.6) * math.sin(ang * 7 - t * 1.7)
                length = 0.8 + 2.6 * cover * cover * (0.35 + wob)
                if d <= R + length:
                    rel = (d - R) / length
                    base = _dir_ch(math.cos(ang), math.sin(ang))
                    c.set(x, y, '*' if rel < 0.22 else base if rel < 0.55 else '+' if rel < 0.8 else '.')
    if abs(mx - cx) < R + 1.6:
        side = 1 if mx < cx else -1
        c.set(cx + side * R, cy, '*')
        c.set(cx + side * (R - 1), cy, '#')
    for i in range(24):
        sx = math.floor(_hash(i, 11) * W)
        sy = math.floor(_hash(i, 12) * H)
        if c.g[sy][sx] != ' ':
            continue
        b = math.sin(t * 2.2 + i * 1.6) * 0.5 + 0.5
        if b > 0.78 - cover * 0.6:
            c.set(sx, sy, '*' if (cover > 0.5 and b > 0.55) else '+')
    return c.toString()


def pharos(t):
    W, H = 49, 17
    c = Canvas(W, H)
    cx = 24
    RAMP = ' .:-=+*#%@'
    sx, sy = cx, 3.5
    for i in range(16):
        stx = math.floor(_hash(i, 1) * W)
        sty = 1 + math.floor(_hash(i, 2) * 10)
        b = math.sin(t * 1.8 + i * 1.3)
        if sty < 12:
            c.set(stx, sty, '*' if b > 0.5 else '+' if b > -0.3 else '.')
    A = t * 1.15
    for y in range(13):
        for x in range(W):
            dx = x - sx
            dy = (y - sy) * 2.05
            dist = math.sqrt(dx * dx + dy * dy)
            if dist < 3.2 or dist > 19:
                continue
            ang = math.atan2(dy, dx)
            val = 0.0
            for k in range(2):
                diff = ang - (A + k * math.pi)
                while diff > math.pi:
                    diff -= 2 * math.pi
                while diff < -math.pi:
                    diff += 2 * math.pi
                v = math.exp(-(diff * diff) / (2 * 0.15 * 0.15)) * math.exp(-dist / 12)
                if v > val:
                    val = v
            if val > 0.1 and c.g[y][x] == ' ':
                ci = _clamp(_round(val * 9), 1, 9)
                c.set(x, y, RAMP[ci])
    WATER = ' .:-=+*'
    for y in range(14, 17):
        for x in range(W):
            wv = math.sin(x * 0.5 - t * 3.4 + y * 1.9) + 0.6 * math.sin(x * 0.2 + t * 1.5 + y * 2)
            idx = _clamp(math.floor((wv + 1.6) / 3.2 * len(WATER)), 0, len(WATER) - 1)
            wch = WATER[idx]
            if y == 14 and _hash(x, math.floor(t * 5)) > 0.95:
                wch = 'o'
            if y == 16 and wch != ' ':
                wch = '.'
            c.set(x, y, wch)
    c.set(15, 13, '/')
    for x in range(16, 33):
        c.set(x, 13, '#' if _hash(x, 2) > 0.72 else '=')
    c.set(33, 13, '\\')
    for y in range(6, 13):
        hw = _round(2.2 + (y - 6) * 0.72)
        lx, rx = cx - hw, cx + hw
        c.set(lx, y, '/')
        c.set(rx, y, '\\')
        for x in range(lx + 1, rx):
            if y in (8, 11):
                c.set(x, y, '=')
            elif y == 12:
                c.set(x, y, '[' if x == cx - 1 else '#' if x == cx else ']' if x == cx + 1 else '.')
            elif y == 9 and abs(x - cx) <= 1:
                c.set(x, y, 'o' if x == cx else ' ')
            else:
                c.set(x, y, ':' if (x + y) % 4 == 0 else '.')
    c.set(cx - 2, 2, '/')
    c.set(cx - 1, 1, '/')
    c.set(cx, 0, '_')
    c.set(cx + 1, 1, '\\')
    c.set(cx + 2, 2, '\\')
    for y in (3, 4):
        c.set(cx - 2, y, '|')
        c.set(cx + 2, y, '|')
        c.set(cx - 1, y, ' ')
        c.set(cx + 1, y, ' ')
    c.set(cx - 3, 5, '+')
    for x in range(cx - 2, cx + 3):
        c.set(x, 5, '=')
    c.set(cx + 3, 5, '+')
    flame = math.floor(t * 9) % 3
    c.set(cx, 3, '*' if flame == 0 else '#' if flame == 1 else '*')
    c.set(cx, 4, '#' if flame == 0 else '*')
    return c.toString()


def aquila(t):
    W, H = 47, 17
    c = Canvas(W, H)
    cx = 23
    for side in (-1, 1):
        for j in range(11):
            a = -0.8 + j * 0.135 + math.sin(t * 2.2) * 0.13 + math.sin(t * 2.2 - j * 0.28) * 0.05
            L = 8 + j * 0.72
            sx0 = cx + side * 1.8
            sy0 = 5.5 - j * 0.08
            prev_x = None
            prev_y = None
            k = 3.2
            while k <= L:
                px = sx0 + side * math.cos(a) * k
                py = sy0 + math.sin(a) * k * 0.62
                if px < 1 or px > W - 2 or py < 1 or py > 13:
                    break
                if k > L - 0.5:
                    ch = "'"
                elif prev_x is None:
                    ch = ','
                else:
                    ch = _dir_ch(px - prev_x, py - prev_y)
                c.set(px, py, ch)
                prev_x, prev_y = px, py
                k += 0.45
    body = [(4, 1), (5, 2), (6, 3), (7, 3), (8, 2), (9, 1)]
    for yy, hw in body:
        for x in range(cx - hw, cx + hw + 1):
            c.set(x, yy, ':' if abs(x - cx) == hw else '#')
    c.set(cx - 1, 2, '(')
    c.set(cx, 2, 'o')
    c.set(cx + 1, 2, '>')
    c.set(cx - 1, 3, '#')
    c.set(cx - 2, 10, '/')
    c.set(cx - 1, 10, '|')
    c.set(cx, 10, '|')
    c.set(cx + 1, 10, '|')
    c.set(cx + 2, 10, '\\')
    c.set(cx - 2, 11, "'")
    c.set(cx, 11, "'")
    c.set(cx + 2, 11, "'")
    for x in range(cx - 5, cx + 6):
        c.set(x, 14, '=')
    for i, ch in enumerate('S P Q R'):
        c.set(cx - 3 + i, 15, ch)
    return c.toString()


def inscription(t):
    W, H = 43, 13
    c = Canvas(W, H)
    GLYPHS = {
        'S': ['.###.', '#...#', '#....', '.###.', '....#', '#...#', '.###.'],
        'E': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
        'R': ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
        'O': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    }
    word = 'SEROS'
    gw, gap = 5, 1
    total = len(word) * gw + (len(word) - 1) * gap
    x0 = math.floor((W - total) / 2)
    y0 = 2
    ph = t % 9
    noise = '.:+=*#%@IVX'
    frame = math.floor(t * 16)
    cells = []
    for i, letter in enumerate(word):
        g = GLYPHS[letter]
        for y in range(7):
            for x in range(5):
                if g[y][x] == '#':
                    cells.append((x0 + i * (gw + gap) + x, y0 + y, i * (gw + gap) + x))
    glint_x = x0 + ((t * 13) % (total + 12)) - 6
    for x, y, gx in cells:
        ch = ' '
        if ph < 7:
            resolve = 0.25 + (gx / total) * 1.9 + _hash(x, y) * 1.1
            if ph < resolve:
                ch = noise[math.floor(_hash(x * 3 + frame, y * 7) * len(noise))]
            else:
                ch = '@' if abs(x - glint_x) < 0.9 else '#'
        else:
            th = (ph - 7) / 2
            if _hash(x, y + 31) < th * 1.15:
                ch = ' '
            elif ph > 7.8 and _hash(x + frame * 3, y) < th * 1.4 and _hash(x, y + 7) < th:
                ch = noise[math.floor(_hash(x + frame, y * 5) * 6)]
            else:
                ch = '#'
        c.set(x, y, ch)
    ry = y0 + 8
    c.set(x0 - 1, ry, '[')
    c.set(x0 + total, ry, ']')
    for x in range(x0, x0 + total):
        qch = '=' if (x - x0) % 2 == 0 else '-'
        if ph < 7 and abs(x - glint_x) < 1:
            qch = '*'
        if ph >= 7 and _hash(x, ry + frame) > (ph - 7) / 2:
            qch = ' '
        c.set(x, ry, qch)
    return c.toString()


PIECES = {
    'laurel': {'title': 'Laurel', 'cols': 47, 'rows': 17, 'frame': laurel},
    'aqueduct': {'title': 'Aqueduct', 'cols': 61, 'rows': 14, 'frame': aqueduct},
    'hourglass': {'title': 'Hourglass', 'cols': 35, 'rows': 15, 'frame': hourglass},
    'armillary': {'title': 'Armillary', 'cols': 45, 'rows': 17, 'frame': armillary},
    'torch': {'title': 'Torch', 'cols': 35, 'rows': 17, 'frame': torch},
    'galley': {'title': 'Galley', 'cols': 63, 'rows': 15, 'frame': galley},
    'fountain': {'title': 'Fountain', 'cols': 45, 'rows': 17, 'frame': fountain},
    'eclipse': {'title': 'Eclipse', 'cols': 49, 'rows': 17, 'frame': eclipse},
    'pharos': {'title': 'Pharos', 'cols': 49, 'rows': 17, 'frame': pharos},
    'aquila': {'title': 'Aquila', 'cols': 47, 'rows': 17, 'frame': aquila},
    'inscription': {'title': 'Inscription', 'cols': 43, 'rows': 13, 'frame': inscription},
}

# ANSI 256-colour palette: dim bronze, bronze, bright gold, cream letters.
RESET = '\x1b[0m'
C_DIM = '\x1b[38;5;95m'
C_MID = '\x1b[38;5;172m'
C_HOT = '\x1b[38;5;214m'
C_TEXT = '\x1b[38;5;223m'


def names():
    return list(PIECES)


def info(name):
    p = PIECES[name]
    return {'title': p['title'], 'cols': p['cols'], 'rows': p['rows']}


def render(name, t=0.0):
    """Return one frame (str) of a piece at time t seconds."""
    p = PIECES.get(name)
    if not p:
        return ''
    return p['frame'](float(t))


def _shade(ch):
    if ch == ' ':
        return ''
    if ch in '*#%@':
        return 'hot'
    if ch in '+=:;-/\\|_~<>"\'()[]':
        return 'mid'
    if ch in '.,`^o':
        return 'dim'
    return 'text'


_COLORS = {'dim': C_DIM, 'mid': C_MID, 'hot': C_HOT, 'text': C_TEXT}


def to_ansi(text, color=True):
    if not color:
        return text
    out = []
    cur = None
    for line in text.split('\n'):
        cur = None
        for ch in line:
            k = _shade(ch)
            if k != cur:
                out.append(C_RESET if k == '' else _COLORS[k])
                cur = k
            out.append(ch)
        out.append(RESET + '\n')
    return ''.join(out).rstrip('\n')


def play(selected, fps, color, once):
    frames = selected if selected else names()
    if once or not sys.stdout.isatty():
        for name in frames:
            sys.stdout.write(to_ansi(render(name, 0.8), color) + '\n')
        return
    hide, show = '\x1b[?25l', '\x1b[?25h'
    interval = 1.0 / max(1, min(30, fps))
    try:
        sys.stdout.write(hide)
        while True:
            for name in frames:
                start = time.monotonic()
                sys.stdout.write('\x1b[2J')
                while True:
                    t = time.monotonic() - start
                    frame = to_ansi(render(name, t), color)
                    # Cursor home and clear each line: no full clear per frame, so it does not flicker.
                    sys.stdout.write('\x1b[H' + frame.replace('\n', '\x1b[K\n') + '\x1b[K\n')
                    sys.stdout.flush()
                    time.sleep(interval)
                    if time.monotonic() - start >= 6.0:
                        break
    except KeyboardInterrupt:
        pass
    finally:
        sys.stdout.write('\x1b[0m' + show + '\n')
        sys.stdout.flush()


def main():
    ap = argparse.ArgumentParser(description='Seros animated ASCII artwork')
    ap.add_argument('names', nargs='*', help='pieces to play (default: all)')
    ap.add_argument('--list', action='store_true', help='list pieces and exit')
    ap.add_argument('--once', action='store_true', help='print one frame per piece and exit')
    ap.add_argument('--fps', type=int, default=10, help='frames per second (default 10)')
    ap.add_argument('--no-color', action='store_true', help='plain monochrome output')
    args = ap.parse_args()
    if args.list:
        for n in names():
            i = info(n)
            print(f'{n:12s} {i["cols"]}x{i["rows"]}  {i["title"]}')
        return
    unknown = [n for n in args.names if n not in PIECES]
    if unknown:
        ap.error('unknown piece: ' + ', '.join(unknown) + ' (try --list)')
    use_color = not args.no_color and not os.environ.get('NO_COLOR')
    play(args.names, args.fps, use_color, args.once)


if __name__ == '__main__':
    main()
