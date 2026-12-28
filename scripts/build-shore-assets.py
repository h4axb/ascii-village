"""The assets the island sketch (assets/refs/island-layout-v3.webp) shows and the game did not have:

    pier-shop      the shop's dock: a relative of the Steg (boardwalk-tiles), not its mirror image
    pier-house     the rope bridge between the house and the meadow, seen from the front like everything else
    boulder-a/b/c  the sketch's grey-beige boulders on the coast, in twos and threes
    path-post-a/b  the short wooden posts along the way from the bench to the Steg
    bush-low       a second bush: low, two lobes, in the palette of bush-simple

    python3 scripts/build-shore-assets.py       (numpy, Pillow)

Category A (glyph-asset skill): calm surfaces, light from the upper left, no outline, few glyphs of the
material. One art pixel is 5 characters x 3 lines, which is square on screen; at scale .1 it is half a
ground block, the pixel of the Steg. Every piece is drawn in three variants; the first one goes into the
game (src/data/assets), the others lie in design/island-layout/variants to choose from.
"""
import json, os, random
import numpy as np
from PIL import Image, ImageDraw
A, V = 'src/data/assets/', 'design/island-layout/variants/'
os.makedirs(V, exist_ok=True)

# the Steg's own wood (boardwalk-tiles): boards I D G c F light to dark, posts p q r, wet foot w v u
WOOD = {'A': '#ecd9bb', 'B': '#d0b28e', 'I': '#d2ab80', 'D': '#c49b73', 'G': '#ba8f68', 'c': '#b08763', 'F': '#a07958', 'J': '#81604a',
        'p': '#926b4e', 'q': '#a67c5a', 'r': '#7d5c47', 's': '#835f47', 't': '#674b3d', 'w': '#6f6058', 'v': '#6b7270', 'u': '#6a8a8c',
        'M': '#9caf5a', 'L': '#74a057'}
# the same boards, longer in the sun and the salt
GREY = {**WOOD, 'I': '#cdb08d', 'D': '#bfa07e', 'G': '#b39372', 'c': '#a8896a', 'F': '#987a5f'}

class Art:
    def __init__(s, w, h): s.w, s.h, s.g = w, h, np.full((h, w), '.', dtype='<U1')
    def put(s, x, y, k):
        if 0 <= x < s.w and 0 <= y < s.h: s.g[int(y), int(x)] = k
    def box(s, x0, y0, x1, y1, k):
        for y in range(y0, y1):
            for x in range(x0, x1): s.put(x, y, k)
    def rows(s): return [''.join(r) for r in s.g]

# what a thing stands in, in the game's own ground colours: it is drawn INTO the asset's foot and ends
GROUND = {'1': '#eed3a0', '2': '#dcb883', '3': '#8fb35c', '4': '#7a9f4e', '5': '#a9c96c', '6': '#c19965', '7': '#b48c5a', '8': '#caa26c', 'j': '#d3c5ae', 'k': '#b3a28b', 'l': '#8d7d6b', 'z': '#69a3b2'}
def post(a, x, top, foot, w=4, lean=0, cap=True, on='water', moss=False):
    """An upright post: light cap, lit left side. `on` is what it stands in at its very foot:
    water  its wood turns dark, then takes on the water's colour row by row (the game draws the rest of the
           depth, the lapping collar and the rings from the asset's `legs`)
    sand   a low drift round it, higher on the lit side;  grass  blades in front of it;  None  hidden."""
    n = foot - top
    for i in range(n):
        dx = round(lean * (1 - i / n))
        for c in range(w):
            k = 'q' if c == 0 else 'r' if c == w - 1 else 'p'
            if on == 'water' and i >= n - 6: k = 'rtwvuz'[i - n + 6] if c else 'pswvuz'[i - n + 6]
            a.put(x + dx + c, top + i, k)
    if cap:
        t = x + round(lean)
        for c in range(w): a.put(t + c, top, 'B'); a.put(t + c, top + 1, 'A' if c == 0 else 'D')
        a.put(t + w - 1, top, 'D')
    if moss: a.put(x, foot - 7, 'M'); a.put(x + 1, foot - 7, 'L'); a.put(x, foot - 8, 'L')
    if on == 'sand':
        for c, h in enumerate([1, 2, 2, 1, 1, 0]):
            for i in range(h): a.put(x - 1 + c, foot - 1 - i, '1' if i == h - 1 and c < 4 else '2')
    if on == 'grass': tuft(a, x - 1, foot, w + 2)

