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
  s: Slot;
  p?: number;
  /** Jason can buy it too (Lucia-list rows). */
  j?: 1;
  /** Who it's for, when the source says ("J", "L"); Lucia-list rows omit it. */
  w?: "J" | "L";
  /** An authentic in-game image of this item (approved source only). */
  i?: string;
  /** The design shown in that image, when it differs from this row's. */
  pd?: string;
}

export interface CatalogueEntry {
  key: string;
  name: string;
  design: string;
  slot: Slot;
  price: number | null;
  who: Who[];
  image?: string;
  /** The design the image shows. */
  pictured?: string;
}

let loaded: Promise<CatalogueEntry[]> | null = null;

/** Loaded on demand (it's a sizeable list), once. */
export function loadCatalogue(): Promise<CatalogueEntry[]> {
  // The image catalogue (both characters, real in-game images) replaces the
  // name-only list once it has been imported with the source's permission.
  loaded ??= Promise.all([
    import("@/content/wardrobe/catalogue.json"),
    import("@/content/wardrobe/catalogue-images.json"),
    import("@/content/wardrobe/images-manifest.json"),
  ]).then(([names, images, manifest]) => {
    const withImages = images.default as CatalogueRow[];
    const library = (manifest.default as { images: Record<string, { file: string; pictured?: string; exactDesign: boolean }> }).images;
    return (withImages.length ? withImages : (names.default as CatalogueRow[])).map((row) => {
      const entry = toEntry(row);
      // Images stored in the app's own library (downloaded with permission) come first.
      const stored = library[`${row.w ?? (row.j ? "B" : "L")}|${row.n}|${row.d}`];
      return stored ? { ...entry, image: stored.file, pictured: stored.exactDesign ? row.d : stored.pictured ?? entry.pictured } : entry;
    });
  });
  return loaded;
}

/** Whether the catalogue in use carries authentic images (and so needs the source credit). */
export async function catalogueHasImages(): Promise<boolean> {
  return (await loadCatalogue()).some((e) => e.image);
}

export function toEntry(row: CatalogueRow): CatalogueEntry {
  let slot: Slot = row.s;
  // Accessories include hats and glasses: the name says which.
  if (row.s === "accessory") {
    const guess = guessItem(row.n).slot;
    if (guess === "hat" || guess === "glasses") slot = guess;
  }
  const who: Who[] = row.w === "J" ? ["Jason"] : row.w === "L" ? ["Lucia"] : row.j ? ["Lucia", "Jason"] : ["Lucia"];
  return {
    key: `${row.w ?? ""}${row.n}|${row.d}`,
    name: row.n,
    design: row.d,
    slot,
    price: row.p ?? null,
    who,
    ...(row.i ? { image: row.i, pictured: row.pd ?? row.d } : {}),
  };
}

/** The wardrobe name for a catalogue item: "777 Crop Top (Black)". */
export const itemName = (e: Pick<CatalogueEntry, "name" | "design">) => `${e.name} (${e.design})`;

/** A wardrobe item from a catalogue entry: slot from the catalogue, colour from the design. */
export function fromCatalogue(e: CatalogueEntry, who: Who): Omit<WardrobeItem, "id"> {
  const name = itemName(e);
  const guess = guessItem(`${e.design} ${e.name}`);
  return { who, name, slot: e.slot, colour: coloursIn(e.design)[0] ?? guess.colour, vibes: guess.vibes, ...(e.image ? { image: e.image } : {}) };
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
