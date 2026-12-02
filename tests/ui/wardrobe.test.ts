import { describe, expect, it } from "vitest";
import {
  OCCASIONS,
  guessItem,
  buyNext,
  mergeWardrobes,
  outfitText,
  recentlyWorn,
  swapOptions,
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
    const beach = suggestOutfits(closet, "Jason", occasion("beach"), 1)[0];
    expect(beach.pieces.some((p) => p.slot === "outer")).toBe(false);
    expect(beach.pieces.some((p) => p.name === "khaki shorts" || p.name === "Hawaiian shirt")).toBe(true);
    const lowkey = suggestOutfits(closet, "Jason", occasion("lowkey"), 1)[0];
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

  it("builds every idea around a locked piece", () => {
    const jacket = closet.find((i) => i.name === "black leather jacket")!;
    const shorts = closet.find((i) => i.name === "khaki shorts")!;
    for (const lock of [jacket, shorts]) {
      const ideas = suggestOutfits(closet, "Jason", occasion("street"), 4, 3, { lock: lock.id });
      expect(ideas.length).toBeGreaterThan(0);
      ideas.forEach((o) => expect(o.pieces.map((p) => p.id)).toContain(lock.id));
    }
  });

  it("swaps a piece for others in the same slot, best first", () => {
    const [idea] = suggestOutfits(closet, "Jason", occasion("street"), 4);
    const shoes = idea.pieces.find((p) => p.slot === "shoes")!;
    const options = swapOptions(idea, shoes.id, closet, occasion("street"));
    expect(options.length).toBe(1);
    expect(options[0].pieces.filter((p) => p.slot === "shoes").map((p) => p.id)).not.toContain(shoes.id);
    expect(options[0].pieces.length).toBe(idea.pieces.length);
  });

  it("themes: monochrome, tourist and clash do what they say", () => {
    const mono = suggestOutfits(closet, "Jason", occasion("mono"), 1)[0];
    const colours = mono.pieces.map((p) => p.colour);
    expect(Math.max(...colours.map((c) => colours.filter((x) => x === c).length)) / colours.length).toBeGreaterThanOrEqual(0.6);
    const tourist = suggestOutfits(closet, "Jason", occasion("tourist"), 1)[0];
    expect(tourist.pieces.map((p) => p.name)).toEqual(expect.arrayContaining(["Hawaiian shirt", "khaki shorts"]));
    const clash = suggestOutfits(closet, "Jason", occasion("clash"), 1)[0];
    expect(new Set(clash.pieces.map((p) => p.colour).filter((c) => !["black", "white", "grey", "navy", "beige", "brown", "denim"].includes(c))).size).toBeGreaterThanOrEqual(2);
  });

  it("favourites get picked; what was worn lately rests", () => {
    const fav = closet.map((i) => (i.name === "black hoodie" ? { ...i, favourite: true } : i));
    const picks = suggestOutfits(fav, "Jason", occasion("street"), 1).flatMap((o) => o.pieces.map((p) => p.name));
    expect(picks).toContain("black hoodie");

    const worn = closet.map((i) => (["white tee", "blue jeans"].includes(i.name) ? { ...i, wornAt: "2026-12-01T20:00:00.000Z" } : i));
    const recent = recentlyWorn(worn);
    expect(recent.size).toBe(2);
    const [first] = suggestOutfits(worn, "Jason", occasion("street"), 1, 1, { recent });
    expect(first.pieces.some((p) => recent.has(p.id))).toBe(false);
  });

  it("suggests everyday basics that would help most", () => {
    const sparse = [item("Jason", "white tee"), item("Jason", "black jeans")];
    const ideas = buyNext(sparse, "Jason");
    expect(ideas.length).toBeGreaterThan(0);
    expect(ideas.every((i) => i.helps.length > 0)).toBe(true);
    expect(ideas.map((i) => i.name)).not.toContain("white tee");
  });

  it("shares an outfit as plain text", () => {
    const [idea] = suggestOutfits(closet, "Lucia", occasion("night"), 1);
    const text = outfitText([idea], occasion("night"));
    expect(text).toMatch(/^Night out fit\n\nLucia\n• /);
  });
});

