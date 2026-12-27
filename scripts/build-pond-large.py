"""The island's big pond: pond-island drawn larger at the world's own pixel size (not the small
drawing stretched, whose pixels came out twice as coarse as everything round it). Same palette,
same lilies, same tree (its crown and trunk enlarged with EPX, so the edges stay crisp).
Writes src/data/assets/pond-island-large.json.   python3 scripts/build-pond-large.py"""
import json, random
import numpy as np, scipy.ndimage as ndi
A = 'src/data/assets/'
src = json.load(open(A + 'pond-island.json'))
random.seed(5); rng = np.random.default_rng(5)
W, H = 116, 76                          # pixels: 2 characters x 1 row each
yy, xx = np.mgrid[0:H, 0:W]
def noise(s): n = ndi.gaussian_filter(rng.standard_normal((H, W)), s); return n / (2 * n.std())
n1, n2, n3 = noise(5), noise(2.2), noise(1)
def ell(x, y, rx, ry): return 1 - np.hypot((xx - x) / rx, (yy - y) / ry)
# the outline of the reference picture (assets/refs/island-ref-v4.png), its pixels -> ours; its top left is (250, 572)
RX, RY = 250, 572
q = lambda x, y: ((x - RX) / 14.73 * 4, (y - RY) / 12.275 * 4)
from PIL import Image, ImageDraw
m = Image.new('L', (W, H), 0)
ImageDraw.Draw(m).polygon([q(*p) for p in [(272, 700), (290, 676), (318, 660), (332, 640), (348, 614), (380, 606), (440, 604), (510, 606), (545, 622), (575, 640),
    (600, 662), (632, 684), (644, 706), (630, 730), (598, 742), (572, 762), (540, 772), (505, 786), (460, 797), (420, 792), (380, 778), (338, 766), (312, 742), (288, 726)]], fill=1)
water = ndi.gaussian_filter(np.asarray(m, float) + .22 * n2 * (ndi.gaussian_filter(np.asarray(m, float), 2) > .05), 1.4) > .5
ix, iy = q(465, 697)
isle = (ell(ix, iy, 18, 11.5) + .06 * n1) > 0
lake = water & ~isle
g = np.full((H, W), '.')
dout = ndi.distance_transform_edt(~water)                       # px outside the water
north = np.roll(water, -2, 0) & ~water                          # the bank above the water: turf leaning over it
g[(dout > 0) & (dout + .7 * n3 < 1.6)] = 'E'; g[(dout > 0) & (dout < 1.5) & (n2 > .45)] = 'w'
g[north & (dout < 2.3)] = '3'
d = ndi.distance_transform_edt(lake) + .9 * n1 + .3 * n2
g[lake] = np.where(d[lake] < 1.5, 'C', np.where(d[lake] < 4.6, 'B', 'A'))
# the islet: a sand rim to the south, light grass, the tree's shadow
di = ndi.distance_transform_edt(isle)
g[isle] = np.where(di[isle] + .4 * n3[isle] < 1.5, 'E', np.where(di[isle] + .5 * n3[isle] < 2.6, 'J', np.where(n2[isle] > .7, 'M', 'L')))
sh = (ell(ix, iy + 1, 13, 7) + .05 * n2) > 0
g[sh & isle] = 'Z'; g[sh & isle & (ell(ix, iy + 1, 11.6, 5.8) + .06 * n3 < 0)] = 'I'
# the tree
bg = [r[::2] for r in src['bg']]
def crop(keys, r0, r1): return np.array([[c if c in keys and r0 <= y <= r1 else ' ' for c in row] for y, row in enumerate(bg)])
def epx(a):
    h, w = a.shape; o = np.repeat(np.repeat(a, 2, 0), 2, 1); p = np.pad(a, 1, constant_values=' ')
    for y in range(h):
        for x in range(w):
            u, l, r, b = p[y, x + 1], p[y + 1, x], p[y + 1, x + 2], p[y + 2, x + 1]
            if l == u and l != b and u != r: o[2 * y, 2 * x] = u
            if u == r and u != l and r != b: o[2 * y, 2 * x + 1] = r
            if l == b and l != u and b != r: o[2 * y + 1, 2 * x] = l
            if b == r and b != l and r != u: o[2 * y + 1, 2 * x + 1] = r
    return o
def big(a):                            # 2.5x: doubled twice, then every 1.6th pixel
    a = epx(epx(a)); return a[np.ix_((np.arange(int(a.shape[0] / 1.6)) * 1.6).astype(int), (np.arange(int(a.shape[1] / 1.6)) * 1.6).astype(int))]
