// ---------------------------------------------------------------------------
// TREE PHYSICS — how a palm answers a bump, worked out in metres and seconds.
//
// The scale: the player is 1.6 m tall, which makes a tile about 1 m wide and a
// line of text 0.4 m. The speed at the impact decides how far and how fast the
// crown swings; the swing's length and shape are tuned by eye. A coconut hangs
// on until the jerk of the swing is more than its stem holds, then it falls
// freely and bounces once: that time is free fall, not chosen.
// ---------------------------------------------------------------------------
export const M_PER_LINE = 0.4; // metres in one line (the world's vertical unit)
const G = 9.81; // m/s²

const WALK = 5.6, RUN = 9.6; // m/s, the player's own two speeds
const SWAY_MS = 600; // a swing's length
const SWING = 0.128; // metres the crown's ends go at walking speed
const STEM_G = 4.5; // the pull (in g) a coconut's stem holds
const BOUNCE = 0.25; // speed left after hitting the ground
export const SHOVE = 4.5; // m/s: leaning on the trunk without a run-up

// 0 = walked into (or slower), 1 = run into
const hard = (v: number) => Math.min(1, Math.max(0, (v - WALK) / (RUN - WALK)));
const reach = (v: number) => SWING * (v / WALK) ** 1.7; // a run bends it far more
// walked into: once to and fro; run into: twice in the same time
const cycles = (v: number) => 1 + hard(v);

// How far the crown's ends are out of place, in metres, `ms` after a bump at
// v m/s. Walked into, it leans over slowly and comes to rest quickly; run into,
// it whips at an even, fast pace and dies away.
export function swayAt(v: number, ms: number): number {
  const p = ms / SWAY_MS;
  if (p <= 0 || p >= 1) return 0;
  const late = 0.5 * (1 - hard(v)); // share of the swing's pace gained on the way
  return reach(v) * (1 - p ** (3 - 1.6 * hard(v))) * Math.sin(2 * Math.PI * cycles(v) * ((1 - late) * p + late * p * p));
}
export const swayMs = (): number => SWAY_MS;

// Does a bump this fast tear a coconut off, and when: at the first, hardest turn
export const tearsFruit = (v: number): boolean => reach(v) * ((2 * Math.PI * cycles(v) * 1000) / SWAY_MS) ** 2 > STEM_G * G;
export const TEAR_MS = SWAY_MS / 8;

// From the crown to lying still, `lines` further down: free fall and one
// bounce (styles.css .falling draws exactly this curve)
export const fallMs = (lines: number): number => Math.sqrt((2 * lines * M_PER_LINE) / G) * (1 + 2 * BOUNCE) * 1000;
export const BOUNCE_HEIGHT = BOUNCE * BOUNCE; // of the height fallen
