"""Where plants grow: organic, repeatable placement of trees, bushes, grass and flowers.

Nothing here knows the game's files. It works on a map of the ground (numpy arrays, one cell per map
pixel) and returns plants as dicts {'sp', 'x', 'y', 'k', 'why'}: species, foot, size factor, reason.
The same seed always gives the same plants.

    hab = Habitat(grass=, sand=, shore=, path=, cliff=, bank=, shade=, never=, lawn=, tile=16)
    grow(hab, seed, n)                  a planting from nothing: n groups
    revise(hab, plants, seed, share)    keeps an existing planting and changes at most `share` of it

How it decides, in the order nature does:
  1 HABITAT   every species has a fitness 0..1 for every spot (FIT): reeds want the bank, palms the dry
              sand a few steps from the sea, bushes the foot of a cliff and the edges, flowers open sun
              away from the shade. Paths, docks, doors, cliffs and the bed are `never`; lawns and the
              views across them are kept open (`lawn`).
              `wish` weighs the regions, and emptier ground is served first.
              `wrong` is where even an old plant can't stay (new water, a new path).
  2 PLACES    groups start where the fitness is high and nothing grows yet. The room they need comes from
              a slow noise, so there are thickets and there are gaps, never an even raster.
  3 GROUPS    one leading plant, then companions (COMMUNITY): each grows beside an earlier one, on a side
              the group leans to, smaller the further out, at distances that vary by a factor of three.
  4 STIFFNESS plants in a line at even distances, or where they do not fit, score badly. revise() moves
              those first; everything else stays exactly where it is.
"""
import math, random
import numpy as np
from scipy import ndimage as ndi

near = lambda d, best, width: np.exp(-((d - best) / width) ** 2)       # 1 at the best distance, falling off both ways
class Habitat:
    def __init__(s, tile=16, seed=1, **maps):
        s.t = tile; s.__dict__.update(maps); s.H, s.W = s.grass.shape
        a = ndi.gaussian_filter(np.random.default_rng(seed).standard_normal((s.H, s.W)), 5 * tile)
        s.patch = np.clip(.5 + a / (3 * a.std()), 0, 1)                # thicket (1) or gap (0)
        t, open_, edge = tile, s.grass & ~s.lawn, near(ndi.distance_transform_edt(s.grass), 1.2 * tile, 1.6 * tile)
        clear = np.clip(s.path / t - .6, 0, 1)                         # nothing leans into a path
        s.fit = {
            'reed': s.grass * clear * np.maximum(near(s.bank, .7 * t, 1.1 * t), .55 * near(s.cliff, 1.5 * t, 1.5 * t)),
            'grass': (open_ * np.maximum(.55 * edge, .45 * near(s.path, 1.6 * t, 1.2 * t)) + .5 * s.sand * near(s.shore, 4 * t, 2 * t)) * clear,
            'bush': open_ * clear * np.maximum.reduce([near(s.cliff, 1.6 * t, 1.4 * t), .8 * edge, .5 * s.shade]),
            'flower': open_ * clear * (1 - s.shade) * near(s.path, 3 * t, 2.5 * t) * (s.cliff > t),
            'palm': s.sand * clear * near(s.shore, 3 * t, 1.4 * t),
        }
        for k in s.fit: s.fit[k] = np.where(s.never, 0, s.fit[k])
    def at(s, sp, x, y):
        x, y = int(x), int(y)
        return float(s.fit[sp][y, x]) if 0 <= x < s.W and 0 <= y < s.H else 0.
    def allowed(s, x, y, r=0):                                         # the whole foot on free ground
        for a in ((0, 0), (-r, 0), (r, 0), (0, -r / 2), (0, r / 2)):
            u, v = int(x + a[0]), int(y + a[1])
            if not (0 <= u < s.W and 0 <= v < s.H) or s.never[v, u] or not (s.grass | s.sand)[v, u]: return False
        return True

R = {'reed': .45, 'grass': .35, 'bush': .95, 'flower': .3, 'palm': .8}   # half the foot's width, tiles
# who leads a group, and who may come with it: (species, fewest, most, size against the leader's)
COMMUNITY = {
    'bank': ('reed', 'reed', [('reed', 2, 4, .8), ('bush', 0, 1, .7)]),
    'cliff': ('bush', 'bush', [('bush', 0, 1, .66), ('grass', 2, 3, .8)]),
    'edge': ('bush', 'bush', [('bush', 0, 1, .62), ('grass', 2, 3, .75)]),
    'verge': ('grass', 'grass', [('grass', 2, 4, .8)]),
    'dune': ('palm', 'palm', [('grass', 2, 3, .7)]),
}
def size(rng, s=.13): return math.exp(rng.gauss(0, s))                 # many middling ones, a few large, a few small

def crowd(x, y, plants, t): return min((math.hypot(p['x'] - x, (p['y'] - y) * 1.2) / t for p in plants), default=99)

