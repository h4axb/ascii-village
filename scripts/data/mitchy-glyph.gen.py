#!/usr/bin/env python3
"""Mitchy, the shopkeeper cat, redrawn for the glyph art direction.

usage: python3 scripts/data/mitchy-glyph.gen.py [out.json]
       (default: src/data/assets/mitchy-glyph.json)

Reference: assets/refs/mitchy-cat-ref.webp (traced with
.claude/skills/glyph-asset/trace.cjs; the map below is redrawn by hand at the
player's resolution, not copied from the trace).

Two references (re-analysed after the first draft lost the cat's
proportions): image 1, the green glyph preview the user picked, gives the
SHAPE LANGUAGE and proportions; image 2, assets/refs/mitchy-cat-ref.webp,
gives the EARS (tall, pointed, a narrow terracotta strip on the outer side).
Measured on image 1 (H = ear tip to sole = 402 px), in this 28-row grid
(a cell is 1.2 rows wide, centre between columns 11 and 12):
- ears: 5 rows (image 2: tip 0.17 H above the head top), tip 1 cell wide,
  outer edge near vertical, inner edge sloping in; orange rows 1-6.
- head 0.57 H tall with the ears (rows 0-15), 0.66 H wide (16 cells,
  columns 4-19); fluffy cheek tufts and short whiskers at rows 11-13.
- brows slanting down inward (rows 8-9): the serious look.
- eyes rows 10-12, columns 6-9 / 14-17: a dark amber upper lid, amber iris,
  slit pupil on the inner side, highlight.
- glasses small, on the bridge of the nose, overlapping the inner eye
  corners (rows 12-13, columns 9-10 / 13-14, bridge 11-12).
- nose row 14, mouth row 15, collar + tie knot rows 16-17, tie a drop with
  the gold asterisk at row 19; cream sleeves rows 17-20, big dark mitts
  rows 21-23; vest columns 8-15 with three gold buttons and a pocket flap;
  short trousers row 25, feet rows 26-27; a J-shaped tail on the right
  (rows 21-25, tip at columns 19-20).
- kept simple: no outlines, no folds, whiskers one stub per side.

Size: the player's own grid. 28 rows x 24 cells (columns doubled, like
src/data/player.json), so at the player's scale (0.15, see mitchyScaleFor in
src/world.ts) he is 7 game pixels tall, ears included, with about the same
number of pixels as the player. Drawn like the player: one colour per cell,
the backing is that colour a shade darker (PLAYER_SHADE), the glyph a quiet
material texture on top (fur · ∘, cloth · + ×). The strong contrasts are kept
for the eyes, the glasses and the tie's gold emblem. No ground shadow in the
sprite (src/shadows.ts draws it).
"""
import json
import sys

PALETTE = {
    # fur: navy-charcoal, light top left -> shade bottom right
    'A': '#4c5275', 'B': '#3e4364', 'C': '#33374f', 'D': '#2a2d44',
    # ear insides / brows: terracotta (the house roof family)
    'E': '#e8996b', 'e': '#c9774f',
    # eyes: amber iris, warm dark slit, highlight
    'Y': '#f8bf45', 'z': '#b8652e', 'P': '#4a3226', 'H': '#fff6dc',
    # glasses: pale blue-grey frame
    'G': '#e4ecfa', 'L': '#a3afd0',  # glint, rim / bridge
    'N': '#e38a73',  # nose
    'W': '#8a90b0',  # whisker stubs
    # shirt: cream (the house wall / player skin family)
    'S': '#fff1dc', 's': '#efdcc2', 't': '#d8c0a0',
    # vest and trousers: brown (the house wood family)
    'V': '#b27d57', 'v': '#966446', 'u': '#7c5038',
    'O': '#f6c95c',  # gold buttons
    # tie: purple (the lilac flower family), gold asterisk
    'T': '#9b7cc0', 'U': '#7d5ea6', 'K': '#694e92', 'X': '#f6c95c',
}

