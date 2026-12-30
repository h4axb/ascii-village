// Intro Part C — the script and constants for returning to Mitchy after the
// guided exploration, paying for a crafting token, and receiving it.
// Driven by App.tsx's Part C controller (runPartC* functions), on the same
// DialogueBox + cinematic-lock machinery as Part B (introPartB.ts).
//
// Part C runs in three implementation steps; this file holds step 1:
//   return to Mitchy → reminder / explanation → pay or collect more →
//   payment Inventory → token handoff.  (Step 2: the quest craft. Step 3:
//   boarding, travel, the shop.)
//
// Mitchy's voice: docs/voice/Mitchy.md. Short boxes, and a pause (`pause: true`,
// a short beat before the line) instead of long monologues.
import { MITCHY_NAME } from './introPartB';

// Progression through the unified intro. 'partB' covers everything up to
// Mitchy walking off to the east coast; Part C's stages follow. `introDone`
// stays false through all of them (see App.tsx).
//   partC:explore     free exploration; talking to Mitchy offers the reminder
//                     or the crafting-token explanation
//   partC:payment     token explained; talking to Mitchy resumes at paying
//   partC:questCraft  token paid for and handed over, unused. Step 2 (the
//                     quest craft) starts here.
export type IntroStage = 'partB' | 'partC:explore' | 'partC:payment' | 'partC:questCraft';
export const isPartC = (s: IntroStage | undefined) => !!s && s.startsWith('partC');

export interface PartCLine {
  text: string;
  pause?: boolean; // a short beat of silence before this line
}
const m = (text: string, pause = false): PartCLine => ({ text, pause });

export const PART_C_SPEAKER = MITCHY_NAME;
export const PART_C_PAUSE_MS = 900;

// ---- walking up to Mitchy during guided exploration ----
// (Not in the brief: the box needs a line to hold the two choices.)
export const RETURN_GREETING = m('Ah, there you are! How’s the island treating you?');
export const RETURN_CHOICES = ['What should I do next?', 'I’m ready. What’s next?'] as const;

export const OBJECTIVE_REMINDER: PartCLine[] = [
  m('Let’s get our bearings, shall we?'),
  m('Your house is on the north side. Pick up anything interesting along the way.'),
  m('You can store your finds at home. Even a pebble can come in handy.'),
];

export const TOKEN_EXPLANATION: PartCLine[] = [
  m('There’s one more thing you’ll need before we visit my shop.'),
  m('You’ll need a way across the water.'),
  m('It pays to have something that floats. You never know when another shore might start looking interesting.'),
  m('That brings us to one of my favourite little things.', true),
  m('Crafting tokens!'),
  m('Give me a crafting token and an idea, and I’ll see what I can make.'),
  m('A crafting token usually costs 20 coins.'),
  m('For your first one, I’ll take goods worth 10 coins.', true),
  m('No need to go fishing for loose change.'),
  m('Show me what you’ve collected. We’ll see what it’s worth.'),
];

// ---- the payment choice (after the explanation, and when coming back) ----
// (Not in the brief: the line that holds the choices on a return visit.)
export const PAYMENT_RESUME = m('Ah, there you are. Ready to trade?');
export const PAYMENT_CHOICES = ['I’ll trade for the crafting token.', 'I’ll gather a few more things.'] as const;

export const COLLECT_MORE: PartCLine[] = [
  m('Of course. Go see what the island is willing to give you.'),
  m('I’ll be right here.'),
];

// ---- the trade ----
export const TOKEN_PRICE_PART_C = 10;

// "What am I buying again?" — the compact reminder inside the payment
// Inventory. Deliberately never says the craft must describe a boat: the
// quest craft (step 2) turns whatever the player imagines into something
// that floats.
export const PAYMENT_REMINDER = {
  title: 'Crafting token',
  price: '10 coins',
  goal: 'Use it to make something that can carry both passengers across the bay.',
  payment: 'Offer resources worth at least 10 coins. You won’t get change.',
};

// ---- token handoff ----
export const HANDOFF_BEFORE: PartCLine[] = [m('Ah, perfect!')];
export const HANDOFF_AFTER: PartCLine[] = [
  m('One crafting token, as promised.'),
  m('Now for the interesting part.', true),
];
