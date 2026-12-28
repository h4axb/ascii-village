// The world editor's on-map layers (dev only): tile grid, the asset being
// placed, the selection box, colliders, ids and scene markers. Rendered as
// children of App.tsx's .world, so they share the camera's pan/zoom with
// the objects they point at.
import { ColoredSprite, SolidSpriteCanvas } from '../ColoredSprite';
import { MARKER_REGISTRY } from '../sceneMarkers';
import { GROUND_W, GROUND_H, TILE_CH, TILE_LN, spriteTiles, collisionBox, entityBlocksTile, footprint, startFrame, startScreenSize, startTitleUrl, START_PLAYER_FRAME, startPlayerK, startPlayerBox, islandBounds, ISLAND_COUNT } from '../world';
import { eyesOf } from '../playerEyes';
import { PlayerShadow } from '../PlayerShadow';
import * as S from '../sprites';
import type { Ent } from '../world';
import { isEditable, ISLAND_NAMES } from './useWorldEditor';
import { brushRadiusCells } from '../ground';
import { elevBrushRadiusCells } from '../elevation';
import { brushRadius } from './plantBrush';
import { ElevationOverlay, elevationOverlayOn, onOverlayToggle } from './ElevationOverlay';
import { NEW_DESIGN } from '../design';
import { useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { WorldEditor } from './useWorldEditor';

const MARKER_LABELS = new Map(
  MARKER_REGISTRY.flatMap((c) => c.groups.flatMap((g) => g.markers)).map((m) => [m.id, m.label]),
);

// The box an object's art covers on screen, in ch / em.
function artBox(e: Ent) {
  const k = e.scale ?? 1;
  const r = e.rotation ?? 0;
  if (r === 0) {
    const cw = Math.max(...e.sprite.map((l) => l.length));
    return { left: e.x * TILE_CH, top: e.y * TILE_LN, w: cw * k, h: e.sprite.length * k };
  }
  const { wT, hT } = spriteTiles(e.sprite, k, r);
  return { left: e.x * TILE_CH, top: e.y * TILE_LN, w: wT * TILE_CH, h: hT * TILE_LN };
}

function Colliders({ e, withEmpty }: { e: Ent; withEmpty: boolean }) {
  const b = collisionBox(e);
  // Mitchy blocks by his feet row (see blocked() in App.tsx), not his shape
  const feet = e.kind === 'cat' ? footprint(e) : null;
  const cells = [];
  for (let ty = b.y0; ty <= b.y1; ty++) {
    for (let tx = b.x0; tx <= b.x1; tx++) {
      const solid = feet ? ty === feet.row && tx >= feet.x0 && tx <= feet.x1 : entityBlocksTile(e, tx, ty);
      if (!solid && !withEmpty) continue;
      cells.push(
        <div
          key={`${tx},${ty}`}
          className={'wed-col-tile' + (solid ? ' solid' : '')}
          style={{ left: `${tx * TILE_CH}ch`, top: `${ty * TILE_LN}em` }}
        />,
      );
    }
  }
  return <>{cells}</>;
}

// The Start screen tab: what the start screen shows, as a frame on the map
// (in this browser window's shape), the map around it dimmed. Its handle (top-left)
// moves it, its corner zooms it; the title + buttons box and the player
// inside it are dragged where they should stand. See useWorldEditor's
// hitStart for the hit areas, which match these boxes.
// The start screen's real title and buttons (App.tsx Landing, uiOnly), laid
// out for this window and scaled into the frame: what the start screen
// shows, always as it is now
function LiveStartUi({ f, scr, children }: { f: { x: number; y: number; w: number; h: number }; scr: { w: number; h: number }; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setK(el.offsetWidth / scr.w);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [scr.w]);
  return (
    <div ref={ref} className="wed-start-live" style={{ left: `${f.x}ch`, top: `${f.y}em`, width: `${f.w}ch`, height: `${f.h}em` }}>
      {k > 0 && <div style={{ width: scr.w, height: scr.h, transform: `scale(${k})` }}>{children}</div>}
    </div>
  );
}

function StartLayer({ ed, startUi }: { ed: WorldEditor; startUi?: ReactNode }) {
  const ss = ed.startScreen;
  // what the start screen shows in this browser window
  const scr = startScreenSize();
  const f = startFrame(ss, scr);
  const p = ss.player;
  const k = startPlayerK(ss); // with the size slider
  const pb = startPlayerBox(ss);
  const fr = START_PLAYER_FRAME;
  const cols = Math.max(...fr.sprite.map((l) => l.length));
  const box = (x: number, y: number, w: number, h: number) => ({ left: `${x}ch`, top: `${y}em`, width: `${w}ch`, height: `${h}em` });
  // one cell's size here, for the player's canvas
  const probe = useRef<HTMLDivElement>(null);
  const [cell, setCell] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = probe.current;
    if (el) setCell({ w: el.offsetWidth / 100, h: el.offsetHeight / 100 });
  }, []);
  return (
    <>
      {/* the map outside the frame, dimmed: four bands round it */}
      <div className="wed-start-dim" style={box(0, 0, GROUND_W, f.y)} />
      <div className="wed-start-dim" style={box(0, f.y + f.h, GROUND_W, GROUND_H - f.y - f.h)} />
      <div className="wed-start-dim" style={box(0, f.y, f.x, f.h)} />
      <div className="wed-start-dim" style={box(f.x + f.w, f.y, GROUND_W - f.x - f.w, f.h)} />
      <div className="wed-start-frame" style={box(f.x, f.y, f.w, f.h)}>
        <div className="wed-start-handle">
          ⤧ START SCREEN · {scr.w}×{scr.h} · drag to move
        </div>
        <div className="wed-start-corner" title="drag to zoom" />
      </div>
      {startUi && <LiveStartUi f={f} scr={scr}>{startUi}</LiveStartUi>}
      {!NEW_DESIGN && (<>
      <img
        className="wed-start-logo"
        src={startTitleUrl(ss.title)}
        alt=""
        draggable={false}
        style={{
          left: `${f.title.cx - f.title.w / 2}ch`,
          top: `${f.title.cy - f.title.h / 2}em`,
          width: `${f.title.w}ch`,
          height: `${f.title.h}em`,
          rotate: `${ss.title.rotation}deg`,
        }}
      />
      {/* the subtitle: its real words, its font size in lines (1 line = 1em) */}
      <div className="wed-start-sub" style={box(f.sub.cx - f.sub.w / 2, f.sub.cy - f.sub.h / 2, f.sub.w, f.sub.h)}>
        {/* the font size on the words, not the box: it would change the box's em */}
        <span style={{ fontSize: `${f.sub.h / 1.3}em` }}>{ss.subtitle.text}</span>
      </div>
      <div className="wed-start-ui" style={box(f.ui.x, f.ui.y, f.ui.w, f.ui.h)}>
        <div className="wed-start-btn go" />
        <div className="wed-start-btn" />
        <div className="wed-start-btn" />
      </div>
      </>)}
      <div className="wed-start-player" style={{ left: `${p.x * TILE_CH}ch`, top: `${p.y * TILE_LN}em` }}>
        <PlayerShadow x={p.x} y={p.y} cx={pb.w / 2} footEm={pb.h} />
        {/* drawn as the start screen draws it (App.tsx LandingWorld) */}
        <div ref={probe} style={{ position: 'absolute', visibility: 'hidden', width: '100ch', height: '100em', lineHeight: 1 }} />
        {cell.w > 0 && (
          <SolidSpriteCanvas
            className="player-sprite"
            style={{ position: 'absolute', left: `${-((1 - k) * cols) / 2}ch`, top: `${-(1 - k) * fr.sprite.length}em`, scale: `${k}` }}
            sprite={fr.sprite}
            colors={fr.colors}
            palette={S.WALK_DOWN_PALETTE}
            eyes={eyesOf('down', fr)}
            shade={0.1}
            outline={null}
            charW={cell.w}
            lineH={cell.h}
            res={2 * k}
          />
        )}
      </div>
    </>
  );
}

