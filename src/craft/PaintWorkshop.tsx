// The paint workshop (/1b, /1c): the player paints a crafted item's glyph cells
// themselves. Pen, eraser, eyedropper, undo / redo, a grid that can be hidden
// and a preview of the item out on the island (PaintScene.tsx). The colours:
// the item's own, the game's palette, or any colour. Opened from the crafting
// panel after a craft, or from the inventory ("Paint"). Returns the edited
// item; nothing is saved until the caller does.
//
// Keys: B pen, E eraser, I eyedropper (or Alt + click), G grid, P preview,
// Ctrl+Z / Ctrl+Y (Ctrl+Shift+Z) undo / redo, Esc ends the preview, then goes back.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import type { ShopItem } from '../llm';
import { luma, shift } from '../craftlab/s2';
import { CH_EM, GAME_FONT } from '../font';
import { IconBack, IconCheck, IconEraser, IconEye, IconGrid, IconPen, IconPipette, IconRedo, IconUndo } from '../ui/icons';
import { PaintScene } from './PaintScene';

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

type Tool = 'pen' | 'erase' | 'pick';
type At = { r: number; c: number };
const EMPTY: Cell = { ch: ' ', fg: null, bg: null };
const HISTORY = 150;
const filled = (cell: Cell) => !!cell.bg;
// a cell in a colour: its own glyph (or a dot) in a soft shade of it
const painted = (cur: Cell, hex: string): Cell =>
  cur.bg === hex ? cur : { ch: cur.ch === ' ' ? '·' : cur.ch, bg: hex, fg: luma(hex) > 150 ? shift(hex, -0.16) : shift(hex, 0.22) };

