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
import { backupFileSchema } from "@/contracts/schemas";
import { getKV, type KV } from "./kv";

/**
 * Passkey login and progress sync (owner request). No passwords, no third-party
 * sign-in: a passkey (Face ID / Touch ID / a phone) proves who you are, and an
 * httpOnly session cookie keeps you signed in. Progress is stored as the same
 * backup document the app already exports, with a revision for safe merges.
 */
const SESSION_COOKIE = "lfg_session";
const CHALLENGE_COOKIE = "lfg_challenge";
const SESSION_DAYS = 180;
const MAX_BACKUP_BYTES = 900 * 1024;

const headers = { "Cache-Control": "no-store" };
const id = (bytes = 32) => randomBytes(bytes).toString("base64url");

interface Credential {
  userId: string;
  publicKey: string;
  counter: number;
  transports?: string[];
}

function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { ...headers, ...extraHeaders } });
}

function cookieValue(request: Request, name: string): string | null {
  const raw = request.headers.get("cookie") ?? "";
  for (const part of raw.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq) === name) return decodeURIComponent(part.slice(eq + 1));
  }
  return null;
}

/** Who we are to the browser: the site's host is the passkey's relying party. */
function site(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  const hostname = host.split(":")[0];
  return { rpID: hostname, origin: `${proto}://${host}`, secure: proto === "https" };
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
    if (text.length > MAX_BACKUP_BYTES + 4096) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

async function sessionUser(kv: KV, request: Request): Promise<string | null> {
  const token = cookieValue(request, SESSION_COOKIE);
  if (!token || token.length > 100) return null;
  return (await kv.get<{ userId: string }>(`session:${token}`))?.userId ?? null;
}

async function startSession(kv: KV, request: Request, userId: string, body: unknown): Promise<Response> {
  const token = id();
  await kv.set(`session:${token}`, { userId }, { ex: SESSION_DAYS * 86400 });
  const { secure } = site(request);
  const res = json(body);
  res.headers.append("Set-Cookie", cookie(SESSION_COOKIE, token, SESSION_DAYS * 86400, secure));
  res.headers.append("Set-Cookie", cookie(CHALLENGE_COOKIE, "", 0, secure));
  return res;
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
  if (!kv) return json({ configured: false, signedIn: false });
  const userId = await sessionUser(kv, request);
  // A short one-way fingerprint so a device can tell when a different account signs in.
  const account = userId ? createHash("sha256").update(`lfg:${userId}`).digest("base64url").slice(0, 12) : null;
  return json({ configured: true, signedIn: Boolean(userId), account });
}

/** POST /api/auth/register/options: a new account, or another passkey for the signed-in one. */
export const registerOptionsPost = guarded(async (kv, request) => {
  const { rpID, secure } = site(request);
  const existing = await sessionUser(kv, request);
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
  await kv.set(`challenge:${challengeId}`, { challenge: options.challenge, userId }, { ex: 300 });
  const res = json(options);
  res.headers.append("Set-Cookie", cookie(CHALLENGE_COOKIE, challengeId, 300, secure));
  return res;
});

/** POST /api/auth/register/verify */
export const registerVerifyPost = guarded(async (kv, request) => {
  const { rpID, origin } = site(request);
  const challengeId = cookieValue(request, CHALLENGE_COOKIE);
  const pending = challengeId ? await kv.get<{ challenge: string; userId: string }>(`challenge:${challengeId}`) : null;
  const response = await readBody<RegistrationResponseJSON>(request);
  if (!pending || !response) return json({ error: "expired" }, 400);
  await kv.del(`challenge:${challengeId}`);
  const result = await verifyRegistrationResponse({
    response,
    expectedChallenge: pending.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: false,
  }).catch(() => null);
  if (!result?.verified) return json({ error: "not-verified" }, 400);
  const { credential } = result.registrationInfo;
  const stored: Credential = {
    userId: pending.userId,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
    transports: credential.transports,
  };
  await kv.set(`cred:${credential.id}`, stored);
  await kv.sadd(`user:${pending.userId}:creds`, credential.id);
  if (!(await kv.get(`user:${pending.userId}`))) await kv.set(`user:${pending.userId}`, { createdAt: new Date().toISOString() });
  return startSession(kv, request, pending.userId, { signedIn: true });
});

/** POST /api/auth/login/options: any passkey saved for this site (no username needed). */
export const loginOptionsPost = guarded(async (kv, request) => {
  const { rpID, secure } = site(request);
  const options = await generateAuthenticationOptions({ rpID, userVerification: "preferred" });
  const challengeId = id(16);
  await kv.set(`challenge:${challengeId}`, { challenge: options.challenge }, { ex: 300 });
  const res = json(options);
  res.headers.append("Set-Cookie", cookie(CHALLENGE_COOKIE, challengeId, 300, secure));
  return res;
});

/** POST /api/auth/login/verify */
export const loginVerifyPost = guarded(async (kv, request) => {
  const { rpID, origin } = site(request);
  const challengeId = cookieValue(request, CHALLENGE_COOKIE);
  const pending = challengeId ? await kv.get<{ challenge: string }>(`challenge:${challengeId}`) : null;
  const response = await readBody<AuthenticationResponseJSON>(request);
  if (!pending || !response || typeof response.id !== "string") return json({ error: "expired" }, 400);
  await kv.del(`challenge:${challengeId}`);
  const stored = await kv.get<Credential>(`cred:${response.id}`);
  if (!stored) return json({ error: "unknown-passkey" }, 400);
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
  if (token) await kv.del(`session:${token}`);
  const res = json({ signedIn: false });
  res.headers.append("Set-Cookie", cookie(SESSION_COOKIE, "", 0, site(request).secure));
  return res;
});

/** DELETE /api/auth/account: removes the account, its passkeys records and synced progress. */
export const accountDelete = guarded(async (kv, request) => {
  const userId = await sessionUser(kv, request);
  if (!userId) return json({ error: "signed-out" }, 401);
  const creds = await kv.smembers(`user:${userId}:creds`);
  const token = cookieValue(request, SESSION_COOKIE);
  await kv.del(...creds.map((c) => `cred:${c}`), `user:${userId}:creds`, `user:${userId}`, `progress:${userId}:rev`, `progress:${userId}:doc`, ...(token ? [`session:${token}`] : []));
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
  const parsed = backupFileSchema.safeParse(body.backup);
  if (!parsed.success) return json({ error: "invalid-backup" }, 400);
  const doc = JSON.stringify(parsed.data);
  if (doc.length > MAX_BACKUP_BYTES) return json({ error: "too-large" }, 413);
  const result = await kv.putRevision(`progress:${userId}:rev`, `progress:${userId}:doc`, body.baseRev, doc);
  return result.ok ? json({ rev: result.rev }) : json({ error: "conflict", rev: result.rev }, 409);
});
