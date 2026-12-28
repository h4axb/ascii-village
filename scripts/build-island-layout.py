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
import base64, json, math, random, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
sys.path.insert(0, 'scripts/lib')
import planting

REF = 'assets/refs/island-layout-v3.webp'
D = 'src/data/'
PX, PY = 16.0, 16 / 1.2   # sketch px per map tile, across and down (a tile is 1.2 times as wide as tall)
OX, OY = 3.0, 7.0         # the sketch's top left corner on the map, tiles
SH = 7                    # ... and everything this much further down: room for the coast north of the house
GW, GH = 520, 290         # ground cells (4 x 2 per tile)
SHOP_C, SHOP_K = (1317, 276), 1.25  # the shop island is drawn 1.25x round its middle
random.seed(7)
SEED = int(sys.argv[1]) if len(sys.argv) > 1 else 6    # of the placement logic

def T(x, y):              # sketch px -> tiles
    if x > 1100:
        x, y = SHOP_C[0] + (x - SHOP_C[0]) * SHOP_K, SHOP_C[1] + (y - SHOP_C[1]) * SHOP_K
    return x / PX + OX, y / PY + OY + SH

def F(x, y):              # a point of the reference picture (assets/refs/island-ref-v4.png) -> sketch px
    a, b = (x / 14.73 - OX) * PX, (y / 12.275 - OY) * PY
    if a > 1100: a, b = SHOP_C[0] + (a - SHOP_C[0]) / SHOP_K, SHOP_C[1] + (b - SHOP_C[1]) / SHOP_K
    return a, b
FF = lambda pts: [F(*p) for p in pts]

# ---- the shape -----------------------------------------------------------------
UP, UP0 = 190, 90         # room added above the sketch: the house gets land behind it (UP0: before the north coast)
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
    yy = yy - UP + UP0
    dx = 5 * np.sin(yy / 19 + 1) + 3 * np.sin(xx / 11); dy = 5 * np.sin(xx / 23) + 3 * np.sin(yy / 9 + 2)
    a = ndi.gaussian_filter(np.asarray(m, float), 7)
    return ndi.map_coordinates(a, [yy + UP - UP0 + dy, xx + dx], order=1) > 127
def river(pts):
    from scipy.interpolate import splprep, splev
    a = np.array(pts, float); t, _ = splprep(a.T, s=0, k=3)
    q = np.array(splev(np.linspace(0, 1, 500), t)).T
    def go(d):
        for x, y, w in q: d.ellipse([x - w, UP + y - w, x + w, UP + y + w], fill=255)
    return shape(go)
# more ground round the house, with a coast to the north of it
yard = shape(lambda d: d.polygon([(x, UP + y) for x, y in [(238, 128), (252, 70), (270, 14), (296, -28), (328, -66), (372, -98), (428, -128), (474, -134), (512, -118), (552, -120), (590, -104),
             (624, -70), (658, -30), (672, 16), (680, 70), (664, 122), (612, 150), (520, 158), (400, 190), (250, 190)]], fill=255))
land |= yard
# the channel between the house's part and the rest: bay - under the bridge - lagoon - west coast (x, y, half width)
land &= ~river([(580, 200, 31), (520, 220, 28), (476, 240, 25), (438, 258, 21), (418, 304, 28), (350, 352, 30), (270, 350, 28), (190, 336, 25), (110, 330, 27), (30, 330, 34)])
# the neck of land in the west, from the beach to the bed: sand washed up between two shores. Broad where it
# leaves them, a slim waist off the middle, a round bay on either side; the headland beside it is worn round
def bow(pts, close=True):         # a smooth closed line through a few points
    from scipy.interpolate import splprep, splev
    a = np.array(pts + pts[:1], float); t, _ = splprep(a.T, s=0, per=True)
    return [(x, UP + y) for x, y in np.array(splev(np.linspace(0, 1, 240), t)).T]
