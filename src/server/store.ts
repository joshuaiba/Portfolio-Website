/**
 * Small key-value store for owner state (sessions, Spotify tokens, content
 * drafts). Two drivers with the same semantics:
 *  - Upstash / Vercel KV over its REST API in production;
 *  - a JSON file in .data/ for local development and tests.
 * `cas` gives serialized, versioned updates for content edits.
 */

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { ConfigError, serverEnv } from './env.ts';

export interface Versioned<T> {
  version: number;
  updatedAt: string;
  value: T;
}

export type CasResult<T> = { ok: true; record: Versioned<T> } | { ok: false; current: Versioned<T> | null };

export interface Store {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, opts?: { ttlSeconds?: number }): Promise<void>;
  del(...keys: string[]): Promise<void>;
  /** Atomically read and delete (single-use values such as OAuth state). */
  take<T>(key: string): Promise<T | null>;
  /** Increment a counter, starting its TTL on first use. */
  incr(key: string, ttlSeconds: number): Promise<number>;
  /** Write only if the stored version equals `expected` (0 = must not exist). */
  cas<T>(key: string, expected: number, value: T): Promise<CasResult<T>>;
}

// --------------------------------------------------------------------------
// File driver

interface Entry {
  v: unknown;
  exp: number | null;
}

export class FileStore implements Store {
  private queue: Promise<unknown> = Promise.resolve();
  private path: string;
  constructor(path: string) {
    this.path = path;
  }

  /** Every operation runs alone, so read-modify-write is serialized. */
  private run<T>(fn: (data: Record<string, Entry>) => T | Promise<T>, write = false): Promise<T> {
    const next = this.queue.then(async () => {
      const data = await this.load();
      const out = await fn(data);
      if (write) await this.save(data);
      return out;
    });
    this.queue = next.catch(() => undefined);
    return next;
  }

  private async load(): Promise<Record<string, Entry>> {
    try {
      const data = JSON.parse(await readFile(this.path, 'utf8')) as Record<string, Entry>;
      const now = Date.now();
      for (const [k, e] of Object.entries(data)) if (e.exp && e.exp <= now) delete data[k];
      return data;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return {};
      throw e;
    }
  }

  private async save(data: Record<string, Entry>) {
    await mkdir(dirname(this.path), { recursive: true });
    const tmp = `${this.path}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(data));
    await rename(tmp, this.path);
  }

  get<T>(key: string) {
    return this.run((d) => (key in d ? (structuredClone(d[key].v) as T) : null));
  }
  set(key: string, value: unknown, opts: { ttlSeconds?: number } = {}) {
    return this.run((d) => {
      d[key] = { v: structuredClone(value), exp: opts.ttlSeconds ? Date.now() + opts.ttlSeconds * 1000 : null };
    }, true);
  }
  del(...keys: string[]) {
    return this.run((d) => keys.forEach((k) => delete d[k]), true);
  }
  take<T>(key: string) {
    return this.run((d) => {
      const v = key in d ? (d[key].v as T) : null;
      delete d[key];
      return v;
    }, true);
  }
  incr(key: string, ttlSeconds: number) {
    return this.run((d) => {
      const n = ((d[key]?.v as number) ?? 0) + 1;
      d[key] = { v: n, exp: d[key]?.exp ?? Date.now() + ttlSeconds * 1000 };
      return n;
    }, true);
  }
  cas<T>(key: string, expected: number, value: T) {
    return this.run((d): CasResult<T> => {
      const current = (d[key]?.v as Versioned<T> | undefined) ?? null;
      if ((current?.version ?? 0) !== expected) return { ok: false, current };
      const record: Versioned<T> = { version: expected + 1, updatedAt: new Date().toISOString(), value };
      d[key] = { v: record, exp: null };
      return { ok: true, record: structuredClone(record) };
    }, true);
  }
}

// --------------------------------------------------------------------------
// Upstash / Vercel KV REST driver

const CAS_SCRIPT = `
local cur = redis.call('GET', KEYS[1])
local version = 0
if cur then version = cjson.decode(cur).version end
if version ~= tonumber(ARGV[1]) then return {0, cur or ''} end
redis.call('SET', KEYS[1], ARGV[2])
return {1, ARGV[2]}
`;

export class RestStore implements Store {
  private url: string;
  private token: string;
  private request: typeof fetch;
  constructor(url: string, token: string, request: typeof fetch = fetch) {
    this.url = url;
    this.token = token;
    this.request = request;
  }

  private async cmd<T = unknown>(...args: (string | number)[]): Promise<T> {
    const res = await this.request(this.url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args.map(String)),
      signal: AbortSignal.timeout(10000),
    });
    const body = (await res.json().catch(() => ({}))) as { result?: T; error?: string };
    if (!res.ok || body.error) throw new Error(`Storage request failed: ${body.error ?? res.status}`);
    return body.result as T;
  }

  async get<T>(key: string) {
    const raw = await this.cmd<string | null>('GET', key);
    return raw === null ? null : (JSON.parse(raw) as T);
  }
  async set(key: string, value: unknown, opts: { ttlSeconds?: number } = {}) {
    if (opts.ttlSeconds) await this.cmd('SET', key, JSON.stringify(value), 'EX', opts.ttlSeconds);
    else await this.cmd('SET', key, JSON.stringify(value));
  }
  async del(...keys: string[]) {
    if (keys.length) await this.cmd('DEL', ...keys);
  }
  async take<T>(key: string) {
    const raw = await this.cmd<string | null>('GETDEL', key);
    return raw === null ? null : (JSON.parse(raw) as T);
  }
  async incr(key: string, ttlSeconds: number) {
    const n = await this.cmd<number>('INCR', key);
    if (n === 1) await this.cmd('EXPIRE', key, ttlSeconds);
    return n;
  }
  async cas<T>(key: string, expected: number, value: T): Promise<CasResult<T>> {
    const record: Versioned<T> = { version: expected + 1, updatedAt: new Date().toISOString(), value };
    const [ok, raw] = await this.cmd<[number, string]>('EVAL', CAS_SCRIPT, 1, key, expected, JSON.stringify(record));
    if (ok === 1) return { ok: true, record };
    return { ok: false, current: raw ? (JSON.parse(raw) as Versioned<T>) : null };
  }
}

// --------------------------------------------------------------------------

let cached: Store | null = null;

export function getStore(): Store {
  if (cached) return cached;
  const env = serverEnv();
  if (env.kvUrl && env.kvToken) cached = new RestStore(env.kvUrl, env.kvToken);
  else if (env.production) throw new ConfigError('Storage is not configured (KV_REST_API_URL / KV_REST_API_TOKEN). See docs/OWNER-SETUP.md.');
  else cached = new FileStore(process.env.BOARD_DATA_FILE ?? '.data/store.json');
  return cached;
}

/** For tests. */
export function setStore(store: Store | null) {
  cached = store;
}