# one char per cell (doubled on output); drawn as (row, column, keys) runs
# on a 24-column grid, '.' = empty
RUNS = [
    (0, 5, 'A'), (0, 18, 'C'),                      # ear tips
    (1, 4, 'AEB'), (1, 17, 'BeC'),
    (2, 4, 'AEEB'), (2, 16, 'BeeC'),
    (3, 4, 'AEEBB'), (3, 15, 'BBeeC'),
    (4, 4, 'AEeBBB'), (4, 14, 'BBBeeC'),
    (5, 4, 'AEeBAAAAAAAABeeC'),                     # top of the head
    (6, 4, 'AeBAAAAAAABBBBeC'),
    (7, 4, 'ABAAAAABBBBBBBBC'),
    (8, 4, 'ABAAeBBBBBBeBBBC'),                     # brows, lowered inward
    (9, 4, 'ABBBBeBBBBeBBBBC'),
    (10, 4, 'ABzzzBBBBBBzzzBC'),                    # eyes: dark upper lid (almond, outer side up)
    (11, 3, 'ABBYHPYBBBBYPHYBCC'),                  # iris, slit, highlight; cheek tufts
    (12, 2, 'WBBBBYPGLLLGLPYBBCCW'),                # glasses on the nose (glint top left), whiskers
    (13, 3, 'BBBBBBLLBBLLBBBBCC'),
    (14, 4, 'ABBBBBBNNBBBBBCC'),                    # nose
    (15, 5, 'BBBBBBCCBBBBBC'),                      # mouth (a shade only), chin
    (16, 8, 'VVSKKsvv'),                            # collar, tie knot
    (17, 6, 'SSVVSTTsvvst'),
    (18, 6, 'SsVVTTTUvvst'),
    (19, 6, 'SsVVTXXUvvst'),                        # the gold asterisk
    (20, 6, 'stVVOUUvvvtt'),
    (21, 6, 'ABVVVVvuuvBC'), (21, 19, 'BC'),        # mitts, pocket flap; tail tip
    (22, 6, 'BBVVOVvvvvCC'), (22, 19, 'ABC'),
    (23, 6, 'CCVVVVvvvvCD'), (23, 19, 'BCC'),
    (24, 8, 'VVOuuvvv'), (24, 18, 'BCC'),           # vest hem
    (25, 8, 'vvv'), (25, 13, 'uuu'), (25, 16, 'ABBCC'),  # trousers, tail
    (26, 8, 'BBC'), (26, 13, 'BCC'),                # feet
    (27, 8, 'CCD'), (27, 13, 'CDD'),
]
MAP = [['.'] * 24 for _ in range(28)]
for _r, _c, _keys in RUNS:
    for _i, _k in enumerate(_keys):
        assert MAP[_r][_c + _i] == '.', (_r, _c + _i)
        MAP[_r][_c + _i] = _k
MAP = [''.join(r) for r in MAP]
HEAD_ROWS = 16  # rows 0-15: ears to chin (the portrait crop)

FUR = set('ABCD')
CLOTH = set('VvuSst')


def h(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = (n ^ (n >> 13)) * 1274126177 & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 0xFFFF


def glyph(k, x, y):
    p = h(x, y, ord(k))
    if k == 'X':
        return '*'  # the tie's asterisk
    if k == 'W':
        return '—'
    if k in FUR:
        # quiet fur: mostly dots, a few rings on the darker tones
        return '∘' if (k in 'CD' and p < 0.3) or (k == 'B' and p < 0.12) else '·'
    if k in CLOTH:
        if k in 'Ss':
            return '·'
        return '×' if k == 'u' and p < 0.4 else '+' if p < 0.3 else '·'
    return '·'  # eyes, glasses, ears, tie, buttons: clean flat cells


def build():
    W = max(len(r) for r in MAP)
    assert len(MAP) == 28, len(MAP)
    for i, r in enumerate(MAP):
        assert len(r) == W, (i, len(r))
    # crop the empty columns on both sides
    used = [x for x in range(W) if any(r[x] != '.' for r in MAP)]
    x0, x1 = min(used), max(used) + 1
    sprite, colors = [], []
    for y, r in enumerate(MAP):
        srow, crow = [], []
        for x in range(x0, x1):
            k = r[x]
            if k == '.':
                srow.append('  '), crow.append('  ')
            else:
                g = glyph(k, x, y)
                srow.append(g * 2), crow.append(k * 2)
        sprite.append(''.join(srow).rstrip())
        colors.append(''.join(crow).rstrip())
    used_keys = {k for r in MAP for k in r if k != '.'}
    return {
        'generated': {
            'source': 'assets/refs/mitchy-cat-ref.webp',
            'transcribedBy': 'claude',
            'note': 'scripts/data/mitchy-glyph.gen.py: Mitchy in the glyph art direction, drawn on the player\'s grid (28 rows, columns doubled like player.json), 7 game pixels tall at the player\'s scale. Made his look by world.json mitchyLook.',
        },
        'label': 'Mitchy: glyph shopkeeper',
        'kind': 'cat',
        'interactable': True,
        'headRows': HEAD_ROWS,
        'palette': {k: v for k, v in PALETTE.items() if k in used_keys},
        'sprite': sprite,
        'colors': colors,
    }


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'src/data/assets/mitchy-glyph.json'
    asset = build()
    with open(out, 'w') as f:
        json.dump(asset, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('%s: %d rows x %d cells' % (out, len(asset['sprite']), max(len(r) for r in asset['sprite']) // 2))
