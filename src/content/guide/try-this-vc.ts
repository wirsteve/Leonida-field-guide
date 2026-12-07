import "server-only";
import type { GuideRecord, Requirement } from "@/contracts";
import { CH1_LAST } from "./story";
import { REVIEWED, cite } from "./sources";
import items from "./fun/viral-vice-city.json";

/**
 * "Try this", pass 3: viral fun and adventure for Vice City and the areas that
 * open from Chapter 3 (researched 2026-12-01; docs/research/restricted/VIRAL_VICE_CITY.md).
 * Each item is hidden until its area or chapter is reached. Punchlines stay in
 * restricted notes.
 */
interface Item {
  id: string;
  name: string;
  summary: string;
  guidance: string;
  tips: string[];
  tags: string[];
  area?: string;
  unlockAfter: string;
  minutes?: [number, number] | null;
  confidence: "high" | "medium" | "low";
  sources: { url: string; publisher: string; title: string }[];
  surprise?: string;
  missable?: string | null;
}

const CH2_LAST = "story-215";
const CH3_LAST = "story-327";

function gate(unlockAfter: string): Requirement {
  if (unlockAfter === "chapter-1") return { completed: CH1_LAST };
  if (unlockAfter === "chapter-3-start") return { completed: CH2_LAST };
  if (unlockAfter === "Retest Freddie's Defenses") return { completed: "side-freddie" };
  throw new Error(`Unknown unlock point for a Try this item: ${unlockAfter}`);
}

function toRecord(item: Item): GuideRecord {
  const missable = Boolean(item.missable);
  return {
    id: item.id,
    kind: "activity",
    visibleWhen: gate(item.unlockAfter),
    // The one missable find closes once the next chapter begins (two sources).
    ...(missable ? { expiresWhen: { completed: CH3_LAST } } : {}),
    missable: missable ? "yes" : "no",
    public: {
      name: item.name,
      aliases: [],
      summary: item.summary,
      guidance: item.guidance,
      tips: missable ? ["Do this soon: it's only offered for part of this chapter.", ...item.tips].slice(0, 4) : item.tips.slice(0, 4),
      tags: ["try-this", ...item.tags],
      estimatedMinutes: item.minutes ? { min: item.minutes[0], max: item.minutes[1] } : undefined,
      uniqueExperience: true,
      officialCompletion: "no",
      timing: missable ? "now" : "anytime",
      ...(missable ? { lastChanceCopy: "Last chance: do this before your next story mission." } : {}),
    },
    // Only two coarse, already-reached areas are named (finer place names stay out: spoilers).
    ...(item.unlockAfter === "chapter-3-start" && item.area
      ? /vice/i.test(item.area)
        ? { area: "vice-city" }
        : /port gellhorn/i.test(item.area) && !/near/i.test(item.area)
          ? { area: "port-gellhorn" }
          : {}
      : {}),
    restricted: {
      ...(item.surprise ? { notes: `Surprise: ${item.surprise}${item.area ? ` (area: ${item.area})` : ""}` } : {}),
      ...(item.missable ? { internalExplanation: `Missable: ${item.missable}` } : {}),
    },
    evidence: item.sources.slice(0, 4).map((s) => cite({ ...s, kind: "guide-site" }, `Reported in "${s.title}".`)),
    confidence: item.confidence,
    verification: item.confidence === "low" ? "partial" : "verified",
    lastReviewed: REVIEWED,
  };
}

export const tryThisViceCity: GuideRecord[] = (items as Item[]).map(toRecord);
