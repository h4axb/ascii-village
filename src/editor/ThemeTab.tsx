// ---------------------------------------------------------------------------
// The world editor's Theme tab: the environment's colours (src/theme.ts),
// edited live. A preset holds a colour grade (saturation, brightness,
// contrast, warmth, a tint) and every named swatch; the world repaints as you
// drag. "save theme" writes src/data/theme.json (dev server only), and the
// game uses the preset that was selected when it was saved.
// ---------------------------------------------------------------------------
import { useState, useSyncExternalStore } from 'react';
import {
  SWATCH_GROUPS,
  NEUTRAL_GRADE,
  activePresetName,
  addPreset,
  currentPreset,
  deletePreset,
  markThemeSaved,
  onThemeEdit,
  revertTheme,
  selectPreset,
  setCharacterSaturation,
  setStoneLook,
  setGroundShadow,
  setPondLook,
  setCloudLook,
  CLOUD_DEFAULT,
  setGrade,
  setSwatch,
  themeColor,
  themeDirty,
  themeDoc,
  themeForSave,
  themeRevision,
  type Grade,
} from '../theme';

const SLIDERS: { key: keyof Grade; label: string; min: number; max: number; step: number }[] = [
  { key: 'saturation', label: 'saturation', min: 0, max: 2, step: 0.01 },
  { key: 'brightness', label: 'brightness', min: 0.5, max: 1.5, step: 0.01 },
  { key: 'contrast', label: 'contrast', min: 0.5, max: 1.5, step: 0.01 },
  { key: 'warmth', label: 'warmth', min: -1, max: 1, step: 0.01 },
  { key: 'tintAmount', label: 'tint amount', min: 0, max: 1, step: 0.01 },
];

