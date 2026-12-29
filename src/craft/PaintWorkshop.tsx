// The paint workshop (/1b, /1c): the player paints a crafted item's glyph cells
// themselves. Pen, eraser, eyedropper, undo / redo, a grid that can be hidden,
// zoom, and a preview of the item in the game itself (PaintFrame.tsx). The colours:
// the one in use, the item's own, the game's palette. Opened from the crafting
// panel after a craft, or from the inventory ("Paint"). Returns the edited
// item; nothing is saved until the caller does.
//
// Keys: B pen, E eraser, I eyedropper (or Alt + click), G grid, P preview,
// Ctrl+Z / Ctrl+Y (Ctrl+Shift+Z) undo / redo, + / - / 0 zoom (or the wheel, or
// two fingers), Space or the middle button + drag moves the picture, Esc ends
// the preview, then goes back.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode, type CSSProperties } from 'react';
import type { ShopItem } from '../llm';
import { luma, shift } from '../craftlab/s2';
import { CH_EM, GAME_FONT } from '../font';
import { IconCheck, IconEraser, IconEye, IconGrid, IconMinus, IconPen, IconPipette, IconPlus, IconRedo, IconUndo } from '../ui/icons';
import { middleOf, PaintFrame, type PaintWorld } from './PaintFrame';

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
// a picture's colours, the most used first
const coloursIn = (cells: Cell[][]) => {
  const n = new Map<string, number>();
  for (const row of cells) for (const c of row) if (c.bg) n.set(c.bg, (n.get(c.bg) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([hex]) => hex);
};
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

// for the window around it (its back and close buttons)
export interface PaintHandle {
  back: (go?: () => void) => void; // `go`: somewhere else than onBack
  edited: () => ShopItem | null; // null: nothing changed
}

const MAX_CELL = 64; // CSS px: how wide a cell gets when zoomed in all the way
const MIN_ZOOM = 0.5;
const MAX_FRAME_ZOOM = 4;

export const PaintWorkshop = forwardRef<PaintHandle, {
  item: ShopItem;
  title?: string;
  saveLabel?: string;
  // going back keeps the painting (the chat shows it); false: it would be
  // lost, so with changes it takes a second press
  keeps?: boolean;
  world: PaintWorld; // the game behind the panel, for the preview
  // something lies over the panel (the leave question): keys and preview rest
  covered?: boolean;
  onBack: (edited: ShopItem, changed: boolean) => void;
  onSave: (edited: ShopItem) => void;
}>(function PaintWorkshop({
  item,
  title = 'Paint it yourself',
  saveLabel = 'Save & leave',
  keeps = true,
  world,
  covered = false,
  onBack,
  onSave,
}, handle) {
  const start = useMemo(() => toCells(item), [item]);
  const [cells, setCells] = useState<Cell[][]>(start);
  const [past, setPast] = useState<Cell[][][]>([]);
  const [future, setFuture] = useState<Cell[][][]>([]);
  const [tool, setTool] = useState<Tool>('pen');
  const own = useMemo(() => coloursIn(start), [start]);
  const [colour, setColour] = useState(own[0] ?? GAME_PALETTE[0]);
  // the swatches: the colour in use first, then every other one of the item (as
  // it came, plus what was painted in since), then the rest of the game's
  const items = useMemo(() => [...new Set([...own, ...coloursIn(cells)])], [own, cells]);
  const others = items.filter((h) => h !== colour);
  const more = GAME_PALETTE.filter((h) => h !== colour && !items.includes(h));
  const palette = useRef<HTMLDivElement>(null);
  useEffect(() => {
    palette.current?.scrollTo({ top: 0, left: 0 });
  }, [colour]);
  const [grid, setGrid] = useState(false);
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

  // ---- the picture: the canvas covers the stage, the cells lie in it on whole
  // screen pixels; at zoom 1 the whole picture fits ----
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const art = useRef<{ img: HTMLCanvasElement; cells: Cell[][]; key: string } | null>(null);
  // fit: a cell's width at zoom 1, in canvas pixels; px: canvas pixels per CSS
  // pixel; mid: the panel's middle (under the title) in the stage, in canvas pixels
  const [size, setSize] = useState({ w: 0, h: 0, fit: 0, px: 1, mid: 0 });
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      // the panel is zoomed (design-v2.css) and may be scaled to fit (Sheet.tsx)
      const dpr = window.devicePixelRatio || 1;
      const px = (el.getBoundingClientRect().width / w) * dpr;
      const mid = Math.round(middleOf(el) * dpr);
      const wide = 2 * Math.min(mid, w * px - mid);
      const fit = Math.max(1, Math.floor(Math.min((wide * 0.96) / cols, ((h * px * 0.96) / rows) * CH_EM)));
      setSize((s) => (s.w === w && s.h === h && s.fit === fit && s.px === px && s.mid === mid ? s : { w, h, fit, px, mid }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [rows, cols]);

  // the view: its zoom, and the cell in the middle of the stage
  const [view, setView] = useState({ z: 1, c: cols / 2, r: rows / 2 });
  const maxZoom = size.fit ? Math.max(1, (MAX_CELL * size.px) / size.fit) : 1;
  const W = Math.round(size.w * size.px), H = Math.round(size.h * size.px);
  const X = size.mid, Y = H / 2; // where the view's middle is: under the title
  // where the picture lies (canvas px) for a view
  const layout = (v: { z: number; c: number; r: number }) => {
    const cw = Math.max(1, Math.round(size.fit * v.z)), ch = Math.max(1, Math.round(cw / CH_EM));
    const rim = Math.round(20 * size.px); // a little air past the picture's edge
    // centred while it fits on both sides of the middle
    const at = (view: number, focus: number, len: number, mid: number) =>
      len / 2 + rim <= Math.min(focus, view - focus) ? Math.round(focus - len / 2) : Math.round(Math.min(Math.max(rim, focus - len / 2), Math.max(Math.min(view - len - rim, focus - len / 2), focus - mid)));
    return { cw, ch, x: at(W, X, cols * cw, v.c * cw), y: at(H, Y, rows * ch, v.r * ch) };
  };
  const pic = layout(view);
  // zoom by a factor, keeping what's at (mx, my) in its place; then move by (dx, dy). Canvas px
  const moveView = (factor: number, mx = X, my = Y, dx = 0, dy = 0) =>
    setView((v) => {
      if (!size.fit) return v;
      const o = layout(v);
      const z = Math.min(maxZoom, Math.max(MIN_ZOOM, v.z * factor));
      const n = layout({ ...v, z });
      const c = (mx - o.x) / o.cw + (X - mx - dx) / n.cw, r = (my - o.y) / o.ch + (Y - my - dy) / n.ch;
      // kept inside, so dragging back answers at once
      const l = layout({ z, c, r });
      return { z, c: (X - l.x) / l.cw, r: (Y - l.y) / l.ch };
    });
  const [frameZoom, setFrameZoom] = useState(1);
  const [frameMin, setFrameMin] = useState(1);
  const zoomFrame = (f: number) => setFrameZoom((z) => Math.min(MAX_FRAME_ZOOM, Math.max(frameMin, z * f)));
  const zoomBy = (f: number) => (preview ? zoomFrame(f) : moveView(f));
  const zoomReset = () => (preview ? setFrameZoom(1) : setView({ z: 1, c: cols / 2, r: rows / 2 }));
  const zoomNow = preview ? frameZoom : view.z;
  const zoomLow = zoomNow <= (preview ? frameMin : MIN_ZOOM) + 0.001, zoomHigh = zoomNow >= (preview ? MAX_FRAME_ZOOM : maxZoom) - 0.001;

  const swatch = (hex: string) => (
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
  );
  // the zoom buttons: at the upper right corner of the picture's background, just
  // outside it so they cover no cell; zoomed in, in the stage's corner. They move
  // there only once they are let go of: a second press must not hit the picture.
  // The preview has them in its own upper right corner
  const held = useRef(false);
  const [corner, setCorner] = useState(false);
  const letGo = () => {
    held.current = false;
    setCorner(view.z > 1);
  };
  useEffect(() => {
    if (!held.current) setCorner(view.z > 1);
  }, [view.z]);
  const zoomAt = (() => {
    const o = layout({ z: 1, c: cols / 2, r: rows / 2 });
    const right = (o.x + cols * o.cw) / size.px, top = Math.max(0, o.y / size.px);
    const row = size.w - right < 46 && top >= 40;
    if (corner) return { style: { right: 8, top: 8 }, row };
    if (size.w - right >= 46) return { style: { left: right + 8, top } };
    if (row) return { style: { right: Math.max(0, size.w - right), top: top - 38 }, row };
    return { style: { right: 8, top: 8 } };
  })();
  const zoomBar = (at: { style: CSSProperties; row?: boolean }) => (
    <div className={'pw-zoom' + (at.row ? ' row' : '')} style={at.style} role="group"
      aria-label="Zoom"
      onPointerDown={(e) => {
        e.stopPropagation();
        held.current = true;
      }}
      onPointerLeave={(e) => e.pointerType === 'mouse' && letGo()}
    >
      <button type="button" className="pw-round" aria-label="Zoom in" title="Zoom in (+)" disabled={zoomHigh} onClick={() => zoomBy(1.25)}>
        <IconPlus />
      </button>
      <button type="button" className="pw-round" aria-label="Zoom out" title="Zoom out (-)" disabled={zoomLow} onClick={() => zoomBy(0.8)}>
        <IconMinus />
      </button>
      <button type="button" className="pw-percent" title={preview ? 'As big as in the game (0)' : 'The whole picture (0)'} onClick={zoomReset}>
        {Math.round(zoomNow * 100)}%
      </button>
    </div>
  );

  useLayoutEffect(() => {
    const cv = canvas.current;
    if (!cv || !size.fit) return;
    const { cw, ch, x: ox, y: oy } = pic;
    const px = size.px;
    // the cells, kept on a canvas of their own: while the view stays, only
    // changed ones are redrawn
    const key = `${cw}|${ch}|${ox}|${oy}|${W}|${H}`;
    let a = art.current;
    if (!a) a = art.current = { img: document.createElement('canvas'), cells: [], key: '' };
    if (a.key !== key) {
      a.img.width = W; // (clears it)
      a.img.height = H;
      a.cells = [];
      a.key = key;
    }
    const g = a.img.getContext('2d');
    const ctx = cv.getContext('2d');
    if (!g || !ctx) return;
    g.font = `${Math.max(6, ch * 0.8)}px ${GAME_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const c0 = Math.max(0, Math.floor(-ox / cw)), c1 = Math.min(cols, Math.ceil((W - ox) / cw));
    const r0 = Math.max(0, Math.floor(-oy / ch)), r1 = Math.min(rows, Math.ceil((H - oy) / ch));
    for (let r = r0; r < r1; r++) {
      if (a.cells[r] === cells[r]) continue;
      for (let c = c0; c < c1; c++) {
        const cell = cells[r][c];
        if (a.cells[r]?.[c] === cell) continue;
        const x = ox + c * cw, y = oy + r * ch;
        g.clearRect(x, y, cw, ch);
        if (!cell.bg) continue;
        g.fillStyle = cell.bg;
        g.fillRect(x, y, cw, ch);
        if (cell.ch === ' ' || !cell.fg) continue;
        g.save();
        g.beginPath();
        g.rect(x, y, cw, ch);
        g.clip();
        g.fillStyle = cell.fg;
        g.fillText(cell.ch, x + cw / 2, y + ch / 2);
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
    if (hover && tool === 'erase') ctx.clearRect(ox + hover.c * cw, oy + hover.r * ch, cw, ch);
    if (grid && cw / px >= 3) {
      ctx.fillStyle = hover ? 'rgba(138, 106, 36, 0.26)' : 'rgba(138, 106, 36, 0.16)';
      const pw = cols * cw, ph = rows * ch;
      for (let c = 0; c <= cols; c++) ctx.fillRect(ox + Math.min(pw - line, c * cw), oy, line, ph);
      for (let r = 0; r <= rows; r++) ctx.fillRect(ox, oy + Math.min(ph - line, r * ch), pw, line);
    }
    if (hover) {
      const x = ox + hover.c * cw, y = oy + hover.r * ch;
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
  }, [cells, size, view, hover, tool, colour, grid, rows, cols]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- painting ----
  // a pointer's place in canvas px
  const pointOf = (e: { clientX: number; clientY: number }) => {
    const b = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - b.left) * W) / b.width, y: ((e.clientY - b.top) * H) / b.height };
  };
  const cellAt = (e: { clientX: number; clientY: number }): At | null => {
    const p = pointOf(e);
    const c = Math.floor((p.x - pic.x) / pic.cw), r = Math.floor((p.y - pic.y) / pic.ch);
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
    use('pen');
  };
  // taking up a tool is wanting to paint: the preview ends
  const use = (t: Tool) => {
    setTool(t);
    setPreview(false);
  };
  // moving the picture: Space / the middle button, or two fingers (which also zoom)
  const [space, setSpace] = useState(false);
  const pan = useRef<{ id: number; x: number; y: number } | null>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (held.current) letGo();
    e.preventDefault();
    if (e.pointerType === 'touch') {
      fingers.current.set(e.pointerId, pointOf(e));
      if (fingers.current.size > 1) {
        // a second finger: the first one was no stroke
        const s = stroke.current;
        stroke.current = null;
        if (s) show(s.before);
        setHover(null);
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }
    if (stroke.current || pan.current) return;
    if (space || e.button === 1) {
      e.currentTarget.setPointerCapture(e.pointerId);
      pan.current = { id: e.pointerId, ...pointOf(e) };
      setHover(null);
      return;
    }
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
    const p = pointOf(e);
    const f = fingers.current;
    if (f.has(e.pointerId) && f.size > 1) {
      const [a, b] = [...f.values()];
      const was = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
      f.set(e.pointerId, p);
      const [a2, b2] = [...f.values()];
      const mx = (a2.x + b2.x) / 2, my = (a2.y + b2.y) / 2;
      moveView(was.d ? Math.hypot(a2.x - b2.x, a2.y - b2.y) / was.d : 1, was.x, was.y, mx - was.x, my - was.y);
      return;
    }
    if (pan.current) {
      if (pan.current.id !== e.pointerId) return;
      moveView(1, p.x, p.y, p.x - pan.current.x, p.y - pan.current.y);
      pan.current = { id: e.pointerId, ...p };
      return;
    }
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
    fingers.current.delete(e.pointerId);
    if (pan.current?.id === e.pointerId) pan.current = null;
    if (stroke.current?.id === e.pointerId) finish();
    if (e.pointerType === 'touch') setHover(null);
  };
  // the wheel zooms where the mouse is (not passive: the page must not zoom)
  const wheel = useRef<(e: WheelEvent) => void>(() => {});
  wheel.current = (e) => {
    const p = pointOf(e);
    moveView(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), p.x, p.y);
  };
  useEffect(() => {
    const cv = canvas.current;
    const h = (e: WheelEvent) => {
      e.preventDefault();
      wheel.current(e);
    };
    cv?.addEventListener('wheel', h, { passive: false });
    return () => cv?.removeEventListener('wheel', h);
  }, []);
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
  const back = (go?: () => void) => {
    finish();
    if (changed && !keeps && !warned.current) {
      warned.current = true;
      say('Not saved yet. Go back again to drop your changes.');
      return;
    }
    if (go) go();
    else onBack(edited(), changed);
  };
  useImperativeHandle(handle, () => ({ back, edited: () => (finish(), now.current !== start ? edited() : null) }));
  useEffect(() => {
    warned.current = false;
  }, [cells]);
  const empty = !cells.some((row) => row.some(filled));

  // ---- keys (capture phase: none of them reaches the world or the chat) ----
  const keys = useRef<(e: KeyboardEvent) => boolean>(() => false);
  keys.current = (e) => {
    if (covered) return false;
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
    } else if (k === 'b') use('pen');
    else if (k === 'e') use('erase');
    else if (k === 'i') use('pick');
    else if (k === 'g') !e.repeat && setGrid((v) => !v);
    else if (k === 'p') !e.repeat && setPreview((v) => !v);
    else if (k === '+' || k === '=') zoomBy(1.25);
    else if (k === '-') zoomBy(0.8);
    else if (k === '0') zoomReset();
    else if (k === ' ' && !(e.target instanceof HTMLElement && e.target.closest('button, input'))) setSpace(true);
    else return false;
    return true;
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!keys.current(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const up = (e: KeyboardEvent) => e.key === ' ' && setSpace(false);
    const blur = () => setSpace(false);
    window.addEventListener('keydown', h, true);
    window.addEventListener('keyup', up, true);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', h, true);
      window.removeEventListener('keyup', up, true);
      window.removeEventListener('blur', blur);
    };
  }, []);

  const toolBtn = (t: Tool, label: string, icon: ReactNode) => (
    <button type="button" className={'pw-tool' + (tool === t && !preview ? ' sel' : '')} aria-label={label} title={label} aria-pressed={tool === t && !preview} onClick={() => use(t)}>
      {icon}
    </button>
  );
  const previewLabel = preview ? 'Hide preview' : 'Preview';

  return (
    <div className={'pw' + (preview ? ' previewing' : '')}>
      <div className="pw-head">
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
        </div>
        <div className="pw-palette" ref={palette}>
          <div className="pw-swatches" role="listbox" aria-label="Colors">
            {swatch(colour)}
            {others.map(swatch)}
            {more.length > 0 && <span className="pw-more">More</span>}
            {more.map(swatch)}
          </div>
        </div>
      </div>

      <div className="pw-stage" ref={stage}>
        <div className="pw-board" style={{ left: pic.x / size.px, top: pic.y / size.px, width: (cols * pic.cw) / size.px, height: (rows * pic.ch) / size.px }} />
        <canvas
          ref={canvas}
          className="pw-canvas"
          aria-label="The picture: click or drag to paint"
          style={{ cursor: space ? 'grab' : toolCursor(tool, colour) }}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onLostPointerCapture={up}
          onPointerLeave={() => setHover(null)}
        />
        {preview && !covered ? (
          <PaintFrame world={world} item={edited()} stage={stage} zoom={frameZoom} onZoom={zoomFrame} onMinZoom={setFrameMin}>
            {zoomBar({ style: { right: 10, top: 10 } })}
          </PaintFrame>
        ) : (
          zoomBar(zoomAt)
        )}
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
});
