import { describe, expect, it } from "vitest";
import rows from "@/content/wardrobe/catalogue.json";
import { loadGuideDataset, loadSpoilerTitles } from "@/content/guide";
import { fromCatalogue, itemName, searchCatalogue, toEntry, type CatalogueRow } from "@/components/wardrobe/catalogue";
import { coloursIn, kindOf, OCCASIONS, rankOutfits } from "@/components/wardrobe/outfits";
import { faults } from "@/components/wardrobe/looks";

const entries = (rows as CatalogueRow[]).map(toEntry);

describe("shop catalogue", () => {
  it("has real items with a slot and a design, and nothing unlock-only", () => {
    expect(entries.length).toBeGreaterThan(900);
    for (const e of entries) {
      expect(e.name.length).toBeGreaterThan(1);
      expect(e.design.length).toBeGreaterThan(1);
      expect(["hat", "glasses", "top", "outer", "bottom", "onepiece", "shoes", "accessory"]).toContain(e.slot);
    }
    expect(new Set(entries.map((e) => e.key)).size).toBe(entries.length);
  });

  it("never names a story mission (it's browsable at any point)", () => {
    const dataset = loadGuideDataset();
    const titles = [
      ...dataset.records.filter((r) => r.kind === "story-mission").map((r) => r.public.name),
      ...Object.values(loadSpoilerTitles() as Record<string, string>),
    ]
      .map((t) => t.toLowerCase())
      .filter((t) => t.length >= 6);
    const text = (rows as CatalogueRow[]).map((r) => `${r.n} ${r.d}`.toLowerCase());
    for (const title of titles) expect(text.some((t) => t.includes(title)), title).toBe(false);
    // No store names either (some are places).
    expect(JSON.stringify(rows)).not.toMatch(/"shops"|"shop"/);
  });

  it("reads colours from the design, in order", () => {
    expect(coloursIn("Ivory & Black")).toEqual(["white", "black"]);
    expect(coloursIn("Navy & Green Tiger Camo")[0]).toBe("print");
    expect(coloursIn("Red & Navy")).toEqual(["red", "navy"]);
  });

  it("turns an entry into a wardrobe item with the right slot, kind and colour", () => {
    const find = (n: string) => entries.find((e) => e.name === n)!;
    const crop = fromCatalogue(find("777 Crop Top"), "Lucia");
    expect(crop.slot).toBe("top");
    expect(kindOf(crop)).toBe("crop");
    const shades = find("Oval Shades");
    expect(shades.slot).toBe("glasses");
    const cap = entries.find((e) => / Cap$/.test(e.name))!;
    expect(cap.slot).toBe("hat");
    expect(itemName({ name: "777 Crop Top", design: "Black" })).toBe("777 Crop Top (Black)");
  });

  it("searches by name and design, per character", () => {
    expect(searchCatalogue(entries, "Lucia", "black crop", "all").every((e) => /crop/i.test(e.name) && /black/i.test(`${e.name} ${e.design}`))).toBe(true);
    const jason = searchCatalogue(entries, "Jason", "", "all");
    expect(jason.length).toBeGreaterThan(10);
    expect(jason.length).toBeLessThan(entries.length / 4);
    expect(searchCatalogue(entries, "Lucia", "", "shoes").every((e) => e.slot === "shoes")).toBe(true);
  });

  it("builds clean outfits from catalogue pieces, quickly", () => {
    const items = entries.filter((_, i) => i % 9 === 0).map((e, i) => ({ id: `c${i}`, ...fromCatalogue(e, "Lucia") }));
    for (const o of OCCASIONS) {
      const started = performance.now();
      const ideas = rankOutfits(items, "Lucia", o, {}, 3);
      expect(performance.now() - started, o.id).toBeLessThan(2500);
      for (const idea of ideas) expect(faults(idea.pieces).reduce((t, f) => t + f.penalty, 0), `${o.id}: ${idea.pieces.map((p) => p.name).join(" + ")}`).toBeLessThan(2);
    }
  });
});
