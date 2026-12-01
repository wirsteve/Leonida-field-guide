import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { createProgressStore, toProgressSnapshot } from "@/persistence";
import { createSyncEngine, SyncError } from "@/components/account/sync-engine";
import { planPull, withLocalChange, type SyncMeta } from "@/components/account/sync-plan";

/** A tiny stand-in for /api/sync with revision checks, shared by "devices". */
function fakeServer() {
  let rev = 0;
  let doc: unknown = null;
  return {
    async fetchJson<T>(path: string, init?: { method?: string; body?: string }) {
      if (path !== "/api/sync") throw new Error(path);
      if (!init?.method) return { status: 200, body: { rev, backup: doc } as T };
      const { baseRev, backup } = JSON.parse(init.body!);
      if (baseRev !== rev) return { status: 409, body: { rev } as T };
      rev += 1;
      doc = JSON.parse(JSON.stringify(backup));
      return { status: 200, body: { rev } as T };
    },
    bump(next: unknown) {
      rev += 1;
      doc = next;
    },
  };
}

function device(server: ReturnType<typeof fakeServer>, name: string) {
  const store = createProgressStore(`sync-test-${name}`);
  let meta: SyncMeta = { rev: 0, dirty: false };
  const engine = createSyncEngine({
    store,
    fetchJson: (p, i) => server.fetchJson(p, i),
    readMeta: () => meta,
    writeMeta: (m) => {
      meta = m;
    },
    now: () => "2026-12-01T00:00:00Z",
  });
  const change = async (id: string, mark: "complete" | null) => {
    await store.apply({ type: "mark-record", recordId: id, mark, via: "journal" }, id);
    meta = withLocalChange(meta);
  };
  return { store, engine, change, meta: () => meta, completed: async () => toProgressSnapshot(await store.load()).completed.sort() };
}

describe("sync plan", () => {
  it("decides between nothing, push, replace and merge", () => {
    expect(planPull({ rev: 0, dirty: false }, { rev: 0, hasBackup: false }, "a")).toBe("push");
    expect(planPull({ account: "a", rev: 3, dirty: false }, { rev: 3, hasBackup: true }, "a")).toBe("nothing");
    expect(planPull({ account: "a", rev: 3, dirty: true }, { rev: 3, hasBackup: true }, "a")).toBe("push");
    expect(planPull({ account: "a", rev: 3, dirty: false }, { rev: 5, hasBackup: true }, "a")).toBe("replace");
    expect(planPull({ account: "a", rev: 3, dirty: true }, { rev: 5, hasBackup: true }, "a")).toBe("merge-then-push");
    // First sign-in with existing local progress, or a different account: merge, never overwrite.
    expect(planPull({ rev: 0, dirty: false }, { rev: 5, hasBackup: true }, "a")).toBe("merge-then-push");
  });
});

describe("sync engine (two devices, one account)", () => {
  it("carries ticks and un-ticks from one device to the other", async () => {
    const server = fakeServer();
    const phone = device(server, "phone");
    const web = device(server, "web");
    await phone.change("m-1", "complete");
    await phone.change("m-2", "complete");
    await phone.engine.pull("acct");
    await web.engine.pull("acct");
    expect(await web.completed()).toEqual(["m-1", "m-2"]);
    // Un-tick on the web: the phone picks it up exactly (replace, since the phone has no changes).
    await web.change("m-2", null);
    await web.engine.pull("acct");
    await phone.engine.pull("acct");
    expect(await phone.completed()).toEqual(["m-1"]);
  });

  it("merges when both devices changed before syncing (nothing ticked is lost)", async () => {
    const server = fakeServer();
    const phone = device(server, "phone2");
    const web = device(server, "web2");
    await phone.engine.pull("acct");
    await web.engine.pull("acct");
    await phone.change("m-a", "complete");
    await web.change("m-b", "complete");
    await phone.engine.pull("acct");
    await web.engine.pull("acct");
    await phone.engine.pull("acct");
    expect(await web.completed()).toEqual(["m-a", "m-b"]);
    expect(await phone.completed()).toEqual(["m-a", "m-b"]);
    expect(phone.meta().dirty).toBe(false);
  });

  it("a push that loses the race pulls, merges and retries", async () => {
    const server = fakeServer();
    const phone = device(server, "phone3");
    await phone.engine.pull("acct");
    // Another device saves in between.
    const other = device(server, "other3");
    await other.change("m-x", "complete");
    await other.engine.pull("acct");
    await phone.change("m-y", "complete");
    // The phone still believes rev is the old one: its push gets 409, then it merges and retries.
    await phone.engine.pull("acct");
    expect(await phone.completed()).toEqual(["m-x", "m-y"]);
  });

  it("a tick made while a push is in flight stays unsynced (and syncs next time)", async () => {
    const server = fakeServer();
    const phone = device(server, "phone4");
    const web = device(server, "web4");
    await phone.change("m-1", "complete");
    // Tick something the moment the push reaches the server.
    const original = server.fetchJson.bind(server);
    server.fetchJson = async (path, init) => {
      if (init?.method === "PUT") {
        server.fetchJson = original;
        await phone.change("m-late", "complete");
      }
      return original(path, init);
    };
    await phone.engine.pull("acct");
    expect(phone.meta().dirty).toBe(true);
    // Another device saves; the phone must merge (not replace) and keep the late tick.
    await web.change("m-web", "complete");
    await web.engine.pull("acct");
    await phone.engine.pull("acct");
    expect(await phone.completed()).toEqual(["m-1", "m-late", "m-web"]);
    await web.engine.pull("acct");
    expect(await web.completed()).toEqual(["m-1", "m-late", "m-web"]);
  });

  it("an un-tick only beats a tick the other device made earlier", async () => {
    const server = fakeServer();
    const phone = device(server, "phone5");
    await phone.change("m-old", "complete");
    await phone.change("m-old", null);
    // Later, another device (a fresh account copy) ticks the same mission.
    server.bump({
      ...(await phone.store.exportBackup()),
      state: {
        ...(await phone.store.exportBackup()).state,
        timeline: [],
        marks: { "m-old": { mark: "complete", at: "2999-01-01T00:00:00.000Z", via: "journal" } },
      },
    });
    await phone.engine.pull("acct");
    expect(await phone.completed()).toEqual(["m-old"]);
  });

  it("reports a signed-out device with status 401", async () => {
    const engine = createSyncEngine({
      store: createProgressStore("sync-test-401"),
      fetchJson: async <T,>() => ({ status: 401, body: { error: "signed-out" } as T }),
      readMeta: () => ({ rev: 0, dirty: false }),
      writeMeta: () => undefined,
      now: () => "2026-12-01T00:00:00Z",
    });
    await expect(engine.pull("acct")).rejects.toBeInstanceOf(SyncError);
    await expect(engine.pull("acct")).rejects.toMatchObject({ status: 401 });
  });
});
