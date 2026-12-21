// The Collision Mask Editor (world editor, dev only): paint, pixel by pixel,
// where an asset collides, on top of the mask generated from its sprite
// (src/collision.ts). The sprite is never changed. An edit belongs to the
// asset's group, so every copy of it on the map follows it; cells you leave
// alone stay automatic and still follow a redrawn sprite.
//
//   open  (O)  the cell never collides (a terrace, a doorway)
//   solid (S)  the cell always collides
//   auto  (A)  drop the edit: back to what the sprite says
//   pen / rect (R), brush size 1-3; right mouse paints "auto"
// Each stroke is one undo step (Ctrl+Z in the editor).
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Ent } from '../world';
import { autoMask, applyMaskEdit, groupOf, EDIT_AUTO, EDIT_OPEN, EDIT_SOLID, type MaskEdit } from '../collision';
import type { WorldEditor } from './useWorldEditor';

type Tool = typeof EDIT_OPEN | typeof EDIT_SOLID | typeof EDIT_AUTO;
const TOOLS: { id: Tool; label: string; key: string; hint: string }[] = [
  { id: EDIT_OPEN, label: 'open', key: 'o', hint: 'never collides (O)' },
  { id: EDIT_SOLID, label: 'solid', key: 's', hint: 'always collides (S)' },
  { id: EDIT_AUTO, label: 'auto', key: 'a', hint: 'back to the sprite’s own mask (A / right mouse)' },
];
const CH = 0.6; // a character cell is 0.6 as wide as it is tall

// a copy of the edit, w x h, every cell spelled out
function fullEdit(edit: MaskEdit | undefined, w: number, h: number): string[][] {
  const out: string[][] = [];
  for (let y = 0; y < h; y++) {
    const row = edit?.[y] ?? '';
    const r: string[] = [];
    for (let x = 0; x < w; x++) r.push(row[x] === EDIT_OPEN || row[x] === EDIT_SOLID ? row[x] : EDIT_AUTO);
    out.push(r);
  }
  return out;
}

