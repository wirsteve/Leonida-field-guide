import "server-only";
import { CONTRACT_VERSION } from "@/contracts";
import type {
  GuideDataset, GuideEvaluation, ProgressSnapshot, PublicGuideRecord, Recommendation,
  RosterEntry, StageRecord, StrategySection,
} from "@/contracts";
import { eligibleGuide, isOutstanding } from "../../engine/eligibility";
import { adviseMoney } from "../../engine/money-advice";
import { rankRecommendations } from "../../engine/recommendation-priority";
import { assessReadiness } from "../../engine/readiness-policy";
import { requiredCompletions } from "../../engine/requirements";

/**
 * Chapter a record belongs to: authored `chapter`, else its sequence (2xx = Chapter 2),
 * else the latest chapter among the story missions that unlock it.
 */
function chapterOf(record: GuideDataset["records"][number], finales: ReadonlySet<string> = new Set()): number | null {
  if (record.chapter) return record.chapter;
  if (typeof record.sequence === "number") return Math.floor(record.sequence / 100);
  let chapter: number | null = null;
  for (const id of requiredCompletions(record.visibleWhen)) {
    const m = /^story-(\d)\d\d$/.exec(id);
    // Unlocked by a chapter's finale: it belongs to the chapter that finale opens.
    if (m) chapter = Math.max(chapter ?? 0, Number(m[1]) + (finales.has(id) ? 1 : 0));
  }
  return chapter;
}

/** The last story mission of each chapter. */
function chapterFinales(dataset: GuideDataset): Set<string> {
  const last = new Map<number, { id: string; sequence: number }>();
  for (const r of dataset.records) {
    if (r.kind !== "story-mission" || !r.chapter) continue;
    const seq = r.sequence ?? 0;
    if (!last.has(r.chapter) || seq > last.get(r.chapter)!.sequence) last.set(r.chapter, { id: r.id, sequence: seq });
  }
  return new Set([...last.values()].map((v) => v.id));
}

/**
 * Progress the player has necessarily made, even if they didn't tick it.
 * A chapter is over once its last story mission, or any later one, is done.
 * Every story mission in a finished chapter is required to leave it, and so
 * are its "before advancing" requirements (such as a cash goal). Only
 * earlier-chapter records are ever added, so this can't disclose anything.
 * The persisted state is untouched.
 */
export function withImpliedProgress(dataset: GuideDataset, snapshot: ProgressSnapshot): ProgressSnapshot {
  const story = dataset.records.filter((r) => r.kind === "story-mission" && chapterOf(r) !== null);
  const done = new Set(snapshot.completed);
  // A story mission can't be done before the story missions it requires: imply them too.
  const storyById = new Map(story.map((r) => [r.id, r]));
  const queue = [...done].filter((id) => storyById.has(id));
  while (queue.length) {
    const r = storyById.get(queue.pop()!)!;
    for (const id of requiredCompletions(r.availableWhen ?? r.visibleWhen)) {
      if (storyById.has(id) && !done.has(id)) {
        done.add(id);
        queue.push(id);
      }
    }
  }
  const lastOf = new Map<number, { id: string; sequence: number }>();
  for (const r of story) {
    const c = chapterOf(r)!;
    const seq = r.sequence ?? 0;
    if (!lastOf.has(c) || seq > lastOf.get(c)!.sequence) lastOf.set(c, { id: r.id, sequence: seq });
  }
  let finished = 0;
  for (const r of story) if (done.has(r.id)) finished = Math.max(finished, chapterOf(r)! - 1);
  for (const [c, last] of lastOf) if (done.has(last.id)) finished = Math.max(finished, c);
  // Story trophies are earned by finishing their mission: tick them once it's done.
  const earned = dataset.records
    .filter((r) => r.public.tags.includes("story-trophy") && !snapshot.completed.includes(r.id))
    .filter((r) => {
      const needs = [...requiredCompletions(r.visibleWhen)];
      return needs.length > 0 && needs.every((id) => done.has(id));
    })
    .map((r) => r.id);
  const prereqs = [...[...done].filter((id) => !snapshot.completed.includes(id)), ...earned];
  // An implied completion outranks an "unsure" mark: it's necessarily done.
  const settle = (completed: string[]): ProgressSnapshot => {
    const all = new Set(completed);
    return { ...snapshot, completed, unsure: snapshot.unsure.filter((id) => !all.has(id) || snapshot.completed.includes(id)) };
  };
  if (finished === 0) return prereqs.length ? settle([...snapshot.completed, ...prereqs]) : snapshot;
  const implied = dataset.records.filter((r) => {
    const c = chapterOf(r);
    if (prereqs.includes(r.id)) return true;
    if (c === null || c > finished || done.has(r.id)) return false;
    if (r.kind === "story-mission") return true;
    const gate = r.public.timing === "before-advancing" &&
      (r.public.tags.includes("prepare") || r.public.tags.some((t) => t.startsWith("cash-goal:")));
    return gate;
  });
  if (implied.length === 0) return snapshot;
  return settle([...snapshot.completed, ...implied.map((r) => r.id)]);
}

