import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { playerStateSchema, progressUpdateSchema } from "@/contracts/schemas";
import { parseBackup } from "./backup";
import type { BackupFile, ImportResult, PlayerState, ProgressStore } from "@/contracts";
import { applyUpdate, emptyProgress, restorePrevious, type StoredProgress } from "./progress";

export { toProgressSnapshot } from "./progress";

interface ProgressDatabase extends DBSchema {
  progress: { key: "player"; value: StoredProgress };
}

const invalidBackup = "The backup is corrupted or uses an unsupported format.";

/** `databaseName` lets tests run several isolated "devices"; the app always uses the default. */
export function createProgressStore(databaseName = "leonida-field-guide"): ProgressStore {
  let connection: Promise<IDBPDatabase<ProgressDatabase>> | undefined;
  const listeners = new Set<(state: PlayerState) => void>();
  const now = () => new Date().toISOString();

  function database() {
    connection ??= openDB<ProgressDatabase>(databaseName, 1, {
      upgrade(db) { db.createObjectStore("progress"); },
      blocking(_current, _next, event) {
        (event.target as IDBDatabase).close();
        connection = undefined;
      },
      terminated() { connection = undefined; },
    }).catch((error: unknown) => {
      connection = undefined;
      throw error;
    });
    return connection;
  }

  async function write(
    change: StoredProgress | ((value: StoredProgress) => StoredProgress),
    notify = true,
  ) {
    const db = await database();
    const transaction = db.transaction("progress", "readwrite");
    let updated: StoredProgress;
    try {
      const stored = typeof change === "function" ? await transaction.store.get("player") : undefined;
      if (typeof change === "function") {
        const current = stored ?? { state: emptyProgress(now()), undo: {} };
        updated = change({ state: playerStateSchema.parse(current.state), undo: current.undo });
      } else {
        updated = change;
      }
      if (!stored || notify) {
        playerStateSchema.parse(updated.state);
        await transaction.store.put(updated, "player");
      }
      await transaction.done;
    } catch (error) {
      try { transaction.abort(); } catch { /* The transaction may already be closed. */ }
      await transaction.done.catch(() => undefined);
      throw error;
    }
    if (notify) {
      for (const listener of listeners) {
        try {
          listener(structuredClone(updated.state));
        } catch (error) {
          if (typeof globalThis.reportError === "function") globalThis.reportError(error);
        }
      }
    }
    return updated.state;
  }

  return {
    load: () => write(value => value, false),
    async apply(update, label) {
      const validated = progressUpdateSchema.parse(update);
      return write(value => {
        const event = { id: crypto.randomUUID(), at: now() };
        const { previous, inverse } = applyUpdate(value.state, validated, event);
        value.undo[event.id] = previous;
        value.state.updatedAt = event.at;
        value.state.timeline.push({ ...event, update: validated, inverse, label });
        return value;
      });
    },
    undo() {
      return write(value => {
        const event = [...value.state.timeline].reverse().find(item => !item.undone);
        if (!event) return value;
        const exact = Object.hasOwn(value.undo, event.id) ? value.undo[event.id] : undefined;
        const at = now();
        if (exact) {
          restorePrevious(value.state, exact, event.update);
          delete value.undo[event.id];
        } else {
          for (const inverse of event.inverse) {
            const id = event.update.type === "delete-note" ? event.update.noteId : event.id;
            applyUpdate(value.state, inverse, { id, at });
          }
        }
        event.undone = true;
        value.state.updatedAt = at;
        return value;
      });
    },
    async exportBackup(): Promise<BackupFile> {
      const state = await write(value => value, false);
      return { format: "leonida-field-guide-backup", formatVersion: 1, exportedAt: now(), appVersion: "0.1.0", state };
    },
    async previewImport(file) {
      const backup = parseBackup(file);
      return {
        valid: !!backup, issues: backup ? [] : [invalidBackup],
        summary: { marks: Object.keys(backup?.state.marks ?? {}).length,
          discovered: Object.keys(backup?.state.discovered ?? {}).length,
          notes: backup?.state.notes.length ?? 0, exportedAt: backup?.exportedAt ?? null },
      };
    },
    async importBackup(file, mode): Promise<ImportResult> {
      const backup = parseBackup(file);
      if (!backup) return { ok: false, issues: [invalidBackup] };
      try {
        const state = mode === "replace"
          ? await write({ state: backup.state, undo: {} })
          : await mergeBackup(backup.state);
        return { ok: true, state, issues: [] };
      } catch {
        return { ok: false, issues: ["The backup could not be saved to this device."] };
      }
    },
    reset: () => write({ state: emptyProgress(now()), undo: {} }),
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };

  function mergeBackup(incoming: PlayerState) {
    return write(current => {
      const local = current.state;
      const localNotes = new Set(local.notes.map(note => note.id));
      // When this device last removed a mark or discovery (by record id). An
      // incoming tick only loses to a removal made after it.
      const removedMarks = new Map<string, string>();
      const removedDiscoveries = new Map<string, string>();
      const later = (map: Map<string, string>, id: string, at: string) => {
        if ((map.get(id) ?? "") < at) map.set(id, at);
      };
      let hasLocalTarget = local.cash.target !== null;
      let hasLocalSavings = local.cash.familySavings !== undefined && local.cash.familySavings !== null;
      for (const { update, undone, at } of local.timeline) {
        if (undone) continue;
        if (update.type === "mark-record" && update.mark === null) later(removedMarks, update.recordId, at);
        if (update.type === "mark-records" && update.mark === null) {
          update.recordIds.forEach(id => later(removedMarks, id, at));
        }
        if (update.type === "set-discovered" && !update.discovered) later(removedDiscoveries, update.recordId, at);
        if (update.type === "delete-note") localNotes.add(update.noteId);
        if (update.type === "set-cash-target") hasLocalTarget = true;
        if (update.type === "set-family-savings") hasLocalSavings = true;
      }
      const marks = { ...incoming.marks };
      removedMarks.forEach((at, id) => { if (marks[id] && marks[id].at <= at) delete marks[id]; });
      const discovered = { ...incoming.discovered };
      removedDiscoveries.forEach((at, id) => { if (discovered[id] && discovered[id] <= at) delete discovered[id]; });
      const hasLocalCash = local.cash.amount !== null || local.cash.updatedAt !== null;
      const merged: PlayerState = {
        ...local,
        marks: { ...marks, ...local.marks },
        discovered: { ...discovered, ...local.discovered },
        collectibles: { ...incoming.collectibles, ...local.collectibles },
        cash: {
          amount: hasLocalCash ? local.cash.amount : incoming.cash.amount,
          updatedAt: hasLocalCash ? local.cash.updatedAt : incoming.cash.updatedAt,
          target: hasLocalTarget ? local.cash.target : incoming.cash.target,
          ...((hasLocalSavings ? local.cash.familySavings : incoming.cash.familySavings) === undefined
            ? {}
            : { familySavings: (hasLocalSavings ? local.cash.familySavings : incoming.cash.familySavings) ?? null }),
        },
        notes: [...incoming.notes.filter(note => !localNotes.has(note.id)), ...local.notes],
        updatedAt: now(),
      };
      // Retain local history. Imported inverses describe a different state
      // and cannot safely be replayed against a merged profile.
      return { state: merged, undo: current.undo };
    });
  }
}
