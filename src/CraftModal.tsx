// Mitchy's Workshop — the crafting panel. The player describes an item and
// the LLM builds an ASCII sprite. Reuses the craft backend in llm.ts
// (streaming hooks, alternatives, mitchy chat); this file is purely the UI +
// state machine.
//
// Layout (design system, see src/ui):
//   ← back                                                        ✕
//                                                                 ¤ money
//   ┌ the chat ────────────────────────────────────────────┐▐ bookmark
//   │ [Mitchy]  ┌ bubble ┐                                 │  (past chats)
//   │           └────────┘              ┌ bubble ┐ [You]   │
//   │                                   └────────┘         │
//   │ ┌ your prompt (80 signs) ─────────────┐ [ Craft it! ] │
//   └──────────────────────────────────────────────────────┘
//
// The bookmark opens the chat history as a column on the right; picking a
// past craft shows its chat in place of the current one. ← steps back
// (history → current chat); Esc, ✕ and ← on the current chat always ask
// before leaving, and [F] confirms like the world's interaction prompts.
//
// With `choices` (the /3 test link) a craft first runs a preflight: when the
// request can't be drawn as asked, Mitchy offers two concepts or his own
// hunch ("Surprise me") before drawing anything; the shown result is always
// exactly what the player gets. There, leaving never throws a finished
// design away: the last result goes into the inventory.
//
// With `clarify` (the /1 test link) a new idea first gets Mitchy's two
// questions, always the mood (all eight) and one the AI picks (one message each, "Let Mitchy decide" always offered), then his plan
// with every answer changeable; Craft it! commits, Esc skips. Each result is
// rated in a fixed-size panel (CraftClarify.tsx); failures offer no
// alternatives. Leaving keeps the last finished design, as above.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useMitchyLook } from './useMitchyLook';
import * as S from './sprites';
import { craftItem, imageResult, unreachable, mitchyChat, getMitchyLine, preflightCraft, clarifyPrompt, localClarify, type ClarifyResult } from './llm';
import type { AiDown, ClarifyQuestion, CraftClarify, CraftConcept, OwnedItem, ShopItem } from './llm';
import { AiDownPopup, noteAiDown, clearAiDown, type Down } from './AiDownPopup';
import { clarifyGuidance } from './craft';
import { ClarifyPlan, RatingPanel, YOU_DECIDE, type RateStep } from './CraftClarify';
import { RATE_Q, RATE_THANKS, RatingChat, TAGS_Q, VOTE_LABEL } from './RatingChat';
import { FeedbackVote, TuneQuestions } from './CraftFeedback';
import { appliedLabels, isKind, KIND_LABEL, savePrefs, type Kind, type Prefs, type Scope } from './craft/prefs';
import {
  cleanTag,
  FEEDBACK_REASONS,
  POSITIVE_REASONS,
  type ClarifyLog,
  type Fallback,
  type FeedbackReason,
  type PositiveReason,
} from './feedback/schema';
import { logEvent } from './quest/runlog';
import { loadCrafts, loadSharedTags, newFeedbackId, playerId, sendFeedback, SESSION, type OthersCraft, type SharedTags } from './feedback/client';
import { appendHistory, ago, loadHistory, type CraftRecord, type ChatLine } from './craftHistory';
import { MITCHY_NAME } from './introPartB';
import {
  Bubble,
  ChatMessage,
  ChoicePanel,
  FitSprite,
  Frame,
  IconArrowRight,
  IconHammer,
  IconHistory,
  Sheet,
  type Speaker,
  type SpriteLook,
} from './ui';
import { NEW_DESIGN } from './design';
import { isOffline } from './recovery/online';
import { coins } from './text';
import { Blueprint } from './ui/Blueprint';
import { applyEdit, craftNow, planLines, readPlan, revise, START_COLOURS, START_SIZES, SURPRISE_IDEAS, type Plan } from './craft/imagePlan';
import { PaintWorkshop, type PaintHandle } from './craft/PaintWorkshop';
import { PaintLeave } from './craft/PaintLeave';
import type { PaintWorld } from './craft/PaintFrame';
import type { CraftResult } from './llm';

// (/1b, imagePlan) crafts per token: the first craft and every executed iteration
const CRAFTS = 3;
// other players' crafts: per page of the bubble, and the object types' names
const OTHERS_PER_PAGE = 6;
const KIND_WORDS: Record<string, string> = { vehicle: 'vehicles', pets: 'pets', plant: 'plants', clothing: 'clothes', food: 'food', utensils: 'things' };
const othersLook = (c: OthersCraft): SpriteLook => ({ sprite: c.sprite.lines, colors: c.sprite.colors, bg: c.sprite.bg, palette: c.sprite.palette });
// the plan's suggestions the player hasn't added yet
const freshSuggestions = (p: Plan) => p.intent.suggestions.filter((s) => !p.prompt.toLowerCase().includes(s.toLowerCase()));

// (imagePlan) how long Mitchy types a message, like a person in a messenger:
// 1.2 s for a short one, 4.5 s at most
function typingMs(t: Turn): number {
  const text = t.kind === 'text' ? t.text : t.kind === 'alts' ? t.intro : t.kind === 'revise' ? [...t.changes, t.keeps].join(' ') : '';
  return Math.min(4500, Math.max(1200, 700 + text.length * 25));
}
const TypingDots = () => (
  <span className="cw3-dots">
    <span />
    <span />
    <span />
  </span>
);
// the start tags: what they make Mitchy ask
type StartPick = 'colour' | 'size';
const START_ASK: Record<StartPick, string> = { colour: 'What colour would you like?', size: 'How big should it be?' };

export const PROMPT_MAX = 80;
// One paid rework of a finished design: the player says what to change and
// Mitchy crafts it again. Once per token; refunded if the rework fails.
export const ADJUST_PRICE = 12;
// Mitchy's Recraft, paid at the shop before the workshop opens
export const RECRAFT_COINS = 12;

// his portrait follows his current look (the world editor can swap it)
const mitchySpeaker = (): Speaker => ({ name: MITCHY_NAME, look: S.MITCHY_PORTRAIT_LOOK, solid: {}, cover: true, fill: 1 });

// input → working → (choosing | clarifying →) working → failed | success → folded
// (the AI couldn't be reached: back to before the send, a popup explains, see `undo`)
// (imagePlan) planning: the plan bubble is open; picking: the drafts are shown
type Phase = 'input' | 'working' | 'choosing' | 'clarifying' | 'planning' | 'picking' | 'failed' | 'success' | 'folded';

type Result = { item: ShopItem; prompt: string };

// (feedback) the rating of the result on the table — see CraftFeedback.tsx
interface Fb {
  id: string;
  at: number;
  result: Result;
  kind: Kind | null;
  applied: Prefs;
  fallback?: Fallback; // drawn offline, not by the AI
  adjusted: boolean;
  vote: 'up' | 'down' | null;
  reasons: FeedbackReason[];
  commentOpen: boolean;
  comment: string;
  step: 'vote' | 'tuning' | 'tuned';
  answers: Prefs | null;
  scope: Scope | null;
  // (clarify, the /1 link) the rating panel: vote → tags → thank-you
  rstep: RateStep;
  picked: string[]; // standard and other players' tags
  ownOpen: boolean;
  own: string; // the player's own tag
  rateAt?: number; // (new design) finished: the chat turn the rating's bubbles stand before
  clarify: ClarifyLog | null; // the pre-clarification behind this result
}

// (clarify) Mitchy's questions before a craft: picks[i] is the chosen option,
// null = "Let Mitchy decide", undefined = not answered yet; `step` = the question
// being asked (questions.length once the plan panel shows); `run` crafts.
interface Clar {
  prompt: string;
  questions: ClarifyQuestion[];
  picks: (number | null | undefined)[];
  step: number;
  t0: number;
  locked: boolean; // crafting started: the answers are final
  run: (c: CraftClarify, log: ClarifyLog) => void;
}

type Turn =
  | { who: 'mitchy' | 'me'; kind: 'text'; text: string }
  | { who: 'mitchy'; kind: 'result'; item: ShopItem; prompt: string; status?: string; tag?: string; made?: string[] }
  | { who: 'mitchy'; kind: 'alts'; intro: string; options: string[] }
  | { who: 'mitchy'; kind: 'concepts'; concepts: [CraftConcept, CraftConcept]; surprise: string }
  | { who: 'mitchy'; kind: 'plan' } // (clarify) the plan panel, live from `clar`
  | { who: 'mitchy'; kind: 'drawing'; src: string } // (/4) the AI's own drawing, before it became glyphs
  // (imagePlan) the plan bubble (live from `iplan`), the drafts, a proposed change
  | { who: 'mitchy'; kind: 'others' } // other players' crafts (live from `others`)
  | { who: 'mitchy'; kind: 'peek'; craft: OthersCraft } // one of them, opened
  | { who: 'mitchy'; kind: 'revise'; changes: string[]; keeps: string; prompt: string };

// one line of the conversation, for the run log
function turnLog(t: Turn): Record<string, unknown> | null {
  if (t.kind === 'text') return { who: t.who, text: t.text };
  if (t.kind === 'result') return { who: 'mitchy', result: t.item.name, prompt: t.prompt };
  if (t.kind === 'alts') return { who: 'mitchy', text: t.intro, options: t.options };
  if (t.kind === 'concepts') return { who: 'mitchy', concepts: t.concepts.map((c) => c.name), surprise: t.surprise };
  if (t.kind === 'peek') return { who: 'mitchy', peek: t.craft.name };
  if (t.kind === 'revise') return { who: 'mitchy', changes: t.changes, keeps: t.keeps };
  return null;
}

// /1: how long a finished craft is shown on its own before the rating
const RESULT_PAUSE_MS = 1500;
const CONCEPT_LETTERS = ['A', 'B'] as const;

const STAGE_TEXT: Record<string, string> = {
  image: 'Sketching your idea…',
  drawing: 'Drawing your creation…',
  retrying: 'Working on your design…',
  thinking: 'Planning your design…',
};

const lookOf = (it: {
  sprite: string[];
  colors?: string[];
  bg?: string[];
  palette?: Record<string, string>;
  color?: string;
  textureModifier?: SpriteLook['texture'];
}): SpriteLook => ({
  sprite: it.sprite,
  colors: it.colors,
  bg: it.bg,
  palette: it.palette,
  color: it.color,
  texture: it.textureModifier,
});

// A crafted item inside a bubble: the picture in its own frame, name and
// its one-line function under it.
// (feedback) `tag`: its kind, `made`: the preferences it was crafted with.
function ResultCard({
  look,
  name,
  desc,
  tag,
  made,
}: {
  look: SpriteLook;
  name: string;
  desc?: string;
  tag?: string;
  made?: string[];
}) {
  return (
    <div className="cw3-card">
      <Frame className="cw3-art" brackets={false}>
        <FitSprite look={look} fill={0.82} maxScale={2.4} cells />
      </Frame>
      <div className="cw3-card-name">
        {name}
        {tag && <span className="fb-kind-tag">{tag}</span>}
      </div>
      {desc && <div className="ds-muted">“{desc}”</div>}
      {made && made.length > 0 && <div className="fb-made">made with: {made.map((m) => m.replace(/ /g, '\u00a0')).join('\u00a0· ')}</div>}
    </div>
  );
}

