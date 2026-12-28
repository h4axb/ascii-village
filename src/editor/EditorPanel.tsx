// ---------------------------------------------------------------------------
// The world editor's side panel (dev only). Presentational: every change goes
// through the hook in ./useWorldEditor.ts. See docs/Editor.md for the
// workflow and the keys.
// ---------------------------------------------------------------------------
import { InteractTab } from './InteractTab';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { ColoredSprite } from '../ColoredSprite';
import { MARKER_REGISTRY } from '../sceneMarkers';
import { SEAT_KEYS, allShipSeats, saveShipSeats, setShipSeat, type SeatKey } from '../shipSeats';
import { REFS, buildFromMatch, matchRefs } from '../craft/refCraft';
import { DevImageTab } from '../DevImageTab';
import { IntroTab } from './IntroTab';
import { ThemeTab } from './ThemeTab';
import { ModelsTab } from './ModelsTab';
import { WaterTab } from './WaterTab';
import { HistoryTab } from './HistoryTab';
import { GroundTab } from './GroundTab';
import { ElevationTab } from './ElevationTab';
import { BrushTab } from './BrushTab';
import { START_EDITOR } from '../mapSource';
import { groundDoc, showGround, type GroundDoc } from '../ground';
import { NEW_DESIGN } from '../design';
import type { IntroNarrationTool } from '../devIntroNarration';
import type { ColorLook, Ent, EntityKind, WorldDoc } from '../world';
import { ISLAND_COUNT, START_DESIGN2_DEFAULT, type StartAlign, type StartDesign2 } from '../world';
import { ASSETS, FIXED_ASSETS, type AssetDef } from '../assets';
import { allSeats, saveSeats, setSeat, type SeatArea } from '../seats';
import { PLACEABLE_KINDS, locksOf, isEditable, ISLAND_NAMES } from './useWorldEditor';
import type { WorldEditor, EditorTab } from './useWorldEditor';
import { SIGN_TILT_MAX, type SignSettings } from '../wayfinder';
import { POND_WATER_MAX, canGrowWater, waterGain, type PondWater } from '../pondWater';
import { collisionState, customMaskOf, groupOf, maskMode, maskStatus } from '../collision';
import { MaskEditor } from './MaskEditor';

type PanelTab = EditorTab | 'image' | 'theme' | 'models' | 'water' | 'history' | 'interact';
const TABS: { id: PanelTab; label: string }[] = [
  { id: 'objects', label: 'Objects' },
  { id: 'assets', label: 'Assets' },
  { id: 'markers', label: 'Markers' },
  { id: 'colliders', label: 'Colliders' },
  { id: 'intro', label: 'Intro' },
  { id: 'water', label: 'Wasser' },
  { id: 'ground', label: 'Ground' },
  { id: 'elevation', label: 'Elevation' },
  { id: 'brushes', label: 'Brushes' },
  { id: 'theme', label: 'Theme' },
  { id: 'interact', label: 'Interact' },
  { id: 'models', label: 'Models' },
  { id: 'start', label: 'Start screen' },
  { id: 'islands', label: 'Islands' },
  { id: 'history', label: 'Verlauf' },
];
// /start-editor edits the start screen's own map: its layout, objects and
// ground. The game's editor (E) has everything else; the start screen is no
// longer part of the game's world.
const START_TABS = new Set<string>(['start', 'objects', 'assets', 'ground', 'history']);
const TABS_HERE = TABS.filter((t) => (START_EDITOR ? START_TABS.has(t.id) : t.id !== 'start'));

// thumbnails: shrink a sprite to fit a 64x44 box (6.6 x 11 px per cell at
// the panel's 11px font)
function thumbScale(sprite: string[]): number {
  const cols = Math.max(1, ...sprite.map((l) => l.length));
  const rows = Math.max(1, sprite.length);
  return Math.min(0.5, 60 / (cols * 6.6), 40 / (rows * 11));
}

// Big sprites (the house, the shop) would shrink their glyphs below a pixel,
// which the browser doesn't draw at all: those get a coloured-cell preview.
function CellThumb({ a }: { a: AssetDef }) {
  const draw = (c: HTMLCanvasElement | null) => {
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const cols = Math.max(1, ...a.sprite.map((l) => l.length));
    const rows = a.sprite.length;
    // a character cell is 0.6 as wide as it is tall
    const cell = Math.min(64 / (cols * 0.6), 44 / rows);
    const cw = cell * 0.6;
    const ox = (64 - cols * cw) / 2;
    const oy = (44 - rows * cell) / 2;
    ctx.clearRect(0, 0, 64, 44);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < a.sprite[y].length; x++) {
        const bgKey = a.bg?.[y]?.[x];
        const bgHex = bgKey && bgKey !== '.' ? a.palette?.[bgKey] : undefined;
        if (a.sprite[y][x] === ' ' && !bgHex) continue;
        ctx.fillStyle = bgHex ?? a.palette?.[a.colors?.[y]?.[x] ?? '.'] ?? '#c9c2b0';
        ctx.fillRect(ox + x * cw, oy + y * cell, Math.ceil(cw), Math.ceil(cell));
      }
    }
  };
  return (
    <div className="wed-thumb">
      <canvas ref={draw} width={64} height={44} />
    </div>
  );
}

function Thumb({ a }: { a: AssetDef }) {
  if (thumbScale(a.sprite) < 0.2) return <CellThumb a={a} />;
  return (
    <div className="wed-thumb">
      <ColoredSprite
        sprite={a.sprite}
        colors={a.colors}
        bg={a.bg}
        palette={a.palette}
        solidCells={!!a.bg}
        color={a.colors ? undefined : '#c9c2b0'}
        style={{ transform: `scale(${thumbScale(a.sprite)})` }}
      />
    </div>
  );
}

function Num({
  label,
  value,
  step,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  step: number;
  disabled?: boolean;
  onChange(v: number): void;
}) {
  return (
    <label className="wed-field">
      <span>{label}</span>
      <input
        type="number"
        step={step}
        value={value}
        disabled={disabled}
        onChange={(ev) => {
          const v = parseFloat(ev.target.value);
          if (Number.isFinite(v)) onChange(v);
        }}
      />
    </label>
  );
}

// Collision on/off (src/collision.ts): for the selected objects themselves
// (their own override, or back to their group), and for their groups — an
// asset type, every copy of it on the map
function CollisionControls({ ed, ents }: { ed: WorldEditor; ents: Ent[] }) {
  const own = ents.filter((e) => e.kind !== 'cat' && e.kind !== 'hotspot' && e.kind !== 'blocker');
  if (!own.length) return null;
  const doc = ed.doc.collision;
  const states = own.map((e) => collisionState(e, doc));
  const ids = own.map((e) => e.id);
  const groups = [...new Set(states.map((s) => s.group))];
  const onN = states.filter((s) => s.on).length;
  const overrides = states.filter((s) => s.source === 'object').length;
  const one = own.length === 1 ? states[0] : null;
  const label = (on: boolean) => (on ? 'on' : 'off');
  const groupName = (g: string) => (g.startsWith('kind:') ? `every ${g.slice(5)}` : g);
  const members = (g: string) => ed.structEnts.filter((e) => groupOf(e) === g).length;
  return (
    <div className="wed-group">
      <div className="wed-group-name">Collision</div>
      <div className="wed-row wed-btns">
        <span>
          {one ? (
            <>
              <b>{label(one.on)}</b> {one.source === 'object' ? '(this object’s own setting)' : `(from its group${one.source === 'default' ? ', default' : ''})`}
              {' · mask '}
              <b>{maskMode(own[0], doc)}</b>
              {customMaskOf(own[0], doc)?.scope === 'object' ? ' (its own)' : customMaskOf(own[0], doc) ? ' (its asset’s)' : ''}
              {(() => {
                const c = customMaskOf(own[0], doc);
                return c && maskStatus(own[0], c.cm) !== 'ok' ? <b className="wed-warn-text"> · sprite changed: check the mask</b> : null;
              })()}
            </>
          ) : (
            <>
              <b>{onN}</b> on, <b>{own.length - onN}</b> off{overrides ? ` · ${overrides} with their own setting` : ''}
            </>
          )}
        </span>
      </div>
      <div className="wed-row wed-btns">
        <button className={one?.source === 'object' && one.on ? 'on' : ''} onClick={() => ed.setCollision(ids, true)} title="collide, whatever the group says">
          on
        </button>
        <button className={one?.source === 'object' && !one.on ? 'on' : ''} onClick={() => ed.setCollision(ids, false)} title="never collide, whatever the group says">
          off
        </button>
        <button onClick={() => ed.setCollision(ids, null)} disabled={!overrides} title="drop the own setting: follow the group again">
          follow group
        </button>
      </div>
      {groups.map((g) => {
        const s = states.find((x) => x.group === g)!;
        return (
          <div key={g} className="wed-row wed-btns">
            <span>
              group <b>{groupName(g)}</b> ({members(g)}): <b>{label(s.groupOn)}</b>
            </span>
            <button className={s.groupOn ? 'on' : ''} onClick={() => ed.setGroupCollision([g], true)}>
              on
            </button>
            <button className={!s.groupOn ? 'on' : ''} onClick={() => ed.setGroupCollision([g], false)}>
              off
            </button>
            <button
              className={ed.doc.collision?.masks?.[g] ? 'on' : ''}
              onClick={() => ed.setMaskEditFor(own.find((e) => groupOf(e) === g)!.id)}
              title="the Collision Mask Editor: edit where this asset collides, pixel by pixel (the sprite stays as it is)"
            >
              mask…{ed.doc.collision?.masks?.[g] ? ' (custom)' : ''}
            </button>
          </div>
        );
      })}
    </div>
  );
}

