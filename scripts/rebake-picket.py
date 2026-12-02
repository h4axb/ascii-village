#!/usr/bin/env python3
# Re-bake the white picket fence assets (src/data/assets/picket-*.json) from
# their fine 0.125-scale grids (8 glyphs per game character, which blur into a
# texture) to the palm tree's density: scale 1, one readable glyph per cell on
# its own filled cell (the canvas draws each cell's backing). Every 8 x 8 block
# of the old grid becomes one cell, so each piece keeps its size in the world.
#
#   python3 scripts/rebake-picket.py <in-dir> <out-dir> [block=8] [style=shape|ramp]
#   block 8 -> scale 1 (the palm's density), block 4 -> scale 0.5
#   style wood: | laths, ^ points, - rails, + crossings; shape: | laths, ^ points, = rails, H posts; ramp: the palm's · ∘ o O 8 B by cover
import json, os, sys
from collections import Counter

K = int(sys.argv[3]) if len(sys.argv) > 3 else 8  # old cells per new cell, both ways
STYLE = sys.argv[4] if len(sys.argv) > 4 else 'shape'
COVER = float(sys.argv[5]) if len(sys.argv) > 5 else 0.34  # a block needs this much drawn to become a cell
RAMP = '·∘oO8B'

def rebake_grid(sprite, colors):
    rows, cols = len(sprite), max(len(l) for l in sprite)
    R, C = (rows + K - 1) // K, (cols + K - 1) // K
    out_s, out_c = [], []
    for br in range(R):
        line_s, line_c = '', ''
        for bc in range(C):
            filled, keys = [], Counter()
            for y in range(br * K, min(rows, br * K + K)):
                for x in range(bc * K, min(cols, bc * K + K)):
                    ch = sprite[y][x] if x < len(sprite[y]) else ' '
                    if ch != ' ':
                        filled.append((x - bc * K, y - br * K))
                        k = colors[y][x] if colors and x < len(colors[y]) else '.'
                        if k != '.': keys[k] += 1
            cover = len(filled) / (K * K)
            if cover < COVER:
                line_s += ' '; line_c += '.'
                continue
            xs = {p[0] for p in filled}; ys = {p[1] for p in filled}
            w, h = len(xs), len(ys)
            top_empty = min(ys) >= K // 4
            rowfull = sum(1 for yy in range(K) if sum(1 for p in filled if p[1] == yy) >= K * 3 // 4)
            if STYLE == 'wood':
                # wood: | laths, ^ their points, - rails, + where a rail crosses a lath
                if top_empty and h <= K * 3 // 4:
                    g = '^'
                elif h <= K // 2 and w >= K * 3 // 4:
                    g = '-'
                elif rowfull >= max(1, K // 4) and h > K // 2:
                    g = '+'
                else:
                    g = '|'
            elif STYLE == 'ramp':
                g = RAMP[min(len(RAMP) - 1, int((cover - COVER) / (1 - COVER) * len(RAMP)))]
            elif w <= K * 5 // 8 and h >= K * 3 // 4:
                g = '^' if top_empty else '|'   # a lath (its point if the top is open)
            elif h <= K // 2 and w >= K * 3 // 4:
                g = '='                          # a rail
            elif cover > 0.8:
                g = 'H'                          # a post / a solid board
            elif top_empty and w >= 4:
                g = 'A'                          # the pointed tops of a pair
            else:
                g = 'o'                          # a knot / a nail / the rest
            line_s += g
            line_c += keys.most_common(1)[0][0] if keys else '.'
        out_s.append(line_s); out_c.append(line_c)
    # (rows are never trimmed: the piece's top-left is its place in the world)
    return out_s, out_c

def rebake_mask(mask):
    rows, cols = len(mask), max(len(l) for l in mask)
    out = []
    for br in range((rows + K - 1) // K):
        line = ''
        for bc in range((cols + K - 1) // K):
            n = sum(1 for y in range(br * K, min(rows, br * K + K)) for x in range(bc * K, min(cols, bc * K + K)) if x < len(mask[y]) and mask[y][x] != ' ')
            line += '#' if n >= K * K * COVER else ' '
        out.append(line)
    return out

def main(src, dst):
    os.makedirs(dst, exist_ok=True)
    for f in sorted(os.listdir(src)):
        if not (f.startswith('picket-') and f.endswith('.json')): continue
        d = json.load(open(os.path.join(src, f)))
        if d.get('scale') != 0.125:
            print('skip', f, '(already re-baked?)'); continue
        rows0 = len(d['sprite'])
        s, c = rebake_grid(d['sprite'], d.get('colors'))
        d['sprite'], d['colors'] = s, c
        if d.get('solid'):
            d['solid'] = rebake_mask(d['solid'])
        if d.get('open'):
            os_, oc = rebake_grid(d['open']['sprite'], d['open'].get('colors'))
            o = {'sprite': os_, 'colors': oc}
            if d['open'].get('solid'):
                o['solid'] = rebake_mask(d['open']['solid'])
            d['open'] = o
        used = set(''.join(d['colors'])) | (set(''.join(d['open']['colors'])) if d.get('open') else set())
        d['palette'] = {k: v for k, v in d['palette'].items() if k in used}
        d['scale'] = 0.125 * K
        g = d.get('generated')
        note = f're-baked ({K} x {K} blocks -> one glyph per cell, style {STYLE}) by scripts/rebake-picket.py'
        if isinstance(g, dict): g['note'] = (g.get('note', '') + ' · ' + note).strip(' ·')
        else: d['generated'] = {'source': g, 'note': note}
        json.dump(d, open(os.path.join(dst, f), 'w'), ensure_ascii=False, indent=None, separators=(',', ':'))
        open(os.path.join(dst, f), 'a').write('\n')
        print(f, f'{rows0}x{max(len(l) for l in d["sprite"])*K} -> {len(s)}x{max(len(l) for l in s)}')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
