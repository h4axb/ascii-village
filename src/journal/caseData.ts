// The portfolio research's fixed lists (names and colours as in the
// spreadsheet), and the reading and saving of its case studies.
import { useRef } from 'react';
import type { JournalStore } from './store';
import type { CaseInsight, CasePoint, CaseStudy } from './types';

export const CASE_COUNTRIES = ['Germany', 'Korea', 'USA'];
const COLORS = ['#d4c5ee', '#bfd9f2', '#f4c5d8', '#f6d6b0', '#b9dfd9', '#d0ddf0', '#f5e7ad', '#cbe3ba', '#dadada'];
export const PRODUCT_CATEGORIES: { name: string; short: string }[] = [
  { name: 'Foundation Models & AI Infrastructure', short: 'AI Infrastructure' },
  { name: 'Conversational AI & Agents', short: 'Conversational AI' },
  { name: 'Creative AI & Content Generation', short: 'Creative AI' },
  { name: 'Gaming & Interactive Experiences', short: 'Gaming' },
  { name: 'UX Research & Design Services', short: 'UX & Design' },
  { name: 'Enterprise Software & Productivity', short: 'Enterprise Software' },
  { name: 'Consumer Services & Personalization', short: 'Consumer Services' },
  { name: 'Specialized AI', short: 'Specialized AI' },
  { name: 'Industrial AI & Robotics', short: 'Industrial AI' },
];
export const INSIGHT_CATEGORIES = ['Storytelling', 'Visual Presentation', 'UX Research', 'Design Process', 'User Control', 'Expectation Management', 'AI Feedback', 'Design System', 'Results & Impact'];
export const productColor = (c: string) => COLORS[PRODUCT_CATEGORIES.findIndex((x) => x.name === c)];
export const insightColor = (c: string) => COLORS[INSIGHT_CATEGORIES.indexOf(c)];
export const KINDS: { id: CasePoint['kind']; label: string }[] = [
  { id: 'strength', label: 'Strength' },
  { id: 'weakness', label: 'Weakness' },
];

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
export const blankCase = (id: string, country: string, order: number): CaseStudy => ({ id, country, company: '', title: '', url: '', category: '', shortlist: false, order, insights: [] });
export const blankInsight = (id = newId()): CaseInsight => ({ id, category: '', essence: '', takeaway: '', points: [] });
// a case study without an insight shows an empty one; it is stored once something is written
export const insightsOf = (c: CaseStudy) => (c.insights.length ? c.insights : [blankInsight('first')]);
export const isFilled = (i: CaseInsight) => !!(i.category || i.essence || i.takeaway || i.points.length);

// "Design: Title" → its kind and the title
export const titleOf = (c: CaseStudy) => {
  const m = /^(Design|AI case|Reference|Collection): (.*)$/s.exec(c.title);
  return m ? { kind: m[1], text: m[2] } : { kind: '', text: c.title };
};
// what was typed as a web address, or '' when it is none
export const toUrl = (typed: string) => {
  let v = typed.trim();
  if (/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(v)) v = `https://${v}`;
  try {
    const u = new URL(v);
    return /^https?:$/.test(u.protocol) ? u.href : '';
  } catch {
    return '';
  }
};
export const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};
export const shortUrl = (url: string) => {
  const v = url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  return v.length > 90 ? `${v.slice(0, 89)}…` : v;
};

export interface Cases {
  list: CaseStudy[];
  update: (id: string, change: (c: CaseStudy) => CaseStudy) => Promise<void>;
  updateInsight: (id: string, insight: string, change: (i: CaseInsight) => CaseInsight) => Promise<void>;
  fresh: (country: string) => CaseStudy; // a new one, stored with its first change
  get: (id: string) => CaseStudy | undefined;
  favorites: string[];
  toggleFavorite: (company: string) => void;
}

export function useCases(store: JournalStore): Cases {
  // the newest state, also between two changes of the same moment
  const now = useRef(store.docs.cases);
  now.current = store.docs.cases;
  const unsaved = useRef<CaseStudy | null>(null);
  const favorites = (store.docs.settings.caseFavorites as { companies?: string[] } | undefined)?.companies ?? [];
  const get = (id: string) => now.current[id] ?? (unsaved.current?.id === id ? unsaved.current : undefined);
  const update: Cases['update'] = async (id, change) => {
    const c = get(id);
    if (!c) return;
    const next = change(c);
    if (next === c) return;
    now.current = { ...now.current, [id]: next };
    await store.commit([{ coll: 'cases', id, data: next }]);
  };
  return {
    list: Object.values(store.docs.cases).sort((a, b) => a.order - b.order),
    get,
    update,
    updateInsight: (id, insight, change) =>
      update(id, (c) => {
        const all = insightsOf(c);
        return { ...c, insights: all.map((i) => (i.id === insight ? change(i) : i)) };
      }),
    fresh: (country) => (unsaved.current = blankCase(newId(), country, Math.max(0, ...Object.values(now.current).map((c) => c.order)) + 1)),
    favorites,
    toggleFavorite: (company) => {
      const companies = favorites.includes(company) ? favorites.filter((x) => x !== company) : [...favorites, company];
      void store.commit([{ coll: 'settings', id: 'caseFavorites', data: { companies } }]).catch(() => undefined);
    },
  };
}
