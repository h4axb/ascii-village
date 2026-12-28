import { defineConfig, type Connect, type Plugin } from 'vite';
import { execSync } from 'node:child_process';
import react from '@vitejs/plugin-react';
import { readFile, writeFile, readdir, mkdir, stat, unlink, rm } from 'node:fs/promises';
import path from 'node:path';
import { docHash } from './src/editor/docHash';
import { handleFeedback, type FeedbackEnv } from './functions/api/feedback';
import { handleJournal } from './functions/api/journal';
import { handleParticipant } from './functions/api/participant';
import { gateLlm, handleAdmin, handleSession, type SessionEnv } from './functions/api/session';
import { handleEvents } from './functions/api/events';
import { handleStudy } from './functions/api/study';
import { onRequestPost } from './functions/api/chat/completions';


// ---- the editor's save history (dev only) ------------------------------------
// Every save from the world editor (any tab, the start editor too) goes
// through saveTracked: before the files are written, their old content is
// copied into editor-history/<id>/before/, the new one into .../after/, with
// a meta.json (when, which area, which files). The editor's History lists
// these and can put any of them back. editor-history/ is git-ignored: it is
// the developer's own undo across sessions, not shared content.
const HISTORY_DIR = path.resolve(__dirname, 'editor-history');
const HISTORY_KEEP = 400; // entries; the oldest are dropped beyond this
type TrackedWrite = { rel: string; data: string | Buffer | null }; // null: delete the file
interface HistoryMeta {
  id: string;
  at: string;
  area: string;
  label?: string;
  files: string[];
  missingBefore: string[]; // files that didn't exist before this save
  missingAfter: string[]; // files this save deleted
}
const AREAS: [RegExp, string][] = [
  [/^src\/data\/world\.json$/, 'Welt (Objekte, Inseln, Kollisionen)'],
  [/^src\/data\/sceneMarkers\.json$/, 'Marker'],
  [/^src\/data\/assets\.meta\.json$/, 'Assets'],
  [/^src\/data\/(startmap|startground)\.json$|^public\/start-title\.png$/, 'Startbildschirm'],
  [/^src\/data\/startmaps\//, 'Startbildschirm-Layouts'],
  [/^src\/data\/theme\.json$/, 'Theme'],
  [/^src\/data\/ground\.json$/, 'Ground'],
  [/^src\/data\/elevation\.json$/, 'Elevation'],
  [/^src\/data\/(seats|shipSeats)\.json$/, 'Sitzplätze'],
  [/^src\/data\/craftModels\.json$/, 'Models'],
  [/^src\/data\/introNarrationOverrides\.json$/, 'Intro · alte Clips'],
  [/^src\/data\/introCinematic\.json$|^src\/cinematic\/cinematic\.css$|^public\/intro\//, 'Intro'],
  [/^src\/data\/shoreWater\.json$/, 'Wasser'],
];
const areaOf = (rels: string[]) => [...new Set(rels.map((r) => AREAS.find(([re]) => re.test(r))?.[1] ?? 'Sonstiges'))].join(' + ');
const relSafe = (rel: string) => !rel.includes('..') && !path.isAbsolute(rel) && /^(src|public)\//.test(rel);
let historySeq = 0;
async function saveTracked(writes: TrackedWrite[], label?: string): Promise<HistoryMeta> {
  const d = new Date();
  const pad = (n: number, l = 2) => String(n).padStart(l, '0');
  const id = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}-${pad(d.getMilliseconds(), 3)}-${historySeq++ % 100}`;
  const dir = path.join(HISTORY_DIR, id);
  const meta: HistoryMeta = { id, at: d.toISOString(), area: areaOf(writes.map((w) => w.rel)), label, files: [], missingBefore: [], missingAfter: [] };
  for (const w of writes) {
    if (!relSafe(w.rel)) throw new Error(`not an editor file: ${w.rel}`);
    const abs = path.resolve(__dirname, w.rel);
    const before = await readFile(abs).catch(() => null);
    if (before) {
      await mkdir(path.dirname(path.join(dir, 'before', w.rel)), { recursive: true });
      await writeFile(path.join(dir, 'before', w.rel), before);
    } else meta.missingBefore.push(w.rel);
    if (w.data === null) {
      await unlink(abs).catch(() => {});
      meta.missingAfter.push(w.rel);
    } else {
      await mkdir(path.dirname(abs), { recursive: true });
      await writeFile(abs, w.data);
      await mkdir(path.dirname(path.join(dir, 'after', w.rel)), { recursive: true });
      await writeFile(path.join(dir, 'after', w.rel), w.data);
    }
    meta.files.push(w.rel);
  }
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2));
  const all = (await readdir(HISTORY_DIR)).sort();
  for (const old of all.slice(0, Math.max(0, all.length - HISTORY_KEEP))) await rm(path.join(HISTORY_DIR, old), { recursive: true, force: true });
  return meta;
}
// GET /__dev/history: the entries, newest first. POST {restore: id, which:
// 'after' | 'before'}: writes that entry's files back as they were after (or
// before) that save — itself a new, undoable entry.
function editorHistoryPlugin(): Plugin {
  return {
    name: 'editor-history',
    configureServer(server) {
      server.middlewares.use('/__dev/history', (req, res) => {
        const reply = (status: number, data: unknown) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
        };
        (async () => {
          await mkdir(HISTORY_DIR, { recursive: true });
          if (req.method === 'GET') {
            const ids = (await readdir(HISTORY_DIR)).sort().reverse();
            const list = await Promise.all(
              ids.map((id) =>
                readFile(path.join(HISTORY_DIR, id, 'meta.json'), 'utf-8').then(
                  (t) => JSON.parse(t) as HistoryMeta,
                  () => null,
                ),
              ),
            );
            return reply(200, list.filter(Boolean));
          }
          if (req.method !== 'POST') return reply(405, { error: 'GET or POST' });
          let body = '';
          for await (const chunk of req) body += chunk;
          const p = JSON.parse(body) as { restore?: string; which?: 'after' | 'before' };
          if (typeof p.restore !== 'string' || !/^[\w-]+$/.test(p.restore)) return reply(400, { error: 'bad id' });
          const which = p.which === 'before' ? 'before' : 'after';
          const meta = JSON.parse(await readFile(path.join(HISTORY_DIR, p.restore, 'meta.json'), 'utf-8')) as HistoryMeta;
          const gone = which === 'before' ? meta.missingBefore : meta.missingAfter;
          const writes: TrackedWrite[] = [];
          for (const rel of meta.files) writes.push({ rel, data: gone.includes(rel) ? null : await readFile(path.join(HISTORY_DIR, p.restore, which, rel)) });
          const when = new Date(meta.at).toLocaleString('de-DE');
          const m = await saveTracked(writes, `wiederhergestellt: Stand ${which === 'before' ? 'vor' : 'nach'} dem Speichern vom ${when}`);
          reply(200, { restored: m.files, id: m.id });
        })().catch((err) => reply(500, { error: String(err) }));
      });
    },
  };
}

// Dev-only save endpoint for the in-game world editor (src/editor/, press E).
// The editor never writes on its own: Ctrl+S / Save POSTs everything it edits
// in one request, and this writes the files you then commit and push:
//
//   src/data/world.json         objects moved / removed / added, colliders
//   src/data/sceneMarkers.json  scene marker positions
//   src/data/assets.meta.json   per-asset kind / scale / label
//
// Each file comes with the fingerprint (src/editor/docHash.ts) of the copy
// the editor loaded. If the file on disk no longer matches it (another tab
// saved, a git pull, a hand edit), nothing is written and the editor gets a
// 409 naming the files, instead of silently overwriting newer work.
//
// Registered via configureServer, so it only exists under `vite dev` — never
// in a build or `vite preview`.
const EDITOR_FILES = {
  world: 'src/data/world.json',
  markers: 'src/data/sceneMarkers.json',
  meta: 'src/data/assets.meta.json',
  // the start screen's own map (/start-editor, src/mapSource.ts)
  startmap: 'src/data/startmap.json',
} as const;
type EditorFile = keyof typeof EDITOR_FILES;

// The new island layout (/1c, src/layout.ts) keeps its world data in src/data/1c/:
// a save with ?layout=1c goes there
const LAYOUT_FILES = new Set(['world', 'sceneMarkers', 'ground', 'elevation'].map((f) => `src/data/${f}.json`));
const layoutFile = (file: string, url: string | undefined) =>
  LAYOUT_FILES.has(file) && new URL(url ?? '', 'http://x').searchParams.get('layout') === '1c' ? file.replace('src/data/', 'src/data/1c/') : file;
const layoutFiles = (file: string) => [file, layoutFile(file, '?layout=1c')].map((f) => path.resolve(__dirname, f));

function worldEditorSavePlugin(): Plugin {
  const files = Object.keys(EDITOR_FILES) as EditorFile[];
  return {
    name: 'world-editor-save',
    // Without this, writing world.json would hot-reload everything that
    // imports it (effectively the whole game, via world.ts) and throw away
    // the editing session. The editor already shows what it saved; the next
    // page load reads the new files.
    handleHotUpdate(ctx) {
      if (files.some((f) => layoutFiles(EDITOR_FILES[f]).includes(ctx.file))) return [];
    },
    configureServer(server) {
      server.middlewares.use('/__dev/save-world', (req, res, next) => {
        if (req.method !== 'POST') return next();
        const relOf = (f: EditorFile) => layoutFile(EDITOR_FILES[f], req.url);
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          (async () => {
            const reply = (status: number, data: unknown) => {
              res.statusCode = status;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
            };
            try {
              const parsed = JSON.parse(body) as {
                docs: Partial<Record<EditorFile, unknown>>;
                base: Partial<Record<EditorFile, string>>;
              };
              for (const key of ['world', 'startmap'] as const) {
                const w = parsed.docs?.[key] as { version?: number; added?: unknown; removed?: unknown } | undefined;
                if (w && (w.version !== 2 || !Array.isArray(w.added) || !Array.isArray(w.removed))) {
                  return reply(400, { error: `${EDITOR_FILES[key]} must be a version 2 document` });
                }
              }
              const conflicts: string[] = [];
              for (const f of files) {
                if (parsed.docs?.[f] === undefined) continue;
                let onDisk: unknown = {};
                try {
                  onDisk = JSON.parse(await readFile(path.resolve(__dirname, relOf(f)), 'utf-8'));
                } catch {
                  // missing file: counts as empty
                }
                if (docHash(onDisk) !== parsed.base?.[f]) conflicts.push(relOf(f));
              }
              if (conflicts.length) return reply(409, { error: 'changed on disk', files: conflicts });
              const hashes: Partial<Record<EditorFile, string>> = {};
              const writes: TrackedWrite[] = [];
              for (const f of files) {
                const doc = parsed.docs?.[f];
                if (doc === undefined) continue;
                writes.push({ rel: relOf(f), data: JSON.stringify(doc, null, 2) + '\n' });
                hashes[f] = docHash(doc);
              }
              if (writes.length) await saveTracked(writes);
              reply(200, { saved: Object.keys(hashes).map((f) => relOf(f as EditorFile)), hashes });
            } catch (err) {
              reply(400, { error: String(err) });
            }
          })();
        });
      });
    },
  };
}

// Dev-only upload for the start screen's title image (the world editor's
// Start screen tab): the PNG in the request body becomes
// public/start-title.png, written at once. Where it's drawn, how big and
// turned, and its version (so browsers fetch the new picture) are part of
// world.json, saved with the world.
function startTitleUploadPlugin(): Plugin {
  const filePath = path.resolve(__dirname, 'public/start-title.png');
  const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const MAX = 12 * 1024 * 1024;
  return {
    name: 'start-title-upload',
    configureServer(server) {
      server.middlewares.use('/__dev/save-title', (req, res, next) => {
        if (req.method !== 'POST') return next();
        const chunks: Buffer[] = [];
        let size = 0;
        const reply = (status: number, data: unknown) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
        };
        req.on('data', (chunk: Buffer) => {
          size += chunk.length;
          if (size <= MAX) chunks.push(chunk);
        });
        req.on('end', () => {
          (async () => {
            const body = Buffer.concat(chunks);
            if (size > MAX) return reply(413, { error: 'the image is over 12 MB' });
            if (body.length < 8 || !body.subarray(0, 8).equals(PNG)) return reply(400, { error: 'not a PNG file' });
            await saveTracked([{ rel: 'public/start-title.png', data: body }]);
            reply(200, { saved: 'public/start-title.png', bytes: body.length });
          })().catch((err) => reply(500, { error: String(err) }));
        });
      });
    },
  };
}

// Dev-only save endpoint for the DEV Intro Editor's "INTRO" tab
// (src/devIntroNarration.ts, part of the "E" editor). Same idea as above:
// POSTs the editor's current { [stageId]: NarrationBeat[] } working copy
// (mirroring introNarrationData.ts's own INTRO_NARRATION shape) straight to
// src/data/introNarrationOverrides.json, which introNarrationData.ts merges
// into INTRO_NARRATION at module load — at BOTH dev-server and production
// build time, so a saved beat is real shipped content, not just a live-
// session preview.
function introNarrationSavePlugin(): Plugin {
  const filePath = path.resolve(__dirname, 'src/data/introNarrationOverrides.json');
  return {
    name: 'intro-narration-save',
    handleHotUpdate(ctx) {
      if (ctx.file === filePath) return [];
    },
    configureServer(server) {
      server.middlewares.use('/__dev/intro-narration', (req, res, next) => {
        if (req.method !== 'POST') return next();
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          (async () => {
            try {
              const parsed = JSON.parse(body);
              if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
                throw new Error('expected Partial<Record<IntroStageId, NarrationBeat[]>>');
              }
              await saveTracked([{ rel: 'src/data/introNarrationOverrides.json', data: JSON.stringify(parsed, null, 2) + '\n' }]);
              res.statusCode = 204;
              res.end();
            } catch (err) {
              res.statusCode = 400;
              res.end(String(err));
            }
          })();
        });
      });
    },
  };
}


// Dev-only: the world editor's Intro tab (src/editor/IntroTab.tsx). Its texts
// go to src/data/introCinematic.json (cinematic/overrides.ts), its stylesheet
// to src/cinematic/cinematic.css, a replaced still to
// public/intro/cinematic/0N-shot.webp (bumping imageVersion in the texts'
// file, so browsers fetch the new picture). All through saveTracked.
function introCinematicEditPlugin(): Plugin {
  const textRel = 'src/data/introCinematic.json';
  const textAbs = path.resolve(__dirname, textRel);
  const readBody = async (req: Connect.IncomingMessage, max: number) => {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req as AsyncIterable<Buffer>) {
      size += chunk.length;
      if (size > max) throw new Error('too large');
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  };
  return {
    name: 'intro-cinematic-edit',
    handleHotUpdate(ctx) {
      if (ctx.file === textAbs) return [];
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.originalUrl ?? req.url ?? '/', 'http://x');
        const route = url.pathname;
        if (req.method !== 'POST' || !['/__dev/save-intro-text', '/__dev/save-intro-css', '/__dev/intro-image'].includes(route)) return next();
        const reply = (status: number, data: unknown) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
        };
        (async () => {
          if (route === '/__dev/save-intro-text') {
            const v = JSON.parse((await readBody(req, 1 << 20)).toString('utf-8')) as Record<string, unknown>;
            if (!v || typeof v !== 'object' || Array.isArray(v)) return reply(400, { error: 'expected an object' });
            // keep the stills' version: it belongs to the pictures, not the texts
            const cur = JSON.parse(await readFile(textAbs, 'utf-8').catch(() => '{}')) as { imageVersion?: number };
            if (cur.imageVersion) v.imageVersion = cur.imageVersion;
            await saveTracked([{ rel: textRel, data: JSON.stringify(v, null, 2) + '\n' }]);
            return reply(200, { saved: textRel });
          }
          if (route === '/__dev/save-intro-css') {
            const css = (await readBody(req, 1 << 20)).toString('utf-8');
            if (!css.trim()) return reply(400, { error: 'empty stylesheet' });
            await saveTracked([{ rel: 'src/cinematic/cinematic.css', data: css }]);
            return reply(200, { saved: 'src/cinematic/cinematic.css' });
          }
          const name = url.searchParams.get('name') ?? '';
          if (!/^0[1-8]-shot\.webp$/.test(name)) return reply(400, { error: 'bad name' });
          const body = await readBody(req, 15 << 20);
          if (body.subarray(0, 4).toString('latin1') !== 'RIFF' || body.subarray(8, 12).toString('latin1') !== 'WEBP') return reply(400, { error: 'not a WebP file' });
          const cur = JSON.parse(await readFile(textAbs, 'utf-8').catch(() => '{}')) as Record<string, unknown>;
          const imageVersion = Date.now();
          await saveTracked([
            { rel: `public/intro/cinematic/${name}`, data: body },
            { rel: textRel, data: JSON.stringify({ ...cur, imageVersion }, null, 2) + '\n' },
          ]);
          reply(200, { saved: `public/intro/cinematic/${name}`, imageVersion });
        })().catch((err) => reply(500, { error: String(err) }));
      });
    },
  };
}

// Dev-only save endpoints for the world editor's Theme and Ground tabs: each
// writes one data file (src/theme.ts / src/ground.ts read them). Not
// hot-reloaded on write, so the editing session stays.
function jsonSavePlugin(name: string, route: string, file: string, valid: (v: unknown) => boolean): Plugin {
  return {
    name,
    handleHotUpdate(ctx) {
      if (layoutFiles(file).includes(ctx.file)) return [];
    },
    configureServer(server) {
      server.middlewares.use(route, (req, res, next) => {
        if (req.method !== 'POST') return next();
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          (async () => {
            try {
              const parsed = JSON.parse(body);
              if (!valid(parsed)) throw new Error(`not a valid ${file}`);
              await saveTracked([{ rel: layoutFile(file, req.url), data: JSON.stringify(parsed, null, 2) + '\n' }]);
              res.statusCode = 204;
              res.end();
            } catch (err) {
              res.statusCode = 400;
              res.end(String(err));
            }
          })();
        });
      });
    },
  };
}
// Dev-only: the start editor's saved layouts (/start-editor, Layouts): each a
// whole start screen — its map (startmap.json) and its ground
// (startground.json) — in src/data/startmaps/<name>.json, so layouts can be
// kept side by side and loaded back. GET lists them, each marked live when
// it is what the start screen uses now (or ?name= reads one),
// POST {name, doc, ground} saves one, POST {name, remove: true} deletes it.
// Not hot-reloaded on write.
// JSON text with sorted keys, so two documents compare by content
function canonJson(v: unknown): string {
  return JSON.stringify(v, (_k, x: unknown) =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : x,
  );
}
function startLayoutsPlugin(): Plugin {
  const dir = path.resolve(__dirname, 'src/data/startmaps');
  const safe = (n: unknown) => typeof n === 'string' && /^[a-z0-9][a-z0-9_-]{0,47}$/.test(n);
  return {
    name: 'start-layouts',
    handleHotUpdate(ctx) {
      if (ctx.file.startsWith(dir + path.sep)) return [];
    },
    configureServer(server) {
      server.middlewares.use('/__dev/start-layouts', (req, res) => {
        const reply = (status: number, data: unknown) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
        };
        (async () => {
          await mkdir(dir, { recursive: true });
          if (req.method === 'GET') {
            const name = new URL(req.url ?? '', 'http://x').searchParams.get('name');
            if (name !== null) {
              if (!safe(name)) return reply(400, { error: 'bad name' });
              return reply(200, JSON.parse(await readFile(path.join(dir, `${name}.json`), 'utf-8')));
            }
            // live: the layout is what the start screen uses now (its map and
            // ground are startmap.json and startground.json)
            const readJson = (f: string) => readFile(f, 'utf-8').then((t) => JSON.parse(t) as unknown, () => null);
            const [liveDoc, liveGround] = await Promise.all([
              readJson(path.resolve(__dirname, 'src/data/startmap.json')),
              readJson(path.resolve(__dirname, 'src/data/startground.json')),
            ]);
            const liveKey = canonJson({ doc: liveDoc, ground: liveGround });
            const files = (await readdir(dir)).filter((f) => f.endsWith('.json'));
            const list = await Promise.all(
              files.map(async (f) => {
                const file = path.join(dir, f);
                const l = (await readJson(file)) as { doc?: unknown; ground?: unknown } | null;
                return {
                  name: f.slice(0, -5),
                  savedAt: (await stat(file)).mtime.toISOString(),
                  live: !!l && canonJson({ doc: l.doc, ground: l.ground }) === liveKey,
                };
              }),
            );
            list.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
            return reply(200, list);
          }
          if (req.method !== 'POST') return reply(405, { error: 'GET or POST' });
          let body = '';
          for await (const chunk of req) body += chunk;
          const p = JSON.parse(body) as { name?: unknown; doc?: { version?: number; added?: unknown }; ground?: { cells?: unknown }; remove?: boolean };
          if (!safe(p.name)) return reply(400, { error: 'name: a–z, 0–9, - and _ only' });
          const file = path.join(dir, `${p.name}.json`);
          if (p.remove) {
            await saveTracked([{ rel: `src/data/startmaps/${p.name}.json`, data: null }]);
            return reply(200, { removed: p.name });
          }
          if (!p.doc || p.doc.version !== 2 || !Array.isArray(p.doc.added) || !p.ground || typeof p.ground.cells !== 'string')
            return reply(400, { error: 'not a start screen layout' });
          await saveTracked([{ rel: `src/data/startmaps/${p.name}.json`, data: JSON.stringify({ doc: p.doc, ground: p.ground }, null, 2) + '\n' }]);
          reply(200, { saved: `src/data/startmaps/${p.name}.json` });
        })().catch((err) => reply(500, { error: String(err) }));
      });
    },
  };
}
const themeSavePlugin = () =>
  jsonSavePlugin('theme-save', '/__dev/save-theme', 'src/data/theme.json', (v) => {
    const d = v as { active?: unknown; presets?: unknown };
    return !!d && typeof d.active === 'string' && typeof d.presets === 'object';
  });
// the interaction outline's look (the world editor's Interact tab, src/interactLook.ts)
const interactSavePlugin = () =>
  jsonSavePlugin('interact-save', '/__dev/save-interact', 'src/data/interactLook.json', (v) => {
    const d = v as { global?: unknown; items?: unknown };
    return !!d && typeof d.global === 'object' && typeof d.items === 'object';
  });
const shipSeatsSavePlugin = () =>
  jsonSavePlugin('ship-seats-save', '/__dev/save-ship-seats', 'src/data/shipSeats.json', (v) => !!v && typeof v === 'object' && !Array.isArray(v));
const seatsSavePlugin = () =>
  jsonSavePlugin('seats-save', '/__dev/save-seats', 'src/data/seats.json', (v) => !!v && typeof v === 'object' && !Array.isArray(v));
// the crafting's models (the world editor's Models tab, src/craftModels.ts)
const craftModelsSavePlugin = () =>
  jsonSavePlugin('craft-models-save', '/__dev/save-craft-models', 'src/data/craftModels.json', (v) => {
    const d = v as { text?: { model?: unknown }; image?: { model?: unknown; quality?: unknown }; prices?: unknown };
    return !!d && typeof d.text?.model === 'string' && typeof d.image?.model === 'string' && ['low', 'medium', 'high'].includes(String(d.image?.quality)) && typeof d.prices === 'object';
  });
// the shore water's numbers (the world editor's Wasser tab, src/shoreWater.ts)
const shoreWaterSavePlugin = () =>
  jsonSavePlugin('shore-water-save', '/__dev/save-shore-water', 'src/data/shoreWater.json', (v) => {
    const d = v as Record<string, unknown>;
    return !!d && typeof d === 'object' && Object.values(d).every((x) => typeof x === 'number' && Number.isFinite(x));
  });
// the start screen's own ground (/start-editor, src/mapSource.ts)
const startGroundSavePlugin = () =>
  jsonSavePlugin('startground-save', '/__dev/save-startground', 'src/data/startground.json', (v) => {
    const d = v as { cells?: unknown; stones?: unknown };
    return !!d && typeof d.cells === 'string' && Array.isArray(d.stones);
  });
// the world editor's Elevation tab: the main island's terraces (elevation.ts)
const elevationSavePlugin = () =>
  jsonSavePlugin('elevation-save', '/__dev/save-elevation', 'src/data/elevation.json', (v) => {
    const d = v as { version?: unknown; w?: unknown; h?: unknown; cells?: unknown };
    return !!d && d.version === 1 && typeof d.w === 'number' && typeof d.h === 'number' && typeof d.cells === 'string';
  });
const groundSavePlugin = () =>
  jsonSavePlugin('ground-save', '/__dev/save-ground', 'src/data/ground.json', (v) => {
    const d = v as { cells?: unknown; stones?: unknown };
    return !!d && typeof d.cells === 'string' && Array.isArray(d.stones);
  });

// The Worker's /api routes under `pnpm dev` and `vite preview`, running the
// real handlers (functions/api/*) against a local SQLite file standing in for
// Cloudflare D1 (.dev-d1.sqlite) and a folder for KV (.dev-kv/; neither committed): crafting feedback, the
// participant ids, personal invite links and their AI budgets, the run log
// and the dashboard's Participants tab. The dashboard password here is
// FEEDBACK_ADMIN_TOKEN from the environment, or "dev". Under `vite preview`
// (a production build) the LLM proxy runs too, with the key from
// LLM_API_KEY / VITE_LLM_API_KEY and LLM_BASE_URL from the environment.
function workerApiDevPlugin(): Plugin {
  type Env = SessionEnv & FeedbackEnv & Record<string, unknown>;
  let env: Env | null = null;
  async function getEnv(): Promise<Env> {
    if (env) return env;
    const { DatabaseSync } = (await import('node:sqlite' as string)) as {
      DatabaseSync: new (file: string) => { exec(sql: string): void; prepare(sql: string): { run(...v: unknown[]): unknown; all(...v: unknown[]): unknown[] } };
    };
    const sqlite = new DatabaseSync(path.resolve(__dirname, '.dev-d1.sqlite'));
    sqlite.exec(await readFile(path.resolve(__dirname, 'worker/feedback.sql'), 'utf-8'));
    // the D1 calls the handlers use: prepare().bind().run()/all()
    const db = {
      prepare(sql: string) {
        let vals: unknown[] = [];
        const st = {
          bind(...v: unknown[]) {
            vals = v.map((x) => (x === undefined ? null : x));
            return st;
          },
          async run() {
            return sqlite.prepare(sql).run(...vals);
          },
          async all<T>() {
            return { results: sqlite.prepare(sql).all(...vals) as T[] };
          },
        };
        return st;
      },
    };
    // the KV calls of the journal's files (functions/api/journalFiles.ts), as files in .dev-kv/
    const dir = path.resolve(__dirname, '.dev-kv');
    const files = {
      async put(key: string, value: ReadableStream | ArrayBuffer) {
        const data = Buffer.from(await new Response(value).arrayBuffer());
        await mkdir(dir, { recursive: true });
        await writeFile(path.join(dir, key), data);
      },
      async get(key: string) {
        const data = await readFile(path.join(dir, key)).catch(() => null);
        return data && new Response(data).body;
      },
      async delete(key: string) {
        await rm(path.join(dir, key), { force: true });
      },
    };
    const e = process.env;
    env = {
      FEEDBACK_DB: db as never,
      JOURNAL_FILES: files,
      FEEDBACK_ADMIN_TOKEN: e.FEEDBACK_ADMIN_TOKEN || 'dev',
      LLM_API_KEY: e.LLM_API_KEY || e.VITE_LLM_API_KEY,
      LLM_BASE_URL: e.LLM_BASE_URL,
      // (dev only: /api/study/translate answers "[DE] …" without a key, for testing)
      STUDY_FAKE_AI: e.STUDY_FAKE_AI,
      LLM_ALLOWED_MODELS: e.LLM_ALLOWED_MODELS,
      LLM_OPEN_DAILY_LIMIT: e.LLM_OPEN_DAILY_LIMIT,
      // the journal's Zotero sources; ZOTERO_FAKE=1: a made-up library (dev only)
      ZOTERO_API_KEY: e.ZOTERO_API_KEY,
      ZOTERO_LIBRARY_TYPE: e.ZOTERO_LIBRARY_TYPE,
      ZOTERO_LIBRARY_ID: e.ZOTERO_LIBRARY_ID,
      ZOTERO_FAKE: e.ZOTERO_FAKE,
    };
    return env;
  }
  const route = (p: string) =>
    p === '/api/feedback' || p === '/api/feedback/tags' || p === '/api/feedback/crafts' || p === '/api/participant' || p === '/api/events' || p === '/api/chat/completions' || p.startsWith('/api/session/') || p.startsWith('/api/admin/') || p.startsWith('/api/study') || p.startsWith('/api/journal');
  const handler: Connect.NextHandleFunction = (req, res, next) => {
    const url = new URL(req.originalUrl ?? req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    if (!route(url.pathname)) return next();
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', async () => {
      try {
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
        const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks);
        const request = new Request(url, { method: req.method, headers, body });
        const e = await getEnv();
        const p = url.pathname;
        let out: Response;
        if (p === '/api/chat/completions') out = (await gateLlm(request, e)) ?? (await onRequestPost({ request, env: e as never }));
        else if (p.startsWith('/api/feedback')) out = await handleFeedback(request, e);
        else if (p === '/api/participant') out = await handleParticipant(request, e);
        else if (p === '/api/events') out = await handleEvents(request, e);
        else if (p.startsWith('/api/session/')) out = await handleSession(request, e);
        else if (p.startsWith('/api/study')) out = await handleStudy(request, e as never);
        else if (p.startsWith('/api/journal')) out = await handleJournal(request, e);
        else out = await handleAdmin(request, e);
        res.statusCode = out.status;
        out.headers.forEach((v, k) => res.setHeader(k, v));
        res.end(Buffer.from(await out.arrayBuffer()));
      } catch (err) {
        res.statusCode = 500;
        res.end(JSON.stringify({ error: String(err) }));
      }
    });
  };
  return {
    name: 'worker-api-dev',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

// which build this is (shown in /feedback's sidebar, to see whether a fix is live):
// the commit Cloudflare builds, else the local checkout's, and the build time
function buildStamp(): string {
  let sha = process.env.WORKERS_CI_COMMIT_SHA || process.env.CF_PAGES_COMMIT_SHA || '';
  if (!sha)
    try {
      sha = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch {
      sha = '';
    }
  return `${sha.slice(0, 7) || 'lokal'} · ${new Date().toISOString()}`;
}

export default defineConfig({
  define: { __STUDY_BUILD__: JSON.stringify(buildStamp()) },
  plugins: [react(), editorHistoryPlugin(), worldEditorSavePlugin(), startTitleUploadPlugin(), introNarrationSavePlugin(), introCinematicEditPlugin(), themeSavePlugin(), interactSavePlugin(), shoreWaterSavePlugin(), craftModelsSavePlugin(), groundSavePlugin(), elevationSavePlugin(), startGroundSavePlugin(), startLayoutsPlugin(), shipSeatsSavePlugin(), seatsSavePlugin(), workerApiDevPlugin()],
  server: {
    // Pinned so a dev server never silently drifts onto a different port
    // (Vite's default is to auto-increment on conflict) — localStorage is
    // origin-scoped, so a tab on :5173 and a later reload landing on :5174
    // would look like data loss when it's actually just a different storage
    // bucket. Failing loudly on a taken port is easier to diagnose than that.
    port: 5173,
    strictPort: true,
    proxy: {
      // Cloudflare's REST API sends no CORS headers (it's built for
      // server/CLI use, not direct browser calls) — the dev server forwards
      // the request server-side instead, so the browser never sees the
      // cross-origin block. See src/imageGen.ts for the matching client code.
      '/cf-ai': {
        target: 'https://api.cloudflare.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/cf-ai/, ''),
      },
    },
  },
});
