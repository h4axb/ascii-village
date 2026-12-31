// The guided quest flow and the two-condition user test (the /1 link; /2
// will run the same flow with the conditions reversed). Data only: the
// questlines, Mitchy's lines, the rating questions and the survey link.
// Progress lives in SaveState.quest (state.ts); App.tsx drives it.
//
//   Questline 1  NEW BEGINNINGS   controls → gather → store → Mitchy
//                                 (cinematic A: token) → water vehicle
//                                 (cinematic B: sail to the shop)
//   Questline 2  GROWING ROOTS    watering tool → fill → plant → water →
//                                 harvest → companion → report back
//   rating questions (condition 1) → test transition (black screen)
//   SECOND JOURNEY                the crafting part again, condition 2
//                                 (cinematic C after the vehicle)
//   rating questions (condition 2) → final survey
import { LINK } from '../link';
import { byInput } from '../text';

// The two crafting panels under test
export type Cond = 'pre' | 'post'; // pre-clarification (CraftClarify) / post-reflection (CraftFeedback)

// Which link runs the quest flow, and in which order the conditions come.
// /2 runs the reversed order.
export const ORDERS: Partial<Record<string, [Cond, Cond]>> = {
  '1': ['pre', 'post'], // order "AB"
  '2': ['post', 'pre'], // order "BA"
  '1b': ['pre', 'post'], // /1 with the image crafting (link.ts)
  '1c': ['pre', 'post'], // /1b on the new island layout (layout.ts)
  test: ['pre', 'post'], // the testing link: as /1
};
export const QUEST_ORDER: [Cond, Cond] | null = ORDERS[LINK] ?? null;
export const QUEST_ENABLED = QUEST_ORDER !== null;

// The external survey opened at the very end (Tally), with ?order=…&test_id=…
// added for the run (quest/session.ts surveyUrl)
export const FINAL_SURVEY_URL = 'https://tally.so/r/7R8900';
// The URL parameters that carry the participant id into the survey. Tally
// fills a hidden field only from a parameter with exactly its name (case
// matters, no spaces): the form's field is `tallyid`; `test_id` stays for
// an older field of that name.
export const SURVEY_ID_PARAMS = ['tallyid', 'test_id'];

// The AI & data notice before a personal link's first start (App.tsx
// Consent): nothing is recorded before the player agrees.
export const CONSENT = {
  title: 'AI and data use in this playtest',
  intro: [
    'During this playtest, the game uses AI to interpret crafting descriptions.',
    'To evaluate the playtest, the following session data may be stored under a pseudonymous participant ID:',
  ],
  recorded: ['crafting inputs and generated results', 'feedback and recrafting actions', 'quest and session times', 'help/hint usage', 'technical errors'],
  notes: [
    'The data will only be used for the evaluation of this Bachelor project. Results presented in the thesis will be anonymized or summarized so that individual participants cannot be identified.',
    'No audio or video recordings will be made.',
    'By checking the box below, you confirm that you have read this information and agree to participate in the playtest and to the described data collection.',
  ],
  agree: 'I have read this information and agree to participate in the playtest and to the described data collection.',
  start: 'Agree and start',
  decline: 'Don’t take part',
  declined: 'Participation declined. This tab can now be closed.',
};

export type StepId =
  | 'explore'
  | 'gather'
  | 'store'
  | 'mitchy'
  | 'vehicle'
  | 'tool'
  | 'fill'
  | 'plant'
  | 'water'
  | 'harvest'
  | 'companion'
  | 'report';

// A step's hint: played only when the player clicks the light bulb in the
// quest panel (App.tsx's runHint). `focus` locks the player and glides the
// camera to the objective (then back); `bubble` leaves a "!" over it until
// the step is done; `sparkles` twinkle around the nearest resources; `blink`
// flashes the Controls bookmark; `card` is a picture hint in a modal, one
// at a time - it describes the picture in [brackets] until the art is drawn.
export type HintTarget = 'resource' | 'house' | 'mitchy' | 'shop' | 'pond' | 'garden' | 'crop';
export interface Hint {
  focus?: HintTarget;
  bubble?: boolean;
  sparkles?: boolean;
  blink?: 'controls';
  card?: string;
}

