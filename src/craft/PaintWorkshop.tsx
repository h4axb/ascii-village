// The paint workshop (/1b): the player paints a crafted item's glyph cells
// themselves. Fill a cell with the chosen colour (its glyph gets a soft shade
// of it), erase cells, undo; the colours: the item's own, the game's palette,
// or any colour. Opened from the crafting panel after a craft, or from the
// inventory ("Paint"). Returns the edited item; nothing is saved until the
// caller does.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ShopItem } from '../llm';
import { luma, shift } from '../craftlab/s2';
import { GAME_FONT } from '../font';

// the game's harmony colours (as in the Craft Lab)
const GAME_PALETTE = ['#afc765', '#7ea15b', '#c9d77a', '#eac48c', '#58b9c8', '#8fd7d8', '#f9ecda', '#efddc8', '#c67b53', '#eb9263', '#9f6b4c', '#4f7f6e', '#dbeccb', '#f3c76b', '#f09ab5', '#a98bc0', '#ee4e4e', '#ff7164'];
// palette keys: one character each, never ' ' or '.' (ColoredSprite's empty / base colour)
const KEYS = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'].concat(Array.from({ length: 400 }, (_, i) => String.fromCharCode(0x100 + i)));

type Cell = { ch: string; fg: string | null; bg: string | null };
type Look = Pick<ShopItem, 'sprite' | 'colors' | 'bg' | 'palette' | 'color'>;

function toCells(it: Look): Cell[][] {
  const pal = it.palette ?? {};
  const w = Math.max(...it.sprite.map((l) => l.length));
  return it.sprite.map((line, r) =>
    Array.from({ length: w }, (_, c) => {
      const ch = line[c] ?? ' ';
      const fk = it.colors?.[r]?.[c];
      const bk = it.bg?.[r]?.[c];
      const bg = bk && bk !== '.' ? (pal[bk] ?? null) : null;
      const fg = fk && fk !== '.' ? (pal[fk] ?? it.color ?? null) : (it.color ?? null);
      return ch === ' ' && !bg ? { ch: ' ', fg: null, bg: null } : { ch, fg, bg: bg ?? fg };
    }),
  );
}
// the cells back to the item's grids (new palette keys)
export function cellsToLook(cells: Cell[][]): Look {
  const keyOf = new Map<string, string>();
  const palette: Record<string, string> = {};
  const count = new Map<string, number>();
  const k = (hex: string) => {
    let c = keyOf.get(hex);
    if (!c) {
      c = KEYS[keyOf.size] ?? KEYS[KEYS.length - 1];
      keyOf.set(hex, c);
      palette[c] = hex;
    }
    return c;
  };
  const sprite: string[] = [], colors: string[] = [], bg: string[] = [];
  for (const row of cells) {
    let s = '', cr = '', br = '';
    for (const cell of row) {
      s += cell.ch;
      cr += cell.fg ? k(cell.fg) : '.';
      br += cell.bg ? k(cell.bg) : '.';
      if (cell.bg) count.set(cell.bg, (count.get(cell.bg) ?? 0) + 1);
    }
    sprite.push(s);
    colors.push(cr);
    bg.push(br);
  }
  // empty rows and columns at the edges go
  const color = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '#c67b53';
  return { sprite, colors, bg, palette, color };
}

