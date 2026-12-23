// The world editor's Wasser tab: the shore water's numbers (src/shoreWater.ts),
// changed live while the sea moves behind the window, saved to
// src/data/shoreWater.json.
import { useState } from 'react';
import { SHORE_WATER, SHORE_WATER_DEFAULTS, shoreWaterChanged, type ShoreWaterParams } from '../shoreWater';
import savedOnDisk from '../data/shoreWater.json';

type Key = keyof ShoreWaterParams;
const GROUPS: [string, [Key, string, number, number, number][]][] = [
  [
    'Gesamt',
    [
      ['tempo', 'Gesamttempo', 0.25, 2, 0.05],
      ['height', 'Wellenhöhe gesamt', 0, 2, 0.05],
    ],
  ],
  [
    'Wellenfeld',
    [
      ['period', 'Wellenperiode (s)', 4, 16, 0.5],
      ['slant', 'Schräg einlaufen (rollt die Küste entlang)', 0.05, 1.2, 0.05],
      ['dVar', 'Unruhe der Wellenfront', 0, 0.6, 0.02],
      ['lambda', 'Abstand der Kämme', 0.1, 0.6, 0.01],
      ['slowdown', 'Abbremsen im Flachen', 0.2, 1, 0.05],
      ['jitter', 'Unregelmäßiger Takt', 0, 0.4, 0.02],
    ],
  ],
  [
    'Welle am Strand',
    [
      ['runup', 'Wie weit den Sand hoch', 0, 0.08, 0.002],
      ['backwash', 'Wie weit zurück', 0, 0.06, 0.002],
      ['uprush', 'Anteil Hochlaufen', 0.15, 0.6, 0.01],
      ['swashLen', 'Dauer einer Welle (× Periode)', 0.8, 1.6, 0.05],
      ['soft', 'Weiches Überlappen der Wellen', 0.001, 0.02, 0.001],
      ['setLen', 'Wellen pro Set', 2, 9, 1],
      ['setAmp', 'Unterschied groß/klein', 0, 0.8, 0.05],
      ['rand', 'Zufall Höhe je Welle', 0, 0.5, 0.05],
      ['alongVar', 'Höhe ändert sich entlang der Küste', 0, 0.8, 0.05],
      ['tScale', 'Größe der Zungen', 4, 30, 1],
      ['tAmp', 'Stärke der Zungen', 0, 0.03, 0.001],
      ['sheen', 'Wasserfilm auf dem Sand', 0, 0.5, 0.02],
      ['shimmer', 'Schimmern im Wasserfilm', 0, 1, 0.05],
    ],
  ],
  [
    'Schaum',
    [
      ['fAmount', 'Menge', 0, 3, 0.05],
      ['fLife', 'Lebensdauer (s)', 1, 12, 0.25],
      ['fIn', 'Einblenden (s)', 0.05, 2, 0.05],
      ['fOut', 'Ausblenden (s)', 0.2, 4, 0.1],
      ['carry', 'Vom Wasser mitgenommen', 0, 1.3, 0.05],
      ['sway', 'Seitliches Treiben', 0, 1.5, 0.05],
      ['edge', 'Schaumkante an der Wasserlinie', 0, 1.5, 0.05],
      ['fOpacity', 'Deckkraft', 0.1, 1, 0.05],
      ['fFill', 'Weiße Fläche bei viel Schaum', 0, 0.8, 0.05],
      ['markLife', 'Spülsaum bleibt liegen (s)', 0.5, 10, 0.25],
    ],
  ],
  [
    'Steine im Wasser',
    [
      ['rSplash', 'Schaum, der um den Stein läuft', 0, 2, 0.05],
      ['rWrap', 'Zeit, bis der Schaum hinten ist (s)', 0.2, 3, 0.05],
      ['rSpray', 'Spritzer beim Aufprall', 0, 2, 0.05],
      ['rSprayDist', 'Wie weit die Spritzer fliegen (Zellen)', 0.5, 4, 0.1],
      ['rDrain', 'Abtropfen, wenn die Welle zurückläuft', 0, 1.5, 0.05],
      ['rWake', 'Schaumspur hinter dem Stein', 0, 1.5, 0.05],
      ['rVar', 'Jede Welle anders stark', 0, 1, 0.05],
      ['rRing', 'Breite des Schaumrings (Zellen)', 0.5, 3, 0.1],
      ['rLap', 'Leises Schwappen dazwischen', 0, 1, 0.05],
      ['rLee', 'Ruhige Zone hinter dem Stein', 0, 1, 0.05],
      ['rWet', 'Stein wird nass', 0, 0.6, 0.02],
      ['rDecay', 'Schaum klingt ab in (s)', 0.3, 3, 0.1],
    ],
  ],
  [
    'Steg: Wellenringe um die Pfähle',
    [
      ['pRing', 'Wellenringe um die Pfähle', 0, 2, 0.05],
      ['pReach', 'Wie weit die Ringe laufen', 0.3, 2.5, 0.05],
      ['pEvery', 'Neuer Ring alle (s)', 0.5, 8, 0.1],
      ['pLife', 'Ein Ring lebt (s)', 0.8, 6, 0.1],
      ['pCollar', 'Schwappen direkt am Pfahl', 0, 2, 0.05],
      ['pHit', 'Schaum, wenn eine Welle anschlägt', 0, 2, 0.05],
      ['pSpray', 'Spritzer beim Anschlagen', 0, 3, 0.05],
      ['pSunk', 'Pfahl unter Wasser sichtbar', 0, 1, 0.02],
      ['pSway', 'Pfahl schwankt unter Wasser', 0, 3, 0.1],
      ['pShade', 'Schatten des Stegs auf dem Wasser', 0, 0.8, 0.02],
    ],
  ],
  [
    'Boot: Wellenringe und Kielwasser',
    [
      ['bRing', 'Wellenringe um das Boot', 0, 2, 0.05],
      ['bReach', 'Wie weit die Ringe laufen', 0.3, 2.5, 0.05],
      ['bCollar', 'Schaum am Rumpf', 0, 2, 0.05],
      ['bHit', 'Schaum, wenn eine Welle anschlägt', 0, 2, 0.05],
      ['bSpray', 'Spritzer beim Anschlagen', 0, 3, 0.05],
      ['bBow', 'Bugwelle beim Fahren', 0, 2, 0.05],
      ['bWake', 'Kielwasser: Menge', 0, 3, 0.05],
      ['bSpread', 'Kielwasser: Breite', 0.2, 2.5, 0.05],
      ['bWakeLife', 'Kielwasser: bleibt (× Zeit)', 0.3, 3, 0.05],
    ],
  ],
  [
    'Kämme draußen',
    [
      ['crest', 'Breite der Kämme', 0.02, 0.3, 0.01],
      ['sVis', 'Sichtbarkeit', 0, 0.6, 0.01],
      ['shoal', 'Werden zum Ufer heller', 0, 2, 0.05],
      ['sBreak', 'Kämme in Stücke', 0, 1, 0.05],
      ['sFar', 'Beginnt draußen', 0.1, 0.5, 0.01],
      ['breakZone', 'Brandungszone (Kamm → Schaum)', 0.01, 0.12, 0.005],
    ],
  ],
  [
    'Nasser Sand',
    [
      ['wet', 'Dunkler', 0, 0.5, 0.02],
      ['dry', 'Trocknet in (s)', 1, 15, 0.5],
    ],
  ],
  [
    'Lichtglitzer',
    [
      ['cSpeed', 'Drift-Tempo', 0, 2, 0.05],
      ['cDensity', 'Weniger Glitzer', -0.1, 0.35, 0.01],
      ['cBright', 'Helligkeit', 0, 2, 0.05],
    ],
  ],
];
// the Wasser-Labor's presets ("Sommerbrise" is the default)
const PRESETS: Record<string, Partial<ShoreWaterParams>> = {
  Sommerbrise: SHORE_WATER_DEFAULTS,
  Friedlich: {
    tempo: 1, height: 1, cSpeed: 0.6, cDensity: 0.16, cBright: 0.8, period: 9, slant: 0.55, dVar: 0.22, lambda: 0.26, slowdown: 0.5, jitter: 0.15,
    crest: 0.1, sVis: 0.14, shoal: 1, sBreak: 0.5, sFar: 0.32, breakZone: 0.05, runup: 0.03, backwash: 0.018, uprush: 0.32, swashLen: 1.15, soft: 0.006,
    setLen: 5, setAmp: 0.3, rand: 0.18, alongVar: 0.4, tScale: 14, tAmp: 0.01, sheen: 0.18, shimmer: 0.5, fAmount: 1, fLife: 5, fIn: 0.35, fOut: 1.6,
    carry: 0.9, sway: 0.5, edge: 0.8, fOpacity: 0.9, fFill: 0.35, markLife: 3.5, wet: 0.14, dry: 6,
    rSplash: 1.2, rWrap: 0.8, rSpray: 1, rSprayDist: 1.8, rDrain: 0.7, rWake: 0.6, rVar: 0.5, rRing: 1.4, rLap: 0.35, rLee: 0.6, rWet: 0.25, rDecay: 1,
  },
  'Wie früher': {
    tempo: 1, height: 1, cSpeed: 1, cDensity: 0, cBright: 1, period: 6.5, slant: 0.1, dVar: 0.05, lambda: 0.26, slowdown: 0.5, jitter: 0,
    crest: 0.1, sVis: 0, shoal: 0, sBreak: 0.5, sFar: 0.3, breakZone: 0.03, runup: 0.022, backwash: 0.016, uprush: 0.3, swashLen: 1, soft: 0.002,
    setLen: 5, setAmp: 0, rand: 0, alongVar: 0, tScale: 13, tAmp: 0.007, sheen: 0, shimmer: 0, fAmount: 0.3, fLife: 3, fIn: 0.1, fOut: 0.4,
    carry: 0.8, sway: 0.1, edge: 1, fOpacity: 0.45, fFill: 0, markLife: 1, wet: 0.1, dry: 4.5,
    rSplash: 0.3, rWrap: 0.8, rSpray: 0, rSprayDist: 1.8, rDrain: 0, rWake: 0, rVar: 0.5, rRing: 1.4, rLap: 0.15, rLee: 0, rWet: 0, rDecay: 1,
  },
};
let saved: ShoreWaterParams = { ...SHORE_WATER_DEFAULTS, ...(savedOnDisk as Partial<ShoreWaterParams>) };
const fmt = (v: number) => String(+v.toFixed(3));

