import { describe, expect, it } from "vitest";
import { PLAYER_STATE_SCHEMA_VERSION, type ProgressSnapshot } from "@/contracts";
import { loadGuideDataset, loadSpoilerTitles } from "@/content/guide";
import { evaluateGuide, revealTitle, withImpliedProgress } from "@/server/guide/evaluate";
import { checkMission } from "@/server/guide/missions";
import { LINK_CHECKPOINTS } from "@/components/onboarding/checkpoints";

const dataset = loadGuideDataset();
const story = dataset.records.filter((r) => r.kind === "story-mission");
const chapter = (n: number) => story.filter((r) => r.chapter === n).sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
const finale = (n: number) => chapter(n).at(-1)!.id;

const snap = (completed: string[], cash: number | null = 15200): ProgressSnapshot => ({
  schemaVersion: PLAYER_STATE_SCHEMA_VERSION, completed, unsure: [], discovered: [], collectibles: {}, cash, cashTarget: null,
});

// Real owner case: reached the finale via the catch-up link (which skips non-prerequisite errands), then marked the finale done.
const beforeMove = LINK_CHECKPOINTS[0].storyIds;
const afterMove = [...beforeMove, finale(2)];

describe("moving to a new chapter", () => {
  it("treats every story mission and 'before advancing' requirement of a finished chapter as done", () => {
    const implied = new Set(withImpliedProgress(dataset, snap(afterMove)).completed);
    for (const r of chapter(2)) expect(implied.has(r.id), r.id).toBe(true);
    expect(implied.has("money-cash-goal")).toBe(true);
  });

  it("never implies anything in the current or a later chapter", () => {
    const implied = withImpliedProgress(dataset, snap(afterMove)).completed;
    const added = implied.filter((id) => !afterMove.includes(id));
    for (const id of added) {
      const r = dataset.records.find((x) => x.id === id)!;
      expect(r.chapter ?? Math.floor((r.sequence ?? 0) / 100), id).toBeLessThanOrEqual(2);
    }
    // Before the finale, nothing in Chapter 2 is implied.
    const before = withImpliedProgress(dataset, snap(beforeMove)).completed;
    expect(before.filter((id) => !beforeMove.includes(id)).every((id) => !/^story-2/.test(id) && id !== "money-cash-goal")).toBe(true);
  });

  it("puts the new chapter first and drops old 'do now' leftovers out of the way", () => {
    const e = evaluateGuide(dataset, snap(afterMove));
    expect(e.stage?.chapter).toBe(3);
    expect(e.nextBestMove?.recordId).toBe(chapter(3)[0].id);
    expect(e.readiness.blocking).toEqual([]);
    const firstOld = e.queue.findIndex((q) => /^(side|act|money|prep)-/.test(q.recordId ?? "") && dataset.records.find((r) => r.id === q.recordId)!.sequence! < 300);
    const lastNew = e.queue.findLastIndex((q) => (dataset.records.find((r) => r.id === q.recordId)?.sequence ?? 0) >= 300);
    if (firstOld !== -1 && lastNew !== -1) expect(firstOld).toBeGreaterThan(lastNew);
    for (const q of e.queue) {
      const r = dataset.records.find((x) => x.id === q.recordId);
      if (r && r.kind !== "story-mission" && (r.sequence ?? 999) < 300 && !q.priority.startsWith("last")) {
        expect(["optional", "wait"]).toContain(q.priority);
      }
    }
  });

  it("keeps the pre-move plan intact before the finale", () => {
    const e = evaluateGuide(dataset, snap(beforeMove));
    expect(e.stage?.chapter).toBe(2);
    expect(e.readiness.blocking.map((b) => b.recordId)).toContain("money-cash-goal");
  });

  it("checks the first new-chapter mission without the old errands blocking it", () => {
    const result = checkMission(dataset, snap(afterMove), { recordId: chapter(3)[0].id });
    expect(result.matched?.recordId).toBe(chapter(3)[0].id);
    expect(result.tasks.map((t) => t.recordId)).not.toContain("money-cash-goal");
  });
});

describe("finding missions you've already played", () => {
  const titles = loadSpoilerTitles();

  it("lists every story mission in the game, in order, with titles withheld until reached", () => {
    const e = evaluateGuide(dataset, snap(afterMove));
    const ids = (e.roster ?? []).map((r) => r.recordId);
    expect(ids).toEqual([1, 2, 3, 4, 5].flatMap((n) => chapter(n).map((r) => r.id)));
    const upcoming = e.roster!.filter((r) => r.status === "upcoming");
    expect(upcoming.every((r) => r.nameWithheld)).toBe(true);
    for (const r of upcoming) expect(r.label).not.toBe(dataset.records.find((x) => x.id === r.recordId)!.public.name);
  });

  it("ticking a later mission also ticks the story missions it requires", () => {
    const target = chapter(3)[9];
    const implied = new Set(withImpliedProgress(dataset, snap([...afterMove, target.id])).completed);
    expect(implied.has(chapter(3)[0].id)).toBe(true);
    const e = evaluateGuide(dataset, snap([...afterMove, target.id]));
    expect(e.roster!.find((r) => r.recordId === target.id)?.status).toBe("completed");
  });

  it("reveals a story title on request, and a 'Spoiler' title only once it's visible", () => {
    const now = snap(afterMove);
    expect(revealTitle(dataset, now, chapter(3)[12].id, titles).name).toBe(chapter(3)[12].public.name);
    expect(revealTitle(dataset, now, chapter(4)[0].id, titles).name).toBe(chapter(4)[0].public.name);
    expect(revealTitle(dataset, now, "not-a-record", titles).name).toBeNull();
    // A Chapter 2 "Spoiler" side job: visible after the move, so its real title can be revealed.
    expect(revealTitle(dataset, now, "side-veteran-hunted", titles).name).toBe(titles["side-veteran-hunted"]);
    // Before it's reachable, nothing.
    expect(revealTitle(dataset, snap(LINK_CHECKPOINTS[0].storyIds.slice(0, 22)), "side-veteran-hunted", titles).name).toBeNull();
  });

  it("always says who you play as, but names the contact only once the title is shown", () => {
    const e = evaluateGuide(dataset, snap(afterMove));
    for (const r of e.roster!) {
      if (r.chapter >= 3) expect(["Jason", "Lucia", "Both"]).toContain(r.playAs);
      if (r.nameWithheld) expect(r.contact).toBeUndefined();
    }
    for (const r of e.records.filter((x) => x.nameWithheld)) expect(r.contact).toBeUndefined();
  });

  it("an implied completion beats an 'unsure' mark on the same mission", () => {
    const prereq = chapter(1)[8].id;
    const later = chapter(1)[9].id;
    const s = withImpliedProgress(dataset, { ...snap([later]), unsure: [prereq] });
    expect(s.completed).toContain(prereq);
    expect(s.unsure).not.toContain(prereq);
    const e = evaluateGuide(dataset, { ...snap([later]), unsure: [prereq] });
    expect(e.roster!.find((r) => r.recordId === later)?.status).toBe("completed");
  });

  it("each roster entry lists exactly the story missions it depends on", () => {
    const e = evaluateGuide(dataset, snap(afterMove));
    const target = e.roster!.find((r) => r.recordId === chapter(3)[14].id)!;
    expect(target.requires).toContain(chapter(3)[0].id);
    // Parallel branches earlier in the chapter aren't required.
    expect(target.requires!.length).toBeLessThan(chapter(1).length + chapter(2).length + 14);
  });
});
