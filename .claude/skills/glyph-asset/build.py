#!/usr/bin/env python3
"""Build a game asset JSON from a pixel spec (see registers.md).

`"fill": "detail"` fills every glyph cell from the detail map instead of
per game pixel, so a traced reference keeps its exact shape and details
(use a density where one reference pixel is about one glyph column);
`dropKeys` removes keys (e.g. a ground shadow).

Optional `detail` (a finer key map, e.g. a traced reference image) with
`detailPerPixel` (detail cells per game pixel): the game pixels (`pixels`,
the bg fill) are derived from it by majority, and each glyph cell takes the
detail key under it for its glyph and glyph colour, so fine features (leaf
ribs, trunk bands, a fruit's eyes) survive on the coarse fill.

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
ANCHORS = {'Blume': 0.5, 'Zaun': 1 / 3, 'Spieler': 0.15, 'Palme': 0.25, 'Haus': 0.36}
# the glyph ramp each size settled on (used when a spec brings no `glyphs`);
# see registers.md "Zeichendichte je Größe"
RAMPS = {'Blume': '·∘+', 'Zaun': '·∘+', 'Spieler': '·∘+×', 'Palme': '·∘+', 'Haus': '·∘+×8'}  # no circles: those mark interactive things
# interactive things (fruit, collectables) are drawn in circles, like the
# palm's dates: '●' inside, 'o' on the rim — nothing else uses them
CIRCLE_IN, CIRCLE_RIM = '●', 'o'
CIRCLE_EM = 0.66  # a '●' (and a '■') is 0.66 of its font size across (measured in the game font)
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
    anchor = spec.get('like') or (spec.get('between') or [None])[0]
    default_ramp = RAMPS.get(anchor, '·∘oO8B')
    interactive = set(spec.get('interactive', []))
    lit_key = max(interactive, key=lambda kk: luma(spec['palette'][kk])) if interactive else None
    palette = spec['palette']

    def px(c, r):
        x = min(W - 1, math.floor((c + 0.5) * s))
        y = min(H - 1, math.floor((r + 0.5) * s / CH_EM))
        return x, y

    def filled(x, y):
        return 0 <= y < H and 0 <= x < W and pixels[y][x] not in '. '

    detail = spec.get('detail')
    dpp = spec.get('detailPerPixel', 1)

    fill_detail = spec.get('fill') == 'detail'
    drop = set(spec.get('dropKeys', []))

    def draw(c, r):
        # the finer detail map's key under this glyph cell ('.' if none)
        dy = min(len(detail) - 1, math.floor((r + 0.5) * s / CH_EM * dpp))
        dx = math.floor((c + 0.5) * s * dpp)
        ch = detail[dy][dx] if dx < len(detail[dy]) else '.'
        return '.' if ch in drop else ch

    def draw_or(c, r, k):
        if c < 0 or r < 0 or c >= cols or r >= rows:
            return '.'
        if fill_detail:
            return draw(c, r)
        x, y = px(c, r)
        return pixels[y][x]

    def dkey(c, r, k):
        if not detail:
            return k
        ch = draw(c, r)
        return k if ch in '. ' else ch

    sprite, fgk, bgk = [], [], []
    for r in range(rows):
        srow, frow, brow = [], [], []
        for c in range(cols):
            x, y = px(c, r)
            k = pixels[y][x]
            if fill_detail:
                # fill per detail cell: the reference's own shape, edge for edge
                k = draw(c, r)
            if k in '. ':
                srow.append(' '), frow.append('.'), brow.append('.')
                continue
            dk = dkey(c, r, k)
            g = glyphs.get(dk, glyphs.get(k, {}))
            # position inside the object: 0 at the top-left light, 1 at bottom-right shade
            fx = (c + 0.5) / cols
            fy = (r + 0.5) / rows
            edge = sum(not filled(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            light = 1 - (0.6 * fy + 0.4 * fx)
            eye = spec.get('interactiveEyes')
            if eye and k == eye and spec.get('interactiveNoFill') and spec.get('interactiveStyle') == 'dates' \
                    and sum(draw_or(c + dx, r + dy, k) in interactive for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 2:
                fg = shift(palette[k], -0.2)
                spec.setdefault('_blend_hex', set()).add(fg.lower())
                srow.append('•'), frow.append(fg), brow.append('.')
                continue
            if k in interactive:
                # circle glyphs mark what the player can interact with
                if spec.get('interactiveStyle') == 'dates':
                    # the old palm dates: each cell a date, '●' or 'o' at random,
                    # in the fruit's colour (the lit side brighter) on its own
                    # colour darkened 20 % — the palm's backing
                    lit = luma(palette[k]) >= luma(palette[lit_key]) - 25 or hash01(c, r, 7) < 0.3 and k == lit_key
                    ch = CIRCLE_IN if hash01(c, r, 3) < 0.5 else CIRCLE_RIM
                    fg = shift(palette[k], 0.4) if lit else palette[k]
                    if spec.get('interactiveNoFill'):
                        # no cell fill: the circles alone, drawn without backing (blend)
                        spec.setdefault('_blend_hex', set()).add(fg.lower())
                        srow.append(ch), frow.append(fg), brow.append('.')
                    else:
                        srow.append(ch), frow.append(fg), brow.append(shift(palette[k], -0.2))
                    continue
                inside = all(draw_or(c + dx, r + dy, k) in interactive for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                ch = CIRCLE_IN if inside else CIRCLE_RIM
                fg = shift(palette[k], 0.45) if k == lit_key else shift(palette[k], -0.3) if luma(palette[k]) > 150 else shift(palette[k], 0.35)
                srow.append(ch), frow.append(fg), brow.append(palette[k])
                continue
            if 'pattern' in g:
                pat = g['pattern']
                ch = pat[r % len(pat)][c % len(pat[0])]
            elif 'char' in g:
                ch = g['char']
            else:
                ramp = g.get('ramp', default_ramp)
                v = 0.55 + 0.35 * (1 - light) - 0.25 * min(edge, 2) / 2 + 0.25 * (hash01(c, r, ord(dk[0])) - 0.5)
                ch = ramp[max(0, min(len(ramp) - 1, int(v * len(ramp))))]
            fg = g.get('fg', 'auto')
            if fg == 'auto' and dk != k:
                fg = palette[dk]  # the detail shows as glyph colour on the pixel's fill
            elif fg == 'auto':
                base = palette[k]
                fg = shift(base, -0.28) if luma(base) > 150 else shift(base, 0.35)
            srow.append(ch), frow.append(fg), brow.append(palette[k])
        sprite.append(''.join(srow))
        fgk.append(frow)
        bgk.append(brow)
    return sprite, fgk, bgk


def pixels_from_detail(detail, dpp, fill=0.35):
    """Game pixels from a finer detail map: the most common key in each block
    (a pixel is filled once `fill` of its block is drawn, so thin parts stay whole)."""
    W = max(len(r) for r in detail)
    H = len(detail)
    detail = [r.ljust(W, '.') for r in detail]
    out = []
    for y in range(math.ceil(H / dpp)):
        row = ''
        for x in range(math.ceil(W / dpp)):
            cnt = {}
            for yy in range(math.floor(y * dpp), min(H, math.floor((y + 1) * dpp))):
                for xx in range(math.floor(x * dpp), min(W, math.floor((x + 1) * dpp))):
                    cnt[detail[yy][xx]] = cnt.get(detail[yy][xx], 0) + 1
            tot = sum(cnt.values()) or 1
            filled = {k: v for k, v in cnt.items() if k not in '. '}
            row += max(filled, key=filled.get) if filled and sum(filled.values()) >= tot * fill else '.'
        out.append(row)
    return out


def find_discs(detail, inter, eye=None):
    """Round fruit in a detail map: each blob of interactive keys (touching
    pairs split) as (cx, cy, r) in detail cells."""
    D = [list(r) for r in detail]
    H, W = len(D), max(len(r) for r in D)
    for r in D:
        r.extend('.' * (W - len(r)))
    seen, discs = set(), []
    for y in range(H):
        for x in range(W):
            if D[y][x] in inter and (x, y) not in seen:
                stack, cells = [(x, y)], []
                seen.add((x, y))
                while stack:
                    cx, cy = stack.pop()
                    cells.append((cx, cy))
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in seen and D[ny][nx] in inter:
                            seen.add((nx, ny))
                            stack.append((nx, ny))
                if len(cells) < 6:
                    continue
                xs = [c[0] for c in cells]
                ys = [c[1] for c in cells]
                w, h = max(xs) - min(xs) + 1, max(ys) - min(ys) + 1
                groups = [cells]
                if len(cells) / (w * h) < 0.66 or max(w, h) / min(w, h) > 1.3:
                    a, b = min(cells), max(cells)
                    for _ in range(8):
                        ga = [c for c in cells if math.dist(c, a) <= math.dist(c, b)]
                        gb = [c for c in cells if math.dist(c, a) > math.dist(c, b)]
                        if not ga or not gb:
                            break
                        a = (sum(c[0] for c in ga) / len(ga), sum(c[1] for c in ga) / len(ga))
                        b = (sum(c[0] for c in gb) / len(gb), sum(c[1] for c in gb) / len(gb))
                    groups = [g for g in (ga, gb) if g]
                for g in groups:
                    discs.append((sum(c[0] for c in g) / len(g) + 0.5, sum(c[1] for c in g) / len(g) + 0.5, math.sqrt(len(g) / math.pi)))
    return discs


def big_interactive(sprite, fg, bg, spec, s):
    """`"interactiveBig": {"per": n, "size": f}`: fruit drawn as n BIG circle
    glyphs per fruit (bigger and fewer than the sprite's glyphs), as the
    asset's `overlay` (src/ColoredSprite.tsx draws them); the fruit's own
    cells (and its eyes) are cleared, no fill."""
    opt = spec['interactiveBig']
    per, size = opt.get('per', 1), opt.get('size', 1.0)
    pal = spec['palette']
    inter = spec.get('interactive') or []
    ihex = {pal[k].lower() for k in inter}
    eyehex = pal[spec['interactiveEyes']].lower() if spec.get('interactiveEyes') else None
    tones = sorted(inter, key=lambda k: -luma(pal[k]))
    mid, lit = pal[tones[len(tones) // 3]], shift(pal[tones[0]], 0.35)
    dpp = spec.get('detailPerPixel', 1)
    kx, ky = s * dpp, s / CH_EM * dpp  # detail cells per sprite column / row
    H = len(sprite)
    W = max(len(r) for r in sprite)
    S = [list(r.ljust(W)) for r in sprite]
    F = [list(r) + ['.'] * (W - len(r)) for r in fg]
    B = [list(r) + ['.'] * (W - len(r)) for r in bg]
    fruit = lambda c, r: 0 <= r < H and 0 <= c < W and B[r][c].lower() in ihex
    clear = [(c, r) for r in range(H) for c in range(W) if fruit(c, r) or (eyehex and B[r][c].lower() == eyehex
             and sum(fruit(c + dx, r + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 2)]
    pixel_mode = opt.get('size') == 'pixel'
    for c, r in clear:
        if pixel_mode and not fruit(c, r):
            # the fruit's holes (eyes) keep their fill, just no glyph
            S[r][c], F[r][c] = ' ', '.'
        else:
            S[r][c], F[r][c], B[r][c] = ' ', '.', '.'
    overlay = []
    if pixel_mode:
        # round, SQUARE fruit pixels: the traced fruit on a square grid of n
        # reference pixels (a reference pixel is square on screen), one '●'
        # per square that is at least half fruit, sized to fill it, in that
        # square's own traced tone — no fill, so it reads apart from the
        # tree's tall cells. `"ch": "■"` fills the squares with square
        # glyphs instead (pixel fills like the flower), `fill` 1.0 makes them touch
        n = opt.get('px', 1)
        D = spec['detail']
        side_em = n / ky  # one square, in sprite rows (= em)
        fsize = round(side_em * opt.get('fill', 0.95) / CIRCLE_EM, 3)
        squares = {}
        for by in range(0, len(D), n):
            for bx in range(0, max(len(r) for r in D), n):
                ks = [D[y][x] for y in range(by, min(len(D), by + n)) for x in range(bx, bx + n) if x < len(D[y])]
                fk = [k for k in ks if k in inter]
                if not fk or len(fk) * 2 < n * n:
                    continue
                tone = max(set(fk), key=fk.count)
                X, Y = bx + n / 2, by + n / 2  # square centre, detail cells
                squares[(bx // n, by // n)] = (X, Y, pal[tone])
        # `"simple": true`: each fruit a clean disc of squares in two tones
        # (its main tone, a light spot top-left) instead of the traced pixels
        if opt.get('simple'):
            discs = find_discs(D, set(inter))
            main = pal[max(inter, key=lambda k: luma(pal[k]))]
            light = shift(main, 0.3)
            for r in range(H):  # simple fruit carry no eye holes
                for c in range(W):
                    if eyehex and B[r][c].lower() == eyehex and S[r][c] == ' ':
                        B[r][c] = '.'
            if opt.get('count') == 1:
                # one big '●' per fruit at its own diameter; `holes`: three
                # square holes ('■', the fruit's darkest tone) each with a
                # small '●' seed inside. The higher (back) fruit first and
                # darker, so the front one covers it and its holes.
                back = pal[sorted(inter, key=lambda k: -luma(pal[k]))[1 if len(inter) > 1 else 0]]
                dark = pal[min(inter, key=lambda k: luma(pal[k]))]
                seed = shift(back, 0.15)
                em = lambda d_rows: round(d_rows / CIRCLE_EM, 3)  # a glyph whose ink is d_rows across
                # `lift`: rows to move fruit up, per fruit in left-to-right order
                # (e.g. up to touch the leaves); fruit keep their group `g`
                # (left to right) so the game can drop each one on a shake
                by_x = sorted(range(len(discs)), key=lambda i: discs[i][0])
                lift = opt.get('lift', [])
                # `sameSize`: every fruit the size of the largest one (traced
                # fruit come out a little different), each on its own centre
                if opt.get('sameSize') and discs:
                    big = max(d[2] for d in discs)
                    discs = [(cx, cy, big) for cx, cy, _ in discs]
                for gi, (cx, cy, rad) in sorted(enumerate(discs), key=lambda t: t[1][1]):
                    g = by_x.index(gi)
                    behind = any(abs(cx - ox) < rad * 1.6 and oy > cy + 0.5 for ox, oy, _ in discs)
                    dia = 2 * rad / ky  # diameter in sprite rows
                    c0, r0 = cx / kx - 0.5, cy / ky - 0.5 - (lift[g] if g < len(lift) else 0)
                    # `backTone: main`: the fruit behind is as light as the others
                    body = back if behind and opt.get('backTone') != 'main' else main
                    first = len(overlay)
                    look = opt.get('look', 'holes' if opt.get('holes') else 'plain')
                    # `look`: how few glyphs draw the fruit (all centred on its disc)
                    #   plain   one '●'
                    #   shine   '●' + a small light '●' top-left
                    #   shine-square  the same with a small light '■'
                    #   face    '●' + two half-moon eyes and a round hole (coconut)
                    #   eyes    '●' + three small dark '●'
                    #   ring    '●' + a lighter '●' inside it (a target)
                    #   fisheye one '◉'
                    #   holes   '●' + three '■' holes with a small '●' seed each
                    overlay.append({'x': round(c0, 3), 'y': round(r0, 3), 'ch': '◉' if look == 'fisheye' else '●', 'c': body, 's': em(dia)})
                    if look == 'face':
                        # the coconut's three holes, sized and placed as measured
                        # on the reference coconut (D = its diameter): two
                        # half-moon eyes 0.13 D wide whose upper edge runs along
                        # the rim with only a hairline (0.012 D) gap, 0.125 D
                        # either side of the middle; between them a round hole
                        # 0.11 D across, its centre 0.38 D above the nut's centre
                        # (eye : hole width = 1.2 : 1). Each eye is a dark '●'
                        # centred on that inner circle and clipped to it, so its
                        # top half falls away along the coconut's own curve.
                        R = dia / 2  # rows (= sprite em)
                        # the reference's hairline (0.012 D) vanishes at game size: keep a
                        # visible gap of about 1-2 screen pixels and move the holes down with it
                        gap = opt.get('rimGap', 0.06) * dia
                        r_e = R - gap
                        # `holeScale`: all three holes that much bigger; the eyes
                        # move apart by as much (so they don't merge) and the round
                        # hole down by its growth (so it stays inside the rim)
                        hs = opt.get('holeScale', 1)
                        for side in (-1, 1):
                            ex = 0.125 * hs * dia * side
                            ey = -math.sqrt(r_e ** 2 - ex ** 2)
                            x, y = c0 + ex / CH_EM, r0 + ey
                            overlay.append({'x': round(x, 3), 'y': round(y, 3), 'ch': '●', 'c': dark, 's': em(0.13 * hs * dia),
                                            'clip': [round(-ex, 3), round(-ey, 3), round(r_e, 3)]})
                        overlay.append({'x': round(c0, 3), 'y': round(r0 - 0.38 * dia + gap - 0.012 * dia + (hs - 1) * 0.055 * dia, 3), 'ch': '●', 'c': dark, 's': em(0.11 * hs * dia)})
                    for o in overlay[first:]:
                        o['g'] = g  # this fruit: it falls as one when the tree is shaken
                        if behind and opt.get('backBehind'):
                            o['z'] = -1  # behind the leaves
                    if behind:
                        # once fallen it shows like the others
                        overlay[first]['cl'] = main
                    if look in ('shine', 'shine-square'):
                        overlay.append({'x': round(c0 - 0.2 * dia / CH_EM, 3), 'y': round(r0 - 0.2 * dia, 3), 'ch': '■' if look == 'shine-square' else '●',
                                        'c': shift(body, 0.5), 's': em(dia * (0.22 if look == 'shine-square' else 0.25))})
                    elif look == 'eyes':
                        for hx, hy in ((-0.2, -0.15), (0.2, -0.15), (0.0, 0.17)):
                            overlay.append({'x': round(c0 + hx * dia / CH_EM, 3), 'y': round(r0 + hy * dia, 3), 'ch': '●', 'c': dark, 's': em(dia * 0.16)})
                    elif look == 'ring':
                        overlay.append({'x': round(c0, 3), 'y': round(r0, 3), 'ch': '●', 'c': shift(body, 0.35), 's': em(dia * 0.55)})
                    if look == 'holes':
                        for hx, hy in ((-0.22, -0.18), (0.22, -0.18), (0.0, 0.18)):
                            x = round(c0 + hx * dia / CH_EM, 3)  # columns are 0.6 em wide
                            y = round(r0 + hy * dia, 3)
                            overlay.append({'x': x, 'y': y, 'ch': '■', 'c': dark, 's': em(dia * 0.2)})
                            overlay.append({'x': x, 'y': y, 'ch': '●', 'c': seed, 's': em(dia * 0.1)})
                spec['_overlay'] = overlay
                return [''.join(r) for r in S], F, B
            if opt.get('count'):
                # `"count": 4|5|6`: each fruit as a fixed pattern of a few
                # big squares, sized from its own diameter (same outer size):
                # 4 = 2x2, 5 = a plus like the flower, 6 = rows 2-2-2 on a
                # 3-wide grid; top-left square light. The higher (back) fruit
                # is drawn first and darker, the front one over it.
                patterns = {
                    4: (2, [(0, 0), (1, 0), (0, 1), (1, 1)]),
                    5: (3, [(1, 0), (0, 1), (1, 1), (2, 1), (1, 2)]),
                    6: (3, [(0.5, 0), (1.5, 0), (0, 1), (1, 1), (2, 1), (1, 2)]),
                }
                grid, cells = patterns[opt['count']]
                back = pal[sorted(inter, key=lambda k: -luma(pal[k]))[1 if len(inter) > 1 else 0]]
                for i, (cx, cy, rad) in enumerate(sorted(discs, key=lambda d: d[1])):
                    side = 2 * rad / grid  # one square, detail cells
                    behind = any(abs(cx - ox) < rad * 1.6 and oy > cy + 0.5 for ox, oy, _ in discs)
                    first = min(cells, key=lambda q: (q[1], q[0]))
                    for gx, gy in cells:
                        X = cx - rad + (gx + 0.5) * side
                        Y = cy - rad + (gy + 0.5) * side
                        col = back if behind else (light if (gx, gy) == first else main)
                        overlay.append({'x': round(X / kx - 0.5, 3), 'y': round(Y / ky - 0.5, 3), 'ch': opt.get('ch', '■'),
                                        'c': col, 's': round((side / ky) * opt.get('fill', 1.0) / CIRCLE_EM, 3)})
                spec['_overlay'] = overlay
                return [''.join(r) for r in S], F, B
            squares = {}
            for cx, cy, rad in discs:
                for qy in range(int((cy - rad) // n) - 1, int((cy + rad) // n) + 2):
                    for qx in range(int((cx - rad) // n) - 1, int((cx + rad) // n) + 2):
                        X, Y = qx * n + n / 2, qy * n + n / 2
                        d = math.hypot(X - cx, Y - cy) / rad
                        if d > 1.0:
                            continue
                        spot = math.hypot(X - (cx - rad * 0.4), Y - (cy - rad * 0.4)) / rad < 0.35
                        if (qx, qy) not in squares or Y > squares[(qx, qy)][1]:
                            squares[(qx, qy)] = (X, Y, light if spot else main)
        # `"separate": true`: where two fruit touch, the squares of the one
        # behind (the higher one) along the seam take the fruit's outline
        # tone (its darkest), so the two read as separate fruit
        if opt.get('separate'):
            discs = find_discs(D, set(inter))
            outline = pal[min(inter, key=lambda k: luma(pal[k]))]
            owner = {q: min(range(len(discs)), key=lambda i: math.dist((v[0], v[1]), discs[i][:2])) for q, v in squares.items()}
            for (qx, qy), i in owner.items():
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1), (1, -1), (-1, -1)):
                    j = owner.get((qx + dx, qy + dy))
                    if j is not None and j != i and discs[i][1] < discs[j][1]:
                        X, Y, _ = squares[(qx, qy)]
                        squares[(qx, qy)] = (X, Y, outline)
                        break
        for (X, Y, col) in squares.values():
            overlay.append({'x': round(X / kx - 0.5, 3), 'y': round(Y / ky - 0.5, 3), 'ch': opt.get('ch', '●'), 'c': col, 's': fsize})
        spec['_overlay'] = overlay
        return [''.join(r) for r in S], F, B
    if opt.get('size') == 'date':
        # the old palm's dates: one '●' / 'o' per WORLD character cell (1/s
        # sprite rows tall), packed into each fruit's disc, lit side brighter
        D = opt.get('scale', 1.0) / s  # a date's size (times `scale`), in sprite rows (em)
        step_r, step_c = D * 0.62, D * 0.62 / 0.6  # a '●' is ~0.62 em across
        for cx, cy, rad in find_discs(spec['detail'], set(inter)):
            c0, r0 = cx / kx - 0.5, cy / ky - 0.5
            rr, rc = rad / ky, rad / kx  # disc radius in sprite rows / cols
            n = 0
            y = -rr + step_r / 2
            while y <= rr - step_r / 2 + 1e-6 or n == 0:
                x = -rc + step_c / 2 + (step_c / 2 if round((y + rr) / step_r) % 2 else 0)
                while x <= rc - step_c / 2 + 1e-6:
                    if (x / rc) ** 2 + (y / rr) ** 2 <= 1.0:
                        litp = (x / rc + y / rr) < -0.4
                        ch = '●' if hash01(int(x * 10), int(y * 10), 5) < 0.6 else 'o'
                        overlay.append({'x': round(c0 + x, 2), 'y': round(r0 + y, 2), 'ch': ch, 'c': lit if litp else mid, 's': round(D, 2)})
                        n += 1
                    x += step_c
                y += step_r
                if n == 0 and y > rr:
                    overlay.append({'x': round(c0, 2), 'y': round(r0, 2), 'ch': '●', 'c': mid, 's': round(D, 2)})
                    break
        spec['_overlay'] = overlay
        return [''.join(r) for r in S], F, B
    for cx, cy, rad in find_discs(spec['detail'], set(inter)):
        c0, r0 = cx / kx - 0.5, cy / ky - 0.5
        drows = 2 * rad / ky  # fruit diameter in sprite rows
        if per == 1:
            spots = [(0, 0, 1.0)]
        else:
            spots = [(math.cos(a) * 0.32, math.sin(a) * 0.32, 0.55) for a in (math.pi * 2 * i / per - math.pi / 2 for i in range(per))]
        for ox, oy, f in spots:
            sz = round(drows * f * size / 0.62, 2)  # a '●' fills about 0.62 of its em
            x, y = round(c0 + ox * drows / 0.6, 2), round(r0 + oy * drows, 2)
            overlay.append({'x': x, 'y': y, 'ch': '●', 'c': mid, 's': sz})
            overlay.append({'x': round(x - sz * 0.13 / 0.6, 2), 'y': round(y - sz * 0.15, 2), 'ch': '●', 'c': lit, 's': round(sz * 0.32, 2)})
    spec['_overlay'] = overlay
    return [''.join(r) for r in S], F, B


def enlarge_interactive(spec):
    """`"interactiveScale": f` redraws every blob of interactive keys in the
    detail map as a clean round disc f times its size (a fruit standing out
    from the leaves): lit top-left, shaded bottom-right, in front of
    everything; `"interactiveEyes": key` keeps three dots (a coconut's eyes)."""
    f = spec.get('interactiveScale')
    inter = spec.get('interactive') or []
    if not f or not inter or 'detail' not in spec:
        return
    D = [list(r) for r in spec['detail']]
    H, W = len(D), max(len(r) for r in D)
    for r in D:
        r.extend('.' * (W - len(r)))
    eye = spec.get('interactiveEyes')
    blob_keys = set(inter) | ({eye} if eye else set())
    seen, blobs = set(), []
    for y in range(H):
        for x in range(W):
            if D[y][x] in inter and (x, y) not in seen:
                stack, cells = [(x, y)], []
                seen.add((x, y))
                while stack:
                    cx, cy = stack.pop()
                    cells.append((cx, cy))
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in seen and D[ny][nx] in inter:
                            seen.add((nx, ny))
                            stack.append((nx, ny))
                if len(cells) >= 6:
                    blobs.append(cells)
    # tones of the fruit, light -> dark
    pal = spec['palette']
    tones = sorted(inter, key=lambda k: -luma(pal[k]))
    # one blob may be two touching fruit: split by its own width/height ratio
    discs = []
    for cells in blobs:
        xs = [c[0] for c in cells]
        ys = [c[1] for c in cells]
        w, h = max(xs) - min(xs) + 1, max(ys) - min(ys) + 1
        # a lone disc fills ~0.79 of its box; two overlapping ones much less
        two = len(cells) / (w * h) < 0.66 or max(w, h) / min(w, h) > 1.3
        if two:
            # two touching fruit: split with a 2-means on the cell positions
            a, b = min(cells), max(cells)
            for _ in range(8):
                ga = [c for c in cells if math.dist(c, a) <= math.dist(c, b)]
                gb = [c for c in cells if math.dist(c, a) > math.dist(c, b)]
                if not ga or not gb:
                    break
                a = (sum(c[0] for c in ga) / len(ga), sum(c[1] for c in ga) / len(ga))
                b = (sum(c[0] for c in gb) / len(gb), sum(c[1] for c in gb) / len(gb))
            groups = [ga, gb]
        else:
            groups = [cells]
        for g in groups:
            if not g:
                continue
            cx = sum(c[0] for c in g) / len(g) + 0.5
            cy = sum(c[1] for c in g) / len(g) + 0.5
            r = math.sqrt(len(g) / math.pi)
            discs.append((cx, cy, r * f))
    for cells in blobs:  # the old fruit pixels: whatever was behind them shows
        for x, y in cells:
            nb = [D[y + dy][x + dx] for dx, dy in ((2, 0), (-2, 0), (0, -2)) if 0 <= y + dy < H and 0 <= x + dx < W and D[y + dy][x + dx] not in blob_keys]
            D[y][x] = nb[0] if nb else '.'
    for cx, cy, r in sorted(discs, key=lambda d: d[1]):
        for y in range(max(0, int(cy - r - 1)), min(H, int(cy + r + 2))):
            for x in range(max(0, int(cx - r - 1)), min(W, int(cx + r + 2))):
                dd = math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r
                if dd > 1:
                    continue
                light = math.hypot(x + 0.5 - (cx - r * 0.35), y + 0.5 - (cy - r * 0.35)) / r
                i = min(len(tones) - 1, int(light * len(tones) * 0.75))
                D[y][x] = tones[i]
        if eye:
            for ex, ey in ((-0.22, -0.05), (0.22, -0.05), (0.0, 0.3)):
                x, y = int(cx + ex * r), int(cy + ey * r)
                if 0 <= x < W and 0 <= y < H:
                    D[y][x] = eye
    spec['detail'] = [''.join(r) for r in D]


def block_interactive(sprite, fg, bg, spec):
    """`"interactiveBlock": [bx, by]`: interactive things (fruit) drawn coarser
    than the rest — fewer, bigger pixels. Their cells are grouped into bx x by
    blocks (3 x 2 is about square); a block more than half fruit is filled with
    its commonest fruit tone and carries ONE circle glyph (● inside, o on the
    rim, • where an eye is), the rest of the block is fill without a glyph."""
    bx, by = spec['interactiveBlock']
    pal = spec['palette']
    inter = spec.get('interactive') or []
    ihex = {pal[k].lower() for k in inter}
    lit = max(ihex, key=luma) if ihex else None
    eyehex = pal[spec['interactiveEyes']].lower() if spec.get('interactiveEyes') else None
    H = len(sprite)
    W = max(len(r) for r in sprite)
    S = [list(r.ljust(W)) for r in sprite]
    F = [list(r) + ['.'] * (W - len(r)) for r in fg]
    B = [list(r) + ['.'] * (W - len(r)) for r in bg]
    isfruit = lambda c, r: 0 <= r < H and 0 <= c < W and B[r][c].lower() in ihex

    def iseye(c, r):
        return eyehex and B[r][c].lower() == eyehex and any(isfruit(c + dx, r + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1))

    blocks = {}
    for r in range(H):
        for c in range(W):
            if isfruit(c, r) or iseye(c, r):
                blocks.setdefault((c // bx, r // by), []).append((c, r))
    full = {}
    for (gx, gy), cells in blocks.items():
        n = sum(1 for c in range(gx * bx, gx * bx + bx) for r in range(gy * by, gy * by + by) if r < H and c < W)
        tones = [B[r][c].lower() for c, r in cells if B[r][c].lower() in ihex]
        if tones and len(cells) * 2 >= n:
            full[(gx, gy)] = (max(set(tones), key=tones.count), any(iseye(c, r) for c, r in cells))
    for (gx, gy), cells in blocks.items():  # thin fruit fringes that don't make a block
        if (gx, gy) not in full:
            for c, r in cells:
                S[r][c], F[r][c], B[r][c] = ' ', '.', '.'
    for (gx, gy), (tone, eye) in full.items():
        rim = any((gx + dx, gy + dy) not in full for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        for r in range(gy * by, min(H, gy * by + by)):
            for c in range(gx * bx, min(W, gx * bx + bx)):
                S[r][c], F[r][c], B[r][c] = ' ', '.', tone
        gc, gr = min(W - 1, gx * bx + bx // 2), gy * by
        S[gr][gc] = '•' if eye else ('o' if rim else '●')
        F[gr][gc] = shift(tone, -0.45) if eye else shift(tone, 0.45) if tone == lit else (shift(tone, -0.3) if luma(tone) > 150 else shift(tone, 0.35))
    return [''.join(r) for r in S], F, B


def nofill_interactive(sprite, fg, bg, spec):
    """`"interactiveNoFill": true`: interactive things (fruit) drawn like the
    palm's dates — circle glyphs in the fruit's own colours and NO cell fill,
    so they stand apart from the filled leaves and trunk. Eyes become a dark •.
    The glyph colours go into the asset's `blend` keys (drawn without backing)."""
    pal = spec['palette']
    inter = spec.get('interactive') or []
    ihex = {pal[k].lower() for k in inter}
    lit = max(ihex, key=luma) if ihex else None
    eyehex = pal[spec['interactiveEyes']].lower() if spec.get('interactiveEyes') else None
    H = len(sprite)
    W = max(len(r) for r in sprite)
    S = [list(r.ljust(W)) for r in sprite]
    F = [list(r) + ['.'] * (W - len(r)) for r in fg]
    B = [list(r) + ['.'] * (W - len(r)) for r in bg]
    fruit = lambda c, r: 0 <= r < H and 0 <= c < W and B[r][c].lower() in ihex
    nofill = set()
    for r in range(H):
        for c in range(W):
            t = B[r][c].lower()
            if t in ihex:
                inside = all(fruit(c + dx, r + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                S[r][c] = '●' if inside else 'o'
                F[r][c] = shift(t, 0.35) if t == lit else t
            elif eyehex and t == eyehex and sum(fruit(c + dx, r + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 2:
                S[r][c] = '•'
                F[r][c] = shift(t, -0.2)
            else:
                continue
            B[r][c] = '.'
            nofill.add(F[r][c].lower())
    spec['_blend_hex'] = nofill
    return [''.join(r) for r in S], F, B


def recolor_asset(asset, rc):
    """`"recolor": {"leaf": [stops], "trunk": [stops], "nut": [main, mid, dark]}`:
    a colour variant. Every palette tone goes to leaf (green hue) or trunk
    (everything else) and is mapped by its brightness within that group onto
    the target ramp (dark -> light); fruit overlay colours map main / mid /
    dark (by brightness) onto `nut`."""
    import colorsys

    def ramp(stops, t):
        t = max(0.0, min(1.0, t)) * (len(stops) - 1)
        i = min(int(t), len(stops) - 2)
        f = t - i
        a, b = hex2rgb(stops[i]), hex2rgb(stops[i + 1])
        return rgb2hex([x + (y - x) * f for x, y in zip(a, b)])

    pal = asset['palette']
    groups = {'leaf': [], 'trunk': []}
    for k, h in pal.items():
        hh = colorsys.rgb_to_hls(*(v / 255 for v in hex2rgb(h)))[0]
        groups['leaf' if 0.2 < hh < 0.55 else 'trunk'].append(k)
    for g, keys in groups.items():
        if not keys or g not in rc:
            continue
        lo = min(luma(pal[k]) for k in keys)
        hi = max(luma(pal[k]) for k in keys)
        new = {k: ramp(rc[g], (luma(pal[k]) - lo) / max(1, hi - lo)) for k in keys}
        pal.update(new)
    if rc.get('nut') and asset.get('overlay'):
        tones = sorted({o['c'].lower() for o in asset['overlay']} | {o['cl'].lower() for o in asset['overlay'] if o.get('cl')}, key=lambda h: -luma(h))
        n = rc['nut']
        m = {h: n[0] if i == 0 else n[-1] if i == len(tones) - 1 else n[min(1, len(n) - 1)] for i, h in enumerate(tones)}
        for o in asset['overlay']:
            o['c'] = m.get(o['c'].lower(), o['c'])
            if o.get('cl'):
                o['cl'] = m.get(o['cl'].lower(), o['cl'])


def build(spec):
    s = density(spec)
    if spec.get('interactiveBig'):
        spec.pop('interactiveNoFill', None)  # the big circles replace the small fruit glyphs entirely
        spec.pop('interactiveStyle', None)
    enlarge_interactive(spec)
    if 'detail' in spec and 'pixels' not in spec:
        spec['pixels'] = pixels_from_detail(spec['detail'], spec.get('detailPerPixel', 1), spec.get('detailFill', 0.35))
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
        if spec.get('interactiveBig'):
            sprite, fg, bg = big_interactive(sprite, fg, bg, spec, s)
        if spec.get('interactiveBlock'):
            sprite, fg, bg = block_interactive(sprite, fg, bg, spec)
        if spec.get('interactiveNoFill') and spec.get('interactiveStyle') != 'dates':
            sprite, fg, bg = nofill_interactive(sprite, fg, bg, spec)
        colors = [''.join(key(h) for h in r) for r in fg]
        bgs = [''.join(key(h) for h in r) for r in bg]
        solid = [''.join('#' if ch != ' ' else ' ' for ch in r) for r in sprite]
        if spec.get('solidKeys'):
            # only these materials block (e.g. a trunk; the crown stays walkable)
            hexes = {spec['palette'][k].lower() for k in spec['solidKeys']}
            solid = [''.join('#' if h in hexes else ' ' for h in r) for r in bg]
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
    if spec.get('_overlay'):
        asset['overlay'] = spec['_overlay']
    if spec.get('recolor'):
        recolor_asset(asset, spec['recolor'])
    if spec.get('_blend_hex'):
        asset['blend'] = ''.join(sorted(k for k, h in out_pal.items() if h in spec['_blend_hex']))
    return asset


if __name__ == '__main__':
    spec = json.load(open(sys.argv[1]))
    asset = build(spec)
    json.dump(asset, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
    print('%s: %dx%d game pixels -> %dx%d glyph cells at density %s' % (sys.argv[2], max(len(r) for r in spec['pixels']), len(spec['pixels']), max(len(r) for r in asset['sprite']), len(asset['sprite']), asset['scale']))