export function PaintWorkshop({
  item,
  title = 'Paint it yourself',
  backLabel = 'Back to the chat',
  saveLabel = 'Save & leave the workshop',
  onBack,
  onSave,
}: {
  item: ShopItem;
  title?: string;
  backLabel?: string;
  saveLabel?: string;
  onBack: (edited: ShopItem, changed: boolean) => void;
  onSave: (edited: ShopItem) => void;
}) {
  const start = useMemo(() => toCells(item), [item]);
  const [cells, setCells] = useState<Cell[][]>(start);
  const [undo, setUndo] = useState<Cell[][][]>([]);
  const [tool, setTool] = useState<'brush' | 'erase'>('brush');
  const own = useMemo(() => [...new Set(start.flat().flatMap((c) => (c.bg ? [c.bg] : [])))].slice(0, 16), [start]);
  const [colour, setColour] = useState(own[0] ?? GAME_PALETTE[0]);
  const painting = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const [cellW, setCellW] = useState(10);
  const rows = cells.length, cols = cells[0]?.length ?? 0;

  // the grid fills the space it has (a cell is 0.6 as wide as tall, like the game's)
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth - 8, h = el.clientHeight - 8;
      setCellW(Math.max(3, Math.min(18, Math.floor(Math.min(w / cols, (h / rows) * 0.6)))));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rows, cols]);
  useEffect(() => {
    const up = () => (painting.current = false);
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  }, []);

  const apply = (r: number, c: number) =>
    setCells((g) => {
      const cur = g[r][c];
      const next: Cell =
        tool === 'erase'
          ? { ch: ' ', fg: null, bg: null }
          : { ch: cur.ch === ' ' ? '·' : cur.ch, bg: colour, fg: luma(colour) > 150 ? shift(colour, -0.16) : shift(colour, 0.22) };
      if (cur.ch === next.ch && cur.bg === next.bg && cur.fg === next.fg) return g;
      const copy = g.slice();
      copy[r] = g[r].slice();
      copy[r][c] = next;
      return copy;
    });
  const down = (r: number, c: number) => {
    painting.current = true;
    setUndo((u) => [...u.slice(-40), cells]);
    apply(r, c);
  };
  const edited = (): ShopItem => ({ ...item, ...cellsToLook(cells) });
  const changed = cells !== start;
  const ch = cellW / 0.6;

  return (
    <div className="pw">
      <div className="pw-head">
        <b>{title}</b>
        <span className="ds-muted">Click or drag over the cells. Nothing is saved until you save.</span>
      </div>
      <div className="pw-canvas" ref={box}>
        <div
          className="pw-grid"
          style={{ gridTemplateColumns: `repeat(${cols}, ${cellW}px)`, gridAutoRows: `${ch}px`, font: `${Math.max(6, ch * 0.8)}px ${GAME_FONT}` }}
          onPointerLeave={() => (painting.current = false)}
        >
          {cells.map((row, r) =>
            row.map((cell, c) => (
              <div
                key={`${r}-${c}`}
                className={'pw-cell' + (cell.bg ? '' : ' empty')}
                style={cell.bg ? { background: cell.bg, color: cell.fg ?? undefined } : undefined}
                onPointerDown={(e) => {
                  e.preventDefault();
                  down(r, c);
                }}
                onPointerEnter={() => painting.current && apply(r, c)}
              >
                {cell.ch !== ' ' ? cell.ch : ''}
              </div>
            )),
          )}
        </div>
      </div>
      <div className="pw-tools">
        <div className="pw-tool-row">
          <button type="button" className={'cw3-chip' + (tool === 'brush' ? ' main' : '')} onClick={() => setTool('brush')}>
            ✎ Paint
          </button>
          <button type="button" className={'cw3-chip' + (tool === 'erase' ? ' main' : '')} onClick={() => setTool('erase')}>
            ⌫ Erase
          </button>
          <button
            type="button"
            className="cw3-chip"
            disabled={!undo.length}
            onClick={() => {
              setCells(undo[undo.length - 1]);
              setUndo((u) => u.slice(0, -1));
            }}
          >
            ↶ Undo
          </button>
          <label className="pw-own" title="any colour">
            <input type="color" value={colour} onChange={(e) => (setColour(e.target.value), setTool('brush'))} />
          </label>
        </div>
        <div className="pw-swatches" role="listbox" aria-label="Colours">
          {[...new Set([...own, ...GAME_PALETTE])].map((hex) => (
            <button
              key={hex}
              type="button"
              className={'pw-swatch' + (hex === colour && tool === 'brush' ? ' sel' : '')}
              style={{ background: hex }}
              aria-label={hex}
              onClick={() => (setColour(hex), setTool('brush'))}
            />
          ))}
        </div>
      </div>
      <div className="pw-foot">
        <button type="button" className="ds-option" onClick={() => onBack(edited(), changed)}>
          {backLabel}
        </button>
        <button type="button" className="ds-option sel" onClick={() => onSave(edited())}>
          {saveLabel}
        </button>
      </div>
    </div>
  );
}
