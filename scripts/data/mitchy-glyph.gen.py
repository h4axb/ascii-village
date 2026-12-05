#!/usr/bin/env python3
"""Mitchy, the shopkeeper cat, in the glyph art direction (/glyph-asset).

usage: python3 scripts/data/mitchy-glyph.gen.py [--pupils] [out.json]
       (default: src/data/assets/mitchy-glyph.json; --pupils: the variant
       mitchy-glyph-pupils.json, only the pupils of the eyes left)

Reference: the user's in-game mock-up of Mitchy next to the player
(Mitchy ears-to-feet 526 px, the player hat-to-shoes 574 px = 28 rows,
so 20.5 px a row): Mitchy is 0.92 of the player's height, on the player's
own pixel grid (an ear step is one row). No tail (asked).
The body (vest, puffed sleeves, mitts, tie, pocket, outward boots) and the
eyes (lid, orange band with the in-between tone, big pupil, yellow bands) are
the previous version's (from the user's reference sheet), as asked; the head,
ears and whiskers follow the mock-up.

Analysis (rows and characters on that grid; the axis between characters
17 and 18, mirror c <-> 34 - c):
- ears rows 0-6: tall, pointed, salmon inside with a darker lower part;
  head rows 4-15, 31 characters wide, rounded chin; whiskers: a short bar
  at row 12 and a dot at row 14 on each side.
- eyes rows 11-12, characters 7-14 / 20-27: an orange band over a yellow
  band, the dark pupil (characters 11-12 / 22-23) through both.
- collar and tie knot row 16, puffed cream sleeves rows 16-19, dark mitts
  rows 20-22, brown vest characters 11-23 rows 16-22 with a pocket on the
  right, the purple tie a drop rows 17-20; legs and feet rows 23-25, the
  toes out.
- fur one even tone like the reference (the glyphs give its texture), the
  whiskers a tone darker; no outlines.

The cells carry the fur, clothes and eyes in the player's technique (one
colour per character, a backing a shade darker, quiet material glyphs:
fur · ∘, cloth · + ×). The detailed elements are flat vector shapes over the
cells (the asset's `overlay`, drawn by SolidSpriteCanvas): the glasses (two
filled circles with a rim, an arc bridge), the nose (a rounded triangle),
the mouth (a short line into two arcs), the tie's six-armed asterisk (three
bars about one centre) and the three gold buttons.

Size: 26 rows of Mitchy under 2 empty rows (TOP_PAD), 28 rows like the
player, so mitchyScaleFor gives the player's scale and he stands 0.93 of the
player's height on the same baseline. No ground shadow in the sprite
(src/shadows.ts).
"""
import json
import sys

# Mitchy is 0.92 of the player's height: 34 rows of him under 3 empty rows
# (37 rows = the player's height, mitchyScaleFor), 34/37 = 0.92, standing on
# the same baseline as the player wherever he is placed. His head (rows 0-20)
# is 0.62 of him, like the player's head to body (0.63); its outline is a
# curve: the ears taper in at the bottom, the round head bulges out to the
# cheeks and steps in row by row to the chin. Scaled up by 7/6
# from an 18-row head about the centre line (nearest neighbour), the vector
# shapes on the face with it.
TOP_PAD = 3

PALETTE = {
    # fur: grey navy, light -> deep (no black)
    'A': '#57566f', 'B': '#4a4962', 'C': '#3d3c53', 'D': '#323145',
    # ear insides: salmon (the house roof family), darker lower part
    'E': '#f19a6c', 'e': '#d9784e',
    # eyes: orange band, yellow band, pupil
    'z': '#e8912d', 'Y': '#f7c344', 'y': '#7e4320',
    'q': '#ad5a20',  # the orange beside the pupil, inner side: between orange and pupil
    # glasses: glass, rim and bridge
    'G': '#cdd9f0', 'g': '#a8b6da',
    'N': '#e07a5c',  # nose
    # shirt: cream (house wall / player skin family)
    'S': '#fbeedd', 's': '#efdcc4', 't': '#dcc4a4',
    # vest: brown (house wood family), pocket
    'V': '#9a6a3e', 'v': '#86592f', 'u': '#6f4726',
    'O': '#f6c84e',  # gold buttons
    # tie: purple (lilac family), knot, the gold asterisk
    'T': '#7d4cc0', 'U': '#6339a0', 'K': '#5a3394', 'X': '#f6c84e',
}

