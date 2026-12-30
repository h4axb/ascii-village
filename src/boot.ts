// The first thing the page runs (main.tsx imports it first; the game itself
// is a chunk of its own that loads after): the loading screen
// (gardenLoader.ts), so it is there while the game's own code downloads, not
// only while the font loads. Small on purpose: only the
// loader's shapes and timeline. main.tsx takes the same screen over for the
// font and removes it when the game mounts. Not on the pages that are not the
// game (the dashboards, the journal, the tools).
import './boot.css';

const NOT_GAME = /^\/(feedback|2\/feedback|journal|craft-lab|intro-player)(\/|$)/;

declare global {
  interface Window {
    // the loading screen; `done` fades it out (signs and all, over the game that mounted under it)
    // and resolves when it is gone
    __bootLoader?: { el: HTMLElement; stop: () => void; done: () => Promise<void> };
  }
}

// the signs: the looping video (public/loader.webm, one round recorded from gardenLoader.ts). A video
// keeps playing while the page's script is busy (the game's code loading and mounting), where the
// script-driven signs froze after their first stroke.
export const LOADER_VIDEO = '<video muted autoplay loop playsinline preload="auto" aria-hidden="true"><source src="/loader.webm" type="video/webm"><source src="/loader.mp4" type="video/mp4"></video>';

// the screen on <body>, over the game: the game mounts under it, then it fades (done).
// Also for the game's own restart after a crash (recovery/CrashGuard.tsx)
export function showLoader() {
  const gate = document.createElement('div');
  gate.className = 'font-gate loading boot-gate';
  gate.innerHTML = `<span class="gate-loader">${LOADER_VIDEO}</span>`;
  document.body.append(gate);
  const done = () =>
    new Promise<void>((res) => {
      gate.classList.add('out');
      window.setTimeout(() => {
        gate.remove();
        res();
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 400);
    });
  return { el: gate as HTMLElement, stop: () => gate.remove(), done };
}

const root = document.getElementById('root');
if (root && !NOT_GAME.test(window.location.pathname) && !root.firstChild) window.__bootLoader = showLoader();
