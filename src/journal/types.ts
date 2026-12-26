// The project journal's records. One entry is stored once and shown on every
// page it is assigned to (its sections) and in the timeline; editing it
// anywhere edits that one record.
//
//   Sections        which pages show an entry (Decision Log, Methodology …)
//   Topics          free keywords to search and group (Crafting, Usertesting …)
//   Content blocks  the parts of an entry (Context, Method, Decision …), Markdown

export type EntryType = 'log' | 'decision' | 'method' | 'reflection' | 'design' | 'research' | 'meeting' | 'note';
export const ENTRY_TYPES: { id: EntryType; label: string }[] = [
  { id: 'log', label: 'Log' },
  { id: 'decision', label: 'Decision' },
  { id: 'method', label: 'Method' },
  { id: 'reflection', label: 'Reflection' },
  { id: 'design', label: 'Design' },
  { id: 'research', label: 'Research' },
  { id: 'meeting', label: 'Meeting / Feedback' },
  { id: 'note', label: 'Note' },
];

// the status of an entry, as the Markdown log writes it: ### [x] / [pass] / [ ]
export type EntryStatus = 'none' | 'open' | 'discussion' | 'done' | 'passed';
export const ENTRY_STATUS: { id: EntryStatus; label: string; md: string }[] = [
  { id: 'none', label: 'No status', md: '' },
  { id: 'open', label: 'Open', md: '[ ]' },
  { id: 'discussion', label: 'In discussion', md: '[?]' },
  { id: 'done', label: 'Done', md: '[x]' },
  { id: 'passed', label: 'Passed', md: '[pass]' },
];

export type Visibility = 'private' | 'shared';

// a documentation block: a category (method, decision … — its colour), an own
// title and free Markdown text. Older blocks have only a label (Context,
// Method / Approach … or an own name); their category is read from it.
export interface Block {
  id: string;
  label: string; // the block's own title (older blocks: the preset name or an own name)
  md: string;
  kind?: string; // a BlockKind id
  answer?: string; // a coaching question's answer (coaching.tsx): kept with the question, shown apart from it
}
export const BLOCK_PRESETS = ['Context', 'Method / Approach', 'Decision / Action', 'Rationale', 'Outcome', 'Reflection', 'Notes'];

// a link of an entry or task; with `zotero` it is a source of the Zotero
// library (its item key): title, authors and reference are then read from the
// library's copy (docs.zotero), so they follow every change made in Zotero.
// label and url stay as they were, shown if the item is gone from Zotero.
export interface Source {
  label: string;
  url: string;
  zotero?: string;
}

// a figure (an image with its caption, for the thesis): kept in the journal;
// Zotero is optional: a linked original source, or an Artwork item made from it
export type FigureOrigin = 'own' | 'foreign' | 'adapted';
export interface Figure {
  file: string; // FileMeta id of the image
  title: string;
  origin: FigureOrigin;
  creator?: string; // who made it (third-party / adapted without a Zotero source, or for a new Zotero item)
  year?: string;
  zotero?: string; // the original source (link), or the item made from this image (zoteroOwn)
  zoteroOwn?: boolean;
  caption: string; // plain text for Word; generated until edited (captionEdited)
  captionEdited?: boolean;
}

// the journal's copy of a Zotero item (functions/api/zotero.ts, ZItem)
export interface ZoteroItem {
  key: string;
  version: number;
  itemType: string;
  title: string;
  creators: string[];
  year: string;
  date: string;
  doi: string;
  isbn: string;
  url: string;
  publication: string;
  bib: string;
  tags: string[];
  collections: string[];
  modified: string;
  contentType?: string; // itemType "attachment": a PDF or file on its own, without details
}
// settings/zoteroSync: the last sync (written by the server)
export interface ZoteroState {
  version: number;
  at: number;
  count: number;
  write?: boolean;
  library?: string;
  collections?: { key: string; name: string; parent: string | null }[];
  error?: string;
  schema?: number;
  noDetails?: number; // PDFs and files on their own (kept, without authors or year)
  notes?: number; // notes on their own (left out)
}