export default function CraftModal({
  token,
  player,
  world,
  choices = false,
  feedback = false,
  clarify = false,
  imagePlan = false,
  cond,
  launch,
  resume,
  reworks,
  money,
  onSpend,
  draft,
  onDraft,
  onDraftLost,
  savedAt,
  hasSave,
  onBackup,
  onConsume,
  onClose,
  confirmClose,
  onConfirmChange,
  onBusyChange,
  onDoneChange,
}: {
  token: OwnedItem;
  player: Speaker; // the player's name and face, for their side of the chat
  world: PaintWorld; // the game behind the panel (the paint workshop's preview)
  choices?: boolean; // the /3 flow: preflight + concepts, no auto retry, keep the last result on leave
  feedback?: boolean; // the /2 flow: rate each result, tune future crafts (CraftFeedback.tsx), keep the last result on leave
  // the /1b flow (craft/imagePlan.ts): a plan with a free sketch instead of the
  // questions, 3 drafts to pick from, refining with 2 energy per token
  imagePlan?: boolean;
  clarify?: boolean; // the /1 flow: Mitchy's questions before crafting, then rate each result (CraftClarify.tsx), keep the last result on leave
  cond?: 'pre' | 'post'; // the quest user test's active condition, stored with every rating
  // the quest's water vehicle: an extra first option that takes the item
  // (into the inventory) and lets App set it on the water
  launch?: { label: string; go: () => void };
  // a recraft (Mitchy's Recraft, already paid): that item's old chat comes
  // back and he waits for the new prompt
  // `item`: the item being recrafted, shown as Mitchy's result card first (as in crafting)
  resume?: { name: string; chat: ChatLine[]; item?: ShopItem; prompt?: string };
  // reworks of this item (the in-panel "Adjust" and Mitchy's Recraft
  // together): how many it has had and how many it may have; onRework runs
  // when one starts. Without it: one adjustment, as on the open links.
  reworks?: { used: number; of: number; chain?: string; onRework?: (n: number) => void };
  money: number;
  onSpend: (coins: number) => void; // negative = refund
  // the idea typed in an earlier, cut off visit; onDraft keeps the current one
  draft?: string;
  onDraft?: (idea: string | undefined) => void;
  onDraftLost: () => void; // the sent description couldn't be put back
  // for the popup when crafting can't be reached
  savedAt: number | null;
  hasSave: boolean;
  onBackup: () => void;
  onConsume: (equip: boolean, item: ShopItem) => void; // spend token, equip if asked — does NOT close
  onClose: () => void;
  confirmClose: boolean; // App raises this on Esc / outside-click
  onConfirmChange: (v: boolean) => void;
  onBusyChange: (busy: boolean) => void;
  onDoneChange: (done: boolean) => void;
}) {
  useMitchyLook();
  const mitchy = mitchySpeaker();
  void token;
  const [phase, setPhase] = useState<Phase>('input');
  const [thread, setThread] = useState<Turn[]>(() =>
    resume
      ? [
          ...resume.chat.map((l): Turn => ({ who: l.who, kind: 'text', text: l.text })),
          ...(resume.item ? [{ who: 'mitchy', kind: 'result', item: resume.item, prompt: resume.prompt ?? '', status: `Here’s the current version of ${resume.name}.` } as Turn] : []),
          {
            who: 'mitchy',
            kind: 'text',
            text: `What would you like to change about ${resume.name}?`,
          },
        ]
      : [
          {
            who: 'mitchy',
            kind: 'text',
            text: 'What shall we make today? Tell me what you’d like it to do.',
          },
        ],
  );
  const [input, setInput] = useState(draft ?? '');
  // (a sent idea stays kept until its result is taken)
  useEffect(() => {
    if (phase === 'input') onDraft?.(input.trim() ? input : undefined);
  }, [input, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const [busyLine, setBusyLine] = useState<string | null>(null);
  const [stage, setStage] = useState<string | null>(null);
  const [partial, setPartial] = useState<string[]>([]);
  const partialLevel = useRef(-1);
  const [popup, setPopup] = useState<Result | null>(null);
  // (choices) the latest finished design not yet taken, kept while a rework
  // runs — what leaving saves; plus whether a paid rework is in flight
  const lastResult = useRef<Result | null>(null);
  const reworking = useRef(false);
  const closed = useRef(false); // left the workshop: late results are ignored
  const [history, setHistory] = useState<CraftRecord[]>(() => loadHistory());
  const [historyOpen, setHistoryOpen] = useState(false);
  const [viewRec, setViewRec] = useState<CraftRecord | null>(null); // a past craft's chat in place of the current one
  const [adjusting, setAdjusting] = useState(false); // typing what to change
  // reworks used on this item; all used: no more "Adjust"
  const reworksUsed = useRef(reworks?.used ?? 0);
  const reworksOf = reworks?.of ?? 1;
  const [adjusted, setAdjusted] = useState(reworksUsed.current >= reworksOf);
  const [optSel, setOptSel] = useState(0);
  const [fb, setFb] = useState<Fb | null>(null);
  // /1: the finished craft stands alone for a moment before the rating
  // panel slides in below it, so the player sees the result first
  const [rateFor, setRateFor] = useState<string | null>(null);
  const fbId = fb?.id;
  const rateShown = !!fbId && rateFor === fbId;
  useEffect(() => {
    if (!clarify || !fbId) return;
    const t = window.setTimeout(() => setRateFor(fbId), RESULT_PAUSE_MS);
    return () => window.clearTimeout(t);
  }, [fbId]); // eslint-disable-line react-hooks/exhaustive-deps
  const fbRef = useRef(fb);
  fbRef.current = fb;
  const [leaveSel, setLeaveSel] = useState(0);
  const [clar, setClar] = useState<Clar | null>(null);
  const clarRef = useRef(clar);
  clarRef.current = clar;
  const [peers, setPeers] = useState<SharedTags>({ up: [], down: [] });
  // (imagePlan) the plan being edited, its free sketch, the refining state
  const [iplan, setIplan] = useState<Plan | null>(null);
  const [planBusy, setPlanBusy] = useState(false);
  const [craftsUsed, setCraftsUsed] = useState(0);
  const craftsLeft = CRAFTS - craftsUsed;
  // other players' related crafts (by object type), the bubble's tab and page
  const [others, setOthers] = useState<{ groups: { kind: string; items: OthersCraft[] }[]; tab: number; page: number } | null>(null);
  // the paint workshop open on this result
  const [painting, setPainting] = useState<Result | null>(null);
  const paint = useRef<PaintHandle>(null);
  const painted = useRef<Result | null>(null); // saved there
  const [paintAsk, setPaintAsk] = useState(false); // "Go back?"
  const [revising, setRevising] = useState(false);
  const [proposal, setProposal] = useState<{ prompt: string; changes: string[]; keeps: string; change: string } | null>(null);
  const [tagsOpen, setTagsOpen] = useState(false); // the plan's ideas: only after a click into the field
  // the start tags: the one being asked about, and the picked ones (tags in the field)
  const [startAsk, setStartAsk] = useState<StartPick | null>(null);
  const [startPicks, setStartPicks] = useState<Partial<Record<StartPick, string>>>({});
  const surprise = useRef(''); // the idea last filled in
  // Mitchy writes like a person (/1b, /1c): of `thread` the first `shown` turns are
  // in the chat, the rest he types one after another. The player's own lines
  // appear at once, before what he hasn't sent yet
  const live = imagePlan;
  const [shown, setShown] = useState(() => (resume ? thread.length - 1 : 0));
  const shownRef = useRef(shown);
  const [asking, setAsking] = useState(0); // answers of hers still on their way
  const [playerTyping, setPlayerTyping] = useState(false);
  // the picture behind the result on the table (what a refinement edits), and
  // the earlier versions (to go back to)
  type ImgState = { url: string; prompt: string; plan: Plan };
  const lastImg = useRef<ImgState | null>(null);
  const pendingImg = useRef<ImgState | null>(null);
  const [versions, setVersions] = useState<{ res: Result; img: ImgState | null }[]>([]);
  // ---- one attempt at a time ----
  // A send that is on its way: `undo` puts everything back as it was before
  // it (the description to edit, coins paid for an adjustment, a counted
  // craft). Taken once: by the result, a cancel, a failure or leaving. An
  // answer that comes after that belongs to no attempt and is ignored.
  const attempt = useRef<{ id: number; undo: () => void } | null>(null);
  const lastId = useRef(0);
  const begin = (undo: () => void): number => {
    const id = ++lastId.current;
    attempt.current = { id, undo };
    return id;
  };
  const isLive = (id: number) => !closed.current && attempt.current?.id === id;
  function undoAttempt() {
    const a = attempt.current;
    attempt.current = null;
    a?.undo();
  }
  // the sent description, back in the field to edit (with the picked colour and size)
  const sent = useRef<{ text: string; picks: Partial<Record<StartPick, string>> } | null>(null);
  function restoreIdea(text: string) {
    const s = sent.current ?? { text: text.slice(0, PROMPT_MAX), picks: {} };
    setInput(s.text);
    setStartPicks(s.picks);
    if (!s.text.trim()) onDraftLost();
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }
  // back to a quiet workshop, nothing running
  function calm(to: Phase) {
    reworking.current = false;
    setPhase(to);
    setStage(null);
    setPartial([]);
    setBusyLine(null);
    setPlanBusy(false);
  }
  // The AI couldn't be reached: the attempt is undone and a popup says so.
  // Nothing is sent again on its own (no timer, no reconnect).
  const [aiDown, setAiDown] = useState<Down | null>(null);
  const [resending, setResending] = useState(false); // the player's own send after a failure
  const failedSends = useRef(0);
  function goOffline(info: AiDown, kept = keptText(true)) {
    undoAttempt();
    failedSends.current = noteAiDown();
    setResending(false);
    setAiDown({ info, attempt: failedSends.current, offline: isOffline(), kept });
  }
  // got through: the failures before don't count any more
  function gotThrough() {
    failedSends.current = 0;
    setResending(false);
    clearAiDown();
  }
  // what a stopped attempt leaves the player with, when it isn't simply an
  // unused crafting token (undefined). `after`: the coins are back already
  function keptText(after: boolean): ReactNode {
    const r = reworking.current;
    const name = lastResult.current?.item.name;
    if (r && name)
      return imagePlan ? (
        <>
          <b>{name}</b> is still here, and you have the same number of crafts left.
        </>
      ) : (
        <>
          <b>{name}</b> is still here. The <b>{ADJUST_PRICE} coins</b> {after ? 'have been' : 'will be'} refunded.
        </>
      );
    if (name)
      return (
        <>
          <b>{name}</b> is still here.
        </>
      );
    if (resume)
      return (
        <>
          The original item is safe. The <b>{RECRAFT_COINS} coins</b> will be refunded if you leave now.
        </>
      );
    return undefined;
  }
  // (the blueprint) the player stops a craft that takes too long
  function cancelCraft() {
    if (!attempt.current) return; // finished just now, or clicked twice
    undoAttempt();
    setResending(false);
  }
  // the confirmation belongs to one attempt: it goes when that one is done
  const [stopAsk, setStopAsk] = useState<number | null>(null);
  const [stopSel, setStopSel] = useState(0);
  const stopping = stopAsk !== null && attempt.current?.id === stopAsk;
  const askStop = () => {
    setStopSel(0);
    setStopAsk(attempt.current?.id ?? null);
  };
  const pickStop = (i: number) => {
    setStopAsk(null);
    if (i === 1) cancelCraft();
    else document.querySelector<HTMLElement>('.bp-stop')?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!stopping || confirmClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') pickStop(0);
      else if (e.key.toLowerCase() === 'f') pickStop(1);
      else if (e.key === 'Enter') pickStop(stopSel);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') setStopSel((s) => 1 - s);
      else return;
      e.preventDefault();
      e.stopImmediatePropagation(); // (Esc: back to waiting, not out of the workshop)
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });
  const cancelNote = () => `Cancel to edit and resend the description in the workshop. ${cancelCost()}`;
  const cancelCost = () =>
    reworking.current ? (imagePlan ? 'It won’t use a craft.' : `The ${ADJUST_PRICE} coins will be refunded.`) : resume ? 'The original item stays as it is.' : 'The crafting token won’t be used.';
  // No connection: a step that needs crafting doesn't even start, and what is typed stays
  function connected(): boolean {
    if (!isOffline()) {
      if (failedSends.current) setResending(true);
      return true;
    }
    goOffline({ failure: 'network', status: null, detail: 'offline' });
    return false;
  }
  useEffect(() => {
    if (clarify) void loadSharedTags().then(setPeers);
  }, [clarify]);
  const inputRef = useRef<HTMLInputElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  // the prompt row lies over the chat's bottom (the newest message shows under it): its height
  // as --cw3-bh on the frame, so the chat can scroll its last message above it
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bottomRef.current;
    const frame = el?.parentElement;
    if (!el || !frame || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      // a chat read at its end stays at its end when the row grows (the ideas appear)
      const chat = chatRef.current;
      const atEnd = !!chat && chat.scrollHeight - chat.scrollTop - chat.clientHeight < 160;
      frame.style.setProperty('--cw3-bh', `${Math.ceil(el.offsetHeight)}px`);
      if (chat && atEnd) chat.scrollTop = chat.scrollHeight;
    });
    ro.observe(el);
    return () => ro.disconnect();
  });

  const busy = phase === 'working';
  const done = phase === 'folded';
  useEffect(() => onBusyChange(busy), [busy, onBusyChange]);
  useEffect(() => onDoneChange(done), [done, onDoneChange]);

  const push = (t: Turn) => {
    if (!live || t.who !== 'me') return setThread((l) => [...l, t]);
    const at = shownRef.current++;
    setShown(shownRef.current);
    setThread((l) => [...l.slice(0, at), t, ...l.slice(at)]);
  };
  const waiting = live && (planBusy || asking > 0);
  const nextTurn = live ? thread[shown] : undefined;
  const settled = !waiting && !nextTurn; // he has sent everything
  // the time he already "typed" while his answer was on its way counts
  const typedSince = useRef(0);
  useEffect(() => {
    if (waiting) typedSince.current = Date.now();
  }, [waiting]);
  const craftedAt = useRef(0);
  useLayoutEffect(() => {
    if (!busy) craftedAt.current = Date.now();
  }, [busy]);
  useLayoutEffect(() => {
    if (!nextTurn || painting) return;
    const show = () => setShown(++shownRef.current);
    // a finished craft is there at once: the blueprint was the wait
    if (nextTurn.who === 'me' || (nextTurn.kind === 'result' && !busy && Date.now() - craftedAt.current < 300)) return show();
    const spent = typedSince.current ? Date.now() - typedSince.current : 0;
    typedSince.current = 0;
    const t = window.setTimeout(show, Math.max(400, typingMs(nextTurn) - spent));
    return () => window.clearTimeout(t);
  }, [nextTurn, !!painting]); // eslint-disable-line react-hooks/exhaustive-deps
  // the player's own dots: until the message is sent or a while after the last key
  useEffect(() => {
    if (!playerTyping) return;
    const t = window.setTimeout(() => setPlayerTyping(false), input ? 3000 : 0);
    return () => window.clearTimeout(t);
  }, [playerTyping, input]);

  // ---- crafting ----
  // `rework`: the previous result being adjusted — `text` is then only the
  // change, and the craft runs on the old prompt plus that change.
  // `how.say`: the player's line when it isn't the prompt itself (a concept
  // pick); `how.direct`: skip the preflight (a picked concept or one of
  // Mitchy's alternatives); `how.surprise`: Mitchy's own hunch, revealed.
  function startCraft(
    text: string,
    rework?: Result,
    // result: (imagePlan) the craft already running (a finished draft, an
    // edit) instead of craftItem; quiet: the player's line is already shown;
    // undo: puts back what this send took (see `attempt`)
    how: { say?: string; direct?: boolean; surprise?: boolean; result?: () => Promise<CraftResult>; quiet?: boolean; undo?: () => void } = {},
  ) {
    const craftPrompt = rework ? `${rework.prompt}, but ${text}` : text;
    const said = thread.length; // (an undone send takes its messages back too: it is in the field again)
    if (!how.quiet) push({ who: 'me', kind: 'text', text: how.say ?? text });
    // (imagePlan) a new idea gets the plan first, not the questions
    if (imagePlan && !rework && !how.direct) {
      makePlan(text);
      return;
    }
    setPhase('working');
    setStage(null);
    setPartial([]);
    setBusyLine(null);
    partialLevel.current = -1;
    reworking.current = !!rework;
    // (clarify) every craft gets Mitchy's questions first, reworks too
    const asking = clarify && !how.direct;
    const undo =
      how.undo ??
      (rework
        ? () => {
            // the paid adjustment: coins and the rework back, the change in the field again
            calm('success');
            onSpend(-ADJUST_PRICE);
            reworksUsed.current -= 1;
            reworks?.onRework?.(reworksUsed.current);
            setAdjusted(reworksUsed.current >= reworksOf);
            setClar(null);
            setThread((l) => l.slice(0, said));
            setPopup(rework);
            setAdjusting(true);
            setInput(text.slice(0, PROMPT_MAX));
            window.setTimeout(() => inputRef.current?.focus(), 0);
          }
        : () => {
            calm('input');
            setClar(null);
            setThread((l) => l.slice(0, said));
            restoreIdea(text);
          });
    let id = begin(undo);
    const building = () => getMitchyLine('busy').then((l) => isLive(id) && setBusyLine(l));
    if (!asking) void building();

    const draw = (cl?: CraftClarify, log?: ClarifyLog) => {
      if (asking) {
        id = begin(undo);
        setPhase('working');
        setStage(null);
        setPartial([]);
        setBusyLine(null);
        void building();
      }
      const mine = id;
      void (how.result?.() ?? craftItem(
        craftPrompt,
        {
          onStage: (s: string) => isLive(mine) && setStage(s),
          onLine: (line: string, _i: number, level: number) => {
            if (!isLive(mine)) return;
            if (level !== partialLevel.current) {
              partialLevel.current = level;
              setPartial([line]);
            } else setPartial((p) => [...p, line]);
          },
        },
        { retry: !choices, prefs: feedback, ...(clarify ? { clarify: cl, noAlts: true } : {}) },
      )).then((r) => {
        if (!isLive(mine)) return;
        if (!r.ok && r.aiDown) return goOffline(r.aiDown);
        gotThrough();
        finish(r, log);
      }).catch((err: unknown) => {
        if (!isLive(mine)) return;
        const down = unreachable(err);
        if (down) return goOffline(down);
        console.warn('[craft] failed:', err);
        gotThrough();
        finish({ ok: false, reply: 'That didn’t quite work. Shall we give it another try?' }, log);
      });
    };

    if (choices && !rework && !how.direct) {
      setStage('thinking');
      preflightCraft(craftPrompt).then((pf) => {
        if (!isLive(id)) return;
        if (!pf.needsChoice) return draw();
        attempt.current = null; // (his answer is here; a pick starts the craft)
        setResending(false);
        setStage(null);
        setPhase('choosing');
        push({
          who: 'mitchy',
          kind: 'text',
          text: 'I can see two ways to make this. Pick one, or let me surprise you.',
        });
        push({ who: 'mitchy', kind: 'concepts', concepts: pf.concepts, surprise: pf.surprise });
      });
    } else if (asking) {
      const ask = () => {
        setPhase('working');
        setStage('thinking');
        setBusyLine('Hmm, let me think that over.');
        const t0 = Date.now();
        const got = (res: ClarifyResult) => {
          if (!isLive(id)) return;
          setResending(false); // (only a craft that worked ends the row of failures)
          // an object the game doesn't know: Mitchy asks for another one
          if (res.retry !== undefined) {
            setBusyLine(null);
            return finish({ ok: false, reply: res.retry });
          }
          // a rework asks only about its change (and the surprise): the
          // first craft already asked about the rest
          const changed = (q: ClarifyQuestion) => q.topic === 'Surprise' || new RegExp(`\\b${q.topic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text);
          const qs = rework ? res.questions.filter(changed) : res.questions;
          if (!qs.length) return draw(undefined, { questions: [], skipped: false, ms: Date.now() - t0, outcome: 'crafted' });
          attempt.current = null; // (the questions are here; the answers start the craft)
          setStage(null);
          setBusyLine(null);
          setPhase('clarifying');
          setClar({ prompt: craftPrompt, questions: qs, picks: [], step: 0, t0: Date.now(), locked: false, run: draw });
          push({
            who: 'mitchy',
            kind: 'text',
            text: qs.length === 1 ? 'Before I start, could I check one detail?' : 'I’d like to check a few details before I start.',
          });
          push({ who: 'mitchy', kind: 'text', text: qs[0].q });
        };
        void clarifyPrompt(craftPrompt).then(got).catch((err: unknown) => {
          if (!isLive(id)) return;
          // never craft without asking: the local questions instead
          console.warn('[craft] questions failed, asking the local ones:', err);
          got(localClarify(craftPrompt));
        });
      };
      ask();
    } else draw();

    function finish(r: Awaited<ReturnType<typeof craftItem>>, log?: ClarifyLog) {
      if (closed.current) return; // left meanwhile; leave() already settled it
      reworking.current = false;
      setStage(null);
      setPartial([]);
      if (r.ok) {
        logResults.current.push({
          at: Date.now(),
          ok: true,
          prompt: craftPrompt,
          name: r.item.name,
          kind: r.kind ?? r.item.category ?? null,
          rework: !!rework,
          applied: r.applied ?? null,
          note: r.note ?? null,
          fixes: r.fixes ?? null,
          clarify: log ?? null,
          fallback: r.fallback ?? null, // drawn offline (llm.ts fallbackCraft), and why
          unknown: r.unknown ?? null, // (design B) words not known yet: crafted freely / left out
          base: r.base ?? null, // (design B) a kind of animal built from a library one
          sprite: { lines: r.item.sprite, ...(r.item.palette && r.item.colors ? { palette: r.item.palette, colors: r.item.colors } : {}) },
        });
        setPhase('success');
        if (rework && reworksUsed.current >= reworksOf && reworksOf > 1)
          push({ who: 'mitchy', kind: 'text', text: 'That was the last adjustment for this item.' });
        if (how.surprise) push({ who: 'mitchy', kind: 'text', text: 'There we are! Here’s what I came up with.' });
        // a typo the prompt reading fixed (craft/readPrompt.ts): said once, softly
        if (r.fixes?.length)
          push({ who: 'mitchy', kind: 'text', text: `I read ${r.fixes.slice(0, 3).map(([a, b]) => `“${a}” as “${b}”`).join(', ')}.` });
        const kind = feedback && isKind(r.kind) ? r.kind : null;
        const rated = feedback || clarify;
        push({
          who: 'mitchy',
          kind: 'result',
          item: r.item,
          prompt: craftPrompt,
          ...(feedback
            ? {
                tag: kind ? KIND_LABEL[kind].one : undefined,
                made: appliedLabels(r.applied ?? {}),
                status: 'There we are. What do you think?',
              }
            : clarify
              ? { status: 'There we are. What do you think?' }
              : {}),
        });
        // a colour the helper couldn't mix exactly, or (/1) a first try without
        // a reference picture: Mitchy says so under the result
        if (r.note) push({ who: 'mitchy', kind: 'text', text: r.note });
        // (design B) the words Mitchy didn't know yet, with the result
        if (feedback && r.base)
          push({ who: 'mitchy', kind: 'text', text: `I used the ${r.base.used} pattern as a starting point for ${r.base.asked}.` });
        if (feedback && r.unknown) {
          const q = (ws: string[]) => ws.map((w) => `“${w}”`).join(', ').replace(/, ([^,]*)$/, ' and $1');
          if (r.unknown.crafted.length)
            push({
              who: 'mitchy',
              kind: 'text',
              text: `I drew ${q(r.unknown.crafted)} from imagination.`,
            });
          if (r.unknown.skipped.length)
            push({
              who: 'mitchy',
              kind: 'text',
              text: `I left out ${q(r.unknown.skipped)} because you chose to skip unfamiliar details.`,
            });
        }
        setPopup({ item: r.item, prompt: craftPrompt });
        lastResult.current = { item: r.item, prompt: craftPrompt };
        // (imagePlan) the picture a refinement will edit; a normal craft has none
        lastImg.current = imagePlan && r.refImage && pendingImg.current ? { ...pendingImg.current, url: r.refImage } : null;
        pendingImg.current = null;
        if (rated)
          setFb({
            id: newFeedbackId(),
            at: Date.now(),
            result: { item: r.item, prompt: craftPrompt },
            kind,
            applied: r.applied ?? {},
            fallback: r.fallback,
            adjusted: !!rework,
            vote: null,
            reasons: [],
            commentOpen: false,
            comment: '',
            step: 'vote',
            answers: null,
            scope: null,
            rstep: 'vote',
            picked: [],
            ownOpen: false,
            own: '',
            clarify: log ?? null,
          });
      } else if (rework) {
        // the rework failed: coins back, and the previous design is still
        // there to take (or to try adjusting again)
        if (!imagePlan) onSpend(-ADJUST_PRICE);
        else setCraftsUsed((n) => Math.max(0, n - 1)); // the craft comes back
        setPhase('success');
        push({ who: 'mitchy', kind: 'text', text: imagePlan ? `${r.reply} You still have the same number of crafts left.` : `${r.reply} I’ve returned your ${coins(ADJUST_PRICE)}.` });
        push({ who: 'mitchy', kind: 'result', item: rework.item, prompt: rework.prompt });
        setPopup(rework);
      } else {
        if (clarify && log) sendClarifyOnly(craftPrompt, { ...log, outcome: 'failed', ...(!r.ok && r.error ? { error: r.error } : {}) });
        setPhase('failed');
        setInput(text.slice(0, PROMPT_MAX)); // pre-fill so they can edit instead of retype
        if (r.suggestions?.length) push({ who: 'mitchy', kind: 'alts', intro: r.reply, options: r.suggestions });
        else push({ who: 'mitchy', kind: 'text', text: r.reply });
      }
      attempt.current = null; // settled: nothing left to cancel or refund twice
      sent.current = null;
    }
  }

  // ---- (clarify) answering Mitchy's questions ----
  function answerClar(pick: number | null) {
    const c = clarRef.current;
    if (!c || c.locked || c.step >= c.questions.length) return;
    const q = c.questions[c.step];
    const o = pick === null ? null : q.options[pick];
    push({ who: 'me', kind: 'text', text: pick === null ? YOU_DECIDE : o!.label });
    // "Try another idea": back to typing, nothing crafted
    if (o?.tryAgain) {
      setClar(null);
      setPhase('failed');
      setInput(c.prompt.slice(0, PROMPT_MAX));
      push({ who: 'mitchy', kind: 'text', text: 'What would you like to try instead?' });
      return;
    }
    const picks = [...c.picks];
    picks[c.step] = pick;
    const step = c.step + 1;
    // the only question (the closest reading, a surprise): craft right away
    if (o?.final) {
      clarRef.current = { ...c, picks, step };
      commitClar(false);
      return;
    }
    if (step < c.questions.length) push({ who: 'mitchy', kind: 'text', text: c.questions[step].q });
    else {
      push({
        who: 'mitchy',
        kind: 'text',
        text: 'Here’s my plan. You can still change your answers before I start.',
      });
      push({ who: 'mitchy', kind: 'plan' });
    }
    setClar({ ...c, picks, step });
  }
  // Craft it! on the plan panel, or Esc: open questions become "Let Mitchy decide"
  function commitClar(skipped: boolean) {
    const c = clarRef.current;
    if (!c || c.locked) return;
    // a question without "You decide" left open takes its first option
    const picks = c.questions.map((q, i) => c.picks[i] ?? (q.noDecide ? 0 : null));
    if (skipped && c.step < c.questions.length)
      push({ who: 'mitchy', kind: 'text', text: 'Of course. I’ll work out the rest.' });
    setClar({ ...c, picks, locked: true });
    const answers = c.questions.map((q, i) => ({ topic: q.topic, pick: picks[i] === null ? null : q.options[picks[i]!] }));
    const chosen = answers.flatMap((a) => (a.pick ? [a.pick] : []));
    const cl: CraftClarify = {
      guidance: clarifyGuidance(answers),
      size: chosen.find((o) => o.size)?.size,
      finish: chosen.find((o) => o.finish)?.finish,
      mood: chosen.find((o) => o.mood)?.mood,
      colour: chosen.find((o) => o.colour)?.colour,
      surprise: chosen.some((o) => o.surprise),
      dropDetails: chosen.flatMap((o) => o.drop ?? []),
      replace: chosen.flatMap((o) => (o.replace ? [o.replace] : [])),
      rewrite: chosen.find((o) => o.rewrite)?.rewrite,
      themeSurprise: chosen.find((o) => o.surpriseTheme)?.surpriseTheme,
    };
    c.run(cl, clarLog(c, picks, skipped, 'crafted'));
  }
  function clarLog(c: Clar, picks: (number | null | undefined)[], skipped: boolean, outcome: ClarifyLog['outcome']): ClarifyLog {
    return {
      questions: c.questions.map((q, i) => ({
        topic: q.topic,
        q: q.q,
        options: q.options.map((o) => o.label),
        pick: picks[i] == null ? null : q.options[picks[i]!].label,
      })),
      skipped,
      ms: Date.now() - c.t0,
      outcome,
    };
  }
  // a clarification that never got rated (the craft failed, or the player
  // left before crafting) — still worth a record
  function sendClarifyOnly(prompt: string, log: ClarifyLog) {
    logClarify.current.push(log);
    void sendFeedback({
      v: 1,
      id: newFeedbackId(),
      at: Date.now(),
      player: playerId(),
      session: SESSION,
      link: window.location.pathname,
      ...(cond ? { cond } : {}),
      prompt,
      name: '',
      kind: '',
      adjusted: false,
      vote: null,
      reasons: [],
      positive: [],
      tags: [],
      clarify: log,
      comment: '',
      applied: {},
      answers: null,
      scope: null,
      sprite: { lines: [] },
    });
  }
  // Esc skips the questions instead of asking to leave. In the rating it folds the own tag's
  // field in (/alt: skips the tags; the new design wants at least one)
  useEffect(() => {
    const asking = phase === 'clarifying';
    const tagging = !!fb && fb.rstep === 'tags';
    if (!clarify || confirmClose || painting || (!asking && !(tagging && (!NEW_DESIGN || fb?.ownOpen)))) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      if (asking) commitClar(true);
      else if (NEW_DESIGN) updFb({ ownOpen: false });
      else finishRating();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  // ---- (imagePlan) the plan, the drafts, refining ----
  // a new idea (or a detail added to the plan): Mitchy reads it into a plan
  function makePlan(text: string, base?: Plan) {
    const prompt = base ? `${base.prompt}, ${text}` : text;
    const id = begin(() => {
      calm(base ? 'planning' : 'input');
      if (base) setInput(text.slice(0, PROMPT_MAX));
      else restoreIdea(text);
    });
    setPhase('planning');
    setPlanBusy(true);
    setTagsOpen(false);
    void readPlan(prompt, base)
      .then((p) => {
        if (!isLive(id)) return;
        attempt.current = null;
        gotThrough();
        setIplan(p);
        setPlanBusy(false);
        // Mitchy says back what goes into the picture, casually, in 2-3 bubbles
        if (p.reply && p.reply.length >= 2) p.reply.forEach((text) => push({ who: 'mitchy', kind: 'text', text }));
        else {
          const { summary, details } = planLines(p);
          push({ who: 'mitchy', kind: 'text', text: base ? 'Here’s how I picture it now.' : summary });
          details.forEach((d) => push({ who: 'mitchy', kind: 'text', text: d }));
          push({ who: 'mitchy', kind: 'text', text: 'Does this match your idea? You can add a detail or ask me to start.' });
        }
        if (!base) void showOthers(p.intent.kind);
      })
      .catch((err: unknown) => {
        if (!isLive(id)) return;
        const down = unreachable(err);
        if (down) return goOffline(down);
        // no plan: craft it right away, the normal way
        console.warn('[craft] plan failed, crafting directly:', err);
        setPlanBusy(false);
        setIplan(null);
        startCraft(prompt, undefined, { direct: true, quiet: true });
      });
  }
  // other players' crafts of the same object type: only mentioned when there are some
  async function showOthers(kind: string) {
    const all = await loadCrafts();
    if (closed.current) return;
    const byKind = new Map<string, OthersCraft[]>();
    for (const c of all) byKind.set(c.kind || 'utensils', [...(byKind.get(c.kind || 'utensils') ?? []), c]);
    if (!byKind.get(kind)?.length) return;
    const groups = [{ kind, items: byKind.get(kind)! }, ...[...byKind.entries()].filter(([k]) => k !== kind).map(([k, items]) => ({ kind: k, items }))];
    setOthers({ groups, tab: 0, page: 0 });
    push({
      who: 'mitchy',
      kind: 'text',
      text: 'Here’s what other villagers have made. See anything that catches your eye?',
    });
    push({ who: 'mitchy', kind: 'others' });
  }
  function peekCraft(c: OthersCraft) {
    if (phase !== 'planning') return;
    push({ who: 'me', kind: 'text', text: `Could I see “${c.name}”?` });
    push({ who: 'mitchy', kind: 'peek', craft: c });
  }
  // Craft it!: one finished picture right away (uses one of the token's crafts)
  function runCraft(say = 'Yes, please craft it.') {
    const plan = iplan;
    if (!plan || planBusy || craftsUsed >= CRAFTS || !connected()) return;
    setCraftsUsed((n) => n + 1);
    // the item, its history and a recraft keep what the player typed; the image
    // prompt is built from the plan's full description inside craftNow
    const wish = plan.prompt;
    const result = () => craftNow(plan)
      .then(({ craft, prompt }) => {
        pendingImg.current = { url: craft.refImage, prompt, plan };
        return imageResult(craft, wish);
      })
      .catch((err: unknown): CraftResult | Promise<CraftResult> => {
        const down = unreachable(err);
        if (down) return { ok: false, reply: '', aiDown: down };
        console.warn('[craft] image craft failed, crafting the normal way:', err);
        return craftItem(wish);
      });
    // (stopped or not sent: the plan is there again, to change or to send)
    const undo = () => {
      calm('planning');
      setCraftsUsed((n) => Math.max(0, n - 1));
    };
    startCraft(wish, undefined, { say, direct: true, result, undo });
  }
  // the paint workshop on the result; back in the chat Mitchy shows the painted asset
  function startPaint() {
    if (!popup) return;
    if (clarify) finishRating();
    setRevising(false);
    setProposal(null);
    painted.current = null;
    setPainting(popup);
  }
  function paintBack() {
    const prev = painting, res = painted.current;
    setPainting(null);
    setPaintAsk(false);
    if (!prev) return;
    if (!res) {
      push({ who: 'mitchy', kind: 'text', text: 'How would you like to continue?' });
      return;
    }
    setVersions((v) => [...v, { res: prev, img: lastImg.current }]);
    flushFb();
    setFb(null);
    push({ who: 'me', kind: 'text', text: 'I added a few touches of my own!' });
    push({ who: 'mitchy', kind: 'result', item: res.item, prompt: prev.prompt, status: 'How would you like to continue?' });
    setPopup(res);
  }
  // saved: it's the design now (what leaving puts into the inventory); the painting goes on
  function paintSave(edited: ShopItem) {
    if (!painting) return;
    painted.current = lastResult.current = { item: edited, prompt: painting.prompt };
  }
  // Refine it: say what to change; Mitchy proposes (free), Do it edits the picture
  function startRevise() {
    if (!popup || craftsUsed >= CRAFTS || !lastImg.current) return;
    if (clarify) finishRating();
    setRevising(true);
    setProposal(null);
    push({ who: 'mitchy', kind: 'text', text: 'What would you like to change? We can talk it through for free. Applying the changes uses one craft.' });
    setTimeout(() => inputRef.current?.focus(), 0);
  }
  function proposeChange(change: string) {
    const img = lastImg.current;
    if (!img) return;
    push({ who: 'me', kind: 'text', text: change });
    setInput('');
    const id = begin(() => {
      calm('success');
      setInput(change.slice(0, PROMPT_MAX));
    });
    setPlanBusy(true);
    const from = proposal?.prompt ?? img.prompt;
    void revise(from, change)
      .then((r) => {
        if (!isLive(id)) return;
        attempt.current = null;
        gotThrough();
        setPlanBusy(false);
        const all = proposal ? `${proposal.change}; ${change}` : change;
        setProposal({ ...r, change: all });
        push({ who: 'mitchy', kind: 'revise', changes: r.changes, keeps: r.keeps, prompt: r.prompt });
      })
      .catch((err: unknown) => {
        if (!isLive(id)) return;
        const down = unreachable(err);
        if (down) return goOffline(down);
        attempt.current = null;
        setPlanBusy(false);
        console.warn('[craft] revise failed:', err);
        push({ who: 'mitchy', kind: 'text', text: 'I’m not sure I understood. Could you describe the change another way?' });
      });
  }
  function doRevise() {
    const img = lastImg.current, prev = popup, p = proposal;
    if (!img || !prev || !p || craftsUsed >= CRAFTS || !connected()) return;
    setCraftsUsed((n) => n + 1);
    setVersions((v) => [...v, { res: prev, img }]);
    flushFb();
    setFb(null);
    setRevising(false);
    setProposal(null);
    setPopup(null);
    pendingImg.current = { url: img.url, prompt: p.prompt, plan: img.plan };
    const result = () =>
      applyEdit(img.plan, img.url, p.prompt)
        .then((c) => imageResult(c, `${prev.prompt}, but ${p.change}`))
        .catch((err: unknown) => {
          // (it didn't work out: the design before comes back, see finish)
          if (!unreachable(err)) setVersions((v) => v.slice(0, -1));
          throw err;
        });
    // (stopped or not sent: the design before and the proposed change are there again)
    const undo = () => {
      calm('success');
      setCraftsUsed((n) => Math.max(0, n - 1));
      setVersions((v) => v.slice(0, -1));
      setPopup(prev);
      setRevising(true);
      setProposal(p);
    };
    startCraft(p.change, prev, { say: 'Please apply the changes.', direct: true, result, undo });
  }
  function cancelRevise() {
    setRevising(false);
    setProposal(null);
    setInput('');
  }
  function goBackVersion() {
    const last = versions[versions.length - 1];
    if (!last || !popup) return;
    setVersions((v) => v.slice(0, -1));
    flushFb();
    setFb(null);
    push({ who: 'me', kind: 'text', text: 'Back to the previous version, please.' });
    push({ who: 'mitchy', kind: 'result', item: last.res.item, prompt: last.res.prompt, status: 'Here’s the previous version. Would you like to keep it?' });
    setPopup(last.res);
    lastResult.current = last.res;
    lastImg.current = last.img;
  }

  // (an adjustment is sent from its own option, not from Craft it!)
  const planReady = phase === 'clarifying' && !!clar && !clar.locked && clar.step >= clar.questions.length;
  const canPlan = imagePlan && phase === 'planning' && !!iplan && !planBusy;
  const canSend = (settled || !!input.trim()) && (planReady || canPlan || (imagePlan && revising && !!input.trim() && !planBusy) || (!!input.trim() && !done && !popup && phase !== 'clarifying' && phase !== 'picking'));
  function submit() {
    // (chatting with Mitchy while he works needs no crafting)
    if (!busy && canSend && !connected()) return;
    if (imagePlan) {
      const t = input.trim();
      // refining: a change to propose (free)
      if (revising) {
        if (t && !planBusy) proposeChange(t);
        return;
      }
      // the plan: a typed detail is added; Craft it! with an empty field paints the drafts
      if (phase === 'planning') {
        if (t && iplan && !planBusy) {
          push({ who: 'me', kind: 'text', text: t });
          setInput('');
          makePlan(t, iplan);
        } else if (!t) runCraft();
        return;
      }
      if (phase === 'picking') return;
    }
    if (phase === 'clarifying') {
      if (planReady) commitClar(false);
      return;
    }
    const text = input.trim();
    if (!text || done) return; // token spent
    if (popup) {
      if (!adjusting || money < ADJUST_PRICE) return; // awaiting a choice
      const rework = popup;
      reworksUsed.current += 1;
      reworks?.onRework?.(reworksUsed.current);
      setAdjusted(reworksUsed.current >= reworksOf);
      flushFb(); // the rating of the old design is final now
      setFb(null);
      onSpend(ADJUST_PRICE);
      setAdjusting(false);
      setPopup(null);
      setInput('');
      setThread((l) =>
        l.map((t) => (t.kind === 'result' && t.item === rework.item && !t.status ? { ...t, status: 'Let me adjust this one.' } : t)),
      );
      startCraft(text, rework);
      return;
    }
    setViewRec(null); // back to the current chat
    setHistoryOpen(false);
    if (busy) {
      // chat with Mitchy while he works — independent of the pipeline
      push({ who: 'me', kind: 'text', text });
      setInput('');
      setAsking((n) => n + 1);
      mitchyChat(text)
        .then((reply) => push({ who: 'mitchy', kind: 'text', text: reply }))
        .finally(() => setAsking((n) => n - 1));
      return;
    }
    setInput('');
    const { colour, size } = startPicks;
    sent.current = { text, picks: startPicks };
    setStartPicks({});
    setStartAsk(null);
    startCraft([text, colour, size].filter(Boolean).join(', '));
  }
  // a start tag: Mitchy asks, the choices take the tags' place
  function askStart(what: StartPick) {
    setStartAsk(what);
    const last = thread[thread.length - 1];
    if (!(last.kind === 'text' && last.text === START_ASK[what])) push({ who: 'mitchy', kind: 'text', text: START_ASK[what] });
  }
  function pickStart(what: StartPick, value: string) {
    setStartPicks((p) => ({ ...p, [what]: value }));
    setStartAsk(null);
    inputRef.current?.focus();
  }
  function surpriseMe() {
    const ideas = SURPRISE_IDEAS.filter((i) => i !== input);
    surprise.current = ideas[Math.floor(Math.random() * ideas.length)];
    setInput(surprise.current);
    setStartAsk(null);
    inputRef.current?.focus();
  }

  // ---- (feedback) storing the rating ----
  // Sent once voted, again (same id) when reasons, comment or tuning answers
  // change — debounced, and flushed right away on taking or leaving.
  function fbRecord(f: Fb) {
    const { item, prompt } = f.result;
    return {
      v: 1 as const,
      id: f.id,
      at: f.at,
      player: playerId(),
      session: SESSION,
      link: window.location.pathname,
      ...(cond ? { cond } : {}),
      prompt,
      name: item.name,
      kind: f.kind ?? '',
      adjusted: f.adjusted,
      vote: f.vote as 'up' | 'down',
      reasons: clarify
        ? f.vote === 'down'
          ? f.picked.filter((t): t is FeedbackReason => (FEEDBACK_REASONS as readonly string[]).includes(t))
          : []
        : f.vote === 'down'
          ? f.reasons
          : [],
      positive:
        clarify && f.vote === 'up'
          ? f.picked.filter((t): t is PositiveReason => (POSITIVE_REASONS as readonly string[]).includes(t))
          : [],
      tags: clarify
        ? [
            ...f.picked.filter((t) => !(FEEDBACK_REASONS as readonly string[]).includes(t) && !(POSITIVE_REASONS as readonly string[]).includes(t)),
            // (the new design adds them to `picked` one by one)
            ...(!NEW_DESIGN && f.ownOpen && cleanTag(f.own) ? [cleanTag(f.own)!] : []),
          ]
        : [],
      clarify: f.clarify,
      comment: f.vote === 'down' && f.commentOpen ? f.comment.trim() : '',
      applied: f.applied,
      ...(f.fallback ? { fallback: f.fallback } : {}),
      answers: f.answers,
      scope: f.scope,
      sprite: { lines: item.sprite, ...(item.palette && item.colors ? { palette: item.palette, colors: item.colors, ...(item.bg ? { bg: item.bg } : {}) } : {}) },
    };
  }
  const sentFb = useRef('');

  // ---- the user test's run log (quest/runlog.ts): this panel, as one event
  // updated as it goes — the whole conversation, every result with the
  // settings it was crafted with, the ratings, reworks, how it ended ----
  const logId = useRef(newFeedbackId());
  const openedAt = useRef(Date.now());
  const logResults = useRef<Record<string, unknown>[]>([]);
  const logRatings = useRef(new Map<string, Record<string, unknown>>());
  const logClarify = useRef<ClarifyLog[]>([]);
  const outcome = useRef<'left' | 'crafted'>('left');
  const threadRef = useRef(thread);
  threadRef.current = thread;
  function logPanel() {
    logEvent(
      'craft',
      {
        design: cond ?? (clarify ? 'pre' : feedback ? 'post' : 'plain'),
        recraftOf: resume?.name ?? null,
        chain: reworks?.chain ?? null, // the crafted item's id across its reworks
        reworks: reworksUsed.current,
        reworksOf,
        ms: Date.now() - openedAt.current,
        outcome: outcome.current,
        thread: threadRef.current.map(turnLog).filter(Boolean),
        results: logResults.current,
        ratings: [...logRatings.current.values()],
        clarifyUnrated: logClarify.current,
      },
      logId.current,
    );
  }
  useEffect(() => {
    const t = window.setTimeout(logPanel, 1500);
    return () => window.clearTimeout(t);
  }, [thread]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => logPanel(), []); // eslint-disable-line react-hooks/exhaustive-deps
  function flushFb(f: Fb | null = fbRef.current) {
    if (!f || !f.vote) return;
    const rec = fbRecord(f);
    {
      const { sprite: _s, player: _p, session: _x, v: _v, ...rating } = rec;
      logRatings.current.set(f.id, rating);
    }
    const key = JSON.stringify(rec);
    if (key === sentFb.current) return;
    sentFb.current = key;
    void sendFeedback(rec);
  }
  useEffect(() => {
    if (!fb?.vote) return;
    const t = window.setTimeout(() => flushFb(fb), 800);
    return () => window.clearTimeout(t);
  }, [fb]); // eslint-disable-line react-hooks/exhaustive-deps
  const updFb = (patch: Partial<Fb>) => setFb((f) => (f ? { ...f, ...patch } : f));
  // (clarify) Done or Esc on the rating's tags: thank the player, store it
  function finishRating() {
    const f = fbRef.current;
    if (!f || !f.vote) return;
    const next = { ...f, rstep: 'done' as const, ownOpen: NEW_DESIGN ? false : f.ownOpen, rateAt: f.rateAt ?? threadRef.current.length };
    setFb(next);
    flushFb(next);
  }

  // ---- success → folded (player chose equip / inventory) ----
  function choose(equip: boolean, res: Result | null = popup) {
    if (!res) return;
    const { item } = res;
    lastResult.current = null;
    outcome.current = 'crafted';
    if (clarify) finishRating(); // (already done; stores any late change)
    else flushFb();
    onConsume(equip, item); // spend the token; App does NOT close the panel
    const status = equip ? 'Equipped.' : 'Added to your inventory.';
    const turns = thread.map((t) => (t.kind === 'result' && t.item === item ? { ...t, status } : t));
    setThread(turns);
    const rec: CraftRecord = {
      id: `h-${Date.now()}`,
      name: item.name,
      prompt: res.prompt,
      category: item.category,
      sprite: item.sprite,
      color: item.color,
      ...(item.palette && item.colors ? { palette: item.palette, colors: item.colors, ...(item.bg ? { bg: item.bg } : {}) } : {}),
      textureModifier: item.textureModifier,
      fn: item.fn,
      punchline: item.funcDesc,
      at: Date.now(),
      chat: toChat(turns),
    };
    setHistory(appendHistory(rec));
    setPopup(null);
    setPhase('folded');
    getMitchyLine('finished').then((line) =>
      push({ who: 'mitchy', kind: 'text', text: line }),
    );
  }

  // ---- adjusting a finished design (paid, once) ----
  function startAdjust() {
    if (!popup || adjusted || money < ADJUST_PRICE) return;
    if (clarify) finishRating();
    setAdjusting(true);
    push({
      who: 'mitchy',
      kind: 'text',
      text: 'What would you like me to change? A few words will do.',
    });
    setTimeout(() => inputRef.current?.focus(), 0);
  }
  function cancelAdjust() {
    setAdjusting(false);
    setInput('');
  }

  // ---- leaving ----
  // (choices) a finished design is never thrown away: the last one goes into
  // the inventory (token spent), and a rework still running is dropped with
  // its coins refunded. Otherwise the unused token simply stays.
  // drop: without what's painted and not saved
  function leave(drop = false) {
    if (closed.current) return;
    closed.current = true;
    attempt.current = null;
    if (painting && !drop) paint.current?.save();
    const c = clarRef.current;
    if (clarify && c && !c.locked) sendClarifyOnly(c.prompt, clarLog(c, c.picks, false, 'left'));
    if ((choices || feedback || clarify) && !done) {
      if (reworking.current && !imagePlan) onSpend(-ADJUST_PRICE); // (a counted craft cost no coins)
      if (lastResult.current) choose(false, lastResult.current);
    }
    flushFb();
    onClose();
  }

  // ---- navigation ----
  function back() {
    if (painting) setPaintAsk(true);
    else if (fb?.step === 'tuning') updFb({ step: 'vote' });
    else if (historyOpen) setHistoryOpen(false);
    else if (viewRec) setViewRec(null);
    else if (adjusting) cancelAdjust();
    else onConfirmChange(true);
  }

  // Leaving always asks; [F] confirms (like the world's interaction
  // prompts), Esc on the prompt stays. Capture phase, so it wins over the
  // prompt field (which stops key events from reaching the world).
  useEffect(() => {
    if (!confirmClose) return;
    setLeaveSel(0);
    inputRef.current?.blur();
  }, [confirmClose]);
  useEffect(() => {
    if (!confirmClose || painting) return; // (PaintLeave has its own keys)
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        e.stopPropagation();
        leave();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  // ---- the reply options (the player's side) ----
  const lastMitchy = [...thread].reverse().find((t) => t.who === 'mitchy');
  const lastAlts = !busy && phase === 'failed' && lastMitchy?.kind === 'alts' ? lastMitchy.options : null;
  const lastConcepts = phase === 'choosing' && lastMitchy?.kind === 'concepts' ? lastMitchy : null;
  type Opt = { label: string; go: () => unknown; disabled?: boolean; title?: string; cls?: string; icon?: ReactNode };
  const asked = phase === 'clarifying' && clar && !clar.locked && clar.step < clar.questions.length ? clar.questions[clar.step] : null;
  const options: Opt[] = viewRec || !settled
    ? [] // (Mitchy is still writing: the buttons come after his last message)
    : asked
      ? [
          ...asked.options.map((o, j) => ({ label: o.label, go: () => answerClar(j) })),
          ...(asked.noDecide ? [] : [{ label: YOU_DECIDE, go: () => answerClar(null), cls: 'decide' }]),
        ]
    : phase === 'clarifying'
      ? [] // the plan panel: change answers there, then Craft it!
    : imagePlan && popup && revising
      ? [
          ...(proposal
            ? [{ label: `Apply changes · 1 craft / ${craftsLeft} of ${CRAFTS} left`, go: doRevise, disabled: planBusy || craftsLeft <= 0 }]
            : []),
          { label: 'Keep this version', go: cancelRevise },
        ]
    : imagePlan && phase === 'planning' && iplan && lastMitchy?.kind === 'peek'
      ? [
          {
            label: 'Refine my idea',
            go: () => {
              push({ who: 'mitchy', kind: 'text', text: 'What should I add or change?' });
              setTimeout(() => inputRef.current?.focus(), 0);
            },
          },
          { label: `Craft it anyway · ${craftsLeft} of ${CRAFTS} left`, go: () => runCraft('Craft it anyway, please.'), disabled: planBusy || craftsLeft <= 0 },
        ]
    : imagePlan && phase === 'planning' && iplan
      ? [
          { label: `Craft it · ${craftsLeft} of ${CRAFTS} left`, go: () => runCraft(), disabled: planBusy || craftsLeft <= 0 },
          {
            label: 'Add a detail',
            go: () => {
              push({ who: 'mitchy', kind: 'text', text: 'What would you like to add?' });
              setTimeout(() => inputRef.current?.focus(), 0);
            },
          },
          {
            label: 'Start a new idea',
            go: () => {
              setIplan(null);
              setPhase('input');
              push({ who: 'mitchy', kind: 'text', text: 'Let’s start fresh. What do you have in mind?' });
            },
          },
        ]
    : popup && adjusting
      ? [
          {
            label: `Adjust design · ${coins(ADJUST_PRICE)}`,
            go: submit,
            disabled: !input.trim(),
            title: input.trim() ? undefined : 'Describe what you’d like to change.',
          },
          { label: 'Keep this version', go: cancelAdjust },
        ]
      : popup && fb && (clarify ? fb.rstep !== 'done' : !fb.vote || fb.step === 'tuning')
      ? [] // (feedback) rate it first / answering the questions
      : popup
      ? [
          ...(launch
            ? [
                {
                  label: launch.label,
                  go: () => {
                    choose(false);
                    launch.go();
                  },
                },
              ]
            : [
                ...(popup.item.equip ? [{ label: 'Equip', go: () => choose(true) }] : []),
                { label: 'Add to inventory', go: () => choose(false) },
              ]),
          ...(feedback && fb && fb.step === 'vote'
            ? [{ label: 'Set crafting preferences', icon: <IconArrowRight size={14} />, go: () => updFb({ step: 'tuning' }) }]
            : []),
          ...(imagePlan
            ? [
                ...(lastImg.current
                  ? [
                      {
                        label: `Revise · ${craftsLeft} of ${CRAFTS} left`,
                        go: startRevise,
                        disabled: craftsLeft <= 0,
                        title: craftsLeft <= 0 ? 'This crafting token has no crafts left.' : 'Talk the change through for free. Applying it uses one craft.',
                      },
                    ]
                  : []),
                { label: 'Paint it yourself', go: startPaint },
                ...(versions.length ? [{ label: 'Back to the previous version', go: goBackVersion }] : []),
              ]
            : adjusted || launch
            ? []
            : [
                {
                  label: `Adjust design · ${coins(ADJUST_PRICE)}`,
                  go: startAdjust,
                  disabled: money < ADJUST_PRICE,
                  title:
                    money < ADJUST_PRICE
                      ? `You need ${ADJUST_PRICE - money} more ${ADJUST_PRICE - money === 1 ? 'coin' : 'coins'} to adjust this design.`
                      : 'Tell Mitchy what to change. He crafts it once more.',
                },
              ]),
        ]
      : lastConcepts
        ? [
            ...lastConcepts.concepts.map((c, i) => {
              const say = `${CONCEPT_LETTERS[i]}: ${c.name}`;
              return { label: say, go: () => connected() && startCraft(c.prompt, undefined, { say, direct: true }) };
            }),
            {
              label: 'Surprise me!',
              go: () => connected() && startCraft(lastConcepts.surprise, undefined, { say: 'Surprise me!', direct: true, surprise: true }),
            },
          ]
        : lastAlts
          ? lastAlts.map((o) => ({ label: o, go: () => connected() && ((sent.current = { text: o, picks: {} }), startCraft(o, undefined, { direct: true })) }))
          : done
            ? [{ label: 'Leave workshop', go: () => leave() }]
            : [];
  useEffect(() => setOptSel(0), [options.length, popup, lastAlts, lastConcepts, adjusting, fb?.step, fb?.rstep, clar?.step, revising, !!proposal, phase]);

  // arrows + Enter pick an option while the prompt field is empty
  useEffect(() => {
    if (!options.length || confirmClose || historyOpen || painting || aiDown) return;
    const onKey = (e: KeyboardEvent) => {
      if (input.trim()) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        const n = options.length;
        setOptSel((s) => (s + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        const o = options[Math.min(optSel, options.length - 1)];
        if (!o.disabled) o.go();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  // ---- the chat: consecutive turns of one speaker share a face ----
  type Group = { who: 'mitchy' | 'me'; bubbles: ReactNode[] };
  const groups: Group[] = [];
  const add = (who: 'mitchy' | 'me', ...bubbles: ReactNode[]) => {
    const last = groups[groups.length - 1];
    if (last && last.who === who) last.bubbles.push(...bubbles);
    else groups.push({ who, bubbles });
  };
  // (clarify, new design) the rating as a conversation: Mitchy asks, the player answers (RatingChat.tsx)
  const rating = NEW_DESIGN && clarify && !viewRec ? fb : null;
  const addRating = (f: Fb) => {
    add('mitchy', <Bubble key="rate-q">{RATE_Q}</Bubble>);
    if (!f.vote) return;
    add('me', <Bubble key="rate-vote">{VOTE_LABEL[f.vote]}</Bubble>);
    add('mitchy', <Bubble key="rate-tags">{TAGS_Q[f.vote]}</Bubble>);
    if (f.rstep !== 'done') return;
    if (f.picked.length) add('me', <Bubble key="rate-picked">{f.picked.join(', ')}</Bubble>);
    add('mitchy', <Bubble key="rate-thanks">{RATE_THANKS}</Bubble>);
  };
  const rateOpen = !!fb && settled && clarify && !!popup && fb.rstep !== 'done' && rateShown && !viewRec && !adjusting && !revising;
  if (viewRec) {
    const lines = viewRec.chat ?? [{ who: 'me' as const, text: viewRec.prompt }];
    lines.forEach((c, i) => add(c.who, <Bubble key={`l${i}`}>{c.text}</Bubble>));
    add(
      'mitchy',
      <Bubble key="res">
        <ResultCard look={lookOf(viewRec)} name={viewRec.name} desc={viewRec.punchline} />
      </Bubble>,
    );
  } else {
    (live ? thread.slice(0, shown) : thread).forEach((t, i) => {
      if (rating?.rstep === 'done' && rating.rateAt === i) addRating(rating);
      if (t.kind === 'text') add(t.who, <Bubble key={i}>{t.text}</Bubble>);
      else if (t.kind === 'drawing')
        add(
          t.who,
          <Bubble key={i}>
            <div className="cw3-drawing">
              <span className="ds-muted">Here’s my original sketch.</span>
              <img src={t.src} alt="Mitchy’s sketch" width={128} height={128} />
            </div>
          </Bubble>,
        );
      else if (t.kind === 'alts') add('mitchy', <Bubble key={i}>{t.intro}</Bubble>);
      else if (t.kind === 'plan') {
        if (clar)
          add(
            'mitchy',
            <div key={i} className="cl-wrap">
              <ClarifyPlan
                questions={clar.questions}
                picks={clar.questions.map((_, j) => clar.picks[j] ?? null)}
                locked={clar.locked}
                onSkip={() => commitClar(true)}
                onPick={(q, pick) =>
                  setClar((c) => (c && !c.locked ? { ...c, picks: c.picks.map((p, j) => (j === q ? pick : p)) } : c))
                }
              />
            </div>,
          );
      }
      else if (t.kind === 'others') {
        if (others) {
          const g = others.groups[others.tab] ?? others.groups[0];
          const pages = Math.max(1, Math.ceil(g.items.length / OTHERS_PER_PAGE));
          const page = Math.min(others.page, pages - 1);
          const open = phase === 'planning';
          add(
            'mitchy',
            <Bubble key={i} className="cw3-others">
              <div className="cw3-others-box">
                <div className="cw3-others-tabs" role="tablist">
                  {others.groups.map((x, j) => (
                    <button
                      key={x.kind}
                      type="button"
                      role="tab"
                      aria-selected={j === others.tab}
                      className={'cw3-chip' + (j === others.tab ? ' main' : '')}
                      onClick={() => setOthers({ ...others, tab: j, page: 0 })}
                    >
                      {KIND_WORDS[x.kind] ?? x.kind} ({x.items.length})
                    </button>
                  ))}
                </div>
                <div className="cw3-others-grid">
                  {g.items.slice(page * OTHERS_PER_PAGE, (page + 1) * OTHERS_PER_PAGE).map((c, j) => (
                    <button key={`${page}-${j}`} type="button" className="cw3-others-item" disabled={!open} onClick={() => peekCraft(c)} title={c.prompt}>
                      <FitSprite look={othersLook(c)} fill={0.82} maxScale={1.4} cells />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>
                {pages > 1 && (
                  <div className="cw3-others-pages">
                    {Array.from({ length: pages }, (_, p) => (
                      <button key={p} type="button" className={'cw3-chip' + (p === page ? ' main' : '')} onClick={() => setOthers({ ...others, page: p })}>
                        {p + 1}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Bubble>,
          );
        }
      } else if (t.kind === 'peek')
        add(
          'mitchy',
          <Bubble key={i}>
            <ResultCard look={othersLook(t.craft)} name={t.craft.name} />
            {t.craft.prompt && <div className="cw3-peek-prompt ds-muted">Their description: “{t.craft.prompt}”</div>}
          </Bubble>,
          <Bubble key={`${i}q`}>Would you like to refine your idea or try it as it is?</Bubble>,
        );
      else if (t.kind === 'revise')
        add(
          'mitchy',
          <Bubble key={i} className="cw3-revise">
            <div className="cw3-iplan-head">Here’s what I’d change.</div>
            <ul className="cw3-revise-list">
              {t.changes.map((c) => (
                <li key={c}>
                  <b>New detail:</b> {c}
                </li>
              ))}
              <li className="ds-muted">Stays the same: {t.keeps}</li>
            </ul>
            <details className="cw3-revise-raw">
              <summary className="ds-muted">View full description</summary>
              <span className="ds-muted">{t.prompt}</span>
            </details>
          </Bubble>,
        );
      else if (t.kind === 'concepts')
        add(
          'mitchy',
          <Bubble key={i} className="cw3-concepts-bubble">
            <div className="cw3-concepts">
              {t.concepts.map((c, j) => (
                <Frame key={j} className="cw3-concept">
                  <span className="cw3-concept-letter">{CONCEPT_LETTERS[j]}</span>
                  <span className="cw3-concept-name">{c.name}</span>
                  <span className="ds-muted">{c.summary}</span>
                </Frame>
              ))}
              <Frame className="cw3-concept surprise">
                <span className="cw3-concept-letter">?</span>
                <span className="cw3-concept-name">Surprise me</span>
                <span className="ds-muted">Mitchy’s own interpretation</span>
              </Frame>
            </div>
          </Bubble>,
        );
      else
        add(
          'mitchy',
          <Bubble key={i}>
            <ResultCard look={lookOf(t.item)} name={t.item.name} desc={t.item.funcDesc} tag={t.tag} made={t.made} />
          </Bubble>,
          <Bubble key={`${i}q`}>
            {t.status ?? 'There we are. What do you think?'}
          </Bubble>,
        );
    });
    if (rating && (rating.rstep === 'done' ? (rating.rateAt ?? 0) >= (live ? Math.min(shown, thread.length) : thread.length) : rateOpen)) addRating(rating);
    if (!settled)
      add(
        'mitchy',
        <Bubble key="typing" className="cw3-typing">
          {resending ? 'Sending description…' : <TypingDots />}
        </Bubble>,
      );
    if (busy && NEW_DESIGN)
      // the new design: no "…" bubble, Mitchy's answer is the blueprint itself (UMSETZUNGSPLAN 3);
      // a line he says while working still gets its bubble
      add(
        'mitchy',
        ...(busyLine ? [<Bubble key="busy">{busyLine}</Bubble>] : []),
        <Bubble key="drawing">
          <Blueprint lines={partial} stage={stage} sending={resending} cancelNote={cancelNote()} asking={stopping} onCancel={askStop} />
        </Bubble>,
      );
    else if (busy)
      add(
        'mitchy',
        <Bubble key="busy">
          {busyLine ?? '…'}
        </Bubble>,
        <Bubble key="drawing">
          <div className="cw3-card">
            <Frame className="cw3-art" brackets={false}>
              <pre className="cw3-drawing">{partial.join('\n') || ' '}</pre>
            </Frame>
            <div className="ds-muted">
              {STAGE_TEXT[stage ?? ''] ?? 'Working on your design…'}
            </div>
            <div className="cw-progress-bar">
              <span />
            </div>
          </div>
        </Bubble>,
      );
    if (live && playerTyping && input.trim())
      add(
        'me',
        <Bubble key="me-typing" className="cw3-typing">
          <TypingDots />
        </Bubble>,
      );
  }

  // keep the newest message in view: whatever joins or leaves the chat (each
  // counted on its own: buttons that go may not hide a message that comes)
  const chatSize = [...groups.map((g) => g.bubbles.length), partial.length, options.length].join();
  const follow = useRef(false);
  useLayoutEffect(() => {
    const el = chatRef.current;
    if (!el) return;
    const calm = !live || !follow.current || busy || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    follow.current = true;
    const end = () => el.scrollTo({ top: el.scrollHeight, behavior: calm ? 'auto' : 'smooth' });
    end();
    // pictures and cards get their height a moment later
    const t = window.setTimeout(end, 350);
    return () => window.clearTimeout(t);
  }, [chatSize, shown, viewRec, painting, busyLine, adjusting, fb?.vote, fb?.reasons.length, fb?.commentOpen, fb?.rstep, fb?.ownOpen, fb?.picked.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // the rating panel just appeared under the result: glide down to it
  useEffect(() => {
    const el = chatRef.current;
    if (clarify && rateShown && el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [rateShown]); // eslint-disable-line react-hooks/exhaustive-deps

  // what leaving now means for the item, the token and the coins (see leave())
  function leaveAsk(): { title: string; text?: ReactNode; leave: string; stay: string } {
    const plain = { title: 'Leave the workshop?', leave: 'Leave', stay: 'Stay' };
    if (done) return plain;
    const last = choices || feedback || clarify ? lastResult.current : null;
    if (last) {
      const added = (
        <>
          <b>{last.item.name}</b> will be added to the inventory.
        </>
      );
      if (!reworking.current) return { ...plain, text: added };
      if (imagePlan) return { title: 'Stop crafting?', text: added, leave: 'Stop crafting', stay: 'Keep crafting' };
      return {
        title: 'Cancel this adjustment?',
        text: (
          <>
            {added} The <b>{ADJUST_PRICE} coins</b> will be refunded.
          </>
        ),
        leave: 'Cancel adjustment',
        stay: 'Keep working',
      };
    }
    // a recraft without a result yet: App keeps the item and gives the coins back
    if (resume)
      return {
        title: 'Cancel recrafting?',
        text: (
          <>
            The <b>original item</b> will be kept. The <b>{RECRAFT_COINS} coins</b> will be refunded.
          </>
        ),
        leave: 'Cancel recrafting',
        stay: 'Keep working',
      };
    if (busy)
      return {
        title: 'Stop crafting?',
        text: (
          <>
            Leaving will stop this attempt. The <b>crafting token</b> won’t be used.
          </>
        ),
        leave: 'Stop crafting',
        stay: 'Keep crafting',
      };
    return {
      ...plain,
      text: (
        <>
          The <b>crafting token</b> will stay in the inventory.
        </>
      ),
    };
  }

  // (imagePlan) the button says what it does: ask about a change, add a detail
  const craftLabel = busy
    ? 'Send'
    : imagePlan && revising
      ? 'Ask'
      : imagePlan && phase === 'planning' && input.trim()
        ? 'Add'
        : imagePlan
          ? `Craft it · ${craftsLeft} of ${CRAFTS} left`
          : 'Craft it';
  const placeholder = busy
    ? 'Chat with Mitchy while he works…'
    : imagePlan && revising
      ? 'What should change? Try “Make the sails red.”'
    : imagePlan && phase === 'planning'
      ? 'Add a detail or start crafting.'
    : imagePlan && phase === 'picking'
      ? 'Choose a draft'
    : adjusting
      ? 'What should change? Try “Make the sail red.”'
      : phase === 'clarifying'
      ? asked
        ? 'Choose an answer or skip'
        : 'Review your answers or start crafting.'
      : popup && fb && (clarify ? fb.rstep !== 'done' : !fb.vote)
      ? 'Rate your creation to continue.'
      : fb?.step === 'tuning'
      ? 'Choose one answer or skip.'
      : popup
      ? 'Choose what to do next'
      : done
        ? 'Use another crafting token to start again.'
        : 'Describe what you’d like to make…';

  const leaving = leaveAsk();

  // the start tags' row, and what was picked there
  const starting = live && settled && !viewRec && !popup && (phase === 'input' || phase === 'failed');
  const picked = (['colour', 'size'] as const).flatMap((w) => (startPicks[w] ? [[w, startPicks[w]] as const] : []));

  return (
    <Sheet label="Mitchy’s workshop" onBack={back} onClose={() => onConfirmChange(true)} money={money} fill>
      <Frame className="cw3">
        {!painting && (
        <button
          className={'cw3-bookmark' + (historyOpen ? ' open' : '')}
          onClick={() => setHistoryOpen((o) => !o)}
          aria-label={historyOpen ? 'Hide chat history' : 'Show chat history'}
          aria-expanded={historyOpen}
          title="Chat history"
        >
          <IconHistory size={20} />
        </button>
        )}

        {painting ? (
          <PaintWorkshop ref={paint} item={painting.item} world={world} covered={confirmClose || paintAsk || !!aiDown} savedNote={choices || feedback || clarify ? 'Design saved. You’ll get the item when you leave the workshop.' : 'Design saved'} onBack={back} onSave={paintSave} />
        ) : (
        <>
        <div className="cw3-body">
          <div className="cw3-chat" ref={chatRef}>
            {viewRec && (
              <div className="cw3-past">
                <span>Past chat · {ago(viewRec.at)}</span>
                <button className="ds-link" onClick={() => setViewRec(null)}>
                  Back to the current chat
                </button>
              </div>
            )}
            {fb?.step === 'tuning' && !viewRec ? (
              <TuneQuestions
                kind={fb.kind}
                onSave={(answers, scope) => {
                  savePrefs(answers, scope, fb.kind);
                  updFb({ answers, scope });
                }}
                onClose={() => {
                  updFb({ step: 'tuned' });
                  push({
                    who: 'mitchy',
                    kind: 'text',
                    text: adjusted
                      ? 'Would you like to keep this one?'
                      : `Shall I use your feedback to adjust this design for ${coins(ADJUST_PRICE)}, or keep it as it is?`,
                  });
                }}
              />
            ) : (
              groups.map((g, i) => (
                <ChatMessage key={i} who={g.who === 'me' ? player : mitchy} side={g.who === 'me' ? 'right' : 'left'}>
                  {g.bubbles}
                </ChatMessage>
              ))
            )}
            {rateOpen && NEW_DESIGN && fb && (
              <RatingChat
                vote={fb.vote}
                step={fb.rstep}
                picked={fb.picked}
                ownOpen={fb.ownOpen}
                own={fb.own}
                peers={peers}
                onVote={(vote) => updFb({ vote, rstep: 'tags', picked: [], ownOpen: false, own: '' })}
                onPicked={(picked) => updFb({ picked })}
                onOwnOpen={(ownOpen) => updFb({ ownOpen })}
                onOwn={(own) => updFb({ own })}
              />
            )}
            {!NEW_DESIGN && fb && settled && clarify && (popup || fb.rstep === 'done') && (rateShown || fb.rstep === 'done') && !viewRec && !adjusting && !revising && (
              <RatingPanel
                vote={fb.vote}
                step={fb.rstep}
                picked={fb.picked}
                ownOpen={fb.ownOpen}
                own={fb.own}
                peers={peers}
                onVote={(vote) => updFb({ vote, rstep: 'tags', picked: [], ownOpen: false, own: '' })}
                onPicked={(picked) => updFb({ picked })}
                onOwnOpen={(ownOpen) => updFb({ ownOpen })}
                onOwn={(own) => updFb({ own })}
                onDone={finishRating}
              />
            )}
            {fb && popup && !clarify && fb.step === 'vote' && !viewRec && !adjusting && (
              <FeedbackVote
                vote={fb.vote}
                reasons={fb.reasons}
                commentOpen={fb.commentOpen}
                comment={fb.comment}
                onVote={(vote) => updFb({ vote, ...(vote === 'up' ? { reasons: [], commentOpen: false, comment: '' } : {}) })}
                onReasons={(reasons) => updFb({ reasons })}
                onCommentOpen={(commentOpen) => updFb({ commentOpen })}
                onComment={(comment) => updFb({ comment })}
              />
            )}
            {options.length > 0 && (
              <div className={'ds-options cw3-replies' + (options.length > 4 ? ' many' : '')} role="listbox">
                {options.map((o, i) => (
                  <button
                    key={o.label}
                    role="option"
                    aria-selected={i === optSel}
                    className={'ds-option' + (o.cls ? ' ' + o.cls : '') + (o.icon ? ' has-icon' : '') + (i === optSel ? ' sel' : '')}
                    onMouseEnter={() => setOptSel(i)}
                    onClick={o.go}
                    disabled={o.disabled}
                    title={o.title}
                  >
                    {o.label}
                    {o.icon}
                  </button>
                ))}
              </div>
            )}
          </div>

          {historyOpen && (
            <aside className="cw3-history" aria-label="Chat history">
              <div className="cw3-history-head">Chat history</div>
              <div className="cw3-history-list">
                {history.length === 0 && <div className="ds-muted cw3-history-empty">Your creations will appear here.</div>}
                {history.map((r) => (
                  <button
                    key={r.id}
                    className={'cw3-hrow' + (viewRec?.id === r.id ? ' sel' : '')}
                    onClick={() => {
                      setViewRec(r);
                      setHistoryOpen(false);
                    }}
                  >
                    <span className="cw3-hthumb">
                      <FitSprite look={lookOf(r)} fill={0.8} maxScale={1.6} cells />
                    </span>
                    <span className="cw3-hrow-text">
                      <span className="cw3-hrow-prompt">{r.prompt}</span>
                      <span className="ds-muted">{ago(r.at)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </aside>
          )}
        </div>

        <div className={'cw3-bottom' + (NEW_DESIGN && rateOpen ? ' rating' : '')} ref={bottomRef}>
          {starting && (
            <div className="cw3-tags" role="listbox" aria-label={startAsk ? START_ASK[startAsk] : 'Ideas'}>
              {startAsk ? (
                <>
                  <button type="button" className="cw3-chip add" aria-label="Back" title="Back" onClick={() => setStartAsk(null)}>
                    ‹
                  </button>
                  {(startAsk === 'colour' ? START_COLOURS : START_SIZES).map(({ name, hex }) => (
                    <button key={name} type="button" className="cw3-chip add" onClick={() => pickStart(startAsk, name)}>
                      {hex && <span className="cw3-dab" style={{ background: hex }} />}
                      {name}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <button type="button" className="cw3-chip add" onClick={() => askStart('colour')}>
                    Colour
                  </button>
                  <button type="button" className="cw3-chip add" onClick={() => askStart('size')}>
                    Size
                  </button>
                  {/* (never over the player's own words) */}
                  {(!input.trim() || input === surprise.current) && (
                    <button type="button" className="cw3-chip add" onClick={surpriseMe}>
                      Surprise me
                    </button>
                  )}
                </>
              )}
            </div>
          )}
          {imagePlan && tagsOpen && settled && !input.trim() && !popup && phase === 'planning' && iplan && freshSuggestions(iplan).length > 0 && (
            <div className="cw3-tags" role="listbox" aria-label="Ideas">
              <span className="ds-muted">Add a detail:</span>
              {freshSuggestions(iplan).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="cw3-chip add"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    push({ who: 'me', kind: 'text', text: tag });
                    makePlan(tag, iplan);
                  }}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
          <Frame className="cw3-prompt" brackets={false}>
            {picked.length > 0 && (
              <span className="cw3-picks">
                {picked.map(([what, value]) => {
                  const hex = START_COLOURS.find((c) => what === 'colour' && c.name === value)?.hex;
                  return (
                    <span key={what} className="cw3-chip cw3-pick">
                      {hex && <span className="cw3-dab" style={{ background: hex }} />}
                      {value}
                      <button
                        type="button"
                        aria-label={`Remove ${value}`}
                        title="Remove"
                        onClick={() => {
                          setStartPicks((p) => ({ ...p, [what]: undefined }));
                          inputRef.current?.focus();
                        }}
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
              </span>
            )}
            <input
              ref={inputRef}
              className="cw3-input"
              value={input}
              autoFocus
              maxLength={PROMPT_MAX}
              disabled={(!!popup && !adjusting && !revising) || done || phase === 'clarifying' || phase === 'picking'}
              onClick={() => imagePlan && setTagsOpen(true)}
              onBlur={() => window.setTimeout(() => setTagsOpen(false), 120)}
              placeholder={picked.length ? 'What would you like to make?' : placeholder}
              aria-label="Describe what you’d like to make"
              onChange={(e) => {
                setInput(e.target.value.slice(0, PROMPT_MAX));
                setPlayerTyping(!!e.target.value.trim());
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') return; // global save
                if (e.key === 'Enter' && input.trim()) {
                  e.preventDefault(); // (else this Enter also presses the first button of a popup it opens)
                  if (!e.repeat) submit();
                }
                if (e.key !== 'Escape') e.stopPropagation(); // movement keys stay out of the world
              }}
            />
            <span className={'cw3-count' + (input.length >= PROMPT_MAX ? ' full' : '')}>
              {input.length}/{PROMPT_MAX}
            </span>
          </Frame>
          {NEW_DESIGN && rateOpen && fb ? (
            // the rating's way on: it takes at least one tag (RatingChat.tsx)
            <button className="cw3-craft" onClick={finishRating} disabled={fb.rstep !== 'tags' || fb.ownOpen || !fb.picked.length}>
              Done
            </button>
          ) : (
            <button className="cw3-craft" onClick={submit} disabled={!canSend} aria-label={craftLabel}>
              <IconHammer />
              <span className="cw3-craft-label">{craftLabel}</span>
            </button>
          )}
        </div>
        </>
        )}
      </Frame>

      {/* a craft that takes long: the × on the blueprint asks first */}
      {stopping && busy && !confirmClose && (
        <div className="cw3-scrim">
          <ChoicePanel
            title="Cancel crafting?"
            question={cancelNote()}
            options={['Keep waiting', 'Cancel crafting']}
            sel={stopSel}
            onSel={setStopSel}
            onPick={pickStop}
            keys={['Esc', 'F']}
          />
        </div>
      )}

      {/* crafting couldn't be reached: say so; the player decides when to send again */}
      {aiDown && !confirmClose && (
        <div className="cw3-scrim">
          <AiDownPopup
            down={aiDown}
            savedAt={savedAt}
            hasSave={hasSave}
            onBackup={onBackup}
            onReturn={() => {
              setAiDown(null);
              window.setTimeout(() => inputRef.current?.focus(), 0);
            }}
            onLeave={() => leave()}
          />
        </div>
      )}

      {/* Leaving always asks. [F] leaves, Esc stays */}
      {painting && !aiDown && (confirmClose || paintAsk) && (
        <PaintLeave
          key={confirmClose ? 'close' : 'back'}
          way={confirmClose ? 'close' : 'back'}
          paint={paint}
          text={
            !confirmClose ? undefined : paint.current?.unsaved() ? (
              <>
                <b>{painting.item.name}</b> will be kept either way.
              </>
            ) : (
              leaveAsk().text
            )
          }
          onGo={(drop) => (confirmClose ? leave(drop) : paintBack())}
          onStay={() => {
            setPaintAsk(false);
            onConfirmChange(false);
          }}
        />
      )}
      {confirmClose && !painting && (
        <div className="cw3-scrim">
          <ChoicePanel
            title={leaving.title}
            question={leaving.text}
            options={[leaving.leave, leaving.stay]}
            sel={leaveSel}
            onSel={setLeaveSel}
            onPick={(i) => (i === 0 ? leave() : onConfirmChange(false))}
            keys={['F', 'Esc']}
          />
        </div>
      )}
    </Sheet>
  );
}

// The session's turns as plain lines for the history (the result itself is
// stored on the record, so it isn't repeated here).
function toChat(turns: Turn[]): ChatLine[] {
  const out: ChatLine[] = [];
  for (const t of turns) {
    if (t.kind === 'text') out.push({ who: t.who, text: t.text });
    else if (t.kind === 'alts') out.push({ who: 'mitchy', text: `${t.intro} (${t.options.join(' / ')})` });
    else if (t.kind === 'concepts')
      out.push({
        who: 'mitchy',
        text: `Ideas: ${t.concepts.map((c, i) => `${CONCEPT_LETTERS[i]} ${c.name}`).join(' / ')} / Surprise me`,
      });
  }
  return out;
}
