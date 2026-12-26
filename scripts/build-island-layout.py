"""Build the island layout of assets/refs/island-layout-v3.webp (the labelled
sketch: Haus, Beet, Flowers, Bench, Pond, Beach, Steg, Shop) into the game's data:

    src/data/mainIsland.json, shopIsland.json   the coast and the beaches (baked)
    src/data/ground.json                        paths, bed soil, meadows
    src/data/elevation.json                     the terraces: hills, rock faces, stairs, slopes
    src/data/world.json                         where every object stands
    src/data/pierBeach.json                     emptied (the old pier's coast)

    python3 scripts/build-island-layout.py      (numpy, scipy, Pillow)

All positions below are in the sketch's pixels, so they can be checked against it.
"""
import base64, json, math, random, struct
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

REF = 'assets/refs/island-layout-v3.webp'
D = 'src/data/'
PX, PY = 16.0, 16 / 1.2   # sketch px per map tile, across and down (a tile is 1.2 times as wide as tall)
OX, OY = 3.0, 7.0         # the sketch's top left corner on the map, tiles
GW, GH = 520, 290         # ground cells (4 x 2 per tile)
SHOP_C, SHOP_K = (1317, 276), 1.25  # the shop island is drawn 1.25x round its middle
random.seed(7)

def T(x, y):              # sketch px -> tiles
    if x > 1100:
        x, y = SHOP_C[0] + (x - SHOP_C[0]) * SHOP_K, SHOP_C[1] + (y - SHOP_C[1]) * SHOP_K
    return x / PX + OX, y / PY + OY

# ---- the shape -----------------------------------------------------------------
UP = 90                   # room added above the sketch: the house gets land behind it
im = np.asarray(Image.open(REF).convert('RGB')).astype(int)
im = np.concatenate([np.broadcast_to([123, 229, 234], (UP, im.shape[1], 3)), im])[:, :]
R, G, B = im[..., 0], im[..., 1], im[..., 2]
H, W = R.shape
water = (B > R + 25) & (B > 170)
# wood over the sea (Steg, the shop's dock) is not land
water[UP + 745:UP + 840, 803:910] = True
water[UP + 385:UP + 445, 1180:1250] = True
land = ndi.binary_opening(~water, iterations=3)
land = ndi.binary_closing(land, iterations=3)
lab, n = ndi.label(land)
size = ndi.sum(land, lab, range(1, n + 1))
land = np.isin(lab, [i + 1 for i, s in enumerate(size) if s > 20000])
land[UP + 1016:] = False       # (the picture's edge)
# holes: the pond is an object on the ground, the lagoon under the bed is sea
hole = ndi.binary_fill_holes(land) & ~land
lagoon = np.zeros_like(land); lagoon[UP + 295:UP + 385, 245:470] = True
land |= hole & ~lagoon
def shape(draw):          # a hand-drawn shape in sketch px, its outline wobbled a little
    m = Image.new('L', (W, H), 0); draw(ImageDraw.Draw(m))
    yy, xx = np.mgrid[0:H, 0:W]
    dx = 5 * np.sin(yy / 19 + 1) + 3 * np.sin(xx / 11); dy = 5 * np.sin(xx / 23) + 3 * np.sin(yy / 9 + 2)
    a = ndi.gaussian_filter(np.asarray(m, float), 7)
    return ndi.map_coordinates(a, [yy + dy, xx + dx], order=1) > 127
def river(pts):
    from scipy.interpolate import splprep, splev
    a = np.array(pts, float); t, _ = splprep(a.T, s=0, k=3)
    q = np.array(splev(np.linspace(0, 1, 500), t)).T
    def go(d):
        for x, y, w in q: d.ellipse([x - w, UP + y - w, x + w, UP + y + w], fill=255)
    return shape(go)
# more ground round the house, with a coast to the north of it
yard = shape(lambda d: d.polygon([(x, UP + y) for x, y in [(238, 128), (262, 62), (312, 12), (372, -34), (440, -46), (520, -40),
             (588, -22), (640, 18), (672, 70), (664, 122), (612, 150), (520, 158), (400, 190), (250, 190)]], fill=255))