// a task of a day's entry: the smallest unit documented on its own. It has its
// own time range (HH:MM; an end before the start runs past midnight), its own
// sections (the pages that show it), tags, documentation blocks and references.
// A section page lists the tasks assigned to it, not the whole day.
export interface Task {
  id: string;
  title: string;
  start: string;
  end: string;
  sections?: string[];
  topics?: string[];
  blocks?: Block[];
  files?: string[];
  sources?: Source[];
  methods?: string[]; // method ids (the methods catalogue, see methods.tsx)
  plan?: number; // the time planned for it, in minutes (the timer counts down from it)
  runs?: Run[]; // the timer's periods, oldest first (editable, see timer.tsx)
}
// one period of the timer on a task: started, paused or stopped (ms)
export interface Run {
  id: string;
  start: number;
  end: number;
}
export const runsMs = (runs: Run[] | undefined) => (runs ?? []).reduce((n, r) => n + Math.max(0, r.end - r.start), 0);
export interface Entry {
  id: string;
  date: string; // ISO yyyy-mm-dd
  dateEnd?: string | null; // a span, e.g. 20.10.–23.10.
  title: string;
  type: EntryType;
  status: EntryStatus;
  // the whole day's own sections, topics and notes: kept for entries written
  // before tasks had their own (and for imports); new documentation goes into a task
  sections: string[]; // page ids (decisions, methodology …); every entry is in the Project Log
  topics: string[];
  blocks: Block[];
  sources: Source[];
  files: string[]; // file ids
  tasks?: Task[];
  week?: string | null; // a weekly review added to this entry (weeks/<id>, e.g. 2026-W45)
  icon?: string; // the day's node in the timeline: one of ENTRY_ICONS
  color?: string; // its colour, from PALETTE
  visibility: Visibility;
  created: number;
  updated: number;
}

export type MilestoneStatus = 'planned' | 'in-progress' | 'completed';
export const MILESTONE_STATUS: { id: MilestoneStatus; label: string }[] = [
  { id: 'planned', label: 'Planned' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'completed', label: 'Completed' },
];
export interface Milestone {
  id: string;
  name: string;
  description: string;
  start: string; // ISO date or yyyy-mm, may be empty
  end: string;
  status: MilestoneStatus;
  order: number;
  related: string[]; // entry ids
  visibility: Visibility;
  color?: string; // its bar's colour (else one by its place in the list)
}

// a deadline moved to another date: when, from, to, and why (one short sentence)
export interface DeadlineChange {
  at: number;
  from: string; // ISO
  to: string;
  reason: string;
}
export interface Deadline {
  id: string;
  label: string;
  date: string; // ISO
  dateEnd?: string | null;
  done: boolean;
  changes?: DeadlineChange[]; // oldest first
}
export const REASON_MAX = 140;

// a section of the Overview page: free Markdown text, or one of the lists
// stats: the four tiles (phase, next deadline, milestones done, days left);
// milestones: the timeline; highlights: recent decisions, method notes and the
// personal development focus (a checklist kept here)
export type OverviewKind = 'stats' | 'milestones' | 'highlights' | 'text' | 'deadlines' | 'attachments';
export interface FocusItem {
  id: string;
  text: string;
  done: boolean;
}
export interface OverviewSection {
  id: string;
  kind: OverviewKind;
  title: string;
  md: string;
  hidden: boolean;
  order: number;
  visibility: Visibility;
  files?: string[]; // attachments
  links?: Source[];
  items?: FocusItem[]; // highlights: the personal development focus
  target?: string | null; // stats: the milestone the days count down to (unset = the last one)
}

// a page's own settings: title, introduction, shown in the navigation or not
export interface PageConfig {
  id: string;
  title: string;
  description: string; // Markdown
  hidden: boolean;
  order: number;
}

export interface FileMeta {
  id: string;
  name: string;
  type: string;
  size: number;
  created: number;
}

// the daily check-in: stored once per date (id = the ISO date) and shared by
// every entry of that day, so the ratings are never kept twice
export const CHECKIN: { id: 'productivity' | 'concentration' | 'sleep' | 'waking'; label: string; short: string }[] = [
  { id: 'sleep', label: 'Sleep quality', short: 'Sleep' },
  { id: 'waking', label: 'Waking up', short: 'Waking' },
  { id: 'concentration', label: 'Concentration', short: 'Focus' },
  { id: 'productivity', label: 'Productivity', short: 'Productivity' },
];
export type CheckinKey = (typeof CHECKIN)[number]['id'];
export interface Day {
  date: string;
  ratings: Partial<Record<CheckinKey, number>>; // 1–10
  updated: number;
}
// a weekly review: one per ISO week (id 2026-W45), added to an entry by hand
export interface Week {
  id: string;
  priorities: string; // Markdown
  reflection: string;
  updated: number;
}

