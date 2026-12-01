import { describe, expect, it } from "vitest";
import type { GuideEvaluation, PlayerState } from "@/contracts";
import { computeStats } from "@/components/journal/stats";

const rec = (id: string, kind: string, status: string, tags: string[] = []) => ({ id, kind, status, tags });
const ev = {
  roster: [
    { recordId: "s1", chapter: 1, status: "completed" },
    { recordId: "s2", chapter: 1, status: "completed" },
    { recordId: "s3", chapter: 2, status: "available" },
  ],
  records: [
    rec("a", "side-mission", "completed"),
    rec("b", "side-mission", "available"),
    rec("c", "activity", "completed", ["try-this"]),
    rec("d", "activity", "completed", ["pastime"]),
    rec("e", "collectible-set", "available"),
    rec("f", "activity", "completed", ["100%"]),
    rec("g", "achievement", "completed"),
  ],
} as unknown as GuideEvaluation;

describe("journal stats", () => {
  it("counts story, chapters, side, fun, checklist, trophies and days played", () => {
    const at = (d: string) => ({ at: `${d}T10:00:00Z`, update: { type: "mark-record" } });
    const state = { timeline: [at("2026-12-01"), at("2026-12-01"), at("2026-12-02"), { ...at("2026-12-03"), undone: true }] } as unknown as PlayerState;
    const s = computeStats(ev, state);
    expect(s.story).toEqual({ done: 2, total: 3 });
    expect(s.chapters).toEqual([{ chapter: 1, done: 2, total: 2 }, { chapter: 2, done: 0, total: 1 }]);
    expect([s.side, s.fun, s.pastimes, s.trophies]).toEqual([1, 1, 1, 1]);
    expect(s.checklist).toEqual({ done: 1, open: 1 });
    expect(s.daysPlayed).toBe(2);
    expect(s.lastPlayed).toBe("2026-12-02");
  });
});
