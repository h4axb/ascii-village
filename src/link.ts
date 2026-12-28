// Which test link opened the game: /0 (and / or /intro), /1, /2, /3 or /4,
// each also as /intro/N. See App.tsx for what each link changes. /4 is the
// test of the AI drawing the asset (craft/svgDraw.ts), not a study link.
//
// All links run on one origin, so they share the browser's storage; every
// per-game key goes through linkKey() so each link keeps its OWN save and
// craft history. /0 keeps the original key names (existing saves stay
// /0's); /intro/N shares N's keys.
// /test is the testing link: the /1 quests plus free tokens of both
// crafting variants (App.tsx TEST_LINK), never part of the study data.
// /1b: /1 with the image crafting (craft/imageCraft.ts: LLM prompt + style
// guide + reference image -> image model -> the game look), own save
// /1c: /1b on the new island layout (layout.ts), own save
export type Link = '0' | '1' | '1b' | '1c' | '2' | '3' | '4' | 'test';
// /start-editor (dev, mapSource.ts) runs on /test's save and settings, so
// it never touches a player's own save on /
const START_EDITOR_PATH = import.meta.env.DEV && /^\/start-editor\/?$/.test(window.location.pathname);

const m = /^(?:\/intro)?\/(1[bc]|[0-4]|test)\/?$/.exec(window.location.pathname);
// (the review build plays the study flow, as /1, on every path: review.ts)
export const LINK: Link = import.meta.env.VITE_APP_MODE === 'review' ? '1' : ((m?.[1] as Link | undefined) ?? (START_EDITOR_PATH ? 'test' : '0'));

// /1 and its image-crafting twin /1b behave the same (quests, clarify, intro)
export const IS_LINK1 = LINK === '1' || LINK === '1b' || LINK === '1c';
export const IMAGE_CRAFT = LINK === '1b' || LINK === '1c';

export const linkKey = (base: string) => (LINK === '0' ? base : `${base}-${LINK}`);
// the key `base` has on another link (an uploaded save that belongs there)
export const linkKeyFor = (base: string, link: Link) => (link === '0' ? base : `${base}-${link}`);
