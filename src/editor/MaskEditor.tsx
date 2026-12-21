// The Collision Mask Editor (world editor, dev only): where an object
// collides, pixel by pixel. It opens from the Collision box of the inspector
// (Colliders tab, "mask…") and edits the CUSTOM mask of src/collision.ts —
// a bitmap kept apart from the sprite, which is never touched.
//
// Modes, for this object or for every copy of its asset:
//   Auto    the mask generated from the sprite's pixels
//   Custom  a hand-edited mask (the first time: a copy of the one in force)
//   Off     no collision (the same switch as the Collision box's "off")
// Tools: brush (B) adds collision, eraser (E) removes it, pen (P) or
// rectangle (R), size [ ]. Right mouse does the opposite of the tool.
// View: wheel zooms at the pointer, Space-drag / middle mouse pans, G grid,
// V collision overlay, S sprite. Each stroke is one undo step (Ctrl+Z / Y).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Ent } from '../world';
import {
  autoMask,
  collisionState,
  customFromMask,
  fitCustomMask,
  groupOf,
  maskStatus,
  spriteFingerprint,
  visibleMask,
  type CustomMask,
  type MaskAnchor,
  type MaskMode,
  type PixelMask,
} from '../collision';
import type { MaskTarget, WorldEditor } from './useWorldEditor';

const CH = 0.6; // a character cell is 0.6 as wide as it is tall
const ZMIN = 3;
const ZMAX = 40;
type Tool = 'brush' | 'eraser';
type Shape = 'pen' | 'rect';
type Cell = { x: number; y: number };

