// One game, one tab. Two open tabs would save over each other, so when the game
// starts in a second one, both stop and ask the player where to go on
// (TabPanel.tsx). The tabs of one game (one save: link.ts, quest/session.ts)
// talk on a channel of their own.
//
//   hello  a tab wants to start. The one that plays saves, holds and answers 'here'
//   here   the answer
//   take   this tab plays now: every other one lets go
//   bye    this tab doesn't want to play: the one on hold goes on
import { SAVE_KEY, TAB_ID, claimSave, markOpen } from '../save';

type Msg = { t: 'hello' | 'here' | 'take' | 'bye'; id: string };
//   out      not in the game (the start screen)
//   ask      wants to start, another tab was playing
//   play     plays
//   hold     played until another tab asked; nothing changed since
//   gone     another tab took over: its save is newer than this tab's game
//   closed   "Close this tab", but the browser left it open
export type TabRole = 'out' | 'ask' | 'play' | 'hold' | 'gone' | 'closed';

let role: TabRole = 'out';
let saveNow: () => void = () => {};
const subs = new Set<(r: TabRole) => void>();
const set = (r: TabRole) => {
  role = r;
  subs.forEach((f) => f(r));
};
export const tabRole = () => role;
export const onTabRole = (f: (r: TabRole) => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
// the running game's own save, done before it holds
export const setTabSave = (f: () => void) => {
  saveNow = f;
};

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(`asciia-tabs-${SAVE_KEY}`);
const say = (t: Msg['t']) => channel?.postMessage({ t, id: TAB_ID } satisfies Msg);
let heard: (() => void) | null = null;
channel?.addEventListener('message', (e: MessageEvent<Msg>) => {
  const { t, id } = e.data;
  if (id === TAB_ID) return;
  if (t === 'hello' && role === 'play') {
    saveNow();
    set('hold');
    markOpen(false);
    say('here');
  } else if (t === 'here') heard?.();
  else if (t === 'take' && (role === 'play' || role === 'hold' || role === 'ask')) set('gone');
  else if (t === 'bye' && (role === 'hold' || role === 'ask')) startPlaying();
});
// closed while the question is up: the other tab goes on
window.addEventListener('pagehide', () => {
  if (role === 'ask') say('bye');
});

const ANSWER_MS = 180;
// Is the game being played in another tab? (That one then holds.)
export function askOtherTabs(): Promise<boolean> {
  if (!channel) return Promise.resolve(false);
  return new Promise((res) => {
    const done = (v: boolean) => {
      heard = null;
      window.clearTimeout(t);
      res(v);
    };
    const t = window.setTimeout(() => done(false), ANSWER_MS);
    heard = () => done(true);
    say('hello');
  });
}
export const waitForChoice = () => set('ask');
export function startPlaying() {
  claimSave();
  say('take');
  set('play');
}
// "Play in this tab": whoever plays saves first
export async function takeOver() {
  await askOtherTabs();
  startPlaying();
}
// another tab's save stands: found out while saving (a tab the browser had put to sleep)
export const lostToOtherTab = () => {
  if (role === 'play') set('gone');
};
// "Close this tab". Browsers only close tabs a page opened itself, so mostly
// this one stays and says that it can be closed.
export function closeThisTab() {
  say('bye');
  set('closed');
  window.close();
}
