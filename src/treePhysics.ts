// ---------------------------------------------------------------------------
// TREE PHYSICS — how a palm answers a bump, worked out in metres and seconds.
//
// The scale: the player is 1.6 m tall, which makes a tile about 1 m wide and a
// line of text 0.4 m. The bump sets the crown swinging like a mass on a
// springy trunk (a damped oscillation), so how far and how long it swings
// follows from the speed at the impact. A coconut hangs on until the jerk of
// the swing is more than its stem holds, then it falls freely and bounces once.
// Nothing here is a chosen playing time.
// ---------------------------------------------------------------------------
export const M_PER_LINE = 0.4; // metres in one line (the world's vertical unit)
const G = 9.81; // m/s²

const SWAY_HZ = 2.5; // a short palm's own frequency
const DAMPING = 0.12; // of critical: leaves brake in the air
const TRANSFER = 0.36; // share of the player's speed the crown takes up
const STEM_G = 4.5; // the pull (in g) a coconut's stem holds
const BOUNCE = 0.25; // speed left after hitting the ground
export const SHOVE = 4.5; // m/s: leaning on the trunk without a run-up

const W = 2 * Math.PI * SWAY_HZ;

// How far the crown's ends are out of place, in metres, `ms` after a bump at v m/s
export const swayAt = (v: number, ms: number): number =>
  ((v * TRANSFER) / W) * Math.exp((-DAMPING * W * ms) / 1000) * Math.sin((W * ms) / 1000);

// Until the swing is less than half a cell (`cell` metres), too small to be seen
export const swayMs = (v: number, cell: number): number => Math.max(0, (Math.log((2 * v * TRANSFER) / W / cell) / (DAMPING * W)) * 1000);

// Does a bump this fast tear a coconut off, and when: at the first, hardest turn
export const tearsFruit = (v: number): boolean => v * TRANSFER * W > STEM_G * G;
export const TEAR_MS = 1000 / SWAY_HZ / 4;

// From the crown to lying still, `lines` further down: free fall and one
// bounce (styles.css .falling draws exactly this curve)
export const fallMs = (lines: number): number => Math.sqrt((2 * lines * M_PER_LINE) / G) * (1 + 2 * BOUNCE) * 1000;
export const BOUNCE_HEIGHT = BOUNCE * BOUNCE; // of the height fallen