// startUi: the start screen's real title + buttons for the Start screen tab's
// frame (App.tsx passes Landing uiOnly)
export function EditorWorldLayers({ ed, ents, startUi }: { ed: WorldEditor; ents: Ent[]; startUi?: ReactNode }) {
  const sel = ed.selected && !ed.selected.startsWith('marker:') ? ents.find((e) => e.id === ed.selected) : undefined;
  const g = ed.ghost;
  return (
    <>
      <div className="dev-tile-grid" style={{ width: `${GROUND_W}ch`, height: `${GROUND_H}em` }} />
      {ed.tab === 'start' && <StartLayer ed={ed} startUi={startUi} />}
      {/* the Islands tab: each island's bounds where it stands (live while dragged) */}
      {ed.tab === 'islands' &&
        Array.from({ length: ISLAND_COUNT }, (_, i) => {
          const b = islandBounds(i, ed.doc.islands);
          return (
            <div
              key={`isl-${i}`}
              className={'wed-island' + (ed.islandDrag === i ? ' on' : '')}
              style={{
                left: `${(b.cx - b.rx) * TILE_CH}ch`,
                top: `${(b.cy - b.ry) * TILE_LN}em`,
                width: `${b.rx * 2 * TILE_CH}ch`,
                height: `${b.ry * 2 * TILE_LN}em`,
              }}
            >
              <span className="wed-island-label">⤧ {ISLAND_NAMES[i] ?? `Island ${i}`}</span>
            </div>
          );
        })}

      {/* the Elevation tab: the levels on the map, and its brush */}
      {ed.tab === 'elevation' && <ElevationLayer />}
      {ed.tab === 'elevation' && ed.pointerAt && (
        <div
          className="wed-brush"
          style={{
            left: `${ed.pointerAt.wx}ch`,
            top: `${ed.pointerAt.wy}em`,
            width: `${elevBrushRadiusCells().rx * 2}ch`,
            height: `${elevBrushRadiusCells().ry * 2}em`,
          }}
        />
      )}

      {/* the Brushes tab's brush */}
      {ed.tab === 'brushes' && ed.pointerAt && (
        <div
          className="wed-brush"
          style={{ left: `${ed.pointerAt.wx}ch`, top: `${ed.pointerAt.wy}em`, width: `${brushRadius().rx * 2}ch`, height: `${brushRadius().ry * 2}em` }}
        />
      )}

      {/* the Ground tab's brush */}
      {ed.tab === 'ground' && ed.pointerAt && (
        <div
          className="wed-brush"
          style={{
            left: `${ed.pointerAt.wx}ch`,
            top: `${ed.pointerAt.wy}em`,
            width: `${brushRadiusCells().rx * 2}ch`,
            height: `${brushRadiusCells().ry * 2}em`,
          }}
        />
      )}

      {/* every collider: in the Colliders tab, or with "show every collider" */}
      {(ed.showColliders || ed.tab === 'colliders') && (
        <>
          {/* objects collide by their pixels: App.tsx draws those
              (CollisionOverlay); here only the hand-drawn walls */}
          {ents
            .filter((e) => e.kind === 'blocker')
            .map((e) => (
              <Colliders key={e.id} e={e} withEmpty={false} />
            ))}
          {(ed.doc.blockedTiles ?? []).map((k) => {
            const [tx, ty] = k.split(',').map(Number);
            return (
              <div
                key={`wall-${k}`}
                className="wed-col-tile solid wall"
                style={{ left: `${tx * TILE_CH}ch`, top: `${ty * TILE_LN}em` }}
              />
            );
          })}
          {/* the collider boxes; the selected one with its corners and x */}
          {ed.boxes.map((b) => {
            const on = ed.tab === 'colliders' && ed.selBox === b.id;
            return (
              <div
                key={b.id}
                className={'wed-cbox' + (on ? ' on' : '')}
                style={{ left: `${b.x * TILE_CH}ch`, top: `${b.y * TILE_LN}em`, width: `${b.w * TILE_CH}ch`, height: `${b.h * TILE_LN}em` }}
              >
                {on && (
                  <>
                    <i className="wed-cbox-h nw" />
                    <i className="wed-cbox-h ne" />
                    <i className="wed-cbox-h sw" />
                    <i className="wed-cbox-h se" />
                    <b className="wed-cbox-x">×</b>
                  </>
                )}
              </div>
            );
          })}
        </>
      )}

      {sel &&
        (() => {
          const b = artBox(sel);
          return (
            <div
              className="wed-sel"
              style={{ left: `${b.left}ch`, top: `${b.top}em`, width: `${b.w}ch`, height: `${b.h}em` }}
            >
              <span className="wed-sel-label">{sel.id}</span>
            </div>
          );
        })()}
      {/* several selected: each one outlined, and the group's (or the
          selection's) bounds round them all */}
      {ed.selection.length > 1 &&
        (() => {
          const boxes = ed.selection
            .map((id) => ents.find((e) => e.id === id))
            .filter((e): e is Ent => !!e)
            .map((e) => ({ id: e.id, ...artBox(e) }));
          if (!boxes.length) return null;
          const l = Math.min(...boxes.map((b) => b.left)), t = Math.min(...boxes.map((b) => b.top));
          const r = Math.max(...boxes.map((b) => b.left + b.w)), btm = Math.max(...boxes.map((b) => b.top + b.h));
          return (
            <>
              {boxes.map((b) => (
                <div key={`msel-${b.id}`} className="wed-sel wed-sel-multi" style={{ left: `${b.left}ch`, top: `${b.top}em`, width: `${b.w}ch`, height: `${b.h}em` }} />
              ))}
              <div className={'wed-group-box' + (ed.selGroup ? ' grouped' : '')} style={{ left: `${l}ch`, top: `${t}em`, width: `${r - l}ch`, height: `${btm - t}em` }}>
                <span className="wed-sel-label">{ed.selGroup ? `${ed.selGroup.id} · ${boxes.length} objects` : `${boxes.length} selected`}</span>
              </div>
            </>
          );
        })()}
      {/* one object of a group selected (drilled in): the group's bounds, faint */}
      {sel &&
        (() => {
          const g = (ed.doc.groups ?? []).find((x) => x.members.includes(sel.id));
          if (!g) return null;
          const boxes = g.members.map((id) => ents.find((e) => e.id === id)).filter((e): e is Ent => !!e).map(artBox);
          if (boxes.length < 2) return null;
          const l = Math.min(...boxes.map((b) => b.left)), t = Math.min(...boxes.map((b) => b.top));
          const r = Math.max(...boxes.map((b) => b.left + b.w)), btm = Math.max(...boxes.map((b) => b.top + b.h));
          return <div className="wed-group-box faint" style={{ left: `${l}ch`, top: `${t}em`, width: `${r - l}ch`, height: `${btm - t}em` }} />;
        })()}

      {ed.showIds &&
        ents.filter(isEditable).map((e) => (
          <div key={e.id} className="wed-id" style={{ left: `${e.x * TILE_CH}ch`, top: `${e.y * TILE_LN}em` }}>
            <span>{e.id}</span>
          </div>
        ))}

      {g &&
        (() => {
          const cw = Math.max(...g.sprite.map((l) => l.length));
          const offX = ((1 - g.scale) * cw) / 2;
          const offY = (1 - g.scale) * g.sprite.length;
          return (
            <ColoredSprite
              className="ent wed-ghost"
              style={{
                left: `${g.x * TILE_CH - offX}ch`,
                top: `${g.y * TILE_LN - offY}em`,
                scale: `${g.scale}`,
              }}
              sprite={g.sprite}
              colors={g.colors}
              bg={g.bg}
              palette={g.palette}
              solidCells={!!g.bg}
              color={g.colors ? undefined : '#c9c2b0'}
            />
          );
        })()}

      {Object.entries(ed.markers).map(([id, p]) => (
        <div
          key={id}
          className={'dev-marker-dot' + (ed.selected === `marker:${id}` ? ' wed-marker-on' : '')}
          style={{ left: `${(p.x + 0.5) * TILE_CH}ch`, top: `${(p.y + 0.5) * TILE_LN}em` }}
        >
          <span className="dev-marker-dot-circle" />
          <span className="dev-marker-dot-label">[ {MARKER_LABELS.get(id) ?? id} ]</span>
        </div>
      ))}
    </>
  );
}

function ElevationLayer() {
  const on = useSyncExternalStore(onOverlayToggle, elevationOverlayOn);
  return on ? <ElevationOverlay /> : null;
}
