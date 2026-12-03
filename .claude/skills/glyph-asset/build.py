#!/usr/bin/env python3
"""Build a game asset JSON from a pixel spec (see registers.md).

usage: python3 .claude/skills/glyph-asset/build.py <spec.json> <out.json>

The spec draws the object in GAME PIXELS: one pixel = one ground block
(1 character wide, 0.6 lines tall, a true square on screen). Every pixel
becomes a block of glyph cells at the asset's density; each cell takes
the pixel's colour as its `bg` and a glyph one tone lighter/darker on top,
so all assets share the ground's pixel grid however fine their glyphs are.
"""
import json
import math
import sys

# Glyph density (= the asset's scale) of the reference objects the game's
# look is anchored on. A new asset takes the density of where it sits
# between them by size: `"between": ["Blume", "Spieler"]` (halfway, or
# `"t": 0.3` toward the first), `"like": "Haus"`, or an explicit `"scale"`.
ANCHORS = {'Blume': 0.5, 'Spieler': 0.15, 'Palme': 1 / 3, 'Haus': 0.36}
REGISTERS = {'XS': 0.5, 'S': 1 / 3, 'M': 0.25, 'L': 0.2}  # legacy specs


def density(spec):
    if 'scale' in spec:
        return float(spec['scale'])
    if 'like' in spec:
        return ANCHORS[spec['like']]
    if 'between' in spec:
        a, b = (ANCHORS[n] for n in spec['between'])
        t = spec.get('t', 0.5)
        return a + (b - a) * t
    return REGISTERS[spec['register']]
CH_EM = 0.6  # a line is 1/0.6 character widths tall (src/font.ts WORLD_ASPECT)
KEYS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'


def hex2rgb(h):
    h = h.lstrip('#')
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def rgb2hex(c):
    return '#' + ''.join('%02x' % max(0, min(255, round(v))) for v in c)


def shift(h, amt):
    """amt > 0 lightens toward a warm white, < 0 darkens toward a warm mid tone
    (never toward black: no dark outlines)."""
    c = hex2rgb(h)
    if amt > 0:
        t = [255, 246, 228]
        return rgb2hex([v + (tv - v) * amt for v, tv in zip(c, t)])
    t = [c[0] * 0.55, c[1] * 0.45, c[2] * 0.4]  # warm shade, keeps hue
    return rgb2hex([v + (tv - v) * -amt for v, tv in zip(c, t)])


def luma(h):
    r, g, b = hex2rgb(h)
    return 0.299 * r + 0.587 * g + 0.114 * b


def hash01(x, y, seed=0):
    n = (x * 374761393 + y * 668265263 + seed * 2147483647) & 0xFFFFFFFF
    n = (n ^ (n >> 13)) * 1274126177 & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 0xFFFF


def render(pixels, spec, s):
    W = max(len(r) for r in pixels)
    H = len(pixels)
    pixels = [r.ljust(W, '.') for r in pixels]
    cols = round(W / s)
    rows = round(H * CH_EM / s)
    glyphs = spec.get('glyphs', {})
    palette = spec['palette']

    def px(c, r):
        x = min(W - 1, math.floor((c + 0.5) * s))
        y = min(H - 1, math.floor((r + 0.5) * s / CH_EM))
        return x, y

    def filled(x, y):
        return 0 <= y < H and 0 <= x < W and pixels[y][x] not in '. '

    sprite, fgk, bgk = [], [], []
    for r in range(rows):
        srow, frow, brow = [], [], []
        for c in range(cols):
            x, y = px(c, r)
            k = pixels[y][x]
            if k in '. ':
                srow.append(' '), frow.append('.'), brow.append('.')
                continue
            g = glyphs.get(k, {})
            # position inside the object: 0 at the top-left light, 1 at bottom-right shade
            fx = (c + 0.5) / cols
            fy = (r + 0.5) / rows
            edge = sum(not filled(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            light = 1 - (0.6 * fy + 0.4 * fx)
            if 'pattern' in g:
                pat = g['pattern']
                ch = pat[r % len(pat)][c % len(pat[0])]
            elif 'char' in g:
                ch = g['char']
            else:
                ramp = g.get('ramp', '·∘oO8B')
                v = 0.55 + 0.35 * (1 - light) - 0.25 * min(edge, 2) / 2 + 0.25 * (hash01(c, r, len(k)) - 0.5)
                ch = ramp[max(0, min(len(ramp) - 1, int(v * len(ramp))))]
            fg = g.get('fg', 'auto')
            if fg == 'auto':
                base = palette[k]
                fg = shift(base, -0.28) if luma(base) > 150 else shift(base, 0.35)
            srow.append(ch), frow.append(fg), brow.append(palette[k])
        sprite.append(''.join(srow))
        fgk.append(frow)
        bgk.append(brow)
    return sprite, fgk, bgk


def build(spec):
    s = density(spec)
    out_pal, key_of = {}, {}

    def key(h):
        if h == '.':
            return '.'
        h = h.lower()
        if h not in key_of:
            key_of[h] = KEYS[len(key_of)]
            out_pal[key_of[h]] = h
        return key_of[h]

    def pack(pixels):
        sprite, fg, bg = render(pixels, spec, s)
        colors = [''.join(key(h) for h in r) for r in fg]
        bgs = [''.join(key(h) for h in r) for r in bg]
        solid = [''.join('#' if ch != ' ' else ' ' for ch in r) for r in sprite]
        return sprite, colors, bgs, solid

    sprite, colors, bg, solid = pack(spec['pixels'])
    if spec.get('solid') is False:
        solid = [' ' * len(r) for r in sprite]
    asset = {
        'generated': '.claude/skills/glyph-asset/build.py, density %.3f, %d x %d game pixels' % (s, max(len(r) for r in spec['pixels']), len(spec['pixels'])),
        'label': spec.get('label', spec.get('slug', 'asset')),
        'kind': spec.get('kind', 'decor'),
        'group': spec.get('group', 'Decor'),
        'scale': round(s, 4),
        'interactable': spec.get('interactable', False),
        'palette': out_pal,
        'sprite': sprite,
        'colors': colors,
        'bg': bg,
        'solid': solid,
    }
    if 'open' in spec:
        o_sprite, o_colors, o_bg, o_solid = pack(spec['open']['pixels'])
        asset['open'] = {'sprite': o_sprite, 'colors': o_colors, 'bg': o_bg,
                         'solid': o_solid if spec['open'].get('solid', True) else [' ' * len(r) for r in o_sprite]}
    asset['palette'] = out_pal
    return asset


if __name__ == '__main__':
    spec = json.load(open(sys.argv[1]))
    asset = build(spec)
    json.dump(asset, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
    print('%s: %dx%d game pixels -> %dx%d glyph cells at density %s' % (sys.argv[2], max(len(r) for r in spec['pixels']), len(spec['pixels']), max(len(r) for r in asset['sprite']), len(asset['sprite']), asset['scale']))