export function currentStage(entries: ReturnType<typeof eligibleGuide>["entries"]) {
  const stages = entries.flatMap(({ record, verified, projected }) => {
    if (record.kind !== "stage" || !("editorial" in record) || !record.chapter ||
      !isOutstanding(projected)) return [];
    return [{ record: record as StageRecord, verified }];
  });
  stages.sort((a, b) => (b.record.sequence ?? b.record.chapter ?? 0) -
    (a.record.sequence ?? a.record.chapter ?? 0));
  const current = stages[0];
  if (!current) return null;
  const { record, verified } = current;
  const { chapterLabel, title, intro, saveAdvice, verification } = record.editorial;
  return {
    id: record.id, chapter: record.chapter!, chapterLabel, title, intro, saveAdvice,
    verification: verification === "verified" && !verified ? "unverified" as const : verification,
  };
}

export function readinessCoverage(
  entries: ReturnType<typeof eligibleGuide>["entries"],
  stageCoverage = currentStage(entries)?.verification,
) {
  const outstandingRisks = entries.filter(({ record, projected }) =>
    isOutstanding(projected) && (record.expiresWhen || record.missable === "yes" ||
      record.public.timing === "before-advancing"));
  if (outstandingRisks.some(({ record }) => record.verification === "conflicted" || record.restricted.conflicts)) {
    return "conflicted";
  }
  if (stageCoverage === "verified" && outstandingRisks.some(({ record, verified }) =>
    !verified || (record.missable === "yes" && !record.expiresWhen))) {
    return "partial";
  }
  return stageCoverage ?? "unverified";
}

const kinds: Partial<Record<PublicGuideRecord["kind"], Recommendation["kind"]>> = {
  "story-mission": "story",
  "side-mission": "optional-mission",
  "money-method": "money",
  "collectible-set": "collect",
  location: "explore",
  equipment: "prepare",
};

function toRecommendation(record: PublicGuideRecord): Recommendation {
  const priority = record.lastChance ? "last-chance"
    : record.timing === "before-advancing" || record.timing === "now" ? "do-now"
    : record.timing === "later-better" ? "wait"
    : record.uniqueExperience || record.kind === "story-mission" ? "recommended" : "optional";
  return {
    id: record.id, recordId: record.id, confidence: record.confidence, priority,
    kind: priority === "wait" ? "postpone" : kinds[record.kind] ?? "activity",
    title: record.name,
    body: priority === "wait" ? "You can leave this for later."
      : record.lastChance ? record.lastChanceCopy ?? "Finish this before continuing the story."
      : record.guidance,
    actions: [{ type: "view-record", recordId: record.id }],
  };
}