land |= shape(lambda d: d.polygon(bow([(122, 262), (126, 282), (147, 297), (157, 314), (151, 331), (128, 345), (104, 362), (150, 396), (230, 404), (296, 386), (268, 366), (246, 351),
             (235, 335), (234, 318), (246, 303), (262, 288), (232, 262), (170, 250)]), fill=255))
land &= ~shape(lambda d: d.polygon(bow([(52, 250), (84, 256), (97, 274), (111, 291), (120, 303), (100, 318), (60, 316), (40, 290)]), fill=255))
land |= shape(lambda d: d.ellipse([416, UP + 268, 520, UP + 336], fill=255))   # the banks come out to meet the bridge: both its
land |= shape(lambda d: d.ellipse([420, UP + 176, 512, UP + 217], fill=255))   # ends stand on land, only its middle over water
sea = ~land

# the hills (sketch px): the ground rises to L2 there, with a rock face on the south side.
# FACE: how far that face reaches down below the edge (5 rows)
HILLS = {
    'house': [(285, 62), (300, 10), (336, -30), (398, -56), (470, -50), (540, -60), (596, -36), (630, 12), (644, 60), (646, 95), (630, 138), (560, 164), (438, 166),   # the yard
              (424, 194), (416, 244), (388, 276), (338, 288), (268, 292), (222, 272), (196, 238), (200, 210), (240, 176), (262, 130)],                    # and the bed
    'flowers': FF([(572, 352), (612, 318), (680, 300), (762, 296), (808, 335), (816, 385), (798, 420), (745, 442), (694, 462), (655, 474), (612, 440), (590, 400), (565, 372)]),
    'east': FF([(608, 540), (636, 516), (680, 508), (700, 528), (701, 558), (682, 584), (642, 598), (612, 586), (598, 562)]),
    'south': FF([(330, 862), (400, 838), (520, 842), (620, 850), (648, 884), (612, 914), (562, 942), (510, 956), (452, 934), (402, 902), (352, 892)]),
    'shop': [(1290, 108), (1340, 86), (1370, 110), (1362, 170), (1376, 240), (1384, 300), (1370, 326), (1318, 331), (1264, 322), (1258, 250), (1264, 190)],
}
_n = np.random.default_rng(11)
def field(sig):           # smooth noise over the sketch, about -1..1
    a = ndi.gaussian_filter(_n.standard_normal((H - UP + UP0, W)), sig)   # (the same noise as before the north coast)
    return np.pad(np.clip(a / (2 * a.std()), -1, 1), ((UP - UP0, 0), (0, 0)), 'reflect')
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
# the north coast: a broad beach that winds, not a rim
_x = np.arange(W)[None, :]
sand |= land & (np.mgrid[0:H, 0:W][0] - UP < -74 + 9 * np.sin(_x / 31 + 2) + 4 * np.sin(_x / 12))
sand &= ~hill
_b = Image.new('L', (W, H), 0)                       # grass all round the pond
ImageDraw.Draw(_b).polygon([(x, UP + y) for x, y in FF([(222, 700), (248, 640), (330, 590), (460, 580), (570, 600), (690, 700), (626, 784), (460, 842), (320, 810), (256, 764)])], fill=1)
ImageDraw.Draw(_b).polygon([(x, UP + y) for x, y in FF([(385, 235), (452, 245), (448, 300), (430, 340), (380, 340)])], fill=1)   # and between bed and bridge
sand &= ~(np.asarray(_b) > 0)
for want, other in ((sand, 900), (land & ~sand, 2500)):   # no specks of one in the other
    l2, k = ndi.label(want)
    s2 = ndi.sum(want, l2, range(1, k + 1))
    small = np.isin(l2, [i + 1 for i, s in enumerate(s2) if s < other])
    sand = sand ^ small

