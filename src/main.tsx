// the loading screen first: it shows while the game's code (its own chunk,
// loaded below) downloads
import './boot';
import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { fontMetricsOk, loadGameFont, type FontLoad } from './font';
import './styles.css';
import './design-v2.css';
import { installAutoHideScroll } from './ui/autoHideScroll';
import { LOADER_VIDEO } from './boot';
import { NEW_DESIGN } from './design';
import { CrashGuard } from './recovery/CrashGuard';
import { ErrorScreen } from './recovery/ErrorScreen';
import { lastSavedAt } from './save';

installAutoHideScroll();

// /2/feedback is the crafting-feedback dashboard, not the game. Loaded on
// demand, so it adds nothing to the game's own download.
// (left out of the review build entirely: review.ts)
const Dashboard = import.meta.env.VITE_APP_MODE === 'review' ? () => null : lazy(() => import('./feedback/Dashboard'));
// (never in the review build: review.ts)
const DASHBOARD = import.meta.env.VITE_APP_MODE !== 'review' && /^\/2\/feedback\/?$/.test(window.location.pathname);
// /feedback is the user test's evaluation for the thesis (src/study/), also
// on demand and never in the review build
const StudyApp = import.meta.env.VITE_APP_MODE === 'review' ? () => null : lazy(() => import('./study/StudyApp'));
const STUDY = import.meta.env.VITE_APP_MODE !== 'review' && /^\/feedback\/?$/.test(window.location.pathname);
// /journal is the project journal (src/journal/), on demand, never in the review build
const JournalApp = import.meta.env.VITE_APP_MODE === 'review' ? () => null : lazy(() => import('./journal/JournalApp'));
const JOURNAL = import.meta.env.VITE_APP_MODE !== 'review' && /^\/journal(\/|$)/.test(window.location.pathname);

// /craft-lab is the crafting-architecture proof of concept (src/craftlab/), on
// demand, never in the review build
const CraftLab = import.meta.env.VITE_APP_MODE === 'review' ? () => null : lazy(() => import('./craftlab/CraftLab'));
const CRAFT_LAB = import.meta.env.VITE_APP_MODE !== 'review' && /^\/craft-lab\/?$/.test(window.location.pathname);

// /intro-player: the intro cinematic alone, like a video (the world editor's
// Intro tab opens it; ?embed=1 is its preview). On demand, never in the review build
const IntroPlayer = import.meta.env.VITE_APP_MODE === 'review' ? () => null : lazy(() => import('./cinematic/IntroPlayer'));
const INTRO_PLAYER = import.meta.env.VITE_APP_MODE !== 'review' && /^\/intro-player\/?$/.test(window.location.pathname);

const rootEl = document.getElementById('root')!;

// the game, loaded as its own chunk so the loading screen (boot.ts) is up first
let App: typeof import('./App').default = () => <></>;
const loadApp = () => import('./App').then((m) => void (App = m.default));

function mount(font: FontLoad) {
  // the result, for tests and tools (scripts/bake-fence.mjs waits for it)
  document.documentElement.dataset.font = font;
  rootEl.replaceChildren();
  createRoot(rootEl).render(
    INTRO_PLAYER ? (
      <Suspense fallback={null}>
        <IntroPlayer />
      </Suspense>
    ) : CRAFT_LAB ? (
      <Suspense fallback={null}>
        <CraftLab />
      </Suspense>
    ) : STUDY ? (
      <Suspense fallback={null}>
        <StudyApp />
      </Suspense>
    ) : JOURNAL ? (
      <Suspense fallback={null}>
        <JournalApp />
      </Suspense>
    ) : DASHBOARD ? (
      <Suspense fallback={null}>
        <Dashboard />
      </Suspense>
    ) : NEW_DESIGN ? (
      <CrashGuard>
        <App />
      </CrashGuard>
    ) : (
      <App />
    ),
  );
  // a fallback that doesn't come out 0.5em wide bends the grid: say so,
  // never silently
  if (font !== 'ok' && !fontMetricsOk()) {
    const note = document.createElement('div');
    note.className = 'font-note';
    const title = document.createElement('b');
    title.textContent = 'Game font unavailable';
    const text = document.createElement('p');
    text.textContent = 'Some objects may look slightly different. Gameplay is unaffected.';
    note.append(title, text);
    note.onclick = () => note.remove();
    document.body.append(note);
  }
}

// Mount only once the bundled font has loaded, so every measurement, canvas
// and glyph atlas uses it. If it fails: say so and offer a retry, or play
// with the emergency fallback (styles.css "Game Fallback …").
// the game's first screen is on: the start screen (or the game) is there and two frames are drawn
function shown() {
  return new Promise<void>((res) => {
    const t0 = performance.now();
    const check = () => {
      if (document.querySelector('.landing, .player-rig, .cin-root, [data-introa-cursor], .invite-block, .full-screen, .tab-panel') || performance.now() - t0 > 8000)
        requestAnimationFrame(() => requestAnimationFrame(() => res()));
      else requestAnimationFrame(check);
    };
    check();
  });
}

// (once per tab and 5 minutes)
function triedReload(): boolean {
  try {
    const K = 'asciia-load-retry';
    const last = Number(sessionStorage.getItem(K)) || 0;
    sessionStorage.setItem(K, String(Date.now()));
    return Date.now() - last < 5 * 60_000;
  } catch {
    return true; // storage blocked: never risk a loop
  }
}

async function start() {
  // (the crafted sprites on /feedback are drawn in the game font)
  if (STUDY) return mount(await loadGameFont());
  if (DASHBOARD) return mount(await loadGameFont());
  if (JOURNAL) return mount('ok');
  // the loading screen (gardenLoader.ts): cream with the four signs in the
  // corner, shown only if loading takes a while (styles.css .font-gate.loading)
  // boot.ts already shows it while the code downloads; else (a retry) here
  let boot = window.__bootLoader;
  if (!boot || !boot.el.isConnected) {
    // (a retry: the screen comes back over the error message)
    rootEl.innerHTML = `<div class="font-gate loading"><span class="gate-loader">${LOADER_VIDEO}</span></div>`;
    boot = { el: rootEl.firstElementChild as HTMLElement, stop: () => {}, done: () => Promise.resolve() };
  }
  let r: FontLoad;
  try {
    [r] = await Promise.all([loadGameFont(), loadApp()]);
  } catch (err) {
    // a game file didn't arrive
    if (!NEW_DESIGN) throw err;
    console.error('[boot] the game could not load:', err);
    window.__bootLoader = undefined;
    // once by itself: after an update the old page asks for files that are gone
    if (navigator.onLine && !triedReload()) return window.location.reload();
    createRoot(rootEl).render(<ErrorScreen kind="load" savedAt={lastSavedAt()} />);
    await boot.done();
    return;
  }
  window.__bootLoader = undefined;
  if (r === 'ok') {
    // the game mounts under the loading screen; once its first screen is drawn, the loading screen
    // fades out over it (the signs keep looping until then)
    mount(r);
    await shown();
    await boot.done();
    return;
  }
  boot.stop();
  const gate = document.createElement('div');
  gate.className = 'font-gate';
  const p = document.createElement('p');
  p.textContent = r === 'timeout' ? 'The game font is taking too long to load.' : "The game font couldn't load.";
  const retry = document.createElement('button');
  retry.textContent = 'Retry';
  retry.onclick = () => void start();
  const play = document.createElement('button');
  play.textContent = 'Play anyway';
  play.onclick = () => mount(r);
  const row = document.createElement('div');
  row.append(retry, play);
  gate.append(p, row);
  rootEl.replaceChildren(gate);
}
void start();