def tuft(a, x, y, w, seed=0):
    """Blades growing up in front of an edge: uneven, light tips."""
    rng = random.Random(x * 7 + y + seed)
    for c in range(w):
        h = rng.choice([1, 2, 2, 3])
        for i in range(h): a.put(x + c, y - 1 - i, '4' if i == 0 else '5' if i == h - 1 and rng.random() < .4 else '3')

def drift(a, x0, x1, y, keys, seed, up=3, gap=.0):
    """Ground carried over a board's edge: a low, uneven bank of it, two tones."""
    rng = random.Random(seed); h = rng.randint(1, up)
    for x in range(x0, x1):
        h = max(0, min(up, h + rng.choice([-1, 0, 0, 0, 1])))
        for i in range(h): a.put(x, y - 1 - i, keys[1] if i == h - 1 and rng.random() < .45 else keys[0])

def rope(a, x, y, w=3):
    for c in range(-1, w + 1): a.put(x + c, y, 'A'); a.put(x + c, y + 1, 'B' if c < w else 'D')
    a.put(x + w, y + 2, 'B'); a.put(x + w + 1, y + 3, 'A'); a.put(x + w, y + 4, 'B')

def boards(rng, n, total):
    """Widths of n boards that add up to total, none like its neighbours."""
    w = [4 + rng.choice([0, 0, 1, 1, 2]) for _ in range(n)]
    while sum(w) != total:
        i = rng.randrange(n); d = 1 if sum(w) < total else -1
        if 3 <= w[i] + d <= 6: w[i] += d
    return w

def mound(a, x0, x1, foot, up, keys, seed):
    """A heap of ground trodden against a foot: it hides the foot, steps down to both sides, is lit on
    its upper left and ends in a broken edge, so there is no line between the thing and the ground."""
    rng = random.Random(seed); n = x1 - x0; lit, mid, dark = keys
    for c in range(n):
        u = (c + .5) / n * 2 - 1
        h = round(up * max(0, 1 - abs(u) ** 2.2) + rng.choice([0, 0, .5]))
        d = 1 if abs(u) > .8 else rng.choice([1, 2])                    # it runs out below the foot as well
        for i in range(-d, h): a.put(x0 + c, foot - 1 - i, lit if i == h - 1 and u < .35 else dark if u > .55 or (i < 0 and rng.random() < .3) else mid)
WOOD.update(GROUND); GREY.update(GROUND)
SOIL, SANDY = ('8', '6', '7'), ('1', '2', '2')

