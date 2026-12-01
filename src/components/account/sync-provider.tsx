"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { LOCAL_CHANGE, useGuide } from "@/components/guide/guide-provider";
import { createSyncEngine } from "./sync-engine";
import type { SyncMeta } from "./sync-plan";

const META_KEY = "lfg:sync:v1";

type SyncStatus = "idle" | "syncing" | "synced" | "offline" | "error";

interface AccountValue {
  /** null until we've asked the server. */
  configured: boolean | null;
  signedIn: boolean;
  status: SyncStatus;
  lastSyncedAt: string | null;
  message: string | null;
  createAccount: () => Promise<void>;
  signIn: () => Promise<void>;
  addPasskey: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  syncNow: () => Promise<void>;
}

const AccountContext = createContext<AccountValue | null>(null);

function readMeta(): SyncMeta {
  try {
    const raw = window.localStorage.getItem(META_KEY);
    const stored = raw ? (JSON.parse(raw) as Partial<SyncMeta>) : {};
    return { rev: stored.rev ?? 0, dirty: stored.dirty ?? false, account: stored.account, lastSyncedAt: stored.lastSyncedAt };
  } catch {
    return { rev: 0, dirty: false };
  }
}

function writeMeta(meta: SyncMeta) {
  try {
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // Storage blocked: sync still works for this session.
  }
}

async function api<T>(path: string, init?: RequestInit): Promise<{ status: number; body: T | null }> {
  const res = await fetch(path, {
    cache: "no-store",
    credentials: "same-origin",
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  let body: T | null = null;
  try {
    body = (await res.json()) as T;
  } catch {
    body = null;
  }
  return { status: res.status, body };
}

/**
 * Login and sync. Progress lives on the device as always. When signed in, each
 * change is pushed (debounced), and the server copy is pulled when the app opens
 * or comes back to the foreground. Conflicts merge instead of overwriting.
 */
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const { store } = useGuide();
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [status, setStatus] = useState<SyncStatus>("idle");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const busy = useRef(false);
  const timer = useRef<number | null>(null);
  const accountRef = useRef<string | null>(null);

  const engine = useMemo(
    () => createSyncEngine({ store, fetchJson: api, readMeta, writeMeta, now: () => new Date().toISOString() }),
    [store],
  );

  const syncNow = useCallback(async () => {
    const acct = accountRef.current;
    if (!acct || busy.current) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setStatus("offline");
      return;
    }
    busy.current = true;
    setStatus("syncing");
    try {
      const meta = await engine.pull(acct);
      setLastSyncedAt(meta.lastSyncedAt ?? null);
      setStatus("synced");
    } catch {
      setStatus(navigator.onLine ? "error" : "offline");
    } finally {
      busy.current = false;
    }
  }, [engine]);

  // Who am I? Then sync once.
  const checkSession = useCallback(async () => {
    try {
      const res = await api<{ configured: boolean; signedIn: boolean; account: string | null }>("/api/auth/me");
      setConfigured(Boolean(res.body?.configured));
      setAccount(res.body?.signedIn ? res.body.account : null);
      accountRef.current = res.body?.signedIn ? res.body.account : null;
      setLastSyncedAt(readMeta().lastSyncedAt ?? null);
      if (res.body?.signedIn) await syncNow();
    } catch {
      setConfigured((c) => c ?? false);
    }
  }, [syncNow]);

  useEffect(() => {
    const t = window.setTimeout(() => void checkSession(), 0);
    return () => window.clearTimeout(t);
  }, [checkSession]);

  // Local changes: mark dirty and push shortly after (batched).
  useEffect(() => {
    const onChange = () => {
      writeMeta({ ...readMeta(), dirty: true });
      if (!accountRef.current) return;
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void syncNow(), 1500);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void syncNow();
    };
    const onOnline = () => void syncNow();
    window.addEventListener(LOCAL_CHANGE, onChange);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener(LOCAL_CHANGE, onChange);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [syncNow]);

  const passkey = useCallback(
    async (kind: "register" | "login") => {
      setMessage(null);
      try {
        const options = await api<Record<string, unknown>>(`/api/auth/${kind}/options`, { method: "POST", body: "{}" });
        if (options.status === 503) {
          setMessage("Sync isn't switched on for this site yet.");
          return;
        }
        if (options.status !== 200 || !options.body) throw new Error("options");
        const response =
          kind === "register"
            ? await startRegistration({ optionsJSON: options.body as unknown as Parameters<typeof startRegistration>[0]["optionsJSON"] })
            : await startAuthentication({ optionsJSON: options.body as unknown as Parameters<typeof startAuthentication>[0]["optionsJSON"] });
        const verified = await api(`/api/auth/${kind}/verify`, { method: "POST", body: JSON.stringify(response) });
        if (verified.status !== 200) {
          setMessage(kind === "login" ? "That passkey isn't recognised here. Create an account first." : "Couldn't save the passkey. Try again.");
          return;
        }
        await checkSession();
      } catch (e) {
        const name = (e as { name?: string }).name;
        setMessage(name === "NotAllowedError" || name === "AbortError" ? "Cancelled." : "Something went wrong with the passkey. Try again.");
      }
    },
    [checkSession],
  );

  const signOut = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST", body: "{}" });
    writeMeta({ rev: 0, dirty: false });
    setAccount(null);
    accountRef.current = null;
    setStatus("idle");
    setLastSyncedAt(null);
  }, []);

  const deleteAccount = useCallback(async () => {
    const res = await api("/api/auth/account", { method: "DELETE" });
    if (res.status === 200) {
      writeMeta({ rev: 0, dirty: false });
      setAccount(null);
      accountRef.current = null;
      setStatus("idle");
      setLastSyncedAt(null);
      setMessage("Account and synced progress deleted. Your progress on this device is untouched.");
    }
  }, []);

  const value = useMemo<AccountValue>(
    () => ({
      configured,
      signedIn: Boolean(account),
      status,
      lastSyncedAt,
      message,
      createAccount: () => passkey("register"),
      signIn: () => passkey("login"),
      addPasskey: () => passkey("register"),
      signOut,
      deleteAccount,
      syncNow,
    }),
    [configured, account, status, lastSyncedAt, message, passkey, signOut, deleteAccount, syncNow],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountValue {
  const value = useContext(AccountContext);
  if (!value) throw new Error("useAccount must be used inside AccountProvider");
  return value;
}
