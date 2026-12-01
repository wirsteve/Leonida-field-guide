import "server-only";
import { createHash, randomBytes } from "node:crypto";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import { connection } from "next/server";
import { parseBackup } from "@/persistence/backup";
import { getKV, storageEnvNames, type KV } from "./kv";

/**
 * Passkey login and progress sync (owner request). No passwords, no third-party
 * sign-in: a passkey (Face ID / Touch ID / a phone) proves who you are, and an
 * httpOnly session cookie keeps you signed in. Progress is stored as the same
 * backup document the app already exports, with a revision for safe merges.
 */
const SESSION_COOKIE = "lfg_session";
const CHALLENGE_COOKIE = "lfg_challenge";
const SESSION_DAYS = 180;
/** Synced progress is a few KB in practice; this is generous headroom (UTF-8 bytes). */
const MAX_BACKUP_BYTES = 512 * 1024;
/** A personal companion: a handful of accounts is plenty, and it keeps the free database safe. */
const MAX_ACCOUNTS = Number(process.env.LFG_MAX_ACCOUNTS ?? 25);
/** Passkey ceremonies per network address per 10 minutes. */
const CEREMONY_LIMIT = 30;

const headers = { "Cache-Control": "no-store" };
const id = (bytes = 32) => randomBytes(bytes).toString("base64url");

interface Credential {
  userId: string;
  publicKey: string;
  counter: number;
  transports?: string[];
}

interface Challenge {
  kind: "register" | "login";
  challenge: string;
  userId?: string;
}

function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { ...headers, ...extraHeaders } });
}