land |= yard
# the channel between the house's part and the rest: bay - under the bridge - lagoon - west coast (x, y, half width)
land &= ~river([(580, 200, 32), (520, 216, 31), (473, 246, 32), (425, 314, 30), (350, 352, 30), (270, 350, 28), (190, 336, 25), (110, 330, 27), (30, 330, 34)])
# a small way across it in the west: from the beach to the bed
land |= river([(192, 268, 24), (186, 300, 19), (194, 335, 18), (212, 366, 21), (222, 400, 26)])
sea = ~land

# the hills (sketch px): the ground rises to L2 there, with a rock face on the south side.
# FACE: how far that face reaches down below the edge (5 rows)
HILLS = {
    'house': [(285, 62), (326, 8), (400, -20), (520, -16), (590, 8), (630, 52), (644, 95), (630, 138), (560, 164), (438, 166),   # the yard
              (424, 194), (416, 244), (388, 276), (338, 288), (284, 288), (242, 270), (232, 215), (244, 150)],                    # and the bed
    'flowers': [(622, 262), (680, 230), (745, 238), (805, 242), (846, 290), (842, 330), (800, 352), (745, 350), (690, 340), (645, 324), (616, 296)],
    'east': [(606, 436), (650, 414), (694, 420), (714, 456), (722, 486), (702, 512), (676, 514), (654, 542), (626, 534), (606, 500), (590, 462)],
    'south': [(398, 846), (450, 852), (510, 836), (575, 846), (630, 832), (682, 850), (668, 884), (640, 902), (606, 934), (572, 930), (540, 908), (500, 916), (468, 904), (440, 882), (412, 872)],
    'shop': [(1290, 108), (1340, 86), (1370, 110), (1362, 170), (1376, 240), (1384, 300), (1370, 326), (1318, 331), (1264, 322), (1258, 250), (1264, 190)],
}
_n = np.random.default_rng(11)
def field(sig):           # smooth noise over the sketch, about -1..1
    a = ndi.gaussian_filter(_n.standard_normal((H, W)), sig); return np.clip(a / (2 * a.std()), -1, 1)
gy_, gx_ = np.mgrid[0:H, 0:W].astype(float)
wx, wy = field(13), field(13)
def wander(m, k):         # the same shape with an edge that swings in and out by up to k px
    return ndi.map_coordinates(m.astype(float), [gy_ + wy * k, gx_ + wx * k], order=1, mode='nearest') > .5
hill = np.zeros_like(land)
for name, q in HILLS.items():
    hill |= wander(shape(lambda d: d.polygon([(x, UP + y) for x, y in q], fill=255)), {'house': 5, 'shop': 5}.get(name, 13))
hill = ndi.binary_opening(hill, iterations=5)
hill &= land
FACE = 5 * PY / 2
def on_face(x, y):        # a point on a hill's rock face, or on its very edge
    f = FACE / (SHOP_K if x > 1100 else 1)
    at = lambda v: hill[int(np.clip(UP + v, 0, H - 1)), int(np.clip(x, 0, W - 1))]
    return not at(y + 5) and any(at(y - k) for k in range(0, int(f) + 6, 3))

sandy = (R > 225) & (G > 195) & (B > 135) & (R - G < 45)
grassy = (G > R + 12) & (G > 190) & (B < 150)
seed = np.zeros((H, W), int); seed[sandy] = 1; seed[grassy] = 2
box = lambda x0, y0, x1, y1: (slice(y0, y1), slice(x0, x1))
# labels and buildings on grass: not sand
for b in [(400, 60, 525, 140), (300, 205, 390, 250), (660, 270, 790, 322), (462, 525, 565, 605),
          (405, 595, 625, 810), (1270, 235, 1382, 315), (440, 140, 505, 268)]:
    x0, y0, x1, y1 = b
    seed[box(x0, y0 + UP, x1, y1 + UP)] = 2
