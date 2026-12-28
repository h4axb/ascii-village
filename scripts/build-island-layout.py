"""Build the island layout of assets/refs/island-layout-v3.webp (the labelled
sketch: Haus, Beet, Flowers, Bench, Pond, Beach, Steg, Shop) into the data of the
new layout, the link /1c (src/layout.ts). It uses only assets that the game's island (/1b) has, too:

    src/data/1c/mainIsland.json, shopIsland.json   the coast and the beaches (baked)
    src/data/1c/ground.json                        meadows
    src/data/1c/elevation.json                     the terraces: hills, rock faces, stairs, slopes
    src/data/1c/world.json                         where every object stands
    src/data/1c/pierBeach.json                     emptied (the old pier's coast)

    python3 scripts/build-island-layout.py      (numpy, scipy, Pillow)

All positions below are in the sketch's pixels, so they can be checked against it. Only the shop
island is drawn here by hand, in map tiles (SHOP ISLAND below): it is wider than the sketch's.

What is made in the editor stays on a new run: brush strokes (`strokes`) and every object the editor
added (ids other than `...-l<n>` and `edge-<n>`). Ground-tab paint and moved `-l<n>` objects do not. The paths are
brush strokes, too (PATHS): they are laid once, and what the editor made of them stays.
"""
import base64, json, math, os, random, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
sys.path.insert(0, 'scripts/lib')
import planting

REF = 'assets/refs/island-layout-v3.webp'
D, ASSETS = 'src/data/1c/', 'src/data/assets/'
PX, PY = 16.0, 16 / 1.2   # sketch px per map tile, across and down (a tile is 1.2 times as wide as tall)
OX, OY = 3.0, 7.0         # the sketch's top left corner on the map, tiles
SH = 7                    # ... and everything this much further down: room for the coast north of the house
GW, GH = 520, 290         # ground cells (4 x 2 per tile)
SHOP_C, SHOP_K = (1317, 276), 1.25  # the shop island is drawn 1.25x round its middle
random.seed(7)
SEED = next((int(a) for a in sys.argv[1:] if a.isdigit()), 6)    # of the placement logic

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
# the water runs under the bridge: it reaches in below the arch in the west, and along the deck in the east
for bay in ([(119, 109), (127, 108), (127, 117.5), (122, 119.5), (115.5, 118.5), (114.5, 114)], [(138.5, 103.5), (152, 103), (153, 107), (149, 111), (146.5, 114), (143, 115.5), (136, 115)]):
    land &= ~shape(lambda d: d.polygon([((bx / 4 - OX) * PX, (by * .3 - OY - SH) * PY + UP) for bx, by in bay], fill=255))
# its far end rests on a bank of sand: on the left along the rock's foot, up to where the arch begins,
# on the right a small round beach
bank = np.zeros_like(land)
for q in ([(121, 95), (127, 95), (126.5, 106), (124, 108.2), (121.5, 110.2), (119, 112.2), (116.5, 114), (113.5, 115), (114, 110), (121, 103)],
          [(134, 94), (143.4, 94), (145.2, 95.4), (145.2, 97.2), (144, 98.8), (142.4, 100.2), (140.6, 101.6), (139, 103), (134, 103)]):
    bank |= shape(lambda d: d.polygon([((bx / 4 - OX) * PX, (by * .3 - OY - SH) * PY + UP) for bx, by in q], fill=255))
land |= bank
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
sand |= bank & ~hill   # the bank by the bridge's far end

# ---- SHOP ISLAND: by hand, in map tiles -----------------------------------------
# The dock (its own, on the west side) leads onto a low strip of shore. To the right of it the shop stands
# on a terrace with a rock face to the south: from the dock the way goes down past the terrace, up the
# stairs at its right end, and left to the shop's door. (The sketch's own, narrower shop island is still in
# `land` above: the placement logic sees it, so that the main island's plants stay where they were.)
SX, SY, SW, SHH = 74, 7, 42, 42                             # its picture: from tile (SX, SY), 42 x 42 tiles, PX x PY px each
sh, sw = round(SHH * PY), round(SW * PX)
_sn = np.random.default_rng(23)
def snoise(sig): a = ndi.gaussian_filter(_sn.standard_normal((sh, sw)), sig); return np.clip(a / (2 * a.std()), -1, 1)
sy_g, sx_g = np.mgrid[0:sh, 0:sw].astype(float); sn1, sn2 = snoise(17), snoise(17)
def tshape(pts, k=6):       # a smooth closed outline through tile points, swinging in and out by up to k px
    from scipy.interpolate import splprep, splev
    a = np.array(pts + pts[:1], float); t, _ = splprep(a.T, s=0, per=True)
    m = Image.new('L', (sw, sh), 0)
    ImageDraw.Draw(m).polygon([((x - SX) * PX, (y - SY) * PY) for x, y in np.array(splev(np.linspace(0, 1, 400), t)).T], fill=1)
    return ndi.map_coordinates(np.asarray(m, float), [sy_g + sn1 * k, sx_g + sn2 * k], order=1) > .5
