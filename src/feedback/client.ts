// Sends crafting feedback (crafting panel 2) to the store behind
// /api/feedback (functions/api/feedback.ts on Cloudflare; a local file under
// `pnpm dev`, see vite.config.ts). Anything that can't be sent right now —
// storage not set up yet, offline — waits in a small outbox in this browser
// and goes out with the next successful send or page load.
import type { FeedbackRecord } from './schema';
import { currentTestSession, currentWhere } from '../quest/session';
import { LINK } from '../link';
import { REVIEW } from '../review';

const PLAYER_KEY = 'asciia-player-id';
const OUTBOX_KEY = 'asciia-feedback-outbox';
const OUTBOX_MAX = 100;

function randomId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  }
}

// An anonymous id for this browser — no name, no account.
export function playerId(): string {
  try {
    let id = localStorage.getItem(PLAYER_KEY);
    if (!id) {
      id = randomId();
      localStorage.setItem(PLAYER_KEY, id);
    }
    return id;
  } catch {
    return 'no-storage-' + SESSION.slice(0, 8);
  }
}

export const SESSION = randomId();
export const newFeedbackId = () => randomId();

function readOutbox(): FeedbackRecord[] {
  try {
    const v = JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function writeOutbox(list: FeedbackRecord[]) {
  try {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(list.slice(-OUTBOX_MAX)));
  } catch {
    // storage full or blocked: this record is lost, the game goes on
  }
}

async function post(rec: FeedbackRecord): Promise<boolean> {
  try {
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rec),
    });
    return res.ok;
  } catch {
    return false;
  }
}

let flushing = false;
async function flush() {
  if (flushing) return;
  flushing = true;
  try {
    let list = readOutbox();
    while (list.length) {
      const first = list[0];
      if (!(await post(first))) break;
      list = readOutbox().filter((r) => r.id !== first.id);
      writeOutbox(list);
    }
  } finally {
    flushing = false;
  }
}

// Store (or update — same id) one record. Never throws.
export async function sendFeedback(rec: FeedbackRecord): Promise<void> {
  if (LINK === 'test' || REVIEW) return; // the testing link and the review build send nothing
  // the user test's participant id and design order, when this run has one
  const ts = currentTestSession();
  if (ts && !rec.participant) rec = { ...rec, participant: ts.participantId, order: ts.order };
  // and the crafting design active right now, when the record has none
  // (crafts from the reference library, craft/refCraft.ts)
  const cond = currentWhere().cond;
  if (ts && cond && !rec.cond) rec = { ...rec, cond };
  // a newer version of the same record replaces a queued one
  const queued = readOutbox().filter((r) => r.id !== rec.id);
  if (await post(rec)) {
    writeOutbox(queued);
    void flush();
  } else {
    writeOutbox([...queued, rec]);
    // the run log notes it (quest/runlog.ts); it goes out later
    window.dispatchEvent(new CustomEvent('asciia-feedback-queued', { detail: rec.id }));
  }
}

// resend whatever is waiting, once per page load
export function flushFeedbackOutbox(): void {
  void flush();
}

// Tags other /1 players wrote, per vote (functions/api/feedback.ts
// tagsByVote). Empty when storage isn't reachable — the chips just don't show.
export type SharedTags = { up: string[]; down: string[] };
export async function loadSharedTags(): Promise<SharedTags> {
  if (REVIEW) return { up: [], down: [] };
  try {
    const res = await fetch('/api/feedback/tags');
    if (!res.ok) return { up: [], down: [] };
    const d = (await res.json()) as Record<'up' | 'down', { tag?: unknown }[] | undefined>;
    const list = (v: { tag?: unknown }[] | undefined) =>
      (Array.isArray(v) ? v : []).map((x) => x?.tag).filter((t): t is string => typeof t === 'string').slice(0, 8);
    return { up: list(d.up), down: list(d.down) };
  } catch {
    return { up: [], down: [] };
  }
}

// other players' liked crafts on /1b (functions/api/feedback.ts /crafts), by object type
export interface OthersCraft { name: string; kind: string; prompt: string; sprite: { lines: string[]; colors?: string[]; bg?: string[]; palette?: Record<string, string> } }
export async function loadCrafts(): Promise<OthersCraft[]> {
  if (REVIEW) return [];
  try {
    const res = await fetch('/api/feedback/crafts');
    if (!res.ok) return [];
    const d = (await res.json()) as { crafts?: OthersCraft[] };
    return Array.isArray(d.crafts) ? d.crafts.filter((c) => c && typeof c.name === 'string' && Array.isArray(c.sprite?.lines)) : [];
  } catch {
    return [];
  }
}
