"""Does what stands in the world stand IN it? The rules of docs/ArtStyleGuide.md §0b that can be measured:

    python3 scripts/check-embedding.py        exit code 1 if a rule is broken

  legs    every post an asset lists in `legs` meets the water on a sea cell (or its rings stay invisible)
  feet    a bridge that hangs (no legs) has its near posts on land
  ends    a deck has land at one end (a pier) or at both ends (a bridge)
  ground  an asset that carries the ground's own colours is not merged with them (`structure: 0`, SLUG_LOOK)
  pixel   a fixedScale asset is drawn in whole art pixels: 5 characters x 3 lines
"""
import json, re, sys, glob, os
D = 'src/data/'
islands = [json.load(open(D + f)) for f in ('mainIsland.json', 'shopIsland.json')]
def land(x, y):                       # x in characters, y in lines
    for i in islands:
        c, r = int(x - i['x0']), int(y - i['y0'])
        if 0 <= r < len(i['grid']) and 0 <= c < len(i['grid'][r]) and i['grid'][r][c] != '.': return True
    return False
CH, LN, EM = 4, 2, .6                 # a tile is 4 characters x 2 lines, a character .6 em
look = open('src/artDirection.ts').read()
bad = []
def rule(ok, name, what): ok or bad.append(f'{name}: {what}')
assets = {os.path.basename(f)[:-5]: json.load(open(f)) for f in glob.glob(D + 'assets/*.json')}
n = 0
for o in json.load(open(D + 'world.json'))['added']:
    a = assets.get(o['asset'])
    if not a or 'deck' not in a: continue
    n += 1; k, rot = a['scale'] if a.get('fixedScale') else o.get('scale', a.get('scale', 1)), o.get('rotation', 0)
    W, H = max(map(len, a['sprite'])), len(a['sprite'])
    w, h = W * k * EM, H * k
    if rot % 2: w, h = h, w
    cx, cy = o['x'] * CH + w / EM / 2, o['y'] * LN + h / 2
    def at(c, r):                     # as src/pier.ts does it
        dx, dy = (c - W / 2) * k * EM, (r - H / 2) * k
        for _ in range(rot): dx, dy = -dy, dx
        return cx + dx / EM, cy + dy
    legs = a.get('legs') or []
    if not legs:
        for c0, r0, c1, r1 in a.get('front', []): rule(land(*at((c0 + c1) / 2, r1)), o['id'], f'post at {c0},{r1} is not on land')
    (x0, y0), (x1, y1) = at(*a['deck'][:2]), at(*a['deck'][2:])
    x0, x1, y0, y1 = min(x0, x1), max(x0, x1), min(y0, y1), max(y0, y1); mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    for c, r in legs:                 # (a back post's foot under the boards is not seen)
        x, y = at(c, r)
        rule(not land(x, y) or x0 < x < x1 and y0 < y < y1, o['id'], f'leg at {c},{r} is not in the water')
    ends = [land(mx, y0 - .8), land(mx, y1 + .8), land(x0 - 1, my), land(x1 + 1, my)]
    rule(any(ends) if legs else ends[0] and ends[1] or ends[2] and ends[3], o['id'], f'its ends do not reach the land (N S W E: {ends})')
GROUND = {'#eed3a0', '#dcb883', '#c19965', '#8fb35c'}
for slug, a in assets.items():
    if 'scripts/build-shore-assets.py' not in str(a.get('generated')): continue
    if len(GROUND & set(a['palette'].values())) >= 2:
        m = re.search(r"'%s': look\([^)]*structure: ([\d.]+)" % slug, look); rule(m and float(m[1]) == 0, slug, 'carries ground colours but has no `structure: 0` in SLUG_LOOK')
    bg = a['bg']
    rule(all(len(set(l[i:i + 5])) == 1 for l in bg for i in range(0, len(l), 5)) and all(bg[i] == bg[i + 1] == bg[i + 2] for i in range(0, len(bg), 3)), slug, 'art pixels are not 5 x 3 characters')
print('\n'.join(bad) or f'ok: {n} piers and bridges stand in water and ground')
sys.exit(bool(bad))
