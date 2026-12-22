// Where the journal's uploaded files are kept (functions/api/journal.ts).
//
// With the KV namespace connected (binding JOURNAL_FILES, docs/Journal-Files.md)
// a new file goes there, streamed, so its size never fills the Worker's
// memory. Files from before that, and every file while none is connected, are
// base64 rows in D1 (journal_files). A file's record says which: kv = true.
import type { D1Database } from './session';

export interface KVNamespace {
  put(key: string, value: ReadableStream | ArrayBuffer): Promise<void>;
  get(key: string, type: 'stream'): Promise<ReadableStream | null>;
  delete(key: string): Promise<void>;
}
export interface FilesEnv {
  JOURNAL_FILES?: unknown;
}
export interface StoredFile {
  id: string;
  name: string;
  type: string;
  size: number;
  created: number;
  kv?: true;
}

const MAX_D1 = 8 * 1024 * 1024; // whole in memory, and in the study's database
const MAX_KV = 25 * 1024 * 1024; // the largest value KV takes
const PART = 700_000; // base64 characters per D1 row

const kvOf = (env: FilesEnv): KVNamespace | null => (env.JOURNAL_FILES as KVNamespace | undefined) ?? null;
export const maxFile = (env: FilesEnv) => (kvOf(env) ? MAX_KV : MAX_D1);
export const sizeLabel = (n: number) => `${Math.round(n / 1024 / 1024)} MB`;

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

// stores the request's body (length bytes, its Content-Length), returns what
// the file's record needs to know
export async function saveFile(db: D1Database, env: FilesEnv, id: string, request: Request, length: number): Promise<{ size: number; kv?: true }> {
  const kv = kvOf(env);
  if (kv) {
    await kv.put(id, request.body!);
    return { size: length, kv: true };
  }
  const bytes = new Uint8Array(await request.arrayBuffer());
  const data = toBase64(bytes);
  for (let i = 0, n = 0; i < data.length; i += PART, n++) await db.prepare('INSERT INTO journal_files (id, part, data) VALUES (?, ?, ?)').bind(id, n, data.slice(i, i + PART)).run();
  return { size: bytes.length };
}

// the file's content, or null when it is gone
export async function readFile(db: D1Database, env: FilesEnv, meta: StoredFile): Promise<ReadableStream | Uint8Array<ArrayBuffer> | null> {
  if (meta.kv) return (await kvOf(env)?.get(meta.id, 'stream')) ?? null;
  const { results } = await db.prepare('SELECT data FROM journal_files WHERE id = ? ORDER BY part').bind(meta.id).all<{ data: string }>();
  if (!results.length) return null;
  return Uint8Array.from(atob(results.map((r) => r.data).join('')), (c) => c.charCodeAt(0));
}

export async function removeFile(db: D1Database, env: FilesEnv, id: string, inKv: boolean): Promise<void> {
  if (!inKv) {
    await db.prepare('DELETE FROM journal_files WHERE id = ?').bind(id).run();
    return;
  }
  const kv = kvOf(env);
  if (!kv) throw new Error('the file storage is not connected');
  await kv.delete(id);
}
