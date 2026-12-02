import type { WardrobeColour as Colour, WardrobeItem, WardrobeOccasion as OccasionId, WardrobeSlot as Slot, WardrobeWho as Who } from "@/contracts";
import { kindInfo, kindOf, type Kind } from "./kinds";

/**
 * Outfit formulas: the combinations stylists actually reach for (clean
 * basics, all black, a camp shirt with shorts, a night-out dress…). Each look
 * says which kinds of piece fill each slot, which extras suit it, and when it
 * fits. Ideas are built from these, so they read like real outfits.
 */
export interface Need {
  slot: Slot;
  kinds: Kind[];
  colours?: Colour[];
}

export interface Look {
  id: string;
  name: string;
  blurb: string;
  occasions: OccasionId[];
  /** Ways to fill the core of the look (each a set of needs). */
  variants: Need[][];
  /** Extras that suit this look (kinds per slot). */
  extras: Partial<Record<Slot, Kind[]>>;
  maxExtras: number;
  /** Colours extras must keep to (an all-black look keeps its jacket black). */
  extraColours?: Colour[];
  /** Only for one character (most looks suit both). */
  who?: Who;
}

const TOPS_CASUAL: Kind[] = ["tee", "graphictee", "polo", "tank", "crop"];
const SHADES: Kind[] = ["sunglasses"];
const JEWELLERY: Kind[] = ["chain", "watch", "earrings", "bracelet", "ring"];