def dock(seed, boards_n=10, tilt=1, gap=None, new=6, roped=True, pal=WOOD, short=()):
    """The shop's dock, its boards running away from the viewer as on the Steg. 54 x 46 px: the deck
    3..51 x 9..35, a dark front beam, posts behind it, posts in front standing in the water."""
    rng = random.Random(seed); a = Art(60, 48); y0, y1, x0 = 9, 35, 3
    back = [(6, 4, 0), (29, 5, -1), (46, 3, 0)]
    for x, top, lean in back: post(a, x, top, y0 + 4, lean=lean * tilt, on=None)
    ws = boards(rng, boards_n, 48); x, last = x0, ''
    ends = []
    for i, w in enumerate(ws):
        top = y0 + rng.choice([0, 0, 0, 1, -1]); bot = y1 + rng.choice([0, 0, 0, -1, 1])
        if i in short: bot -= 4
        if i == new: top, bot = y0 - 1, y1 + 1
        tone = 'I' if i == new else rng.choice([k for k in 'DDGGGc' if k != last]); last = tone
        dark = {'I': 'D', 'D': 'G', 'G': 'c', 'c': 'F'}[tone]; light = {'I': 'B', 'D': 'I', 'G': 'D', 'c': 'G'}[tone]
        ends.append((x, w, bot))
        if i == gap: a.box(x, top + 9, x + w, bot, 't'); a.box(x, top, x + w, top + 9, tone); a.put(x + 1, top + 9, tone); a.put(x, top + 9, tone); a.put(x, top + 10, tone); x += w; continue
        a.box(x, top, x + w, bot, tone)
        a.box(x + w - 1, top, x + w, bot, 'F')                        # the seam
        for _ in range(rng.choice([1, 2, 2])):                          # worn, lighter or darker patches along the grain
            py, ph = rng.randrange(top, bot - 6), rng.randrange(4, 10); k = rng.choice([light, dark, dark]); px = x + rng.randrange(0, max(1, w - 2))
            a.box(px, py, px + rng.choice([1, 2]), min(bot, py + ph), k)
        for ny in (top + 2, bot - 3): a.put(x + (w - 1) // 2, ny, 'J')  # its nails
        x += w
    for x, w, bot in ends: a.box(x, bot, x + w, bot + 2, 's'); a.box(x, bot + 2, x + w, y1 + 3, 't')
    front = [(4, 25, 45, 0), (20, 27, 45, 2), (45, 27, 43, 0)]
    for i, (x, top, foot, lean) in enumerate(front): post(a, x, top, foot, lean=lean * tilt, moss=i == 0, on='sand' if i == 2 else 'water')
    if roped: rope(a, front[2][0], front[2][1] + 3, 4)
    # the land end lies in the ground: the way's soil runs up over the last boards, highest where people
    # walk, sand and grass over the beam's end, and the corner post is dug in
    mid = (y0 + y1) / 2 - 3
    for y in range(y0 - 1, y1 + 4):
        u = (y - mid) / 17; n_ = max(1, round(7 * (1 - min(1, abs(u)) ** 1.8) + rng.choice([-1, 0, 0, 0, 1])))
        for x in range(51 - n_, 53 + (abs(u) < .8) + rng.choice([0, 1])):
            if x == 51 - n_ and rng.random() < .3: continue
            sand_ = y > y1 - 4; k = rng.choice('112') if sand_ else rng.choice('867') if x == 51 - n_ else '7' if rng.random() < .05 else '6'
            if front[2][0] <= x < front[2][0] + 5 and y >= front[2][1]: continue
            a.put(x, y, k)
    mound(a, front[2][0] - 3, front[2][0] + 9, front[2][2], 3, SANDY, seed)
    tuft(a, 51, y1 - 1, 3, seed); tuft(a, 50, y0 + 1, 3, seed + 3); tuft(a, 53, y1 + 3, 3, seed + 1)
    return a, pal, dict(deck=[x0, y0, x0 + 48, y1 + 1], legs=[[x + 2, f - 1] for x, _, f, _ in front[:2]],
                        front=[[min(x, x + l * tilt), t, max(x, x + l * tilt) + (6 if roped and i == 2 else 4), f] for i, (x, t, f, l) in enumerate(front)])


ROPE = {'R': '#cdb489', 'S': '#a98a60', 'T': '#6f5a41', 'U': '#b5814f', 'V': '#dba46c'}   # rope light to dark; a post's cut top
def stout(a, x, foot, h, wrap=4):
    """A stout, round post w 7 px, the bridge hangs on it: a warm cut top, light from the left, the rope wound
    round it `wrap` px below the top. Its foot is left square: a mound() goes over it."""
    top = foot - h
    for i in range(1, h):
        for c in range(7):
            if i == 1 and c in (0, 6): continue
            a.put(x + c, top + i, 'qppppsr'[c] if (i * 5 + c) % 17 else 's')
    a.box(x + 1, top, x + 6, top + 1, 'V'); a.box(x, top + 1, x + 7, top + 3, 'V'); a.box(x + 1, top + 3, x + 6, top + 4, 'U')
    a.box(x + 1, top + 1, x + 4, top + 2, 'I'); a.put(x + 4, top + 2, 'U'); a.put(x + 6, top + 2, 'U')
    a.box(x - 1, top + 3 + wrap, x + 8, top + 4 + wrap, 'R'); a.box(x, top + 4 + wrap, x + 8, top + 5 + wrap, 'S'); a.box(x + 1, top + 5 + wrap, x + 7, top + 6 + wrap, 't')
    a.put(x + 4, top + 4 + wrap, 'T')

WOOD.update(ROPE); GREY.update(ROPE)
def line(a, x0, y0, x1, y1, k):
    n = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(int(n) + 1): a.put(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), k)

