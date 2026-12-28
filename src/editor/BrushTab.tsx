// ---------------------------------------------------------------------------
// The world editor's Brushes tab: cliffs and paths (the new layout), tall grass, the blend from high to lower
// ground, the edge of grass and sand, and bushes, each a brush of its own with
// its own values (plantBrush.ts, ../terrainStrokes.ts). Drag on the map to
// paint. Undo (Ctrl+Z), save (Ctrl+S) and discard are the world document's; the
// cliff brush paints the terraces (../elevation.ts), which have their own undo.
// ---------------------------------------------------------------------------
import { useState, useSyncExternalStore } from 'react';
import { BRUSHES, CLIFF_TOOLS, PATH_ENDS, PATH_WIDTHS, brushDef, brushState } from './plantBrush';
import { canRedoElevation, canUndoElevation, elevBrush, elevationDirty, onElevationEdit, redoElevation, revertElevation, undoElevation } from '../elevation';
import { strokesOf } from '../terrainStrokes';
import type { WorldEditor } from './useWorldEditor';

let rev = 0;
onElevationEdit(() => {
  rev += 1;
});
function CliffBrush({ ed, redraw }: { ed: WorldEditor; redraw: () => void }) {
  useSyncExternalStore(onElevationEdit, () => rev);
  if (!CLIFF_TOOLS.some((t) => t.tool === elevBrush.tool)) elevBrush.tool = 'l2';
  elevBrush.size = brushState.values.cliff.size;
  return (
    <>
      <div className="wed-ground-tools">
        {CLIFF_TOOLS.map((t) => (
          <button key={t.tool} className={elevBrush.tool === t.tool ? 'on' : ''} title={t.hint} onClick={() => { elevBrush.tool = t.tool; redraw(); }}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="wed-hint">{CLIFF_TOOLS.find((t) => t.tool === elevBrush.tool)!.hint}</div>
      <label className="wed-theme-slider">
        <span>brush size</span>
        <input type="range" aria-label="brush size" min={0.5} max={12} step={0.1} value={elevBrush.size} onChange={(ev) => { brushState.values.cliff.size = elevBrush.size = Number(ev.target.value); redraw(); }} />
        <span className="wed-dim">{elevBrush.size.toFixed(1)}</span>
      </label>
      <div className="wed-row wed-theme-foot">
        <button onClick={undoElevation} disabled={!canUndoElevation()} title="undo the last cliff stroke">undo</button>
        <button onClick={redoElevation} disabled={!canRedoElevation()}>redo</button>
        <button className="wed-save" onClick={() => void ed.save()} disabled={!elevationDirty()}>save cliffs</button>
        <button onClick={revertElevation} disabled={!elevationDirty()} title="back to the saved cliffs">revert</button>
        {elevationDirty() && <span className="wed-dim">unsaved changes</span>}
      </div>
    </>
  );
}

export function BrushTab({ ed }: { ed: WorldEditor }) {
  const [, bump] = useState(0);
  const redraw = () => bump((n) => n + 1);
  const def = brushDef(brushState.tool);
  const v = brushState.values[brushState.tool];
  const count = ed.doc.added.filter((a) => a.id.startsWith('paint-')).length;
  return (
    <div className="wed-theme wed-ground wed-brushes">
      <div className="wed-ground-tools">
        {BRUSHES.map((b) => (
          <button key={b.id} className={brushState.tool === b.id ? 'on' : ''} title={b.hint} onClick={() => { brushState.tool = b.id; redraw(); }}>
            {b.label}
          </button>
        ))}
      </div>
      {def.id === 'cliff' ? <><div className="wed-hint">{def.hint}</div><CliffBrush ed={ed} redraw={redraw} /></> : <>
      <div className="wed-ground-tools">
        <button className={!brushState.erase && (def.id !== 'path' || brushState.pathMode === 'draw') ? 'on' : ''} onClick={() => { brushState.erase = false; brushState.pathMode = 'draw'; redraw(); }}>
          Paint
        </button>
        {def.id === 'path' && (
          <button className={!brushState.erase && brushState.pathMode === 'width' ? 'on' : ''} title="drag along a path that is there: it takes the width set below, softly" onClick={() => { brushState.erase = false; brushState.pathMode = 'width'; redraw(); }}>
            Width
          </button>
        )}
        <button
          className={brushState.erase ? 'on' : ''}
          title={def.id === 'height' ? 'back to the standard blend' : def.id === 'path' ? 'takes the path away under the brush; cut in the middle it becomes two' : def.id === 'edge' ? 'back to the standard edge; takes the grass along it away' : `takes ${def.label.toLowerCase()} away under the brush, wherever it came from`}
          onClick={() => { brushState.erase = true; redraw(); }}
        >
          Erase
        </button>
      </div>
      <div className="wed-hint">{def.hint}</div>
      {def.id === 'path' && !brushState.erase && (
        <div className="wed-ground-tools" aria-label="width">
          {PATH_WIDTHS.map((p) => (
            <button key={p.label} className={Math.abs(v.width - p.w) < 0.005 ? 'on' : ''} title={p.hint} onClick={() => { v.width = p.w; redraw(); }}>
              {p.label}
            </button>
          ))}
        </div>
      )}
      {def.id === 'path' && !brushState.erase && brushState.pathMode === 'draw' && ([0, 1] as const).map((e) => (
        <label key={e} className="wed-row">
          <span>{e ? 'ends' : 'starts'}</span>
          <select value={brushState.ends[e]} onChange={(ev) => { brushState.ends[e] = ev.target.value as (typeof brushState.ends)[0]; redraw(); }}>
            {PATH_ENDS.map((q) => <option key={q.id} value={q.id} title={q.hint}>{q.label}</option>)}
          </select>
        </label>
      ))}
      {def.params.map((p) => (
        <label key={p.key} className="wed-theme-slider" title={p.hint}>
          <span>{p.label}</span>
          <input type="range" aria-label={p.label} min={p.min} max={p.max} step={p.step} value={v[p.key]} onChange={(ev) => { v[p.key] = Number(ev.target.value); redraw(); }} />
          <span className="wed-dim">{v[p.key].toFixed(p.step < 0.1 ? 2 : 1)}</span>
        </label>
      ))}
      {def.shapes && def.shapes.length > 1 && (
        <div className="wed-ground-tools" aria-label="shapes">
          {def.shapes.map((s) => {
            const on = !brushState.off.includes(s.slug);
            return (
              <button key={s.slug} className={on ? 'on' : ''} title={on ? 'click to leave this shape out' : 'click to plant this shape too'} onClick={() => { brushState.off = on ? [...brushState.off, s.slug] : brushState.off.filter((x) => x !== s.slug); redraw(); }}>
                {s.label}
              </button>
            );
          })}
        </div>
      )}
      {def.id !== 'height' && def.id !== 'path' && (
        <div className="wed-row">
          <span title="another seed: other spots, shapes and sizes from the same values">seed {brushState.seed}</span>
          <button onClick={() => { brushState.seed = (brushState.seed % 99) + 1; redraw(); }}>new seed</button>
        </div>
      )}
      <div className="wed-row wed-theme-foot">
        <button onClick={ed.undo} disabled={!ed.canUndo} title="Ctrl+Z">undo</button>
        <button onClick={ed.redo} disabled={!ed.canRedo} title="Ctrl+Y">redo</button>
        <button onClick={ed.repaintStroke} disabled={!ed.canRepaintStroke} title="takes the last stroke back and paints it again with the values and the seed as they are now">
          repaint last stroke
        </button>
        <span className="wed-dim">{def.id === 'path' ? `${strokesOf(ed.doc).filter((s) => s.tool === 'path').length} paths` : `${count} painted plants`}</span>
      </div>
      </>}
    </div>
  );
}
