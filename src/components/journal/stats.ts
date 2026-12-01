import type { GuideEvaluation, PlayerState, PublicGuideRecord } from "@/contracts";

const done = (r: PublicGuideRecord) => r.status === "completed";

export interface PlayStats {
  story: { done: number; total: number };
  chapters: { chapter: number; done: number; total: number }[];
  side: number;
  fun: number;
  pastimes: number;
  checklist: { done: number; open: number };
  trophies: number;
  daysPlayed: number;
  lastPlayed: string | null;
}

/** Progress at a glance, from the player's own evaluation and timeline. */
export function computeStats(evaluation: GuideEvaluation, state: PlayerState | null): PlayStats {
  const roster = evaluation.roster ?? [];
  const chapters = [...new Set(roster.map((r) => r.chapter))].sort((a, b) => a - b).map((chapter) => {
    const entries = roster.filter((r) => r.chapter === chapter);
    return { chapter, done: entries.filter((r) => r.status === "completed").length, total: entries.length };
  });
  const records = evaluation.records;
  const checklist = records.filter((r) => r.kind === "collectible-set" || r.tags.includes("100%"));
  const days = new Set(
    (state?.timeline ?? [])
      .filter((e) => !e.undone && (e.update.type === "mark-record" || e.update.type === "mark-records"))
      .map((e) => e.at.slice(0, 10)),
  );
  const last = [...days].sort().at(-1) ?? null;
  return {
    story: { done: roster.filter((r) => r.status === "completed").length, total: roster.length },
    chapters,
    side: records.filter((r) => r.kind === "side-mission" && done(r)).length,
    fun: records.filter((r) => r.tags.includes("try-this") && done(r)).length,
    pastimes: records.filter((r) => r.tags.includes("pastime") && done(r)).length,
    checklist: { done: checklist.filter(done).length, open: checklist.filter((r) => !done(r)).length },
    trophies: records.filter((r) => r.kind === "achievement" && done(r)).length,
    daysPlayed: days.size,
    lastPlayed: last,
  };
}
