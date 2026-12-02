import "server-only";
import { Redis } from "@upstash/redis";

/**
 * Tiny key-value layer for accounts and sync (owner-approved login + sync).
 * Production: Upstash Redis, connected through Vercel's Storage tab (either the
 * KV_* or UPSTASH_REDIS_* variables). Tests and local dev: an in-memory store
 * when LFG_MEMORY_KV=1. With neither, accounts are simply "not configured".
 */
export interface KV {
  get<T>(key: string): Promise<T | null>;
  /** Read and delete in one step (one-time challenges). */
  take<T>(key: string): Promise<T | null>;
  /** Count up; the counter expires `ttlSeconds` after it was first created. */
  incr(key: string, ttlSeconds: number): Promise<number>;
  set(key: string, value: unknown, opts?: { ex?: number }): Promise<void>;
  del(...keys: string[]): Promise<void>;
  /** Atomic compare-and-set of a revisioned document. */
  putRevision(revKey: string, docKey: string, baseRev: number, doc: string): Promise<{ ok: boolean; rev: number }>;
  /** Members of a set (credential ids per user). */
  sadd(key: string, member: string): Promise<void>;
  srem(key: string, member: string): Promise<void>;
  smembers(key: string): Promise<string[]>;
}

const PUT_REVISION = `
local rev = tonumber(redis.call('GET', KEYS[1]) or '0')
if tonumber(ARGV[1]) ~= rev then return {0, rev} end
redis.call('SET', KEYS[2], ARGV[2])
redis.call('SET', KEYS[1], tostring(rev + 1))
return {1, rev + 1}
`;

function upstash(url: string, token: string): KV {
  const redis = new Redis({ url, token });
  return {
    async get<T>(key: string) {
      return (await redis.get<T>(key)) ?? null;
    },
    async take<T>(key: string) {
      return (await redis.getdel<T>(key)) ?? null;
    },
    async incr(key, ttlSeconds) {
      const n = await redis.incr(key);
      if (n === 1) await redis.expire(key, ttlSeconds);
      return n;
    },
    async set(key, value, opts) {
      if (opts?.ex) await redis.set(key, value, { ex: opts.ex });
      else await redis.set(key, value);
    },
    async del(...keys) {
      if (keys.length) await redis.del(...keys);
    },
    async putRevision(revKey, docKey, baseRev, doc) {
      const [ok, rev] = (await redis.eval(PUT_REVISION, [revKey, docKey], [String(baseRev), doc])) as [number, number];
      return { ok: ok === 1, rev: Number(rev) };
    },
    async sadd(key, member) {
      await redis.sadd(key, member);
    },
    async srem(key, member) {
      await redis.srem(key, member);
    },
    async smembers(key) {
      return (await redis.smembers(key)) as string[];
    },
  };
}

function memory(): KV {
  const data = new Map<string, { value: unknown; expires: number | null }>();
  const live = (key: string) => {
    const hit = data.get(key);
    if (!hit) return undefined;
    if (hit.expires !== null && hit.expires < Date.now()) {
      data.delete(key);
      return undefined;
    }
    return hit;
  };
  const kv: KV = {
    async take<T>(key: string) {
      const value = await kv.get<T>(key);
      data.delete(key);
      return value;
    },
    async incr(key, ttlSeconds) {
      const n = Number(live(key)?.value ?? 0) + 1;
      data.set(key, { value: n, expires: live(key)?.expires ?? Date.now() + ttlSeconds * 1000 });
      return n;
    },
    async get<T>(key: string) {
      const hit = live(key);
      if (!hit) return null;
      // Mirror Upstash: JSON strings come back parsed.
      if (typeof hit.value === "string") {
        try {
          return JSON.parse(hit.value) as T;
        } catch {
          return hit.value as T;
        }
      }
      return structuredClone(hit.value) as T;
    },
    async set(key, value, opts) {
      data.set(key, { value: structuredClone(value), expires: opts?.ex ? Date.now() + opts.ex * 1000 : null });
    },
    async del(...keys) {
      keys.forEach((k) => data.delete(k));
    },
    async putRevision(revKey, docKey, baseRev, doc) {
      const rev = Number(live(revKey)?.value ?? 0);
      if (baseRev !== rev) return { ok: false, rev };
      data.set(docKey, { value: doc, expires: null });
      data.set(revKey, { value: String(rev + 1), expires: null });
      return { ok: true, rev: rev + 1 };
    },
    async sadd(key, member) {
      const set = new Set((live(key)?.value as string[] | undefined) ?? []);
      set.add(member);
      data.set(key, { value: [...set], expires: null });
    },
    async srem(key, member) {
      const set = new Set((live(key)?.value as string[] | undefined) ?? []);
      set.delete(member);
      data.set(key, { value: [...set], expires: null });
    },
    async smembers(key) {
      return [...((live(key)?.value as string[] | undefined) ?? [])];
    },
  };
  return kv;
}

let instance: KV | null | undefined;

/**
 * Finds the Upstash REST credentials whatever prefix Vercel gave them: KV_*,
 * UPSTASH_REDIS_*, or a custom prefix picked in the connect dialog
 * (e.g. STORAGE_KV_REST_API_URL or STORAGE_REST_API_URL).
 */
export function findRedisEnv(env: Record<string, string | undefined> = process.env): { url: string; token: string; prefix: string } | null {
  const preferred = ["UPSTASH_REDIS_REST_", "KV_REST_API_"];
  const urlKeys = Object.keys(env)
    .filter((k) => /(?:^|_)(?:REST_API|REDIS_REST)_URL$/.test(k) && env[k]?.startsWith("https://"))
    .sort((a, b) => {
      const rank = (k: string) => {
        const i = preferred.findIndex((p) => k === `${p}URL`);
        return i === -1 ? preferred.length : i;
      };
      return rank(a) - rank(b) || a.localeCompare(b);
    });
  for (const urlKey of urlKeys) {
    const prefix = urlKey.slice(0, -"URL".length);
    const token = env[`${prefix}TOKEN`];
    if (token) return { url: env[urlKey]!, token, prefix };
  }
  return null;
}

/** Names (never values) of variables that look like a storage connection, for diagnosis. */
export function storageEnvNames(env: Record<string, string | undefined> = process.env): string[] {
  return Object.keys(env)
    .filter((k) => /(?:KV|REDIS|UPSTASH)/.test(k) && !/READ_ONLY/.test(k))
    .sort();
}

/** The configured store, or null when login/sync isn't switched on for this deployment. */
export function getKV(): KV | null {
  if (instance !== undefined) return instance;
  const found = findRedisEnv();
  if (found) instance = upstash(found.url, found.token);
  else if (process.env.LFG_MEMORY_KV === "1") instance = memory();
  else instance = null;
  return instance;
}
