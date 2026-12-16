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
    // the loading screen; `done` fades its signs out and resolves when they are gone
    __bootLoader?: { el: HTMLElement; stop: () => void; done: () => Promise<void> };
  }
}

const root = document.getElementById('root');
if (root && !NOT_GAME.test(window.location.pathname) && !root.firstChild) {
  const gate = document.createElement('div');
  gate.className = 'font-gate loading';
  const host = document.createElement('span');
  host.className = 'gate-loader';
  gate.append(host);
  root.append(gate);
  const stop = mountGardenLoader(host);
  const done = () =>
    new Promise<void>((res) => {
      host.classList.add('out');
      window.setTimeout(res, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200);
    });
  window.__bootLoader = { el: gate, stop, done };
}