function cookieValue(request: Request, name: string): string | null {
  const raw = request.headers.get("cookie") ?? "";
  for (const part of raw.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq) === name) {
      try {
        return decodeURIComponent(part.slice(eq + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

const first = (value: string | null) => value?.split(",")[0]?.trim() || null;

/** Who we are to the browser: the site's host is the passkey's relying party. */
function site(request: Request) {
  const url = new URL(request.url);
  const host = first(request.headers.get("x-forwarded-host")) ?? first(request.headers.get("host")) ?? url.host;
  const proto = first(request.headers.get("x-forwarded-proto")) ?? url.protocol.replace(":", "");
  const hostname = host.split(":")[0];
  return { rpID: hostname, origin: `${proto}://${host}`, secure: proto === "https" };
}

function clientAddress(request: Request): string {
  return first(request.headers.get("x-real-ip")) ?? first(request.headers.get("x-forwarded-for")) ?? "local";
}

function cookie(name: string, value: string, maxAge: number, secure: boolean): string {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

/** State-changing requests must come from this site (CSRF guard on top of SameSite). */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin === null || origin === site(request).origin;
}

async function readBody<T>(request: Request): Promise<T | null> {
  try {
    const text = await request.text();
    if (Buffer.byteLength(text) > MAX_BACKUP_BYTES + 4096) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

/** The signed-in user, if the session is live and the account still exists. */
async function sessionUser(kv: KV, request: Request): Promise<string | null> {
  const token = cookieValue(request, SESSION_COOKIE);
  if (!token || token.length > 100) return null;
  const userId = (await kv.get<{ userId: string }>(`session:${token}`))?.userId ?? null;
  if (!userId) return null;
  if (!(await kv.get(`user:${userId}`))) {
    await kv.del(`session:${token}`);
    return null;
  }
  return userId;
}

async function startSession(kv: KV, request: Request, userId: string, body: unknown): Promise<Response> {
  const token = id();
  await kv.set(`session:${token}`, { userId }, { ex: SESSION_DAYS * 86400 });
  await kv.sadd(`user:${userId}:sessions`, token);
  const { secure } = site(request);
  const res = json(body);
  res.headers.append("Set-Cookie", cookie(SESSION_COOKIE, token, SESSION_DAYS * 86400, secure));
  res.headers.append("Set-Cookie", cookie(CHALLENGE_COOKIE, "", 0, secure));
  return res;
}

async function rateLimited(kv: KV, request: Request): Promise<boolean> {
  const n = await kv.incr(`rate:ceremony:${clientAddress(request)}`, 600);
  return n > CEREMONY_LIMIT;
}

/** The one-time challenge for this browser's ceremony, consumed on read. */
async function takeChallenge(kv: KV, request: Request, kind: Challenge["kind"]): Promise<Challenge | null> {
  const challengeId = cookieValue(request, CHALLENGE_COOKIE);
  if (!challengeId || challengeId.length > 64) return null;
  const pending = await kv.take<Challenge>(`challenge:${challengeId}`);
  return pending?.kind === kind ? pending : null;
}

function guarded(handler: (kv: KV, request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    await connection();
    const kv = getKV();
    if (!kv) return json({ error: "not-configured" }, 503);
    if (request.method !== "GET" && !sameOrigin(request)) return json({ error: "forbidden" }, 403);
    try {
      return await handler(kv, request);
    } catch {
      return json({ error: "internal" }, 500);
    }
  };
}

/** GET /api/auth/me */
export async function meGet(request: Request): Promise<Response> {
  // Never prerender: whether accounts are configured, and who's signed in, is per request.
  await connection();
  const kv = getKV();
  // Variable names only (never values), so the owner can see why sync is off.
  if (!kv) return json({ configured: false, signedIn: false, storageVariables: storageEnvNames() });
  try {
    const userId = await sessionUser(kv, request);
    // A short one-way fingerprint so a device can tell when a different account signs in.
    const account = userId ? createHash("sha256").update(`lfg:${userId}`).digest("base64url").slice(0, 12) : null;
    return json({ configured: true, signedIn: Boolean(userId), account });
  } catch {
    return json({ configured: true, signedIn: false, account: null, unavailable: true });
  }
}

/** POST /api/auth/register/options: a new account, or another passkey for the signed-in one. */
export const registerOptionsPost = guarded(async (kv, request) => {
  if (await rateLimited(kv, request)) return json({ error: "slow-down" }, 429);
  const { rpID, secure } = site(request);
  const existing = await sessionUser(kv, request);
  if (!existing && Number((await kv.get<number>("accounts:count")) ?? 0) >= MAX_ACCOUNTS) return json({ error: "closed" }, 403);
  const userId = existing ?? id(16);
  const options = await generateRegistrationOptions({
    rpName: "Leonida Field Guide",
    rpID,
    userName: "Leonida player",
    userDisplayName: "Leonida player",
    userID: new Uint8Array(Buffer.from(userId, "base64url")),
    attestationType: "none",
    authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
    excludeCredentials: existing ? (await kv.smembers(`user:${existing}:creds`)).map((c) => ({ id: c })) : [],
  });
  const challengeId = id(16);
  const pending: Challenge = { kind: "register", challenge: options.challenge, userId };
  await kv.set(`challenge:${challengeId}`, pending, { ex: 300 });
  const res = json(options);
  res.headers.append("Set-Cookie", cookie(CHALLENGE_COOKIE, challengeId, 300, secure));
  return res;
});

/** POST /api/auth/register/verify */
export const registerVerifyPost = guarded(async (kv, request) => {
  const { rpID, origin } = site(request);
  const pending = await takeChallenge(kv, request, "register");
  const response = await readBody<RegistrationResponseJSON>(request);
  if (!pending?.userId || !response) return json({ error: "expired" }, 400);
  const userId = pending.userId;
  const result = await verifyRegistrationResponse({
    response,
    expectedChallenge: pending.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: false,
  }).catch(() => null);
  if (!result?.verified) return json({ error: "not-verified" }, 400);
  const isNew = !(await kv.get(`user:${userId}`));
  if (isNew) {
    // Counts accounts ever created (a year-long window), so the cap can't be dodged by deleting.
    if ((await kv.incr("accounts:count", 365 * 86400)) > MAX_ACCOUNTS) return json({ error: "closed" }, 403);
    await kv.set(`user:${userId}`, { createdAt: new Date().toISOString() });
  }
  const { credential } = result.registrationInfo;
  const stored: Credential = {
    userId,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
    transports: credential.transports,
  };
  await kv.set(`cred:${credential.id}`, stored);
  await kv.sadd(`user:${userId}:creds`, credential.id);
  return startSession(kv, request, userId, { signedIn: true });
});

/** POST /api/auth/login/options: any passkey saved for this site (no username needed). */
export const loginOptionsPost = guarded(async (kv, request) => {
  if (await rateLimited(kv, request)) return json({ error: "slow-down" }, 429);
  const { rpID, secure } = site(request);
  const options = await generateAuthenticationOptions({ rpID, userVerification: "preferred" });
  const challengeId = id(16);
  const pending: Challenge = { kind: "login", challenge: options.challenge };
  await kv.set(`challenge:${challengeId}`, pending, { ex: 300 });
  const res = json(options);
  res.headers.append("Set-Cookie", cookie(CHALLENGE_COOKIE, challengeId, 300, secure));
  return res;
});

/** POST /api/auth/login/verify */
export const loginVerifyPost = guarded(async (kv, request) => {
  const { rpID, origin } = site(request);
  const pending = await takeChallenge(kv, request, "login");
  const response = await readBody<AuthenticationResponseJSON>(request);
  if (!pending || !response || typeof response.id !== "string" || response.id.length > 1024) return json({ error: "expired" }, 400);
  const stored = await kv.get<Credential>(`cred:${response.id}`);
  if (!stored || !(await kv.get(`user:${stored.userId}`))) return json({ error: "unknown-passkey" }, 400);
  const result = await verifyAuthenticationResponse({
    response,
    expectedChallenge: pending.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential: { id: response.id, publicKey: new Uint8Array(Buffer.from(stored.publicKey, "base64url")), counter: stored.counter, transports: stored.transports },
    requireUserVerification: false,
  }).catch(() => null);
  if (!result?.verified) return json({ error: "not-verified" }, 400);
  await kv.set(`cred:${response.id}`, { ...stored, counter: result.authenticationInfo.newCounter });
  return startSession(kv, request, stored.userId, { signedIn: true });
});

/** POST /api/auth/logout */
export const logoutPost = guarded(async (kv, request) => {
  const token = cookieValue(request, SESSION_COOKIE);
  if (token && token.length <= 100) {
    const userId = (await kv.get<{ userId: string }>(`session:${token}`))?.userId;
    await kv.del(`session:${token}`);
    if (userId) await kv.srem(`user:${userId}:sessions`, token);
  }
  const res = json({ signedIn: false });
  res.headers.append("Set-Cookie", cookie(SESSION_COOKIE, "", 0, site(request).secure));
  return res;
});

/** DELETE /api/auth/account: removes the account, its passkeys, every session and the synced progress. */
export const accountDelete = guarded(async (kv, request) => {
  const userId = await sessionUser(kv, request);
  if (!userId) return json({ error: "signed-out" }, 401);
  const creds = await kv.smembers(`user:${userId}:creds`);
  const sessions = await kv.smembers(`user:${userId}:sessions`);
  const token = cookieValue(request, SESSION_COOKIE);
  const sessionKeys = [...new Set([...sessions, ...(token ? [token] : [])])].map((t) => `session:${t}`);
  await kv.del(
    ...creds.map((c) => `cred:${c}`),
    ...sessionKeys,
    `user:${userId}:creds`,
    `user:${userId}:sessions`,
    `user:${userId}`,
    `progress:${userId}:rev`,
    `progress:${userId}:doc`,
  );
  const res = json({ deleted: true });
  res.headers.append("Set-Cookie", cookie(SESSION_COOKIE, "", 0, site(request).secure));
  return res;
});

/** GET /api/sync: the latest synced progress for the signed-in player. */
export const syncGet = guarded(async (kv, request) => {
  const userId = await sessionUser(kv, request);
  if (!userId) return json({ error: "signed-out" }, 401);
  const rev = Number((await kv.get<string | number>(`progress:${userId}:rev`)) ?? 0);
  const backup = rev > 0 ? await kv.get(`progress:${userId}:doc`) : null;
  return json({ rev, backup });
});

/** PUT /api/sync { baseRev, backup }: saves progress if nothing newer landed first (else 409). */
export const syncPut = guarded(async (kv, request) => {
  const userId = await sessionUser(kv, request);
  if (!userId) return json({ error: "signed-out" }, 401);
  const body = await readBody<{ baseRev: number; backup: unknown }>(request);
  if (!body || !Number.isInteger(body.baseRev) || body.baseRev < 0) return json({ error: "invalid-request" }, 400);
  // The same check the app runs on import, so a bad push can't break other devices.
  const backup = parseBackup(body.backup);
  if (!backup) return json({ error: "invalid-backup" }, 400);
  const doc = JSON.stringify(backup);
  if (Buffer.byteLength(doc) > MAX_BACKUP_BYTES) return json({ error: "too-large" }, 413);
  const result = await kv.putRevision(`progress:${userId}:rev`, `progress:${userId}:doc`, body.baseRev, doc);
  return result.ok ? json({ rev: result.rev }) : json({ error: "conflict", rev: result.rev }, 409);
});
