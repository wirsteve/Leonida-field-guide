import type { GuideEvaluation, PlayerState, PublicGuideRecord } from "@/contracts";

const isTryThis = (r: PublicGuideRecord) => r.tags.includes("try-this");
const isPastime = (r: PublicGuideRecord) => r.tags.includes("pastime");
const open = (r: PublicGuideRecord) => r.status === "available" || r.status === "unsure";

/** Small deterministic PRNG so a pick stays put until the player shuffles (or the day changes). */
function pick<T>(items: T[], seed: number): T | undefined {
  if (items.length === 0) return undefined;
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return items[((x ^ (x >>> 16)) >>> 0) % items.length];
}

/** How many story missions in a row the player has just ticked, from the timeline. */
export function storyStreak(state: PlayerState | null, records: PublicGuideRecord[]): number {
  if (!state) return 0;
  const kind = new Map(records.map((r) => [r.id, r.kind]));
  let streak = 0;
  for (const event of [...state.timeline].reverse()) {
    if (event.undone || event.update.type !== "mark-record" || event.update.mark !== "complete") continue;
    if (kind.get(event.update.recordId) === "story-mission") streak += 1;
    else break;
  }
  return streak;
}

export interface SessionPlan {
  story?: PublicGuideRecord;
  side?: PublicGuideRecord;
  /** True when no current-chapter side story is open and this one is from earlier. */
  sideIsLeftover?: boolean;
  stupid?: PublicGuideRecord;
  chill?: PublicGuideRecord;
}

/** One story beat, one side story, one dumb thing, one chill thing, all from what the player can see. */
export function planSession(evaluation: GuideEvaluation, seed: number): SessionPlan {
  const records = evaluation.records;
  const order = new Map(evaluation.queue.map((q, i) => [q.recordId, i]));
  const byQueue = (a: PublicGuideRecord, b: PublicGuideRecord) => (order.get(a.id) ?? 9999) - (order.get(b.id) ?? 9999);
  const story = records.filter((r) => r.kind === "story-mission" && open(r)).sort(byQueue)[0];
  // Side stories in the engine's order: current chapter first, earlier leftovers last.
  const sides = records.filter((r) => r.kind === "side-mission" && open(r) && r.name !== "Spoiler").sort(byQueue);
  const fresh = sides.filter((r) => evaluation.queue.find((q) => q.recordId === r.id)?.priority !== "optional");
  const stupid = records.filter((r) => isTryThis(r) && open(r));
  const chill = records.filter((r) => isPastime(r) && open(r));
  return {
    story,
    side: (fresh.length ? fresh : sides)[0],
    sideIsLeftover: fresh.length === 0 && sides.length > 0,
    // A time-limited find beats a random one: it won't be there later.
    stupid: stupid.find((r) => r.lastChance || r.timing === "now") ?? pick(stupid, seed),
    chill: pick(chill, seed * 31 + 7),
  };
}