export function ThemeTab() {
  useSyncExternalStore(onThemeEdit, themeRevision);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const preset = currentPreset();
  const g = preset.grade;
  const names = Object.keys(themeDoc().presets);
  const dirty = themeDirty();

  async function save() {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch('/__dev/save-theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(themeForSave()),
      });
      if (!res.ok) throw new Error(await res.text());
      markThemeSaved();
      setStatus({ kind: 'ok', text: `Saved src/data/theme.json (the game uses "${activePresetName()}").` });
    } catch (err) {
      setStatus({ kind: 'error', text: `Not saved: ${String(err)}` });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="wed-theme">
      <div className="wed-hint">
        The world's nature colours, live. The grade applies to every swatch below; the house, shop, Mitchy, the pond and the
        player keep their own colours.
      </div>

      <div className="wed-row">
        <label className="wed-field wed-grow">
          <span>preset</span>
          <select value={activePresetName()} onChange={(ev) => selectPreset(ev.target.value)}>
            {names.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <span className="wed-btns">
          <button
            title="a new preset, starting from this one"
            onClick={() => {
              const n = window.prompt('Name of the new preset', `${activePresetName()} copy`)?.trim();
              if (n && !themeDoc().presets[n]) addPreset(n);
            }}
          >
            + new
          </button>
          <button
            className="wed-danger"
            disabled={names.length <= 1}
            title="delete this preset"
            onClick={() => window.confirm(`Delete the preset "${activePresetName()}"?`) && deletePreset(activePresetName())}
          >
            delete
          </button>
        </span>
      </div>

      <div className="wed-group">
        <div className="wed-group-name">
          Grade
          <button className="wed-theme-reset" onClick={() => setGrade({ ...NEUTRAL_GRADE, tint: g.tint })}>
            reset
          </button>
        </div>
        {SLIDERS.map((sl) => (
          <label key={sl.key} className="wed-theme-slider">
            <span>{sl.label}</span>
            <input
              type="range"
              min={sl.min}
              max={sl.max}
              step={sl.step}
              value={g[sl.key] as number}
              onChange={(ev) => setGrade({ [sl.key]: Number(ev.target.value) })}
            />
            <span className="wed-dim">{(g[sl.key] as number).toFixed(2)}</span>
          </label>
        ))}
        <label className="wed-theme-slider">
          <span>tint colour</span>
          <input type="color" value={g.tint} onChange={(ev) => setGrade({ tint: ev.target.value })} />
          <span className="wed-dim">{g.tint}</span>
        </label>
      </div>

      <div className="wed-group">
        <div className="wed-group-name">
          Characters
          <button
            className="wed-theme-reset"
            onClick={() => {
              setCharacterSaturation('player', 1);
              setCharacterSaturation('mitchy', 1);
            }}
          >
            reset
          </button>
        </div>
        {(['player', 'mitchy'] as const).map((who) => {
          const v = preset.characters?.[who] ?? 1;
          return (
            <label key={who} className="wed-theme-slider">
              <span>{who === 'player' ? 'player saturation' : 'Mitchy saturation'}</span>
              <input
                type="range"
                min={0}
                max={2}
                step={0.01}
                value={v}
                onChange={(ev) => setCharacterSaturation(who, Number(ev.target.value))}
              />
              <span className="wed-dim">{v.toFixed(2)}</span>
            </label>
          );
        })}
      </div>

      <div className="wed-group">
        <div className="wed-group-name">
          Pond
          <button className="wed-theme-reset" onClick={() => setPondLook({ saturation: 1, brightness: 1, tintAmount: 0, speed: 1 })}>
            reset
          </button>
        </div>
        {(['saturation', 'brightness', 'tintAmount'] as const).map((key) => {
          const v = preset.pond?.[key] ?? (key === 'tintAmount' ? 0 : 1);
          return (
            <label key={key} className="wed-theme-slider">
              <span>{key === 'tintAmount' ? 'pond tint' : `pond ${key}`}</span>
              <input type="range" min={0} max={key === 'tintAmount' ? 1 : 2} step={0.01} value={v} onChange={(ev) => setPondLook({ [key]: Number(ev.target.value) })} />
              <span className="wed-dim">{v.toFixed(2)}</span>
            </label>
          );
        })}
        <label className="wed-theme-slider">
          <span>water speed</span>
          <input type="range" min={0} max={3} step={0.05} value={preset.pond?.speed ?? 1} onChange={(ev) => setPondLook({ speed: Number(ev.target.value) })} />
          <span className="wed-dim">{(preset.pond?.speed ?? 1).toFixed(2)}</span>
        </label>
        <label className="wed-theme-slider">
          <span>pond tint colour</span>
          <input type="color" value={preset.pond?.tint ?? '#5aa0c8'} onChange={(ev) => setPondLook({ tint: ev.target.value })} />
          <span className="wed-dim">{preset.pond?.tint ?? '#5aa0c8'}</span>
        </label>
      </div>

      <div className="wed-group">
        <div className="wed-group-name">
          Cloud shadows
          <button className="wed-theme-reset" onClick={() => setCloudLook({ ...CLOUD_DEFAULT })}>
            reset
          </button>
        </div>
        <label className="wed-row">
          <input type="checkbox" checked={preset.clouds?.on ?? CLOUD_DEFAULT.on} onChange={(ev) => setCloudLook({ on: ev.target.checked })} />
          <span>clouds drift over the island</span>
        </label>
        {(
          [
            ['strength', 'shade', 0, 2, 0.05, 'how dark the shadows are'],
            ['softness', 'soft edge', 0, 2, 0.05, 'how wide the stepped edge is; 0 = a hard edge'],
            ['roughness', 'ragged outline', 0, 2, 0.05, '0 = smooth round lobes'],
            ['morph', 'shape change', 0, 5, 0.1, 'how fast a cloud changes its shape; 0 = never'],
            ['size', 'size', 0.5, 2, 0.05, '1 = about 4 players wide'],
            ['sizeSpread', 'size variety', 0, 2, 0.05, '0 = all the same size'],
            ['density', 'how many', 0.2, 3, 0.05, '1 = about one on screen on average'],
            ['weather', 'busy / quiet spells', 0, 1.5, 0.05, '0 = always about as many'],
            ['pairs', 'pairs', 0, 1, 0.01, 'the chance that a cloud brings a companion'],
            ['speed', 'speed', 0, 4, 0.05, '0 = still'],
            ['speedSpread', 'speed variety', 0, 3, 0.05, '0 = all equally fast'],
            ['direction', 'direction (°)', 0, 360, 1, '0 = toward the east, 90 = toward the south'],
          ] as const
        ).map(([key, label, min, max, step, title]) => {
          const v = preset.clouds?.[key] ?? CLOUD_DEFAULT[key];
          return (
            <label key={key} className="wed-theme-slider" title={title}>
              <span>{label}</span>
              <input type="range" min={min} max={max} step={step} value={v} onChange={(ev) => setCloudLook({ [key]: Number(ev.target.value) })} />
              <span className="wed-dim">{key === 'direction' ? Math.round(v) : v.toFixed(2)}</span>
            </label>
          );
        })}
        <label className="wed-theme-slider">
          <span>shade colour</span>
          <input type="color" value={preset.clouds?.colour ?? CLOUD_DEFAULT.colour} onChange={(ev) => setCloudLook({ colour: ev.target.value })} />
          <span className="wed-dim">{preset.clouds?.colour ?? CLOUD_DEFAULT.colour}</span>
        </label>
      </div>

      <div className="wed-group">
        <div className="wed-group-name">
          Ground shadow
          <button className="wed-theme-reset" onClick={() => setGroundShadow(1)}>
            reset
          </button>
        </div>
        <label className="wed-theme-slider" title="the darker, ragged ring of ground around every object's foot">
          <span>shade around objects</span>
          <input type="range" min={0} max={2} step={0.05} value={preset.groundShadow ?? 1} onChange={(ev) => setGroundShadow(Number(ev.target.value))} />
          <span className="wed-dim">{(preset.groundShadow ?? 1).toFixed(2)}</span>
        </label>
      </div>

      <div className="wed-group">
        <div className="wed-group-name">
          Stones
          <button className="wed-theme-reset" onClick={() => setStoneLook({ saturation: 1, brightness: 1 })}>
            reset
          </button>
        </div>
        {(['saturation', 'brightness'] as const).map((key) => {
          const v = preset.stones?.[key] ?? 1;
          return (
            <label key={key} className="wed-theme-slider">
              <span>{`stone ${key}`}</span>
              <input type="range" min={0} max={2} step={0.01} value={v} onChange={(ev) => setStoneLook({ [key]: Number(ev.target.value) })} />
              <span className="wed-dim">{v.toFixed(2)}</span>
            </label>
          );
        })}
      </div>

      {SWATCH_GROUPS.map((grp) => (
        <details key={grp.title} className="wed-group" open={grp.title === 'Grass' || grp.title === 'Grass halm' || grp.title === 'Stones' || grp.title === 'Water'}>
          <summary className="wed-group-name">{grp.title}</summary>
          {grp.swatches.map(([name, label]) => (
            <label key={name} className="wed-theme-swatch" title={name}>
              <input type="color" value={preset.swatches[name] ?? '#000000'} onChange={(ev) => setSwatch(name, ev.target.value)} />
              <span>{label}</span>
              {/* what the game draws: the swatch through the grade */}
              <span className="wed-theme-chip" style={{ background: themeColor(name) }} title={`graded: ${themeColor(name)}`} />
              {/* typed hex: applied once it is a full #rrggbb (re-keyed so a
                  picker change shows here too) */}
              <input
                key={preset.swatches[name]}
                className="wed-theme-hex"
                defaultValue={preset.swatches[name] ?? ''}
                spellCheck={false}
                onChange={(ev) => /^#[0-9a-fA-F]{6}$/.test(ev.target.value) && setSwatch(name, ev.target.value.toLowerCase())}
              />
            </label>
          ))}
        </details>
      ))}

      <div className="wed-row wed-theme-foot">
        <button className="wed-save" onClick={save} disabled={saving || !dirty}>
          {saving ? 'saving…' : 'save theme'}
        </button>
        <button onClick={revertTheme} disabled={!dirty} title="back to the saved theme">
          revert
        </button>
        {dirty && <span className="wed-dim">unsaved changes</span>}
      </div>
      {status && <div className={'wed-status ' + status.kind}>{status.text}</div>}
    </div>
  );
}
