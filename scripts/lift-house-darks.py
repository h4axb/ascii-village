#!/usr/bin/env python3
"""Lift the house's near-black tones so its shadows stay shadows without
clashing with the game's warm, light palette.

usage: python3 scripts/lift-house-darks.py [f=0.35] [in=src/data/house.json] [out=same]

Every palette tone darker than L 0.42 (HSL) is raised to
L' = 0.42 - (0.42 - L) * f, so the order of the darks is kept (what was
darker stays darker) but nothing reads as black. Grey tones are pulled into
the warm wood/roof hue; coloured ones (window blue, plant green) keep their
hue and get a little more saturation so they don't turn muddy. Only the
palette changes. Repeatable: it always starts from the original hex values,
kept in generated.liftDarks.original.
"""
import colorsys
import json
import sys

F = float(sys.argv[1]) if len(sys.argv) > 1 else 0.35
SRC = sys.argv[2] if len(sys.argv) > 2 else 'src/data/house.json'
OUT = sys.argv[3] if len(sys.argv) > 3 else SRC
FLOOR = 0.42
WARM_HUE = 22 / 360

d = json.load(open(SRC))
gen = d.get('generated') or {}
orig = (gen.get('liftDarks') or {}).get('original') or dict(d['palette'])

pal = {}
for k, h in orig.items():
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
    hue, l, s = colorsys.rgb_to_hls(r, g, b)
    if l < FLOOR:
        l = FLOOR - (FLOOR - l) * F
        if s < 0.15:
            hue, s = WARM_HUE, max(s, 0.22)
        else:
            s = min(1, s + 0.05)
    r, g, b = colorsys.hls_to_rgb(hue, l, s)
    pal[k] = '#%02x%02x%02x' % tuple(round(v * 255) for v in (r, g, b))

d['palette'] = pal
gen['liftDarks'] = {'f': F, 'floor': FLOOR, 'by': 'scripts/lift-house-darks.py', 'original': orig}
d['generated'] = gen
json.dump(d, open(OUT, 'w'), indent=2, ensure_ascii=False)
open(OUT, 'a').write('\n')
print(OUT, 'f=%s' % F, ' '.join('%s:%s->%s' % (k, orig[k], pal[k]) for k in orig if orig[k] != pal[k]))
