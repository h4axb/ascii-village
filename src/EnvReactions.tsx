// Plays the environment's answers to the player: watches the feet, starts the
// plants' reactions (envReact.ts) and the running steps' pixels
// (footsteps.ts). It has its own frame loop and touches only what reacts, so
// the game itself doesn't re-render for any of it. Decoration only: it never
// changes how or how fast the player moves, and is off with reduced motion.
import { useEffect, useRef } from 'react';
import { type Ent } from './world';
import { PLAYER_FEET, entMask, maskHitsRect, spriteBounds, visibleMask, type CollisionDoc, type PixelMask, type Rect } from './collision';
import { WORLD_ASPECT } from './font';
import { M_PER_LINE, SHOVE, TEAR_MS, tearsFruit } from './treePhysics';
import { POSE_MS, TOUCH, crownMs, familyOf, poseOf, setEnvFx, type Family, type Pose } from './envReact';
import { PX, PY, bitAt, leafBit, stepBits, underfoot, type Bit } from './footsteps';

interface Props {
  ents: readonly Ent[];
  doc: CollisionDoc | undefined;
  drawn: React.MutableRefObject<{ x: number; y: number } | null>; // the rig, as drawn this frame (ch / lines)
  held: () => [number, number]; // the direction keys held
  off: boolean; // sailing, sitting: the feet touch nothing
  // the walk cycle on screen: its frame, and the shoe standing in it (ch from the rig)
  step: { dir: string | null; frame: number; run: boolean; shoe: number };
  playerZ: number;
  // a bump hard enough to tear a coconut off: the way it went, and how many
  // rows each column of the crown hangs lower at that moment
  onKnock: (tree: Ent, dx: number, drop: number[] | undefined) => void;
}

interface Plant {
  e: Ent;
  f: Family;
  box: Rect; // where it is drawn
  zone: PixelMask | null; // what the feet can touch (null: a trunk, by collision)
}
interface Play {
  t0: number;
  dx: number;
  dy: number;
  at: number;
  key: number; // the pose on show
  pose: Pose | null;
  leaves: boolean;
  v: number; // m/s, trees
  tears: boolean; // a coconut still to come off
}

// a leaf of this plant: one of its lighter greens, so it reads on the grass
function leafColour(palette: Record<string, string> = {}): string {
  const lum = (h: string) => parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11;
  const greens = Object.values(palette).filter((h) => parseInt(h.slice(3, 5), 16) > parseInt(h.slice(1, 3), 16)).sort((a, b) => lum(a) - lum(b));
  return greens[Math.floor(greens.length * 0.7)] ?? '#9cc39c';
}

const POOL = 28;
const TREE_REST_MS = 900; // a tree answers a push at most this often
const M_PER_CH = M_PER_LINE / WORLD_ASPECT;
const WADE = 6; // ch walked inside one plant before it answers again
const NEAR = { x: 0.35, y: 0.25 }; // ch / lines round the shoes that brush a plant too
const SHIN = 0.9; // lines of the player a plant in front of it hides