// a case study of the portfolio research: the spreadsheet's columns, and what
// was seen in it. A company's heart is kept once for all its case studies, in
// settings/caseFavorites.
export interface CasePoint {
  id: string;
  kind: 'strength' | 'weakness';
  text: string;
  file?: string; // a screenshot, by file id
  url?: string;
}
export interface CaseInsight {
  id: string;
  category: string; // one of INSIGHT_CATEGORIES, or empty
  essence: string;
  takeaway: string;
  points: CasePoint[];
}
export interface CaseStudy {
  id: string;
  country: string;
  company: string;
  title: string;
  url: string;
  category: string; // the product category
  shortlist: boolean;
  order: number;
  insights: CaseInsight[];
}

export interface JournalDocs {
  entries: Record<string, Entry>;
  milestones: Record<string, Milestone>;
  deadlines: Record<string, Deadline>;
  pages: Record<string, PageConfig>;
  overview: Record<string, OverviewSection>;
  settings: Record<string, unknown>;
  days: Record<string, Day>;
  weeks: Record<string, Week>;
  files: Record<string, FileMeta>;
  zotero: Record<string, ZoteroItem>; // by item key (stored in buckets, see store.ts)
  methods: Record<string, Method>; // the methods catalogue (micro level)
  phases: Record<string, MethodPhase>; // the project phases (macro) with their areas (meso)
  cases: Record<string, CaseStudy>; // the portfolio research (cases.tsx)
}

// ---- the methodical process model: macro (phase) → meso (area) → micro (method) ----
export type MethodType = 'W' | 'D' | 'H' | 'A' | 'I';
export const METHOD_TYPES: { id: MethodType; label: string; de: string; tag: string; color: string }[] = [
  { id: 'W', label: 'Scientific', de: 'Wissenschaftlich', tag: 'WISS', color: '#2f6fd6' },
  { id: 'D', label: 'Design', de: 'Design', tag: 'DESIGN', color: '#c2571a' },
  { id: 'H', label: 'Hybrid', de: 'Hybrid', tag: 'HYBRID', color: '#7b4fd0' },
  { id: 'A', label: 'Activity', de: 'Aktivität', tag: 'AKTIV', color: '#7d7d76' },
  // instruments, techniques and tools: named in tasks, but not counted as methods
  { id: 'I', label: 'Instrument', de: 'Instrument / Werkzeug', tag: 'INSTR', color: '#9a8f6a' },
];
export const isInstrument = (m: { type: MethodType }) => m.type === 'I';
// a phase's colour group (the reference's colour coding)
export type PhaseTone = 'ex' | 'fu' | 'wa';
export const PHASE_TONES: { id: PhaseTone; label: string }[] = [
  { id: 'ex', label: 'Exploration' },
  { id: 'fu', label: 'Forschung & Entwicklung' },
  { id: 'wa', label: 'Wissenschaftliche Ausarbeitung' },
];
export const ALONGSIDE = 'pb'; // the phase id of the activities that run alongside the whole project
export interface MethodPhase {
  id: string;
  code: string; // M1 …
  name: string;
  tone: PhaseTone;
  result: string; // ERGEBNIS
  cols: number; // the areas side by side (1–3)
  areas: string[]; // the meso level, in order
  order: number;
}
export interface Method {
  id: string;
  name: string;
  desc: string;
  type: MethodType;
  phase: string; // a phase id (ALONGSIDE for the project-wide ones)
  area: string; // one of the phase's areas
  source?: string; // the literature it rests on, e.g. Floyd (1984); typed, or the cite of the Zotero item
  zotero?: string; // a Zotero item key: the source then reads from the library's copy (zotero.tsx)
  msources?: Source[]; // method sources (any number): Zotero items or typed cites (url ''); replaces source/zotero, which older methods still carry
  figures?: Figure[]; // images with their captions (figures.tsx)
  sources?: Source[]; // content sources: literature on what the method is applied to (Zotero items or links)
  order: number;
  created: number;
}
export type Coll = Exclude<keyof JournalDocs, 'files' | 'zotero'>;