S_LAND = tshape([(80.6, 22), (81.6, 17.6), (84.6, 14.4), (89.5, 12.6), (94, 11.4), (99.5, 11.8), (103.6, 13.8), (106.4, 17.4), (106.6, 21.6), (108.4, 25.6),
                 (109.2, 30.4), (107.6, 35.2), (103.4, 38.6), (98.6, 39.4), (94, 41.6), (88.6, 41.2), (84.6, 38), (82.4, 33.8), (80.4, 30.4), (79.8, 26)])
S_HILL = tshape([(88.4, 18.8), (90, 16.4), (94, 15), (99, 15.2), (102.4, 17), (104.4, 20.6), (103.4, 24.4), (103.6, 27.4), (101.8, 30.2), (98, 30.6), (93.4, 29.6), (89.4, 30.2), (87.6, 27.6), (86, 23.6), (86.6, 21)], 4)
_in = ndi.distance_transform_edt(S_LAND)
S_SAND = S_LAND & ~S_HILL & ((_in < 23 + 9 * sn1) | tshape([(79, 21), (83.4, 21.4), (84.6, 25), (84, 29.4), (80.4, 31.4), (78, 27)]) |      # a rim, the landing,
                             tshape([(98, 35.4), (103, 33.4), (108, 32), (111, 36), (104, 41), (97, 41)]))                                 # and a beach in the south-east

def bake(name, land, sand, tx, ty, sx, sy):      # pictures of the land and its sand -> the cells, from tile (tx, ty)
    c0, r0 = round(tx * 4), round(ty * 2)
    cols, rows = int(land.shape[1] / sx), int(land.shape[0] / sy)
    f = lambda m: ndi.gaussian_filter(m.astype(float), 1.8)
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
               'pic': {'px0': 0, 'py0': 0, 'sx': sx, 'sy': sy}, 'grid': grid}, open(D + name, 'w'), indent=0)
    print(name, cols / 4, 'x', rows / 2, 'tiles at', c0 / 4, r0 / 2)

part = box(10, UP - 180, 910, UP + 1024)
bake('mainIsland.json', land[part], sand[part], *T(10, -180), PX / 4, PY / 2)
bake('shopIsland.json', S_LAND, S_SAND, SX, SY, PX / 4, PY / 2)

