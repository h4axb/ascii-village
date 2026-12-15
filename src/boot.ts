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
    __bootLoader?: { el: HTMLElement; stop: () => void };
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
  window.__bootLoader = { el: gate, stop: mountGardenLoader(host) };
}
