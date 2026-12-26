// The journal's data in the browser: loaded once, every change sent to
// /api/journal and shown at once. Signed in with the dashboard's password
// (the same session as /feedback); on the site, the unlock cookie does it.
import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_MILESTONES, DEFAULT_OVERVIEW, OVERVIEW_V2, type Coll, type FileMeta, type JournalDocs, type OverviewSection, type ZoteroItem, type ZoteroState } from './types';

const PASS_KEY = 'asciia-feedback-pass'; // shared with /feedback
const EMPTY: JournalDocs = { entries: {}, milestones: {}, deadlines: {}, pages: {}, overview: {}, settings: {}, days: {}, weeks: {}, files: {}, zotero: {}, methods: {}, phases: {}, cases: {} };

export interface Put {
  coll: Coll;
  id: string;
  data: unknown;
}
export interface Del {
  coll: Coll;
  id: string;
}
export interface JournalStore {
  docs: JournalDocs;
  state: 'loading' | 'locked' | 'ready' | 'error';
  error: string | null;
  saving: boolean;
  signIn: (pass: string) => Promise<void>;
  commit: (put: Put[], del?: Del[]) => Promise<void>;
  history: (coll: Coll, id: string) => Promise<{ at: number; data: unknown }[]>;
  upload: (f: File) => Promise<FileMeta>;
  removeFile: (id: string) => Promise<void>;
  fileUrl: (id: string) => string;
  zotero: ZoteroApi;
}

// the Zotero sources (functions/api/zotero.ts); the API key stays on the server
export interface ZoteroDraft {
  itemType: string;
  title?: string;
  creators?: { creatorType?: string; firstName?: string; lastName?: string; name?: string }[];
  date?: string;
  [field: string]: unknown;
}
export interface ZoteroSyncResult {
  added: number;
  changed: number;
  removed: number;
  count: number;
}
export interface ZoteroApi {
  state: ZoteroState | null;
  busy: boolean;
  sync: (full?: boolean) => Promise<ZoteroSyncResult>;
  preview: (input: string) => Promise<{ item: ZoteroDraft; existing?: ZoteroItem }>;
  create: (item: ZoteroDraft, collection?: string) => Promise<{ item: ZoteroItem; existing?: boolean }>;
  figure: (f: { file: string; title: string; creator?: string; year?: string; collection?: string }) => Promise<{ item: ZoteroItem; warning?: string }>; // an image as an Artwork item
}
const ZOTERO_AUTO_MS = 6 * 60 * 60 * 1000; // a sync on opening, when the last is older

// the stored buckets ({items}) as one map by key
function zoteroItems(raw: Record<string, unknown>): Record<string, ZoteroItem> {
  const out: Record<string, ZoteroItem> = {};
  for (const b of Object.values(raw)) Object.assign(out, (b as { items?: Record<string, ZoteroItem> }).items ?? {});
  return out;
}

