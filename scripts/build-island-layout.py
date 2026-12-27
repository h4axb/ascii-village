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

def F(x, y):              # a point of the reference picture (assets/refs/island-ref-v4.png) -> sketch px
    a, b = (x / 14.73 - OX) * PX, (y / 12.275 - OY) * PY
    if a > 1100: a, b = SHOP_C[0] + (a - SHOP_C[0]) / SHOP_K, SHOP_C[1] + (b - SHOP_C[1]) / SHOP_K
    return a, b
FF = lambda pts: [F(*p) for p in pts]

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
              (424, 194), (416, 244), (388, 276), (338, 288), (268, 292), (222, 272), (196, 238), (200, 210), (240, 176), (262, 130)],                    # and the bed
    'flowers': FF([(572, 352), (612, 318), (680, 300), (762, 296), (808, 335), (816, 385), (798, 420), (745, 442), (694, 462), (655, 474), (612, 440), (590, 400), (565, 372)]),
    'east': FF([(608, 540), (636, 516), (680, 508), (700, 528), (701, 558), (682, 584), (642, 598), (612, 586), (598, 562)]),
    'south': FF([(330, 862), (400, 838), (520, 842), (620, 850), (648, 884), (612, 914), (562, 942), (510, 956), (452, 934), (402, 902), (352, 892)]),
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
    hill |= wander(shape(lambda d: d.polygon([(x, UP + y) for x, y in q], fill=255)), 5)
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
_b = Image.new('L', (W, H), 0)                       # grass all round the pond
ImageDraw.Draw(_b).polygon([(x, UP + y) for x, y in FF([(236, 700), (262, 640), (330, 590), (460, 580), (570, 600), (680, 700), (620, 780), (460, 830), (330, 800), (270, 760)])], fill=1)
ImageDraw.Draw(_b).polygon([(x, UP + y) for x, y in FF([(385, 235), (452, 245), (448, 300), (430, 340), (380, 340)])], fill=1)   # and between bed and bridge
sand &= ~(np.asarray(_b) > 0)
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
PDX, PDY = F(457, 702)        # the pond's middle: the middle of the island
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
WAYS = [([(462, 138), (470, 165), (473, 192)], 1.6),                                                  # house - bridge
        (FF([(488, 360), (507, 398), (513, 430), (496, 466), (472, 508), (463, 545)]), 1.9),           # bridge - bench
        (FF([(498, 556), (540, 570), (588, 604), (638, 655), (698, 716), (752, 778)]), 1.7),           # bench - Steg
        (FF([(1176, 225), (1210, 224), (1233, 236), (1228, 260), (1212, 288)]), 1.6),                  # dock - shop
        ([(1326, 306), (1324, 322)], 1.5)]                                                             # shop - stairs
# ---- the habitat map: how fertile every spot is, 0..1. The ground's colour AND the plants follow it,
# so lush ground is where things grow and bare ground is left alone
from scipy.interpolate import splprep, splev
way_px = Image.new('L', (W, H), 0); _d = ImageDraw.Draw(way_px)
for pts, w in WAYS:
    a = np.array(pts, float); t, _ = splprep(a.T, s=0, k=min(3, len(a) - 1)); q = w * PX / 2 * .85
    for x, y in np.array(splev(np.linspace(0, 1, 300), t)).T: _d.ellipse([x - q, UP + y - q, x + q, UP + y + q], fill=255)
room = ndi.distance_transform_edt(~(np.asarray(way_px) > 0))      # sketch px to the nearest path
faces = np.zeros_like(hill)
for k in range(1, int(FACE) + 1): faces[k:] |= hill[:-k]
faces &= ~hill
cliff = ndi.distance_transform_edt(~faces)                          # ... to the nearest rock face
bank = np.maximum(np.hypot((xx - PDX) / 205, (yy - PDY) / 106) - 1, 0) * 150       # ... to the pond
turf = land & ~sand
beach = ndi.distance_transform_edt(turf)                            # ... to the sand
inner = ndi.distance_transform_edt(hill)
# an even lawn: lighter only in a few broad, soft patches, along the hills' edges and round the pond
lay(MEADOW, cells(np.clip(.14 + .42 * field(48) + .16 * n2 + .5 * np.exp(-inner / 11) * hill + .3 * np.exp(-bank / 16), 0, 1)))
lay(DIRT, poly(FF([(270, 285), (300, 250), (385, 246), (398, 285), (385, 326), (300, 330)])))   # the bed: a soft patch of soil
for pts, w in WAYS: lay(DIRT, path(pts, w))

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
def zone(x0, y0, x1, y1):
    a, b = T(*F(x0, y0)); c, d = T(*F(x1, y1)); z = np.zeros_like(hc)
    z[round(b * 2):round(d * 2), round(a * 4):round(c * 4)] = True; return z