# ---- the ground paint ----------------------------------------------------------
SS = 4
def mask(draw):           # drawn in tiles, then soft-edged per ground cell
    m = Image.new('L', (GW * SS // 2, GH * SS), 0)   # 8 px a tile both ways
    draw(ImageDraw.Draw(m))
    a = ndi.gaussian_filter(np.asarray(m, float) / 255, 3.2)
    return a[2::SS][:, 1::SS // 2]
P = lambda pts: [tuple(v * 8 for v in T(*p)) for p in pts]
def path(pts, w, tiles=False):
    from scipy.interpolate import splprep, splev
    a = np.array(pts, float) * 8 if tiles else np.array(P(pts)); t, _ = splprep(a.T, s=0, k=min(3, len(a) - 1))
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
def cells(m, shop=None):  # a sketch-px picture (and the shop island's own), read at every ground cell
    out = np.zeros((GH, GW), m.dtype)
    for cy in range(GH):
        for cx in range(GW):
            x, y = ((cx + .5) / 4 - OX) * PX, ((cy + .5) / 2 - OY - SH) * PY
            if x > 1100:
                x, y = int(((cx + .5) / 4 - SX) * PX), int(((cy + .5) / 2 - SY) * PY)
                if shop is not None and 0 <= x < sw and 0 <= y < sh: out[cy, cx] = shop[y, x]
                continue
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
        (FF([(1176, 225), (1210, 224), (1233, 236), (1228, 260), (1212, 288)]), 1.6), ([(1326, 306), (1324, 322)], 1.5)]   # (the sketch's shop island)
STAIR_X = 98.5                                                   # the terrace's stairs, tiles
SHOP_XY = (89.2, 17.4)                                           # the shop's top left corner; its door is 4.9 tiles further right, its foot 9.5 below
SHOP_WAYS = [([(81, 25), (83.6, 25.6), (85, 28.6), (86.4, 32.4), (90, 34.8), (95, 35.2), (98.2, 34.2), (98.5, 32.6)], 1.7),   # dock - down - stairs
             ([(98.5, 30.4), (98.2, 28.7), (96, 28.1), (94.1, 27.4)], 1.7)]                                              # stairs - left - door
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
bank = np.maximum(np.hypot((xx - PDX) / 101, (yy - PDY) / 77) - 1, 0) * 88       # ... to the pond
turf = land & ~sand
beach = ndi.distance_transform_edt(turf)                            # ... to the sand
inner = ndi.distance_transform_edt(hill)
# an even lawn: lighter only in a few broad, soft patches, along the hills' edges and round the pond
lay(MEADOW, cells(np.clip(.14 + .42 * field(48) + .16 * n2 + .5 * np.exp(-inner / 11) * hill + .3 * np.exp(-bank / 16), 0, 1),
                  np.clip(.14 + .42 * snoise(48) + .5 * np.exp(-ndi.distance_transform_edt(S_HILL) / 11) * S_HILL, 0, 1)))
# (no soil where the bed goes: the player places it)
# where the first paths ran: the planting below keeps clear of it (the paths themselves: PATHS, at the end)
_keep = mat.copy(), wgt.copy()
for pts, w in WAYS[:3]: lay(DIRT, path(pts, w))
for pts, w in SHOP_WAYS: lay(DIRT, path(pts, w, True))
lay(DIRT, path(NORTH, 1.15))
trod = mat == DIRT; mat, wgt = _keep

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
hc = cells(hill, S_HILL)
lev = np.where(hc, L2, np.where(cells(land & ~sand, S_LAND & ~S_SAND), L1, 0))
conn = np.zeros_like(lev)
for a, b in [(T(465, 165)[0] + .5, T(465, 165)[1]), (STAIR_X, 30.5)]:       # stairs where a path leaves a hill
    a, b = round(a * 4), round(b * 2)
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
soft |= zone(195, 225, 262, 296)                                 # the way up to the bed
soft[:17 * 2, 90 * 4:101 * 4] = True                             # the shop's terrace runs out gently behind the shop, to the north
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
# only assets that stand on the game's own island (src/data/world.json, the link /1b)
PLACED = {a['asset'] for a in json.load(open('src/data/world.json'))['added']} | {'stone-bridge', 'river-stones-1', 'river-stones-2', *(f'shore-stones-{i}' for i in range(1, 6))}
TALL = ['grass-new-meadow-a', 'grass-new-meadow-c', 'grass-new-meadow-b']
def add(asset, x, y, **kw):
    assert asset in PLACED, asset
    count[asset] = count.get(asset, 0) + 1
    added.append({'id': f'{asset}-l{count[asset]}', 'asset': asset, 'x': round(float(x), 2), 'y': round(float(y), 2), **kw})
def size_of(asset, scale):
    a = json.load(open(f'{ASSETS}{asset}.json'))['sprite']
    return max(map(len, a)) * scale / 4, len(a) * scale / 2
def stand(asset, px, py, scale, dx=0, dy=0, **kw):     # its foot's middle at a sketch point
    w, h = size_of(asset, scale); x, y = T(px, py)
    add(asset, x - w / 2 + dx, y - h + dy, scale=scale, **kw)
def tile(asset, px, py, w, h, scale=None):     # small sprites, centred
    x, y = T(px, py); add(asset, x - w / 2, y - h / 2, **({'scale': scale} if scale else {}))

HUP = 5                   # tiles the house and its fence stand further north than in the sketch: a front yard down to the bridge
hx, hy = T(462, 141); hy -= HUP; house = (round(hx - 3.69, 2), round(hy - 9.36, 2))
shop = SHOP_XY
cx_, cy_ = T(560, 470)
doc['moved'] = {'house': {'x': house[0], 'y': house[1]}, 'shop': {'x': shop[0], 'y': shop[1]}, 'cat': {'x': round(cx_), 'y': round(cy_)}}
doc['islands'] = {}
doc['colliders'] = {k: v for k, v in doc['colliders'].items() if k not in ('pond-island-large',)}
doc['groups'] = []; doc['blockedTiles'] = []

POND_W, POND_H, POND_K = 72, 33, .7            # the pond as it is on /1b
add('pond-island', T(PDX, PDY)[0] - POND_W * POND_K / 8, T(PDX, PDY)[1] - POND_H * POND_K / 4, scale=POND_K)
stand('bench', *F(462, 577), .15)
add('river-stones-1', 113 / 4, 107 * .3, scale=.1); add('river-stones-2', 140 / 4, 97 * .3, scale=.1)
add('shore-stones-1', 114 / 4, 106 * .3, scale=.1); add('shore-stones-2', 139 / 4, 94 * .3, scale=.1)   # on the bank and the river's bed, on under the bridge (so: before it)
add('shore-stones-3', 116 / 4, 119 * .3, scale=.1); add('shore-stones-4', 144 / 4, 115 * .3, scale=.1); add('shore-stones-5', 122 / 4, 97 * .3, scale=.1)   # ... in the sand at its lower ends, and along the rock's foot
add('stone-bridge', 29.75, 27.6, scale=.1)   # the bridge below the house (its pixels on the ground's grid), before the stairs, its posts clear of the rock on the left
x, y = T(797, 795); add('boardwalk-tiles', x - 1.6, y - 3.6, scale=.5, rotation=3)   # Steg
x, y = T(*F(1176, 222)); add('boardwalk-tiles', x - 5.4, y - 1.9, scale=.5, rotation=3)  # the shop's dock

PALMS = []
for x, y in [(172, 492), (227, 510), (151, 579), (193, 783), (245, 796), (300, 912), (717, 857), (674, 918), (1235, 557), (1293, 528)]:
    PALMS.append((x, y))

ROCKS = []
# the mossy stones on the coast (which stone, foot, scale); 0 = left open
for k, x, y, s in [(0, 366, -88, 0), (2, 402, -112, .15), (0, 592, -96, 0), (6, 636, -40, .17), (2, 262, 82, .15), (0, 652, 106, 0), (1, 134, 208, .17),
                   (0, 98, 428, 0), (2, 74, 454, .16), (0, 294, 424, 0), (6, 50, 520, .19), (2, 66, 536, .15),
                   (0, 86, 734, 0), (1, 158, 868, .14), (0, 176, 890, 0), (2, 204, 894, .14), (0, 332, 940, 0),
                   (6, 326, 990, .16), (0, 536, 1010, 0), (4, 470, 988, .24), (2, 736, 946, .16), (1, 754, 932, .14),
                   (0, 768, 858, 0), (0, 760, 574, 0), (2, 792, 588, .16), (0, 702, 460, 0), (0, 824, 402, 0),
                   (0, 224, 323, 0),
                   (0, 788, 226, 0), (2, 808, 242, .15), (0, 1380, 72, 0), (2, 1360, 68, .14), (0, 1378, 192, 0),
                   (1, 1410, 276, .15), (0, 1320, 502, 0), (2, 1338, 496, .15)]:
    ROCKS.append((x, y, s))
    if not k or x > 1100: continue
    stand('stone-mossy-' + {1: '3', 2: '3', 3: '7', 4: '10', 5: '9', 6: '7'}[k], x, y, .3333)

# the yard's fence: two bows round the house, open to the bridge
R_, U_, P_ = 'fence-rail-light', 'fence-upright-light', 'fence-post-light'
yx = round(house[0] + 3.69)                       # the house's middle
by = round(T(0, 138)[1]) - HUP; ty = by - 6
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
for i, (x, y) in enumerate(FF([(584, 576), (670, 660), (700, 697), (744, 746)])): u, v = T(x, y); add('fence-post-light', u - .5, v - 1)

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
def reeds(x, y, n=9, w=30, tall=.85):      # one thick tuft: tall in the middle and at the back, short at the hem
    q = sorted(((random.gauss(0, .42), random.random()) for _ in range(n)), key=lambda v: v[1])
    for dx, d in q:
        dx = max(-1, min(1, dx)); k = 1.12 * tall * (1 - .5 * abs(dx)) * (1.05 - .3 * d)
        plant('reed', random.choice(['grass-new-meadow-a', 'grass-new-meadow-c']), *F(x + dx * w / 2, y - 7 + d * 9), round(k, 3), look={'tint': 24, 'sat': 105, 'bright': 66 + int(20 * d)})
def flower(kind, x, y): plant('flower', kind, *F(x, y), .5)
def pebbles(x, y): stand('stone-mossy-3', *F(x, y), .2)
Y_, P2, B_, V_ = 'flowerplus-white', 'flowerplus', 'flowerplus-orange', 'flowerplus-purple'

for x, y in PALMS: plant('palm', 'palm-coconut', *F(x, y), .25)
reeds(326, 188, 11, 40, .95); bush(320, 222, 4, 58, .24); flower(Y_, 302, 186)              # left of the house
bush(577, 104, 2, 26, .24); bush(588, 136, 3, 34, .24); flower(Y_, 570, 122)                                    # right of it
bush(458, 68, 3, 44, .16); bush(276, 446, 3, 30, .2)                                                           # the north coast, the way in the west
reeds(764, 308, 9, 44, .8); bush(766, 320, 3, 46, .2); pebbles(612, 316); pebbles(657, 304)                      # the flower hill
bush(628, 442, 4, 60, .27); reeds(640, 424, 5, 30, .6)                                                          # by the sign
bush(411, 566, 2, 24, .24); reeds(404, 560, 4, 20, .6)                                                          # by the bench
reeds(655, 548, 10, 44, .85); bush(628, 562, 2, 22, .19)                                    # the knoll
reeds(360, 664, 10, 32, 1); reeds(536, 764, 12, 46, 1.05)                                                       # the pond's banks
bush(278, 584, 3, 46, .22); bush(214, 904, 3, 40, .2); pebbles(158, 658)                                        # the beach
reeds(404, 862, 9, 44, .85); pebbles(414, 876)                                             # the south meadow
for x, y in [(352, 840), (363, 847), (372, 834)]: flower(Y_, x, y)
bush(455, 968, 4, 58, .23); bush(632, 934, 3, 34, .17); reeds(660, 962, 4, 24, .5)                              # the south coast
reeds(1290, 156, 10, 48, .85); bush(1252, 188, 2, 24, .18); flower(Y_, 1257, 140)
reeds(1274, 540, 7, 30, .7); bush(1282, 560, 1, 1, .16)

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
water_ = ((gx_ - PDX) / (POND_W * POND_K / 8 * PX)) ** 2 + ((gy_ - UP - PDY) / (POND_H * POND_K / 4 * PY)) ** 2 < 1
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
def dress(p): return dict(asset='palm-coconut', scale=.25, kw={}) if p['sp'] == 'palm' else {}      # (bushes and grass: see below)
for p in new: p.update(dress(p))
# ---- what they are drawn as: the game's bush and its meadow grass, as they are on /1b (size, colours).
# The groups keep their places: one bush, or two or three beside each other, and loose bunches of grass
plants = [p for p in kept + [q for _, q in moved] + new if p['x'] < 1100]
def clusters(sp, reach):
    left, out = [p for p in plants if p['sp'] in sp], []
    while left:
        g = [left.pop(0)]
        for p in g:
            for q in [q for q in left if math.hypot(q['x'] - p['x'], (q['y'] - p['y']) * 1.2) < reach]: g.append(q); left.remove(q)
        out.append(g)
    return sorted(out, key=lambda g: (g[0]['y'], g[0]['x']))
BK, GK = .3003, .425       # the density of bush-simple and grass-new-meadow: one drawn pixel stays one ground block
BUSH = 'bush-simple'
pick, nb, ng, crowns = random.Random(4), 0, 0, []
for (x, y), a, b in ((F(462, 577), 2.6, 3), (T(556, 352), 0, 0)):       # nothing in front of the bench and the sign
    if a: x, y = T(x, y); crowns.append((x - a, y - b, x + a, y + 1.6))
    else: crowns.append((x - .8, y - 3.5, x + 3.4, y + 3.5))
def shrub(a, px, py, must=False):               # set beside the shrubs that stand already, not into them
    global nb
    w, h = size_of(a, BK); best = None
    for dx in (0, 10, -10, 20, -20, 30, -30, 42, -42):
        for dy in (0, 8, -8):
            x, y = T(px + dx, py + dy); q = (x - w / 2, y - h, x + w / 2, y)
            hit = sum(max(0, min(q[2], c[2]) - max(q[0], c[0])) * max(0, min(q[3], c[3]) - max(q[1], c[1])) for c in crowns) / (w * h)
            if (dx or dy) and never[int(py + dy + UP), int(np.clip(px + dx, 0, W - 1))]: continue
            v = hit * 6 + (abs(dx) + abs(dy)) / 60
            if best is None or v < best[0]: best = (v, hit, dx, dy, q)
    if best[1] > .2 and (not must or best[1] > .5): return
    crowns.append(best[4]); stand(a, px + best[2], py + best[3], BK); nb += 1
def by_shrub(x, y):                             # (tiles) would grass standing here cover a shrub?
    return any(c[0] - .5 < x < c[2] + .5 and c[1] + .6 < y < c[3] + 2.4 for c in crowns)
shrub(BUSH, 222, 322, True); shrub(BUSH, 250, 326, True)             # where the bed's rock face begins, on the neck: a shrub and high grass grow over its end
for i, g in enumerate(clusters(('bush',), 30)):
    x, y = sum(p['x'] for p in g) / len(g), max(p['y'] for p in g) - UP
    wide = max(p['x'] for p in g) - min(p['x'] for p in g)
    side = pick.choice((-1, 1)); gap = size_of(BUSH, BK)[0] * PX
    shrub(BUSH, x - (side * gap * .4 if len(g) > 2 else 0), y - 3, True)
    if len(g) > 2: shrub(BUSH, x + side * gap * pick.uniform(.45, .8), y + pick.uniform(8, 14))        # never level with the first
for g in clusters(('reed', 'grass'), 26):
    x, y = sum(p['x'] for p in g) / len(g), sum(p['y'] for p in g) / len(g) - UP
    n = 4 if len(g) > 8 else 3 if len(g) > 5 else min(2, len(g))
    w, at = max(24, max(p['x'] for p in g) - min(p['x'] for p in g)) * 1.3, []
    for k in range(n):                          # a tall one, the others round it at uneven distances
        for _ in range(60):
            u, v = (0, 0) if not k else (pick.uniform(-.6, .6) * w, pick.uniform(-13, 13))
            if all(math.hypot(u - a, (v - b) * 1.4) > 9 for a, b in at): at.append((u, v)); break
    for k, (u, v) in sorted(enumerate(at), key=lambda t: t[1][1]):
        if not (0 <= int(y + v + UP) < H) or never[int(y + v + UP), int(np.clip(x + u, 0, W - 1))] and k or by_shrub(*T(x + u, y + v)): continue
        a = pick.choice(TALL)
        stand(a, x + u, y + v, GK); ng += 1
for p in plants:
    if p['sp'] == 'flower': tile(p['asset'], p['x'], p['y'] - UP, .75, .75, p['scale'])
    elif p['sp'] == 'palm': stand(p['asset'], p['x'], p['y'] - UP, p['scale'], **p['kw'])
stand(TALL[1], 198, 327, GK); stand(TALL[0], 236, 331, GK); ng += 2
# the shop island (tiles: the foot's middle)
def at(asset, x, y, scale, **kw): w, h = size_of(asset, scale); add(asset, x - w / 2, y - h, scale=scale, **kw)
for x, y, k in [(105.2, 32.6, .25), (102.2, 37.4, .23), (84.4, 18.4, .24), (87.2, 39.2, .24)]: at('palm-coconut', x, y, k)
for a, x, y in [(BUSH, 100.6, 19.6), (BUSH, 88.4, 38.2), (BUSH, 104.8, 27.6), (BUSH, 100.9, 35.4), (BUSH, 87.6, 18.2), (BUSH, 95.4, 38.4)]: at(a, x, y, BK); nb += 1; w, h = size_of(a, BK); crowns.append((x - w / 2, y - h, x + w / 2, y))
for a, x, y in [(TALL[0], 90.6, 33.4), (TALL[1], 92.6, 33.1), (TALL[2], 88.2, 32.6), (TALL[1], 102.6, 33.4), (TALL[0], 104.1, 33),
                   (TALL[1], 101.8, 24.4), (TALL[1], 100.4, 25.4), (TALL[2], 90.6, 38.4), (TALL[0], 84.2, 34.6), (TALL[0], 93.4, 15.8), (TALL[0], 95, 15.2)]: at(a, x, y, GK); ng += 1
for k, x, y in [('3', 98.6, 13.4), ('9', 107.2, 21.4), ('3', 82.6, 37.2), ('7', 96.2, 40.6), ('3', 108, 34.4)]: at('stone-mossy-' + k, x, y, .3333)
add(Y_, 88.2, 28.6, scale=.5)
# ---- grass along the line between grass and sand, and only there: loose groups with gaps, most of it small
gc, sc = cells(turf, S_LAND & ~S_SAND), cells(land & ~turf, S_SAND)
line = (gc & (ndi.distance_transform_edt(~sc, sampling=(2 * PY / PX * 1.0, 1)) < 1.8))
nc = cells(never, None) | trod | ndi.binary_dilation(conn == STAIRS, iterations=3) | (ndi.binary_dilation(hc, iterations=1) & ~hc)
nc[int(SHOP_XY[1] * 2):int((SHOP_XY[1] + 11.5) * 2), int(SHOP_XY[0] * 4) - 2:int((SHOP_XY[0] + 10.4) * 4)] = True
nc[22 * 2:27 * 2, 72 * 4:84 * 4] = True                                 # the shop dock's landing
rg = np.random.default_rng(9); wave = ndi.gaussian_filter(rg.standard_normal((GH, GW)), (5, 10)); wave /= wave.std()
ys, xs = np.nonzero(line & ~nc & (wave > .45)); order = rg.permutation(len(xs)); feet, ne = [], 0
for q in [(p['x'] / PX + OX, (p['y'] - UP) / PY + OY + SH) for p in plants]: feet.append(q)
for i in order:
    x, y = (xs[i] + rg.uniform(0, 1)) / 4, (ys[i] + rg.uniform(.2, 1)) / 2
    thick = wave[ys[i], xs[i]] > .5
    if by_shrub(x, y): continue
    if any(math.hypot(x - a, (y - b) / 1.2) < (.8 if thick else 1.5) for a, b in feet): continue
    feet.append((x, y)); ne += 1
    a = str(rg.choice(TALL)); k = GK
    w, h = size_of(a, k); assert a in PLACED
    added.append({'id': f'edge-{ne}', 'asset': a, 'x': round(x - w / 2, 2), 'y': round(y - h, 2), 'scale': k})
print(f'  drawn as {nb} shrubs and {ng} bunches of tall grass; {ne} tufts along the sand')
print('  moved:', [(p['sp'], round(p['x']), round(p['y'] - UP), '->', round(q['x']), round(q['y'] - UP)) for p, q in moved], 'removed:', [(p['sp'], round(p['x']), round(p['y'] - UP)) for p in gone])
n = len(VEG); print(f"plants: {n} before, {len(kept)} unchanged, {len(moved)} moved, {len(new)} added, {len(gone)} removed = {100 * (len(moved) + len(new) + len(gone)) / n:.1f} % changed")
print('  added:', sorted({p['why'] for p in new}), [(p['sp'], round(p['x']), round(p['y'] - UP)) for p in new])
print(sum(a['asset'].startswith('flowerplus') for a in added), 'flowers')
old = {a['id']: a for a in doc['added']}
sign = dict(old['wayfinder-v4-1']); a, b = T(556, 352); sign.update(x=round(a, 2), y=round(b - 3, 2)); added.append(sign)
import re
added += [a for a in doc['added'] if not re.search(r'-l\d+$|^edge-\d+$|^wayfinder-v4-1$', a['id'])]   # what the editor added stays
# ---- the paths: centre lines for the path brush (src/pathBrush.ts), in ground blocks (4 a tile across; a cell
# row is 5/3 of one), with the width at every point. 1 = the normal path, PATH_R blocks to either side
PATH_R, ASP = 4.2, 5 / 3
PATHS = [   # points (x, y, width), how it starts and ends
    ([(128, 58.3, 1.75), (127.8, 61.5, 1.35), (126, 66.5, 1.08), (124.4, 72, 1), (125, 77.5, 1), (127.8, 83, 1.05), (130, 88.5, 1.1)], 'round', 'round'),   # the porch, opening like a funnel - in a bow down the yard - the stairs
    ([(131, 95, 1.45), (131.5, 99, 1.5)], 'round', 'round'),                                                                               # the stairs - the stone bridge
    ([(133, 121, 1.9), (133.5, 124.5, 1.5), (135.5, 130, 1.03), (140, 138, .98), (138.5, 148, .92), (135, 157, .95), (135.5, 167, 1.02), (139, 176, 1.08), (142, 185, 1.25)], 'round', 'round'),   # the bridge - past the bench - the pond
    ([(142, 185, 1.2), (149, 190, 1.1), (158, 197, 1), (168, 204, .95), (177, 212, .92), (185, 221, 1), (193, 229, 1.02), (202, 236, 1.05), (212, 243, 1.15)], 'round', 'sand'),       # ... - the Steg
    ([(150, 191, .95), (159, 200, .82), (161, 211, .76), (157, 222, .74), (149, 231, .82), (139, 236, .84), (127, 237, .74), (116, 240, .8), (106, 240.5, .85), (98, 235, .8),
      (96, 226, .72), (98, 217, .7), (93, 208, .78), (86, 199, .84), (92, 190, .8), (104, 187, .76), (116, 186, .85), (127, 185, .95), (142, 185, 1.1)], 'round', 'round'),   # round the pond: now close to the water, now with grass between
    ([(117, 180.5, .85), (124, 182, 1.15), (132, 181, .95)], 'round', 'round'),                                                          # worn ground at the bench
    ([(320, 82, 1.15), (330, 84, 1.05), (338, 90, 1), (343, 98, 1), (349, 107, 1.05), (358, 113.5, 1), (369, 116, .95), (380, 116, 1), (389, 113, 1.1), (394, 107, 1.35)], 'sand', 'round'),   # the shop's dock - down - its stairs
    ([(394, 100, 1.1), (393.5, 96, 1.1), (390.5, 92, 1), (384, 92, 1), (376, 92, 1.1), (370, 89, 1.35)], 'round', 'round'),      # ... stairs - the door
    ([(154, 38, .75), (154, 34, .72), (150, 30, .7), (143.5, 27.5, .7), (138, 23.5, .7)], 'round', 'sand'),                                     # a trodden way down to the north beach
]
if '--paths' in sys.argv: doc['strokes'] = [q for q in doc.get('strokes', []) if q['tool'] != 'path']      # lay them anew
if not any(q['tool'] == 'path' for q in doc.get('strokes', [])):
    doc['strokes'] = doc.get('strokes', []) + [{'tool': 'path', 'size': 1.18, 'soft': 0, 'p': None, 'pts': [[x, round(y / ASP, 1)] for x, y, _ in q], 'w': [w for *_, w in q], 'ends': [a, b]}
                                               for q, a, b in PATHS]
# what the layout planted on them makes way (the foot's middle within the trodden earth)
def on_path(a):
    if not re.match(r'(grass|bush|flower|palm|stone-mossy)', a['asset']): return False
    f = f"{ASSETS}{a['asset']}.json"
    d = json.load(open(f)) if os.path.exists(f) else {'sprite': ['    '] * 2}; k = a.get('scale') or d.get('scale') or 1   # (a flower: one tile)
    fx, fy = a['x'] * 4 + max(map(len, d['sprite'])) * k / 2, (a['y'] * 2 + len(d['sprite']) * k) * ASP
    for q in doc['strokes']:
        if q['tool'] != 'path': continue
        for ((x0, y0), (x1, y1)), w in zip(zip(q['pts'], q['pts'][1:]), q['w']):
            for t in np.linspace(0, 1, 6):
                if np.hypot(x0 + (x1 - x0) * t - fx, (y0 + (y1 - y0) * t) * ASP - fy) < PATH_R * w + (3 if a['asset'][0] in 'bp' else .5): return True
    return False
for a in added:      # (the shrub beside the bridge keeps clear of its wall)
    if a['asset'] == 'bush-simple' and 34 < a['x'] < 38.5 and 34 < a['y'] < 36: a['x'] = round(a['x'] + 2.2, 2)
# a calm island: of the groups above only these stay, one plant each and well apart (where it stands, tiles);
# the yard round the house is lawn
STAY = {'bush-simple': [(17.4, 36.7), (22.3, 24.3), (51.8, 31.4), (36.95, 35.06), (43.4, 43.5), (19.3, 42.5), (41.4, 50.7), (26, 50.9), (18.6, 52.8), (14.8, 79.8), (40.7, 81.4), (27.6, 85.3),
                        (99.4, 17.8), (86.4, 16.4), (94.2, 36.6)],
        'flowerplus': [(42.3, 35.6), (44.1, 34.9), (46.1, 34.6), (46.5, 36), (52.8, 36.1), (53.2, 37.5), (44.7, 38.1), (49, 36.4), (23.5, 75.1), (24.3, 75.6)],
        'palm-coconut': [(9.8, 41.7), (13.5, 43.2), (8.4, 48.8), (11.2, 65.4), (18.5, 75.9), (46.8, 71.4), (43.9, 76.4), (103.3, 27.2), (82.6, 13.2), (85.4, 34)]}
def stays(a):
    if not re.search(r'-l\d+$|^edge-', a['id']): return True
    if a['asset'].startswith('grass'): return not (23.5 < a['x'] < 41 and 8.5 < a['y'] < 25)
    q = next((v for k, v in STAY.items() if a['asset'].startswith(k)), None)
    return q is None or any(math.hypot(a['x'] - x, a['y'] - y) < .4 for x, y in q)
added = [a for a in added if stays(a)]
off = [a for a in added if on_path(a)]
# the bridge stays free: no grass grows through it
added = [a for a in added if not (a['asset'].startswith('grass') and 28.4 < a['x'] < 36.3 and 28 < a['y'] < 37.5)]
print('made way for a path:', [(a['id'], a['x'], a['y']) for a in off])
added = [a for a in added if a not in off]
for a in added:      # a bush of the layout never stands in a rock wall: it moves down to its foot
    if re.search(r'^bush.*-l\d+$', a['id']):
        d = json.load(open(f"{ASSETS}{a['asset']}.json")); k = a.get('scale') or d.get('scale') or 1
        cx, cy = int(a['x'] * 4 + max(map(len, d['sprite'])) * k / 2), int(a['y'] * 2 + len(d['sprite']) * k)
        if not hc[cy, cx] and hc[cy - 5:cy, cx].any() and not (conn[cy - 5:cy, cx] == SLOPE).any():
            a['y'] = round(a['y'] + (6 - next(n for n in range(1, 6) if hc[cy - n, cx])) / 2 + .5, 2); print('off the rock:', a['id'], a['x'], a['y'])
doc['added'] = added
json.dump(doc, open(D + 'world.json', 'w'), indent=2, ensure_ascii=False)
# the crossing to the shop: the boat waits off the Steg's end, and lands at the shop's dock (on its boards)
marks = json.load(open(D + 'sceneMarkers.json'))
for k, (x, y) in {'playerStart': (34, 52), 'mitchyStart': (37, 53), 'mitchyExit': (53, 57)}.items(): marks['intro.partB.' + k] = {'x': x, 'y': y + SH}   # the same spots as before
marks['quest.boatLaunch'], marks['quest.shopLanding'] = {'x': 62, 'y': 66 + SH}, {'x': 77, 'y': 18 + SH}
open(D + 'sceneMarkers.json', 'w').write(json.dumps(marks, indent=2) + '\n')
print(len(added), 'objects; house', house, 'shop', shop)