export function useJournal(): JournalStore {
  const [docs, setDocs] = useState<JournalDocs>(EMPTY);
  const [state, setState] = useState<JournalStore['state']>('loading');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(0);
  const maxFile = useRef(8 * 1024 * 1024); // bytes, as the server says on loading
  const pass = useRef(sessionStorage.getItem(PASS_KEY) ?? '');
  const headers = (json = false): HeadersInit => ({ ...(pass.current ? { Authorization: `Bearer ${pass.current}` } : {}), ...(json ? { 'Content-Type': 'application/json' } : {}) });

  const load = useCallback(async () => {
    setState('loading');
    try {
      const r = await fetch('/api/journal', { headers: headers() });
      if (r.status === 401) {
        sessionStorage.removeItem(PASS_KEY);
        setState('locked');
        return;
      }
      if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
      maxFile.current = Number(r.headers.get('X-Max-File')) || maxFile.current;
      const d = { ...EMPTY, ...((await r.json()) as Partial<JournalDocs>) };
      d.zotero = zoteroItems(d.zotero ?? {});
      // first visit: the Overview's sections and the example milestones, all editable
      if (!d.settings.seeded) {
        const put: Put[] = [
          ...DEFAULT_OVERVIEW.map((s) => ({ coll: 'overview' as const, id: s.id, data: s })),
          ...(Object.keys(d.milestones).length ? [] : DEFAULT_MILESTONES.map((m) => ({ coll: 'milestones' as const, id: m.id, data: m }))),
          { coll: 'settings', id: 'seeded', data: { at: Date.now() } },
          { coll: 'settings', id: 'overviewV2', data: { at: Date.now() } },
        ];
        await fetch('/api/journal/batch', { method: 'POST', headers: headers(true), body: JSON.stringify({ put }) });
        for (const p of put) (d[p.coll] as Record<string, unknown>)[p.id] = p.data;
      }
      // once, for an Overview made before the dashboard layout: the tiles, the
      // timeline and the three cards first; every other section stays as it was
      if (!d.settings.overviewV2) {
        const secs = Object.values(d.overview);
        const top = Math.min(0, ...secs.map((x) => x.order));
        const ms = secs.find((x) => x.kind === 'milestones');
        const put: Put[] = [
          ...OVERVIEW_V2.filter((x) => !secs.some((y) => y.kind === x.kind)).map((x) => ({ coll: 'overview' as const, id: x.id, data: { ...x, order: top - (x.kind === 'stats' ? 3 : 1) } as OverviewSection })),
          ...(ms ? [{ coll: 'overview' as const, id: ms.id, data: { ...ms, order: top - 2 } }] : []),
          { coll: 'settings', id: 'overviewV2', data: { at: Date.now() } },
        ];
        const r2 = await fetch('/api/journal/batch', { method: 'POST', headers: headers(true), body: JSON.stringify({ put }) });
        if (r2.ok) for (const p of put) (d[p.coll] as Record<string, unknown>)[p.id] = p.data;
      }
      // once: the process model and its methods from the methodical framework, all editable
      if (!d.settings.methodsSeeded) {
        const { seedMethods } = await import('./methodSeed');
        const put: Put[] = [...seedMethods(d), { coll: 'settings', id: 'methodsSeeded', data: { at: Date.now() } }];
        const r3 = await fetch('/api/journal/batch', { method: 'POST', headers: headers(true), body: JSON.stringify({ put }) });
        if (r3.ok) for (const p of put) (d[p.coll] as Record<string, unknown>)[p.id] = p.data;
      }
      // once: the methods and instruments of the WDHA list the catalogue lacks (existing ones stay)
      if (d.settings.methodsSeeded && !d.settings.methodsV2) {
        const { addMethods } = await import('./methodSeed');
        const put: Put[] = [...addMethods(d), { coll: 'settings', id: 'methodsV2', data: { at: Date.now() } }];
        const r4 = await fetch('/api/journal/batch', { method: 'POST', headers: headers(true), body: JSON.stringify({ put }) });
        if (r4.ok) for (const p of put) (d[p.coll] as Record<string, unknown>)[p.id] = p.data;
      }
      setDocs(d);
      setState('ready');
    } catch (e) {
      setError(String((e as Error).message));
      setState('error');
    }
  }, []);
  useEffect(() => void load(), [load]);

  const signIn = async (p: string) => {
    pass.current = p.trim();
    sessionStorage.setItem(PASS_KEY, pass.current);
    await load();
  };

  // one after the other: a later change to a document never arrives before an earlier one
  const sending = useRef<Promise<unknown>>(Promise.resolve());
  // shown at once, stored in the background; a failure is reported and the stored state reloaded
  const commit = async (put: Put[], del: Del[] = []) => {
    setDocs((d) => {
      const n = { ...d } as JournalDocs;
      for (const p of put) (n[p.coll] as Record<string, unknown>) = { ...(n[p.coll] as Record<string, unknown>), [p.id]: p.data };
      for (const x of del) {
        const c = { ...(n[x.coll] as Record<string, unknown>) };
        delete c[x.id];
        (n[x.coll] as Record<string, unknown>) = c;
      }
      return n;
    });
    setPending((n) => n + 1);
    try {
      const sent = sending.current.then(() => fetch('/api/journal/batch', { method: 'POST', headers: headers(true), body: JSON.stringify({ put, del }) }));
      sending.current = sent.catch(() => undefined);
      const r = await sent;
      if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? String(r.status));
      setError(null);
    } catch (e) {
      setError(`Not saved: ${String((e as Error).message)}`);
      void load();
      throw e;
    } finally {
      setPending((n) => n - 1);
    }
  };

  const history = async (coll: Coll, id: string) => {
    const r = await fetch(`/api/journal/history/${coll}/${encodeURIComponent(id)}`, { headers: headers() });
    return r.ok ? ((await r.json()) as { at: number; data: unknown }[]) : [];
  };

  const upload = async (f: File) => {
    if (f.size > maxFile.current) throw new Error(`larger than ${Math.round(maxFile.current / 1024 / 1024)} MB`);
    if (!f.size) throw new Error('the file is empty');
    const q = new URLSearchParams({ name: f.name, type: f.type || 'application/octet-stream' });
    const r = await fetch(`/api/journal/files?${q}`, { method: 'POST', headers: { ...headers(), 'Content-Type': 'application/octet-stream' }, body: f });
    if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? String(r.status));
    const meta = (await r.json()) as FileMeta;
    setDocs((d) => ({ ...d, files: { ...d.files, [meta.id]: meta } }));
    return meta;
  };
  const removeFile = async (id: string) => {
    await fetch(`/api/journal/files/${encodeURIComponent(id)}`, { method: 'DELETE', headers: headers() });
    setDocs((d) => {
      const files = { ...d.files };
      delete files[id];
      return { ...d, files };
    });
  };
  // files are fetched with the password (an <img> cannot send it): see FileLink
  const fileUrl = (id: string) => `/api/journal/files/${encodeURIComponent(id)}`;

  // ---- Zotero ----
  const [zBusy, setZBusy] = useState(false);
  const post = async <T,>(path: string, body: unknown): Promise<T> => {
    const r = await fetch(`/api/journal/zotero/${path}`, { method: 'POST', headers: headers(true), body: JSON.stringify(body) });
    const out = (await r.json().catch(() => ({}))) as T & { error?: string };
    if (!r.ok) throw new Error(out.error ?? String(r.status));
    return out;
  };
  const zSync = async (full = false) => {
    setZBusy(true);
    try {
      const res = await post<ZoteroSyncResult & { items: Record<string, ZoteroItem>; state: ZoteroState }>('sync', { full });
      setDocs((d) => ({ ...d, zotero: res.items, settings: { ...d.settings, zoteroSync: res.state } }));
      return res;
    } catch (e) {
      // the server keeps the error with the time, so opening again waits
      setDocs((d) => ({ ...d, settings: { ...d.settings, zoteroSync: { ...((d.settings.zoteroSync as ZoteroState | undefined) ?? { version: 0, count: 0 }), at: Date.now(), error: String((e as Error).message) } } }));
      throw e;
    } finally {
      setZBusy(false);
    }
  };
  const zCreate = async (item: ZoteroDraft, collection?: string) => {
    const res = await post<{ item: ZoteroItem; existing?: boolean }>('items', { item, collection });
    setDocs((d) => ({ ...d, zotero: { ...d.zotero, [res.item.key]: res.item } }));
    return res;
  };
  const zFigure: ZoteroApi['figure'] = async (f) => {
    const res = await post<{ item: ZoteroItem; warning?: string }>('figure', f);
    setDocs((d) => ({ ...d, zotero: { ...d.zotero, [res.item.key]: res.item } }));
    return res;
  };
  const zState = (docs.settings.zoteroSync as ZoteroState | undefined) ?? null;
  // on opening: a quiet sync, when the last one is older than 6 hours
  const auto = useRef(false);
  useEffect(() => {
    if (state !== 'ready' || auto.current) return;
    auto.current = true;
    if (!zState || Date.now() - zState.at > ZOTERO_AUTO_MS) void zSync().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  const zotero: ZoteroApi = { state: zState, busy: zBusy, sync: zSync, preview: (input) => post('preview', { input }), create: zCreate, figure: zFigure };

  return { docs, state, error, saving: pending > 0, signIn, commit, history, upload, removeFile, fileUrl, zotero };
}

// a file's content as a blob URL (sent with the password)
export async function fileBlobUrl(id: string): Promise<string> {
  const p = sessionStorage.getItem(PASS_KEY) ?? '';
  const r = await fetch(`/api/journal/files/${encodeURIComponent(id)}`, { headers: p ? { Authorization: `Bearer ${p}` } : {} });
  if (!r.ok) throw new Error(String(r.status));
  return URL.createObjectURL(await r.blob());
}
