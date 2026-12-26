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
hill = np.zeros_like(land)
for q in HILLS.values(): hill |= shape(lambda d: d.polygon([(x, UP + y) for x, y in q], fill=255))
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
lay(MEADOW, poly([(PDX + x, PDY + y) for x, y in [(0, -172), (80, -160), (128, -100), (172, -20), (150, 72), (88, 140), (5, 158),
                  (-80, 136), (-150, 74), (-176, -8), (-140, -90), (-78, -150)]]))          # round the pond
lay(MEADOW, poly([(626, 235), (680, 215), (745, 225), (800, 225), (850, 290), (850, 345), (800, 385),
                  (745, 380), (690, 358), (640, 345), (608, 305)]))                      # the flower meadow
lay(MEADOW, poly([(300, 78), (345, 18), (420, -14), (530, -10), (600, 30), (622, 90), (590, 132), (400, 145), (320, 130)]))  # the yard
lay(MEADOW, poly([(1290, 100), (1350, 90), (1360, 170), (1370, 330), (1330, 380), (1270, 330), (1265, 190)]))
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
def cells(m):             # a sketch-px mask, read at every ground cell
    out = np.zeros((GH, GW), bool)
    for cy in range(GH):
        for cx in range(GW):
            x, y = ((cx + .5) / 4 - OX) * PX, ((cy + .5) / 2 - OY) * PY
            if x > 1100: x, y = SHOP_C[0] + (x - SHOP_C[0]) / SHOP_K, SHOP_C[1] + (y - SHOP_C[1]) / SHOP_K
            x, y = int(x), int(y) + UP
            if 0 <= x < W and 0 <= y < H: out[cy, cx] = m[y, x]
    return out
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

# flowers: drifts of one or two colours that thin out, no even spacing, no repeated motif
from matplotlib.path import Path as Shape
meadow = Shape([(632, 240), (680, 222), (745, 232), (800, 236), (842, 292), (840, 340), (798, 375), (745, 370), (690, 348), (640, 335), (614, 305)])
taken = []
def flower(kind, x, y, gap=12):
    if on_face(x, y): return False
    if any(math.hypot(x - a, (y - b)) < gap for a, b in taken): return False
    taken.append((x, y)); tile(kind, x, y, .75, .75, .5); return True
Y_, P2, B_, V_ = 'flowerplus-white', 'flowerplus', 'flowerplus-orange', 'flowerplus-purple'
def drift(x, y, n, sx, sy, turn, kinds, inside=None):
    k = 0
    for _ in range(n * 30):
        if k >= n: break
        a, b = random.gauss(0, sx), random.gauss(0, sy)
        px, py = x + a * math.cos(turn) - b * math.sin(turn), y + a * math.sin(turn) + b * math.cos(turn)
        if inside and not inside.contains_point((px, py)): continue
        k += flower(kinds[0] if random.random() < .75 else random.choice(kinds), px, py)
drift(675, 262, 13, 26, 11, .5, [P2, P2, Y_], meadow)       # the big pink drift
drift(792, 322, 10, 24, 13, -.7, [Y_, P2, V_], meadow)
drift(748, 262, 5, 15, 7, .2, [V_, B_], meadow)
drift(716, 340, 4, 13, 6, .3, [B_, V_], meadow)
flower(Y_, 822, 262); flower(P2, 640, 318)                   # two strays
drift(588, 350, 5, 17, 7, 1.0, [P2, Y_])                     # spilling out toward the path
drift(284, 512, 6, 9, 17, .3, [Y_, V_])                      # elsewhere: a few loose groups of different sizes
drift(668, 498, 3, 14, 7, -.5, [P2])
drift(368, 878, 7, 24, 9, .35, [Y_, B_])
drift(622, 884, 4, 12, 9, -.8, [P2, V_])
drift(384, 98, 4, 11, 9, .6, [V_, P2])                       # in the yard
drift(540, 98, 3, 7, 9, -.4, [P2, Y_])
drift(1284, 384, 3, 12, 7, .4, [Y_, P2])
flower(P2, 300, 668); flower(Y_, 547, 812); flower(V_, 420, 404)
gr = ['grass-new-meadow-a', 'grass-new-meadow-b', 'grass-new-meadow-c']
for i, (x, y) in enumerate([(272, 160), (207, 211), (165, 252), (155, 520), (121, 622), (206, 825), (332, 440), (462, 436), (393, 490),
        (345, 540), (570, 466), (600, 384), (656, 416), (674, 545), (715, 603), (773, 663), (421, 597), (373, 724), (337, 778),
        (434, 801), (571, 818), (643, 751), (419, 902), (380, 953), (457, 963), (527, 933), (577, 971), (652, 278), (690, 233),
        (738, 262), (798, 274), (720, 333), (567, 283), (1257, 181), (1295, 218), (1357, 335), (390, 405), (300, 505), (640, 900)]):
    if ((x - PDX) / 118) ** 2 + ((y - PDY) / 118) ** 2 > 1 and not on_face(x, y): stand(gr[i % 3], x, y + 6, .425)
for x, y in [(588, 460), (318, 590), (575, 895), (735, 640)]: stand('bush-simple', x, y, .3)
old = {a['id']: a for a in doc['added']}
sign = dict(old['wayfinder-v4-1']); a, b = T(556, 352); sign.update(x=round(a, 2), y=round(b - 3, 2)); added.append(sign)
doc['added'] = added
json.dump(doc, open(D + 'world.json', 'w'), indent=2, ensure_ascii=False)
print(len(added), 'objects; house', house, 'shop', shop)