export function MaskEditor({ ed, e }: { ed: WorldEditor; e: Ent }) {
  const group = groupOf(e);
  const edit = ed.doc.collision?.masks?.[group];
  const base = autoMask(e);
  const mask = applyMaskEdit(base, edit);
  const { w, h } = base;
  const members = ed.structEnts.filter((x) => groupOf(x) === group).length;

  const [tool, setTool] = useState<Tool>(EDIT_OPEN);
  const [rect, setRect] = useState(false);
  const [size, setSize] = useState(1);
  const [showArt, setShowArt] = useState(true);
  // fit the sprite into the window, then zoom from there
  const fit = Math.max(4, Math.floor(Math.min((window.innerWidth * 0.82) / (w * CH), (window.innerHeight * 0.62) / h)));
  const [zoom, setZoom] = useState(Math.min(28, fit));
  const cw = zoom * CH;
  const ch = zoom;

  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ tool: Tool; start: { x: number; y: number }; first: boolean } | null>(null);
  const [rectPrev, setRectPrev] = useState<{ x0: number; y0: number; x1: number; y1: number; tool: Tool } | null>(null);

  // the edit's cells as typed, and their counts
  const cells = useMemo(() => fullEdit(edit, w, h), [edit, w, h]);
  const nOpen = cells.reduce((n, r) => n + r.filter((c) => c === EDIT_OPEN).length, 0);
  const nSolid = cells.reduce((n, r) => n + r.filter((c) => c === EDIT_SOLID).length, 0);

  function paint(x0: number, y0: number, x1: number, y1: number, t: Tool, record: boolean) {
    const next = fullEdit(ed.doc.collision?.masks?.[group], w, h);
    let changed = false;
    for (let y = Math.max(0, Math.min(y0, y1)); y <= Math.min(h - 1, Math.max(y0, y1)); y++)
      for (let x = Math.max(0, Math.min(x0, x1)); x <= Math.min(w - 1, Math.max(x0, x1)); x++) {
        // painting "open" on a cell that's free anyway, or "solid" on one
        // that's solid anyway, stores nothing: the cell stays automatic
        const auto = base.bits[y * w + x] === 1;
        const v = (t === EDIT_OPEN && !auto) || (t === EDIT_SOLID && auto) ? EDIT_AUTO : t;
        if (next[y][x] !== v) {
          next[y][x] = v;
          changed = true;
        }
      }
    if (changed) ed.setMaskEdit(group, next.map((r) => r.join('')), record);
  }

  const cellAt = (ev: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: Math.floor((ev.clientX - r.left) / cw), y: Math.floor((ev.clientY - r.top) / ch) };
  };
  const brush = (p: { x: number; y: number }) => {
    const a = Math.floor((size - 1) / 2);
    return { x0: p.x - a, y0: p.y - a, x1: p.x - a + size - 1, y1: p.y - a + size - 1 };
  };

  function down(ev: React.PointerEvent) {
    ev.preventDefault();
    (ev.target as Element).setPointerCapture(ev.pointerId);
    const p = cellAt(ev);
    const t = ev.button === 2 ? EDIT_AUTO : tool;
    drag.current = { tool: t, start: p, first: true };
    if (rect) setRectPrev({ x0: p.x, y0: p.y, x1: p.x, y1: p.y, tool: t });
    else {
      const b = brush(p);
      paint(b.x0, b.y0, b.x1, b.y1, t, true);
      drag.current.first = false;
    }
  }
  function move(ev: React.PointerEvent) {
    const p = cellAt(ev);
    setHover(p);
    const d = drag.current;
    if (!d) return;
    if (rect) setRectPrev({ x0: d.start.x, y0: d.start.y, x1: p.x, y1: p.y, tool: d.tool });
    else {
      const b = brush(p);
      paint(b.x0, b.y0, b.x1, b.y1, d.tool, false); // the same undo step as the stroke's first cell
    }
  }
  function up() {
    const d = drag.current;
    drag.current = null;
    if (d && rect && rectPrev) paint(rectPrev.x0, rectPrev.y0, rectPrev.x1, rectPrev.y1, d.tool, true);
    setRectPrev(null);
  }

  // keys: tools, rect, zoom, close
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if ((ev.target as HTMLElement)?.closest?.('input, textarea, select')) return;
      if (ev.ctrlKey || ev.metaKey) return; // undo / redo / save: the editor's
      const k = ev.key.toLowerCase();
      const t = TOOLS.find((x) => x.key === k);
      if (t) setTool(t.id);
      else if (k === 'r') setRect((v) => !v);
      else if (k === '+' || k === '=') setZoom((z) => Math.min(60, z + 2));
      else if (k === '-') setZoom((z) => Math.max(4, z - 2));
      else if (k === 'escape') ed.setMaskEditFor(null);
      // every other key stays here too: no walking, rotating or deleting behind the window
      ev.stopPropagation();
      if (k !== 'tab') ev.preventDefault();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [ed]);

  // draw: the sprite's cells, the mask in red, the edits marked
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.ceil(w * cw * dpr);
    c.height = Math.ceil(h * ch * dpr);
    c.style.width = `${w * cw}px`;
    c.style.height = `${h * ch}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#101418';
    ctx.fillRect(0, 0, w * cw, h * ch);
    // a light checkerboard: the sprite's empty cells
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if ((x + y) % 2) {
          ctx.fillStyle = '#151a1f';
          ctx.fillRect(x * cw, y * ch, cw, ch);
        }
    const pal = e.palette ?? {};
    const glyphs = zoom >= 10;
    if (showArt) {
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
          const col = (ck && ck !== '.' && pal[ck]) || '#c9c2b0';
          ctx.fillStyle = col;
          if (glyphs) ctx.fillText(g, x * cw + cw / 2, y * ch + ch / 2);
          else if (!bgHex) ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5);
        }
      }
    }
    // the mask as it collides now
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const e1 = cells[y][x];
        if (mask.bits[y * w + x]) {
          ctx.fillStyle = e1 === EDIT_SOLID ? 'rgba(255,60,90,0.5)' : showArt ? 'rgba(235,40,60,0.26)' : 'rgba(235,40,60,0.7)';
          ctx.fillRect(x * cw, y * ch, cw, ch);
        }
        if (e1 === EDIT_OPEN) {
          // opened by hand: cyan, hatched
          ctx.fillStyle = 'rgba(0,200,255,0.22)';
          ctx.fillRect(x * cw, y * ch, cw, ch);
          ctx.strokeStyle = 'rgba(0,220,255,0.85)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x * cw, (y + 1) * ch);
          ctx.lineTo((x + 1) * cw, y * ch);
          ctx.stroke();
        } else if (e1 === EDIT_SOLID) {
          ctx.strokeStyle = 'rgba(255,220,230,0.9)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x * cw + 0.5, y * ch + 0.5, cw - 1, ch - 1);
        }
      }
    // grid lines when the cells are big enough to see them
    if (zoom >= 8) {
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= w; x++) {
        ctx.moveTo(Math.round(x * cw) + 0.5, 0);
        ctx.lineTo(Math.round(x * cw) + 0.5, h * ch);
      }
      for (let y = 0; y <= h; y++) {
        ctx.moveTo(0, y * ch + 0.5);
        ctx.lineTo(w * cw, y * ch + 0.5);
      }
      ctx.stroke();
    }
    // the brush / the rectangle being drawn
    const box = rectPrev ? rectPrev : hover && !drag.current ? brush(hover) : null;
    if (box) {
      const x0 = Math.min(box.x0, box.x1);
      const y0 = Math.min(box.y0, box.y1);
      const bw = Math.abs(box.x1 - box.x0) + 1;
      const bh = Math.abs(box.y1 - box.y0) + 1;
      const t = rectPrev?.tool ?? tool;
      ctx.strokeStyle = t === EDIT_OPEN ? '#00e0ff' : t === EDIT_SOLID ? '#ff5577' : '#ffffff';
      ctx.lineWidth = 2;
      ctx.setLineDash(rectPrev ? [4, 3] : []);
      ctx.strokeRect(x0 * cw + 1, y0 * ch + 1, bw * cw - 2, bh * ch - 2);
      ctx.setLineDash([]);
    }
  }); // every render: cheap enough for sprite-sized grids

  const close = () => ed.setMaskEditFor(null);
  return createPortal(
    <div className="wed-mask-back" onPointerDown={(ev) => ev.target === ev.currentTarget && close()}>
      <div className="wed-panel wed-mask" onContextMenu={(ev) => ev.preventDefault()}>
        <div className="wed-row wed-btns wed-mask-head">
          <b>COLLISION MASK</b>
          <span>
            {group.startsWith('kind:') ? `every ${group.slice(5)}` : group} · {members} on the map · {w}×{h} cells
          </span>
          <span className="wed-grow" />
          <button onClick={close} title="close (Esc)">
            ✕
          </button>
        </div>
        <div className="wed-row wed-btns">
          {TOOLS.map((t) => (
            <button key={t.id} className={tool === t.id ? 'on' : ''} onClick={() => setTool(t.id)} title={t.hint}>
              {t.label}
            </button>
          ))}
          <span className="wed-sep" />
          <button className={!rect ? 'on' : ''} onClick={() => setRect(false)} title="paint cell by cell">
            pen
          </button>
          <button className={rect ? 'on' : ''} onClick={() => setRect(true)} title="drag a rectangle (R)">
            rect
          </button>
          {!rect &&
            [1, 2, 3].map((s) => (
              <button key={s} className={size === s ? 'on' : ''} onClick={() => setSize(s)} title={`brush ${s}×${s}`}>
                {s}
              </button>
            ))}
          <span className="wed-sep" />
          <button onClick={() => setZoom((z) => Math.max(4, z - 2))} title="zoom out (-)">
            −
          </button>
          <span>{zoom}px</span>
          <button onClick={() => setZoom((z) => Math.min(60, z + 2))} title="zoom in (+)">
            +
          </button>
          <label className="wed-check">
            <input type="checkbox" checked={showArt} onChange={(ev) => setShowArt(ev.target.checked)} />
            sprite
          </label>
        </div>
        <div className="wed-mask-scroll">
          <canvas
            ref={canvas}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onPointerLeave={() => !drag.current && setHover(null)}
            style={{ cursor: 'crosshair', display: 'block', touchAction: 'none' }}
          />
        </div>
        <div className="wed-row wed-btns">
          <span>
            <b>{mask.solid}</b> solid cells (automatic {base.solid}) · <b>{nOpen}</b> opened · <b>{nSolid}</b> made solid
            {hover && hover.x >= 0 && hover.y >= 0 && hover.x < w && hover.y < h ? ` · cell ${hover.x},${hover.y}` : ''}
          </span>
          <span className="wed-grow" />
          <button className="wed-danger" onClick={() => ed.setMaskEdit(group, null)} disabled={!edit} title="drop every edit: the mask comes from the sprite again">
            all automatic
          </button>
        </div>
        <div className="wed-hint">
          <b>Red</b> collides. <b>Cyan</b> hatched: opened by hand. Outlined red: made solid by hand. Right mouse paints
          “auto”. The sprite never changes; every copy of this asset uses the mask. Ctrl+Z undoes a stroke; save the
          editor to keep it.
        </div>
      </div>
    </div>,
    document.body,
  );
}