export interface Objective {
  id: StepId;
  title: string;
  icon?: string;
  task?: string; // the line next to the icon
  target?: number; // a progress counter (gather, explore)
  sub: string; // the goal
  hint: Hint;
}
export interface Questline {
  title: string;
  intro: string; // under the questline title
  steps: Objective[];
  done: { title: string; text: string }; // the QUEST COMPLETE popup
}

export const GATHER_TARGET = 3;
export const EXPLORE_TILES = 10; // YOUR FIRST STEPS: walk this far

export const QUESTLINE_1: Questline = {
  title: 'NEW BEGINNINGS',
  intro: 'Your new life in ASCIIA BAY begins here.',
  steps: [
    {
      id: 'explore',
      title: 'YOUR FIRST STEPS',
      icon: '👣',
      task: 'Explore the island',
      sub: 'Take a short walk to get your bearings.',
      hint: { blink: 'controls' },
    },
    {
      id: 'gather',
      title: 'LITTLE THINGS ADD UP',
      icon: '🌸',
      task: `Collect ${GATHER_TARGET} resources`,
      target: GATHER_TARGET,
      sub: 'Pick up flowers, stones or other useful finds.',
      hint: { focus: 'resource', sparkles: true },
    },
    {
      id: 'store',
      title: 'MAKE YOURSELF AT HOME',
      icon: '🏠',
      task: 'Store an item at home',
      sub: 'Use the storage inside your house.',
      hint: { focus: 'house', bubble: true },
    },
    {
      id: 'mitchy',
      title: 'CHECK IN WITH MITCHY',
      icon: '🐾',
      task: 'Talk to Mitchy',
      sub: 'Let Mitchy know how you’re settling in.',
      hint: { focus: 'mitchy', bubble: true },
    },
    {
      id: 'vehicle',
      title: 'BEYOND THE SHORE',
      icon: '🛶',
      task: 'Craft a way across the water',
      sub: 'Mitchy’s shop is across the bay.',
      hint: {
        card: '[Picture: a little boat inside a speech bubble]\nOpen the inventory with I and use a crafting token. Describe something that floats, then place it on the water.',
      },
    },
  ],
  done: { title: 'NEW BEGINNINGS', text: 'Your first adventure brought you all the way across the bay!' },
};

export const QUESTLINE_2: Questline = {
  title: 'GROWING ROOTS',
  intro: 'Time to make this little island feel more like home.',
  steps: [
    {
      id: 'tool',
      title: 'A GARDEN OF YOUR OWN',
      icon: '💧',
      task: 'Craft a watering tool',
      sub: 'Your first plant will need a drink.',
      hint: {
        card: '[Picture: a watering can inside a speech bubble]\nBuy a crafting token at Mitchy’s shop. Describe something that can water plants.',
      },
    },
    {
      id: 'fill',
      title: 'A LITTLE WATER GOES A LONG WAY',
      icon: '💦',
      task: 'Fill your tool at the pond',
      sub: 'Equip your watering tool and stand by the water.',
      hint: { focus: 'pond', bubble: true },
    },
    {
      id: 'plant',
      title: 'PUT DOWN ROOTS',
      icon: '🌱',
      task: 'Plant your seed',
      sub: 'Choose an empty spot in the garden bed.',
      hint: { focus: 'garden', bubble: true },
    },
    {
      id: 'water',
      title: 'HELP IT FLOURISH',
      icon: '💧',
      task: 'Water your plant',
      sub: 'Keep watering until the bar fills.',
      hint: {
        card: '[Picture: the I key, then the watering can is equipped in the inventory]\nPress I and equip your watering tool. Stand beside your plant and hold F until the bar fills.',
      },
    },
    {
      id: 'harvest',
      title: 'THE FIRST HARVEST',
      icon: '🌿',
      task: 'Harvest your plant',
      sub: 'Pick your crop when it’s fully grown.',
      hint: { focus: 'crop', bubble: true },
    },
    {
      id: 'companion',
      title: 'A FRIEND OF YOUR OWN',
      icon: '🐾',
      task: 'Craft and equip a companion',
      sub: 'Use a crafting token to make a friend for your travels.',
      hint: { focus: 'shop', bubble: true }, // the token for it is bought in the shop
    },
    {
      id: 'report',
      title: 'SOMETHING TO SHOW',
      icon: '🐈',
      task: 'Talk to Mitchy',
      sub: 'Show Mitchy what you’ve made.',
      hint: { focus: 'mitchy', bubble: true },
    },
  ],
  done: { title: 'GROWING ROOTS', text: 'Little by little, this place is becoming your own.' },
};