// every cell on the straight line between two cells (Bresenham), so a fast
// drag or a tablet stroke never leaves gaps
function line(a: Cell, b: Cell, f: (x: number, y: number) => void) {
  let { x, y } = a;
  const dx = Math.abs(b.x - x);
  const dy = -Math.abs(b.y - y);
  const sx = x < b.x ? 1 : -1;
  const sy = y < b.y ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    f(x, y);
    if (x === b.x && y === b.y) return;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

export function MaskEditor({ ed, e }: { ed: WorldEditor; e: Ent }) {
  const group = groupOf(e);
  const doc = ed.doc.collision;
  const members = ed.structEnts.filter((x) => groupOf(x) === group).length;
  const groupName = group.startsWith('kind:') ? `every ${group.slice(5)}` : group;
  const st = collisionState(e, doc);
  const ownMask = doc?.objectMasks?.[e.id];
  const groupMask = doc?.masks?.[group];

  const [scope, setScope] = useState<'object' | 'group'>(ownMask ? 'object' : 'group');
  const target: MaskTarget = scope === 'object' ? { object: e.id } : { group };
  const scopeMask = scope === 'object' ? ownMask : groupMask;
  const mode: MaskMode = scope === 'object' ? (!st.on ? 'off' : ownMask ? 'custom' : 'auto') : !st.groupOn ? 'off' : groupMask ? 'custom' : 'auto';

  const base = autoMask(e);
  const vis = visibleMask(e);
  const fp = spriteFingerprint(e);
  const { w, h } = base;
  // the mask this scope shows (and a first Custom starts from): its own
  // custom mask, else what it inherits (an object: its asset's), else auto
  const inherited = scope === 'object' && groupMask ? groupMask : undefined;
  const shown: PixelMask = scopeMask ? fitCustomMask(base, scopeMask) : inherited ? fitCustomMask(base, inherited) : base;
  const status = scopeMask ? maskStatus(e, scopeMask) : 'ok';

  const [tool, setTool] = useState<Tool>('eraser');
  const [shape, setShape] = useState<Shape>('pen');
  const [size, setSize] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [showOverlay, setShowOverlay] = useState(true);
  const [showSprite, setShowSprite] = useState(true);
  const fit = Math.max(ZMIN, Math.floor(Math.min((window.innerWidth * 0.8) / (w * CH), (window.innerHeight * 0.58) / h)));
  const [zoom, setZoom] = useState(Math.min(ZMAX, fit));
  const cw = zoom * CH;
  const ch = zoom;

  const canvas = useRef<HTMLCanvasElement | null>(null);
  const scroller = useRef<HTMLDivElement | null>(null);
  const [hover, setHover] = useState<Cell | null>(null);
  const [rectPrev, setRectPrev] = useState<{ a: Cell; b: Cell; add: boolean } | null>(null);
  const [space, setSpace] = useState(false);
  // a stroke in progress: its own copy of the bits, committed once a frame
  const stroke = useRef<{ bits: Uint8Array; add: boolean; last: Cell; recorded: boolean; raf: number } | null>(null);
  const pan = useRef<{ x: number; y: number; sl: number; st: number } | null>(null);
  const [, redraw] = useState(0);

  const cellAt = (cx: number, cy: number): Cell => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: Math.floor((cx - r.left) / cw), y: Math.floor((cy - r.top) / ch) };
  };
  const stamp = (bits: Uint8Array, c: Cell, add: boolean) => {
    const a = Math.floor((size - 1) / 2);
    for (let y = c.y - a; y < c.y - a + size; y++)
      for (let x = c.x - a; x < c.x - a + size; x++) if (x >= 0 && y >= 0 && x < w && y < h) bits[y * w + x] = add ? 1 : 0;
  };
  const asCustom = (bits: Uint8Array): CustomMask => customFromMask({ w, h, bits, solid: 0 }, fp);

  // the first change in Auto turns the scope Custom, starting from what it shows
  function ensureCustom(): boolean {
    if (mode === 'custom') return false;
    ed.setMaskMode(target, 'custom', { groupOn: st.groupOn, init: customFromMask(shown, fp) });
    return true;
  }
  function commitStroke(final: boolean) {
    const s = stroke.current;
    if (!s) return;
    cancelAnimationFrame(s.raf);
    s.raf = 0;
    ed.setCustomMask(target, asCustom(s.bits), !s.recorded);
    s.recorded = true;
    if (final) stroke.current = null;
  }

  function down(ev: React.PointerEvent) {
    ev.preventDefault();
    (ev.target as Element).setPointerCapture(ev.pointerId);
    if (space || ev.button === 1) {
      const sc = scroller.current!;
      pan.current = { x: ev.clientX, y: ev.clientY, sl: sc.scrollLeft, st: sc.scrollTop };
      return;
    }
    if (mode === 'off' || (ev.button !== 0 && ev.button !== 2)) return;
    const add = (tool === 'brush') !== (ev.button === 2);
    const c = cellAt(ev.clientX, ev.clientY);
    if (shape === 'rect') {
      setRectPrev({ a: c, b: c, add });
      return;
    }
    const switched = ensureCustom();
    stroke.current = { bits: shown.bits.slice(), add, last: c, recorded: switched, raf: 0 };
    stamp(stroke.current.bits, c, add);
    commitStroke(false);
  }
  function move(ev: React.PointerEvent) {
    if (pan.current) {
      const sc = scroller.current!;
      sc.scrollLeft = pan.current.sl - (ev.clientX - pan.current.x);
      sc.scrollTop = pan.current.st - (ev.clientY - pan.current.y);
      return;
    }
    const c = cellAt(ev.clientX, ev.clientY);
    setHover(c);
    if (rectPrev) {
      setRectPrev({ ...rectPrev, b: c });
      return;
    }
    const s = stroke.current;
    if (!s) return;
    // every sample since the last event (a tablet sends many), joined by lines
    const samples = (ev.nativeEvent as PointerEvent).getCoalescedEvents?.() ?? [];
    for (const p of samples.length ? samples : [ev.nativeEvent as PointerEvent]) {
      const q = cellAt(p.clientX, p.clientY);
      line(s.last, q, (x, y) => stamp(s.bits, { x, y }, s.add));
      s.last = q;
    }
    redraw((n) => n + 1);
    if (!s.raf) s.raf = requestAnimationFrame(() => commitStroke(false)); // live in the game, once a frame
  }
  function up() {
    pan.current = null;
    if (stroke.current) commitStroke(true);
    if (rectPrev) {
      const switched = ensureCustom();
      const bits = shown.bits.slice();
      const { a, b, add } = rectPrev;
      for (let y = Math.max(0, Math.min(a.y, b.y)); y <= Math.min(h - 1, Math.max(a.y, b.y)); y++)
        for (let x = Math.max(0, Math.min(a.x, b.x)); x <= Math.min(w - 1, Math.max(a.x, b.x)); x++) bits[y * w + x] = add ? 1 : 0;
      ed.setCustomMask(target, asCustom(bits), !switched);
      setRectPrev(null);
    }
  }

  // wheel: zoom about the pointer (the cell under it stays put)
  const anchor = useRef<{ cx: number; cy: number; px: number; py: number } | null>(null);
  useEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    const onWheel = (ev: WheelEvent) => {
      if (!ev.ctrlKey && !ev.altKey && Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return; // sideways: scroll
      ev.preventDefault();
      const r = canvas.current!.getBoundingClientRect();
      const s = sc.getBoundingClientRect();
      setZoom((z) => {
        const nz = Math.max(ZMIN, Math.min(ZMAX, z + (ev.deltaY < 0 ? 1 : -1) * Math.max(1, Math.round(z / 8))));
        anchor.current = { cx: (ev.clientX - r.left) / (z * CH), cy: (ev.clientY - r.top) / z, px: ev.clientX - s.left, py: ev.clientY - s.top };
        return nz;
      });
    };
    sc.addEventListener('wheel', onWheel, { passive: false });
    return () => sc.removeEventListener('wheel', onWheel);
  }, []);
  useLayoutEffect(() => {
    const a = anchor.current;
    const sc = scroller.current;
    if (!a || !sc) return;
    anchor.current = null;
    sc.scrollLeft = a.cx * cw - a.px;
    sc.scrollTop = a.cy * ch - a.py;
  }, [zoom]); // eslint-disable-line react-hooks/exhaustive-deps

  // keys (captured: nothing walks, rotates or deletes behind the window)
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if ((ev.target as HTMLElement)?.closest?.('input, textarea, select')) return;
      if (ev.ctrlKey || ev.metaKey) return; // undo / redo / save: the editor's
      const k = ev.key.toLowerCase();
      if (ev.type === 'keyup') {
        if (k === ' ') setSpace(false);
        ev.stopPropagation();
        return;
      }
      if (k === ' ') setSpace(true);
      else if (k === 'b') setTool('brush');
      else if (k === 'e') setTool('eraser');
      else if (k === 'p') setShape('pen');
      else if (k === 'r') setShape('rect');
      else if (k === 'g') setShowGrid((v) => !v);
      else if (k === 'v') setShowOverlay((v) => !v);
      else if (k === 's') setShowSprite((v) => !v);
      else if (k === '[') setSize((s) => Math.max(1, s - 1));
      else if (k === ']') setSize((s) => Math.min(16, s + 1));
      else if (k === '+' || k === '=') setZoom((z) => Math.min(ZMAX, z + 2));
      else if (k === '-') setZoom((z) => Math.max(ZMIN, z - 2));
      else if (k === 'escape') ed.setMaskEditFor(null);
      ev.stopPropagation();
      if (k !== 'tab') ev.preventDefault();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
    };
  }, [ed]);

  // counts for the status line
  const bits = stroke.current?.bits ?? shown.bits;
  const counts = { solid: 0, walk: 0, edited: 0 };
  for (let i = 0; i < bits.length; i++) {
    if (bits[i]) counts.solid++;
    else if (vis.bits[i]) counts.walk++;
    if (bits[i] !== base.bits[i]) counts.edited++;
  }

  // draw: transparent cells (checkerboard), the sprite, the collision overlay
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const W = w * cw;
    const H = h * ch;
    c.width = Math.ceil(W * dpr);
    c.height = Math.ceil(H * dpr);
    c.style.width = `${W}px`;
    c.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // transparent, outside the sprite: a dark checkerboard
    ctx.fillStyle = '#0d1014';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#161b21';
    for (let y = 0; y < h; y++) for (let x = (y % 2); x < w; x += 2) ctx.fillRect(x * cw, y * ch, cw, ch);
    const pal = e.palette ?? {};
    if (showSprite) {
      ctx.font = `${zoom}px "Courier New", monospace`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      for (let y = 0; y < h; y++) {
        const row = e.sprite[y] ?? '';
        for (let x = 0; x < w; x++) {
          const bk = e.bg?.[y]?.[x];
          const bgHex = bk && bk !== '.' && bk !== ' ' ? pal[bk] : undefined;
          if (bgHex) {
            ctx.fillStyle = bgHex;
            ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5);
          }
          const g = row[x] ?? ' ';
          if (g === ' ') continue;
          const ck = e.colors?.[y]?.[x];
          ctx.fillStyle = (ck && ck !== '.' && pal[ck]) || '#c9c2b0';
          if (zoom >= 9) ctx.fillText(g, x * cw + cw / 2, y * ch + ch / 2);
          else if (!bgHex) ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5);
        }
      }
    }
    if (showOverlay) {
      const a = showSprite ? 0.38 : 0.75;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const X = x * cw;
          const Y = y * ch;
          if (bits[i]) {
            // collides (stronger where nothing is drawn: an invisible wall)
            ctx.fillStyle = vis.bits[i] ? `rgba(235,40,60,${a})` : 'rgba(255,60,200,0.6)';
            ctx.fillRect(X, Y, cw, ch);
          } else if (vis.bits[i]) {
            // drawn, but walkable: green, hatched
            ctx.fillStyle = `rgba(40,220,120,${a * 0.75})`;
            ctx.fillRect(X, Y, cw, ch);
            ctx.strokeStyle = 'rgba(120,255,170,0.8)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(X, Y + ch);
            ctx.lineTo(X + cw, Y);
            ctx.stroke();
          }
          // differs from the automatic mask: outlined
          if (bits[i] !== base.bits[i] && zoom >= 6) {
            ctx.strokeStyle = bits[i] ? 'rgba(255,230,120,0.9)' : 'rgba(180,255,210,0.9)';
            ctx.lineWidth = 1;
            ctx.strokeRect(X + 0.5, Y + 0.5, cw - 1, ch - 1);
          }
        }
    }
    if (showGrid && zoom >= 6) {
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= w; x++) {
        ctx.moveTo(Math.round(x * cw) + 0.5, 0);
        ctx.lineTo(Math.round(x * cw) + 0.5, H);
      }
      for (let y = 0; y <= h; y++) {
        ctx.moveTo(0, y * ch + 0.5);
        ctx.lineTo(W, y * ch + 0.5);
      }
      ctx.stroke();
    }
    // the brush, or the rectangle being drawn
    let box: { x0: number; y0: number; x1: number; y1: number } | null = null;
    let add = tool === 'brush';
    if (rectPrev) {
      box = { x0: Math.min(rectPrev.a.x, rectPrev.b.x), y0: Math.min(rectPrev.a.y, rectPrev.b.y), x1: Math.max(rectPrev.a.x, rectPrev.b.x), y1: Math.max(rectPrev.a.y, rectPrev.b.y) };
      add = rectPrev.add;
    } else if (hover && !space && mode !== 'off') {
      const o = shape === 'pen' ? Math.floor((size - 1) / 2) : 0;
      const s = shape === 'pen' ? size : 1;
      box = { x0: hover.x - o, y0: hover.y - o, x1: hover.x - o + s - 1, y1: hover.y - o + s - 1 };
    }
    if (box) {
      ctx.strokeStyle = add ? '#ff5577' : '#40f090';
      ctx.lineWidth = 2;
      ctx.setLineDash(rectPrev ? [5, 3] : []);
      ctx.strokeRect(box.x0 * cw + 1, box.y0 * ch + 1, (box.x1 - box.x0 + 1) * cw - 2, (box.y1 - box.y0 + 1) * ch - 2);
      ctx.setLineDash([]);
    }
  });

  // a sprite redrawn since the mask was made: decide explicitly
  const resolve = (how: 'keep' | 'regenerate' | MaskAnchor) => {
    if (!scopeMask) return;
    if (how === 'regenerate') ed.setCustomMask(target, customFromMask(base, fp));
    else if (how === 'keep') ed.setCustomMask(target, customFromMask(fitCustomMask(base, scopeMask), fp));
    else ed.setCustomMask(target, { ...scopeMask, anchor: how === 'top-left' ? undefined : how }); // a preview: still to resolve
  };

  const close = () => ed.setMaskEditFor(null);
  const modeBtn = (m: MaskMode, label: string, hint: string) => (
    <button
      className={mode === m ? 'on' : ''}
      title={hint}
      onClick={() => mode !== m && ed.setMaskMode(target, m, { groupOn: st.groupOn, init: customFromMask(shown, fp) })}
    >
      {label}
    </button>
  );
  const inside = hover && hover.x >= 0 && hover.y >= 0 && hover.x < w && hover.y < h;
  return createPortal(
    <div className="wed-mask-back" onPointerDown={(ev) => ev.target === ev.currentTarget && close()}>
      <div className="wed-panel wed-mask" onContextMenu={(ev) => ev.preventDefault()}>
        <div className="wed-row wed-btns wed-mask-head">
          <b>COLLISION MASK</b>
          <span>
            {e.id} · {groupName} · {w}×{h} px
          </span>
          <span className="wed-grow" />
          <button onClick={ed.undo} disabled={!ed.canUndo} title="undo (Ctrl+Z)">
            undo
          </button>
          <button onClick={ed.redo} disabled={!ed.canRedo} title="redo (Ctrl+Y)">
            redo
          </button>
          <button onClick={close} title="close (Esc)">
            ✕
          </button>
        </div>
        <div className="wed-row wed-btns">
          <span>edit</span>
          <button className={scope === 'object' ? 'on' : ''} onClick={() => setScope('object')} title="only this object (its own mask beats its asset's)">
            this object
          </button>
          <button className={scope === 'group' ? 'on' : ''} onClick={() => setScope('group')} title="every copy of this asset">
            all {groupName} ({members})
          </button>
          <span className="wed-sep" />
          <span>mode</span>
          {modeBtn('auto', 'Auto', 'the mask generated from the sprite’s pixels')}
          {modeBtn('custom', 'Custom', 'a hand-edited mask (starts as a copy of the one in force)')}
          {modeBtn('off', 'Off', 'no collision at all')}
          <span className="wed-dim">
            {scope === 'object' && !ownMask && groupMask && mode !== 'off' ? 'uses its asset’s custom mask' : ''}
            {scope === 'group' && ownMask ? 'this object has its own mask' : ''}
          </span>
        </div>
        <div className="wed-row wed-btns">
          <button className={tool === 'brush' ? 'on' : ''} onClick={() => setTool('brush')} title="add collision (B)">
            brush
          </button>
          <button className={tool === 'eraser' ? 'on' : ''} onClick={() => setTool('eraser')} title="remove collision: walkable (E)">
            eraser
          </button>
          <span className="wed-sep" />
          <button className={shape === 'pen' ? 'on' : ''} onClick={() => setShape('pen')} title="paint while dragging (P)">
            pen
          </button>
          <button className={shape === 'rect' ? 'on' : ''} onClick={() => setShape('rect')} title="drag a rectangle (R)">
            rect
          </button>
          <label className="wed-mask-size" title="brush size in sprite pixels ([ / ])">
            <span>size</span>
            <input type="range" min={1} max={16} value={size} disabled={shape === 'rect'} onChange={(ev) => setSize(+ev.target.value)} />
            <span>{size}</span>
          </label>
          <span className="wed-sep" />
          <button onClick={() => setZoom((z) => Math.max(ZMIN, z - 2))} title="zoom out (- / wheel)">
            −
          </button>
          <span>{zoom}px</span>
          <button onClick={() => setZoom((z) => Math.min(ZMAX, z + 2))} title="zoom in (+ / wheel)">
            +
          </button>
          <button onClick={() => setZoom(Math.min(ZMAX, fit))} title="fit the window">
            fit
          </button>
        </div>
        <div className="wed-row wed-btns">
          <label className="wed-check">
            <input type="checkbox" checked={showOverlay} onChange={(ev) => setShowOverlay(ev.target.checked)} />
            collision overlay (V)
          </label>
          <label className="wed-check">
            <input type="checkbox" checked={showGrid} onChange={(ev) => setShowGrid(ev.target.checked)} />
            grid (G)
          </label>
          <label className="wed-check">
            <input type="checkbox" checked={showSprite} onChange={(ev) => setShowSprite(ev.target.checked)} />
            sprite (S)
          </label>
          <span className="wed-grow" />
          <button className="wed-danger" onClick={() => ed.setCustomMask(target, null)} disabled={!scopeMask} title="drop the custom mask: back to the automatic one">
            reset to auto
          </button>
        </div>
        {status !== 'ok' && scopeMask && (
          <div className="wed-status warn wed-mask-warn">
            {status === 'changed' ? (
              <>The sprite was redrawn since this mask was made. The mask is kept exactly as it was.</>
            ) : (
              <>
                The sprite is now {w}×{h} px, the mask {scopeMask.w}×{scopeMask.h}. It is laid on at the{' '}
                {scopeMask.anchor === 'bottom-center' ? 'bottom centre' : 'top left'}; cells it doesn’t reach use the automatic mask.
              </>
            )}{' '}
            {status === 'resized' && (
              <>
                <button className={!scopeMask.anchor ? 'on' : ''} onClick={() => resolve('top-left')}>
                  top left
                </button>{' '}
                <button className={scopeMask.anchor === 'bottom-center' ? 'on' : ''} onClick={() => resolve('bottom-center')}>
                  bottom centre
                </button>{' '}
              </>
            )}
            <button onClick={() => resolve('keep')}>keep {status === 'resized' ? 'as laid on' : 'the mask'}</button>{' '}
            <button onClick={() => resolve('regenerate')}>regenerate from the sprite</button>
          </div>
        )}
        <div
          ref={scroller}
          className="wed-mask-scroll"
          style={{ cursor: pan.current ? 'grabbing' : space ? 'grab' : mode === 'off' ? 'not-allowed' : 'crosshair' }}
        >
          <canvas
            ref={canvas}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onPointerLeave={() => !stroke.current && setHover(null)}
            style={{ display: 'block', touchAction: 'none' }}
          />
        </div>
        <div className="wed-row wed-btns">
          <span>
            <span className="wed-mask-key" style={{ background: 'rgba(235,40,60,0.8)' }} /> collides <b>{counts.solid}</b>
            {' · '}
            <span className="wed-mask-key" style={{ background: 'rgba(40,220,120,0.8)' }} /> drawn but walkable <b>{counts.walk}</b>
            {' · '}
            <span className="wed-mask-key wed-mask-key-empty" /> transparent
            {' · '}
            <b>{counts.edited}</b> differ from auto
            {inside ? ` · px ${hover!.x},${hover!.y}` : ''}
          </span>
        </div>
        <div className="wed-hint">
          {mode === 'off'
            ? 'Collision is off here: choose Auto or Custom to paint.'
            : 'Painting in Auto switches to Custom, starting from the mask in force. Right mouse does the opposite of the tool; wheel zooms, Space-drag or the middle button pans. The sprite is never changed; save the editor to keep the mask.'}
        </div>
      </div>
    </div>,
    document.body,
  );
}