export function WaterTab() {
  const [, bump] = useState(0);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<ShoreWaterParams>) => {
    Object.assign(SHORE_WATER, patch);
    shoreWaterChanged();
    bump((n) => n + 1);
  };
  const dirty = (Object.keys(SHORE_WATER) as Key[]).some((k) => SHORE_WATER[k] !== saved[k]);
  async function save() {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch('/__dev/save-shore-water', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(SHORE_WATER) });
      if (!res.ok) throw new Error(await res.text());
      saved = { ...SHORE_WATER };
      setStatus({ kind: 'ok', text: 'Gespeichert: src/data/shoreWater.json (im Verlauf abgelegt).' });
    } catch (err) {
      setStatus({ kind: 'error', text: `Nicht gespeichert: ${String(err)}` });
    } finally {
      setSaving(false);
    }
  }
  const presetOn = (p: Partial<ShoreWaterParams>) => (Object.keys(p) as Key[]).every((k) => Math.abs(SHORE_WATER[k] - (p[k] as number)) < 1e-9);
  return (
    <div className="wed-theme wed-water">
      <div className="wed-hint">Die Wellen im Spiel ändern sich sofort. „Wasser speichern“ schreibt die Werte in die Datei, jeder Stand landet im Verlauf.</div>
      <div className="wed-row">
        {Object.entries(PRESETS).map(([name, p]) => (
          <button key={name} className={presetOn(p) ? 'on' : ''} onClick={() => set(p)}>
            {name}
          </button>
        ))}
      </div>
      {GROUPS.map(([title, rows], gi) => (
        <details key={title} className="wed-water-group" open={gi < 4}>
          <summary>{title}</summary>
          {rows.map(([k, label, min, max, step]) => (
            <label key={k} className="wed-theme-slider wed-water-slider" title={k}>
              <span>{label}</span>
              <input type="range" min={min} max={max} step={step} value={SHORE_WATER[k]} onChange={(ev) => set({ [k]: Number(ev.target.value) })} />
              <span className="wed-dim">{fmt(SHORE_WATER[k])}</span>
            </label>
          ))}
        </details>
      ))}
      <div className="wed-row wed-theme-foot">
        <button className="wed-save" onClick={save} disabled={saving || !dirty}>
          {saving ? 'speichert…' : 'Wasser speichern'}
        </button>
        <button onClick={() => set(saved)} disabled={!dirty} title="zurück zum gespeicherten Stand">
          zurücksetzen
        </button>
        {dirty && <span className="wed-dim">ungespeichert</span>}
      </div>
      {status && <div className={'wed-status ' + status.kind}>{status.text}</div>}
    </div>
  );
}