seed[ndi.binary_erosion(yard, iterations=8)] = 2     # the yard is grass, up to its own beach
near = ndi.distance_transform_edt(seed == 0, return_distances=False, return_indices=True)
cls = seed[near[0], near[1]]
sand = ndi.median_filter((cls == 1).astype(np.uint8), 9).astype(bool) & land
# the paths are the beach's colour but thin: sand only where broad or by the sea
broad = ndi.binary_dilation(ndi.binary_opening(sand, iterations=14), iterations=15) & sand
rim = sand & (ndi.distance_transform_edt(land) < 21)
sand = broad | rim | (land & (ndi.distance_transform_edt(land) < 15))
sand &= ~hill
for want, other in ((sand, 900), (land & ~sand, 2500)):   # no specks of one in the other
    l2, k = ndi.label(want)
    s2 = ndi.sum(want, l2, range(1, k + 1))
    small = np.isin(l2, [i + 1 for i, s in enumerate(s2) if s < other])
    sand = sand ^ small

def bake(name, x0, y0, x1, y1):
    k = SHOP_K if x0 > 1000 else 1
    tx, ty = T(x0, y0)
    c0, r0 = round(tx * 4), round(ty * 2)
    sx, sy = PX / 4 / k, PY / 2 / k
    cols, rows = int((x1 - x0) / sx), int((y1 - y0) / sy)
    f = lambda m: ndi.zoom(ndi.gaussian_filter(m[y0 + UP:y1 + UP, x0:x1].astype(float), 1.8), 1)
    L, S = f(land), f(sand)
    grid = []
    for r in range(rows):
        y = min(int((r + .5) * sy), L.shape[0] - 1)
        row = ''
        for c in range(cols):
            x = min(int((c + .5) * sx), L.shape[1] - 1)
            row += '.' if L[y, x] < .5 else 's' if S[y, x] * 2 > L[y, x] else 'g'
        grid.append(row)
    grid += ['.' * cols] * 8      # open sea below, or the engine draws its own shore past the grid
    rows += 8
    json.dump({'source': REF, 'x0': c0, 'y0': r0, 'cols': cols, 'rows': rows,
               'pic': {'px0': x0, 'py0': y0, 'sx': sx, 'sy': sy}, 'grid': grid}, open(D + name, 'w'), indent=0)
    print(name, cols / 4, 'x', rows / 2, 'tiles at', c0 / 4, r0 / 2)

bake('mainIsland.json', 10, -80, 910, 1024)
bake('shopIsland.json', 1190, 14, 1450, 540)