export const REPLAY: Questline = {
  title: 'SECOND JOURNEY',
  intro: 'Take another trip across the bay with a new way to craft.',
  steps: [
    {
      id: 'vehicle',
      title: 'ACROSS THE BAY, ONCE MORE',
      icon: '🛶',
      task: 'Craft a way across the water',
      sub: 'Create another way to reach Mitchy’s shop.',
      hint: { card: '[Picture: a ship with a ? on it]\nUse a crafting token from the inventory to make something that floats.' },
    },
    {
      id: 'tool',
      title: 'A GARDEN OF YOUR OWN',
      icon: '💧',
      task: 'Craft a watering tool',
      sub: 'Your next plant will need a drink.',
      hint: { card: '[Picture: a watering can with a ? above it]\nUse a crafting token to make something that can water plants.' },
    },
    {
      id: 'fill',
      title: 'A LITTLE WATER GOES A LONG WAY',
      icon: '💦',
      task: 'Fill your tool at the pond',
      sub: 'Equip your watering tool and stand by the water.',
      hint: { focus: 'pond', bubble: true },
    },
    {
      id: 'plant',
      title: 'PUT DOWN ROOTS',
      icon: '🌱',
      task: 'Plant your seed',
      sub: 'Choose an empty spot in the garden bed.',
      hint: { focus: 'garden', bubble: true },
    },
    {
      id: 'water',
      title: 'HELP IT FLOURISH',
      icon: '💧',
      task: 'Water your plant',
      sub: 'Keep watering until the bar fills.',
      hint: { card: '[Picture: the player walks up to the seed, then the F key]\nEquip your watering tool. Stand beside your plant and hold F until the bar fills.' },
    },
    {
      id: 'harvest',
      title: 'THE FIRST HARVEST',
      icon: '🌿',
      task: 'Harvest your plant',
      sub: 'Pick your crop when it’s fully grown.',
      hint: { card: '[Picture: the player stands next to the grown crop, the F key]\nStand beside the fully grown plant and press F to harvest.' },
    },
    {
      id: 'companion',
      title: 'A FRIEND OF YOUR OWN',
      icon: '🐾',
      task: 'Craft and equip a companion',
      sub: 'Use a crafting token to make a friend for your travels.',
      hint: { focus: 'shop', bubble: true },
    },
    {
      id: 'report',
      title: 'SOMETHING TO SHOW',
      icon: '🐈',
      task: 'Talk to Mitchy',
      sub: 'Show Mitchy what you’ve made.',
      hint: { focus: 'mitchy', bubble: true },
    },
  ],
  done: { title: 'SECOND JOURNEY', text: 'You’ve explored two different ways to bring your ideas to life!' },
};

// The housewarming gift (after the first trip to the shop, and again in the
// replay): two seeds, named only by a hint so what grows stays a surprise
export type SeedKind = 'strawberry' | 'pumpkin';
export const SEED_CHOICES: { kind: SeedKind; option: string; name: string; desc: string }[] = [
  {
    kind: 'strawberry',
    option: 'Tiny sweet seed',
    name: 'Tiny sweet seed',
    desc: 'Mitchy’s gift. It dreams of something small, red and sweet.',
  },
  {
    kind: 'pumpkin',
    option: 'Round golden seed',
    name: 'Round golden seed',
    desc: 'Mitchy’s gift. It dreams of something big, round and golden.',
  },
];