export function EnvReactions(props: Props) {
  const ref = useRef(props);
  ref.current = props;
  const host = useRef<HTMLDivElement>(null);
  const bits = useRef<Bit[]>([]);
  const movedAt = useRef(0);
  const calm = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const set = () => (calm.current = mq.matches);
    set();
    mq.addEventListener('change', set);
    return () => mq.removeEventListener('change', set);
  }, []);

  // ---- the plants ----
  useEffect(() => {
    let raf = 0;
    let list: Plant[] = [];
    let of: readonly Ent[] | null = null;
    const playing = new Map<string, Play>();
    const inside = new Map<string, { x: number; y: number }>(); // since where it last answered
    const treeAt = new Map<string, number>();
    const shown = new Set<string>();
    let pushed: string | null = null; // the trunk leaned on, until let go
    let last: { x: number; y: number } | null = null;
    let bumps = 0;
    let still = 0;
    let track: { t: number; x: number; y: number }[] = []; // the last quarter second, in metres
    // how fast the feet were going along (hx, hy) just now, m/s
    const speedInto = (hx: number, hy: number) => {
      const n = Math.hypot(hx, hy) || 1;
      let v = 0;
      for (let i = 0; i < track.length; i++)
        for (let j = i + 1; j < track.length; j++) {
          const a = track[i], b = track[j], dt = b.t - a.t;
          if (dt >= 60 && dt <= 120) v = Math.max(v, (((b.x - a.x) * hx + (b.y - a.y) * hy) / n / dt) * 1000);
        }
      return v;
    };

    const plants = (ents: readonly Ent[]) => {
      if (of === ents) return list;
      of = ents;
      list = [];
      for (const e of ents) {
        const f = familyOf(e);
        if (!f || e.rotation) continue;
        let zone: PixelMask | null = null;
        if (f !== 'crown') {
          const m = visibleMask(e);
          const from = Math.floor(m.h * (1 - TOUCH[f]));
          zone = { ...m, bits: m.bits.map((b, i) => (Math.floor(i / m.w) >= from ? b : 0)) };
        }
        list.push({ e, f, box: spriteBounds(e), zone });
      }
      return list;
    };

    const start = (p: Plant, dx: number, dy: number, feet: Rect, now: number, leaves: boolean, v = 0) => {
      const k = p.e.scale ?? 1;
      playing.set(p.e.id, { t0: now, dx, dy, at: ((feet.x0 + feet.x1) / 2 - p.box.x0) / k, key: -1, pose: null, leaves, v, tears: p.f === 'crown' && tearsFruit(v) });
      if (!leaves) return;
      const c = leafColour(p.e.palette);
      const w = p.box.x1 - p.box.x0, h = p.box.y1 - p.box.y0;
      if (p.f === 'crown') bits.current.push(leafBit(p.box.x0 + w * (dx > 0 ? 0.88 : 0.12), p.box.y0 + h * 0.36, dx || 1, c, now + 60, crownMs(v, k), 2.6));
      else {
        // off the ends of the bush, where the player doesn't hide them
        bits.current.push(leafBit(p.box.x0 + w * (dx < 0 ? 0.12 : 0.86), p.box.y0 + h * 0.4, dx < 0 ? -1 : 1, c, now + 80, 360, 1.1));
        if (bumps % 2) bits.current.push(leafBit(p.box.x0 + w * (dx < 0 ? 0.8 : 0.16), p.box.y0 + h * 0.45, dx < 0 ? 0.6 : -0.6, c, now + 120, 320, 0.9));
      }
    };

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const now = performance.now();
      const { ents, doc, drawn, held, off, playerZ } = ref.current;
      const at = drawn.current;
      if (at && !off) {
        const step = last ? { x: at.x - last.x, y: at.y - last.y } : { x: 0, y: 0 };
        const far = Math.hypot(step.x, step.y * WORLD_ASPECT);
        const jumped = far > 6; // a teleport, not a step
        const moving = far > 0.01 && !jumped;
        if (jumped) track = [];
        track = track.filter((q) => now - q.t < 260);
        track.push({ t: now, x: at.x * M_PER_CH, y: at.y * M_PER_LINE });
        if (moving) movedAt.current = now;
        still = moving ? 0 : still + 1;
        const feet: Rect = { x0: at.x + PLAYER_FEET.x0, y0: at.y + PLAYER_FEET.y0, x1: at.x + PLAYER_FEET.x1, y1: at.y + PLAYER_FEET.y1 };
        // everything passed over since the last frame
        const swept: Rect = moving
          ? { x0: Math.min(feet.x0, feet.x0 - step.x), y0: Math.min(feet.y0, feet.y0 - step.y), x1: Math.max(feet.x1, feet.x1 - step.x), y1: Math.max(feet.y1, feet.y1 - step.y) }
          : feet;
        // the way it goes: what really moved, sideways first
        const dx = Math.abs(step.x) > 0.01 && Math.abs(step.x) >= Math.abs(step.y) * 0.5 ? Math.sign(step.x) : 0;
        const dy = Math.abs(step.y) > 0.005 ? Math.sign(step.y) : 0;
        const [hx, hy] = held();
        let leaning: string | null = null;
        for (const p of plants(ents)) {
          const { e, f, box } = p;
          const id = e.id;
          if (calm.current && f !== 'crown') continue; // only what a bump knocks down
          const close = feet.x1 > box.x0 - 2 && feet.x0 < box.x1 + 2 && feet.y1 > box.y0 - 1 && feet.y0 < box.y1 + 1;
          if (!close) {
            inside.delete(id);
            if (shown.has(id) && !playing.has(id)) {
              shown.delete(id);
              setEnvFx(id, { pose: null, front: null });
            }
            continue;
          }
          if (f === 'crown') {
            // pushing: a key held, the feet standing still, the trunk right there
            if ((hx || hy) && still >= 2) {
              const gx = hx * 0.35, gy = hy * 0.21;
              if (maskHitsRect(e, entMask(e, doc), Math.min(feet.x0, feet.x0 + gx), Math.min(feet.y0, feet.y0 + gy), Math.max(feet.x1, feet.x1 + gx), Math.max(feet.y1, feet.y1 + gy))) {
                leaning = id;
                if (pushed !== id && now - (treeAt.get(id) ?? -1e9) > TREE_REST_MS) {
                  treeAt.set(id, now);
                  // the harder the bump, the more it swings; leaning on it is a shove
                  const v = Math.max(SHOVE, speedInto(hx, hy));
                  if (!calm.current) start(p, hx, hy, feet, now, bumps++ % 3 === 0 || tearsFruit(v), v);
                  else if (tearsFruit(v)) ref.current.onKnock(e, hx, undefined);
                }
              }
            }
            continue;
          }
          const hit = maskHitsRect(e, p.zone!, swept.x0 - NEAR.x, swept.y0 - NEAR.y, swept.x1 + NEAR.x, swept.y1 + NEAR.y);
          const was = inside.get(id);
          if (!hit) {
            // a little past its edge before it counts as left
            if (was && !maskHitsRect(e, p.zone!, feet.x0 - 2 * NEAR.x, feet.y0 - 2 * NEAR.y, feet.x1 + 2 * NEAR.x, feet.y1 + 2 * NEAR.y)) inside.delete(id);
          } else if (moving && !playing.has(id) && (!was || Math.hypot(at.x - was.x, (at.y - was.y) * WORLD_ASPECT) > WADE)) {
            inside.set(id, { x: at.x, y: at.y });
            start(p, dx, dy, feet, now, f === 'bush');
            if (f === 'bush') bumps++;
          }
        }
        if (leaning) pushed = leaning;
        else if (!hx && !hy) pushed = null;
        else if (moving) pushed = null;
        last = { x: at.x, y: at.y };
      } else if (at) last = { x: at.x, y: at.y };

      // ---- poses, and the part of a plant in front of the shoes ----
      for (const p of plants(ents)) {
        const id = p.e.id;
        const play = playing.get(id);
        const wading = at && !off && !calm.current && (p.f === 'bush' || p.f === 'tuft');
        if (!play && !wading) continue;
        let pose: Pose | null = null;
        if (play) {
          const ms = now - play.t0;
          const key = Math.floor(ms / POSE_MS);
          if (key !== play.key) {
            play.key = key;
            play.pose = poseOf(p.f, { sprite: p.e.sprite, bg: p.e.bg, dx: play.dx, dy: play.dy, at: play.at, v: play.v, scale: p.e.scale }, ms);
          }
          pose = play.pose;
          if (play.tears && ms >= TEAR_MS) {
            play.tears = false;
            ref.current.onKnock(p.e, play.dx, pose?.drop);
          }
          if (!pose) playing.delete(id);
        }
        let front: number | null = null;
        if (wading) {
          const y = at.y + PLAYER_FEET.y1, x0 = at.x + PLAYER_FEET.x0, x1 = at.x + PLAYER_FEET.x1;
          const { box } = p;
          if (x1 > box.x0 && x0 < box.x1 && y > box.y0 + 0.5 && y < box.y1 - 0.2) {
            const rows = p.e.sprite.length, k = p.e.scale ?? 1;
            const band = p.f === 'bush' ? 2 : 1;
            front = Math.max(0, Math.round((y - SHIN - box.y0) / k / band) * band) / rows;
          }
        }
        if (pose || front !== null) shown.add(id);
        else if (!shown.has(id)) continue;
        else shown.delete(id);
        setEnvFx(id, { pose, front });
      }

      // ---- the pixels ----
      const els = host.current?.children;
      if (els) {
        const live = bits.current.filter((b) => now - b.t0 < b.life).slice(-POOL);
        bits.current = live;
        for (let i = 0; i < els.length; i++) {
          const el = els[i] as HTMLElement;
          const b = live[i];
          const s = b && bitAt(b, now);
          if (!s || !s.a) {
            if (el.style.display !== 'none') el.style.display = 'none';
            continue;
          }
          el.style.display = '';
          el.style.left = `${s.x}ch`;
          el.style.top = `${s.y}em`;
          el.style.width = `${b.w * PX}ch`;
          el.style.height = `${b.h * PY}em`;
          el.style.background = b.c;
          el.style.opacity = String(s.a);
          // all of it behind the player
          el.style.zIndex = String(playerZ - 1);
        }
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      for (const id of shown) setEnvFx(id, { pose: null, front: null });
    };
  }, []);

  // ---- running steps: on the frames where a shoe pushes off ----
  const { dir, frame, run, shoe } = props.step;
  useEffect(() => {
    if (!run || !dir || props.off || calm.current) return;
    // sideways the legs are spread on 0 and 2, up and down one shoe stands on 1 and 3
    const side = dir === 'left' || dir === 'right';
    if (frame % 2 !== (side ? 0 : 1)) return;
    const now = performance.now();
    const at = ref.current.drawn.current;
    if (!at || now - movedAt.current > 60) return; // running on the spot against a wall
    const [dx, dy] = ref.current.held();
    const x = at.x + shoe, y = at.y + PLAYER_FEET.y1;
    const on = underfoot(x, y - 0.1, ref.current.ents);
    if (on) bits.current.push(...stepBits(x, y - PY, dx, dy, on, now));
  }, [dir, frame, run]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={host} aria-hidden="true" className="env-bits">
      {Array.from({ length: POOL }, (_, i) => (
        <i key={i} style={{ display: 'none' }} />
      ))}
    </div>
  );
}
