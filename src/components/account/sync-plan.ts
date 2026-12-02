/** What this device knows about its last sync. Stored in localStorage (a view of sync, not progress). */
export interface SyncMeta {
  account?: string;
  rev: number;
  dirty: boolean;
  lastSyncedAt?: string;
  /** Counts local changes, so a sync can tell whether one landed while it ran. */
  changes?: number;
}

/** Record a local change (the app calls this on every progress edit). */
export function withLocalChange(meta: SyncMeta): SyncMeta {
  return { ...meta, dirty: true, changes: (meta.changes ?? 0) + 1 };
}

export type PullPlan = "nothing" | "push" | "replace" | "merge-then-push";

/**
 * Decide what to do with the server's copy.
 * - Nobody else changed anything: push our changes if we have some.
 * - Someone else did and we have no unsynced changes: take theirs exactly
 *   (so un-ticks and edits carry over).
 * - Both changed, or this device's progress predates this account: merge the
 *   two (nothing ticked is lost), then push the result.
 */
export function planPull(meta: SyncMeta, remote: { rev: number; hasBackup: boolean }, account: string): PullPlan {
  if (!remote.hasBackup) return "push";
  const sameAccount = meta.account === account;
  if (!sameAccount) return "merge-then-push";
  if (remote.rev > meta.rev) return meta.dirty ? "merge-then-push" : "replace";
  if (remote.rev < meta.rev) return "push";
  return meta.dirty ? "push" : "nothing";
}

/** Older undo history isn't needed on other devices; keep synced documents small. */
export const SYNCED_TIMELINE = 200;
