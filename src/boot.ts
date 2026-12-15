// The first thing the page runs (main.tsx imports it first; the game itself
// is a chunk of its own that loads after): the loading screen
// (gardenLoader.ts), so it is there while the game's own code downloads, not
// only while the font loads. Small on purpose: only the
// loader's shapes and timeline. main.tsx takes the same screen over for the
// font and removes it when the game mounts. Not on the pages that are not the
// game (the dashboards, the journal, the tools).
import './boot.css';
import { mountGardenLoader } from './gardenLoader';

const NOT_GAME = /^\/(feedback|2\/feedback|journal|craft-lab|intro-player)(\/|$)/;

declare global {
  interface Window {
    // the loading screen; `done` resolves once it may give way: at once if its
    // signs never showed (they fade in after 1 s, boot.css), else when their
    // first full round has played
    __bootLoader?: { el: HTMLElement; stop: () => void; done: () => Promise<void> };
  }
}
const SIGNS_AFTER_MS = 1000; // boot.css: .gate-loader fades in after 1 s

const root = document.getElementById('root');
if (root && !NOT_GAME.test(window.location.pathname) && !root.firstChild) {
  const gate = document.createElement('div');
  gate.className = 'font-gate loading';
  const host = document.createElement('span');
  host.className = 'gate-loader';
  gate.append(host);
  root.append(gate);
  const t0 = performance.now();
  let round: () => void = () => {};
  const roundDone = new Promise<void>((res) => (round = res));
  const stop = mountGardenLoader(host, { onRound: () => round() });
  window.__bootLoader = { el: gate, stop, done: () => (performance.now() - t0 < SIGNS_AFTER_MS ? Promise.resolve() : roundDone) };
}