# one key per CHARACTER (the player's grid: a row is 1, a character 0.6 of
# it); '.' = empty; 34 rows
MAP = [
    '......BBBB......................BBBB......',
    '.....BBEEEBBB................BBBEEEBB.....',
    '.....BEEEEEEBBB............BBBEEEEEEB.....',
    '..BBBEEEEEEEEBBB..........BBBEEEEEEEEBBB..',
    '..BBBEEEEEEEEBBB..........BBBEEEEEEEEBBB..',
    '..BBBEEEEEEEEBBBBBBBBBBBBBBBBEEEEEEEEBBB..',
    '...BBEEEBBEEEBBBBBBBBBBBBBBBBEEEBBEEEBB...',
    '....BeeeBBBBBBBBBBBBBBBBBBBBBBBBBBeeeB....',
    '....BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB....',
    '...BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB...',
    '..BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB..',
    '..BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB..',
    '..BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB..',
    '..BBBBBByyyyyBBBBBBBBBBBBBBBByyyyyBBBBBB..',
    '..BBBBBzzzzzzyyqqBBBBBBBBqqyyzzzzzzBBBBB..',
    'CCCBBBBBYYYYYyyYYBBBBBBBBYYyyYYYYYBBBBBCCC',
    '...BBBBBBBYYYYYYYBBBBBBBBYYYYYYYBBBBBBB...',
    '....BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB....',
    '.....BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.....',
    '...CC..BBBBBBBBBBBBBBBBBBBBBBBBBBBB..CC...',
    '........BBBBBBBBBBBBBBBBBBBBBBBBBB........',
    '..............VCCBBBBBBBBCCv..............',
    '.............SSVVSSTTTUSSvvst.............',
    '...........sSSSVVVTTTTUUvvvSsst...........',
    '.........sSSSSsVVVTTTTUUvvvsSSsst.........',
    '.........sSSSstVVVVTTUUvvvvtsssst.........',
    '...........ssttVVVVVUUvuuuuttst...........',
    '..........AABVVVVVVVVvvuvvuvvBBB..........',
    '..........BABVVVVVVVVvvvvvvvvCBB..........',
    '..........CBCVVVVVVVvvvvvvvvvCCC..........',
    '.............vVvuvVvvuvvVvuvu.............',
    '..............BBBBBB..BBBBBB..............',
    '.............BAAABBC..BAAABBC.............',
    '............CBBBBBCD..CBBBBBCD............',
]
HEAD_ROWS = 21 + TOP_PAD  # ears to chin (the portrait crop), below the padding

# Flat vector shapes over the cells. (x, y): the character cell the shape is
# centred on (+0.5); s: its size in rows ('●' is 0.66 of it across); arc:
# start/end degrees (0 = right, clockwise) of a stroked arc of diameter s,
# line width w; bar: a stroked bar s long, `bar` wide, turned by r.
OVERLAY = [
    # glasses: the bridge first (the lenses cover its ends), then the lenses
    {'x': 20.5, 'y': 17.49, 'ch': '', 'c': 'g', 's': 2.263, 'arc': [212, 328], 'w': 0.233},
    {'x': 17.0, 'y': 17.0, 'ch': '●', 'c': 'g', 's': 4.2},
    {'x': 17.0, 'y': 17.0, 'ch': '●', 'c': 'G', 's': 3.5},
    {'x': 24.0, 'y': 17.0, 'ch': '●', 'c': 'g', 's': 4.2},
    {'x': 24.0, 'y': 17.0, 'ch': '●', 'c': 'G', 's': 3.5},
    # nose: a rounded triangle under the bridge (a circle for the round top,
    # a triangle for the point)
    {'x': 20.5, 'y': 17.992, 'ch': '●', 'c': 'N', 's': 1.517},
    {'x': 20.5, 'y': 18.225, 'ch': '▼', 'c': 'N', 's': 1.517},
    # mouth: a short line from the nose into two small arcs (a "ω")
    {'x': 20.5, 'y': 18.692, 'ch': '', 'c': 'D', 's': 0.408, 'bar': 0.105, 'r': 90},
    {'x': 19.823, 'y': 18.89, 'ch': '', 'c': 'D', 's': 0.817, 'arc': [0, 180], 'w': 0.105},
    {'x': 21.177, 'y': 18.89, 'ch': '', 'c': 'D', 's': 0.817, 'arc': [0, 180], 'w': 0.105},
    # the tie's logo: the coin's six-armed asterisk, three bars about one centre
    {'x': 20.5, 'y': 23.5, 'ch': '', 'c': 'X', 's': 1.7, 'bar': 0.34, 'r': 90},
    {'x': 20.5, 'y': 23.5, 'ch': '', 'c': 'X', 's': 1.7, 'bar': 0.34, 'r': 30},
    {'x': 20.5, 'y': 23.5, 'ch': '', 'c': 'X', 's': 1.7, 'bar': 0.34, 'r': 150},
    # three single gold buttons, left of the tie
    {'x': 17.6, 'y': 25.35, 'ch': '●', 'c': 'O', 's': 1.5},
    {'x': 17.6, 'y': 26.75, 'ch': '●', 'c': 'O', 's': 1.5},
    {'x': 17.6, 'y': 28.35, 'ch': '●', 'c': 'O', 's': 1.5},
]

