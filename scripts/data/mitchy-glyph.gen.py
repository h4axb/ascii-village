#!/usr/bin/env python3
"""Mitchy, the shopkeeper cat, rebuilt from the reference in the glyph art direction.

usage: python3 scripts/data/mitchy-glyph.gen.py [--pupils] [out.json]
       (default: src/data/assets/mitchy-glyph.json; --pupils: the variant
       mitchy-glyph-pupils.json, only the pupils of the eyes left)

Reference: the user's Mitchy sheet ("Mitchy, scale 0.15", a pixel-art cat on
the grass grid). Rebuilt to be the same picture, except (as asked) without
the small slanted strokes below the ears, nose and mouth.

Analysis of the reference:
- its pixel grid is 13.8 px (the two brow squares, the ear steps, the eye
  bands): 31 pixel rows from ear tip to sole, about 22 pixels wide with the
  tail and whiskers.
- form: big pointed ears with a salmon inside (rows 0-9), a broad head with
  cheek fluff and whiskers (to row 17), eyes as a dark lid band, an orange
  band with the dark pupil block and a yellow lower band; small round
  glasses on the nose (vector circles; nose and mouth left out); cream shirt with big sleeves,
  brown vest, purple tie with the gold asterisk logo, three single gold
  buttons, a pocket; dark mitts, dark legs and feet, a thick J-tail.
- light: soft, from the top left; no outlines.

The map below is the reference sampled row by row (one row = one reference
pixel row) and per CHARACTER across (a character is 0.6 of a row wide, so
the square reference pixels keep their shape), then cleaned by hand:
head mirrored to be symmetric, the
tie's asterisk as a gold plus 3 rows tall, the buttons one row apart.
31 rows at the player's height: mitchyScaleFor (src/world.ts) makes him
7 game pixels tall like the player (scale 0.15 x 28/31).

Drawn like the player: one colour per character, the backing a shade darker
(PLAYER_SHADE), a quiet material glyph on top (fur · ∘, cloth · + ×), the
strong contrasts kept for eyes, glasses and the gold logo. No ground shadow
in the sprite (src/shadows.ts draws it).
"""
import json
import sys

PALETTE = {
    # fur: navy-charcoal, light -> deep (no black)
    'A': '#4c4f6e', 'B': '#3f4160', 'C': '#33354f', 'D': '#2a2b42',
    # ear insides: salmon (the house roof family)
    'E': '#f0956c', 'e': '#d9774f',
    # eyes: dark lid / pupil, orange band, yellow band
    'y': '#8a4b22', 'z': '#e98f2c', 'Y': '#f9c13f',
    'q': '#ad5a20',  # the orange beside the pupil, inner side: between orange and pupil
    # glasses: pale blue glass, its rim and the bridge
    'G': '#c8d4ef', 'g': '#98a8d2',
    # shirt: cream (house wall / player skin family)
    'S': '#fbe9d2', 's': '#efd6b8', 't': '#d9bc98',
    # vest: brown (house wood family)
    'V': '#9a5a35', 'v': '#874d2d', 'u': '#6e3d24',
    'O': '#f6c84e',  # gold buttons
    # tie: purple (lilac family), knot, the gold asterisk logo
    'T': '#7a45b5', 'U': '#5f3596', 'K': '#52308a', 'X': '#ffd65a',
}

# one key per CHARACTER (not doubled), '.' = empty; 31 rows
MAP = [
    '.......BBA....................ABB........',
    '.......AEEB..................BEEA........',
    '......ABEEEBB..............BBEEEBA.......',
    '......AEEEEAAAB..........BAAAEEEEA.......',
    '....AAEEEEEEEAABB......BBAAEEEEEEEAA.....',
    '....AAEEEEEEEAAAB......BAAAEEEEEEEAA.....',
    '....AAeeBBBeeAAABBAAAABBAAAeeBBBeeAA.....',
    '....AAeeBBBAAAAAAAAAAAAAAAAAABBBeeAA.....',
    '....BBeeBBAAAAAAAAAAAAAAAAAAAABBeeBB.....',
    '......BBAAAAAeeAAAAAAAAAAeeAAAAABB.......',
    '.....BBBAAAAAAAeAAAAAAAAeAAAAAAABBB......',
    '....BAAAAyyyyAAAAAAAAAAAAAAyyyyAAAAB.....',
    '....BBAAzzzzzyyqqAAAAAAqqyyzzzzzAABB.....',
    'CCCCCBAAAYYYYyyYYAAAAAAYYyyYYYYAAABCCCCC.',
    '.....CAAAAAYYYYYYAAAAAAYYYYYYAAAAAC......',
    '......CBBAAAAAAAAAAAAAAAAAAAAAABBC.......',
    '...CCC.CBBBBBBBBBBBBBBBBBBBBBBBBC.CCC....',
    '.........CCBBBBBBBBBBBBBBBBBBCC..........',
    '.............VCCBBBBBBBBCCv..............',
    '............SSVVSSTTTUSSvvst.............',
    '..........sSSSVVVTTTTUUvvvSsst...........',
    '........sSSSSsVVVTTTTUUvvvsSSsst.........',
    '........sSSSstVVVVTTUUvvvvtsssst.........',
    '........tsssttVVVVVUUvuuuuttsttt.........',
    '........BAABVVVVVVVVvvuvvuvvBBBC...BAAB..',
    '........BBABVVVVVVVVvvvvvvvvCBBC..AAAAA..',
    '.........CBCVVVVVVVvvvvvvvvvCCC..BAABBB..',
    '............vVvuvVvvuvvVvuvuAAAABAAAABB..',
    '.............BBBBBB..BBBBBBCBBAAAAAABB...',
    '............BAAABBC..BAAABBCBBBBBBBC.....',
    '...........CBBBBBCD..CBBBBBCD............',
]
HEAD_ROWS = 18  # rows 0-17: ears to chin (the portrait crop)

