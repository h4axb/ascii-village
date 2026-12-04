#!/usr/bin/env python3
"""Generate the shop's glyph-asset spec (scripts/data/shop-glyph.spec.json).

Analyse (glyph-asset, Schritt 2): Mitchy's shop, redrawn in the unified
glyph design (bush, fence, palm): flat game pixels with a light glyph
texture, no dark outline, shade = a darker tone of the same material.
- Size: like the house (density "Haus", 0.36). Footprint kept from the old
  shop: 48 x 39 game pixels = 12 x 11.7 tiles, base row unchanged.
- Form (chibi): an oversized rounded terracotta roof with a gold "SHOP"
  board, a pink/cream striped awning with a scalloped edge, a short cream
  wall with two big shop windows, flower boxes and a round-topped door in
  the middle, a crate of fruit and a potted bush on the deck in front.
- Colours from the references only: roof/timber = house, awning = pink
  flower + house wall cream, sign/knob = flower centre gold, glass = water,
  plants = island grass / bush greens, deck = sand / light wood.
- Collision: the building is solid, the deck and steps (rows 33+) walkable,
  like the old shop and the house deck.
usage: python3 scripts/data/shop-glyph.gen.py && python3 .claude/skills/glyph-asset/build.py scripts/data/shop-glyph.spec.json src/data/shop.json
"""
import json, os

W, H = 48, 39
g = [['.'] * W for _ in range(H)]


def put(x, y, k):
    if 0 <= x < W and 0 <= y < H:
        g[y][x] = k


def rect(x0, y0, x1, y1, k):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            put(x, y, k)


# chimney (behind the roof)
rect(35, 0, 40, 0, 'C')
rect(36, 1, 39, 7, 'c')
rect(39, 1, 39, 7, 'C')