# grass creeps down from the bed onto the neck and thins out there; a last patch of it on the beach's side
_w = 5 * np.sin(np.mgrid[0:H, 0:W][0] / 7 + 1) + 3 * np.sin(_x / 5)
for q in ([(214, 200), (188, 214), (172, 236), (176, 258), (170, 276), (180, 296), (192, 316), (206, 326), (214, 312), (216, 296), (232, 288), (250, 270), (250, 220)],
          [(202, 350), (216, 344), (232, 354), (250, 366), (246, 376), (222, 372), (206, 364)]):
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(bow(q), fill=1)
    m = ndi.map_coordinates(np.asarray(m, float), [gy_, gx_ + _w], order=1) > .5
    sand &= ~(m & (ndi.distance_transform_edt(land) > 9))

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

bake('mainIsland.json', 10, -180, 910, 1024)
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
            x, y = ((cx + .5) / 4 - OX) * PX, ((cy + .5) / 2 - OY - SH) * PY
            if x > 1100: x, y = SHOP_C[0] + (x - SHOP_C[0]) / SHOP_K, SHOP_C[1] + (y - SHOP_C[1]) / SHOP_K
            x, y = int(x), int(y) + UP
            if 0 <= x < W and 0 <= y < H: out[cy, cx] = m[y, x]
    return out
