#!/usr/bin/env python3
"""Build the wooden post-and-rail fence pieces (picket-*.json) by hand.

One glyph per character cell, like the palm and the grass: scale 1, every
cell on its own filled background (per-cell `bg`), warm browns, no dark
outline. Same piece names, kinds and groups as the old white picket fence,
so the editor, the gate logic and the placed pieces keep working.

usage: python3 scripts/build-wood-fence.py <src-assets-dir> <out-dir> [style=1|2|3]
  style 1: cap ∩, post ‖, rail =            (3 rows)
  style 2: like 1 with a gap row between the two rails (4 rows)
  style 3: cap o, post |, rail - with · grain (3 rows)
"""
import json
import os
import sys

SRC, OUT = sys.argv[1], sys.argv[2]
STYLE = sys.argv[3] if len(sys.argv) > 3 else '1'

# cell type -> (glyph per style, fg key, bg key)
PALETTE = {
    'a': '#f7d29b',  # cap highlight
    'b': '#dea264',  # cap body
    'c': '#ebb57a',  # post highlight
    'd': '#c98549',  # post body
    'e': '#d99a5b',  # rail body
    'f': '#b97a43',  # rail shade (warm mid brown, not an outline)
    'g': '#f0c182',  # rail top light
    'h': '#e6ab6c',  # door body
    'i': '#c58a4f',  # door shade
}
GLYPH = {
    '1': {'C': '∩', 'P': '‖', 'R': '=', 'G': '=', 'D': '=', 'B': '/', 'L': 'o'},
    '2': {'C': '∩', 'P': '‖', 'R': '=', 'G': '=', 'D': '=', 'B': '/', 'L': 'o'},
    '3': {'C': 'o', 'P': '|', 'R': '-', 'G': '·', 'D': '-', 'B': '/', 'L': '•'},
}[STYLE]
FG = {'C': 'a', 'P': 'c', 'R': 'f', 'G': 'g', 'D': 'i', 'B': 'i', 'L': 'f'}
BG = {'C': 'b', 'P': 'd', 'R': 'e', 'G': 'e', 'D': 'h', 'B': 'h', 'L': 'h'}

TALL = STYLE == '2'


def rows_for(posts, w, rail=True):
    """Cell-type rows of a straight run `w` wide with posts at `posts`."""
    out = []
    out.append(''.join('C' if x in posts else ' ' for x in range(w)))
    rail_row = ''.join('P' if x in posts else (('G' if x % 2 else 'R') if STYLE == '3' else 'R') if rail else ' ' for x in range(w))
    gap_row = ''.join('P' if x in posts else ' ' for x in range(w))
    out.append(rail_row)
    if TALL:
        out.append(gap_row)
    out.append(rail_row)
    return out


def gate_rows(w, open_=False):
    posts = {0, w - 1}
    rows = rows_for(posts, w, rail=False)
    for y in range(1, len(rows)):
        r = list(rows[y])
        for x in range(1, w - 1):
            if open_:
                r[x] = 'D' if x == 1 else ' '
            else:
                r[x] = 'L' if (x == w - 2 and y == 1) else ('B' if (x == y + 2 or x == w - 3 - y) and y == len(rows) - 1 - (1 if TALL else 0) else 'D')
        rows[y] = ''.join(r)
    return rows


def pack(cells):
    sprite = [''.join(GLYPH[c] if c != ' ' else ' ' for c in r) for r in cells]
    colors = [''.join(FG[c] if c != ' ' else '.' for c in r) for r in cells]
    bg = [''.join(BG[c] if c != ' ' else '.' for c in r) for r in cells]
    solid = [''.join('#' if c != ' ' else ' ' for c in r) for r in cells]
    return sprite, colors, bg, solid


PIECES = {
    'picket-front': rows_for({1, 4, 7}, 8),
    'picket-front-left': rows_for({0, 3, 6}, 9),
    'picket-front-right': rows_for({2, 5, 8}, 9),
    'picket-side-left': rows_for({0, 2}, 3),
    'picket-side-right': rows_for({0, 2}, 3),
    'picket-stick-left': rows_for({0}, 1),
    'picket-stick-right': rows_for({0}, 1),
    'picket-gate': gate_rows(10),
}

os.makedirs(OUT, exist_ok=True)
for name, cells in PIECES.items():
    old = json.load(open(os.path.join(SRC, name + '.json')))
    sprite, colors, bg, solid = pack(cells)
    used = sorted({k for r in colors + bg for k in r if k != '.'})
    new = {
        'generated': 'scripts/build-wood-fence.py: wooden post-and-rail fence, one glyph per cell, per-cell bg, style ' + STYLE,
        'label': old['label'].replace('Picket fence', 'Wooden fence'),
        'kind': old['kind'],
        'group': old['group'],
        'scale': 1,
        'interactable': old['interactable'],
        'palette': {k: PALETTE[k] for k in used},
        'sprite': sprite,
        'colors': colors,
        'bg': bg,
        'solid': solid,
    }
    if name == 'picket-gate':
        o_sprite, o_colors, o_bg, o_solid = pack(gate_rows(10, open_=True))
        o_solid = [''.join('#' if (ch != ' ' and x in (0, 9)) else ' ' for x, ch in enumerate(r)) for r in o_sprite]
        new['open'] = {'sprite': o_sprite, 'colors': o_colors, 'bg': o_bg, 'solid': o_solid}
        new['palette'] = {k: PALETTE[k] for k in sorted(set(used) | {k for r in o_colors + o_bg for k in r if k != '.'})}
    json.dump(new, open(os.path.join(OUT, name + '.json'), 'w'), ensure_ascii=False, indent=1)
    print(name)
    print('\n'.join('  [' + r + ']' for r in sprite))
