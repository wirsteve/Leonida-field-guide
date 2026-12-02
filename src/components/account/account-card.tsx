"use client";

import { useState } from "react";
import { Cloud, CloudOff, Fingerprint, KeyRound, LogOut, RefreshCw, Trash2 } from "lucide-react";
import { cx } from "@/components/ui/cx";
import { useAccount } from "./sync-provider";

function ago(iso: string | null): string {
  if (!iso) return "not yet";
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 45) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString();
}

const STATUS = {
  idle: "Ready",
  syncing: "Syncing…",
  synced: "Synced",
  offline: "Offline. It'll sync when you're back online.",
  error: "Couldn't sync. It'll try again.",
} as const;

/** Sign in with a passkey to keep progress in step between your phone and the web. */
export function AccountCard() {
  const a = useAccount();
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (a.configured === null) return null;

  return (
    <section aria-label="Account and sync" className="rounded-[var(--radius-card)] border border-rule-strong bg-panel p-4">
      <p className="eyebrow flex items-center gap-1.5 text-sea">
        {a.signedIn ? <Cloud size={14} aria-hidden /> : <CloudOff size={14} aria-hidden />} Account &amp; sync
      </p>

      {!a.configured && (
        <>
          <p className="mt-2 text-[0.9rem] leading-relaxed text-ivory-2">
            Sync isn&apos;t switched on for this site yet. Your progress is saved on this device; use Backup below to move it.
          </p>
          <details className="mt-2 text-[0.8125rem] leading-relaxed text-ivory-3">
            <summary className="tap min-h-11 cursor-pointer py-2 text-ivory-2">How to switch it on (site owner, about 2 minutes)</summary>
            <ol className="mt-1 list-decimal space-y-1 pl-5">
              <li>In Vercel, open this project, then Storage.</li>
              <li>Create Database, choose Upstash for Redis (Free plan).</li>
              <li>Connect it to this project for all environments.</li>
              <li>Deployments, then Redeploy the latest one.</li>
            </ol>
            <p className="mt-2">
              {a.storageVariables.length
                ? `The site can see ${a.storageVariables.join(", ")}, but not the Upstash REST URL and token. Reconnect and pick Upstash for Redis.`
                : "No database is connected to this deployment yet (or it needs a redeploy)."}
            </p>
          </details>
        </>
      )}

      {a.configured && !a.signedIn && (
        <>
          <p className="mt-2 text-[0.95rem] leading-relaxed text-ivory">
            Sign in to keep your progress in step between your phone and the web. No password: you use Face ID, Touch ID or your phone.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void a.signIn()}
              className="tap inline-flex min-h-11 items-center gap-1.5 rounded-full bg-sea px-4 text-[0.9rem] font-medium text-ink hover:bg-sea-deep"
            >
              <Fingerprint size={16} aria-hidden /> Sign in
            </button>
            <button
              type="button"
              onClick={() => void a.createAccount()}
              className="tap inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ivory/8 px-4 text-[0.9rem] text-ivory hover:bg-ivory/12"
            >
              <KeyRound size={16} aria-hidden /> Create account
            </button>
          </div>
          <p className="mt-2 text-[0.75rem] leading-snug text-ivory-3">
            New here? Create an account on your phone first. On a computer, choose Sign in and use the passkey from your phone (it may show a QR code to scan).
          </p>
        </>
      )}

      {a.configured && a.signedIn && (
        <>
          <p className={cx("mt-2 text-[0.95rem]", a.status === "error" ? "text-coral" : "text-ivory")}>
            {STATUS[a.status]}
            {a.status !== "syncing" && a.lastSyncedAt && <span className="text-ivory-3"> · last synced {ago(a.lastSyncedAt)}</span>}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void a.syncNow()}
              disabled={a.status === "syncing"}
              className="tap inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ivory/8 px-4 text-[0.875rem] text-ivory hover:bg-ivory/12 disabled:opacity-60"
            >
              <RefreshCw size={15} aria-hidden className={a.status === "syncing" ? "animate-spin" : undefined} /> Sync now
            </button>
            <button
              type="button"
              onClick={() => void a.addPasskey()}
              className="tap inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ivory/8 px-4 text-[0.875rem] text-ivory hover:bg-ivory/12"
            >
              <KeyRound size={15} aria-hidden /> Add a passkey on this device
            </button>
            <button
              type="button"
              onClick={() => void a.signOut()}
              className="tap inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ivory/8 px-4 text-[0.875rem] text-ivory hover:bg-ivory/12"
            >
              <LogOut size={15} aria-hidden /> Sign out
            </button>
          </div>
          {!confirmDelete ? (
            <button type="button" onClick={() => setConfirmDelete(true)} className="tap mt-1 inline-flex min-h-11 items-center gap-1.5 text-[0.8125rem] text-ivory-3">
              <Trash2 size={14} aria-hidden /> Delete account and synced progress
            </button>
          ) : (
            <div className="mt-2 rounded-xl bg-coral/10 p-3">
              <p className="text-[0.875rem] text-ivory">This removes your account and the copy of your progress on the server. Progress on this device stays.</p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await a.deleteAccount();
                    setConfirmDelete(false);
                  }}
                  className="tap inline-flex min-h-11 items-center rounded-full bg-coral px-4 text-[0.875rem] font-medium text-ink"
                >
                  Delete
                </button>
                <button type="button" onClick={() => setConfirmDelete(false)} className="tap inline-flex min-h-11 items-center rounded-full bg-ivory/8 px-4 text-[0.875rem] text-ivory">
                  Keep it
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {a.message && <p className="mt-2 text-[0.8125rem] text-gold" role="status">{a.message}</p>}
    </section>
  );
}
