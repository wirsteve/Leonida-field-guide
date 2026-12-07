import { describe, expect, it } from "vitest";
import { loadGuideDataset } from "@/content/guide";

// Chapter 3 order as the published lists give it (game8, GTA Playbook, Duuro; checked 2026-12-07).
const dataset = loadGuideDataset();
const ch3 = dataset.records.filter((r) => r.kind === "story-mission" && r.chapter === 3).sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
const titles = ch3.map((r) => r.public.name);
const before = (a: string, b: string) => expect(titles.indexOf(a), `${a} before ${b}`).toBeLessThan(titles.indexOf(b));

describe("Chapter 3 story order", () => {
  it("opens and closes as every source agrees", () => {
    expect(titles.slice(0, 6)).toEqual(["Welcome to Vice City", "Dealer's Choice", "Meet the Heders", "Dubious Provenance", "Mami Knows Best", "South Leonida Real Estate"]);
    expect(titles.at(-1)).toBe("The Cartel Heist");
    expect(titles.at(-2)).toBe("Bricked Up");
  });

  it("includes Tyrone, right before Here, Kitty Kitty, which it unlocks", () => {
    const tyrone = ch3.find((r) => r.public.name === "Tyrone")!;
    expect(tyrone).toBeDefined();
    expect(titles.indexOf("Here, Kitty Kitty")).toBe(titles.indexOf("Tyrone") + 1);
    expect(ch3.find((r) => r.public.name === "Here, Kitty Kitty")!.visibleWhen).toEqual({ completed: tyrone.id });
  });

  it("puts the bank thread before Ride or Die, and the Zorrusso job after Credit Check", () => {
    before("Security Expert", "Ride or Die");
    before("Credit Check", "Steal the Zorrusso for Randy");
    before("Car Service", "Top Billing");
    before("Crosstown Traffic", "Credit Check");
  });

  it("keeps every saved id (progress stays valid) and the finale needs all the others", () => {
    for (let n = 1; n <= 27; n++) expect(ch3.map((r) => r.id)).toContain(`story-3${String(n).padStart(2, "0")}`);
    const heist = ch3.at(-1)!;
    const needs = JSON.stringify(heist.visibleWhen);
    for (const r of ch3.slice(0, -1)) expect(needs).toContain(r.id);
  });
});
