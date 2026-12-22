// Where the journal's uploaded files are kept (functions/api/journal.ts).
//
// With the R2 bucket connected (binding JOURNAL_FILES, docs/Journal-Files.md)
// a new file goes there, streamed, so its size never fills the Worker's
// memory. Files from before that, and every file while no bucket is connected,
// are base64 rows in D1 (journal_files). A file's record says which: r2 = true.
import type { D1Database } from './session';

interface R2Object {
  size: number;
  body: ReadableStream;
  arrayBuffer(): Promise<ArrayBuffer>;
}
export interface R2Bucket {
  put(key: string, value: ReadableStream | ArrayBuffer): Promise<{ size: number } | null>;
  get(key: string): Promise<R2Object | null>;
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
  r2?: true;
}

const MAX_D1 = 8 * 1024 * 1024; // whole in memory, and in the study's database
const MAX_R2 = 100_000_000; // Cloudflare refuses requests over 100 MB (Free and Pro)
const PART = 700_000; // base64 characters per D1 row

export const bucketOf = (env: FilesEnv): R2Bucket | null => (env.JOURNAL_FILES as R2Bucket | undefined) ?? null;
export const maxFile = (env: FilesEnv) => (bucketOf(env) ? MAX_R2 : MAX_D1);
export const sizeLabel = (n: number) => (n === MAX_R2 ? '100 MB' : `${Math.round(n / 1024 / 1024)} MB`);

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

// stores the request's body, returns what the file's record needs to know
export async function saveFile(db: D1Database, env: FilesEnv, id: string, request: Request): Promise<{ size: number; r2?: true }> {
  const bucket = bucketOf(env);
  if (bucket) {
    const done = await bucket.put(id, request.body!);
    if (!done) throw new Error('the file was not stored');
    return { size: done.size, r2: true };
  }
  const bytes = new Uint8Array(await request.arrayBuffer());
  const data = toBase64(bytes);
  for (let i = 0, n = 0; i < data.length; i += PART, n++) await db.prepare('INSERT INTO journal_files (id, part, data) VALUES (?, ?, ?)').bind(id, n, data.slice(i, i + PART)).run();
  return { size: bytes.length };
}

// the file's content, or null when it is gone
export async function readFile(db: D1Database, env: FilesEnv, meta: StoredFile): Promise<ReadableStream | Uint8Array<ArrayBuffer> | null> {
  if (meta.r2) return (await bucketOf(env)?.get(meta.id))?.body ?? null;
  const { results } = await db.prepare('SELECT data FROM journal_files WHERE id = ? ORDER BY part').bind(meta.id).all<{ data: string }>();
  if (!results.length) return null;
  return Uint8Array.from(atob(results.map((r) => r.data).join('')), (c) => c.charCodeAt(0));
}

export async function removeFile(db: D1Database, env: FilesEnv, id: string, r2: boolean): Promise<void> {
  if (!r2) {
    await db.prepare('DELETE FROM journal_files WHERE id = ?').bind(id).run();
    return;
  }
  const bucket = bucketOf(env);
  if (!bucket) throw new Error('the file storage is not connected');
  await bucket.delete(id);
}