soft = zone(545, 262, 850, 482) & ~zone(660, 415, 850, 482)      # the flower hill: a face only in the south-east
soft |= zone(585, 495, 715, 612) & ~zone(622, 552, 715, 612)     # the knoll
soft |= zone(315, 825, 665, 970) & ~zone(396, 896, 616, 970)     # the south ridge
soft |= zone(195, 225, 262, 296) | zone(1140, 205, 1200, 394)    # the ways up to the bed, and from the shop's dock past the shop to its door
conn[edge & (lev > 0) & soft & (conn == 0)] = SLOPE
json.dump({'version': 1, 'w': GW, 'h': GH, 'cells': runs([(int(l) | int(c) << 3, 0) for l, c in zip(lev.ravel(), conn.ravel())])}, open(D + 'elevation.json', 'w'), indent=2)
pb = json.load(open(D + 'pierBeach.json')); pb.update(west=0, east=0, coast={}); json.dump(pb, open(D + 'pierBeach.json', 'w'), indent=2)

# ---- the objects -----------------------------------------------------------------
doc = json.load(open(D + 'world.json'))
added, count = [], {}
# only assets that the world already placed before this layout (git HEAD's world.json)
PLACED = {'pond-island-large', 'wayfinder-v4', 'stone-mossy-3', 'stone-mossy-7', 'stone-mossy-9', 'stone-mossy-10', 'bush-simple',
          'palm-coconut', 'flowerplus', 'flowerplus-white', 'flowerplus-orange', 'flowerplus-purple', 'grass-new-meadow-a',
          'grass-new-meadow-b', 'grass-new-meadow-c', 'fence-upright-brown', 'bench', 'boardwalk-tiles', 'boardwalk-tiles-mirrored', 'fence-post-light',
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

add('pond-island-large', 250 / 14.73, 572 / 12.275, scale=.85)
stand('bench', *F(462, 577), .15)
x, y = T(473, 244); add('boardwalk-tiles', x - 2.75, y - 3.9, scale=.5)       # the bridge below the house: the pier's boards
x, y = T(797, 795); add('boardwalk-tiles', x - 1.6, y - 3.6, scale=.5, rotation=3)   # Steg
# the shop's dock: the Steg's mirror image, so its posts stand in the water below the boards too (turned
# the other way round instead, they stuck out at the back)
pier = json.load(open(D + 'assets/boardwalk-tiles.json')); cols = len(pier['bg'][0]); turn = {'/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<'}
for k in ('sprite', 'colors', 'bg'): pier[k] = [''.join(turn.get(c, c) if k == 'sprite' else c for c in reversed(l.ljust(cols))) for l in pier[k]]
box = lambda b: [cols - b[2], b[1], cols - b[0], b[3]]
pier.update(label='Pier (mirrored)', deck=box(pier['deck']), legs=[[cols - c, y] for c, y in pier['legs']], front=[box(b) for b in pier['front']],
            generated={'source': 'boardwalk-tiles.json', 'note': 'Its mirror image, for a pier that reaches out to the west (rotation 1). Written by scripts/build-island-layout.py.'})
json.dump(pier, open(D + 'assets/boardwalk-tiles-mirrored.json', 'w'), ensure_ascii=False, indent=1)
x, y = T(*F(1176, 222)); add('boardwalk-tiles-mirrored', x - 5.4, y - 2.38, scale=.5, rotation=1)  # the shop's dock

for x, y in [(172, 492), (227, 510), (151, 579), (193, 783), (245, 796), (300, 912), (717, 857), (674, 918), (1235, 557), (1293, 528)]:
    stand('palm-coconut', *F(x, y), .25)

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
# the bed's planting spots
gx, gy = round(T(262, 0)[0]), round(T(0, 188)[1])
for r in range(3):
    for c in range(4):
        if (r, c) in ((0, 0), (2, 0)): continue  # the bed's rounded corners
        add('garden-slot', gx + c * 2, gy + r * 2, scale=.3333)

# ---- the planting, as in the reference picture (its pixels): an open lawn, a few composed groups
# (a rock, high grass behind it, bushes at its feet) and one sweep of flowers on the hill
LEAF, DEEP = {'tint': -28, 'sat': 150, 'bright': 92}, {'tint': -20, 'sat': 145, 'bright': 82}
def bush(x, y, n=3, w=26, big=.27):        # low bushes pressed against each other, the largest in the middle
    q = [((k - (n - 1) / 2) * w / max(n - 1, 1), random.uniform(-5, 5)) for k in range(n)]
    for dx, dy in sorted(q, key=lambda v: v[1]):
        k = 1 - .42 * abs(dx) / (w / 2 + 1)
        stand('bush-simple', *F(x + dx, y + dy), round(1.3 * big * k * random.uniform(.92, 1.05), 3), look=random.choice([LEAF, LEAF, DEEP]))
def rock(x, y, k=.26): stand('bush-simple', *F(x, y), k, look={'sat': 9, 'bright': 104})      # the same shape in grey: a boulder
def reeds(x, y, n=9, w=30, tall=.85):      # one thick tuft: tall in the middle and at the back, short at the hem
    q = sorted(((random.gauss(0, .42), random.random()) for _ in range(n)), key=lambda v: v[1])
    for dx, d in q:
        dx = max(-1, min(1, dx)); k = 1.12 * tall * (1 - .5 * abs(dx)) * (1.05 - .3 * d)
        stand(random.choice(['grass-new-meadow-a', 'grass-new-meadow-c']), *F(x + dx * w / 2, y - 7 + d * 9), round(k, 3), look={'tint': 24, 'sat': 105, 'bright': 66 + int(20 * d)})
def flower(kind, x, y): tile(kind, *F(x, y), .75, .75, .5)
def pebbles(x, y): stand('stone-mossy-3', *F(x, y), .2)
Y_, P2, B_, V_ = 'flowerplus-white', 'flowerplus', 'flowerplus-orange', 'flowerplus-purple'

reeds(326, 188, 11, 40, .95); rock(326, 208, .24); bush(320, 222, 4, 58, .24); flower(Y_, 302, 186)              # left of the house
bush(577, 104, 2, 26, .24); bush(588, 136, 3, 34, .24); flower(Y_, 570, 122)                                    # right of it
bush(458, 68, 3, 44, .16); bush(276, 446, 3, 30, .2)                                                           # the north coast, the way in the west
reeds(764, 308, 9, 44, .8); bush(766, 320, 3, 46, .2); pebbles(612, 316); pebbles(657, 304)                      # the flower hill
bush(628, 442, 4, 60, .27); reeds(640, 424, 5, 30, .6)                                                          # by the sign
bush(411, 566, 2, 24, .24); reeds(404, 560, 4, 20, .6)                                                          # by the bench
reeds(655, 548, 10, 44, .85); rock(652, 566, .23); bush(628, 562, 2, 22, .19)                                    # the knoll
reeds(314, 648, 10, 32, 1); reeds(566, 786, 12, 46, 1.05)                                                       # the pond's banks
bush(278, 584, 3, 46, .22); bush(214, 904, 3, 40, .2); pebbles(158, 658)                                        # the beach
reeds(404, 862, 9, 44, .85); rock(386, 874, .25); pebbles(414, 876)                                             # the south meadow
for x, y in [(352, 840), (363, 847), (372, 834)]: flower(Y_, x, y)
bush(455, 968, 4, 58, .23); bush(632, 934, 3, 34, .17); reeds(660, 962, 4, 24, .5)                              # the south coast
reeds(1290, 156, 10, 48, .85); rock(1282, 178, .24); bush(1252, 188, 2, 24, .18); flower(Y_, 1257, 140)
rock(1262, 556, .22); reeds(1274, 540, 7, 30, .7); bush(1282, 560, 1, 1, .16)

# the flowers on the hill: as many on the whole island as it had before (23), so one loose drift and a
# few at its end instead of a carpet
HILL = [(P2, [(606, 368), (629, 356), (643, 370), (655, 347), (668, 360), (684, 343), (690, 361), (709, 350), (731, 341)]),
        (Y_, [(768, 372), (783, 362), (789, 379), (806, 370)]),
        (B_, [(664, 386), (682, 392), (727, 366)]), (V_, [(748, 356)])]
for kind, spots in HILL:
    for x, y in spots: flower(kind, x, y)
print(sum(a['asset'].startswith('flowerplus') for a in added), 'flowers')
old = {a['id']: a for a in doc['added']}
sign = dict(old['wayfinder-v4-1']); a, b = T(556, 352); sign.update(x=round(a, 2), y=round(b - 3, 2)); added.append(sign)
doc['added'] = added
json.dump(doc, open(D + 'world.json', 'w'), indent=2, ensure_ascii=False)
# the crossing to the shop: the boat waits off the Steg's end, and lands at the shop's dock (on its boards)
marks = json.load(open(D + 'sceneMarkers.json'))
marks['quest.boatLaunch'], marks['quest.shopLanding'] = {'x': 62, 'y': 66}, {'x': 77, 'y': 18}
open(D + 'sceneMarkers.json', 'w').write(json.dumps(marks, indent=2) + '\n')
print(len(added), 'objects; house', house, 'shop', shop)