trunk, crown = big(crop('NOP', 14, 18)), big(crop('WXxy', 4, 14))
ty, tx = np.nonzero(trunk != ' '); cx = int(round(tx.mean())); foot = ty.max()
for part in (trunk, crown):
    for y, x in zip(*np.nonzero(part != ' ')):
        Y, X = y - foot + int(iy) + 4, x - cx + int(ix)
        if 0 <= Y < H and 0 <= X < W: g[Y, X] = part[y, x]
# grey boulders in the water, lit from the upper left, a light ring where they meet it
for rx, ry, a, b in [(368, 622, 5.4, 4.2), (608, 712, 5, 4), (300, 694, 2.4, 1.6)]:
    x, y = q(rx, ry); e = ell(x, y, a, b) + .05 * n3; lit = (xx - x) / a + (yy - y) / b * 1.3
    ring = (ell(x, y + .8, a + 1.2, b + 1) > 0) & lake; g[ring] = 'C'
    g[e > 0] = np.where(lit[e > 0] < -.55, 'r', np.where(lit[e > 0] < .5, 's', 't'))
# cells, lilies (as drawn on the small pond), glyphs
cell = [list(''.join(c * 2 for c in row)) for row in g]
FLOWER, PAD = ['.SUUS.', 'RSFFSQ', 'RRlQQ.', '.QQQQ.'], ['.RRQ..', 'RQQ.Q.', '.QQQ..']
for x, y, art in [(26, 47, PAD), (31, 51, FLOWER), (74, 55, PAD), (90, 41, PAD)]:
    for j, row in enumerate(art):
        for i, c in enumerate(row):
            if c != '.' and g[y + j, x + i] in ('A', 'B', 'C'): cell[y + j][2 * (x + i)] = cell[y + j][2 * (x + i) + 1] = c
TONE = dict(A='0', B='1', C='2', E='e', F='i', D='b', W='q', X='q', x='q', y='x', S='l', U='n', R='c', Q='9', l='l', M='k', L='h', J='f',
            I='7', Z='7', P='d', O='8', N='5', w='w')
TONE['3'] = '3'; TONE.update(r='o', s='v', t='v')
col = [[('.' if c == '.' else TONE[c]) for c in r] for r in cell]; spr = [[' '] * (2 * W) for _ in cell]
for y, r in enumerate(cell):
    for x in range(0, 2 * W - 1, 2):
        k = r[x]
        if k != r[x + 1]: continue
        q = random.random()
        if k in 'ABC' and q < .018 and x + 5 < 2 * W and all(c in 'ABC' for c in r[x:x + 4]) and spr[y][x - 1] == ' ':
            for i in range(4 if q < .008 else 2): spr[y][x + i] = '~'; col[y][x + i] = {'A': '1', 'B': '2', 'C': '1'}[k]
        elif k in 'WXx' and q < .035: spr[y][x] = '+' if k == 'X' else '·'
        elif k in 'EFD' and q < .1: spr[y][x] = '·'
        elif k in 'LM' and q < .05: spr[y][x] = random.choice('"\'')
        elif k in 'w3' and q < .06: spr[y][x] = random.choice('"\'')
out = {**{k: src[k] for k in ('kind', 'interactable', 'sway', 'over', 'afloat', 'blend')},
       'palette': {**src['palette'], 'A': '#3399c1', 'B': '#50b7d6', 'r': '#c3c4bd', 's': '#9c9f9d', 't': '#747a80', 'o': '#d4d5cf', 'v': '#8b8f91'}, 'label': 'Big pond with island tree', 'scale': .5,
       'generated': {'source': 'pond-island.json', 'note': 'Drawn by scripts/build-pond-large.py: pond-island larger at the same pixel size, same palette, lilies and tree.'},
       'sprite': [''.join(r).rstrip() for r in spr], 'colors': [''.join(r) for r in col], 'bg': [''.join(r) for r in cell]}
out['sprite'] = [s.ljust(2 * W) for s in out['sprite']]
json.dump(out, open(A + 'pond-island-large.json', 'w'), ensure_ascii=False, indent=1)
# its collider: the whole water with the islet
w = json.load(open('src/data/world.json'))
w['colliders']['pond-island-large'] = [''.join('##' if x else '  ' for x in r) for r in water]
json.dump(w, open('src/data/world.json', 'w'), ensure_ascii=False, separators=(',', ':'))
