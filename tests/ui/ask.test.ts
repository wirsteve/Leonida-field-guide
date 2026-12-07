import { describe, expect, it } from "vitest";
import { PLAYER_STATE_SCHEMA_VERSION, type ProgressSnapshot } from "@/contracts";
import { loadGuideDataset } from "@/content/guide";
import { evaluateGuide } from "@/server/guide/evaluate";
import { answer, dontMissNotes, SUGGESTIONS } from "@/components/ask/answer";
import { guessItem } from "@/components/wardrobe/outfits";

const dataset = loadGuideDataset();
const storyIds = dataset.records.filter((r) => r.kind === "story-mission").map((r) => r.id);

function evaluationThrough(lastId: string, cash: number | null = 9200) {
  const done = storyIds.slice(0, storyIds.indexOf(lastId) + 1);
  const snapshot: ProgressSnapshot = {
    schemaVersion: PLAYER_STATE_SCHEMA_VERSION,
    completed: done,
    unsure: [],
    discovered: [],
    collectibles: {},
    cash,
    cashTarget: null,
  };
  return { evaluation: evaluateGuide(dataset, snapshot), done: new Set(done) };
}

describe("Ask the guide", () => {
  const { evaluation } = evaluationThrough("story-214");

  it("answers money questions with the gap to the current goal", () => {
    const a = answer("how do I get 15k fast", evaluation);
    expect(a.topic).toBe("money");
    expect(a.headline).toBe("$5,800 to go to reach $15,000.");
    expect(a.actions.some((x) => x.kind === "record")).toBe(true);
  });

  it("answers 'how much more before I leave' from readiness", () => {
    const a = answer("how much more should I do here before moving on?", evaluation);
    expect(a.topic).toBe("advance");
    expect(a.actions.at(-1)).toEqual({ kind: "check", label: "Check the next mission" });
  });

  it("routes the classic questions", () => {
    expect(answer("what should I do next", evaluation).topic).toBe("next");
    expect(answer("anything missable?", evaluation).topic).toBe("missable");
    expect(answer("I'm bored, something stupid", evaluation).topic).toBe("fun");
    expect(answer("how many trophies left", evaluation).topic).toBe("completion");
    expect(answer("where can I golf", evaluation).topic).toBe("pastime");
    expect(answer("shoot hoops", evaluation).topic).toBe("pastime");
  });

  it("falls back to search, then to an honest 'nothing matches'", () => {
    const hit = answer("mud club", evaluation);
    expect(hit.topic).toBe("search");
    expect(answer("zzqx flurble", evaluation).topic).toBe("none");
  });

  it("never names anything the player hasn't reached", () => {
    const { evaluation: early, done } = evaluationThrough("story-212");
    const future = dataset.records
      .filter((r) => r.kind === "story-mission" && !done.has(r.id))
      .map((r) => r.public.name.toLowerCase())
      .filter((n) => n.length > 4);
    const visible = new Set(early.records.map((r) => r.id));
    const unseen = dataset.records.filter((r) => !visible.has(r.id) && r.public.name.length > 5).map((r) => r.public.name.toLowerCase());
    const queries = [...SUGGESTIONS, "money", "what next", "is anything missable", "leave", "trophy", "fun", "golf", "car", "heist", "vice city", "boat", "plane"];
    for (const q of queries) {
      const a = answer(q, early);
      const text = [a.headline, a.body ?? "", ...a.actions.map((x) => x.label)].join(" ").toLowerCase();
      for (const name of [...future, ...unseen]) expect(text, `query "${q}" leaked "${name}"`).not.toContain(name);
      for (const x of a.actions) if (x.kind === "record") expect(visible.has(x.recordId)).toBe(true);
    }
  });

  it("answers outfit questions from the player's wardrobe", () => {
    const empty = answer("what should Lucia wear to the beach", evaluation, { items: [], looks: [] });
    expect(empty.topic).toBe("outfit");
    expect(empty.headline).toMatch(/Add Lucia's clothes/);
    expect(empty.actions[0]).toMatchObject({ kind: "link", href: "/wardrobe" });

    const items = ["white crop top", "denim shorts", "white sandals", "black dress", "black heels"].map((name, i) => ({
      id: `w${i}`,
      who: "Lucia" as const,
      name,
      ...guessItem(name),
    }));
    const a = answer("what should Lucia wear to the beach", evaluation, { items, looks: [] });
    expect(a.topic).toBe("outfit");
    expect(a.headline).toMatch(/^Lucia for beach day: .*denim shorts/);
    expect(a.headline).not.toMatch(/heels/);
  });

  it("missable answers include the next missions' own don't-miss notes", () => {
    const { evaluation: ch3 } = evaluationThrough("story-215");
    const notes = dontMissNotes(ch3);
    const a = answer("anything I can miss in chapter 3?", ch3);
    expect(a.topic).toBe("missable");
    if (notes.length) {
      expect(a.body).toContain(notes[0].text);
      expect(a.actions[0]).toMatchObject({ kind: "record", recordId: notes[0].recordId });
    }
  });
});