export function evaluateGuide(dataset: GuideDataset, reported: ProgressSnapshot): GuideEvaluation {
  const snapshot = withImpliedProgress(dataset, reported);
  const finales = chapterFinales(dataset);
  const { entries, areas } = eligibleGuide(dataset, snapshot);
  const stage = currentStage(entries);
  const records = entries.filter(({ projected }) => projected.kind !== "stage").map(({ projected }) => projected);
  const outstanding = entries.filter(({ projected }) => projected.kind !== "stage" && isOutstanding(projected));
  // Leftovers from an earlier chapter stay available but never outrank the current one.
  const stale = (record: GuideDataset["records"][number]) =>
    stage !== null && record.kind !== "story-mission" && (chapterOf(record, finales) ?? stage.chapter) < stage.chapter;
  outstanding.sort((left, right) =>
    Number(stale(left.record)) - Number(stale(right.record)) ||
    (left.record.sequence ?? Infinity) - (right.record.sequence ?? Infinity));
  const staleIds = new Set(outstanding.filter(({ record }) => stale(record)).map(({ record }) => record.id));
  const ranked = rankRecommendations(outstanding, ({ projected }) => {
    if (projected.lastChance) return "missable";
    if (staleIds.has(projected.id)) return "optional";
    if (projected.timing === "before-advancing") return "preparation";
    if (projected.timing === "later-better") return "postponable";
    if (projected.timing === "now" || projected.kind === "story-mission") return "current-stage";
    if (projected.kind === "location") return "exploration";
    return "optional";
  }).map(({ projected }) => projected);
  const queue = ranked.map((record) => {
    const item = toRecommendation(record);
    // Earlier-chapter leftovers are optional now, whatever their original timing.
    return staleIds.has(record.id) && !record.lastChance && item.priority !== "wait"
      ? { ...item, priority: "optional" as const }
      : item;
  });
  const blocking = ranked.filter(record => record.lastChance || (record.timing === "before-advancing" && !staleIds.has(record.id)))
    .map(({ id, name, lastChance }) => ({ recordId: id, name, lastChance }));
  const verification = readinessCoverage(entries, stage?.verification);
  const decision = assessReadiness(
    verification === "verified" ? "verified-safe" : verification === "conflicted" ? "conflicted" : "incomplete",
    blocking.map(record => record.lastChance ? "last-chance" : "prepare"),
  );
  const readiness = {
    LAST_CHANCE: ["last-chance", "Finish time-sensitive activities first"],
    DO_THESE_FIRST: ["complete-these-first", "Prepare before advancing"],
    GO_AHEAD: ["safe-to-advance", "Ready to advance"],
    SAVE_FIRST: ["not-fully-verified", "Readiness is still being verified"],
    UNVERIFIED: ["not-fully-verified", "Readiness is still being verified"],
  } as const;
  const [status, headline] = readiness[decision];
  const sections: StrategySection[] = [];
  const section = (
    kind: StrategySection["kind"], title: string, emptyText: string,
    items: Recommendation[],
  ) => {
    sections.push({ kind, title, emptyText,
      items: items.map(({ recordId, title, body, priority }) => ({ recordId, title, body, priority })),
    });
  };
  section("recommended-order", "Recommended order", "No current recommendations.",
    queue.filter(item => item.priority !== "wait"));
  section("missable", "Last chance", "No verified last-chance opportunity.",
    queue.filter(item => item.priority === "last-chance"));
  section("high-value-optional", "Optional highlights", "No verified optional highlights.",
    queue.filter(item => item.kind === "optional-mission" && item.priority === "recommended"));
  section("preparation", "Preparation", "No verified preparation requirements.",
    queue.filter(item => item.kind === "prepare" && item.priority !== "wait"));
  section("exploration", "Exploration", "No current exploration suggestions.",
    queue.filter(item => item.kind === "explore" && item.priority !== "wait"));
  section("postpone", "Save for later", "No verified reasons to postpone an activity.",
    queue.filter(item => item.priority === "wait"));
  const explore = queue.find(item => item.kind === "explore" && item.priority !== "wait");
  const roster = storyRoster(dataset, entries);
  return {
    contractVersion: CONTRACT_VERSION, contentVersion: dataset.contentVersion, generatedAt: new Date().toISOString(),
    stage, records, areas, queue, roster, nextBestMove: queue.find(item => item.priority !== "wait") ?? null,
    readiness: { status, headline, blocking, verification, detail: dataset.coverageNote },
    money: adviseMoney(
      entries.filter(entry => entry.available).map(entry => entry.projected), snapshot,
      new Set(entries.filter(({ record }) => stale(record)).map(({ record }) => record.id)),
    ), strategy: { stage, sections },
    explore: explore?.recordId ? { recordId: explore.recordId, title: explore.title, body: explore.body } : null,
    coverageNote: dataset.coverageNote,
    progress: {
      visibleCompleted: records.filter(record => record.status === "completed").length,
      uniqueExperienced: records.filter(record => record.status === "completed" && record.uniqueExperience).length,
    },
  };
}