describe("real outfits, not random ones", () => {
  // Imported here so the earlier suites stay focused on the basics.
  const realistic = async () => {
    const { faults } = await import("@/components/wardrobe/looks");
    const { kindOf } = await import("@/components/wardrobe/kinds");
    return { faults, kindOf };
  };
  let m = 1000;
  const piece = (who: Who, name: string): WardrobeItem => ({ id: `r${m++}`, who, name, ...guessItem(name) });

  it("knows what a piece is from its name", async () => {
    const { kindOf } = await realistic();
    const k = (name: string) => kindOf(piece("Lucia", name));
    expect(k("brown loafers")).toBe("loafers");
    expect(k("running shoes")).toBe("runners");
    expect(k("Hawaiian shirt")).toBe("campshirt");
    expect(k("white t-shirt")).toBe("tee");
    expect(k("denim jacket")).toBe("denimjacket");
    expect(k("denim shorts")).toBe("denimshorts");
    expect(k("white bikini top")).toBe("swimtop");
    expect(k("floral sundress")).toBe("sundress");
    expect(k("black clutch")).toBe("bag");
    expect(k("sports bra")).toBe("sportsbra");
    expect(piece("Lucia", "black clutch").slot).toBe("accessory");
  });

  it("flags combinations a stylist wouldn't put together", async () => {
    const { faults } = await realistic();
    const bad = (names: string[]) => faults(names.map((n) => piece("Jason", n))).reduce((t, f) => t + f.penalty, 0);
    expect(bad(["navy blazer", "grey hoodie", "grey joggers", "brown loafers"])).toBeGreaterThanOrEqual(8);
    expect(bad(["white tee", "black jeans", "slides"])).toBeGreaterThanOrEqual(5);
    expect(bad(["red bodysuit", "black leggings", "black heels"])).toBeGreaterThanOrEqual(5);
    expect(bad(["white bikini top", "white bikini bottoms", "black boots"])).toBeGreaterThanOrEqual(4);
    expect(bad(["black suit", "brown loafers"])).toBeGreaterThan(0);
    // …and leaves good ones alone.
    expect(bad(["navy polo", "khaki chinos", "brown loafers"])).toBe(0);
    expect(bad(["Hawaiian shirt", "khaki shorts", "slides"])).toBe(0);
    expect(bad(["black tee", "black jeans", "black boots", "black leather jacket"])).toBe(0);
  });

  const wardrobe = [
    ...["white tee", "black tee", "grey hoodie", "navy polo", "Hawaiian shirt", "white linen shirt", "blue jeans", "black jeans", "khaki chinos", "khaki shorts", "black cargo pants", "grey joggers", "swim trunks", "white sneakers", "black boots", "brown loafers", "slides", "running shoes", "black cap", "aviator sunglasses", "black leather jacket", "denim jacket", "navy blazer", "gold chain", "silver watch", "black suit"].map((n) => piece("Jason", n)),
    ...["white crop top", "black tank top", "white blouse", "red bodysuit", "denim shorts", "blue jeans", "black jeans", "black mini skirt", "black leggings", "black dress", "floral sundress", "red dress", "white bikini top", "white bikini bottoms", "white sneakers", "black heels", "white sandals", "black boots", "running shoes", "sun hat", "black sunglasses", "gold hoop earrings", "black leather jacket", "denim jacket", "black clutch", "sports bra"].map((n) => piece("Lucia", n)),
  ];

  it("every idea follows a named outfit formula and breaks no rules", async () => {
    const { faults } = await realistic();
    for (const who of ["Jason", "Lucia"] as Who[]) {
      for (const o of OCCASIONS) {
        const ideas = suggestOutfits(wardrobe, who, o, 1);
        expect(ideas.length, `${who} ${o.id}`).toBeGreaterThan(0);
        for (const idea of ideas) {
          expect(idea.title).toBeTruthy();
          const penalty = faults(idea.pieces).reduce((t, f) => t + f.penalty, 0);
          expect(penalty, `${who} ${o.id}: ${idea.pieces.map((p) => p.name).join(" + ")}`).toBeLessThan(2);
        }
      }
    }
  });

  it("picks the right formula for the occasion", () => {
    const first = (who: Who, id: string) => suggestOutfits(wardrobe, who, occasion(id), 1)[0];
    expect(first("Jason", "street").title).toBe("Streetwear");
    expect(first("Jason", "sporty").title).toBe("Athleisure");
    expect(first("Lucia", "night").title).toBe("Night-out dress");
    expect(["Sundress", "Beach day"]).toContain(first("Lucia", "beach").title);
    expect(first("Jason", "lowkey").pieces.every((p) => !["red", "print", "metallic"].includes(p.colour))).toBe(true);
  });

  it("is the same every time, and Shuffle pages through the rest", () => {
    const ids = (seed: number) => suggestOutfits(wardrobe, "Jason", occasion("any"), seed).map((o) => o.pieces.map((p) => p.id).join());
    expect(ids(1)).toEqual(ids(1));
    expect(ids(2)).not.toEqual(ids(1));
  });
});
