"""The island's big pond: pond-island with more water. Its islet, tree and lilies are taken over cell
by cell, the palette and the pixel size stay (placed at the same .85), and the water runs on from there
with the small pond's own edge: a ragged light rim, a thin mid-blue band, dark water, and on the bank
patches of sand between loose grass.
Writes src/data/assets/pond-island-large.json and its collider; run before build-island-layout.py.
python3 scripts/build-pond-large.py"""
import json, random
import numpy as np, scipy.ndimage as ndi
from PIL import Image, ImageDraw
A = 'src/data/assets/'
src = json.load(open(A + 'pond-island.json'))
random.seed(8); rng = np.random.default_rng(8)
SCALE = .85
W, H = 68, 44                           # pixels: 2 characters x 1 row each
def noise(s): n = ndi.gaussian_filter(rng.standard_normal((H, W)), s); return n / n.std()
n1, n2, n3 = noise(3), noise(1.3), noise(.7)
# the outline of the reference picture (assets/refs/island-ref-v4.png); our top left is its (250, 572)
RX, RY = 250, 572
q = lambda x, y: ((x - RX) / 14.73 * 4 / (2 * SCALE), (y - RY) / 12.275 * 2 / SCALE)
m = Image.new('L', (W, H), 0)
ImageDraw.Draw(m).polygon([q(*p) for p in [(272, 700), (290, 676), (318, 660), (332, 640), (348, 614), (380, 606), (440, 604), (510, 606), (545, 622), (575, 640),
    (600, 662), (632, 684), (644, 706), (630, 730), (598, 742), (572, 762), (540, 772), (505, 786), (460, 797), (420, 792), (380, 778), (338, 766), (312, 742), (288, 726)]], fill=1)
# small bays and lobes, in steps like the small pond's
water = ndi.gaussian_filter(np.asarray(m, float), 1.5) + .1 * n1 + .15 * np.repeat(np.repeat(noise(1)[::2, ::2], 2, 0), 2, 1) > .5
water = ndi.binary_fill_holes(ndi.binary_opening(water, iterations=1))
lab, _ = ndi.label(water); water = lab == np.bincount(lab[lab > 0]).argmax()
g = np.full((H, W), '.')
# the bank, as on the small pond
out, inn = ndi.distance_transform_cdt(~water, 'taxicab'), ndi.distance_transform_edt(water)
r = rng.random((H, W))
g[(out > 0) & (out <= 4) & (r < np.choose(np.clip(out, 0, 4), [0, .95, .5, .2, .07]))] = 'w'
g[(out > 0) & (out <= 2) & (r < .3)] = '3'
sand = (out > 0) & (out < 1.5 + (n3 > .9)) & (n1 + .5 * n2 > .1)
g[sand] = np.where(n3[sand] > .5, 'D', np.where(n3[sand] > -.4, 'E', 'F'))
# the water
d = inn + 1.1 * n2 + .45 * n3
g[water] = np.where(d[water] < 2.3, 'C', np.where(d[water] < 4, 'B', 'A'))
g[water & (g == 'C') & (n3 > .9)] = 'B'; g[water & (inn < 1.5) & (n3 < 1.2)] = 'C'
cell = np.repeat(g, 2, 1)
TONE = dict(A='0', B='1', C='2', E='e', F='i', D='b', w='w'); TONE['3'] = '3'
col = np.array([[TONE.get(c, '.') for c in row] for row in cell]); spr = np.full((H, 2 * W), ' ')
for y in range(H):                      # its few glyphs: ripples on the water, grains on the sand, blades in the grass
    for x in range(0, 2 * W - 2, 2):
        k, p = cell[y, x], random.random()
        if k in 'AB' and p < .02 and cell[y, x + 2] in 'AB': spr[y, x:x + 2] = '~'
        elif k in 'DEF' and p < .12: spr[y, x] = '·'
        elif k in 'w3' and p < .08: spr[y, x:x + 2] = list('"\'')
# the islet with the tree, and the lilies: the small pond's own cells
S = {k: np.array([list(l.ljust(72)) for l in src[k]]) for k in ('bg', 'colors', 'sprite')}
land = ~np.isin(S['bg'], list('ABC.w3')); land[:7] &= np.isin(S['bg'][:7], list('WXxy'))
lab, _ = ndi.label(land); isle = lab == lab[18, 35]
isle |= np.isin(S['bg'], list('WXxy'))
def take(mask, dx, dy):                 # dx in pixels
    for y, x in zip(*np.nonzero(mask)):
        for t, k in ((cell, 'bg'), (col, 'colors'), (spr, 'sprite')): t[y + dy, x + 2 * dx] = S[k][y, x]
ix, iy = q(465, 697); dx, dy = round(ix - 18), round(iy - 18.5)
# the dark and mid-blue water right round the islet comes with it
ring = ndi.binary_dilation(isle, iterations=2) & np.isin(S['bg'], list('AB')); ring[:9] = False
take(ring, dx, dy); take(isle, dx, dy)
def lily(y0, y1, x0, x1, X, Y):
    b = np.zeros(land.shape, bool); b[y0:y1 + 1, 2 * x0:2 * x1 + 2] = True
    take(b & np.isin(S['bg'], list('QRSTUF')), X - x0, Y - y0)
flower, flower2, pad, pad2 = (7, 10, 7, 9), (17, 20, 30, 33), (21, 24, 5, 8), (25, 28, 24, 27)
for art, x, y in [(flower, 18, 12), (pad, 10, 24), (pad2, 22, 34), (flower2, 53, 25), (pad2, 45, 35), (pad, 47, 14)]: lily(*art, x, y)
out = {**{k: src[k] for k in ('kind', 'interactable', 'sway', 'over', 'afloat', 'blend', 'palette')}, 'label': 'Big pond with island tree', 'scale': SCALE,
       'generated': {'source': 'pond-island.json', 'note': 'scripts/build-pond-large.py: pond-island with more water; islet, tree, lilies, palette and pixel size are its own.'},
       **{n: [''.join(l) for l in t] for n, t in (('sprite', spr), ('colors', col), ('bg', cell))}}
json.dump(out, open(A + 'pond-island-large.json', 'w'), ensure_ascii=False, indent=1)
# its collider: the whole water with the islet
w = json.load(open('src/data/world.json'))
w['colliders']['pond-island-large'] = [''.join('##' if x else '  ' for x in l) for l in water]
json.dump(w, open('src/data/world.json', 'w'), ensure_ascii=False, separators=(',', ':'))