// the pages, in the order of /journal's navigation; "log" lists every entry
// parent: a sub page, listed under that page in the menu
export const PAGES: { id: string; path: string; title: string; description: string; section: boolean; parent?: string }[] = [
  { id: 'overview', path: '', title: 'Overview', description: '', section: false },
  { id: 'timeline', path: 'timeline', title: 'Timeline', description: 'Every entry and milestone in the order it happened.', section: false },
  { id: 'log', path: 'log', title: 'Project Log', description: 'All documentation, activities and developments.', section: false },
  { id: 'coaching', path: 'log/coaching', title: 'Coaching Questions', description: 'Every coaching question from the Project Log, answered right here. An answer is stored with its question in the entry.', section: false, parent: 'log' },
  { id: 'files', path: 'log/files', title: 'Files', description: 'Every file in the journal in one place, by the month it was added. A click on where it is used opens that entry at its task.', section: false, parent: 'log' },
  { id: 'decisions', path: 'decisions', title: 'Decision Log', description: 'Design and project decisions, with their context and reasons.', section: true },
  { id: 'methodology', path: 'methodology', title: 'Methods & Methodology', description: 'How the project is researched, tested and evaluated.', section: true },
  { id: 'personal', path: 'personal', title: 'Personal Development', description: 'What I learned and how my way of working changed.', section: true },
  { id: 'design', path: 'design', title: 'Design Process', description: 'Iterations, explorations and design work.', section: true },
  { id: 'research', path: 'research', title: 'Research & Findings', description: 'Sources, user test findings and results.', section: true },
  { id: 'cases', path: 'case-studies', title: 'Case studies', description: '', section: false },
  { id: 'summary', path: 'research-summary', title: 'Research summary', description: '', section: false },
];
export const SECTIONS = PAGES.filter((p) => p.section);

export const DEFAULT_OVERVIEW: OverviewSection[] = [
  { id: 'stats', kind: 'stats', title: 'At a glance', md: '', hidden: false, order: 0, visibility: 'private' },
  { id: 'milestones', kind: 'milestones', title: 'Milestone Timeline', md: '', hidden: false, order: 1, visibility: 'private' },
  { id: 'highlights', kind: 'highlights', title: 'Decisions, methods & focus', md: '', hidden: false, order: 2, visibility: 'private', items: [] },
  { id: 'description', kind: 'text', title: 'Project description', md: '**ASCIIA BAY**\n\nA cozy web-based game exploring UI/UX design for generative crafting interactions.', hidden: false, order: 3, visibility: 'private' },
  { id: 'deadlines', kind: 'deadlines', title: 'Deadlines', md: '', hidden: false, order: 4, visibility: 'private' },
  { id: 'objectives', kind: 'text', title: 'Objectives', md: '', hidden: false, order: 5, visibility: 'private' },
  { id: 'questions', kind: 'text', title: 'Research questions', md: '', hidden: false, order: 6, visibility: 'private' },
  { id: 'phase', kind: 'text', title: 'Current phase', md: '', hidden: true, order: 7, visibility: 'private' },
  { id: 'notes', kind: 'text', title: 'Notes', md: '', hidden: false, order: 8, visibility: 'private' },
  { id: 'attachments', kind: 'attachments', title: 'Attachments & links', md: '', hidden: false, order: 9, visibility: 'private', files: [], links: [] },
];
// added once to an Overview made before the dashboard layout: the tiles, the
// timeline and the three cards come first; everything else keeps its order
export const OVERVIEW_V2 = DEFAULT_OVERVIEW.filter((s) => s.kind === 'stats' || s.kind === 'highlights');

// first visit only: the example milestones from the brief (all editable)
export const DEFAULT_MILESTONES: Milestone[] = [
  { id: 'm-usertesting', name: 'Usertesting', description: '', start: '2026-10', end: '', status: 'completed', order: 0, related: [], visibility: 'private' },
  { id: 'm-evaluation', name: 'Evaluation & redesign', description: '', start: '2026-11', end: '', status: 'in-progress', order: 1, related: [], visibility: 'private' },
  { id: 'm-submission', name: 'Bachelor submission', description: '', start: '2027-01', end: '', status: 'planned', order: 2, related: [], visibility: 'private' },
];