function Inspector({ ed, e }: { ed: WorldEditor; e: Ent }) {
  const lock = locksOf(e.id);
  const added = ed.doc.added.find((a) => a.id === e.id);
  const asset = ed.assets.find((a) => a.slug === e.asset);
  const isNew = asset?.file !== undefined;
  const custom = added ? added.scale !== undefined || added.rotation : ed.doc.moved[e.id];
  return (
    <div className="wed-inspector">
      <div className="wed-insp-head">
        <b>{e.id}</b>
        <span className="wed-dim">
          {e.kind}
          {e.asset ? ` · ${e.asset}` : ''}
          {added ? ' · placed' : ' · built-in'}
        </span>
      </div>
      <div className="wed-row">
        <Num label="x" value={e.x} step={1} onChange={(x) => ed.setPose(e.id, { x })} />
        <Num label="y" value={e.y} step={1} onChange={(y) => ed.setPose(e.id, { y })} />
        <Num
          label="scale"
          value={e.scale ?? 1}
          step={0.05}
          disabled={lock.scale}
          onChange={(scale) => ed.setPose(e.id, { scale })}
        />
        <label className="wed-field">
          <span>rot</span>
          <select
            value={e.rotation ?? 0}
            disabled={lock.rotate}
            onChange={(ev) => ed.setPose(e.id, { rotation: Number(ev.target.value) as 0 | 1 | 2 | 3 })}
          >
            <option value={0}>0°</option>
            <option value={1}>90°</option>
            <option value={2}>180°</option>
            <option value={3}>270°</option>
          </select>
        </label>
      </div>
      {added && (
        <div className="wed-row">
          <label className="wed-field wed-grow">
            <span>kind</span>
            <select
              value={added.kind ?? ''}
              onChange={(ev) => ed.setAdded(e.id, { kind: (ev.target.value || undefined) as EntityKind | undefined })}
            >
              <option value="">asset default ({asset?.kind})</option>
              {PLACEABLE_KINDS.map((k) => (
                <option key={k.kind} value={k.kind}>
                  {k.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {added && (
        <div className="wed-row">
          {/* the start screen has its own map now (/start-editor): only an
              object still marked from before can be unmarked here */}
          {added.startOnly && !START_EDITOR && (
            <label className="wed-check" title="drawn nowhere: the start screen has its own map (/start-editor)">
              <input type="checkbox" checked onChange={() => ed.setStartOnly(e.id, false)} />
              start screen only (unused)
            </label>
          )}
        </div>
      )}
      <CollisionControls ed={ed} ents={[e]} />
      {e.palette && <LookControls ed={ed} id={e.id} look={added ? added.look : ed.doc.moved[e.id]?.look} />}
      {added && asset?.layers && <SignControls ed={ed} id={e.id} sign={added.sign} boards={asset.layers.boards.length} />}
      {added && asset && canGrowWater(asset) && <PondWaterControls ed={ed} id={e.id} asset={asset} water={added.water} />}
      {added && /^pond/.test(added.asset) && (
        <div className="wed-group">
          <div className="wed-group-name">Pond design</div>
          <div className="wed-hint">Click a design to give this pond that look, in the same place.</div>
          <div className="wed-assets">
            {ed.assets
              .filter((a) => /^pond/.test(a.slug) && a.sprite.length > 0)
              .map((a) => (
                <button
                  key={a.slug}
                  className={'wed-asset' + (added.asset === a.slug ? ' on' : '')}
                  title={a.slug}
                  onClick={() => ed.setAdded(e.id, { asset: a.slug })}
                >
                  <Thumb a={a} />
                  <span>{a.label}</span>
                </button>
              ))}
          </div>
        </div>
      )}
      <div className="wed-row wed-btns">
        <button onClick={() => ed.duplicate(e.id)} disabled={lock.duplicate || !e.asset}>
          duplicate
        </button>
        <button onClick={() => ed.resetPose(e.id)} disabled={!custom}>
          {added ? 'reset scale/rot' : 'reset to code'}
        </button>
        <button className="wed-danger" onClick={() => ed.remove(e.id)} disabled={lock.remove}>
          delete
        </button>
      </div>
      {isNew && asset && (
        <div className="wed-asset-settings">
          <div className="wed-dim">asset settings — every copy of {asset.slug}</div>
          <div className="wed-row">
            <label className="wed-field wed-grow">
              <span>label</span>
              <input
                value={ed.meta[asset.slug]?.label ?? ''}
                placeholder={asset.slug}
                onChange={(ev) => ed.setMeta(asset.slug, { label: ev.target.value || undefined })}
              />
            </label>
            <Num
              label="default scale"
              value={asset.scale}
              step={0.05}
              onChange={(scale) => ed.setMeta(asset.slug, { scale })}
            />
          </div>
          <div className="wed-row">
            <label className="wed-field wed-grow">
              <span>default kind</span>
              <select
                value={asset.kind}
                onChange={(ev) => ed.setMeta(asset.slug, { kind: ev.target.value as EntityKind })}
              >
                {PLACEABLE_KINDS.map((k) => (
                  <option key={k.kind} value={k.kind}>
                    {k.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

// An object's colours: saturation, brightness and tint (a turn of the hue),
// for this object only (world.json's `look` on it)
function LookControls({ ed, id, look }: { ed: WorldEditor; id: string; look?: ColorLook }) {
  const set = (patch: ColorLook) => ed.setPose(id, { look: { ...look, ...patch } });
  const row = (label: string, value: number, min: number, max: number, unit: string, on: (v: number) => void) => (
    <label className="wed-theme-slider wed-grow">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={1} value={value} onChange={(ev) => on(Number(ev.target.value))} />
      <span className="wed-dim">
        {value}
        {unit}
      </span>
    </label>
  );
  return (
    <div className="wed-group">
      <div className="wed-group-name">Colour</div>
      <div className="wed-row">{row('saturation', look?.sat ?? 100, 0, 200, '%', (sat) => set({ sat }))}</div>
      <div className="wed-row">{row('brightness', look?.bright ?? 100, 30, 170, '%', (bright) => set({ bright }))}</div>
      <div className="wed-row">{row('tint', look?.tint ?? 0, -180, 180, '°', (tint) => set({ tint }))}</div>
      <div className="wed-row">
        <button onClick={() => ed.setPose(id, { look: undefined })} disabled={!look}>
          reset colours
        </button>
      </div>
    </div>
  );
}

// A pond's water surface: made bigger by hand. Only open water is added; the
// islet, its tree, the lilies and the drawing of the edge stay as they are.
function PondWaterControls({ ed, id, asset, water }: { ed: WorldEditor; id: string; asset: AssetDef; water?: PondWater }) {
  const size = { w: water?.w ?? 0, h: water?.h ?? 0 };
  const gain = Math.round(waterGain(asset, water) * 1000) / 10;
  const slider = (label: string, key: 'w' | 'h') => (
    <div className="wed-row">
      <label className="wed-theme-slider wed-grow">
        <span>{label}</span>
        <input
          type="range"
          aria-label={`pond ${label}`}
          min={0}
          max={POND_WATER_MAX[key]}
          step={1}
          value={size[key]}
          onChange={(ev) => ed.setPondWater(id, { ...size, [key]: Number(ev.target.value) })}
        />
        <span className="wed-dim">+{size[key]}</span>
      </label>
    </div>
  );
  return (
    <div className="wed-group">
      <div className="wed-group-name">Water surface</div>
      <div className="wed-hint">More open water. The island, its tree, the lilies and the edge keep their size.</div>
      {slider('wider', 'w')}
      {slider('taller', 'h')}
      <div className="wed-row">
        <span className="wed-dim wed-grow">{gain > 0 ? `+${gain} % water` : 'original size'}</span>
        <button onClick={() => ed.setPondWater(id, null)} disabled={!water}>
          reset
        </button>
      </div>
    </div>
  );
}

// A sign made of parts (the wayfinder): flip the whole sign; per board, point
// it the other way and tilt it. The pictures on the boards never mirror.
const BOARD_NAMES = ['top', 'middle', 'bottom'];
function SignControls({ ed, id, sign, boards }: { ed: WorldEditor; id: string; sign?: SignSettings; boards: number }) {
  const panels = Array.from({ length: boards }, (_, i) => sign?.panels?.[i] ?? {});
  const set = (patch: SignSettings) => ed.setSign(id, { flip: sign?.flip, panels, ...patch });
  const setPanel = (i: number, p: { flip?: boolean; tilt?: number }) =>
    set({ panels: panels.map((q, j) => (j === i ? { ...q, ...p } : q)) });
  return (
    <div className="wed-group">
      <div className="wed-group-name">Sign</div>
      <div className="wed-row">
        <label className="wed-check">
          <input type="checkbox" checked={!!sign?.flip} onChange={(ev) => set({ flip: ev.target.checked })} />
          flip whole sign
        </label>
        <button onClick={() => ed.setSign(id, null)} disabled={!sign}>
          reset
        </button>
      </div>
      {panels.map((p, i) => (
        <div key={i} className="wed-row">
          <span className="wed-dim" style={{ width: '6ch' }}>
            {BOARD_NAMES[i] ?? `board ${i + 1}`}
          </span>
          <label className="wed-check" title="the board points the other way (its picture stays as it is)">
            <input type="checkbox" checked={!!p.flip} onChange={(ev) => setPanel(i, { flip: ev.target.checked })} />
            other way
          </label>
          <label className="wed-theme-slider wed-grow">
            <span>tilt</span>
            <input
              type="range"
              min={-SIGN_TILT_MAX}
              max={SIGN_TILT_MAX}
              step={1}
              value={p.tilt ?? 0}
              onChange={(ev) => setPanel(i, { tilt: Number(ev.target.value) })}
            />
            <span className="wed-dim">{p.tilt ?? 0}°</span>
          </label>
        </div>
      ))}
    </div>
  );
}

function ObjectsTab({ ed, onFocus }: { ed: WorldEditor; onFocus(id: string): void }) {
  const [q, setQ] = useState('');
  const list = useMemo(
    () =>
      ed.structEnts
        .filter(isEditable)
        .filter((e) => !q || e.id.includes(q.toLowerCase()) || e.kind.includes(q.toLowerCase())),
    [ed.structEnts, q],
  );
  const removed = ed.doc.removed.filter((id) => !id.startsWith('house-'));
  return (
    <div>
      <input className="wed-search" placeholder="filter objects…" value={q} onChange={(ev) => setQ(ev.target.value)} />
      <div className="wed-list">
        {list.map((e) => (
          <div
            key={e.id}
            className={'wed-list-row' + (ed.selected === e.id || ed.selection.includes(e.id) ? ' on' : '')}
            onClick={() => {
              ed.select(e.id);
              onFocus(e.id);
            }}
          >
            <span>{e.id}</span>
            <span className="wed-dim">
              {e.kind} ({Math.round(e.x * 100) / 100}, {Math.round(e.y * 100) / 100})
            </span>
          </div>
        ))}
      </div>
      {removed.length > 0 && (
        <div className="wed-removed">
          <div className="wed-dim">removed built-ins (click to restore)</div>
          {removed.map((id) => (
            <button key={id} onClick={() => ed.restore(id)}>
              ↺ {id}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AssetsTab({ ed, startScreen }: { ed: WorldEditor; startScreen?: boolean }) {
  const [q, setQ] = useState('');
  const [image, setImage] = useState(false);
  const groups = useMemo(() => {
    const m = new Map<string, AssetDef[]>();
    for (const a of ed.assets) {
      if (q && !a.slug.includes(q.toLowerCase()) && !a.label.toLowerCase().includes(q.toLowerCase())) continue;
      if (a.kind === 'cat') continue; // a look for Mitchy, listed apart below
      m.set(a.group, [...(m.get(a.group) ?? []), a]);
    }
    return [...m];
  }, [ed.assets, q]);
  const looks = useMemo(
    () => [FIXED_ASSETS.find((a) => a.slug === 'mitchy')!, ...ed.assets.filter((a) => a.kind === 'cat')],
    [ed.assets],
  );
  return (
    <div>
      <div className="wed-hint">
        {startScreen ? (
          <>Click an asset, then click inside the frame: it's placed on the start screen only (Shift+click keeps placing).</>
        ) : (
          <>
            Click an asset, then click the map to place it (Shift+click keeps placing). New asset files in{' '}
            <code>src/data/assets/</code> show up here under <b>New</b> after a reload.
          </>
        )}
      </div>
      <input className="wed-search" placeholder="filter assets…" value={q} onChange={(ev) => setQ(ev.target.value)} />
      {!startScreen && <div className="wed-group">
        <div className="wed-group-name">Mitchy's look</div>
        <div className="wed-hint">
          There is only one Mitchy: click a look to give it to him, in the world, his chat portrait, the map and the menus.
          Saved with the world. Files of kind <code>cat</code> in <code>src/data/assets/</code> show up here.
        </div>
        <div className="wed-assets">
          {looks.map((a) => (
            <button
              key={a.slug}
              className={'wed-asset' + (ed.mitchyLook === a.slug ? ' on' : '')}
              title={a.slug === 'mitchy' ? "Mitchy's original look" : `${a.slug} · Mitchy's look`}
              onClick={() => ed.setMitchyLook(a.slug)}
            >
              <Thumb a={a} />
              <span>{a.slug === 'mitchy' ? 'Original' : a.label.replace(/^Mitchy:\s*/, '')}</span>
            </button>
          ))}
        </div>
      </div>}
      {groups.map(([group, list]) => (
        <div key={group} className="wed-group">
          <div className="wed-group-name">{group}</div>
          <div className="wed-assets">
            {list.map((a) => (
              <button
                key={a.slug}
                className={'wed-asset' + (ed.armed?.type === 'asset' && ed.armed.id === a.slug ? ' on' : '')}
                title={`${a.slug} · ${a.kind} · scale ${a.scale}`}
                onClick={() => (ed.armed?.id === a.slug ? ed.disarm() : ed.arm('asset', a.slug))}
              >
                <Thumb a={a} />
                <span>{a.label}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      {!startScreen && (
        <button className="wed-link" onClick={() => setImage((v) => !v)}>
          {image ? '▾' : '▸'} make an asset from an image
        </button>
      )}
      {image && !startScreen && <DevImageTab />}
    </div>
  );
}

// A PNG cropped to its visible pixels (plus a small margin), so the title's
// box on the map hugs the logo rather than its empty canvas; and its shape.
async function trimTransparent(file: File): Promise<{ blob: Blob; aspect: number }> {
  const bmp = await createImageBitmap(file);
  const c = document.createElement('canvas');
  c.width = bmp.width;
  c.height = bmp.height;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) throw new Error('the image is empty (fully transparent)');
  const pad = 6;
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(width - 1, x1 + pad);
  y1 = Math.min(height - 1, y1 + pad);
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext('2d')!.drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  const blob = await new Promise<Blob>((ok, no) => out.toBlob((b) => (b ? ok(b) : no(new Error('could not encode the PNG'))), 'image/png'));
  return { blob, aspect: Math.round((out.height / out.width) * 10000) / 10000 };
}

// Move the islands: drag one on the map. With "take everything along" the
// objects on it, the scene markers there and its free collider boxes move
// with it; without, they stay where they are. The ground is redrawn when the
// island is dropped. Saved with the world (world.json `islands`).
function IslandsTab({ ed }: { ed: WorldEditor }) {
  return (
    <div>
      <div className="wed-hint">
        Drag an island on the map to move it (whole tiles). The outline follows the drag; the ground is redrawn when you
        let go. Painted ground stays where it is.
      </div>
      <label className="wed-check">
        <input type="checkbox" checked={ed.islandCarry} onChange={(ev) => ed.setIslandCarry(ev.target.checked)} />
        take everything on it along (objects, markers, collider boxes)
      </label>
      <div className="wed-list">
        {Array.from({ length: ISLAND_COUNT }, (_, i) => {
          const o = ed.doc.islands?.[i];
          return (
            <div key={i} className="wed-list-row">
              <span>{ISLAND_NAMES[i] ?? `Island ${i}`}</span>
              <span className="wed-dim">{o ? `moved ${o.dx}, ${o.dy}` : 'where it was made'}</span>
              {o && (
                <button onClick={() => ed.resetIsland(i)} title="back where it was made (what stands on it stays)">
                  reset
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// The start editor's saved layouts (src/data/startmaps/<name>.json, each the
// whole start screen: map, layout, ground). "save as" keeps what the editor
// shows now under a name; "load" puts a layout back in the editor (then
// Ctrl+S makes it the live start screen); "use as start screen" is load +
// save in one go. The list marks the layout the start screen uses now
// (live: its map and ground are startmap.json + startground.json).
interface LayoutRow {
  name: string;
  savedAt: string;
  live?: boolean;
}
function LayoutsGroup({ ed }: { ed: WorldEditor }) {
  const [rows, setRows] = useState<LayoutRow[] | null>(null);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [pick, setPick] = useState('');
  // the layout last loaded into the editor, and one to save once it is in
  const [inEditor, setInEditor] = useState<string | null>(null);
  const [useNext, setUseNext] = useState<string | null>(null);
  const live = rows?.find((r) => r.live)?.name ?? null;
  const refresh = async () => {
    try {
      const r = await fetch('/__dev/start-layouts');
      setRows(r.ok ? ((await r.json()) as LayoutRow[]) : []);
    } catch {
      setRows([]);
    }
  };
  useEffect(() => {
    void refresh();
  }, []);
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  async function saveAs(n: string) {
    if (!n) return setMsg('Give the layout a name.');
    if (rows?.some((r) => r.name === n) && !window.confirm(`Overwrite the layout "${n}"?`)) return;
    const res = await fetch('/__dev/start-layouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: n, doc: ed.doc, ground: groundDoc() }),
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string; saved?: string };
    setMsg(res.ok ? `Saved as ${body.saved}.` : `Not saved: ${body.error ?? res.statusText}`);
    if (res.ok) setName('');
    void refresh();
  }
  async function load(n: string, use = false): Promise<boolean> {
    if (
      ed.dirty &&
      !window.confirm(
        `${use ? 'Use' : 'Load'} this layout? What the editor shows now is replaced (save it as a layout first to keep it).`,
      )
    )
      return false;
    const res = await fetch(`/__dev/start-layouts?name=${encodeURIComponent(n)}`);
    if (!res.ok) {
      setMsg(`Could not load "${n}".`);
      return false;
    }
    const d = (await res.json()) as { doc: WorldDoc; ground: GroundDoc };
    ed.loadDoc(d.doc);
    showGround(d.ground);
    setInEditor(n);
    setMsg(use ? `Switching the start screen to "${n}"…` : `Loaded "${n}". Ctrl+S makes it the live start screen.`);
    return true;
  }
  // the start screen uses a layout: load it, then (once the editor has it)
  // save it as startmap.json + startground.json, the way Ctrl+S does
  async function use(n: string) {
    if (await load(n, true)) setUseNext(n);
  }
  useEffect(() => {
    if (!useNext) return;
    const n = useNext;
    setUseNext(null);
    void (async () => {
      await ed.save();
      await refresh();
      setMsg(`The start screen now uses "${n}".`);
    })();
  }, [useNext]);
  async function remove(n: string) {
    if (!window.confirm(`Delete the layout "${n}"?`)) return;
    await fetch('/__dev/start-layouts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: n, remove: true }) });
    void refresh();
  }
  return (
    <div className="wed-group">
      <div className="wed-group-name">Layouts</div>
      <div className="wed-hint">
        Keep different start screens side by side: save what you see as a layout, try something new, and load any layout back.
        The live start screen is whatever you save with Ctrl+S.
      </div>
      <div className="wed-layout-live">
        <span className="wed-dim">start screen uses</span>
        <strong>{rows === null ? '…' : (live ?? 'no saved layout (edited)')}</strong>
        {inEditor && inEditor !== live && <span className="wed-dim">· editor shows “{inEditor}”</span>}
      </div>
      <div className="wed-row">
        <label className="wed-field wed-grow">
          <span>switch to</span>
          <select value={pick || live || ''} onChange={(ev) => setPick(ev.target.value)} disabled={!rows?.length}>
            {!live && <option value="">choose a layout…</option>}
            {rows?.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name}
                {r.live ? '  ● live' : ''}
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={() => void use(pick || live || '')}
          disabled={!(pick || live) || (pick || live) === live || ed.saving}
          title="load the layout and save it as the start screen (startmap.json + startground.json)"
        >
          use as start screen
        </button>
      </div>
      <div className="wed-row">
        <label className="wed-field wed-grow">
          <span>name</span>
          <input value={name} placeholder="e.g. beach-sunset" onChange={(ev) => setName(ev.target.value)} onKeyDown={(ev) => ev.key === 'Enter' && void saveAs(slug)} />
        </label>
        <button onClick={() => void saveAs(slug)} disabled={!slug}>
          save as layout
        </button>
      </div>
      {msg && <div className="wed-hint">{msg}</div>}
      <div className="wed-list">
        {rows === null && <div className="wed-dim">…</div>}
        {rows?.length === 0 && <div className="wed-dim">No saved layouts yet.</div>}
        {rows?.map((r) => (
          <div key={r.name} className={`wed-list-row${r.live ? ' on' : ''}`}>
            <span>
              {r.name}
              {r.live && <span className="wed-live-badge">live</span>}
              {r.name === inEditor && !r.live && <span className="wed-dim"> · in editor</span>}
            </span>
            <span className="wed-dim">{new Date(r.savedAt).toLocaleString()}</span>
            <span className="wed-grow" />
            <button onClick={() => void load(r.name)} title="put it in the editor to change it (Ctrl+S makes it live)">
              load
            </button>
            {!r.live && (
              <button onClick={() => void use(r.name)} title="make it the start screen now">
                use
              </button>
            )}
            <button onClick={() => void saveAs(r.name)} title="overwrite it with what the editor shows now">
              update
            </button>
            <button onClick={() => void remove(r.name)}>delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// The new design's start screen title and buttons (startScreen.design2):
// size, padding and alignment; drag them in the frame to move them. Unset
// values are the stylesheet's (design-v2.css), so "reset" goes back to it.
function Design2Groups({ ed }: { ed: WorldEditor }) {
  const d2 = ed.startScreen.design2;
  const D = START_DESIGN2_DEFAULT;
  const t = { ...D.title, ...d2.title };
  const b = { ...D.buttons, ...d2.buttons };
  const setT = (p: NonNullable<StartDesign2['title']>) => ed.setStartScreen({ design2: { ...d2, title: { ...d2.title, ...p } } });
  const setB = (p: NonNullable<StartDesign2['buttons']>) => ed.setStartScreen({ design2: { ...d2, buttons: { ...d2.buttons, ...p } } });
  // a share of the screen, shown in vw / vh
  const share = (label: string, value: number, min: number, max: number, unit: 'vw' | 'vh', set: (v: number) => void) => (
    <label className="wed-theme-slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={0.0005} value={value} onChange={(ev) => set(Number(ev.target.value))} />
      <span className="wed-dim">
        {(value * 100).toFixed(1)}
        {unit}
      </span>
    </label>
  );
  const align = (label: string, value: StartAlign, set: (a: StartAlign) => void) => (
    <div className="wed-row wed-btns">
      <span className="wed-dim">{label}</span>
      {(['left', 'center', 'right'] as const).map((a) => (
        <button key={a} className={value === a ? 'on' : ''} onClick={() => set(a)}>
          {a === 'left' ? '⇤ left' : a === 'center' ? '↔ centre' : 'right ⇥'}
        </button>
      ))}
    </div>
  );
  return (
    <>
      <div className="wed-group">
        <div className="wed-group-name">Title</div>
        <div className="wed-hint">Drag the title in the frame to move it.</div>
        {share('size', t.size, 0.03, 0.3, 'vw', (size) => setT({ size }))}
        {share('letter spacing', t.spacing, -0.005, 0.02, 'vw', (spacing) => setT({ spacing }))}
        {share('x', t.x, 0, 1, 'vw', (x) => setT({ x }))}
        {share('y', t.y, 0, 1, 'vh', (y) => setT({ y }))}
        {align('x is its', t.align, (a) => setT({ align: a }))}
        <div className="wed-row wed-btns">
          <button onClick={() => ed.setStartScreen({ design2: { ...d2, title: undefined } })}>reset title</button>
        </div>
      </div>
      <div className="wed-group">
        <div className="wed-group-name">Buttons</div>
        <div className="wed-hint">Drag the buttons in the frame to move them.</div>
        {share('width', b.width, 0.08, 0.6, 'vw', (width) => setB({ width }))}
        {share('height', b.height, 0.02, 0.12, 'vw', (height) => setB({ height }))}
        {share('text size', b.fontSize, 0.006, 0.05, 'vw', (fontSize) => setB({ fontSize }))}
        {share('padding', b.padX, 0, 0.05, 'vw', (padX) => setB({ padX }))}
        {share('gap between', b.gap, 0, 0.06, 'vw', (gap) => setB({ gap }))}
        {share('x', b.x, 0, 1, 'vw', (x) => setB({ x }))}
        {share('y', b.y, 0, 1, 'vh', (y) => setB({ y }))}
        {align('x is the column’s', b.align, (a) => setB({ align: a }))}
        {align('text', b.textAlign, (a) => setB({ textAlign: a }))}
        <div className="wed-row wed-btns">
          <button onClick={() => ed.setStartScreen({ design2: { ...d2, buttons: undefined } })}>reset buttons</button>
        </div>
      </div>
      <div className="wed-hint">Phones keep their own layout: the title on top, the player below the buttons.</div>
    </>
  );
}

// The start screen's layout: the frame on the map (what it shows), the
// player, the title + buttons, and the objects only it has. Everything here
// is saved with the world (Save / Ctrl+S); reload the start screen to see it.
function StartTab({ ed, onFocus, onPreview }: { ed: WorldEditor; onFocus(id: string): void; onPreview?(): void }) {
  const ss = ed.startScreen;
  const [upload, setUpload] = useState<string | null>(null);
  // a new title picture: written to public/start-title.png at once (vite's
  // dev server); its shape and a new version go into the layout, saved with
  // the world
  async function uploadTitle(file: File) {
    if (file.type !== 'image/png') {
      setUpload('Pick a PNG file.');
      return;
    }
    setUpload('Uploading…');
    try {
      const { blob, aspect } = await trimTransparent(file);
      const res = await fetch('/__dev/save-title', { method: 'POST', body: blob });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setUpload(res.status === 404 ? 'Uploading only works under `pnpm dev`.' : `Not uploaded: ${body.error ?? res.statusText}`);
        return;
      }
      ed.setStartScreen({ title: { ...ss.title, aspect, v: Date.now().toString(36) } });
      setUpload('New title saved to public/start-title.png. Save the world (Ctrl+S) to keep its size and place.');
    } catch (err) {
      setUpload(`Not uploaded: ${String(err)}`);
    }
  }
  const own = ed.structEnts.filter((e) => e.startOnly);
  const slider = (label: string, value: number, min: number, max: number, set: (v: number) => void) => (
    <label className="wed-theme-slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={0.01} value={value} onChange={(ev) => set(Number(ev.target.value))} />
      <span className="wed-dim">{value.toFixed(2)}</span>
    </label>
  );
  return (
    <div>
      <div className="wed-hint">
        {START_EDITOR
          ? 'This is the start screen’s own map: paint it (Ground) and place objects (Assets, or below) as you like — the game never loads it. The yellow frame is what the start screen shows, with its real title and buttons. Drag the frame’s label to move it, its corner to zoom, and the player. An open start screen (/) follows every change live; Ctrl+S saves startmap.json and startground.json.'
          : 'The yellow frame is what the start screen shows. Drag its label to move it and its corner to zoom; drag the title, the subtitle, the buttons box and the player inside it.'}
      </div>
      {START_EDITOR && <LayoutsGroup ed={ed} />}
      <div className="wed-row wed-btns">
        <button onClick={() => onFocus('start')}>go to frame</button>
        {onPreview && <button onClick={onPreview}>preview (full window)</button>}
        <button onClick={() => window.open('/', '_blank')} title={START_EDITOR ? 'follows this editor live, unsaved' : 'save first: the start screen reads the saved world'}>
          open start screen
        </button>
      </div>
      <div className="wed-group">
        <div className="wed-group-name">View</div>
        {slider('zoom', ss.zoom, 0.4, 3, (zoom) => ed.setStartScreen({ zoom }))}
        <div className="wed-row">
          <Num label="centre x" value={ss.view.x} step={1} onChange={(x) => ed.setStartScreen({ view: { ...ss.view, x } })} />
          <Num label="centre y" value={ss.view.y} step={1} onChange={(y) => ed.setStartScreen({ view: { ...ss.view, y } })} />
        </div>
      </div>
      <div className="wed-group">
        <div className="wed-group-name">Player</div>
        <div className="wed-row">
          <Num label="x" value={ss.player.x} step={1} onChange={(x) => ed.setStartScreen({ player: { ...ss.player, x } })} />
          <Num label="y" value={ss.player.y} step={1} onChange={(y) => ed.setStartScreen({ player: { ...ss.player, y } })} />
        </div>
        {slider('size', ss.player.scale, 0.3, 3, (scale) => ed.setStartScreen({ player: { ...ss.player, scale } }))}
      </div>
      {NEW_DESIGN && <Design2Groups ed={ed} />}
      {!NEW_DESIGN && (<>
      <div className="wed-group">
        <div className="wed-group-name">Title</div>
        <div className="wed-hint">Drag the title on the map to move it.</div>
        <label className="wed-btn-file">
          upload PNG…
          <input
            type="file"
            accept="image/png"
            onChange={(ev) => {
              const file = ev.target.files?.[0];
              ev.target.value = '';
              if (file) void uploadTitle(file);
            }}
          />
        </label>
        {upload && <div className="wed-hint">{upload}</div>}
        {slider('size', ss.title.width, 0.05, 0.9, (width) => ed.setStartScreen({ title: { ...ss.title, width } }))}
        <label className="wed-theme-slider">
          <span>rotate</span>
          <input
            type="range"
            min={-180}
            max={180}
            step={1}
            value={ss.title.rotation}
            onChange={(ev) => ed.setStartScreen({ title: { ...ss.title, rotation: Number(ev.target.value) } })}
          />
          <span className="wed-dim">{ss.title.rotation}°</span>
        </label>
        {slider('centre x', ss.title.x, 0, 1, (x) => ed.setStartScreen({ title: { ...ss.title, x } }))}
        {slider('centre y', ss.title.y, 0, 1, (y) => ed.setStartScreen({ title: { ...ss.title, y } }))}
      </div>
      <div className="wed-group">
        <div className="wed-group-name">Subtitle</div>
        <div className="wed-hint">Drag it on the map to move it.</div>
        <label className="wed-field wed-grow">
          <span>words</span>
          <input
            value={ss.subtitle.text}
            placeholder="a tiny monochrome bay"
            onChange={(ev) => ed.setStartScreen({ subtitle: { ...ss.subtitle, text: ev.target.value } })}
          />
        </label>
        <label className="wed-theme-slider">
          <span>size</span>
          <input
            type="range"
            min={6}
            max={60}
            step={0.5}
            value={ss.subtitle.size}
            onChange={(ev) => ed.setStartScreen({ subtitle: { ...ss.subtitle, size: Number(ev.target.value) } })}
          />
          <span className="wed-dim">{ss.subtitle.size}px</span>
        </label>
        {slider('centre x', ss.subtitle.x, 0, 1, (x) => ed.setStartScreen({ subtitle: { ...ss.subtitle, x } }))}
        {slider('centre y', ss.subtitle.y, 0, 1, (y) => ed.setStartScreen({ subtitle: { ...ss.subtitle, y } }))}
      </div>
      <div className="wed-group">
        <div className="wed-group-name">Buttons</div>
        {slider('size', ss.ui.scale, 0.5, 2, (scale) => ed.setStartScreen({ ui: { ...ss.ui, scale } }))}
        {slider('left', ss.ui.x, 0, 0.95, (x) => ed.setStartScreen({ ui: { ...ss.ui, x } }))}
        {slider('middle', ss.ui.y, 0.05, 0.95, (y) => ed.setStartScreen({ ui: { ...ss.ui, y } }))}
        <div className="wed-hint">Phones keep their own layout: the title on top, the player below the buttons.</div>
      </div>
      </>)}
      {own.length > 0 && (
        <div className="wed-group">
          <div className="wed-group-name">On the start screen only</div>
          <div className="wed-list">
            {own.map((e) => (
              <div
                key={e.id}
                className={'wed-list-row' + (ed.selected === e.id ? ' on' : '')}
                onClick={() => {
                  ed.select(e.id);
                  onFocus(e.id);
                }}
              >
                <span>{e.id}</span>
                <span className="wed-dim">scale {Math.round((e.scale ?? 1) * 100) / 100}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="wed-group">
        <div className="wed-group-name">Add</div>
        <AssetsTab ed={ed} startScreen={!START_EDITOR} />
      </div>
    </div>
  );
}

function MarkersTab({ ed, onFocus }: { ed: WorldEditor; onFocus(id: string): void }) {
  return (
    <div>
      <ShipSeatsEditor />
      <SeatsEditor />
      <div className="wed-hint">Named positions cutscenes read by id. Place, then drag on the map.</div>
      {MARKER_REGISTRY.map((cat) => (
        <div key={cat.id} className="wed-group">
          <div className="wed-group-name">{cat.label}</div>
          {cat.groups.map((g) => (
            <div key={g.id} className="wed-marker-group">
              <div className="wed-dim">{g.label}</div>
              {g.markers.map((m) => {
                const p = ed.markers[m.id];
                const sel = ed.selected === `marker:${m.id}`;
                const armed = ed.armed?.type === 'marker' && ed.armed.id === m.id;
                return (
                  <div key={m.id} className={'wed-list-row' + (sel ? ' on' : '')}>
                    <span
                      onClick={() => {
                        if (!p) return;
                        ed.select(`marker:${m.id}`);
                        onFocus(`marker:${m.id}`);
                      }}
                    >
                      {m.label}
                    </span>
                    <span className="wed-dim">{p ? `(${p.x}, ${p.y})` : 'not placed'}</span>
                    <span className="wed-btns">
                      <button className={armed ? 'on' : ''} onClick={() => (armed ? ed.disarm() : ed.arm('marker', m.id))}>
                        {p ? 'move' : 'place'}
                      </button>
                      {p && <button onClick={() => ed.setMarker(m.id, null)}>×</button>}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// custom masks whose sprite changed since they were made (decide in the editor)
function StaleMasks({ ed }: { ed: WorldEditor }) {
  const doc = ed.doc.collision;
  const stale = ed.structEnts.flatMap((e) => {
    const c = customMaskOf(e, doc);
    if (!c) return [];
    const s = maskStatus(e, c.cm);
    return s === 'ok' ? [] : [{ e, s, scope: c.scope }];
  });
  if (!stale.length) return null;
  return (
    <div className="wed-status warn wed-mask-warn">
      Custom masks to check (the sprite changed; the mask is kept as it was):
      {stale.map(({ e, s, scope }) => (
        <div key={e.id} className="wed-row wed-btns">
          <span>
            <b>{e.id}</b> ({scope === 'object' ? 'own mask' : `asset ${groupOf(e)}`}): {s === 'resized' ? 'other size' : 'redrawn'}
          </span>
          <button onClick={() => ed.setMaskEditFor(e.id)}>open</button>
        </div>
      ))}
    </div>
  );
}

function CollidersTab({ ed }: { ed: WorldEditor }) {
  const collisionHint = (
    <div className="wed-hint">
      Objects collide by their own pixels: <b>red</b> stops the player&apos;s feet (the <b>cyan</b> box), <b>grey</b> is
      switched off, <b>orange</b> is cliff rock. Select objects to switch their collision, or their whole group&apos;s; <b>mask…</b> opens the Collision Mask Editor: Auto, Custom or Off, for one object or every copy of an asset; paint single pixels walkable (a terrace, a doorway) without touching the sprite. <b>Green</b> on the map: drawn but walkable.
    </div>
  );
  const modeSwitch = (
    <div className="wed-row wed-btns">
      <button className={ed.colliderMode === 'boxes' ? 'on' : ''} onClick={() => ed.setColliderMode('boxes')}>
        boxes
      </button>
      <button className={ed.colliderMode === 'tiles' ? 'on' : ''} onClick={() => ed.setColliderMode('tiles')}>
        tiles
      </button>
    </div>
  );
  if (ed.colliderMode === 'boxes') {
    const raw = ed.doc.colliderBoxes ?? [];
    return (
      <div>
        {modeSwitch}
        <div className="wed-hint">
          <b>Drag</b> on the map to draw a collider box (¼-tile steps; Shift: whole tiles). <b>Click</b> a box to select
          it: drag it to move, drag a corner to resize, click its <b>×</b> (or Del) to delete. Drawn on an object (the
          house), it belongs to that object and moves with it. A box stops the player's feet on every tile it touches.
        </div>
        <div className="wed-list">
          {raw.map((b) => (
            <div
              key={b.id}
              className={'wed-list-row' + (ed.selBox === b.id ? ' on' : '')}
              onClick={() => ed.selectBox(b.id)}
            >
              <span>
                {b.w}×{b.h} tiles
              </span>
              <span className="wed-dim">{b.owner ? `on ${b.owner}` : 'on the map'}</span>
              <button onClick={(ev) => (ev.stopPropagation(), ed.removeBox(b.id))} title="delete">
                ×
              </button>
            </div>
          ))}
        </div>
        <div className="wed-row wed-btns">
          <span>
            {raw.length} box{raw.length === 1 ? '' : 'es'}
          </span>
          <button onClick={ed.clearBoxes} disabled={!raw.length}>
            delete all boxes
          </button>
        </div>
        <label className="wed-check">
          <input type="checkbox" checked={ed.showColliders} onChange={(ev) => ed.setShowColliders(ev.target.checked)} />
          show colliders in the other tabs too
        </label>
        {collisionHint}
        <StaleMasks ed={ed} />
      </div>
    );
  }
  return (
    <div>
      {modeSwitch}
      <div className="wed-hint">
        Click a tile to flip it: an empty one becomes an invisible wall (orange), a wall becomes empty again. Drag to
        flip many — a drag keeps doing what its first tile did. Walls stop the player&apos;s feet.
      </div>
      <div className="wed-row wed-btns">
        <span>
          {(ed.doc.blockedTiles ?? []).length} map tile{(ed.doc.blockedTiles ?? []).length === 1 ? '' : 's'}
        </span>
        <button onClick={ed.clearBlockedTiles} disabled={!(ed.doc.blockedTiles ?? []).length}>
          clear map tiles
        </button>
      </div>
      <label className="wed-check">
        <input type="checkbox" checked={ed.showColliders} onChange={(ev) => ed.setShowColliders(ev.target.checked)} />
        show colliders in the other tabs too
      </label>
      {collisionHint}
      <StaleMasks ed={ed} />
    </div>
  );
}

export function EditorPanel({
  ed,
  introTool,
  onFocus,
  onStartPreview,
  iaGallery,
}: {
  ed: WorldEditor;
  introTool: IntroNarrationTool;
  onFocus(id: string): void;
  onStartPreview?(): void; // /start-editor: show the start screen full-window
  iaGallery?: (sel: string | null, onSel: (id: string) => void) => React.ReactNode; // the Interact tab's gallery (App.tsx)
}) {
  const [tab, setTab] = useState<PanelTab>(ed.tab);
  const [collapsed, setCollapsed] = useState(false);
  const win = useFloatingWindow('wed-window');
  if (!ed.open) return null;
  const selEnt = ed.selected && !ed.selected.startsWith('marker:') ? (ed.structEnts.find((e) => e.id === ed.selected) ?? null) : null;
  const maskEnt = ed.maskEditFor ? (ed.structEnts.find((e) => e.id === ed.maskEditFor) ?? null) : null;
  const pick = (t: PanelTab) => {
    setTab(t);
    if (t !== 'image' && t !== 'theme' && t !== 'models' && t !== 'water' && t !== 'history' && t !== 'interact') ed.setTab(t);
  };
  return (
    <div className={'wed-panel wed-window' + (collapsed ? ' collapsed' : '') + (win.max ? ' max' : '')} style={win.style}>
      <div className="wed-head" onPointerDown={win.startMove} title="drag to move the window">
        <span className="wed-grip">⋮⋮</span>
        <b>{START_EDITOR ? 'START SCREEN EDITOR' : 'WORLD EDITOR'}</b>
        {ed.dirty && <span className="wed-dirty" title="unsaved changes" />}
        <span className="wed-grow" />
        <button onClick={ed.undo} disabled={!ed.canUndo} title="Ctrl+Z">
          undo
        </button>
        <button onClick={ed.redo} disabled={!ed.canRedo} title="Ctrl+Y">
          redo
        </button>
        {!START_EDITOR && (
          <button onClick={() => window.open('/start-editor', '_blank')} title="the start screen has its own map and editor">
            start screen ↗
          </button>
        )}
        <button className="wed-save" onClick={ed.save} disabled={ed.saving || (!ed.dirty && !START_EDITOR)} title="Ctrl+S">
          {ed.saving ? 'saving…' : 'save'}
        </button>
        <button onClick={ed.discard} disabled={!ed.dirty} title="throw away unsaved changes">
          discard
        </button>
        <button onClick={() => setCollapsed((c) => !c)} title={collapsed ? 'expand' : 'minimise'}>
          {collapsed ? '▸' : '–'}
        </button>
        <button onClick={win.toggleMax} title={win.max ? 'restore the window' : 'maximise the window'}>
          {win.max ? '❐' : '□'}
        </button>
        <button onClick={() => ed.setOpen(false)} title="close (E)">
          ✕
        </button>
      </div>
      {maskEnt && <MaskEditor ed={ed} e={maskEnt} />}
      <div className="wed-scroll">
        {ed.status && <div className={'wed-status ' + ed.status.kind}>{ed.status.text}</div>}
      {ed.recovered > 0 && (
        <div className="wed-status info">
          Brought in {ed.recovered} unsaved change{ed.recovered === 1 ? '' : 's'} from the old editor. Save to keep them, or
          discard.
        </div>
      )}
      {!collapsed && (
        <>
          <div className="wed-tabs">
            {TABS_HERE.map((t) => (
              <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => pick(t.id)}>
                {t.label}
              </button>
            ))}
            <label className="wed-check">
              <input type="checkbox" checked={ed.showIds} onChange={(ev) => ed.setShowIds(ev.target.checked)} />
              ids
            </label>
          </div>
          {(tab === 'objects' || tab === 'colliders' || tab === 'assets' || tab === 'start') && selEnt && <Inspector ed={ed} e={selEnt} />}
          {(tab === 'objects' || tab === 'colliders' || tab === 'assets' || tab === 'start') && ed.selection.length > 1 && <MultiSelection ed={ed} />}
          <div className="wed-body">
            {tab === 'objects' && <ObjectsTab ed={ed} onFocus={onFocus} />}
            {tab === 'assets' && <AssetsTab ed={ed} />}
            {tab === 'markers' && <MarkersTab ed={ed} onFocus={onFocus} />}
            {tab === 'colliders' && <CollidersTab ed={ed} />}
            {tab === 'intro' && <IntroTab tool={introTool} />}
            {tab === 'ground' && <GroundTab />}
            {tab === 'elevation' && <ElevationTab />}
            {tab === 'brushes' && <BrushTab ed={ed} />}
            {tab === 'theme' && <ThemeTab />}
            {tab === 'interact' && <InteractTab gallery={iaGallery} />}
            {tab === 'models' && <ModelsTab />}
            {tab === 'water' && <WaterTab />}
            {tab === 'history' && <HistoryTab dirty={ed.dirty} />}
            {tab === 'start' && <StartTab ed={ed} onFocus={onFocus} onPreview={onStartPreview} />}
            {tab === 'islands' && <IslandsTab ed={ed} />}
          </div>
          <div className="wed-keys">
            click select · Shift+click add/remove · Ctrl+G group · Ctrl+Shift+G ungroup · drag move in ⅛ tiles (Shift: whole tiles) · empty drag / WASD pan · arrows nudge ⅛ tile (Shift: 1) · R rotate · +/− or Alt+wheel
            scale · Del delete · Ctrl+D duplicate · Ctrl+Z/Y undo/redo · Ctrl+S save · Esc deselect · E close
          </div>
        </>
      )}
      </div>
      {!collapsed && !win.max && (
        <>
          <div className="wed-resize se" onPointerDown={(e) => win.startResize(e, 1)} title="drag to resize" />
          <div className="wed-resize sw" onPointerDown={(e) => win.startResize(e, -1)} title="drag to resize" />
        </>
      )}
    </div>
  );
}

// The editor as a window: dragged by its title bar, resized from its lower
// corners, maximised; where it is and how big is remembered (localStorage).
interface WinBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
function useFloatingWindow(key: string) {
  const fallback = (): WinBox => ({ x: Math.max(10, window.innerWidth - 470), y: 10, w: 460, h: Math.min(900, window.innerHeight - 20) });
  const [box, setBox] = useState<WinBox>(() => {
    try {
      const b = JSON.parse(localStorage.getItem(key) ?? 'null') as WinBox | null;
      if (b && [b.x, b.y, b.w, b.h].every((v) => typeof v === 'number')) return fit(b);
    } catch {
      /* private mode: the default place */
    }
    return fallback();
  });
  const [max, setMax] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(box));
    } catch {
      /* not kept */
    }
  }, [box, key]);
  useEffect(() => {
    const onResize = () => setBox((b) => fit(b));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const drag = (e: RPointerEvent, apply: (dx: number, dy: number, b0: WinBox) => WinBox) => {
    if (e.button !== 0) return;
    const b0 = box;
    const x0 = e.clientX;
    const y0 = e.clientY;
    const move = (ev: PointerEvent) => setBox(fit(apply(ev.clientX - x0, ev.clientY - y0, b0)));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      document.body.classList.remove('wed-dragging');
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    document.body.classList.add('wed-dragging');
    e.preventDefault();
    e.stopPropagation();
  };
  return {
    max,
    toggleMax: () => setMax((m) => !m),
    style: max ? undefined : ({ left: box.x, top: box.y, width: box.w, height: box.h } as CSSProperties),
    startMove: (e: RPointerEvent) => {
      if (max || (e.target as HTMLElement).closest('button,input,select,label')) return;
      drag(e, (dx, dy, b) => ({ ...b, x: b.x + dx, y: b.y + dy }));
    },
    startResize: (e: RPointerEvent, side: 1 | -1) =>
      drag(e, (dx, dy, b) => (side > 0 ? { ...b, w: b.w + dx, h: b.h + dy } : { ...b, x: b.x + dx, w: b.w - dx, h: b.h + dy })),
  };
}
// keep the title bar on screen, whatever the window's size
function fit(b: WinBox): WinBox {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const w = Math.min(Math.max(300, b.w), W);
  const h = Math.min(Math.max(160, b.h), H);
  return { w, h, x: Math.min(Math.max(-w + 120, b.x), W - 120), y: Math.min(Math.max(0, b.y), H - 40) };
}

// ---- Ship seats: where the player and Mitchy land and stand on each ship ----
// (shipSeats.ts; the boarding cinematic in App.tsx questTravel). Pick a
// ship, pick a marker, click (or drag) on the ship to put it there.
const SAIL_BOAT = { sprite: ['   |\\', '   |_\\', ' \\____/'] };
const SEAT_COLOUR: Record<SeatKey, string> = { mitchyLand: '#ffb347', mitchyFinal: '#ffb347', playerLand: '#7fd3ff', playerFinal: '#7fd3ff' };
type ShipLook = { lines: string[]; colors?: string[]; palette?: Record<string, string> };
function ShipSeatsEditor() {
  const ships = useMemo(() => ['default', ...REFS.filter((r) => r.role === 'body' && r.category === 'boat').map((r) => r.id)], []);
  const [ship, setShip] = useState(ships[1] ?? 'default');
  const [key, setKey] = useState<SeatKey>('mitchyLand');
  const [look, setLook] = useState<ShipLook | null>(null);
  const [, bump] = useState(0);
  const [status, setStatus] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  useEffect(() => {
    let live = true;
    setLook(null);
    const ref = REFS.find((r) => r.id === ship);
    if (!ref) setLook({ lines: SAIL_BOAT.sprite });
    else void buildFromMatch(matchRefs('', ref)).then((sp) => live && setLook({ lines: sp.lines, colors: sp.colors, palette: sp.palette }));
    return () => {
      live = false;
    };
  }, [ship]);
  const seats = allShipSeats()[ship] ?? {};
  const put = (ev: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
    const y = Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height));
    setShipSeat(ship, key, { x, y });
    setStatus('unsaved');
    bump((n) => n + 1);
  };
  const cols = look ? Math.max(1, ...look.lines.map((l) => l.length)) : 1;
  return (
    <div className="wed-group">
      <div className="wed-group-name">Ship seats</div>
      <div className="wed-hint">
        Where Mitchy and the player land after jumping onto a ship, and where they then walk to and stay while sailing (each
        marker is the feet). Pick a marker, then click or drag on the ship.
      </div>
      <div className="wed-row">
        <select value={ship} onChange={(e) => setShip(e.target.value)}>
          {ships.map((s) => (
            <option key={s} value={s}>
              {s === 'default' ? 'default (other boats)' : s.replace(/^boat-/, '')}
            </option>
          ))}
        </select>
      </div>
      <div className="wed-btns wed-seat-keys">
        {SEAT_KEYS.map((k) => (
          <button key={k.key} className={key === k.key ? 'on' : ''} onClick={() => setKey(k.key)}>
            <i className={'wed-seat-dot' + (k.key.endsWith('Land') ? ' ring' : '')} style={{ borderColor: SEAT_COLOUR[k.key], background: k.key.endsWith('Land') ? 'transparent' : SEAT_COLOUR[k.key] }} />
            {k.label}
            {seats[k.key] ? '' : ' ·'}
          </button>
        ))}
      </div>
      <div className="wed-seat-stage">
        {look ? (
          <div
            ref={box}
            className="wed-seat-ship"
            style={{ fontSize: `${Math.min(14, 300 / (cols * 0.6))}px` }}
            onPointerDown={(e) => {
              drag.current = true;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              put(e);
            }}
            onPointerMove={(e) => drag.current && put(e)}
            onPointerUp={() => (drag.current = false)}
          >
            <ColoredSprite sprite={look.lines} colors={look.colors} palette={look.palette} solidCells />
            {SEAT_KEYS.map((k) => {
              const p = seats[k.key];
              if (!p) return null;
              return (
                <span
                  key={k.key}
                  className={'wed-seat-pin' + (k.key.endsWith('Land') ? ' ring' : '') + (k.key === key ? ' on' : '')}
                  style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, borderColor: SEAT_COLOUR[k.key], background: k.key.endsWith('Land') ? 'transparent' : SEAT_COLOUR[k.key] }}
                  title={k.label}
                />
              );
            })}
          </div>
        ) : (
          <div className="wed-dim">drawing the ship…</div>
        )}
      </div>
      <div className="wed-row wed-btns">
        <button
          onClick={() => {
            setShipSeat(ship, key, null);
            setStatus('unsaved');
            bump((n) => n + 1);
          }}
        >
          clear marker
        </button>
        <button
          onClick={async () => {
            setStatus('saving…');
            setStatus((await saveShipSeats()) ? 'saved' : 'save failed');
          }}
        >
          save seats
        </button>
        <span className="wed-dim">{status}</span>
      </div>
    </div>
  );
}

// ---- Seats: where the player sits on a bench (seats.ts; App.tsx sitDown) ----
// Pick a bench asset, drag the seat's area on its picture. The bottom edge is
// where the sitter's feet go, left and right how far along they can sit.
function SeatsEditor() {
  const benches = useMemo(() => ASSETS.filter((a) => a.kind === 'bench'), []);
  const [slug, setSlug] = useState(benches[0]?.slug ?? '');
  const [, bump] = useState(0);
  const [status, setStatus] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const asset = benches.find((a) => a.slug === slug);
  if (!asset) return null;
  const area = allSeats()[slug];
  const at = (ev: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height)) };
  };
  const drag = (ev: React.PointerEvent) => {
    if (!from.current) return;
    const p = at(ev);
    const a: SeatArea = { x0: from.current.x, y0: from.current.y, x1: p.x, y1: p.y };
    setSeat(slug, a);
    setStatus('unsaved');
    bump((n) => n + 1);
  };
  const cols = Math.max(1, ...asset.sprite.map((l) => l.length));
  return (
    <div className="wed-group">
      <div className="wed-group-name">Seats</div>
      <div className="wed-hint">
        Where the player sits on a bench: drag the seat's area. Its bottom edge is where they rest (their shorts end there, the legs
        hang below), its left and right ends how far along they can sit.
      </div>
      <div className="wed-row">
        <select value={slug} onChange={(e) => setSlug(e.target.value)}>
          {benches.map((a) => (
            <option key={a.slug} value={a.slug}>
              {a.label}
            </option>
          ))}
        </select>
      </div>
      <div className="wed-seat-stage">
        <div
          ref={box}
          className="wed-seat-ship"
          style={{ fontSize: `${Math.min(14, 300 / (cols * 0.5))}px` }}
          onPointerDown={(e) => {
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            from.current = at(e);
          }}
          onPointerMove={drag}
          onPointerUp={(e) => {
            drag(e);
            from.current = null;
          }}
        >
          <ColoredSprite sprite={asset.sprite} colors={asset.colors} palette={asset.palette} solidCells />
          {area && (
            <span
              className="wed-seat-area"
              style={{ left: `${area.x0 * 100}%`, top: `${area.y0 * 100}%`, width: `${(area.x1 - area.x0) * 100}%`, height: `${(area.y1 - area.y0) * 100}%` }}
            />
          )}
        </div>
      </div>
      <div className="wed-row wed-btns">
        <button
          onClick={() => {
            setSeat(slug, null);
            setStatus('unsaved');
            bump((n) => n + 1);
          }}
        >
          clear seat
        </button>
        <button
          onClick={async () => {
            setStatus('saving…');
            setStatus((await saveSeats()) ? 'saved' : 'save failed');
          }}
        >
          save seats
        </button>
        <span className="wed-dim">{status}</span>
      </div>
    </div>
  );
}

// Several objects selected (Shift+click, or a group): what can be done to all
function MultiSelection({ ed }: { ed: WorldEditor }) {
  const g = ed.selGroup;
  const grouped = (ed.doc.groups ?? []).some((x) => x.members.some((m) => ed.selection.includes(m)));
  return (
    <div className="wed-inspector">
      <div className="wed-insp-head">
        <b>{g ? g.id : `${ed.selection.length} objects selected`}</b>
        {g && <span className="wed-dim"> · {g.members.length} objects</span>}
      </div>
      <div className="wed-hint">
        {g
          ? 'Drag to move the group. Click one of them again to pick just that one.'
          : 'Drag any of them to move them all. Shift+click adds or takes away.'}
      </div>
      <div className="wed-row">
        {!g && (
          <button onClick={ed.group} title="Ctrl+G">
            group
          </button>
        )}
        {grouped && (
          <button onClick={ed.ungroup} title="Ctrl+Shift+G">
            ungroup
          </button>
        )}
        <button onClick={ed.removeSelection} title="Del">
          delete
        </button>
        <button onClick={() => ed.select(null)} title="Esc">
          deselect
        </button>
      </div>
      <CollisionControls ed={ed} ents={ed.structEnts.filter((e) => ed.selection.includes(e.id))} />
    </div>
  );
}