def place(hab, rng, plants, sp, tries=700, room=(2.2, 7)):
    """The best of many random spots for a group led by `sp`: fit, in a thicket, with its own room."""
    f = hab.fit[sp]; ys, xs = np.nonzero(f > .3)
    best, top = None, 0
    if len(xs) == 0: return None
    for _ in range(tries):
        i = rng.randrange(len(xs)); x, y = float(xs[i]), float(ys[i])
        need = room[1] + (room[0] - room[1]) * hab.patch[ys[i], xs[i]]
        c = crowd(x, y, plants, hab.t)
        if c < need or not hab.allowed(x, y, R[sp] * hab.t): continue
        v = f[ys[i], xs[i]] * hab.wish[ys[i], xs[i]] * (.55 + .45 * min(1, c / 9)) * (.6 + .4 * hab.patch[ys[i], xs[i]]) * rng.uniform(.75, 1)
        if v > top: best, top = (x, y), v
    return best

def group(hab, rng, plants, kind, limit=9):
    """One group: its leader, then companions grown outwards on the side it leans to."""
    _, lead, rest = COMMUNITY[kind]
    spot = place(hab, rng, plants, lead)
    if not spot: return []
    out = [dict(sp=lead, x=spot[0], y=spot[1], k=size(rng), why=kind)]
    lean = rng.choice([0, math.pi]) + rng.gauss(0, .35)                 # sideways: below its bush, a tuft would read as a trunk
    for sp, lo, hi, small in rest:
        for _ in range(rng.randint(lo, hi)):
            if len(out) >= limit: break
            for _ in range(40):
                a = rng.choice(out[:3]); w = lean + rng.gauss(0, .5)
                d = (R[a['sp']] + R[sp]) * (rng.uniform(.5, .95) if sp == a['sp'] and sp in ('grass', 'reed') else rng.uniform(.6, 1.8))   # blades of one tuft, or apart
                x, y = a['x'] + math.cos(w) * d * hab.t, a['y'] + math.sin(w) * d * hab.t * .6
                if any(o['sp'] == 'bush' != sp and abs(o['x'] - x) < .8 * hab.t and y > o['y'] - 2 for o in out): continue
                if hab.allowed(x, y, R[sp] * hab.t) and hab.path[int(y), int(x)] > .7 * hab.t and crowd(x, y, plants, hab.t) > 1.1:
                    out.append(dict(sp=sp, x=x, y=y, k=small * size(rng), why=kind)); break
    return out

def stiffness(hab, plants):
    """0 relaxed .. 1 stiff, per plant: in line with its two neighbours of the same kind at even distances, or
    where its kind does not grow."""
    out = []
    for p in plants:
        q = sorted((o for o in plants if o is not p and o['sp'] == p['sp']), key=lambda o: math.hypot(o['x'] - p['x'], o['y'] - p['y']))[:2]
        line = 0
        if len(q) == 2:
            v = [(o['x'] - p['x'], o['y'] - p['y']) for o in q]; d = [max(1e-6, math.hypot(*a)) for a in v]
            if d[1] < 4 * hab.t:
                cos = -(v[0][0] * v[1][0] + v[0][1] * v[1][1]) / (d[0] * d[1])
                line = max(0, (cos - .8) / .2) * max(0, (d[0] / d[1] - .6) / .4)
        out.append(line)
    return out

def grow(hab, seed, n, mix=('bank', 'cliff', 'edge', 'verge', 'dune')):
    rng, plants = random.Random(seed), []
    for i in range(n): plants += group(hab, rng, plants, mix[i % len(mix)])
    return plants

def revise(hab, plants, seed, share=.13, want=('edge', 'dune', 'verge', 'cliff', 'edge', 'verge', 'bank'), loose=('bush', 'flower')):
    """Keep the planting, change at most `share` of its plants. Returns (kept, moved [(old, new)], added, removed)."""
    rng = random.Random(seed); budget = int(share * len(plants)); kept, moved, removed, added = [], [], [], []
    stiff = dict(zip(map(id, plants), stiffness(hab, plants)))
    bad = [p for p in plants if hab.wrong[int(p['y']), int(p['x'])]]      # the ground changed under them
    # the stiff ones step out of their line: a short way, to a spot where they fit no worse
    rows = sorted((p for p in plants if p not in bad and p['sp'] in loose and stiff[id(p)] > .25), key=lambda p: -stiff[id(p)])
    for p in bad + rows[:max(4, budget // 3 - len(bad))]:
        others = [o for o in plants if o is not p]
        cand = []
        for _ in range(400):
            w, d = rng.uniform(0, 2 * math.pi), rng.uniform(.8, 2.6) * hab.t
            q = dict(p, x=p['x'] + math.cos(w) * d, y=p['y'] + math.sin(w) * d * .8, why='loosened')
            if not hab.allowed(q['x'], q['y'], R[p['sp']] * hab.t) or crowd(q['x'], q['y'], others, hab.t) < R[p['sp']] * 1.3: continue
            if hab.path[int(q['y']), int(q['x'])] < 1.1 * hab.t: continue
            cand.append((stiffness(hab, [q] + others)[0] + .02 * d / hab.t, len(cand), q))
        if cand: moved.append((p, min(cand)[2]))
        elif p in bad: removed.append(p)                               # (a stiff one with no better spot simply stays)
    gone = {id(p) for p, _ in moved} | {id(p) for p in removed}
    kept = [p for p in plants if id(p) not in gone]
    now = kept + [q for _, q in moved]
    left, i = budget - len(moved) - len(removed), 0
    while left > 0 and i < 40:
        new = group(hab, rng, now, want[i % len(want)], limit=left); i += 1
        if len(new) < 2 and left > 1: continue
        added += new; now += new; left -= len(new)
    return kept, moved, added, removed
