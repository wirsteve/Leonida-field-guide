import type { WardrobeItem, WardrobeSlot as Slot, WardrobeWho as Who } from "@/contracts";
import { coloursIn, guessItem } from "./outfits";

/**
 * The in-game shop catalogue: real item names, designs and prices (from
 * community guide lists), with store names, unlockables and whole outfits
 * left out so nothing ahead of the player is named. Almost all of it is
 * Lucia's clothing; `j` marks items Jason can buy too.
 */
export interface CatalogueRow {
  n: string;
  d: string;
  s: "top" | "bottom" | "onepiece" | "shoes" | "outer" | "accessory";
  p?: number;
  j?: 1;
}

export interface CatalogueEntry {
  key: string;
  name: string;
  design: string;
  slot: Slot;
  price: number | null;
  who: Who[];
}

let loaded: Promise<CatalogueEntry[]> | null = null;

/** Loaded on demand (it's a sizeable list), once. */
export function loadCatalogue(): Promise<CatalogueEntry[]> {
  loaded ??= import("@/content/wardrobe/catalogue.json").then((m) => (m.default as CatalogueRow[]).map(toEntry));
  return loaded;
}

export function toEntry(row: CatalogueRow): CatalogueEntry {
  let slot: Slot = row.s;
  // Accessories include hats and glasses: the name says which.
  if (row.s === "accessory") {
    const guess = guessItem(row.n).slot;
    if (guess === "hat" || guess === "glasses") slot = guess;
  }
  return {
    key: `${row.n}|${row.d}`,
    name: row.n,
    design: row.d,
    slot,
    price: row.p ?? null,
    who: row.j ? ["Lucia", "Jason"] : ["Lucia"],
  };
}

/** The wardrobe name for a catalogue item: "777 Crop Top (Black)". */
export const itemName = (e: Pick<CatalogueEntry, "name" | "design">) => `${e.name} (${e.design})`;

/** A wardrobe item from a catalogue entry: slot from the catalogue, colour from the design. */
export function fromCatalogue(e: CatalogueEntry, who: Who): Omit<WardrobeItem, "id"> {
  const name = itemName(e);
  const guess = guessItem(`${e.design} ${e.name}`);
  return { who, name, slot: e.slot, colour: coloursIn(e.design)[0] ?? guess.colour, vibes: guess.vibes };
}

export const CATALOGUE_GROUPS: { id: "all" | Slot | "extras"; label: string; slots: Slot[] }[] = [
  { id: "all", label: "Everything", slots: [] },
  { id: "top", label: "Tops", slots: ["top"] },
  { id: "bottom", label: "Bottoms", slots: ["bottom"] },
  { id: "onepiece", label: "Dresses & sets", slots: ["onepiece"] },
  { id: "shoes", label: "Shoes", slots: ["shoes"] },
  { id: "outer", label: "Jackets", slots: ["outer"] },
  { id: "extras", label: "Hats, glasses & more", slots: ["hat", "glasses", "accessory"] },
];

/** Search by words in the name or design ("black crop", "jersey"). */
export function searchCatalogue(entries: CatalogueEntry[], who: Who, query: string, group: (typeof CATALOGUE_GROUPS)[number]["id"]): CatalogueEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const slots = CATALOGUE_GROUPS.find((g) => g.id === group)?.slots ?? [];
  return entries.filter((e) => {
    if (!e.who.includes(who)) return false;
    if (slots.length && !slots.includes(e.slot)) return false;
    const hay = `${e.name} ${e.design}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
