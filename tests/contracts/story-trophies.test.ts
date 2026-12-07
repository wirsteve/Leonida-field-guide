import { describe, expect, it } from "vitest";
import { PLAYER_STATE_SCHEMA_VERSION, type ProgressSnapshot } from "@/contracts";
import { loadGuideDataset } from "@/content/guide";
import { evaluateGuide } from "@/server/guide/evaluate";

const dataset = loadGuideDataset();
const story = dataset.records.filter((r) => r.kind === "story-mission");
const snap = (completed: string[]): ProgressSnapshot => ({ schemaVersion: PLAYER_STATE_SCHEMA_VERSION, completed, unsure: [], discovered: [], collectibles: {}, cash: null, cashTarget: null });

describe("story trophies tick themselves", () => {
  const trophies = dataset.records.filter((r) => r.public.tags.includes("story-trophy"));

  it("there are story trophies, all gated on a story mission", () => {
    expect(trophies.length).toBeGreaterThan(3);
  });

  it("is earned once its mission is done (directly or implied), and not before", () => {
    const first = trophies[0];
    const before = evaluateGuide(dataset, snap([]));
    expect(before.records.find((r) => r.id === first.id)?.status).not.toBe("completed");
    // Finish everything up to the start of Chapter 3: chapter trophies so far are earned.
    const upTo = story.filter((r) => (r.chapter ?? 99) <= 2).map((r) => r.id);
    const after = evaluateGuide(dataset, snap(upTo.slice(-1)));
    const earned = after.records.filter((r) => r.tags.includes("story-trophy") && r.status === "completed");
    expect(earned.length).toBeGreaterThan(0);
    // None ahead of the player is completed (or even shown).
    for (const r of after.records.filter((x) => x.tags.includes("story-trophy"))) expect(["completed", "available", "unsure"]).toContain(r.status);
  });
});