/** Every story mission, in order. Unreached ones carry neutral labels only. */
/** Transitive story prerequisites of every story mission (from availability or visibility rules). */
function storyPrerequisites(dataset: GuideDataset): Map<string, string[]> {
  const story = new Map(dataset.records.filter((r) => r.kind === "story-mission").map((r) => [r.id, r]));
  const out = new Map<string, string[]>();
  for (const id of story.keys()) {
    const seen = new Set<string>();
    const queue = [id];
    while (queue.length) {
      const r = story.get(queue.pop()!)!;
      for (const dep of requiredCompletions(r.availableWhen ?? r.visibleWhen)) {
        if (story.has(dep) && !seen.has(dep)) {
          seen.add(dep);
          queue.push(dep);
        }
      }
    }
    out.set(id, [...seen]);
  }
  return out;
}

function storyRoster(dataset: GuideDataset, entries: ReturnType<typeof eligibleGuide>["entries"]): RosterEntry[] {
  const projected = new Map(entries.map(({ record, projected }) => [record.id, projected]));
  const prerequisites = storyPrerequisites(dataset);
  return dataset.records
    .filter((r) => r.kind === "story-mission" && chapterOf(r) !== null)
    .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
    .map((r) => {
      const chapter = chapterOf(r)!;
      const p = projected.get(r.id);
      const playAs = r.public.playAs;
      const requires = prerequisites.get(r.id) ?? [];
      if (!p) return { recordId: r.id, chapter, label: r.public.neutralLabel ?? "Story mission", nameWithheld: true, status: "upcoming" as const, playAs, requires };
      return {
        recordId: r.id, chapter, label: p.name, nameWithheld: p.nameWithheld, playAs, requires,
        ...(p.nameWithheld || !r.public.contact ? {} : { contact: r.public.contact }),
        status: p.status === "completed" ? "completed" as const : isOutstanding(p) ? "available" as const : "upcoming" as const,
      };
    });
}

/**
 * One withheld title, on an explicit tap. For any story mission (the roster
 * lists them all), or a visible record shown as "Spoiler" (whose real title lives
 * in the server-only `spoilerTitles`). Otherwise null.
 */
export function revealTitle(
  dataset: GuideDataset, reported: ProgressSnapshot, recordId: string, spoilerTitles: Record<string, string>,
): { name: string | null; contact?: string | null } {
  const snapshot = withImpliedProgress(dataset, reported);
  const { entries } = eligibleGuide(dataset, snapshot);
  const record = dataset.records.find((r) => r.id === recordId);
  if (!record) return { name: null };
  if (record.kind === "story-mission") return { name: record.public.name, contact: record.public.contact ?? null };
  const visible = entries.find((e) => e.record.id === recordId);
  if (visible && record.public.name === "Spoiler" && spoilerTitles[recordId]) return { name: spoilerTitles[recordId] };
  return { name: null };
}
