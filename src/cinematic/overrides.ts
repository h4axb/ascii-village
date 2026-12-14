// The intro cinematic's editable content (the world editor's Intro tab):
// texts and the stills' version, saved to src/data/introCinematic.json and
// laid over the hand-written defaults in config.ts / emails.ts when those
// load. In dev, the editor's preview (/intro-player?draft=1) reads the
// unsaved draft from localStorage instead, so edits show before they're saved.
import saved from '../data/introCinematic.json';

export interface IntroEmailText {
  from?: string;
  subject?: string;
  body?: string[];
  sign?: string[];
}
export interface IntroText {
  title?: string;
  emails?: (IntroEmailText | null)[]; // by index into EMAILS
  toast?: { from?: string; text?: string };
  clock?: ({ time?: string; date?: string } | null)[]; // per still
  imageVersion?: number; // bumped when a still is replaced: browsers fetch the new file
}

export const INTRO_DRAFT_KEY = 'introCinematicDraft';
function load(): IntroText {
  const base = (saved ?? {}) as IntroText;
  if (import.meta.env.DEV && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('draft')) {
    try {
      const d = JSON.parse(localStorage.getItem(INTRO_DRAFT_KEY) ?? 'null') as IntroText | null;
      if (d) return d;
    } catch {
      /* no draft */
    }
  }
  return base;
}
export const INTRO_TEXT: IntroText = load();
export const INTRO_TEXT_SAVED: IntroText = (saved ?? {}) as IntroText;