export const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// dates as the log writes them: 02.11.2026 / 02.11.26 / "November 2026"
export function fmtDate(iso: string | null | undefined, end?: string | null): string {
  if (!iso) return '';
  const one = (d: string) => {
    if (/^\d{4}-\d{2}$/.test(d)) return new Date(`${d}-01T12:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const [y, m, dd] = d.split('-');
    return dd ? `${dd}.${m}.${y}` : d;
  };
  return end && end !== iso ? `${one(iso)} – ${one(end)}` : one(iso);
}
export const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });

// "03.11.26", as the entry panel shows a date
export const shortDate = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(2, 4)}` : iso);
// the ISO week of a date: 2026-11-03 → 2026-W45
export function isoWeek(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7; // Monday 0
  d.setUTCDate(d.getUTCDate() - day + 3); // the Thursday of that week
  const y = d.getUTCFullYear();
  const n = 1 + Math.floor((d.getTime() - Date.UTC(y, 0, 1)) / 86400000 / 7);
  return `${y}-W${String(n).padStart(2, '0')}`;
}
export const isTuesday = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso) && new Date(`${iso}T12:00:00Z`).getUTCDay() === 2;
// minutes between two HH:MM, past midnight if the end is earlier; null if one is missing
export function taskMinutes(t: { start: string; end: string }): number | null {
  const m = (x: string) => (/^\d{1,2}:\d{2}$/.test(x) ? Number(x.split(':')[0]) * 60 + Number(x.split(':')[1]) : null);
  const a = m(t.start),
    b = m(t.end);
  if (a == null || b == null) return null;
  return (b - a + 1440) % 1440;
}
// the order of a day's tasks makes sense in time: the start times rise (a
// task that runs past midnight moves every later start to the next day);
// tasks without a start time fit anywhere. null = fine, else the reason.
const hm = (x: string) => (/^\d{1,2}:\d{2}$/.test(x) ? Number(x.split(':')[0]) * 60 + Number(x.split(':')[1]) : null);
export function orderProblem(tasks: { title: string; start: string; end: string }[]): string | null {
  let day = 0,
    prev: { at: number; t: { title: string; start: string } } | null = null;
  for (const t of tasks) {
    const a = hm(t.start);
    if (a == null) continue;
    const at = a + day;
    if (prev && at < prev.at) return `${t.start}${t.title ? ` (${t.title})` : ''} would come after ${prev.t.start}${prev.t.title ? ` (${prev.t.title})` : ''}`;
    prev = { at, t };
    const b = hm(t.end);
    if (b != null && b < a) day += 1440;
  }
  return null;
}
// the tasks with one of them moved to another place
export function moveTask<T extends { id: string }>(tasks: T[], id: string, to: number): T[] {
  const from = tasks.findIndex((t) => t.id === id);
  if (from < 0) return tasks;
  const rest = tasks.filter((t) => t.id !== id);
  rest.splice(Math.max(0, Math.min(to, rest.length)), 0, tasks[from]);
  return rest;
}
export const fmtMinutes = (n: number) => (n < 60 ? `${n}m` : `${Math.floor(n / 60)}h${n % 60 ? ` ${n % 60}m` : ''}`);

// the block categories: each with its colour (changeable, settings/blockKinds)
// and the section a new block of it adds to its task, once
export interface BlockKind {
  id: string;
  label: string;
  color: string;
  section?: string;
}
export const BLOCK_KINDS: BlockKind[] = [
  { id: 'method', label: 'Method', color: '#2f6fd6', section: 'methodology' },
  { id: 'decision', label: 'Decision', color: '#7a4fd0', section: 'decisions' },
  { id: 'rationale', label: 'Rationale', color: '#1f8a84', section: 'decisions' },
  { id: 'outcome', label: 'Outcome', color: '#61a051', section: 'research' },
  { id: 'reflection', label: 'Reflection', color: '#c68a12', section: 'personal' },
  { id: 'context', label: 'Context', color: '#6b6b66' },
  { id: 'notes', label: 'Notes', color: '#9a9a94' },
];
// the colours to choose from (icon nodes and categories)
export const PALETTE = ['#2f6fd6', '#7a4fd0', '#1f8a84', '#61a051', '#c68a12', '#c2571a', '#c23b3b', '#d14d8a', '#6b6b66', '#1d1d1b'];
// the icons a day's entry can show on its node
export const ENTRY_ICONS = ['doc', 'user', 'flask', 'branch', 'chat', 'target', 'layers', 'grid', 'search', 'flag', 'sprout', 'check', 'calendar', 'clip', 'note', 'scale', 'trash'] as const;

const PRESET_KIND: [RegExp, string][] = [
  [/^(method|approach|methode|vorgehen)/i, 'method'],
  [/^(decision|action|entscheid)/i, 'decision'],
  [/^(rationale|reason|begründ)/i, 'rationale'],
  [/^(outcome|result|ergebnis)/i, 'outcome'],
  [/^(reflect|reflexion)/i, 'reflection'],
  [/^(context|kontext)/i, 'context'],
  [/^notes?$/i, 'notes'],
];
const PRESET_LABELS = new Set(['Context', 'Method / Approach', 'Decision / Action', 'Rationale', 'Outcome', 'Reflection', 'Notes']);
export const blockKindOf = (b: Block) => b.kind ?? PRESET_KIND.find(([re]) => re.test(b.label.trim()))?.[1] ?? 'notes';
// the block's own title: none for an older block named only by its preset
export const blockTitle = (b: Block) => (b.kind ? b.label : PRESET_LABELS.has(b.label.trim()) || PRESET_KIND.some(([re, k]) => re.test(b.label.trim()) && b.label.trim().toLowerCase() === k) ? '' : b.label);
// settings/blockKinds: the built-in categories' own colours and names, and
// categories of one's own (id k-…), with an optional section they add
export interface BlockKindsSetting {
  colors?: Record<string, string>;
  labels?: Record<string, string>;
  custom?: BlockKind[];
}
export const kindsSetting = (settings: Record<string, unknown>) => (settings.blockKinds ?? {}) as BlockKindsSetting;
export function blockKinds(settings: Record<string, unknown>): (BlockKind & { own?: boolean })[] {
  const s = kindsSetting(settings);
  const own = s.colors ?? {};
  return [...BLOCK_KINDS.map((k) => ({ ...k, label: s.labels?.[k.id]?.trim() || k.label, color: own[k.id] ?? k.color })), ...(s.custom ?? []).map((k) => ({ ...k, color: own[k.id] ?? k.color, own: true }))];
}
// the categories shown on Coaching Questions: chosen there by hand (settings/coaching, coaching.tsx)
export const coachingKinds = (settings: Record<string, unknown>) => new Set((settings.coaching as { kinds?: string[] } | undefined)?.kinds ?? []);
// a block's category; a deleted one of one's own reads as Notes
export const kindOf = (kinds: BlockKind[], b: Block) => kinds.find((x) => x.id === blockKindOf(b)) ?? kinds.find((x) => x.id === 'notes')!;

const uniq = (a: string[]) => [...new Set(a)];
// an entry's sections and topics: its own and its tasks'
export const entrySections = (e: Entry) => uniq([...e.sections, ...(e.tasks ?? []).flatMap((t) => t.sections ?? [])]);
export const entryTopics = (e: Entry) => uniq([...e.topics, ...(e.tasks ?? []).flatMap((t) => t.topics ?? [])]);

// what a list shows: a whole entry, or one task of it (on a section page)
export interface LogItem {
  key: string;
  e: Entry;
  t?: Task;
}
// a section page: the tasks assigned to it, and entries assigned as a whole
export function sectionItems(entries: Entry[], section: string): LogItem[] {
  const out: LogItem[] = [];
  for (const e of entries) {
    if (e.sections.includes(section)) out.push({ key: e.id, e });
    for (const t of e.tasks ?? []) if (t.sections?.includes(section)) out.push({ key: `${e.id}/${t.id}`, e, t });
  }
  return out;
}
// on a section page (e.g. Methods & Methodology): the own titles of the item's
// blocks of that section's category (a "Method" block's title), else none
export function sectionBlockTitle(i: LogItem, section: string, kinds: BlockKind[]): string {
  const blocks = i.t ? i.t.blocks ?? [] : i.e.blocks;
  const titles = blocks.filter((b) => kindOf(kinds, b).section === section).map((b) => blockTitle(b).trim()).filter(Boolean);
  return [...new Set(titles)].join(' · ');
}
export const itemSections = (i: LogItem) => (i.t ? i.t.sections ?? [] : entrySections(i.e));
export const itemTopics = (i: LogItem) => (i.t ? i.t.topics ?? [] : entryTopics(i.e));
export const itemText = (i: LogItem) =>
  (i.t
    ? [i.t.title, i.e.title, ...(i.t.topics ?? []), ...(i.t.blocks ?? []).map((b) => b.md)]
    : [i.e.title, ...entryTopics(i.e), ...i.e.blocks.map((b) => b.md), ...(i.e.tasks ?? []).flatMap((t) => [t.title, ...(t.blocks ?? []).map((b) => b.md)])]
  ).join(' ');
export const tasksTotal = (ts: Task[] | undefined) => (ts ?? []).reduce((n, t) => n + (taskMinutes(t) ?? 0), 0);
