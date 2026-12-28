// ---------------------------------------------------------------------------
// The world editor's Elevation tab: paint the main island's terraces (beach,
// L1, L2, L3) and where stairs or a slope join two of them (src/elevation.ts).
// Drag on the map with the brush; the rock faces, ledges and edges follow
// from the levels by themselves. "save elevation" writes
// src/data/elevation.json (dev server only). The overlay tints each level on
// the map while the tab is open (ElevationOverlay).
// ---------------------------------------------------------------------------
import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  LEVEL_NAMES,
  canRedoElevation,
  canUndoElevation,
  elevBrush,
  elevTileBlocked,
  elevationDirty,
  elevationDoc,
  elevationReport,
  markElevationSaved,
  onElevationEdit,
  redoElevation,
  revertElevation,
  undoElevation,
  type ElevTool,
  type ElevationReport,
} from '../elevation';
import { PLAYER_SPAWN, TILE_CH, TILE_LN, footprint, liveStructEnts } from '../world';
import { NEW_LAYOUT, saveUrl } from '../layout';
import { LEVEL_TINT, elevationOverlayOn, onOverlayToggle, setElevationOverlay } from './ElevationOverlay';

const ALL_TOOLS: { tool: ElevTool; label: string; hint: string; swatch?: string }[] = [
  { tool: 'beach', label: 'Beach', hint: 'the bottom: sand down at the sea', swatch: LEVEL_TINT[1] },
  { tool: 'l1', label: 'L1', hint: 'the low ground above the beach', swatch: LEVEL_TINT[2] },
  { tool: 'l2', label: 'L2', hint: 'the middle terrace (the pond)', swatch: LEVEL_TINT[3] },
  { tool: 'l3', label: 'L3', hint: 'the top plateau (the house)', swatch: LEVEL_TINT[4] },
  { tool: 'stairs', label: 'Stairs', hint: 'paint across an edge: earth steps instead of the rock face', swatch: LEVEL_TINT.stairs },
  { tool: 'slope', label: 'Slope', hint: 'paint across an edge: the levels run gently into each other', swatch: LEVEL_TINT.slope },
  { tool: 'cliff', label: 'Cliff', hint: 'paint a rock wall anywhere on land: it blocks the way; a column of it is one face, lit at its top', swatch: LEVEL_TINT.cliff },
  { tool: 'clear-conn', label: 'Clear marks', hint: 'take stairs, slopes and painted cliffs away (a stairs’ rock face comes back)' },
  { tool: 'erase', label: 'Erase level', hint: 'take the level away: the island is drawn as it was made there again' },
];
// (on the new layout the cliff brush builds every wall round its high ground: Brushes tab)
const TOOLS = ALL_TOOLS.filter((t) => !NEW_LAYOUT || t.tool !== 'cliff');

let rev = 0;
onElevationEdit(() => {
  rev += 1;
});
const subscribe = (fn: () => void) => onElevationEdit(fn);

// objects standing on a rock face (their feet on a wall tile)
function objectsOnFaces(): string[] {
  const out: string[] = [];
  for (const e of liveStructEnts()) {
    if (e.kind === 'blocker' || e.kind === 'hotspot') continue;
    const f = footprint(e);
    for (let tx = f.x0; tx <= f.x1; tx++)
      if (elevTileBlocked(tx, f.row)) {
        out.push(`${e.kind} (${e.x}, ${e.y})`);
        break;
      }
  }
  return out;
}

