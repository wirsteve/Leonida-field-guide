import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { findRedisEnv, storageEnvNames } = await import("@/server/account/kv");

describe("finding the sync database credentials", () => {
  it("reads Vercel's default KV_* names", () => {
    expect(findRedisEnv({ KV_REST_API_URL: "https://a.upstash.io", KV_REST_API_TOKEN: "t", KV_REST_API_READ_ONLY_TOKEN: "r" })).toEqual({
      url: "https://a.upstash.io",
      token: "t",
      prefix: "KV_REST_API_",
    });
  });

  it("reads UPSTASH_REDIS_* names and prefers them", () => {
    const found = findRedisEnv({
      KV_REST_API_URL: "https://a.upstash.io",
      KV_REST_API_TOKEN: "t1",
      UPSTASH_REDIS_REST_URL: "https://b.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "t2",
    });
    expect(found?.url).toBe("https://b.upstash.io");
  });

  it("reads a custom prefix chosen in the connect dialog", () => {
    expect(findRedisEnv({ STORAGE_KV_REST_API_URL: "https://c.upstash.io", STORAGE_KV_REST_API_TOKEN: "t" })?.token).toBe("t");
    expect(findRedisEnv({ STORAGE_REST_API_URL: "https://d.upstash.io", STORAGE_REST_API_TOKEN: "t" })?.url).toBe("https://d.upstash.io");
  });

  it("ignores half-set or non-REST variables", () => {
    expect(findRedisEnv({ KV_REST_API_URL: "https://a.upstash.io" })).toBeNull();
    expect(findRedisEnv({ REDIS_URL: "rediss://x", KV_URL: "rediss://x" })).toBeNull();
    expect(findRedisEnv({})).toBeNull();
  });

  it("lists storage variable names without read-only tokens", () => {
    expect(storageEnvNames({ KV_URL: "x", KV_REST_API_READ_ONLY_TOKEN: "y", PATH: "z", REDIS_URL: "w" })).toEqual(["KV_URL", "REDIS_URL"]);
  });
});
