import { describe, expect, it } from "vitest";
import { PLAYER_STATE_SCHEMA_VERSION, type ProgressSnapshot, type PublicGuideRecord } from "@/contracts";
import { loadGuideDataset } from "@/content/guide";
import { evaluateGuide } from "@/server/guide/evaluate";
import { adviseMoney } from "@/engine/money-advice";

const earner = (id: string, min: number, minutes?: number): PublicGuideRecord =>
  ({
    id, status: "available",
    money: { payout: { min, max: min }, repeatability: "one-time", risk: "low", efficiency: 5, ...(minutes ? { timeMinutes: { min: minutes, max: minutes } } : {}) },
  }) as unknown as PublicGuideRecord;

describe("money ranking", () => {
  it("doesn't sink a big payout with no time estimate below a small timed one", () => {
    const advice = adviseMoney([earner("small-timed", 1400, 10), earner("big-untimed", 20000)], { cash: null, cashTarget: null });
    expect(advice.bestMethodId).toBe("big-untimed");
  });

  it("ranks an earlier chapter's earners after the current chapter's", () => {
    const advice = adviseMoney([earner("old", 50000), earner("new", 2000)], { cash: null, cashTarget: null }, new Set(["old"]));
    expect(advice.methodIds).toEqual(["new", "old"]);
  });

  it("stops recommending an earlier chapter's earner once the story moves on", () => {
    const dataset = loadGuideDataset();
    const story = dataset.records.filter((r) => r.kind === "story-mission").sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0)).map((r) => r.id);
    const snapshot: ProgressSnapshot = {
      schemaVersion: PLAYER_STATE_SCHEMA_VERSION, completed: story.slice(0, story.indexOf("story-316") + 1),
      unsure: [], discovered: [], collectibles: {}, cash: 54943, cashTarget: 100000,
    };
    const e = evaluateGuide(dataset, snapshot);
    const best = dataset.records.find((r) => r.id === e.money.bestMethodId)!;
    expect(best.id).not.toBe("act-moses-requests");
    expect(Math.floor((best.sequence ?? 300) / 100)).toBeGreaterThanOrEqual(3);
  });
});