export const LOOKS: Look[] = [
  {
    id: "clean-basics",
    name: "Clean basics",
    blurb: "Simple basics that fit well, with clean sneakers: the outfit that never misses.",
    occasions: ["any", "street", "lowkey", "photo"],
    variants: [
      [
        { slot: "top", kinds: ["tee", "polo", "tank", "knit", "sweatshirt"] },
        { slot: "bottom", kinds: ["jeans", "chinos"] },
        { slot: "shoes", kinds: ["sneakers"] },
      ],
    ],
    extras: { outer: ["denimjacket", "bomber", "overshirt", "leatherjacket"], glasses: SHADES, accessory: ["watch", "chain", "earrings"], hat: ["cap"] },
    maxExtras: 2,
  },
  {
    id: "miami",
    name: "Miami camp shirt",
    blurb: "Holiday mode, but sharp: a breezy shirt does all the work.",
    occasions: ["beach", "tourist", "photo", "any", "street"],
    variants: [
      [
        { slot: "top", kinds: ["campshirt", "shirt"] },
        { slot: "bottom", kinds: ["shorts", "chinos", "denimshorts", "swimshorts"] },
        { slot: "shoes", kinds: ["sneakers", "loafers", "slides", "sandals"] },
      ],
    ],
    extras: { glasses: SHADES, accessory: ["chain", "watch", "bracelet"], hat: ["cap", "sunhat", "brimhat"] },
    maxExtras: 3,
  },
  {
    id: "miami-night",
    name: "Miami nights",
    blurb: "A breezy top, tailored trousers and smart shoes, with a little shine.",
    occasions: ["night", "photo"],
    variants: [
      [
        { slot: "top", kinds: ["campshirt", "shirt", "polo", "knit"] },
        { slot: "bottom", kinds: ["chinos", "trousers"] },
        { slot: "shoes", kinds: ["loafers", "dressshoes"] },
      ],
    ],
    extras: { accessory: ["chain", "watch", "bracelet", "ring", "belt"], glasses: SHADES, outer: ["blazer"] },
    maxExtras: 2,
  },
  {
    id: "beach-day",
    name: "Beach day",
    blurb: "Swimwear and easy shoes: nothing that minds getting wet.",
    occasions: ["beach", "tourist", "photo"],
    variants: [
      [
        { slot: "top", kinds: ["swimtop"] },
        { slot: "bottom", kinds: ["swimbottom", "denimshorts", "shorts", "skirt"] },
        { slot: "shoes", kinds: ["slides", "sandals"] },
      ],
      [
        { slot: "onepiece", kinds: ["swimsuit"] },
        { slot: "shoes", kinds: ["slides", "sandals"] },
      ],
      [
        { slot: "top", kinds: ["tank", "tee", "campshirt"] },
        { slot: "bottom", kinds: ["swimshorts"] },
        { slot: "shoes", kinds: ["slides", "sandals"] },
      ],
    ],
    extras: { glasses: SHADES, hat: ["sunhat", "cap"], accessory: ["chain", "earrings", "bracelet", "bag"] },
    maxExtras: 3,
  },
  {
    id: "summer-shorts",
    name: "Summer shorts",
    blurb: "Light layers and shorts: made for the heat.",
    occasions: ["beach", "street", "any", "tourist"],
    variants: [
      [
        { slot: "top", kinds: [...TOPS_CASUAL, "campshirt"] },
        { slot: "bottom", kinds: ["shorts", "denimshorts"] },
        { slot: "shoes", kinds: ["sneakers", "sandals", "slides"] },
      ],
    ],
    extras: { glasses: SHADES, hat: ["cap", "sunhat"], accessory: ["earrings", "chain", "watch", "bracelet", "bag"] },
    maxExtras: 2,
  },
  {
    id: "sundress",
    name: "Sundress",
    blurb: "Light and breezy, with easy shoes and a hat if the sun's out.",
    occasions: ["beach", "tourist", "any", "photo"],
    variants: [
      [
        { slot: "onepiece", kinds: ["sundress"] },
        { slot: "shoes", kinds: ["sandals", "sneakers", "slides"] },
      ],
    ],
    extras: { glasses: SHADES, hat: ["sunhat", "brimhat"], accessory: ["bag", "earrings", "bracelet"], outer: ["denimjacket"] },
    maxExtras: 3,
  },
  {
    id: "all-black",
    name: "All black",
    blurb: "Black from top to toe: sharp, easy and hard to get wrong.",
    occasions: ["night", "lowkey", "mono", "photo", "street", "any"],
    variants: [
      [
        { slot: "top", kinds: ["tee", "hoodie", "shirt", "knit", "polo", "bodysuit", "sweatshirt", "tank", "crop"], colours: ["black"] },
        { slot: "bottom", kinds: ["jeans", "cargo", "trousers", "chinos", "skirt"], colours: ["black"] },
        { slot: "shoes", kinds: ["boots", "workboots", "sneakers", "heels", "dressshoes", "loafers"], colours: ["black"] },
      ],
      [
        { slot: "onepiece", kinds: ["dress", "jumpsuit", "suit"], colours: ["black"] },
        { slot: "shoes", kinds: ["boots", "heels", "dressshoes", "loafers"], colours: ["black"] },
      ],
    ],
    extras: { outer: ["leatherjacket", "bomber", "blazer", "coat"], glasses: SHADES, accessory: [...JEWELLERY, "bag"], hat: ["cap", "beanie"] },
    maxExtras: 3,
    extraColours: ["black", "metallic", "grey"],
  },
  {
    id: "streetwear",
    name: "Streetwear",
    blurb: "Relaxed fit, sneakers and a bit of attitude.",
    occasions: ["street", "any", "photo"],
    variants: [
      [
        { slot: "top", kinds: ["hoodie", "graphictee", "tee", "jersey", "sweatshirt", "crop"] },
        { slot: "bottom", kinds: ["cargo", "joggers", "jeans"] },
        { slot: "shoes", kinds: ["sneakers", "runners", "workboots"] },
      ],
    ],
    extras: { hat: ["cap", "beanie", "sunhat"], accessory: ["chain", "backpack", "earrings"], glasses: SHADES, outer: ["bomber", "puffer", "denimjacket", "trackjacket", "leatherjacket"] },
    maxExtras: 3,
  },
  {
    id: "smart-night",
    name: "Smart night out",
    blurb: "Smart on top, tailored below, proper shoes.",
    occasions: ["night", "any"],
    variants: [
      [
        { slot: "top", kinds: ["shirt", "polo", "knit", "blouse"] },
        { slot: "bottom", kinds: ["trousers", "chinos", "jeans", "skirt"] },
        { slot: "shoes", kinds: ["loafers", "dressshoes", "boots", "heels"] },
      ],
    ],
    extras: { outer: ["blazer", "leatherjacket", "coat"], accessory: ["watch", "chain", "earrings", "bag", "belt", "ring"] },
    maxExtras: 2,
  },
  {
    id: "suited",
    name: "Suited up",
    blurb: "The suit does the work: smart shoes, a watch, nothing more needed.",
    occasions: ["night", "photo", "any"],
    variants: [
      [
        { slot: "onepiece", kinds: ["suit"] },
        { slot: "shoes", kinds: ["dressshoes", "loafers", "boots", "heels"] },
      ],
    ],
    extras: { accessory: ["watch", "ring", "chain", "earrings"], glasses: SHADES },
    maxExtras: 2,
  },
  {
    id: "night-dress",
    name: "Night-out dress",
    blurb: "One great dress, heels or boots, and a single piece of jewellery.",
    occasions: ["night", "photo", "any"],
    variants: [
      [
        { slot: "onepiece", kinds: ["dress", "jumpsuit"] },
        { slot: "shoes", kinds: ["heels", "boots", "sandals"] },
      ],
    ],
    extras: { accessory: ["earrings", "chain", "bag", "bracelet"], outer: ["leatherjacket", "blazer", "coat"] },
    maxExtras: 3,
  },
  {
    id: "going-out",
    name: "Going-out top",
    blurb: "A statement top, sleek bottoms, and heels or boots.",
    occasions: ["night", "photo"],
    variants: [
      [
        { slot: "top", kinds: ["bodysuit", "crop", "blouse", "tank"] },
        { slot: "bottom", kinds: ["skirt", "jeans", "trousers"] },
        { slot: "shoes", kinds: ["heels", "boots"] },
      ],
    ],
    extras: { accessory: ["earrings", "bag", "chain", "bracelet"], outer: ["leatherjacket", "blazer"] },
    maxExtras: 2,
  },
  {
    id: "athleisure",
    name: "Athleisure",
    blurb: "Sporty pieces that work together: built to move.",
    occasions: ["sporty", "street", "any"],
    variants: [
      [
        { slot: "top", kinds: ["tee", "tank", "jersey", "sportsbra", "hoodie", "sweatshirt", "crop"] },
        { slot: "bottom", kinds: ["joggers", "leggings", "shorts"] },
        { slot: "shoes", kinds: ["runners", "sneakers"] },
      ],
      [
        { slot: "onepiece", kinds: ["tracksuit"] },
        { slot: "shoes", kinds: ["runners", "sneakers"] },
      ],
    ],
    extras: { hat: ["cap", "beanie"], outer: ["trackjacket"], accessory: ["backpack", "watch"], glasses: SHADES },
    maxExtras: 2,
  },
  {
    id: "workwear",
    name: "Workwear",
    blurb: "Sturdy layers in muted colours: practical, and nobody looks twice.",
    occasions: ["lowkey", "street", "any"],
    variants: [
      [
        { slot: "top", kinds: ["tee", "hoodie", "sweatshirt", "knit"] },
        { slot: "bottom", kinds: ["cargo", "jeans", "trousers"] },
        { slot: "shoes", kinds: ["workboots", "boots"] },
      ],
      [
        { slot: "onepiece", kinds: ["overalls"] },
        { slot: "shoes", kinds: ["workboots", "boots"] },
      ],
    ],
    extras: { outer: ["overshirt", "vest", "bomber", "denimjacket", "leatherjacket"], hat: ["beanie", "cap"], accessory: ["gloves", "watch"], glasses: SHADES },
    maxExtras: 3,
  },
  {
    id: "off-duty",
    name: "Off-duty",
    blurb: "Jeans, a simple top, and boots or sneakers: easy and put together.",
    occasions: ["any", "street"],
    variants: [
      [
        { slot: "top", kinds: ["tee", "tank", "knit", "crop", "shirt", "bodysuit"] },
        { slot: "bottom", kinds: ["jeans"] },
        { slot: "shoes", kinds: ["boots", "sneakers"] },
      ],
    ],
    extras: { outer: ["leatherjacket", "denimjacket", "bomber", "coat"], glasses: SHADES, accessory: ["bag", "earrings", "watch"] },
    maxExtras: 3,
  },
];

