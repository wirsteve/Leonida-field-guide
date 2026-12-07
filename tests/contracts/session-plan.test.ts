import { describe, expect, it } from "vitest";
import { PLAYER_STATE_SCHEMA_VERSION, type PlayerState, type ProgressSnapshot } from "@/contracts";
import { loadGuideDataset } from "@/content/guide";
import { evaluateGuide } from "@/server/guide/evaluate";
import { planSession, storyStreak } from "@/components/home/session";
import { answer } from "@/components/ask/answer";

const dataset = loadGuideDataset();
const story = dataset.records.filter((r) => r.kind === "story-mission").sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0)).map((r) => r.id);
const snap = (upTo: string): ProgressSnapshot => ({
  schemaVersion: PLAYER_STATE_SCHEMA_VERSION, completed: story.slice(0, story.indexOf(upTo)),
  unsure: [], discovered: [], collectibles: {}, cash: null, cashTarget: null,
});

describe("tonight's session", () => {
  const e = evaluateGuide(dataset, snap("story-315"));

  it("picks a story beat, a current-chapter side story, a stunt and a pastime", () => {
    const plan = planSession(e, 42);
    expect(plan.story?.kind).toBe("story-mission");
    expect(plan.side?.kind).toBe("side-mission");
    // Current chapter first: not a leftover from an earlier chapter.
    expect(dataset.records.find((r) => r.id === plan.side!.id)!.sequence! >= 300).toBe(true);
    expect(plan.stupid?.tags).toContain("try-this");
    expect(plan.chill?.tags).toContain("pastime");
  });

  it("is stable for a seed and changes when shuffled", () => {
    expect(planSession(e, 7).chill?.id).toBe(planSession(e, 7).chill?.id);
    const ids = new Set(Array.from({ length: 12 }, (_, i) => planSession(e, i).chill?.id));
    expect(ids.size).toBeGreaterThan(1);
  });

  it("counts a run of story missions from the timeline", () => {
    const ev = (id: string) => ({ id, at: "2026-12-01T00:00:00Z", label: id, inverse: [], update: { type: "mark-record" as const, recordId: id, mark: "complete" as const, via: "home" as const } });
    const state = { timeline: [ev("side-kirk-1"), ev("story-312"), ev("story-313"), ev("story-314")] } as unknown as PlayerState;
    expect(storyStreak(state, e.records)).toBe(3);
  });

  it("Ask answers side-story questions from the current chapter first", () => {
    const a = answer("any good side story?", e);
    expect(a.topic).toBe("side");
    expect(a.actions[0].kind).toBe("record");
  });

  it("leads with a time-limited find while it's still available", () => {
    const plan = planSession(e, 3);
    expect(plan.stupid?.id).toBe("vvc-1010-murals");
  });

  it("once in the city, its fun comes first, and an earlier leftover makes way for it", () => {
    expect(story).toContain("story-301");
    const start = evaluateGuide(dataset, snap("story-301"));
    expect(start.areas.map((a) => a.id)).toContain("vice-city");
    for (const seed of [1, 2, 3, 4, 5]) {
      const plan = planSession(start, seed);
      if (plan.stupid && !plan.stupid.lastChance && plan.stupid.timing !== "now") expect(plan.stupid.area?.id).toBe("vice-city");
      if (plan.sideIsCityFun) {
        expect(plan.side?.tags).toContain("try-this");
        expect(plan.side?.area?.id).toBe("vice-city");
        expect(plan.sideIsLeftover).toBe(false);
      }
    }
  });
});
