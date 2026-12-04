#!/usr/bin/env python3
"""The shop in the unified glyph design: the ORIGINAL shop drawing (shape and
details cell for cell, from the shop SVG transcription) with only its colour
tones and its texture density changed.

Analyse (glyph-asset, Schritt 2):
- Form: unchanged. The original 58 x 120 colour grid (columns doubled) is the
  detail map; build.py's "fill": "detail" keeps every cell's shape.
- Size: unchanged footprint (48 x 38.7 game pixels = 12 x 11.6 tiles), now at
  the house's glyph density (0.36) instead of 0.4.
- Colour: every original tone is moved into the reference family it belongs
  to (registers.md, Farbharmonie), keeping its relative lightness: the slate
  purples to the lilac flower, browns to the house wood / roof, greens to the
  island grass, near-whites to the house wall cream. No near-black tones any
  more: the darkest step of each family is a deep tone of that material.
- Texture: a light ramp (·∘+) on the pixel's own colour instead of the dense
  §¤Ø&@ glyphs; each cell gets its colour as bg like every glyph asset.
- Collision: the original rule — the art solid, the deck rows (51+ of the
  original) walkable.
usage: python3 scripts/data/shop-recolor.gen.py   (writes the spec, builds src/data/shop.json)
"""
import colorsys, json, os, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'shop-orig.json')
o = json.load(open(SRC))
pal = o['palette']

FAM = {
    'lilac': ['#7a7088', '#8e85a0', '#a49ab6', '#bbb1cb', '#d3cbe0'],
    'wood': ['#80604c', '#946a50', '#a87a56', '#c08d62', '#d6a676', '#e8c294'],
    'grass': ['#6a9448', '#7ea15b', '#94b45f', '#afc765', '#c9d77a'],
    'cream': ['#dcc3a0', '#efddc8', '#f9ecda', '#fbf6ea'],
}


def rgb(h):
    return [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]


def family(h):
    r, g, b = rgb(h)
    hh, l, s = colorsys.rgb_to_hls(r, g, b)
    deg = hh * 360
    if l > 0.82:
        return 'cream'
    if s < 0.06:
        return 'lilac' if b >= r else 'wood'
    if 200 <= deg <= 320:
        return 'lilac'
    if 60 <= deg < 200:
        return 'grass'
    return 'wood'


def luma(h):
    r, g, b = rgb(h)
    return 0.299 * r + 0.587 * g + 0.114 * b


groups = {}
for k, h in pal.items():
    groups.setdefault(family(h), []).append(k)
new = {}
for fam, keys in groups.items():
    ls = [luma(pal[k]) for k in keys]
    lo, hi = min(ls), max(ls)
    ramp = FAM[fam]
    for k in keys:
        t = 0.5 if hi == lo else (luma(pal[k]) - lo) / (hi - lo)
        new[k] = ramp[min(len(ramp) - 1, int(t * len(ramp)))]

# detail map: 2.5 original columns per game pixel; rows stretched to the same
DPP = 2.5
rows_out = round(len(o['colors']) * 0.4 / 0.6 * DPP)  # 58 rows -> 38.7 px -> 97 detail rows
detail = [o['colors'][min(len(o['colors']) - 1, int(r * len(o['colors']) / rows_out))] for r in range(rows_out)]

spec = {
    'slug': 'shop', 'label': 'Shop', 'kind': 'shop', 'group': 'Buildings', 'interactable': True,
    '_analysis': __doc__.split('usage:')[0].strip(),
    'like': 'Haus', 'fill': 'detail', 'detailPerPixel': DPP,
    'palette': new, 'detail': detail,
    'glyphs': {k: {'ramp': '·∘+'} for k in new},
}
sp = os.path.join(os.path.dirname(__file__), 'shop.spec.json')
json.dump(spec, open(sp, 'w'), ensure_ascii=False, indent=1)
out = os.path.join(ROOT, 'src/data/shop.json')
subprocess.run([sys.executable, os.path.join(ROOT, '.claude/skills/glyph-asset/build.py'), sp, out], check=True)

# collision: the art, minus the original deck rows (51+), like the old shop
a = json.load(open(out))
R = len(a['sprite'])
cut = round(51 / len(o['colors']) * R)
a['solid'] = [''.join('#' if (y < cut and c != ' ') else ' ' for c in row) for y, row in enumerate(a['sprite'])]
a['generated'] = 'The original shop (shop SVG transcription, 60 x 58 glyphs) recoloured into the reference families and re-textured at the house density; see scripts/data/shop-recolor.gen.py.'
json.dump(a, open(out, 'w'), ensure_ascii=False, indent=1)
print('families:', {f: len(k) for f, k in groups.items()}, 'rows', R, 'solid cut', cut)
