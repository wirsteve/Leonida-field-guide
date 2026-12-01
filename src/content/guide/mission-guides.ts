import "server-only";
import type { GuideRecord, MinutesRange } from "@/contracts";
import { cite } from "./sources";
import ch3a from "./mission-guides/ch3a.json";
import ch3b from "./mission-guides/ch3b.json";
import ch4a from "./mission-guides/ch4a.json";
import ch45 from "./mission-guides/ch45.json";
import contacts from "./mission-guides/contacts.json";

/**
 * Researched, spoiler-free mission guides (SERVER-ONLY).
 * Source research and the writing brief: docs/research/restricted/mission-guides/.
 * Player-facing fields follow the guide authoring rule enforced by the validator:
 * no proper nouns beyond the player characters, the city and game systems.
 */
interface GuideEntry {
  id: string;
  title: string;
  confidence: string;
  sources: { url: string; publisher: string; title: string; supports: string }[];
  estimatedMinutes?: MinutesRange | null;
  saveBefore?: boolean;
  prep?: string[];
  tips?: string[];
  hints?: string[];
  missable?: string | null;
  restrictedNotes?: string;
}

const ENTRIES: GuideEntry[] = [...ch3a, ...ch3b, ...ch4a, ...ch45] as GuideEntry[];
export const MISSION_GUIDES = new Map(ENTRIES.map((g) => [g.id, g]));

interface ContactEntry {
  id: string;
  contact: string | null;
  playAs: "Jason" | "Lucia" | "Both";
}
const CONTACTS = new Map((contacts as ContactEntry[]).map((c) => [c.id, c]));

/**
 * Who the job is for and who you play as (researched for every story mission).
 * The neutral label for withheld titles follows `playAs`, so the two always agree.
 */
function withContact(record: GuideRecord): GuideRecord {
  const c = CONTACTS.get(record.id);
  if (!c) return record;
  const label = record.public.neutralLabel?.startsWith("Story mission")
    ? c.playAs === "Both" ? "Story mission (together)" : `Story mission (${c.playAs})`
    : record.public.neutralLabel;
  return {
    ...record,
    public: { ...record.public, playAs: c.playAs, neutralLabel: label, ...(c.contact ? { contact: c.contact } : {}) },
  };
}

/** Attaches researched guide data (contact, play-as, mission guide) to a story mission. */
export function withMissionGuide(input: GuideRecord): GuideRecord {
  const record = withContact(input);
  const g = MISSION_GUIDES.get(record.id);
  if (!g) return record;
  const prep = [...(g.prep ?? [])];
  if (g.missable) prep.push(`Don't miss: ${g.missable}`);
  const evidence = [
    ...record.evidence,
    ...g.sources.slice(0, 4).map((s) => cite({ url: s.url, publisher: s.publisher, title: s.title, kind: "guide-site" }, s.supports)),
  ];
  return {
    ...record,
    evidence,
    restricted: { ...record.restricted, notes: [record.restricted.notes, g.restrictedNotes].filter(Boolean).join("\n\n") || undefined },
    public: {
      ...record.public,
      estimatedMinutes: record.public.estimatedMinutes ?? g.estimatedMinutes ?? undefined,
      saveBeforeStarting: record.public.saveBeforeStarting || g.saveBefore || undefined,
      prep: prep.slice(0, 6),
      approach: (g.tips ?? []).slice(0, 6),
      hints: (g.hints ?? []).slice(0, 4),
    },
  };
}
