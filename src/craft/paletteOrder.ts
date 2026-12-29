// The order of the paint workshop's swatches: by hue family, light to dark,
// as the eye sees it (OKLCH). Only the order: the colours themselves stay
// exactly as they are, none is merged or changed.

export type Oklch = { L: number; C: number; H: number }; // H in degrees, 0..360

// #rgb, #rgba, #rrggbb or #rrggbbaa; null: something else
function channels(hex: string): [number, number, number, number] | null {
  const m = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(hex.trim());
  if (!m) return null;
  const h = m[1].length < 6 ? [...m[1]].map((c) => c + c).join('') : m[1];
  const at = (i: number) => parseInt(h.slice(i, i + 2), 16) / 255;
  return [at(0), at(2), at(4), h.length === 8 ? at(6) : 1];
}

// sRGB -> OKLab (Björn Ottosson) -> OKLCH
export function toOklch(hex: string): Oklch | null {
  const rgb = channels(hex);
  if (!rgb) return null;
  const [r, g, b] = rgb.slice(0, 3).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    C: Math.hypot(A, B),
    H: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360,
  };
}

const NEUTRAL_CHROMA = 0.03;
// the families in display order, each from its hue up to the next bound
const FAMILIES: { name: string; from: number; to: number }[] = [
  { name: 'yellow', from: 78, to: 112 },
  { name: 'orange/brown', from: 38, to: 78 },
  { name: 'red/pink', from: 345, to: 38 }, // over 0
  { name: 'magenta', from: 318, to: 345 },
  { name: 'purple', from: 285, to: 318 },
  { name: 'blue', from: 230, to: 285 },
  { name: 'cyan', from: 175, to: 230 },
  { name: 'green', from: 112, to: 175 },
];
const NEUTRALS = FAMILIES.length;

function familyOf({ C, H }: Oklch): number {
  if (C < NEUTRAL_CHROMA) return NEUTRALS;
  return FAMILIES.findIndex(({ from, to }) => (from < to ? H >= from && H < to : H >= from || H < to));
}

// exact duplicates (upper / lower case aside) and fully transparent colours go
export function sortPalette(colours: string[]): string[] {
  const seen = new Set<string>();
  const rows: { hex: string; family: number; lch: Oklch }[] = [];
  for (const hex of colours) {
    const key = hex.toLowerCase();
    if (seen.has(key) || key === 'transparent' || channels(hex)?.[3] === 0) continue;
    seen.add(key);
    const lch = toOklch(hex);
    // not a hex colour: kept, at the very end
    rows.push(lch ? { hex, family: familyOf(lch), lch } : { hex, family: NEUTRALS + 1, lch: { L: 0, C: 0, H: 0 } });
  }
  return rows
    .sort((a, b) => a.family - b.family || b.lch.L - a.lch.L || a.lch.C - b.lch.C || a.lch.H - b.lch.H)
    .map((r) => r.hex);
}