// the mouse over the picture is the tool itself, the pen with the colour on its tip
const svgCursor = (body: string, x: number, y: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32' stroke-linecap='round' stroke-linejoin='round'>${body}</svg>`)}") ${x} ${y}, crosshair`;
function toolCursor(tool: Tool, colour: string): string {
  if (tool === 'erase')
    return svgCursor(`<path d='M4 21 18 7q2-2 4 0l4 4q2 2 0 4L13 28H9l-5-4q-1-1 0-3Z' fill='#fffdf8' stroke='#4a3a30' stroke-width='1.8'/><path d='m11 14 8 8' stroke='#4a3a30' stroke-width='1.8'/>`, 7, 27);
  if (tool === 'pick')
    return svgCursor(`<path d='M3 29l1.5-6L17 10.5l4.5 4.5L9 27.5Z' fill='#fffdf8' stroke='#4a3a30' stroke-width='1.8'/><path d='m15 8 9 9m-5-6 4-5q3-3 5 0t0 5l-5 4Z' fill='#4a3a30' stroke='#4a3a30' stroke-width='2'/>`, 3, 29);
  return svgCursor(`<path d='M3 29 7 19 22 4q3-2 5 0t0 5L13 25Z' fill='#4a3a30' stroke='#fffdf8' stroke-width='1.2'/><path d='m3 29 4-10 6 6Z' fill='${colour}' stroke='#4a3a30' stroke-width='1'/>`, 3, 29);
}

export function PaintWorkshop({
  item,
  title = 'Paint it yourself',
  backLabel = 'Back to chat',
  saveLabel = 'Save & leave',
  keeps = true,
  onBack,
  onSave,
}: {
  item: ShopItem;
  title?: string;
  backLabel?: string;
  saveLabel?: string;
  // going back keeps the painting (the chat shows it); false: it would be
  // lost, so with changes it takes a second press
  keeps?: boolean;
  onBack: (edited: ShopItem, changed: boolean) => void;
  onSave: (edited: ShopItem) => void;
}) {
  const start = useMemo(() => toCells(item), [item]);
  const [cells, setCells] = useState<Cell[][]>(start);
  const [past, setPast] = useState<Cell[][][]>([]);
  const [future, setFuture] = useState<Cell[][][]>([]);
  const [tool, setTool] = useState<Tool>('pen');
  const own = useMemo(() => {
    const n = new Map<string, number>();
    for (const c of start.flat()) if (c.bg) n.set(c.bg, (n.get(c.bg) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([hex]) => hex).slice(0, 16);
  }, [start]);
  const swatches = useMemo(() => [...new Set([...own, ...GAME_PALETTE])], [own]);
  const [colour, setColour] = useState(own[0] ?? GAME_PALETTE[0]);
  const [grid, setGrid] = useState(true);
  const [preview, setPreview] = useState(false);
  const [hover, setHover] = useState<At | null>(null);
  const [note, setNote] = useState<{ text: string; n: number } | null>(null);
  const rows = cells.length, cols = cells[0]?.length ?? 0;
  const changed = cells !== start;

  // the newest cells for the pointer handlers: several moves can come in
  // between two renders
  const now = useRef(cells);
  const stroke = useRef<{ id: number; before: Cell[][]; last: At | null; erase: boolean } | null>(null);
  const show = (next: Cell[][]) => {
    now.current = next;
    setCells(next);
  };

  // ---- the picture: as big as the stage allows, on whole screen pixels ----
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const art = useRef<{ img: HTMLCanvasElement; cells: Cell[][]; key: string } | null>(null);
  // cw / ch: a cell in canvas pixels; px: canvas pixels per CSS pixel
  const [size, setSize] = useState({ w: 0, h: 0, cw: 0, ch: 0, px: 1 });
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      // the panel is zoomed (design-v2.css) and may be scaled to fit (Sheet.tsx)
      const px = (el.getBoundingClientRect().width / w) * (window.devicePixelRatio || 1);
      const cw = Math.max(1, Math.floor(Math.min((w * px * 0.94) / cols, ((h * px * 0.94) / rows) * CH_EM)));
      const ch = Math.max(1, Math.round(cw / CH_EM));
      setSize((s) => (s.w === w && s.h === h && s.cw === cw && s.px === px ? s : { w, h, cw, ch, px }));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [rows, cols]);
  const boardW = (cols * size.cw) / size.px, boardH = (rows * size.ch) / size.px;

  useLayoutEffect(() => {
    const cv = canvas.current;
    const { cw, ch, px } = size;
    if (!cv || !cw) return;
    const W = cols * cw, H = rows * ch;
    // the cells, kept on a canvas of their own: only changed ones are redrawn
    const key = `${cw}|${ch}|${cols}|${rows}`;
    let a = art.current;
    if (!a || a.key !== key) {
      const img = document.createElement('canvas');
      img.width = W;
      img.height = H;
      a = art.current = { img, cells: [], key };
    }
    const g = a.img.getContext('2d');
    const ctx = cv.getContext('2d');
    if (!g || !ctx) return;
    g.font = `${Math.max(6, ch * 0.8)}px ${GAME_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let r = 0; r < rows; r++) {
      if (a.cells[r] === cells[r]) continue;
      for (let c = 0; c < cols; c++) {
        const cell = cells[r][c];
        if (a.cells[r]?.[c] === cell) continue;
        g.clearRect(c * cw, r * ch, cw, ch);
        if (!cell.bg) continue;
        g.fillStyle = cell.bg;
        g.fillRect(c * cw, r * ch, cw, ch);
        if (cell.ch === ' ' || !cell.fg) continue;
        g.save();
        g.beginPath();
        g.rect(c * cw, r * ch, cw, ch);
        g.clip();
        g.fillStyle = cell.fg;
        g.fillText(cell.ch, (c + 0.5) * cw, (r + 0.5) * ch);
        g.restore();
      }
    }
    a.cells = cells;

    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
    } else ctx.clearRect(0, 0, W, H);
    ctx.drawImage(a.img, 0, 0);
    const line = Math.max(1, Math.round(px));
    if (hover && tool === 'erase') ctx.clearRect(hover.c * cw, hover.r * ch, cw, ch);
    // in the preview the grid only shows while the mouse is on the picture
    if (grid && cw / px >= 3 && (!preview || hover)) {
      ctx.fillStyle = preview ? 'rgba(75, 70, 37, 0.16)' : hover ? 'rgba(138, 106, 36, 0.26)' : 'rgba(138, 106, 36, 0.16)';
      for (let c = 0; c <= cols; c++) ctx.fillRect(Math.min(W - line, c * cw), 0, line, H);
      for (let r = 0; r <= rows; r++) ctx.fillRect(0, Math.min(H - line, r * ch), W, line);
    }
    if (hover) {
      const x = hover.c * cw, y = hover.r * ch;
      if (tool === 'pen') {
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = colour;
        ctx.fillRect(x, y, cw, ch);
        ctx.globalAlpha = 1;
      }
      ctx.lineWidth = line;
      ctx.strokeStyle = '#4a3a30';
      ctx.strokeRect(x + line / 2, y + line / 2, cw - line, ch - line);
      if (cw / px > 5) {
        ctx.strokeStyle = '#fffdf8';
        ctx.strokeRect(x + line * 1.5, y + line * 1.5, cw - line * 3, ch - line * 3);
      }
    }
  }, [cells, size, hover, tool, colour, grid, preview, rows, cols]);

  // ---- painting ----
  const cellAt = (e: { clientX: number; clientY: number }): At | null => {
    const b = canvas.current!.getBoundingClientRect();
    const c = Math.floor(((e.clientX - b.left) * cols) / b.width);
    const r = Math.floor(((e.clientY - b.top) * rows) / b.height);
    return r >= 0 && c >= 0 && r < rows && c < cols ? { r, c } : null;
  };
  // every cell from a to b, so a fast stroke has no gaps
  const dab = (a: At, b: At, erase: boolean) => {
    const cur = now.current;
    const next = cur.slice();
    const n = Math.max(Math.abs(b.r - a.r), Math.abs(b.c - a.c), 1);
    let any = false;
    for (let i = 0; i <= n; i++) {
      const r = Math.round(a.r + ((b.r - a.r) * i) / n), c = Math.round(a.c + ((b.c - a.c) * i) / n);
      const old = next[r][c];
      const cell = erase ? (filled(old) || old.ch !== ' ' ? EMPTY : old) : painted(old, colour);
      if (cell === old) continue;
      if (next[r] === cur[r]) next[r] = cur[r].slice();
      next[r][c] = cell;
      any = true;
    }
    if (any) show(next);
  };
  const pick = (hex: string) => {
    setColour(hex);
    setTool('pen');
  };
  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (stroke.current) return;
    e.preventDefault();
    const at = cellAt(e);
    setHover(at);
    if (!at) return;
    if (tool === 'pick' || e.altKey) {
      const hex = now.current[at.r][at.c].bg;
      if (hex) pick(hex);
      else say('Nothing painted here yet');
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    stroke.current = { id: e.pointerId, before: now.current, last: at, erase: tool === 'erase' || e.button === 2 };
    dab(at, at, stroke.current.erase);
  };
  const move = (e: RPointerEvent<HTMLCanvasElement>) => {
    const at = cellAt(e);
    setHover((h) => (h && at && h.r === at.r && h.c === at.c ? h : at));
    const s = stroke.current;
    if (!s || s.id !== e.pointerId) return;
    if (at) dab(s.last ?? at, at, s.erase);
    s.last = at;
  };
  const finish = useCallback(() => {
    const s = stroke.current;
    stroke.current = null;
    if (!s || s.before === now.current) return;
    setPast((p) => [...p.slice(1 - HISTORY), s.before]);
    setFuture([]);
  }, []);
  const up = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (stroke.current?.id === e.pointerId) finish();
    if (e.pointerType === 'touch') setHover(null);
  };
  const step = (back: boolean) => {
    if (stroke.current) return;
    const from = back ? past : future;
    if (!from.length) return;
    const cur = now.current;
    (back ? setPast : setFuture)(from.slice(0, -1));
    (back ? setFuture : setPast)((l) => [...l, cur]);
    show(from[from.length - 1]);
  };

  // ---- a short line at the bottom ----
  const say = (text: string) => setNote((o) => ({ text, n: (o?.n ?? 0) + 1 }));
  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 2600);
    return () => window.clearTimeout(t);
  }, [note]);

  // ---- leaving ----
  const edited = (): ShopItem => ({ ...item, ...cellsToLook(now.current) });
  const warned = useRef(false);
  const back = () => {
    finish();
    if (changed && !keeps && !warned.current) {
      warned.current = true;
      say('Not saved yet. Go back again to drop your changes.');
      return;
    }
    onBack(edited(), changed);
  };
  useEffect(() => {
    warned.current = false;
  }, [cells]);
  const empty = !cells.some((row) => row.some(filled));

  // ---- keys (capture phase: none of them reaches the world or the chat) ----
  const keys = useRef<(e: KeyboardEvent) => boolean>(() => false);
  keys.current = (e) => {
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (k !== 'z' && k !== 'y') return false;
      step(k === 'z' && !e.shiftKey);
      return true;
    }
    if (e.altKey) return false;
    if (k === 'escape') {
      if (e.repeat) return true;
      if (preview) setPreview(false);
      else back();
    } else if (k === 'b') setTool('pen');
    else if (k === 'e') setTool('erase');
    else if (k === 'i') setTool('pick');
    else if (k === 'g') !e.repeat && setGrid((v) => !v);
    else if (k === 'p') !e.repeat && setPreview((v) => !v);
    else return false;
    return true;
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!keys.current(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, []);

  const toolBtn = (t: Tool, label: string, icon: ReactNode) => (
    <button type="button" className={'pw-tool' + (tool === t ? ' sel' : '')} aria-label={label} title={label} aria-pressed={tool === t} onClick={() => setTool(t)}>
      {icon}
    </button>
  );
  const previewLabel = preview ? 'Hide preview' : 'Preview';

  return (
    <div className={'pw' + (preview ? ' previewing' : '')}>
      <div className="pw-head">
        <button type="button" className="ds-iconbtn pw-fold" onClick={back} aria-label={backLabel}>
          <IconBack />
          <span className="pw-fold-text" aria-hidden>
            <span>{backLabel}</span>
          </span>
        </button>
        <h2 className="pw-title">{title}</h2>
        <button type="button" className={'ds-iconbtn pw-fold pw-eye' + (preview ? ' on' : '')} onClick={() => setPreview((v) => !v)} aria-label={previewLabel} aria-pressed={preview}>
          <span className="pw-fold-text" aria-hidden>
            <span>{previewLabel}</span>
          </span>
          <IconEye />
        </button>
      </div>

      <div className="pw-side">
        <div className="pw-tools">
          <button type="button" className="pw-tool" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!past.length} onClick={() => step(true)}>
            <IconUndo />
          </button>
          <button type="button" className="pw-tool" aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!future.length} onClick={() => step(false)}>
            <IconRedo />
          </button>
          {toolBtn('pen', 'Pen (B)', <IconPen />)}
          {toolBtn('erase', 'Eraser (E)', <IconEraser />)}
          {toolBtn('pick', 'Eyedropper (I)', <IconPipette />)}
          <button type="button" className={'pw-tool' + (grid ? ' on' : '')} aria-label="Grid (G)" title="Grid (G)" aria-pressed={grid} onClick={() => setGrid((v) => !v)}>
            <IconGrid />
          </button>
        </div>
        <div className="pw-colours-head">
          <h3>Colors</h3>
          {/* any other colour */}
          <label className={'pw-any' + (swatches.includes(colour) ? '' : ' sel')} title="Any color" style={swatches.includes(colour) ? undefined : { background: colour }}>
            <input type="color" value={colour} aria-label="Any color" onChange={(e) => pick(e.target.value)} />
          </label>
        </div>
        <div className="pw-palette">
          <div className="pw-swatches" role="listbox" aria-label="Colors">
            {swatches.map((hex) => (
              <button
                key={hex}
                type="button"
                role="option"
                aria-selected={hex === colour}
                className={'pw-swatch' + (hex === colour ? ' sel' : '')}
                style={{ background: hex }}
                aria-label={hex}
                title={hex}
                onClick={() => pick(hex)}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="pw-stage" ref={stage} style={{ '--pw-x': `${Math.max(0, (size.w - boardW) / 2)}px`, '--pw-y': `${Math.max(0, (size.h - boardH) / 2)}px` } as CSSProperties}>
        <div className="pw-scene" aria-hidden>
          {size.cw > 0 && <PaintScene w={size.w} h={size.h} px={size.px} foot={footOf(cells, size.ch / size.px, size.cw / size.px)} />}
        </div>
        <div className="pw-board" style={{ width: boardW, height: boardH }}>
          <canvas
            ref={canvas}
            className="pw-canvas"
            aria-label="The picture: click or drag to paint"
            style={{ width: boardW, height: boardH, cursor: toolCursor(tool, colour) }}
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onLostPointerCapture={up}
            onPointerLeave={() => setHover(null)}
          />
        </div>
      </div>

      <div className="pw-foot">
        <span className="pw-note" role="status">
          {note?.text}
        </span>
        <button type="button" className="ds-action pw-save" disabled={empty} title={empty ? 'Paint something first.' : undefined} onClick={() => (finish(), onSave(edited()))}>
          <IconCheck />
          {saveLabel}
        </button>
      </div>
    </div>
  );
}

// where the picture stands: its lowest row and how wide it is there, from the
// board's centre / top in CSS px (the preview's shadow lies under it)
function footOf(cells: Cell[][], ch: number, cw: number): { x: number; y: number; w: number } | null {
  let last = cells.length - 1;
  while (last >= 0 && !cells[last].some(filled)) last--;
  if (last < 0) return null;
  let a = Infinity, z = -1;
  for (let r = Math.max(0, last - Math.round(cells.length * 0.12)); r <= last; r++)
    cells[r].forEach((c, i) => {
      if (filled(c)) (a = Math.min(a, i)), (z = Math.max(z, i + 1));
    });
  return { x: ((a + z) / 2 - cells[0].length / 2) * cw, y: (last + 1 - cells.length / 2) * ch, w: (z - a) * cw };
}