/** Themes use every look (with the theme's own scoring), plus "Easy mix". */
const THEME_ALL = new Set<OccasionId>(["mono", "clash"]);

export function looksFor(occasion: OccasionId): Look[] {
  // Monochrome is an everyday-clothes theme: swimwear doesn't count.
  if (occasion === "mono") return LOOKS.filter((l) => l.id !== "beach-day");
  if (THEME_ALL.has(occasion)) return LOOKS;
  return LOOKS.filter((l) => l.occasions.includes(occasion));
}

// ── Coherence: the rules that make an outfit look like a real outfit ─────────

const HOT_BOTTOMS = new Set<Kind>(["shorts", "denimshorts", "swimshorts", "swimbottom"]);
const SWIM = new Set<Kind>(["swimtop", "swimbottom", "swimsuit", "swimshorts"]);
const BARE_LEG_OK = new Set<Kind>(["shorts", "denimshorts", "swimshorts", "swimbottom", "skirt", "sundress", "dress", "swimsuit", "jumpsuit"]);
const SPORTY_BOTTOMS = new Set<Kind>(["joggers", "leggings"]);
const CORE = new Set<Slot>(["top", "bottom", "onepiece", "shoes", "outer"]);

export interface Fault {
  penalty: number;
  text: string;
}

/** Formality, with a nudge for pieces that dress up (black jeans, white sneakers). */
function formalityOf(item: WardrobeItem, kind: Kind): number {
  const base = kindInfo(kind).formality;
  if (kind === "jeans" && (item.colour === "black" || item.colour === "navy")) return 1.5;
  if (kind === "sneakers" && item.colour === "white") return 1.5;
  return base;
}