FUR = set('ABCD')
CLOTH = set('VvuSst')


def h(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = (n ^ (n >> 13)) * 1274126177 & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 0xFFFF


def glyph(k, x, y):
    p = h(x // 2, y, ord(k))  # the same glyph on both characters of a pair, like the player
    if k in FUR:
        return '∘' if (k in 'CD' and p < 0.3) or (k == 'B' and p < 0.12) else '·'
    if k in CLOTH:
        if k in 'Ss':
            return '·'
        return '×' if k == 'u' and p < 0.4 else '+' if p < 0.3 else '·'
    return '·'  # eyes, ears, tie: clean flat cells


def build():
    assert len(MAP) == 34, len(MAP)
    W = max(len(r) for r in MAP)
    used = [x for x in range(W) if any(x < len(r) and r[x] != '.' for r in MAP)]
    x0, x1 = min(used), max(used) + 1
    sprite, colors = [], []
    for y, r in enumerate(MAP):
        r = r.ljust(W, '.')
        srow = ''.join(' ' if r[x] == '.' else glyph(r[x], x, y) for x in range(x0, x1))
        crow = ''.join(' ' if r[x] == '.' else r[x] for x in range(x0, x1))
        sprite.append(srow.rstrip())
        colors.append(crow.rstrip())
    sprite = [''] * TOP_PAD + sprite
    colors = [''] * TOP_PAD + colors
    overlay = [dict(o, x=round(o['x'] - x0, 3), y=round(o['y'] + TOP_PAD, 3)) for o in OVERLAY]
    used_keys = {k for r in MAP for k in r if k != '.'} | {o['c'] for o in OVERLAY}
    return {
        'generated': {
            'source': "the user's in-game mock-up of Mitchy next to the player",
            'transcribedBy': 'claude',
            'note': 'scripts/data/mitchy-glyph.gen.py: Mitchy on the player\'s pixel grid (26 rows), 0.92 of the player\'s height (26 rows + 2 empty on top: the player\'s 28-row grid and scale), no tail; glasses, nose, mouth, the tie\'s asterisk and the buttons as flat vector shapes (overlay). Made his look by world.json mitchyLook.',
        },
        'label': 'Mitchy: glyph shopkeeper',
        'kind': 'cat',
        'interactable': True,
        'headRows': HEAD_ROWS,
        'palette': {k: v for k, v in PALETTE.items() if k in used_keys},
        'sprite': sprite,
        'colors': colors,
        'overlay': overlay,
    }


def pupils_only():
    """The variant with only the pupils left: the lid, the orange and yellow
    bands and the in-between tone become fur."""
    global MAP
    MAP = [''.join('B' if k in 'zYq' or (k == 'y' and y == 13) else k for k in r) if 13 <= y <= 17 else r
           for y, r in enumerate(MAP)]


if __name__ == '__main__':
    variant = '--pupils' in sys.argv
    args = [a for a in sys.argv[1:] if a != '--pupils']
    out = args[0] if args else 'src/data/assets/mitchy-glyph%s.json' % ('-pupils' if variant else '')
    if variant:
        pupils_only()
    asset = build()
    if variant:
        asset['label'] = 'Mitchy: glyph shopkeeper, pupils only'
        asset['generated']['note'] += ' Variant (--pupils): only the pupils of the eyes left, the rest of the eyes fur.'
    with open(out, 'w') as f:
        json.dump(asset, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('%s: %d rows x %d chars' % (out, len(asset['sprite']), max(len(r) for r in asset['sprite'])))