xx, yy = gx_, gy_ - UP
blob = lambda x, y, rx, ry: np.exp(-(((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2))
n1, n2, n3 = field(26), field(15), field(12)
NORTH = [(524, -22), (541, -38), (538, -58), (516, -74), (504, -92)]                                    # a trodden way down to the north beach
WAYS = [([(462, 138), (470, 165), (473, 192)], 1.6),                                                  # house - bridge
        ([(465, 270), (465, 292)] + FF([(507, 398), (513, 430), (496, 466), (472, 508), (463, 545)]), 1.9),           # bridge - bench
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
bank = np.maximum(np.hypot((xx - PDX) / 212, (yy - PDY) / 111) - 1, 0) * 150       # ... to the pond
turf = land & ~sand
beach = ndi.distance_transform_edt(turf)                            # ... to the sand
inner = ndi.distance_transform_edt(hill)
# an even lawn: lighter only in a few broad, soft patches, along the hills' edges and round the pond
lay(MEADOW, cells(np.clip(.14 + .42 * field(48) + .16 * n2 + .5 * np.exp(-inner / 11) * hill + .3 * np.exp(-bank / 16), 0, 1)))
# (no soil where the bed goes: the player places it)
for pts, w in WAYS: lay(DIRT, path(pts, w))
lay(DIRT, path(NORTH, 1.15))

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
a, b = T(262, -140); c, d = T(652, 26)                          # from the yard down to the north beach
soft[round(b * 2):round(d * 2), round(a * 4):round(c * 4)] = True
a, b = T(228, 26); c, d = T(322, 124)                            # and up from the beach in the west, round the fence
soft[round(b * 2):round(d * 2), round(a * 4):round(c * 4)] = True
a, b = T(150, 140); c, d = T(238, 306)                          # the bed's west side runs out to the neck; the rock begins only beyond it
soft[round(b * 2):round(d * 2), round(a * 4):round(c * 4)] = True
conn[edge & (lev > 0) & soft & (conn == 0)] = SLOPE
json.dump({'version': 1, 'w': GW, 'h': GH, 'cells': runs([(int(l) | int(c) << 3, 0) for l, c in zip(lev.ravel(), conn.ravel())])}, open(D + 'elevation.json', 'w'), indent=2)
pb = json.load(open(D + 'pierBeach.json')); pb.update(west=0, east=0, coast={}); json.dump(pb, open(D + 'pierBeach.json', 'w'), indent=2)

# ---- the objects -----------------------------------------------------------------
doc = json.load(open(D + 'world.json'))
added, count = [], {}
# only assets that the world already placed before this layout (git HEAD's world.json)
PLACED = {'pond-island-large', 'wayfinder-v4', 'stone-mossy-3', 'stone-mossy-7', 'stone-mossy-9', 'stone-mossy-10', 'bush-simple',
          'palm-coconut', 'flowerplus', 'flowerplus-white', 'flowerplus-orange', 'flowerplus-purple', 'grass-new-meadow-a',
          'grass-new-meadow-b', 'grass-new-meadow-c', 'fence-upright-brown', 'bench', 'boardwalk-tiles', 'fence-post-light',
          'fence-rail-light', 'fence-upright-light', 'fence-gate-light', 'sign-board-notice'}
# and the ones made for this sketch (scripts/build-shore-assets.py)
PLACED |= {'pier-shop', 'pier-house', 'boulder-a', 'boulder-b', 'boulder-c', 'path-post-a', 'path-post-b', 'bush-low'}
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

add('pond-island-large', 250 / 14.73, 572 / 12.275 + SH, scale=.85)   # (more water: in the editor, src/pondWater.ts)
stand('bench', *F(462, 577), .15)
x, y = T(465, 199); add('pier-house', x - 22 * .125, y - 16 * .15, scale=.1)   # the bridge below the house, straight before the stairs
x, y = T(797, 795); add('boardwalk-tiles', x - 1.6, y - 3.6, scale=.5, rotation=3)   # Steg
x, y = T(*F(1176, 222)); add('pier-shop', x - 6.0, y - 2.24, scale=.1)  # the shop's dock

PALMS = []
for x, y in [(172, 492), (227, 510), (151, 579), (193, 783), (245, 796), (300, 912), (717, 857), (674, 918), (1235, 557), (1293, 528)]:
    PALMS.append((x, y))

ROCKS = []
# rocks on the coast, as in the sketch (which stone, foot, scale)
for k, x, y, s in [('b', 366, -88, .1), (2, 402, -112, .15), ('a', 592, -96, .1), (6, 636, -40, .17), (2, 262, 82, .15), ('b', 652, 106, .1), (1, 134, 208, .17),
                   ('a', 98, 428, .1), (2, 74, 454, .16), ('b', 294, 424, .1), (6, 50, 520, .19), (2, 66, 536, .15),
                   ('b', 86, 734, .09), (1, 158, 868, .14), ('a', 176, 890, .1), (2, 204, 894, .14), ('a', 332, 940, .1),
                   (6, 326, 990, .16), ('b', 536, 1010, .1), (4, 470, 988, .24), (2, 736, 946, .16), (1, 754, 932, .14),
                   ('c', 768, 858, .1), ('a', 760, 574, .1), (2, 792, 588, .16), ('a', 702, 460, .09), ('c', 824, 402, .1),
                   ('b', 224, 323, .085),            # where the bed's rock face begins
                   ('a', 788, 226, .1), (2, 808, 242, .15), ('b', 1380, 72, .09), (2, 1360, 68, .14), ('c', 1378, 192, .1),
                   (1, 1410, 276, .15), ('a', 1320, 502, .09), (2, 1338, 496, .15)]:
    ROCKS.append((x, y, s))
    if k in ('a', 'b', 'c'): stand('boulder-' + k, x, y, s); continue   # the sketch's boulders; the mossy stones between them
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
# the short posts along the way from the bench to the Steg, on its outer side: uneven steps, two of them lean
for i, (x, y) in enumerate(FF([(584, 576), (670, 660), (700, 697), (744, 746)])): stand('path-post-' + 'abab'[i], x, y, .1)

# ---- the planting, as in the reference picture (its pixels): an open lawn, a few composed groups
# (a rock, high grass behind it, bushes at its feet) and one sweep of flowers on the hill
VEG = []                  # every plant: species, foot (sketch px), what to draw
def plant(sp, asset, px, py, scale, **kw): VEG.append(dict(sp=sp, x=px, y=py + UP, k=1, asset=asset, scale=scale, kw=kw))
LEAF, DEEP = {'tint': -28, 'sat': 150, 'bright': 92}, {'tint': -20, 'sat': 145, 'bright': 82}
def bush(x, y, n=3, w=26, big=.27):        # low bushes pressed against each other, the largest in the middle
    q = [((k - (n - 1) / 2) * w / max(n - 1, 1), random.uniform(-5, 5)) for k in range(n)]
    for dx, dy in sorted(q, key=lambda v: v[1]):
        k = 1 - .42 * abs(dx) / (w / 2 + 1)
        plant('bush', 'bush-simple', *F(x + dx, y + dy), round(1.3 * big * k * random.uniform(.92, 1.05), 3), look=random.choice([LEAF, LEAF, DEEP]))
def rock(x, y, k=.26): stand('bush-simple', *F(x, y), k, look={'sat': 9, 'bright': 104})      # the same shape in grey: a boulder
def reeds(x, y, n=9, w=30, tall=.85):      # one thick tuft: tall in the middle and at the back, short at the hem
    q = sorted(((random.gauss(0, .42), random.random()) for _ in range(n)), key=lambda v: v[1])
    for dx, d in q:
        dx = max(-1, min(1, dx)); k = 1.12 * tall * (1 - .5 * abs(dx)) * (1.05 - .3 * d)
        plant('reed', random.choice(['grass-new-meadow-a', 'grass-new-meadow-c']), *F(x + dx * w / 2, y - 7 + d * 9), round(k, 3), look={'tint': 24, 'sat': 105, 'bright': 66 + int(20 * d)})
def flower(kind, x, y): plant('flower', kind, *F(x, y), .5)
def pebbles(x, y): stand('stone-mossy-3', *F(x, y), .2)
Y_, P2, B_, V_ = 'flowerplus-white', 'flowerplus', 'flowerplus-orange', 'flowerplus-purple'

for x, y in PALMS: plant('palm', 'palm-coconut', *F(x, y), .25)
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
# ---- 10-15 % of it changed by the placement logic (scripts/lib/planting.py), the rest stays where it is
def disc(m, x, y, rx, ry): m |= ((gx_ - x) / rx) ** 2 + ((gy_ - UP - y) / ry) ** 2 < 1
def rect(m, x0, y0, x1, y1): m[int(UP + y0):int(UP + y1), int(x0):int(x1)] = True
never = ~land | (np.asarray(way_px) > 0) | faces | ndi.binary_dilation(faces, iterations=6)
pond = json.load(open(D + 'world.json'))['colliders']['pond-island-large']; ph, pw = len(pond), max(map(len, pond))
px0, py0 = F(250 - .425 * 14.73, 572); pm = Image.new('L', (pw, ph)); pm.putdata([255 if x < len(l) and l[x] == '#' else 0 for l in pond for x in range(pw)])
qw, qh = round(pw * .85 / 4 * PX), round(ph * .85 / 2 * PY)
water_ = np.zeros_like(land); water_[round(UP + py0):round(UP + py0) + qh, round(px0):round(px0) + qw] = np.asarray(pm.resize((qw, qh))) > 127
never |= ndi.binary_dilation(water_, iterations=3)
wrong = ndi.binary_erosion(water_, iterations=9) | (np.asarray(way_px) > 0) | ndi.binary_erosion(sea, iterations=4)   # where an old plant can't stay (reeds may stand in the shallows; new ones keep more distance)
rect(never, 396, 0, 528, 150); rect(never, 356, 40, 578, 146)                     # the house and its yard inside the fence
NORTH_ = np.array(NORTH); never |= np.min([np.hypot(gx_ - x, gy_ - UP - y) for x, y in np.concatenate([NORTH_, (NORTH_[1:] + NORTH_[:-1]) / 2])], 0) < 14
rect(never, 440, 130, 510, 300); rect(never, 228, 150, 442, 280)                  # stairs and bridge; the bed (the player's)
rect(never, 1262, 180, 1392, 336); rect(never, 1180, 215, 1262, 300)              # the shop, its dock
rect(never, 770, 730, 920, 850)
for x, y, s in ROCKS: disc(never, x, y - 10, 34, 26)
rect(never, 552, 262, 632, 284); rect(never, 746, 330, 824, 352)                  # the two short fences
disc(never, *F(462, 566), 52, 26); disc(never, *F(574, 420), 26, 50)      # Steg, bench, sign
lawn = np.zeros_like(land)
disc(lawn, 470, 420, 110, 60); disc(lawn, 610, 690, 70, 60); disc(lawn, 470, 880, 110, 45); disc(lawn, 640, 300, 60, 25)   # open grass and views
shade = np.zeros((H, W))
for p in VEG:
    if p['sp'] == 'palm': shade = np.maximum(shade, np.exp(-((gx_ - p['x'] - 14) / 34) ** 2 - ((gy_ - p['y'] - 4) / 20) ** 2))
dist = ndi.distance_transform_edt
wish = np.where(gx_ > 1100, .35, 1)                   # the main island first
hab = planting.Habitat(wish=wish, grass=turf, sand=land & ~turf, shore=dist(land), path=room, cliff=cliff, bank=dist(~water_), shade=shade, never=never, wrong=wrong, lawn=lawn, tile=PX, seed=5)
kept, moved, new, gone = planting.revise(hab, VEG, seed=SEED, share=.14)
def dress(p):             # what a species looks like here
    rnd = random.Random(int(p['x'] * 31 + p['y'])); k = p['k']
    if p['sp'] == 'bush': return dict(asset='bush-low', scale=round(.1 * min(1.15, max(.7, k)), 3), kw={'look': rnd.choice([LEAF, LEAF, DEEP])}) if rnd.random() < .6 else dict(asset='bush-simple', scale=round(.27 * k, 3), kw={'look': rnd.choice([LEAF, DEEP])})
    if p['sp'] == 'palm': return dict(asset='palm-coconut', scale=round(.24 * min(1.05, max(.88, k)), 3), kw={})
    dry = (land & ~turf)[int(p['y']), int(p['x'])]      # greener on the grass, the plain drawing's dry tones on the sand
    return dict(asset=rnd.choice(['grass-new-meadow-a', 'grass-new-meadow-a', 'grass-new-meadow-c']), scale=round(.95 * k, 3), kw={} if dry else {'look': {'tint': 24, 'sat': 105, 'bright': rnd.randint(68, 84)}})
for p in new: p.update(dress(p))
for p in kept + [q for _, q in moved] + new:
    if p['sp'] == 'flower': tile(p['asset'], p['x'], p['y'] - UP, .75, .75, p['scale'])
    else: stand(p['asset'], p['x'], p['y'] - UP, p['scale'], **p['kw'])
print('  moved:', [(p['sp'], round(p['x']), round(p['y'] - UP), '->', round(q['x']), round(q['y'] - UP)) for p, q in moved], 'removed:', [(p['sp'], round(p['x']), round(p['y'] - UP)) for p in gone])
n = len(VEG); print(f"plants: {n} before, {len(kept)} unchanged, {len(moved)} moved, {len(new)} added, {len(gone)} removed = {100 * (len(moved) + len(new) + len(gone)) / n:.1f} % changed")
print('  added:', sorted({p['why'] for p in new}), [(p['sp'], round(p['x']), round(p['y'] - UP)) for p in new])
print(sum(a['asset'].startswith('flowerplus') for a in added), 'flowers')
old = {a['id']: a for a in doc['added']}
sign = dict(old['wayfinder-v4-1']); a, b = T(556, 352); sign.update(x=round(a, 2), y=round(b - 3, 2)); added.append(sign)
doc['added'] = added
json.dump(doc, open(D + 'world.json', 'w'), indent=2, ensure_ascii=False)
# the crossing to the shop: the boat waits off the Steg's end, and lands at the shop's dock (on its boards)
marks = json.load(open(D + 'sceneMarkers.json'))
for k, (x, y) in {'playerStart': (34, 52), 'mitchyStart': (37, 53), 'mitchyExit': (53, 57)}.items(): marks['intro.partB.' + k] = {'x': x, 'y': y + SH}   # the same spots as before
marks['quest.boatLaunch'], marks['quest.shopLanding'] = {'x': 62, 'y': 66 + SH}, {'x': 77, 'y': 18 + SH}
open(D + 'sceneMarkers.json', 'w').write(json.dumps(marks, indent=2) + '\n')
print(len(added), 'objects; house', house, 'shop', shop)