export function ElevationTab() {
  useSyncExternalStore(subscribe, () => rev);
  const overlay = useSyncExternalStore(onOverlayToggle, elevationOverlayOn);
  const [, bump] = useState(0);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [report, setReport] = useState<(ElevationReport & { onFaces: string[] }) | null>(null);
  const set = (patch: Partial<typeof elevBrush>) => {
    Object.assign(elevBrush, patch);
    bump((n) => n + 1);
  };
  const dirty = elevationDirty();

  // the checks, a moment after the last stroke (a whole-map flood)
  useEffect(() => {
    const t = window.setTimeout(
      () => setReport({ ...elevationReport(PLAYER_SPAWN.x * TILE_CH + 2, PLAYER_SPAWN.y * TILE_LN + 1), onFaces: objectsOnFaces() }),
      250,
    );
    return () => window.clearTimeout(t);
  }, [rev]);

  async function save() {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch(saveUrl('/__dev/save-elevation'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(elevationDoc()),
      });
      if (!res.ok) throw new Error(await res.text());
      markElevationSaved();
      setStatus({ kind: 'ok', text: 'Saved src/data/elevation.json.' });
    } catch (err) {
      setStatus({ kind: 'error', text: `Not saved: ${String(err)}` });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="wed-theme wed-ground wed-elev">
      <div className="wed-hint">
        Drag on the map to paint a level onto any island’s land. Rock faces, ledges and side edges follow by themselves:
        below every drop to the south a face as tall as the levels are apart. Paint Stairs or Slope across an edge to let
        the player walk up there; paint Cliff for a rock wall of your own wherever you want one.
      </div>
      <div className="wed-ground-tools">
        {TOOLS.map((t) => (
          <button key={t.tool} className={elevBrush.tool === t.tool ? 'on' : ''} title={t.hint} onClick={() => set({ tool: t.tool })}>
            {t.swatch && <span className="wed-elev-swatch" style={{ background: t.swatch }} />}
            {t.label}
          </button>
        ))}
      </div>
      <label className="wed-theme-slider">
        <span>brush size</span>
        <input type="range" min={0.5} max={12} step={0.1} value={elevBrush.size} onChange={(ev) => set({ size: Number(ev.target.value) })} />
        <span className="wed-dim">{elevBrush.size.toFixed(1)}</span>
      </label>
      <label className="wed-row">
        <input type="checkbox" checked={overlay} onChange={(ev) => setElevationOverlay(ev.target.checked)} />
        <span>show the levels on the map</span>
      </label>
      {report && (
        <div className="wed-elev-checks">
          <div className="wed-dim">
            {[1, 2, 3, 4].map((l) => `${LEVEL_NAMES[l]} ${report.cells[l]}`).join(' · ')} cells
          </div>
          <div className={report.unreachable ? 'wed-elev-warn' : 'wed-elev-ok'}>
            {report.unreachable ? `${report.unreachable} cells can't be reached from the start` : 'every level can be reached'}
            {report.unreachableAt &&
              ` (e.g. tile ${Math.floor(report.unreachableAt.x / TILE_CH)}, ${Math.floor(report.unreachableAt.y / TILE_LN)})`}
          </div>
          <div className={report.l3NextToL1 ? 'wed-elev-warn' : 'wed-elev-ok'}>
            {report.l3NextToL1 ? `L3 touches L1 directly at ${report.l3NextToL1} cells (put an L2 terrace between)` : 'L3 never touches L1 directly'}
          </div>
          <div className={report.onFaces.length ? 'wed-elev-warn' : 'wed-elev-ok'}>
            {report.onFaces.length ? `on a rock face: ${report.onFaces.slice(0, 4).join(', ')}${report.onFaces.length > 4 ? ' …' : ''}` : 'no object stands on a rock face'}
          </div>
        </div>
      )}
      <div className="wed-row wed-theme-foot">
        <button onClick={undoElevation} disabled={!canUndoElevation()} title="undo the last stroke">
          undo
        </button>
        <button onClick={redoElevation} disabled={!canRedoElevation()}>
          redo
        </button>
        <button className="wed-save" onClick={save} disabled={saving || !dirty}>
          {saving ? 'saving…' : 'save elevation'}
        </button>
        <button onClick={revertElevation} disabled={!dirty} title="back to the saved levels">
          revert
        </button>
        {dirty && <span className="wed-dim">unsaved changes</span>}
      </div>
      {status && <div className={'wed-status ' + status.kind}>{status.text}</div>}
    </div>
  );
}