# roof: rounded gable, light on the upper left, shingle rows every 3rd line
for y in range(2, 14):
    left = {2: 15, 3: 12, 4: 10, 5: 8, 6: 6, 7: 4, 8: 2}.get(y, 1)
    right = W - 1 - left
    for x in range(left, right + 1):
        k = 'R'
        if (y - 2) % 3 == 2 and (x + (y // 3)) % 4 != 0:
            k = 'Z'  # shingle seam
        elif x < 24 - (y - 2) and y < 9:
            k = 'Y'  # lit
        elif x > right - 3:
            k = 'Z'
        put(x, y, k)
rect(1, 13, 46, 13, 'Z')
rect(1, 14, 46, 14, 'f')  # cream eave trim

# sign board with SHOP
rect(14, 6, 33, 12, 'T')
rect(15, 7, 32, 11, 'S')
FONT = {
    'S': ['###', '#..', '###', '..#', '###'],
    'H': ['#.#', '#.#', '###', '#.#', '#.#'],
    'O': ['###', '#.#', '#.#', '#.#', '###'],
    'P': ['###', '#.#', '###', '#..', '#..'],
}
for i, ch in enumerate('SHOP'):
    for dy, row in enumerate(FONT[ch]):
        for dx, c in enumerate(row):
            if c == '#':
                put(17 + i * 4 + dx, 7 + dy, 'L')

# awning: 4-px stripes, the right column of each in shade, scalloped hem
for x in range(1, 47):
    s = (x - 1) // 4
    pink = s % 2 == 0
    shade = (x - 1) % 4 == 3
    k = ('Q' if shade else 'P') if pink else ('X' if shade else 'W')
    for y in range(15, 19):
        put(x, y, k)
    if (x - 1) % 4 in (1, 2):
        put(x, 19, k)

# wall
rect(4, 20, 43, 31, 'v')
for y in range(21, 26):
    for x in range(6, 20 - (y - 21)):
        put(x, y, 'w')
rect(4, 20, 43, 20, 'u')  # the awning's shadow
rect(4, 20, 5, 31, 'b')
rect(4, 20, 4, 31, 'B')
rect(42, 20, 43, 31, 'b')
rect(4, 31, 43, 31, 'b')


def window(x0):
    rect(x0, 22, x0 + 9, 27, 'B')
    rect(x0 + 1, 23, x0 + 8, 26, 'g')
    rect(x0 + 5, 24, x0 + 8, 26, 'G')
    rect(x0 + 4, 23, x0 + 5, 26, 'B')
    put(x0 + 1, 23, 'h'); put(x0 + 2, 23, 'h'); put(x0 + 1, 24, 'h')
    put(x0 + 6, 23, 'h')
    # flower box
    flowers = 'PmeWmP' * 2
    for i in range(10):
        put(x0 + i, 28, flowers[i] if i % 2 == 0 else 'n')
    rect(x0, 29, x0 + 9, 29, 'K')
    put(x0 + 9, 29, 'J')


window(8)
window(30)

# door: round top, panels, little window, gold knob
rect(21, 21, 26, 21, 'b')
rect(20, 22, 27, 31, 'b')
rect(21, 22, 26, 31, 'o')
rect(22, 23, 25, 24, 'g')
put(22, 23, 'h')
for y in range(26, 31):
    put(22, y, 'O'); put(25, y, 'O')
put(25, 27, 'k')

# foundation
for x in range(3, 45):
    put(x, 32, 't' if x % 5 == 0 else 's')

# deck and steps (walkable)
for y in range(33, 37):
    for x in range(1, 47):
        k = 'F' if y == 33 else ('E' if y == 36 or x % 7 == 0 else 'D')
        put(x, y, k)
rect(19, 37, 28, 37, 'D')
rect(19, 38, 28, 38, 'E')

# crate of fruit on the deck, left
rect(1, 30, 8, 30, 'e')
for x in (2, 5, 7):
    put(x, 30, 'r')
put(3, 29, 'e'); put(4, 29, 'r'); put(6, 29, 'e')
rect(1, 31, 8, 34, 'K')
rect(8, 31, 8, 34, 'J')
rect(1, 32, 8, 32, 'J')

# potted bush on the deck, right
bush = [
    '..nMMn..',
    '.nMMnnN.',
    'nMnnnnNN',
    'nnnnnNNN',
    '.nnnNNN.',
]
for dy, row in enumerate(bush):
    for dx, c in enumerate(row):
        if c != '.':
            put(39 + dx, 26 + dy, c)
rect(40, 31, 45, 34, 'p')
rect(45, 31, 45, 34, 'J')
rect(39, 31, 46, 31, 'J')

# few hexes on purpose: every hex is a bg key plus its glyph tone (62 keys max)
WOOD, WOOD_D, TIMBER, TIMBER_L = '#d9965a', '#b5704c', '#9f6b4c', '#c4955a'
CREAM, GOLD = '#fbf1df', '#f3c76b'
palette = {
    'C': WOOD_D, 'c': WOOD,
    'Y': '#f0a774', 'R': '#e08a5c', 'Z': '#c67b53', 'f': CREAM,
    'T': '#d9a24f', 'S': GOLD, 'L': TIMBER,
    'P': '#f09ab5', 'Q': '#d98aa3', 'W': CREAM, 'X': '#efddc8',
    'w': CREAM, 'v': '#efddc8', 'u': '#dcc3a0',
    'b': TIMBER, 'B': TIMBER_L,
    'g': '#8fd7d8', 'G': '#58b9c8', 'h': '#e6f3e8',
    'o': '#c98a5e', 'O': WOOD_D, 'k': GOLD,
    'm': '#f0a774', 'n': '#7fae4e', 'M': '#a9cf72', 'N': '#6a9448', 'e': GOLD, 'r': '#ee7f6a',
    'K': WOOD, 'J': WOOD_D, 'p': WOOD,
    's': '#c9a576', 't': TIMBER_L,
    'D': '#e6c99c', 'E': '#c9a576', 'F': '#f1dfc0',
}
dots = {'ramp': '··∘'}
glyphs = {
    'Y': {'pattern': ['∩·', '·∩']}, 'R': {'pattern': ['∩·', '·∩']}, 'Z': {'char': '='},
    'C': {'char': '='}, 'c': {'pattern': ['=-', '-=']}, 'f': {'char': '-'},
    'T': {'char': '+'}, 'S': {'ramp': '·∘'}, 'L': {'char': '×'},
    'P': {'char': '|'}, 'Q': {'char': '|'}, 'W': {'char': '|'}, 'X': {'char': '|'},
    'w': dots, 'v': dots, 'u': {'char': '·'},
    'b': {'char': '‖'}, 'B': {'char': '|'},
    'g': {'ramp': '·∘'}, 'G': {'ramp': '·∘'}, 'h': {'char': '/'},
    'o': {'char': '|'}, 'O': {'char': '‖'}, 'k': {'char': '+'},
    'm': {'char': '*'}, 'e': {'char': '*'}, 'r': {'char': '*'},
    'n': {'pattern': ['"\'', '\'"']}, 'M': {'char': '"'}, 'N': {'char': "'"},
    'K': {'pattern': ['+-', '-+']}, 'J': {'char': '+'}, 'p': {'pattern': ['=-', '-=']},
    's': {'pattern': ['·:', ':·']}, 't': {'char': ':'},
    'D': {'char': '='}, 'E': {'char': '-'}, 'F': {'char': '='},
}
spec = {
    'slug': 'shop', 'label': 'Shop', 'kind': 'shop', 'group': 'Buildings', 'interactable': True,
    '_analysis': __doc__.split('usage:')[0].strip(),
    'like': 'Haus',
    'palette': palette,
    'pixels': [''.join(r) for r in g],
    'glyphs': glyphs,
    'solidKeys': [k for k in palette if k not in 'DEF'],
}
out = os.path.join(os.path.dirname(__file__), 'shop-glyph.spec.json')
json.dump(spec, open(out, 'w'), ensure_ascii=False, indent=1)
print('\n'.join(spec['pixels']))