/**
 * Problems a stylist would point out: mixed dress codes, sandals with long
 * trousers, a blazer over a hoodie, winter pieces with swimwear, too much
 * jewellery. Each costs points; the worst one becomes advice.
 */
export function faults(pieces: WardrobeItem[]): Fault[] {
  const out: Fault[] = [];
  const k = new Map(pieces.map((p) => [p.id, kindOf(p)]));
  const kinds = new Set(k.values());
  const kindIn = (slot: Slot) => pieces.filter((p) => p.slot === slot).map((p) => k.get(p.id)!);
  const bottom = kindIn("bottom")[0];
  const onepiece = kindIn("onepiece")[0];
  const shoes = kindIn("shoes")[0];
  const top = kindIn("top")[0];
  const legs = bottom ?? onepiece;

  // Dress code.
  const core = pieces.filter((p) => CORE.has(p.slot));
  const levels = core.map((p) => formalityOf(p, k.get(p.id)!));
  const spread = levels.length ? Math.max(...levels) - Math.min(...levels) : 0;
  if (spread > 1.5) out.push({ penalty: (spread - 1.5) * 4, text: "Mixes dressy and sporty pieces." });

  // Shoes.
  if (shoes && (shoes === "slides" || shoes === "sandals") && legs && !BARE_LEG_OK.has(legs)) out.push({ penalty: 5, text: "Sandals want shorts, a skirt or a dress." });
  if (shoes === "heels" && legs && (SPORTY_BOTTOMS.has(legs) || legs === "cargo" || legs === "tracksuit" || SWIM.has(legs))) out.push({ penalty: 5, text: "Heels clash with sporty bottoms." });
  if ((shoes === "loafers" || shoes === "dressshoes") && legs && (SPORTY_BOTTOMS.has(legs) || legs === "tracksuit" || SWIM.has(legs) || legs === "cargo")) out.push({ penalty: 5, text: "Smart shoes need smarter trousers." });
  if (shoes === "dressshoes" && legs && HOT_BOTTOMS.has(legs)) out.push({ penalty: 3, text: "Dress shoes and shorts don't mix." });
  if (shoes === "runners" && legs && (legs === "suit" || legs === "dress" || legs === "trousers" || legs === "skirt" || legs === "chinos")) out.push({ penalty: 3, text: "Running shoes are for sporty outfits." });
  if ((shoes === "workboots" || shoes === "boots") && legs && SWIM.has(legs)) out.push({ penalty: 5, text: "Boots and swimwear don't mix." });
  if (shoes === "workboots" && legs && (legs === "suit" || legs === "dress")) out.push({ penalty: 3, text: "Work boots fight a dressy look." });

  // Swimwear.
  const swim = pieces.some((p) => SWIM.has(k.get(p.id)!));
  if (swim) {
    if (shoes && !(shoes === "slides" || shoes === "sandals")) out.push({ penalty: 4, text: "Swimwear wants slides or sandals." });
    if (pieces.some((p) => p.slot === "outer")) out.push({ penalty: 4, text: "Leave the jacket at home on a beach day." });
    if (top === "swimtop" && bottom && !(HOT_BOTTOMS.has(bottom) || bottom === "skirt")) out.push({ penalty: 6, text: "A bikini top needs bikini bottoms, shorts or a skirt." });
    if (bottom === "swimbottom" && top && !(top === "swimtop" || top === "tank" || top === "crop" || top === "campshirt")) out.push({ penalty: 4, text: "Bikini bottoms want a light top." });
  }

  // Layers.
  const outer = kindIn("outer")[0];
  if (outer === "blazer" && top && ["hoodie", "sweatshirt", "jersey", "tank", "swimtop", "sportsbra", "graphictee"].includes(top)) out.push({ penalty: 4, text: "A blazer wants a shirt or a plain tee under it." });
  if (outer === "blazer" && legs && (SPORTY_BOTTOMS.has(legs) || legs === "cargo" || HOT_BOTTOMS.has(legs))) out.push({ penalty: 3, text: "A blazer needs trousers or jeans." });
  if (outer && top === "hoodie" && outer !== "leatherjacket" && outer !== "denimjacket" && outer !== "bomber" && outer !== "puffer") out.push({ penalty: 2, text: "That jacket sits awkwardly over a hoodie." });
  if (outer === "denimjacket" && bottom === "jeans" && pieces.some((p) => p.slot === "bottom" && p.colour === "denim") && pieces.some((p) => p.slot === "outer" && p.colour === "denim")) {
    out.push({ penalty: 1.5, text: "Double denim is hard to pull off." });
  }

  // Heat: winter pieces don't go with summer ones.
  const summer = pieces.some((p) => kindInfo(k.get(p.id)!).heat === "hot" && (p.slot === "bottom" || p.slot === "onepiece" || p.slot === "shoes"));
  if (summer) {
    for (const p of pieces) {
      const kind = k.get(p.id)!;
      if (kindInfo(kind).heat !== "warm") continue;
      if (kind === "hoodie" && (bottom === "shorts" || bottom === "denimshorts")) continue; // hoodie and shorts is a real look
      out.push({ penalty: 3, text: `A ${p.name} is too warm with summer pieces.` });
    }
  }
  if (kinds.has("sunhat") && !summer && !swim) out.push({ penalty: 2, text: "Save the sun hat for a hot-weather outfit." });

  // Jewellery: one or two pieces, metals that match.
  const accessories = pieces.filter((p) => p.slot === "accessory");
  if (accessories.length > 2) out.push({ penalty: (accessories.length - 2) * 2, text: "Too many accessories: keep one or two." });
  const names = accessories.map((a) => a.name.toLowerCase()).join(" ");
  if (/\bgold\b/.test(names) && /\bsilver\b/.test(names)) out.push({ penalty: 1, text: "Gold and silver together: pick one metal." });

  // Shoes should tie in: neutral, or a colour that appears elsewhere.
  const shoe = pieces.find((p) => p.slot === "shoes");
  if (shoe && !["black", "white", "grey", "navy", "beige", "brown", "denim", "metallic"].includes(shoe.colour) && !pieces.some((p) => p !== shoe && p.colour === shoe.colour)) {
    out.push({ penalty: 1, text: `The ${shoe.name} don't tie in with anything else.` });
  }
  if (shoe?.colour === "brown" && pieces.some((p) => (p.slot === "bottom" || p.slot === "onepiece") && p.colour === "black")) {
    out.push({ penalty: 2.5, text: "Brown shoes fight black trousers: go black." });
  }

  return out;
}
