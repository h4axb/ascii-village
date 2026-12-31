// Central config for Intro Part B — the "wake up, meet Mitchy" onboarding
// cinematic. Every tunable narrative/timing value used by the cinematic
// (driven from App.tsx) lives here so it's not scattered across the
// implementation, per the feature's own requirement to keep these
// centralized/clearly identifiable.

import { byInput } from './text';

export const MITCHY_NAME = 'Mitchy';
export const SHOP_NAME = 'Mitchy’s shop';

export const PLAYER_NAME_STORAGE_KEY = 'playerName'; // SaveState.playerName
export const DEFAULT_PLAYER_NAME = 'Villager';

// Required Scene Marking IDs (see src/sceneMarkers.ts). Positions are
// authored in-editor — never hardcode fallback coordinates for these.
export const MARKER_PLAYER_START = 'intro.partB.playerStart';
export const MARKER_MITCHY_START = 'intro.partB.mitchyStart';
export const MARKER_MITCHY_EXIT = 'intro.partB.mitchyExit';

// Timing (ms)
export const BLACK_SCREEN_MS = 2500;
export const EYE_OPEN_MS = 700;
export const MITCHY_JUMP_MS = 380;
export const POST_EXIT_DELAY_MS = 1000;
export const LETTERBOX_TRANSITION_MS = 700;

// Movement (world units/sec — same ch/em grid as player movement)
export const MITCHY_ENTRANCE_SPEED = 9;
export const MITCHY_EXIT_SPEED = 9;
export const MITCHY_JUMP_HEIGHT_EM = 1.1;

// How far off-camera (world units, beyond the visible viewport edge) Mitchy's
// derived entrance start position sits before he starts running in.
export const MITCHY_ENTRANCE_OFFSET = 8;

// Letterbox bar size (vh) — the ONE shared size used everywhere the
// letterbox appears: Intro Stage A's prologue (IntroA.tsx, which also
// shrinks its 16:9 stage to fit the space between the bars rather than
// letting them cover/crop it — see that file's stage-sizing comment) and
// the in-world stage-15+ wake-up/Mitchy cinematic (Letterbox.tsx). Sized
// generously enough that Stage A's bottom-bar narration text (see
// IntroNarration.tsx) has real breathing room around it, not just enough
// to fit.
export const LETTERBOX_BAR_VH = 16;

// Dialogue — speaker '???' is used before Mitchy introduces himself.
export const UNKNOWN_SPEAKER = '???';

export const WAKE_LINE = 'Hey, can you hear me?';

export const MITCHY_INTRO_LINES: { speaker: string; text: string }[] = [
  { speaker: UNKNOWN_SPEAKER, text: 'Ah, you’re awake! You must be our new villager.' },
  { speaker: UNKNOWN_SPEAKER, text: 'Sorry I’m late. Getting here was a bit of an adventure.' },
  { speaker: MITCHY_NAME, text: `I’m ${MITCHY_NAME}. I run the little shop across the bay.` },
  { speaker: MITCHY_NAME, text: 'What should I call you?' },
];

// {PLAYER_NAME} is substituted at render time — see substitutePlayerName().
export const MITCHY_POST_NAME_LINES: { speaker: string; text: string }[] = [
  { speaker: MITCHY_NAME, text: 'Lovely to meet you, {PLAYER_NAME}.' },
  { speaker: MITCHY_NAME, text: 'Your house is on the north side of the island. Take your time looking around.' },
  { speaker: MITCHY_NAME, text: byInput('If you lose your way, press {KEY:M} to open your map.', 'If you lose your way, open your map from the player menu.') },
  { speaker: MITCHY_NAME, text: 'Anything else before you head out?' },
];

export const TUTORIAL_CHOICES = ['Where should I start?', 'I’m ready to explore!'] as const;

export const CHOICE_EXPLORE_LINES: { speaker: string; text: string }[] = [
  { speaker: MITCHY_NAME, text: 'See what catches your eye. The island hides useful things in plain sight.' },
  { speaker: MITCHY_NAME, text: 'Make the place feel like your own!' },
  { speaker: MITCHY_NAME, text: 'Oh, and you’ll find all the controls under {SETTINGS_CONTROLS}.' },
];

// (he waits at MARKER_MITCHY_EXIT, next to the pier on the east coast: neither
// island has a bridge there)
export const DEPARTURE_LINES: { speaker: string; text: string }[] = [
  { speaker: MITCHY_NAME, text: 'I’ll be by the pier on the east side.' },
  { speaker: MITCHY_NAME, text: 'Come and find me when you’re ready. Or sooner, if you have questions.' },
];

export const MAP_KEY = 'm';
// (Map sizing/zoom lives in GameMap.tsx.)

// World asset categories drawn on the semi-static map layer. Anything not
// listed here is skipped for map-readability reasons (flowers, grass
// glyphs, tiny decor, particles, collectibles).
export const MAP_VISIBLE_ASSET_KINDS = ['structure', 'water', 'path', 'landmark'] as const;

// The transient "M · Map" contextual hint shown once, right after control is
// restored at the end of Part B — fades on its own, never repeats.
export const MAP_HINT_VISIBLE_MS = 3200;
export const MAP_HINT_FADE_MS = 600;

// How far (world tile units) Mitchy's temporary off-camera entrance spot
// sits beyond the camera's visible right edge, before MITCHY_ENTRANCE_OFFSET
// (also tile units) is added on top — see App.tsx's runIntro (stage 15).
export const MITCHY_OFFCAM_START_MARGIN = 0;

// Dev-only manual retrigger of stages 15-18 (see App.tsx's
// `window.__replayIntro` — a console function, deliberately NOT an
// on-screen button: a visible button in the corner during ordinary gameplay
// turned out to be too easy to click by accident; the separate DEV-only
// on-screen "Skip Intro" button covers stages 1-14 and normal early
// testing instead). Doesn't wipe the rest of the save.
//
// `locked`/auto-advance mode (DialogueBox/NameEntryPanel ignore clicks and
// advance on a timer instead — see AUTO_ADVANCE_MS below) is a separate,
// optional thing a caller of __replayIntro can opt into via a plain
// `window.__introBAuto` flag set just before calling it, for an automated
// test harness that can't reliably deliver real click events. Nothing sets
// this on a normal gameplay session, so it never activates on its own.
export const AUTO_ADVANCE_MS = 2000;

// Normal play: a dialogue line / narration beat moves on by itself after
// this long if the player hasn't clicked the arrow or pressed Enter.
export const AUTO_NEXT_MS = 3000;

export function substitutePlayerName(text: string, playerName: string): string {
  return text.replace(/\{PLAYER_NAME\}/g, playerName);
}

// Inline keyword-highlight tokens DialogueBox recognizes and renders as a
// yellow key-hint span — `{KEY:M}` becomes a highlighted "M", and
// `{SETTINGS_CONTROLS}` becomes a highlighted "Settings → Controls". Kept
// here (not hardcoded in DialogueBox) so a future line can introduce a new
// token id without touching the component, just this table.
export const DIALOGUE_HIGHLIGHT_LABELS: Record<string, string> = {
  SETTINGS_CONTROLS: 'Settings → Controls',
};
