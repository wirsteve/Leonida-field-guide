import type { BackupFile, ImportMode, ImportResult } from "@/contracts";
import { planPull, SYNCED_TIMELINE, type SyncMeta } from "./sync-plan";

/** A sync request the server refused; `status` 401 means this device is signed out. */
export class SyncError extends Error {
  constructor(readonly status: number, what: string) {
    super(`sync ${what} failed (${status})`);
  }
}

export interface SyncDeps {
  store: { exportBackup(): Promise<BackupFile>; importBackup(file: unknown, mode: ImportMode): Promise<ImportResult> };
  fetchJson<T>(path: string, init?: { method?: string; body?: string }): Promise<{ status: number; body: T | null }>;
  readMeta(): SyncMeta;
  writeMeta(meta: SyncMeta): void;
  now(): string;
}

/**
 * The sync round-trip, independent of React: pull the server copy, decide
 * (planPull), then replace, merge or push. A push that loses a race (409)
 * pulls, merges and retries (twice at most).
 */
export function createSyncEngine(deps: SyncDeps) {
  const changesNow = () => deps.readMeta().changes ?? 0;
  /** In step with the server at `rev`, unless a local change landed after `since`. */
  const synced = (account: string, rev: number, since: number) => {
    const changes = changesNow();
    const meta: SyncMeta = { account, rev, dirty: changes !== since, lastSyncedAt: deps.now(), changes };
    deps.writeMeta(meta);
    return meta;
  };

  async function push(baseRev: number, account: string, attempt: number): Promise<SyncMeta> {
    const since = changesNow();
    const backup = await deps.store.exportBackup();
    backup.state = { ...backup.state, timeline: backup.state.timeline.slice(-SYNCED_TIMELINE) };
    const res = await deps.fetchJson<{ rev: number }>("/api/sync", { method: "PUT", body: JSON.stringify({ baseRev, backup }) });
    if (res.status === 200 && res.body) return synced(account, res.body.rev, since);
    if (res.status === 409 && attempt < 2) {
      deps.writeMeta({ ...deps.readMeta(), dirty: true });
      return pull(account, attempt + 1);
    }
    throw new SyncError(res.status, "push");
  }

  async function pull(account: string, attempt = 0): Promise<SyncMeta> {
    const since = changesNow();
    const res = await deps.fetchJson<{ rev: number; backup: BackupFile | null }>("/api/sync");
    if (res.status !== 200 || !res.body) throw new SyncError(res.status, "pull");
    const { rev, backup } = res.body;
    const meta = deps.readMeta();
    let plan = planPull(meta, { rev, hasBackup: Boolean(backup) }, account);
    // A change made while we were fetching must not be overwritten: merge it instead.
    if (plan === "replace" && changesNow() !== since) plan = "merge-then-push";
    if (plan === "replace") {
      if (!(await deps.store.importBackup(backup, "replace")).ok) throw new Error("sync replace failed");
      return synced(account, rev, since);
    }
    if (plan === "merge-then-push") {
      if (!(await deps.store.importBackup(backup, "merge")).ok) throw new Error("sync merge failed");
      return push(rev, account, attempt);
    }
    if (plan === "push") return push(rev, account, attempt);
    const next = { ...meta, account, lastSyncedAt: deps.now() };
    deps.writeMeta(next);
    return next;
  }

  return { pull };
}
