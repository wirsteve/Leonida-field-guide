import { describe, expect, it } from "vitest";
import {
  OCCASIONS,
  guessItem,
  mergeWardrobes,
  missingPieces,
  sharedAccent,
  splitNames,
  suggestOutfits,
  type Occasion,
  type WardrobeItem,
  type Who,
} from "@/components/wardrobe/outfits";

const occasion = (id: string) => OCCASIONS.find((o) => o.id === id) as Occasion;
let n = 0;
const item = (who: Who, name: string): WardrobeItem => ({ id: `i${n++}`, who, name, ...guessItem(name) });

describe("guessing from a name", () => {
  it.each([
    ["red bucket hat", "hat", "red"],
    ["Black leather jacket", "outer", "black"],
    ["white tee", "top", "white"],
    ["ripped jeans", "bottom", "denim"],
    ["black jeans", "bottom", "black"],
    ["light blue jeans", "bottom", "denim"],
    ["floral shirt dress", "onepiece", "print"],
    ["gold chain", "accessory", "metallic"],
    ["aviator sunglasses", "glasses", "black"],
    ["olive cargo shorts", "bottom", "green"],
    ["tan combat boots", "shoes", "beige"],
    ["navy bikini top", "top", "navy"],
  ])("%s → %s, %s", (name, slot, colour) => {
    const g = guessItem(name);
    expect(g.slot).toBe(slot);
    expect(g.colour).toBe(colour);
  });

  it("guesses vibes and defaults to casual", () => {
    expect(guessItem("Hawaiian shirt").vibes).toContain("beach");
    expect(guessItem("combat boots").vibes).toContain("tactical");
    expect(guessItem("plain thing").vibes).toEqual(["casual"]);
  });

  it("splits pasted lists", () => {
    expect(splitNames("red cap, white tee\n- black jeans\n\n2. sneakers")).toEqual(["red cap", "white tee", "black jeans", "sneakers"]);
  });
});

describe("outfit ideas", () => {
  const closet = [
    item("Jason", "white tee"),
    item("Jason", "black hoodie"),
    item("Jason", "Hawaiian shirt"),
    item("Jason", "blue jeans"),
    item("Jason", "khaki shorts"),
    item("Jason", "black cargo pants"),
    item("Jason", "white sneakers"),
    item("Jason", "black combat boots"),
    item("Jason", "red cap"),
    item("Jason", "black leather jacket"),
    item("Jason", "gold chain"),
    item("Lucia", "red dress"),
    item("Lucia", "black heels"),
    item("Lucia", "white crop top"),
    item("Lucia", "denim shorts"),
    item("Lucia", "white sandals"),
  ];

  it("always has a base and shoes, and ideas differ", () => {
    for (const o of OCCASIONS) {
      const ideas = suggestOutfits(closet, "Jason", o, 7);
      expect(ideas.length).toBeGreaterThan(0);
      for (const idea of ideas) {
        const slots = idea.pieces.map((p) => p.slot);
        expect(slots.includes("onepiece") || (slots.includes("top") && slots.includes("bottom"))).toBe(true);
        expect(slots).toContain("shoes");
        expect(new Set(slots).size).toBe(slots.length);
        expect(idea.pieces.every((p) => p.who === "Jason")).toBe(true);
      }
    }
  });

  it("keeps a beach day light and a low-profile look dark", () => {
    const beach = suggestOutfits(closet, "Jason", occasion("beach"), 3)[0];
    expect(beach.pieces.some((p) => p.slot === "outer")).toBe(false);
    expect(beach.pieces.some((p) => p.name === "khaki shorts" || p.name === "Hawaiian shirt")).toBe(true);
    const lowkey = suggestOutfits(closet, "Jason", occasion("lowkey"), 3)[0];
    expect(lowkey.pieces.every((p) => !["red", "metallic", "print"].includes(p.colour))).toBe(true);
  });

  it("explains its picks", () => {
    const [idea] = suggestOutfits(closet, "Jason", occasion("street"), 1);
    expect(idea.why.length).toBeGreaterThan(0);
  });

  it("is repeatable for a seed and varies across seeds", () => {
    const a = suggestOutfits(closet, "Jason", occasion("any"), 11).map((o) => o.pieces.map((p) => p.id).join());
    const b = suggestOutfits(closet, "Jason", occasion("any"), 11).map((o) => o.pieces.map((p) => p.id).join());
    expect(a).toEqual(b);
    const seen = new Set<string>();
    for (let s = 1; s < 12; s++) suggestOutfits(closet, "Jason", occasion("any"), s).forEach((o) => seen.add(o.pieces.map((p) => p.id).join()));
    expect(seen.size).toBeGreaterThan(3);
  });

  it("matches the two characters on a shared colour", () => {
    const accent = sharedAccent(closet);
    expect(accent).toBe("red");
    const jason = suggestOutfits(closet, "Jason", occasion("night"), 2, 1, accent!)[0];
    const lucia = suggestOutfits(closet, "Lucia", occasion("night"), 2, 1, accent!)[0];
    expect(jason.pieces.some((p) => p.colour === "red")).toBe(true);
    expect(lucia.pieces.some((p) => p.colour === "red")).toBe(true);
  });

  it("says what's missing", () => {
    expect(missingPieces([item("Lucia", "white tee")], "Lucia")?.need).toEqual(["some bottoms"]);
    expect(missingPieces(closet, "Jason")).toBeNull();
    expect(suggestOutfits([], "Jason", occasion("any"))).toEqual([]);
  });

  it("merges wardrobes from a backup without duplicates", () => {
    const a = { items: closet.slice(0, 3), looks: [] };
    const b = { items: closet.slice(2, 5), looks: [{ id: "l1", who: "Jason" as const, itemIds: [closet[2].id], occasion: "any" as const }] };
    const merged = mergeWardrobes(a, b);
    expect(merged.items.map((i) => i.id)).toEqual(closet.slice(0, 5).map((i) => i.id));
    expect(merged.looks).toHaveLength(1);
  });
});
