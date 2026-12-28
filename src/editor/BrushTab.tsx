// ---------------------------------------------------------------------------
// The world editor's Brushes tab: tall grass, the blend from high to lower
// ground, the edge of grass and sand, and bushes, each a brush of its own with
// its own values (plantBrush.ts, ../terrainStrokes.ts). Drag on the map to
// paint. Undo (Ctrl+Z), save (Ctrl+S) and discard are the world document's.
// ---------------------------------------------------------------------------
import { useState } from 'react';
import { BRUSHES, brushDef, brushState } from './plantBrush';
import type { WorldEditor } from './useWorldEditor';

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
      <div className="wed-ground-tools">
        <button className={brushState.erase ? '' : 'on'} onClick={() => { brushState.erase = false; redraw(); }}>
          Paint
        </button>
        <button
          className={brushState.erase ? 'on' : ''}
          title={def.id === 'height' ? 'back to the standard blend' : def.id === 'edge' ? 'back to the standard edge; takes the grass along it away' : `takes ${def.label.toLowerCase()} away under the brush, wherever it came from`}
          onClick={() => { brushState.erase = true; redraw(); }}
        >
          Erase
        </button>
      </div>
      <div className="wed-hint">{def.hint}</div>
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
      {def.id !== 'height' && (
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
        <span className="wed-dim">{count} painted plants</span>
      </div>
    </div>
  );
}