# ---- the ground paint ----------------------------------------------------------
SS = 4
def mask(draw):           # drawn in tiles, then soft-edged per ground cell
    m = Image.new('L', (GW * SS // 2, GH * SS), 0)   # 8 px a tile both ways
    draw(ImageDraw.Draw(m))
    a = ndi.gaussian_filter(np.asarray(m, float) / 255, 3.2)
    return a[2::SS][:, 1::SS // 2]
P = lambda pts: [tuple(v * 8 for v in T(*p)) for p in pts]
def path(pts, w):
    from scipy.interpolate import splprep, splev
    a = np.array(P(pts)); t, _ = splprep(a.T, s=0, k=min(3, len(a) - 1))
    q = np.array(splev(np.linspace(0, 1, 300), t)).T
    def go(d):
        for x, y in q: d.ellipse([x - w * 4, y - w * 4.8, x + w * 4, y + w * 4.8], fill=255)
    return mask(go)
poly = lambda pts: mask(lambda d: d.polygon(P(pts), fill=255))

mat = np.zeros((GH, GW), np.uint8); wgt = np.zeros((GH, GW), np.uint8)
def lay(m, a):
    on = a > .12
    keep = on & ((mat == 0) | (a > .3))
    mat[keep] = m; wgt[keep] = np.clip(a[keep] * 255, 0, 255)
DIRT, MEADOW = 1, 2
PDX, PDY = 455, 632        # the pond's middle: the middle of the island
def cells(m):             # a sketch-px picture, read at every ground cell
    out = np.zeros((GH, GW), m.dtype)
    for cy in range(GH):
        for cx in range(GW):
            x, y = ((cx + .5) / 4 - OX) * PX, ((cy + .5) / 2 - OY) * PY
            if x > 1100: x, y = SHOP_C[0] + (x - SHOP_C[0]) / SHOP_K, SHOP_C[1] + (y - SHOP_C[1]) / SHOP_K
            x, y = int(x), int(y) + UP
            if 0 <= x < W and 0 <= y < H: out[cy, cx] = m[y, x]
    return out
xx, yy = gx_, gy_ - UP
blob = lambda x, y, rx, ry: np.exp(-(((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2))
n1, n2, n3 = field(26), field(15), field(12)
# light meadow: round the pond, on the flower hill and in the yard, feathering out into loose patches elsewhere
ring = np.exp(-((np.hypot((xx - PDX) / 135, (yy - PDY) / 125) - 1) / .24) ** 2)
lay(MEADOW, cells(np.clip(.2 + .48 * n1 + .22 * n2 + .45 * ring + .55 * blob(735, 292, 110, 60) + .35 * blob(462, 60, 170, 70)
                          + .3 * blob(1320, 250, 60, 110), 0, 1)))
# sand blown a little way into the grass from the beaches
nearsand = np.exp(-ndi.distance_transform_edt(~(sand | ~land)) / 24.)
lay(4, cells(np.clip(nearsand * .6 + .4 * n3 + .2 * n2 - .17, 0, 1) * ~hill))
WAYS = [([(462, 138), (470, 165), (473, 192)], 1.75), ([(458, 154), (432, 164), (404, 182), (385, 200)], 1.5),
        ([(196, 262), (208, 238), (232, 224), (262, 224)], 1.5), ([(222, 400), (212, 366), (194, 335), (186, 300), (192, 268)], 1.5),
        ([(473, 290), (488, 318), (506, 360), (498, 402), (470, 440), (456, 476), (455, 500)], 1.75),
        ([(470, 520), (520, 520), (572, 545), (622, 596), (676, 652), (738, 712), (776, 745), (792, 780)], 1.6),
        ([(1326, 306), (1318, 345), (1290, 385), (1262, 408)], 1.5)]      # where nothing may grow (the paths below)
lay(DIRT, poly([(250, 202), (266, 188), (372, 176), (396, 184), (396, 232), (374, 262), (320, 274), (266, 272), (252, 258)]))  # Beet
lay(DIRT, path([(462, 138), (470, 165), (473, 192)], 1.75))                              # house - bridge
lay(DIRT, path([(458, 154), (432, 164), (404, 182), (385, 200)], 1.5))                   # house - bed
lay(DIRT, path([(196, 262), (208, 238), (232, 224), (262, 224)], 1.5))                   # the way in the west - bed
lay(DIRT, path([(473, 290), (488, 318), (506, 360), (498, 402), (470, 440), (456, 476), (455, 500)], 1.75))   # bridge - bench
lay(DIRT, path([(470, 520), (520, 520), (572, 545), (622, 596), (676, 652), (738, 712), (776, 745), (792, 780)], 1.6))  # bench - Steg
lay(DIRT, path([(1326, 306), (1318, 345), (1290, 385), (1262, 408)], 1.5))              # shop - dock

def runs(vals):
    out = bytearray(); i = 0; N = len(vals)
    while i < N:
        j = i
        while j < N and j - i < 65535 and vals[j] == vals[i]: j += 1
        out += struct.pack('<HBB', j - i, *vals[i]); i = j
    return base64.b64encode(bytes(out)).decode()
json.dump({'version': 1, 'w': GW, 'h': GH, 'cells': runs([(int(a), int(b)) for a, b in zip(mat.ravel(), wgt.ravel())]), 'stones': []},
          open(D + 'ground.json', 'w'))
L1, L2, STAIRS, SLOPE = 2, 3, 1, 2
hc = cells(hill)
lev = np.where(hc, L2, np.where(cells(land & ~sand), L1, 0))
conn = np.zeros_like(lev)
for x, y in [(465, 165), (1322, 330)]:            # stairs where a path leaves a hill
    a, b = T(x, y); a, b = round(a * 4), round(b * 2)
    for cx in range(a - 6, a + 6):
        edge = max(cy for cy in range(b - 10, b + 10) if hc[cy, cx])
        for cy in range(edge, edge + 6): conn[cy, cx] = STAIRS; lev[cy, cx] = L2 if cy == edge else L1
edge = ndi.binary_dilation(hc, iterations=5) & ndi.binary_dilation(~hc, iterations=5)
for x0, y0, x1, y1 in [(214, 168, 264, 254), (590, 268, 655, 318), (570, 395, 690, 480), (380, 812, 700, 866)]:   # gentle slopes up the other hills
    a, b = T(x0, y0); c, d = T(x1, y1)
    z = np.zeros_like(hc); z[round(b * 2):round(d * 2), round(a * 4):round(c * 4)] = True
    z &= edge & (lev > 0); conn[z] = SLOPE
json.dump({'version': 1, 'w': GW, 'h': GH, 'cells': runs([(int(l) | int(c) << 3, 0) for l, c in zip(lev.ravel(), conn.ravel())])}, open(D + 'elevation.json', 'w'), indent=2)
pb = json.load(open(D + 'pierBeach.json')); pb.update(west=0, east=0, coast={}); json.dump(pb, open(D + 'pierBeach.json', 'w'), indent=2)

# ---- the objects -----------------------------------------------------------------
doc = json.load(open(D + 'world.json'))
added, count = [], {}
# only assets that the world already placed before this layout (git HEAD's world.json)
PLACED = {'pond-island', 'wayfinder-v4', 'stone-mossy-3', 'stone-mossy-7', 'stone-mossy-9', 'stone-mossy-10', 'bush-simple',
          'palm-coconut', 'flowerplus', 'flowerplus-white', 'flowerplus-orange', 'flowerplus-purple', 'grass-new-meadow-a',
          'grass-new-meadow-b', 'grass-new-meadow-c', 'fence-upright-brown', 'bench', 'boardwalk-tiles', 'fence-post-light',
          'fence-rail-light', 'fence-upright-light', 'fence-gate-light', 'sign-board-notice', 'garden-slot'}
def add(asset, x, y, **kw):
    assert asset in PLACED, asset
    count[asset] = count.get(asset, 0) + 1
    added.append({'id': f'{asset}-l{count[asset]}', 'asset': asset, 'x': round(float(x), 2), 'y': round(float(y), 2), **kw})
def size_of(asset, scale):
    a = json.load(open(f'{D}assets/{asset}.json'))['sprite']
    return max(map(len, a)) * scale / 4, len(a) * scale / 2
def stand(asset, px, py, scale, dx=0, dy=0, **kw):     # its foot's middle at a sketch point
    w, h = size_of(asset, scale); x, y = T(px, py)
    add(asset, x - w / 2 + dx, y - h + dy, scale=scale, **kw)
def tile(asset, px, py, w, h, scale=None):     # small sprites, centred
    x, y = T(px, py); add(asset, x - w / 2, y - h / 2, **({'scale': scale} if scale else {}))

hx, hy = T(462, 141); house = (round(hx - 3.69, 2), round(hy - 9.36, 2))
sx_, sy_ = T(1322, 306); shop = (round(sx_ - 108 * .36 / 8, 2), round(sy_ - 53 * .36 / 2, 2))
cx_, cy_ = T(560, 470)
doc['moved'] = {'house': {'x': house[0], 'y': house[1]}, 'shop': {'x': shop[0], 'y': shop[1]}, 'cat': {'x': round(cx_), 'y': round(cy_)}}
doc['islands'] = {'2': {'dx': 3, 'dy': 65}}       # the sketch keeps the sea by the shop island open
doc['groups'] = []; doc['blockedTiles'] = []

stand('pond-island', PDX, PDY + 100, .85)
stand('bench', PDX, PDY - 96, .15)
x, y = T(473, 244); add('boardwalk-tiles', x - 2.75, y - 3.9, scale=.5)       # the bridge below the house: the pier's boards
x, y = T(797, 795); add('boardwalk-tiles', x - 1.6, y - 3.6, scale=.5, rotation=3)   # Steg
x, y = T(1247, 412); add('boardwalk-tiles', x - 5.4, y - 3.2, scale=.5, rotation=1)  # the shop's dock

for x, y in [(140, 442), (203, 462), (118, 537), (162, 757), (218, 772), (285, 898), (733, 838), (684, 906),
             (1337, 166), (1348, 440), (1300, 465)]:
    stand('palm-coconut', x, y, .25)

# rocks on the coast, as in the sketch (which stone, foot, scale)
for k, x, y, s in [(5, 338, 2, .2), (6, 566, -14, .17), (2, 262, 82, .15), (4, 650, 110, .24), (3, 432, -30, .2), (1, 134, 208, .17),
                   (5, 98, 428, .2), (2, 74, 454, .16), (4, 292, 424, .26), (6, 50, 520, .19), (2, 66, 536, .15),
                   (5, 84, 734, .22), (1, 158, 868, .14), (5, 176, 890, .22), (2, 204, 894, .14), (4, 330, 940, .22),
                   (6, 326, 990, .16), (5, 536, 1012, .24), (4, 470, 988, .24), (2, 736, 946, .16), (1, 754, 932, .14),
                   (5, 768, 858, .17), (3, 758, 574, .2), (2, 792, 588, .16), (6, 700, 460, .2), (5, 824, 404, .2),
                   (3, 784, 224, .2), (2, 808, 242, .15), (3, 1382, 72, .22), (2, 1360, 68, .14), (6, 1378, 192, .16),
                   (1, 1410, 276, .15), (5, 1318, 502, .18), (2, 1338, 496, .15)]:
    stand('stone-mossy-' + {1: '3', 2: '3', 3: '7', 4: '10', 5: '9', 6: '7'}[k], x, y, .3333)

# the yard's fence: two bows round the house, open to the bridge
R_, U_, P_ = 'fence-rail-light', 'fence-upright-light', 'fence-post-light'
yx = round(house[0] + 3.69)                       # the house's middle
by = round(T(0, 138)[1]); ty = by - 6
for side in (-1, 1):
    X = lambda k: yx - .5 + side * k              # k tiles from the middle
    for k in (4.5, 5.5): add(R_, X(k), ty)
    for k in (3.5, 4.5, 5.5): add(R_, X(k), by)
    for y in (ty, by): add(R_, X(6.5), y + (1 if y == ty else -1))
    for y in (ty, ty + 1): add(P_, X(6), y)
    for y in (by, by - 1): add(P_, X(6), y)
    for y in (ty + 1, by - 1): add(P_, X(7), y)
    for y in range(ty + 2, by - 1): add(U_, X(7), y)
    add(P_, X(3), by)
# the two short fences by the flower meadow
for (x, y), n in ((T(556, 280), 4), (T(752, 348), 4)):
    x, y = round(x), round(y) - 1
    for i in range(n): add('fence-rail-light', x + i, y)
    add('fence-post-light', x - .5, y); add('fence-post-light', x + n - .5, y)
# the posts along the path to the Steg
for x, y in [(556, 512), (612, 562), (672, 624), (742, 690)]:
    a, b = T(x, y); add('fence-upright-brown', a, b, scale=.5)

# the bed's planting spots
gx, gy = round(T(262, 0)[0]), round(T(0, 188)[1])
for r in range(3):
    for c in range(4):
        if (r, c) in ((0, 0),): continue          # the bed's slanted corner
        add('garden-slot', gx + c * 2, gy + r * 2, scale=.3333)

# ---- the planting: uneven drifts, each part of the island with its own flowers. Nothing grows on
# paths, rock faces, sand (but for the beach grass), water, or under another plant
from scipy.interpolate import splprep, splev
way_px = Image.new('L', (W, H), 0); _d = ImageDraw.Draw(way_px)
for pts, w in WAYS:
    a = np.array(pts, float); t, _ = splprep(a.T, s=0, k=min(3, len(a) - 1)); q = w * PX / 2 * .85
    for x, y in np.array(splev(np.linspace(0, 1, 300), t)).T: _d.ellipse([x - q, UP + y - q, x + q, UP + y + q], fill=255)
room = ndi.distance_transform_edt(~(np.asarray(way_px) > 0))      # sketch px to the nearest path
faces = np.zeros_like(hill)
for k in range(1, int(FACE) + 1): faces[k:] |= hill[:-k]
faces &= ~hill
cliff = ndi.distance_transform_edt(~faces)
soil = land & ~sand & (room > 0) & (cliff > 4)
soil &= np.hypot((xx - PDX) / 128, (yy - PDY) / 116) > 1
for x0, y0, x1, y1 in [(392, 20, 540, 168), (240, 160, 402, 286), (412, 466, 498, 516), (536, 292, 578, 362), (1262, 190, 1392, 318), (438, 160, 508, 292)]:
    soil[max(0, UP + y0):UP + y1, x0:x1] = False              # house, bed, bench, sign, shop, stairs
for a in added:                                                # trunks and rocks
    if a['asset'].startswith(('palm', 'stone')):
        w, h = size_of(a['asset'], a['scale']); x, y = (a['x'] + w / 2 - OX) * PX, (a['y'] + h - OY) * PY
        if x < 1100: soil[max(0, int(UP + y - 14)):int(UP + y + 5), max(0, int(x - 12)):int(x + 12)] = False
taken = []
def free(x, y, gap, ground):
    if not (0 <= x < W and 0 <= UP + y < H and ground[int(UP + y), int(x)]): return False
    return all(math.hypot(x - u, y - v) >= (gap + g) / 2 for u, v, g in taken)
def put_at(x, y, put, gap, ground):
    if not free(x, y, gap, ground): return 0
    taken.append((x, y, gap)); put(x, y); return 1
def drift(x, y, n, sx, sy, turn, put, gap, ground=None):
    ground = soil if ground is None else ground; k = 0
    for _ in range(n * 25):
        if k >= n: break
        a, b = random.gauss(0, sx), random.gauss(0, sy)
        k += put_at(x + a * math.cos(turn) - b * math.sin(turn), y + a * math.sin(turn) + b * math.cos(turn), put, gap, ground)
Y_, P2, B_, V_ = 'flowerplus-white', 'flowerplus', 'flowerplus-orange', 'flowerplus-purple'
def bloom(*kinds): return lambda x, y: tile(kinds[0] if random.random() < .72 else random.choice(kinds), x, y, .75, .75, .5)
def tuft(x, y): stand(random.choice(['grass-new-meadow-a', 'grass-new-meadow-b', 'grass-new-meadow-c']), x, y + 5, random.choice([.34, .425, .425, .5]))
def bush(x, y): stand('bush-simple', x, y + 4, random.choice([.2, .24, .27, .32]))
def rock(x, y): stand('stone-mossy-' + random.choice(['3', '7', '9', '10']), x, y, random.choice([.2, .25]))

# bushes in loose groups of different sizes, where a coast or a cliff's foot ends the view
wide = soil & (room > 30) & (cliff > 10)
for x, y, n, sx, sy, t in [(330, 425, 5, 32, 10, .3), (320, 150, 4, 20, 14, -.5), (602, 62, 4, 14, 26, -.3), (440, -16, 4, 56, 7, 0),
                           (612, 372, 2, 12, 8, 0), (700, 404, 3, 26, 8, .1), (298, 790, 4, 15, 22, .3), (700, 780, 3, 20, 12, -.4),
                           (596, 966, 3, 18, 10, .1), (402, 932, 2, 14, 10, .1), (572, 800, 2, 12, 9, .4), (290, 560, 2, 8, 22, 0), (742, 640, 2, 12, 14, 0),
                           (1290, 350, 2, 14, 8, 0), (1360, 372, 3, 9, 18, 0), (1282, 130, 2, 10, 18, 0)]:
    drift(x, y, n, sx, sy, t, bush, 24, wide)
# the flower hill: pink sweeps, yellow toward its crest, blue and violet in the hollows
drift(676, 268, 15, 28, 14, .4, bloom(P2, P2, Y_), 12)
drift(748, 300, 11, 34, 12, -.2, bloom(P2, Y_, V_), 12)
drift(802, 288, 11, 20, 18, .5, bloom(Y_, Y_, P2), 12)
drift(716, 332, 6, 22, 7, .1, bloom(B_, V_), 12)
drift(594, 336, 6, 12, 18, .6, bloom(P2, Y_), 13)              # spilling down toward the path
# round the pond: pale flowers and high grass in uneven stretches of the bank
for a0, n in ((.5, 5), (1.9, 4), (2.9, 4), (4.0, 5), (5.5, 3)):
    drift(PDX + 146 * math.cos(a0), PDY + 132 * math.sin(a0), n, 18, 11, a0 + 1.57, bloom(Y_, B_, V_), 12)
    drift(PDX + 142 * math.cos(a0 + .4), PDY + 129 * math.sin(a0 + .4), 6, 20, 8, a0 + 1.97, tuft, 9)
# the small groups elsewhere
drift(284, 512, 6, 11, 18, .3, bloom(Y_, V_), 13); drift(664, 478, 5, 18, 14, -.5, bloom(P2, V_), 13)
drift(420, 884, 6, 24, 10, .3, bloom(Y_, B_), 13); drift(610, 876, 6, 22, 10, -.4, bloom(P2, V_), 13)
drift(520, 955, 6, 24, 10, 0, bloom(V_, V_, B_), 12); drift(384, 98, 5, 11, 14, .6, bloom(V_, P2), 13)
drift(552, 98, 4, 8, 14, -.4, bloom(P2, Y_), 13); drift(1290, 376, 5, 16, 10, .4, bloom(Y_, P2), 13)
drift(1318, 120, 4, 14, 10, 0, bloom(P2, V_), 13); drift(462, 806, 7, 30, 13, -.2, bloom(Y_, Y_, V_), 13); drift(400, 410, 5, 26, 10, .2, bloom(V_, Y_), 13)
# high grass: thick in drifts, thin between
for x, y, n, sx, sy, t in [(370, 390, 9, 40, 14, -.2), (560, 440, 7, 26, 20, 0), (640, 400, 5, 20, 12, 0), (300, 620, 8, 11, 46, 0), (700, 740, 9, 28, 24, .3),
                           (330, 830, 8, 20, 32, 0), (480, 820, 8, 60, 14, 0), (590, 968, 8, 56, 13, 0), (440, 950, 6, 44, 12, 0), (300, 110, 7, 24, 30, 0),
                           (560, 30, 6, 44, 24, .3), (1320, 230, 6, 34, 50, 0), (1330, 400, 7, 28, 36, 0), (1330, 130, 5, 24, 22, 0), (700, 590, 6, 24, 26, .5)]:
    drift(x, y, n, sx, sy, t, tuft, 11)
# what gathers by itself along the paths' edges and at the cliffs' feet: thick in places, nothing between
nb = field(30)
def along(d, lo, hi, n, put, gap, th):
    ys, xs = np.nonzero((d > lo) & (d < hi) & soil & (nb > th)); k = 0
    for q in random.sample(range(len(ys)), min(len(ys), n * 12)):
        if k < n: k += put_at(int(xs[q]), int(ys[q]) - UP, put, gap, soil)
along(room, 3, 10, 48, tuft, 9, -.1)
along(room, 5, 14, 14, bloom(Y_, Y_, P2, V_), 14, .15)
along(cliff, 5, 16, 44, tuft, 9, -.3)
along(cliff, 6, 20, 10, bloom(V_, B_, Y_), 14, .1)
along(np.where(room > 18, cliff, 0), 9, 22, 7, rock, 28, -.2)
drift(180, 640, 6, 40, 150, 0, tuft, 34, land & sand & (ndi.distance_transform_edt(land) > 26) & (room > 0))      # beach grass
old = {a['id']: a for a in doc['added']}
sign = dict(old['wayfinder-v4-1']); a, b = T(556, 352); sign.update(x=round(a, 2), y=round(b - 3, 2)); added.append(sign)
doc['added'] = added
json.dump(doc, open(D + 'world.json', 'w'), indent=2, ensure_ascii=False)
print(len(added), 'objects; house', house, 'shop', shop)
