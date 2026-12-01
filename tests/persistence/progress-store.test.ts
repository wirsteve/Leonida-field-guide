import "fake-indexeddb/auto";
import { openDB } from "idb";
import { beforeEach, describe, expect, it } from "vitest";
import { createProgressStore, toProgressSnapshot } from "@/persistence";

const store = createProgressStore();

beforeEach(async () => {
  await store.reset();
});

describe("local progress store (synthetic progress)", () => {
  it("persists concurrent writes from separate connections and reflects them after reload", async () => {
    const other = createProgressStore();
    await Promise.all([
      store.apply({ type: "mark-record", recordId: "synthetic-a", mark: "complete", via: "journal" }, "A"),
      other.apply({ type: "mark-record", recordId: "synthetic-b", mark: "unsure", via: "journal" }, "B"),
    ]);
    const state = await createProgressStore().load();
    expect(toProgressSnapshot(state)).toMatchObject({ completed: ["synthetic-a"], unsure: ["synthetic-b"] });
    expect(state.timeline).toHaveLength(2);
  });

  it("reverses note deletion and restores the original identity and timestamps", async () => {
    const added = await store.apply({ type: "add-note", body: "Synthetic note" }, "Add note");
    const note = added.notes[0];
    await store.apply({ type: "delete-note", noteId: note.id }, "Delete note");
    const restored = await createProgressStore().undo();
    expect(restored.notes).toEqual([note]);
    expect(restored.timeline.at(-1)?.undone).toBe(true);
    expect((await store.undo()).notes).toEqual([]);
  });

  it("round-trips replacement backups, previews without writing, and rejects invalid data", async () => {
    const state = await store.apply({ type: "set-cash", amount: 500 }, "Cash");
    const backup = await store.exportBackup();
    await store.reset();
    const raw = JSON.stringify(backup);
    expect(await store.previewImport(raw)).toMatchObject({ valid: true, summary: { marks: 0 } });
    expect((await store.load()).cash.amount).toBeNull();
    expect(await store.importBackup({ ...backup, formatVersion: 2 }, "replace")).toMatchObject({ ok: false });
    expect(await store.importBackup("{", "replace")).toMatchObject({ ok: false });
    expect((await store.load()).cash.amount).toBeNull();
    expect(await store.importBackup(raw, "replace")).toMatchObject({ ok: true, state });
    expect(await store.load()).toEqual(state);
  });

  it("restores a validated replacement backup even when local storage is corrupted", async () => {
    const state = await store.apply({ type: "set-cash", amount: 500 }, "Cash");
    const backup = await store.exportBackup();
    const database = await openDB("leonida-field-guide");
    try {
      await database.put("progress", { state: { schemaVersion: 1, cash: "corrupted" }, undo: {} }, "player");
      await expect(store.load()).rejects.toThrow();
      expect(await store.importBackup(backup, "merge")).toMatchObject({ ok: false });
      expect(await store.importBackup(backup, "replace")).toMatchObject({ ok: true });
      expect(await store.load()).toEqual(state);
    } finally {
      database.close();
    }
  });

  it("merges missing progress without replacing locally recorded values", async () => {
    await store.apply({ type: "mark-records", recordIds: ["synthetic-a", "synthetic-b"], mark: "complete", via: "journal" }, "Old");
    const backup = await store.exportBackup();
    await store.reset();
    await store.apply({ type: "mark-record", recordId: "synthetic-a", mark: "unsure", via: "journal" }, "Correction");
    expect(await store.importBackup(backup, "merge")).toMatchObject({ ok: true });
    expect(toProgressSnapshot(await store.load())).toMatchObject({ completed: ["synthetic-b"], unsure: ["synthetic-a"] });
  });

  it("does not resurrect explicitly cleared progress from an older backup", async () => {
    const id = "synthetic-cleared";
    await store.apply({ type: "mark-record", recordId: id, mark: "complete", via: "journal" }, "Complete");
    await store.apply({ type: "set-discovered", recordId: id, discovered: true }, "Discover");
    await store.apply({ type: "set-cash", amount: 100 }, "Cash");
    await store.apply({ type: "set-cash-target", target: 200 }, "Target");
    const state = await store.apply({ type: "add-note", body: "Synthetic note" }, "Note");
    const backup = await store.exportBackup();
    await store.apply({ type: "mark-record", recordId: id, mark: null, via: "journal" }, "Clear");
    await store.apply({ type: "set-discovered", recordId: id, discovered: false }, "Forget");
    await store.apply({ type: "set-cash", amount: null }, "Clear cash");
    await store.apply({ type: "set-cash-target", target: null }, "Clear target");
    await store.apply({ type: "delete-note", noteId: state.notes[0].id }, "Delete note");

    const result = await store.importBackup(backup, "merge");
    expect(result).toMatchObject({ ok: true, state: {
      marks: {}, discovered: {}, cash: { amount: null, target: null }, notes: [],
    } });
    expect(result.state?.marks).not.toHaveProperty(id);
    expect(result.state?.discovered).not.toHaveProperty(id);
  });

  it("undoing a local cash update preserves a target added by merge", async () => {
    await store.apply({ type: "set-cash-target", target: 200 }, "Target");
    const backup = await store.exportBackup();
    await store.reset();
    await store.apply({ type: "set-cash", amount: 100 }, "Cash");
    expect(await store.importBackup(backup, "merge")).toMatchObject({ ok: true });
    expect((await store.undo()).cash).toEqual({ amount: null, updatedAt: null, target: 200 });
  });

  it("records Family Savings separately from cash, undoes it, and keeps it out of the server snapshot", async () => {
    await store.apply({ type: "set-cash", amount: 900 }, "Cash");
    const saved = await store.apply({ type: "set-family-savings", amount: 12000 }, "Family Savings");
    expect(saved.cash).toMatchObject({ amount: 900, familySavings: 12000 });
    expect(toProgressSnapshot(saved)).not.toHaveProperty("familySavings");
    const updated = await store.apply({ type: "set-family-savings", amount: 15000 }, "Family Savings");
    expect(updated.cash.familySavings).toBe(15000);
    const undone = await store.undo();
    expect(undone.cash).toMatchObject({ amount: 900, familySavings: 12000 });
    // A backup round-trip keeps it.
    const backup = await store.exportBackup();
    await store.reset();
    await store.importBackup(backup, "replace");
    expect((await store.load()).cash.familySavings).toBe(12000);
  });

  it("publishes state after a commit and reports failed writes as rejections", async () => {
    const changes: number[] = [];
    const unsubscribe = store.subscribe(state => changes.push(state.timeline.length));
    await store.apply({ type: "set-cash-target", target: 10 }, "Target");
    await expect(store.apply({ type: "delete-note", noteId: "does-not-exist" }, "Delete")).rejects.toThrow();
    unsubscribe();
    expect(changes).toEqual([1]);
    expect((await store.load()).cash.target).toBe(10);
  });
});
