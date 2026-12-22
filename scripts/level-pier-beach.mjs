// Levels the ground at the pier's beach (src/data/pierBeach.json, the coast
// drawn there by world.ts): all beach, without the small raised terrace the
// pier used to stand on, whose rock face showed under the boards.
// Writes src/data/elevation.json (runs of [count u16 LE, level, 0]; 1 = beach).
// Run after changing the coast: node scripts/level-pier-beach.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const { west: WEST, east: EAST, coast: COAST } = JSON.parse(readFileSync(new URL('../src/data/pierBeach.json', import.meta.url), 'utf8'));
const ELEV = new URL('../src/data/elevation.json', import.meta.url);
const e = JSON.parse(readFileSync(ELEV, 'utf8'));
const runs = Buffer.from(e.cells, 'base64');
const lev = [];
for (let k = 0; k + 3 < runs.length; k += 4) for (let n = runs.readUInt16LE(k); n > 0; n--) lev.push(runs[k + 2]);
for (const [row, coast] of Object.entries(COAST)) for (let x = WEST; x < EAST; x++) lev[row * e.w + x] = x < coast ? 1 : 0;
const out = [];
for (let i = 0; i < lev.length; ) {
  let n = 1;
  while (n < 65535 && i + n < lev.length && lev[i + n] === lev[i]) n++;
  out.push(n & 255, n >> 8, lev[i], 0);
  i += n;
}
e.cells = Buffer.from(out).toString('base64');
writeFileSync(ELEV, JSON.stringify(e, null, 2) + '\n');
console.log('pier beach levelled');