# Flat vector shapes over the cells (the asset's `overlay`, like the
# coconuts): the glasses (each lens a filled circle with a slightly darker
# rim, the bridge a stroked arc), the tie's asterisk and the three buttons. (x, y) is the character cell the shape is centred on
# (+0.5), s its size in lines ('●' is 0.66 of it across). Measured on the
# reference: lens centres at characters 17 and 23, row 14.7, 2 rows across.
OVERLAY = [
    # the bridge first, so the lenses cover its ends: a stroked arc (as thick
    # as the rims) from the inner edge of one lens to the other, its top
    # 0.55 rows above the lens centres
    {'x': 19.5, 'y': 14.92, 'ch': '', 'c': 'g', 's': 1.94, 'arc': [212, 328], 'w': 0.2},
    {'x': 16.5, 'y': 14.5, 'ch': '●', 'c': 'g', 's': 3.6},  # left lens: rim
    {'x': 16.5, 'y': 14.5, 'ch': '●', 'c': 'G', 's': 3.0},  #            glass
    {'x': 22.5, 'y': 14.5, 'ch': '●', 'c': 'g', 's': 3.6},  # right lens
    {'x': 22.5, 'y': 14.5, 'ch': '●', 'c': 'G', 's': 3.0},
    # the tie's logo: the coin's six-armed asterisk, three stroked bars
    # (length s, width `bar`, round ends) turned about ONE centre
    {'x': 19.5, 'y': 20.5, 'ch': '', 'c': 'X', 's': 1.7, 'bar': 0.34, 'r': 90},
    {'x': 19.5, 'y': 20.5, 'ch': '', 'c': 'X', 's': 1.7, 'bar': 0.34, 'r': 30},
    {'x': 19.5, 'y': 20.5, 'ch': '', 'c': 'X', 's': 1.7, 'bar': 0.34, 'r': 150},
    # three single gold buttons, left of the tie
    {'x': 16.6, 'y': 22.35, 'ch': '●', 'c': 'O', 's': 1.5},
    {'x': 16.6, 'y': 23.75, 'ch': '●', 'c': 'O', 's': 1.5},
    {'x': 16.6, 'y': 25.35, 'ch': '●', 'c': 'O', 's': 1.5},
]

FUR = set('ABCD')
CLOTH = set('VvuSst')


def h(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = (n ^ (n >> 13)) * 1274126177 & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 0xFFFF


def glyph(k, x, y):
    p = h(x // 2, y, ord(k))  # the same glyph on both characters of a pair, like the player
    if k == 'X':
        return '·'  # the tie's asterisk logo: flat gold pixels, the shape is the sign
    if k in FUR:
        return '∘' if (k in 'CD' and p < 0.3) or (k == 'B' and p < 0.12) else '·'
    if k in CLOTH:
        if k in 'Ss':
            return '·'
        return '×' if k == 'u' and p < 0.4 else '+' if p < 0.3 else '·'
    return '·'  # eyes, glasses, ears, nose, tie, buttons: clean flat cells


def build():
    assert len(MAP) == 31, len(MAP)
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
    overlay = [dict(o, x=o['x'] - x0) for o in OVERLAY]
    used_keys = {k for r in MAP for k in r if k != '.'} | {o['c'] for o in OVERLAY}
    return {
        'generated': {
            'source': "the user's Mitchy reference sheet (scale 0.15)",
            'transcribedBy': 'claude',
            'note': 'scripts/data/mitchy-glyph.gen.py: Mitchy rebuilt from the reference (31 pixel rows, sampled per character so the square pixels keep their shape), without the brows and the strokes below the ears; 7 game pixels tall like the player via mitchyScaleFor. Made his look by world.json mitchyLook.',
        },
        'label': 'Mitchy: glyph shopkeeper',
        'kind': 'cat',
        'interactable': True,
        'headRows': HEAD_ROWS,
        'palette': {k: v for k, v in PALETTE.items() if k in used_keys},
        'sprite': sprite,
        'colors': colors,
        # flat vector shapes over the cells (the glasses)
        'overlay': overlay,
    }


def pupils_only():
    """The variant with only the pupils left: lid, orange and yellow bands
    and the in-between tone become fur (the face's light tone)."""
    global MAP
    rows = []
    for y, r in enumerate(MAP):
        if 10 <= y <= 15:
            r = ''.join('A' if k in 'zYq' or (k == 'y' and y == 11) else k for k in r)
        rows.append(r)
    MAP = rows


if __name__ == '__main__':
    # --pupils: the variant src/data/assets/mitchy-glyph-pupils.json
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