// ---- Mitchy's lines (his voice: docs/voice/Mitchy.md) ----
export const LINES = {
  // Cinematic A: the token hand-over when the player comes back
  handoverBefore: [
    'Ah, there you are! I was beginning to suspect the flowers had adopted you.',
    'You’ve earned something a little special. Hold out your hand.',
  ],
  handoverAfter: [
    'It’s a crafting token. Tell me what you’d like to make and what it should do.',
    'My shop is across the bay. Make us something that floats, and we’ll go together.',
  ],
  // Cinematic B and C: arriving at the shop island (equivalent in length)
  arrive1: 'There it is. My little shop! Stop by when you have a moment. I’ve got something for you.',
  arrive2: 'There’s my little shop again! Come by when you’re ready. I’ve got something for you.',
  // the housewarming gift at the shop (SEED_CHOICES)
  giftOffer: 'Welcome to my shop! Pick a seed for your new garden. What grows is a surprise.',
  giftOfferAgain: 'Another trip, another seed. Which one takes your fancy this time?',
  giftThanks: 'A fine choice. Find it a nice spot and give it a drink.',
  // the temporary option when reporting back
  doneOption: 'I’m ready to show you.',
  doneReply: 'You’ve picked things up quickly. The island suits you.',
  // before the rating questions (one line, identical for both conditions)
  ratingIntro: 'I’d like to hear how that went for you. I have a few quick questions.',
  // the very end
  end: [
    'Thank you for spending the day with me. You’ve given me plenty to think about.',
    'There’s one last survey. It opens in a new tab and takes about five minutes.',
  ],
  // the crafted water vehicle
  launch: 'Place on water',
  // (the F prompt's words; the panel's title is made of them: askFor in interact.ts)
  board: 'enter ship',
  boardYes: 'Enter',
  stow: 'return to inventory',
  stowYes: 'Return to inventory',
  land: 'disembark ship',
  landYes: 'Disembark',
  landNo: 'Keep sailing',
  landFar: 'Move closer to the shore.',
  needFill: 'Your watering tool is empty. Refill it at the pond.',
};

// ---- the rating questions, identical for both conditions ----
// PLACEHOLDER wording (the user will replace it): neutral, one per area the
// test measures, all on the same 1-5 scale.
export interface RatingQuestion {
  id: string; // stored with the answer; keep stable once testing starts
  text: string;
  low: string; // label under 1
  high: string; // label under 5
}
export const RATING_SCALE = [1, 2, 3, 4, 5] as const;
export const RATING_QUESTIONS: RatingQuestion[] = [
  { id: 'control', text: 'How much control did you feel you had over what was crafted?', low: 'none', high: 'a lot' },
  { id: 'match', text: 'How closely did the crafted results match what you expected?', low: 'not at all', high: 'exactly' },
  { id: 'frustration', text: 'How frustrating was crafting?', low: 'not at all', high: 'very' },
  { id: 'ease', text: 'How easy was it to understand how crafting works?', low: 'very hard', high: 'very easy' },
  { id: 'overall', text: 'How would you rate the crafting experience overall?', low: 'very poor', high: 'very good' },
];

// ---- the test transition screen ----
export const TRANSITION = {
  title: 'You completed part 1 :)',
  text: 'Part 2 returns to an earlier point in the tutorial. The crafting quests repeat with a different interface as part of the playtest.',
  begin: 'Begin Part 2',
};

// ---- first discoveries: a small toast the first time the player does each
// of these during the quests (App.tsx's discover), playful since there's no
// completion animation ----
export type DiscoveryId = 'resource' | 'settings' | 'controls' | 'map' | 'home';
export const DISCOVERIES: Record<DiscoveryId, { title: string; sub: string }> = {
  resource: { title: 'A Pocketful of Possibilities', sub: 'Your first resource! Sell it at Mitchy’s shop for coins.' },
  settings: { title: 'A Little Know-How', sub: byInput('Press O to open Settings.', 'Open Settings from the player menu.') },
  controls: { title: 'Getting the Hang of It', sub: 'Find all controls in Settings.' },
  map: { title: 'The Lay of the Land', sub: byInput('Press M to open the island map.', 'Open the island map from the player menu.') },
  home: { title: 'A Place to Call Your Own', sub: 'Welcome home! Store your finds here.' },
};

// a step by its id, in whichever questline it's in
export function objectiveById(id: string): Objective | null {
  for (const l of [QUESTLINE_1, QUESTLINE_2, REPLAY]) {
    const o = l.steps.find((x) => x.id === id);
    if (o) return o;
  }
  return null;
}