# a thing's own ground must be the terrain's colour on screen: see `structure: 0` in src/artDirection.ts
def bridge(seed, boards_=(5, 5, 4, 4, 4, 3, 3, 3, 3), gap=None, pal=WOOD, sag=6, two=False):
    """The rope bridge to the house (reference: four stout posts, sagging handrails tied to the boards), seen
    from the front like everything else. 44 x 62 px, the deck 18 wide.

    It hangs: nothing of it stands in the water. The boards lie loose, with dark gaps; the far ones slope
    towards us and look deeper, the near ones rise and look shallower. The rails belly out and down between
    the posts. The posts are dug into the ground on both sides, the way's soil runs up on the last board."""
    rng = random.Random(seed); a = Art(44, 62); x0, x1, y0 = 13, 31, 16
    L = sum(boards_) + len(boards_) - 1; y1 = y0 + L
    waist = lambda y: round(1.4 * np.sin(np.pi * np.clip((y - y0) / L, 0, 1)))       # lower = further from the eye = narrower
    for x, foot in ((x0 - 7, y0 + 3), (x1, y0 + 3)):
        stout(a, x, foot, 16); mound(a, x - 3, x + 10, foot, 2.4, SANDY, seed + x)
    for y in range(y0, y1):                                            # the two ropes that carry the boards
        for x in (x0 + 1 + waist(y), x1 - 2 - waist(y)): a.put(x, y, 'T')
    y, last = y0, ''
    for i, h in enumerate(boards_):
        l, r = x0 + waist(y + h / 2) + rng.choice([0, 0, -1]), x1 - waist(y + h / 2) + rng.choice([0, 0, 1])
        tone = rng.choice([k for k in ('DGGc' if i < 2 else 'GGcc' if i < 6 else 'DDG') if k != last]); last = tone
        dark = {'D': 'G', 'G': 'c', 'c': 'F'}[tone]; light = {'D': 'I', 'G': 'D', 'c': 'G'}[tone]
        turn = {2: 1, 5: -1}.get(i, 0)                                      # two hang a little askew
        for x in range(l, r):
            d = turn * (x > (l + r) // 2) if turn > 0 else (x <= (l + r) // 2) * -turn
            for q in range(h): a.put(x, y + q + d, light if q == 0 and rng.random() < .8 else 's' if q == h - 1 else tone)
        for _ in range(2):
            px, pw = rng.randrange(l, r - 5), rng.randrange(3, 8); py = y + 1 + rng.randrange(0, max(1, h - 2))
            for x in range(px, min(r, px + pw)): a.put(x, py, dark)
        if i == gap:
            for x in range(r - 8, r): a.box(x, y - 1, x + 1, y + h + 1, '.')
            for q in (0, 1): a.box(r - 8, y + q, r - 7 + (1 - q), y + q + 1, tone)
            for q in range(-1, h + 1): a.put(r - 2, y + q, 'T')
        y += h + 1
    for y in range(y0, y1):                                            # its own shade between the boards
        for x in range(x0 + 2, x1 - 2):
            if a.g[y, x] == '.' and gap is None: a.put(x, y, 't' if (x - x0) % 6 else 'J')
    # soil and sand from the stairs over the first board
    for x in range(x0 + 1, x1 - 1):
        u = abs((x + .5 - (x0 + x1) / 2) / 9); h = max(0, round(2.6 - 2 * u + rng.choice([-1, 0, 0, 1])))
        for i in range(-2, h): a.put(x, y0 + i, SANDY[2] if i == h - 1 and rng.random() < .5 else SANDY[0])
    # the near end: soil trodden up over the last board
    for x in range(x0 - 1, x1 + 1):
        u = (x + .5 - (x0 + x1) / 2) / 9.5; top = y1 + 2 - round(5 * max(0, 1 - abs(u) ** 1.8) + rng.choice([-1, 0, 0, 0, 1]))
        for yy in range(top, y1 + 4 + (abs(u) < .85)):
            if yy == top and yy < y1 - 1 and rng.random() < .3: continue
            a.put(x, yy, rng.choice(['8', '6', '6', '7']) if yy == top else '7' if rng.random() < .05 else '6')
    # the handrails: from wrap to wrap, down and outwards in the middle, tied to the boards
    near = y1 + 4
    for side in (-1, 1):
        ex = x0 if side < 0 else x1 - 1
        def rail(t, low=0):
            hang = 4 * t * (1 - t)
            return ex + side * (1.6 + 3.2 * hang - low * .7), (y0 - 4) + (near - 8 - y0 + 4) * t + (sag - 2) * hang * (1 - .3 * t) + low * hang
        for t in (.16, .32, .48, .64, .8):
            rx, ry = rail(t); by = ry + 7 - 1.5 * 4 * t * (1 - t)
            line(a, rx, ry + 1, ex - side * waist(by), by, 'T')
        for low in ((0, 3) if two else (0,)):
            for i in range(161):
                rx, ry = rail(i / 160, low); a.put(round(rx) + 1, round(ry), 'S'); a.put(round(rx), round(ry) + 1, 'S')
            for i in range(161):
                rx, ry = rail(i / 160, low); a.put(round(rx), round(ry), 'R' if (i // 7) % 5 else 'B')
        for t in (.16, .32, .48, .64, .8):
            rx, ry = rail(t); a.box(round(rx), round(ry), round(rx) + 2, round(ry) + 2, 'S'); a.put(round(rx), round(ry), 'B'); a.put(round(rx) + 1, round(ry) + 2, 'T')
    for x in (x0 - 7, x1):
        stout(a, x, near, 17); mound(a, x - 3, x + 10, near, 3.2, SOIL, seed + x)
    return a, pal, dict(deck=[x0 - 1, y0 - 2, x1 + 1, y1 + 4], legs=[], front=[[x - 1, near - 17, x + 8, near + 1] for x in (x0 - 7, x1)])

STONE = {'a': '#ded2bd', 'b': '#c9baa2', 'c': '#b3a28b', 'd': '#9a8975', 'e': '#837364', 'm': '#9caf5a', 'n': '#7ea15b'}
def boulders(seed, balls, w, h, moss=.0, pal=STONE):
    """Rounded stones pressed against each other, the back ones first: each lit from the upper left in
    four steps, its foot a little flat, a few pixels off the round so none looks turned on a lathe."""
    rng = random.Random(seed); a = Art(w, h)
    for cx, cy, rx, ry in balls:
        ph = [rng.uniform(0, 6.3) for _ in range(3)]
        for y in range(h):
            for x in range(w):
                u, v = (x + .5 - cx) / rx, (y + .5 - cy) / ry
                if v > .72: continue
                t = np.arctan2(v, u); r = np.hypot(u, v) / (1 + .07 * np.sin(2 * t + ph[0]) + .05 * np.sin(3 * t + ph[1]))
                if r > 1: continue
                lit = -.55 * u - .8 * v + .12 * np.sin(x * .9 + ph[2])
                k = 'a' if lit > .62 else 'b' if lit > .15 else 'c' if lit > -.32 else 'd'
                if v > .55: k = 'e' if u > -.2 else 'd'
                a.put(x, y, k)
        for y in range(h):                                            # no lone pixel sticks out on top
            for x in range(1, w - 1):
                if a.g[y, x] != '.' and a.g[y, x - 1] == '.' == a.g[y, x + 1]: a.g[y, x] = '.'
        if moss and rng.random() < moss:
            for i in range(rng.choice([3, 4, 5])): a.put(cx - rx * .3 + i, cy - ry * .8 + (i > 2), 'm' if i < 3 else 'n')
    return a, pal, {}

def path_post(lean, h, cut):
    a = Art(6, h + 3)
    for i in range(h):
        dx = round(lean * (1 - i / h))
        for c in range(4): a.put(1 + dx + c, 1 + i, ['q', 'p', 'p', 'r'][c])
    t = 1 + round(lean)
    for c in range(4): a.put(t + c, 0 + (c == 3 and cut), 'B' if c < 3 else 'D'); a.put(t + c, 1 + (c == 3 and cut), 'A' if c == 0 else 'D')
    a.put(2 + round(lean / 2), h // 2 + 1, 'J'); a.box(1, h, 5, h + 1, 's')
    a.put(0, h, 'L'); a.put(0, h - 1, 'M'); a.put(5, h, 'L'); a.put(1, h + 1, 'M'); a.put(4, h + 1, 'L')
    return a, WOOD, {}

LEAF = {'5': '#adbd99', '6': '#9cc39c', '7': '#79a98b', '8': '#5f9079', '9': '#4f7f6e', '4': '#c6dfb8'}   # bush-simple's
def bush(seed, balls, w, h):
    a, _, _ = boulders(seed, balls, w, h); g = a.g
    for f, t in zip('abcde', '46789'): g[g == f] = t
    return a, LEAF, {}

def save(slug, made, label, kind, scale, glyph, dirs, fixed=False):
    """5 x 3 characters per pixel; a glyph of the material on a few cells only."""
    a, pal, extra = made; rng = random.Random(slug)
    g = a.rows(); ys = [i for i, r in enumerate(g) if r.strip('.')]
    bg = [''.join(k * 5 for k in r) for r in g for _ in range(3)]
    spr = [[' '] * (a.w * 5) for _ in bg]
    for y in range(a.h):
        for x in range(a.w):
            if g[y][x] != '.' and rng.random() < .05: spr[y * 3 + 1][x * 5 + 2] = rng.choice(glyph)
    out = {'generated': {'source': 'scripts/build-shore-assets.py'}, 'label': label, 'kind': kind, 'interactable': False, 'scale': scale,
           **({'fixedScale': True} if fixed else {}), 'palette': {k: v for k, v in pal.items() if any(k in r for r in g)}}
    if 'deck' in extra: extra = {'deck': [v * (5, 3)[i % 2] for i, v in enumerate(extra['deck'])], 'legs': [[round(x * 5), round(y * 3)] for x, y in extra['legs']],
                                 **({'front': [[v * (5, 3)[i % 2] for i, v in enumerate(b)] for b in extra['front']]} if 'front' in extra else {})}
    out.update(extra); out.update(sprite=[''.join(r) for r in spr], colors=[r for r in bg], bg=bg)
    json.dump(out, open(dirs + slug + '.json', 'w'), ensure_ascii=False, indent=1)
    im = Image.new('RGBA', (a.w, a.h))
    for y in range(a.h):
        for x in range(a.w):
            if g[y][x] != '.': im.putpixel((x, y), tuple(int(pal[g[y][x]][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return im, scale

W_, S_, L_ = '·—', '·∘', '·+'
R = {}   # row of the sheet -> its pictures
R['Shop-Steg'] = [save('pier-shop', dock(5), 'Dock (shop)', 'bridge', .1, W_, A, True),
                  save('pier-shop-b', dock(12, boards_n=11, gap=3, new=99, roped=False, pal=GREY, short=(7,)), 'Dock B', 'bridge', .1, W_, V, True),
                  save('pier-shop-c', dock(23, boards_n=9, tilt=-1, new=2, short=(8,)), 'Dock C', 'bridge', .1, W_, V, True)]
R['Hausbruecke'] = [save('pier-house', bridge(4), 'Rope bridge (house)', 'bridge', .1, W_, A, True),
                    save('pier-house-b', bridge(9, two=True), 'Rope bridge B', 'bridge', .1, W_, V, True),
                    save('pier-house-c', bridge(17, gap=4, pal=GREY, sag=8), 'Rope bridge C', 'bridge', .1, W_, V, True)]
B1 = [(20, 10.5, 8, 8), (9, 11.5, 9, 7.5)]; B2 = [(9, 9, 7, 8), (20, 10, 10, 9), (30, 13, 5, 4.5)]; B3 = [(8, 7.5, 7.5, 6.5)]
R['Felsen'] = [save('boulder-a', boulders(1, B1, 29, 17, .5), 'Shore boulders', 'boulder', .1, S_, A),
               save('boulder-b', boulders(2, B2, 36, 17, .4), 'Shore boulders', 'boulder', .1, S_, A),
               save('boulder-c', boulders(3, B3, 16, 12, 0), 'Shore boulder', 'boulder', .1, S_, A)]
R['Pfosten + Busch'] = [save('path-post-a', path_post(0, 11, 0), 'Path post', 'boulder', .1, W_, A),
                        save('path-post-b', path_post(1, 10, 1), 'Path post', 'boulder', .1, W_, A),
                        save('bush-low', bush(6, [(8, 6.5, 5.2, 5.6), (17, 7.5, 5.5, 5), (4.2, 8.6, 3.9, 3.3), (12, 8, 5, 4.4), (21, 9, 3.4, 2.8)], 25, 12), 'Low bush', 'boulder', .1, L_, A)]
if __name__ == '__main__':
    z = 10
    im = Image.new('RGB', (1960, 2060), (143, 189, 95)); d = ImageDraw.Draw(im); y = 10
    d.rectangle([0, 0, 1960, 1200], fill=(88, 190, 226))
    for name, pics in R.items():
        x = 20
        for p, s in pics:
            q = p.resize((round(p.width * z * s / .1), round(p.height * z * s / .1)), 0); im.paste(q, (x, y), q); x += q.width + 40
        y += max(round(p.height * z * s / .1) for p, s in pics) + 30
    import sys
    if len(sys.argv) > 1: im.crop((0, 0, 1960, min(y, 2060))).save(sys.argv[1])        # a plain sheet, to look at
