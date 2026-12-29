// The paint workshop's preview: the game as it stands behind the panel, where
// the player opened the workshop, with the painted item set down next to them
// at its real size. A still copy of the world's DOM (its canvases copied pixel
// by pixel), shown over the panel's stage. At zoom 1 everything is exactly as
// big as in the game.
//
// It hangs in the game's root, not in the panel: the panel's zoom and its
// typeface must not reach the world's character grid.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { ShopItem } from '../llm';

export interface PaintWorld {
  el: () => HTMLElement | null; // the game's stage (App.tsx)
  // the item standing in the world, near the player; drawn inside .world
  place: (item: ShopItem) => ReactNode;
}

// the panel's middle (where the title stands), in screen pixels from the stage's left edge
export function middleOf(stage: HTMLElement): number {
  const s = stage.getBoundingClientRect(), p = (stage.closest('.pw') ?? stage).getBoundingClientRect();
  return p.left + p.width / 2 - s.left;
}

// mid: middleOf; k: how much the panel is zoomed
type Box = { left: number; top: number; width: number; height: number; mid: number; k: number };

function copyOf(src: HTMLElement): HTMLElement {
  const copy = src.cloneNode(true) as HTMLElement;
  const to = copy.querySelectorAll('canvas');
  src.querySelectorAll('canvas').forEach((c, i) => {
    if (c.width && c.height) to[i].getContext('2d')?.drawImage(c, 0, 0);
  });
  return copy;
}

export function PaintFrame({
  world,
  item,
  stage,
  zoom,
  onZoom,
  onMinZoom,
  children,
}: {
  world: PaintWorld;
  item: ShopItem;
  stage: RefObject<HTMLElement>;
  zoom: number;
  onZoom: (factor: number) => void;
  onMinZoom: (z: number) => void; // the zoom that shows the whole game frame
  children?: ReactNode; // the zoom buttons, over the picture
}) {
  const root = useRef(document.querySelector<HTMLElement>('.app') ?? document.body);
  const layer = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  // the copy's world, and the frame's size
  const [copy, setCopy] = useState<{ world: HTMLElement; w: number; h: number } | null>(null);
  // the point of the frame in the middle of the view
  const [mid, setMid] = useState<{ x: number; y: number } | null>(null);
  const holder = useRef<HTMLDivElement>(null);

  // over the stage, wherever it is
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      setBox({ left: r.left, top: r.top, width: r.width, height: r.height, mid: middleOf(el), k: r.width / (el.offsetWidth || r.width) });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [stage]);

  const ready = !!box;
  useLayoutEffect(() => {
    const src = world.el(), into = holder.current;
    if (!ready || !src || !into) return;
    const r = src.getBoundingClientRect();
    const c = copyOf(src);
    Object.assign(c.style, { width: `${r.width}px`, height: `${r.height}px`, flex: 'none' });
    into.replaceChildren(c);
    const w = c.querySelector<HTMLElement>('.world');
    if (w) setCopy({ world: w, w: r.width, h: r.height });
    return () => {
      // hand the canvases' memory back now, not at the next garbage collection
      c.querySelectorAll('canvas').forEach((x) => (x.width = x.height = 0));
      into.replaceChildren();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // the item in the middle, moved over only as far as the player needs to be seen too
  useLayoutEffect(() => {
    const into = holder.current;
    if (!copy || mid || !into) return;
    const o = into.getBoundingClientRect(), k = o.width / copy.w || 1;
    const it = copy.world.querySelector('.paint-item .ent')?.getBoundingClientRect();
    const me = copy.world.querySelector('.player-sprite')?.getBoundingClientRect();
    if (!it) return setMid({ x: copy.w / 2, y: copy.h / 2 });
    const look = (a0: number, a1: number, b0: number, b1: number, view: number, focus: number) => {
      const lo = Math.min(a0, b0), hi = Math.max(a1, b1);
      const before = focus - 12, after = view - focus - 12; // room on both sides of the middle
      const c = (a0 + a1) / 2;
      return hi - lo > before + after ? c : Math.min(lo + before, Math.max(hi - after, c));
    };
    const at = (b: DOMRect) => [(b.left - o.left) / k, (b.right - o.left) / k, (b.top - o.top) / k, (b.bottom - o.top) / k];
    const i = at(it), m = me ? at(me) : i;
    setMid({ x: look(i[0], i[1], m[0], m[1], box!.width, box!.mid), y: look(i[2], i[3], m[2], m[3], box!.height, box!.height / 2) });
  }, [copy, mid]); // eslint-disable-line react-hooks/exhaustive-deps

  const min = box && copy ? Math.min(1, box.width / copy.w, box.height / copy.h) : 1;
  useEffect(() => onMinZoom(min), [min]); // eslint-disable-line react-hooks/exhaustive-deps

  // the frame's own edge stays outside the view, or the frame in its middle
  const clamp = (v: number, view: number, size: number, focus: number) =>
    view / zoom >= size ? size / 2 + (focus - view / 2) / zoom : Math.min(size - (view - focus) / zoom, Math.max(focus / zoom, v));
  const cx = box && copy && mid ? clamp(mid.x, box.width, copy.w, box.mid) : 0;
  const cy = box && copy && mid ? clamp(mid.y, box.height, copy.h, box.height / 2) : 0;

  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const wheel = useRef(onZoom);
  wheel.current = onZoom;
  useEffect(() => {
    const el = layer.current;
    if (!el) return;
    const h = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      wheel.current(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
    };
    el.addEventListener('wheel', h, { passive: false });
    return () => el.removeEventListener('wheel', h);
  }, [ready]);

  if (!box) return null;
  return createPortal(
    <div
      className="pw-frame"
      ref={layer}
      style={{ left: box.left, top: box.top, width: box.width, height: box.height, opacity: mid ? 1 : 0 }}
      // clicks here are not the world's
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        if (drag.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }}
      onLostPointerCapture={(e) => {
        if (drag.current?.id === e.pointerId) drag.current = null;
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d?.id !== e.pointerId) return;
        setMid({ x: cx - (e.clientX - d.x) / zoom, y: cy - (e.clientY - d.y) / zoom });
        drag.current = { id: d.id, x: e.clientX, y: e.clientY };
      }}
    >
      <div
        className="pw-frame-in"
        role="img"
        aria-label={`${item.name} in the game, at its real size`}
        ref={holder}
        style={copy ? { width: copy.w, height: copy.h, transform: `translate(${box.mid - cx * zoom}px, ${box.height / 2 - cy * zoom}px) scale(${zoom})` } : undefined}
      />
      {copy && createPortal(<div className="paint-item">{world.place(item)}</div>, copy.world)}
      <div style={{ zoom: box.k }}>{children}</div>
    </div>,
    root.current,
  );
}
