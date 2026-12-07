/**
 * Outfit ideas from clothes the player owns in the game. Pure rules, no AI and
 * no catalogue: the player types what they own, we guess the slot, colour and
 * vibe from the name, and score combinations with simple styling rules.
 */

import type {
  SavedLook,
  Wardrobe,
  WardrobeColour as Colour,
  WardrobeItem,
  WardrobeOccasion as OccasionId,
  WardrobeSlot as Slot,
  WardrobeVibe as Vibe,
  WardrobeWho as Who,
} from "@/contracts";

import { KINDS, kindOf as rawKindOf, type Kind } from "./kinds";
import { faults, looksFor, type Look } from "./looks";

export type { Colour, OccasionId, SavedLook, Slot, Vibe, Wardrobe, WardrobeItem, Who };

/** Kinds are looked up a lot while scoring; cache by slot and name. */
const kindCache = new Map<string, Kind>();
export function kindOf(item: Pick<WardrobeItem, "name" | "slot">): Kind {
  const key = `${item.slot}|${item.name}`;
  let k = kindCache.get(key);
  if (!k) {
    k = rawKindOf(item);
    kindCache.set(key, k);
  }
  return k;
}
export const WHO: Who[] = ["Jason", "Lucia"];

export const SLOTS: { id: Slot; label: string }[] = [
  { id: "hat", label: "Hat" },
  { id: "glasses", label: "Glasses" },
  { id: "top", label: "Top" },
  { id: "outer", label: "Jacket" },
  { id: "bottom", label: "Bottoms" },
  { id: "onepiece", label: "One-piece" },
  { id: "shoes", label: "Shoes" },
  { id: "accessory", label: "Accessory" },
];
export const SLOT_LABEL = Object.fromEntries(SLOTS.map((s) => [s.id, s.label])) as Record<Slot, string>;

export const COLOURS: { id: Colour; label: string; swatch: string }[] = [
  { id: "black", label: "Black", swatch: "#111111" },
  { id: "white", label: "White", swatch: "#f4f1ea" },
  { id: "grey", label: "Grey", swatch: "#8a8a8a" },
  { id: "navy", label: "Navy", swatch: "#1f2b4d" },
  { id: "beige", label: "Beige / tan", swatch: "#cdb38b" },
  { id: "brown", label: "Brown", swatch: "#6b4428" },
  { id: "denim", label: "Denim", swatch: "#4a6b94" },
  { id: "red", label: "Red", swatch: "#d23b3b" },
  { id: "orange", label: "Orange", swatch: "#ec7a2d" },
  { id: "yellow", label: "Yellow", swatch: "#f0c83a" },
  { id: "green", label: "Green", swatch: "#3f8a4d" },
  { id: "teal", label: "Teal", swatch: "#1f9e98" },
  { id: "blue", label: "Blue", swatch: "#2f6fe0" },
  { id: "purple", label: "Purple", swatch: "#8b4fc9" },
  { id: "pink", label: "Pink", swatch: "#ec6aa8" },
  { id: "print", label: "Print / pattern", swatch: "conic-gradient(#ec7a2d 0 25%, #1f9e98 0 50%, #f0c83a 0 75%, #ec6aa8 0)" },
  { id: "metallic", label: "Gold / silver", swatch: "linear-gradient(135deg, #f3d77a, #a8a8a8)" },
];
export const COLOUR_LABEL = Object.fromEntries(COLOURS.map((c) => [c.id, c.label])) as Record<Colour, string>;

export const VIBES: { id: Vibe; label: string }[] = [
  { id: "casual", label: "Casual" },
  { id: "beach", label: "Beach" },
  { id: "street", label: "Street" },
  { id: "smart", label: "Smart" },
  { id: "sporty", label: "Sporty" },
  { id: "tactical", label: "Tactical" },
  { id: "flashy", label: "Flashy" },
];




export const EMPTY_WARDROBE: Wardrobe = { items: [], looks: [] };

// ── Guessing from a name ────────────────────────────────────────────────────

const SLOT_WORDS: Record<Slot, string[]> = {
  hat: ["hat", "cap", "beanie", "bucket", "visor", "fedora", "snapback", "beret", "helmet", "headband", "durag", "trucker"],
  glasses: ["glasses", "sunglasses", "shades", "aviators", "sunnies", "goggles"],
  top: ["shirt", "tee", "t-shirt", "tshirt", "tank", "top", "polo", "hoodie", "sweater", "sweatshirt", "jersey", "blouse", "crop", "button-up", "camisole", "cami", "henley", "turtleneck", "bikini top", "bra", "vest top", "singlet", "corset"],
  outer: ["jacket", "coat", "blazer", "bomber", "windbreaker", "cardigan", "parka", "puffer", "trench", "vest", "gilet", "kimono", "overshirt", "flannel"],
  bottom: ["jeans", "pants", "trousers", "shorts", "skirt", "cargos", "cargo", "joggers", "leggings", "chinos", "sweatpants", "slacks", "trunks", "bikini bottoms"],
  onepiece: ["dress", "jumpsuit", "romper", "suit", "overalls", "tracksuit", "swimsuit", "one-piece", "onesie", "coveralls", "gown", "playsuit"],
  shoes: ["shoes", "sneakers", "trainers", "boots", "heels", "sandals", "flip-flops", "flip flops", "slides", "loafers", "kicks", "pumps", "wedges", "high-tops", "slippers", "oxfords", "runners"],
  accessory: ["chain", "necklace", "watch", "bag", "purse", "earrings", "bracelet", "ring", "belt", "gloves", "mask", "bandana", "scarf", "backpack", "grills", "anklet", "tie", "choker"],
};

export const COLOUR_WORDS: [Colour, string[]][] = [
  ["print", ["floral", "hawaiian", "camo", "leopard", "zebra", "plaid", "tartan", "striped", "stripe", "stripes", "graphic", "tie-dye", "tie dye", "paisley", "print", "pattern", "checked", "checkered", "check", "flannel", "snakeskin", "cheetah", "tiger", "houndstooth", "polka", "animal", "argyle", "gingham"]],
  ["metallic", ["gold", "silver", "chrome", "sequin", "glitter", "metallic", "rhinestone", "bronze", "rose gold", "platinum"]],
  ["black", ["black", "jet", "onyx", "monochrome", "ebony"]],
  ["white", ["white", "ivory", "cream", "off-white", "bone", "ecru", "pearl", "chalk", "snow"]],
  ["grey", ["grey", "gray", "charcoal", "heather", "ash", "slate", "pewter", "storm", "graphite", "smoke"]],
  ["navy", ["navy", "midnight", "indigo", "ink"]],
  ["beige", ["beige", "tan", "khaki", "sand", "sandstone", "camel", "stone", "nude", "taupe", "oat", "oatmeal", "biscuit", "wheat"]],
  ["brown", ["brown", "chocolate", "mocha", "leather", "suede", "cognac", "rust", "cinnamon", "cedar", "caramel", "coffee", "espresso", "walnut", "mahogany", "copper", "tobacco"]],
  ["red", ["red", "maroon", "burgundy", "crimson", "wine", "cherry", "scarlet", "oxblood", "bordeaux", "brick"]],
  ["orange", ["orange", "peach", "coral", "tangerine", "neon orange", "flame", "apricot", "terracotta"]],
  ["yellow", ["yellow", "mustard", "lemon", "canary", "sunflower", "butter"]],
  ["green", ["green", "olive", "lime", "mint", "sage", "emerald", "forest", "army", "moss", "hunter", "jade", "khaki green"]],
  ["teal", ["teal", "turquoise", "aqua", "cyan", "seafoam"]],
  ["blue", ["blue", "royal", "cobalt", "sky", "baby blue", "electric blue", "sapphire", "azure", "denim blue"]],
  ["purple", ["purple", "lilac", "lavender", "violet", "plum", "mauve", "periwinkle", "aubergine", "berry"]],
  ["pink", ["pink", "magenta", "fuchsia", "rose", "blush", "hot pink", "bubblegum", "salmon"]],
  ["denim", ["denim", "jean", "jeans", "chambray"]],
];

/**
 * Colours named in a text, in the order they appear ("Ivory & Black" →
 * white, black). A print or pattern word puts "print" first.
 */
export function coloursIn(text: string): Colour[] {
  const t = ` ${text.toLowerCase().replace(/[^a-z0-9-]+/g, " ").trim()} `;
  const hits: { at: number; colour: Colour }[] = [];
  for (const [colour, words] of COLOUR_WORDS) {
    for (const w of words) {
      const at = t.indexOf(` ${w} `);
      if (at >= 0) hits.push({ at, colour });
    }
  }
  hits.sort((a, b) => a.at - b.at);
  const ordered = [...new Set(hits.map((h) => h.colour))];
  return ordered.includes("print") ? ["print", ...ordered.filter((c) => c !== "print")] : ordered;
}

const VIBE_WORDS: Record<Vibe, string[]> = {
  casual: ["tee", "t-shirt", "jeans", "hoodie", "sweater", "cardigan", "chinos"],
  beach: ["hawaiian", "swim", "board", "flip", "sandals", "tank", "bikini", "trunks", "sun hat", "visor", "linen", "slides", "shorts", "floral", "sunglasses", "shades", "sunnies", "bucket"],
  street: ["sunglasses", "shades", "hoodie", "snapback", "sneakers", "cargo", "chain", "bucket", "joggers", "graphic", "durag", "high-tops", "bomber", "grills", "trucker", "kicks", "puffer"],
  smart: ["blazer", "suit", "loafers", "button-up", "chinos", "dress", "heels", "watch", "polo", "slacks", "trench", "oxfords", "tie", "pumps", "fedora", "gown"],
  sporty: ["track", "jersey", "joggers", "running", "gym", "leggings", "sweatpants", "windbreaker", "runners", "trainers", "headband", "sports", "basketball"],
  tactical: ["cargo", "combat", "boots", "gloves", "mask", "tactical", "balaclava", "camo", "utility", "work", "military", "army", "coveralls"],
  flashy: ["sequin", "gold", "metallic", "leopard", "neon", "chain", "fur", "glitter", "rhinestone", "snakeskin", "cheetah", "sparkle", "silk", "satin"],
};

/** Slot vocabulary: the general words plus every kind's words (loafers, clutch, sports bra…). */
const ALL_SLOT_WORDS = Object.fromEntries(
  (Object.keys(SLOT_WORDS) as Slot[]).map((slot) => [
    slot,
    [...new Set([...SLOT_WORDS[slot], ...Object.values(KINDS).filter((k) => k.slot === slot).flatMap((k) => k.words)])],
  ]),
) as Record<Slot, string[]>;

const tokens = (name: string) => ` ${name.toLowerCase().replace(/[^a-z0-9-]+/g, " ").trim()} `;
const has = (text: string, word: string) => text.includes(` ${word} `) || text.includes(` ${word}s `);

/** Best guess of slot, colour and vibes from a name like "red bucket hat". */
export function guessItem(name: string): { slot: Slot; colour: Colour; vibes: Vibe[] } {
  const text = tokens(name);
  // The last clothing word wins: "shirt dress" is a dress, "denim jacket" a jacket.
  let slot: Slot = "top";
  let end = -1;
  let length = 0;
  for (const [s, words] of Object.entries(ALL_SLOT_WORDS) as [Slot, string[]][]) {
    for (const w of words) {
      for (const form of [w, `${w}s`]) {
        const i = text.lastIndexOf(` ${form} `);
        if (i < 0) continue;
        const e = i + form.length;
        // Latest-ending word wins; on a tie, the longer phrase ("bikini top" over "top").
        if (e > end || (e === end && form.length > length)) {
          end = e;
          length = form.length;
          slot = s;
        }
      }
    }
  }
  let colour: Colour | null = null;
  for (const [c, words] of COLOUR_WORDS) {
    if (words.some((w) => has(text, w))) {
      // Denim only names the colour when nothing else does ("black jeans" are black).
      if (c === "denim" && colour) continue;
      colour = colour ?? c;
    }
  }
  const jeans = has(text, "jean") || has(text, "denim");
  if (!colour) colour = jeans ? "denim" : "black";
  // "Blue jeans" are just jeans: denim reads as a neutral.
  if (jeans && colour === "blue") colour = "denim";
  const vibes = (Object.entries(VIBE_WORDS) as [Vibe, string[]][]).filter(([, words]) => words.some((w) => has(text, w))).map(([v]) => v);
  if (colour === "metallic" && !vibes.includes("flashy")) vibes.push("flashy");
  return { slot, colour, vibes: vibes.length ? vibes : ["casual"] };
}

/** Split a pasted list ("red cap, white tee\nblack jeans") into item names. */
export function splitNames(text: string): string[] {
  return text
    .split(/[\n,;]+/)
    .map((s) => s.trim().replace(/^[-*•\d.)\s]+/, "").trim())
    .filter((s) => s.length > 0)
    .slice(0, 50);
}

// ── Occasions ───────────────────────────────────────────────────────────────

export interface Occasion {
  id: OccasionId;
  label: string;
  vibes: Vibe[];
  /** Shown when every piece fits the occasion. */
  fits: string;
}
export const OCCASIONS: Occasion[] = [
  { id: "any", label: "Surprise me", vibes: [], fits: "" },
  { id: "beach", label: "Beach day", vibes: ["beach", "casual"], fits: "Light and loose: every piece belongs at the beach." },
  { id: "night", label: "Night out", vibes: ["smart", "flashy", "street"], fits: "Every piece is night-out ready." },
  { id: "street", label: "Street style", vibes: ["street", "casual", "sporty"], fits: "Every piece has street credibility." },
  { id: "lowkey", label: "Low profile", vibes: ["tactical", "casual"], fits: "Practical pieces that don't draw the eye." },
  { id: "sporty", label: "Sporty", vibes: ["sporty", "street"], fits: "Built to move in." },
  { id: "photo", label: "Photo op", vibes: ["flashy", "beach", "street", "smart"], fits: "Every piece earns its place in the shot." },
  { id: "mono", label: "Monochrome", vibes: [], fits: "" },
  { id: "tourist", label: "Tourist", vibes: ["beach", "casual"], fits: "" },
  { id: "clash", label: "Clash on purpose", vibes: ["flashy", "street", "beach"], fits: "" },
];

/** Occasions are everyday dressing; themes are for fun and photos. */
export const THEME_IDS = new Set<OccasionId>(["mono", "tourist", "clash"]);

/** Extra scoring context: favourites, what was worn lately, a piece to build around. */
export interface StyleContext {
  accent?: Colour;
  recent?: Set<string>;
  lock?: string;
}

// ── Styling rules ───────────────────────────────────────────────────────────

const EXTRA = new Set<Slot>(["outer", "hat", "glasses", "accessory"]);
const WARM = /\b(hoodie|sweater|sweatshirt|jumper|coat|parka|puffer|boots|leggings|turtleneck|beanie|gloves|cardigan|scarf)s?\b/i;
const NEUTRAL = new Set<Colour>(["black", "white", "grey", "navy", "beige", "brown", "denim"]);
const BRIGHT = new Set<Colour>(["red", "orange", "yellow", "pink", "purple", "print", "metallic", "teal", "blue", "green"]);
const DARK = new Set<Colour>(["black", "grey", "navy", "brown"]);
/** Colour wheel order for "next to each other" (analogous) and "opposite" (complementary). */
const WHEEL: Colour[] = ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"];
const OPPOSITES: [Colour, Colour][] = [
  ["blue", "orange"],
  ["purple", "yellow"],
  ["pink", "green"],
  ["teal", "orange"],
  ["red", "teal"],
  ["teal", "pink"],
];

function hueRelation(a: Colour, b: Colour): "same" | "next" | "opposite" | "clash" {
  if (a === b) return "same";
  if (OPPOSITES.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return "opposite";
  const i = WHEEL.indexOf(a);
  const j = WHEEL.indexOf(b);
  const d = Math.min(Math.abs(i - j), WHEEL.length - Math.abs(i - j));
  return d === 1 ? "next" : "clash";
}

export interface Outfit {
  who: Who;
  pieces: WardrobeItem[];
  score: number;
  why: string[];
  /** The outfit formula it follows ("All black", "Miami camp shirt"…). */
  title?: string;
  /** The one thing a stylist would change, when something's off (after a swap, say). */
  tip?: string;
}

const ORDER: Slot[] = ["hat", "glasses", "outer", "top", "onepiece", "bottom", "shoes", "accessory"];
const sortPieces = (pieces: WardrobeItem[]) => [...pieces].sort((a, b) => ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot));

/** Score an outfit and explain the two or three rules that matter most. */
export function scoreOutfit(pieces: WardrobeItem[], occasion: Occasion, context: Colour | StyleContext = {}): { score: number; why: string[] } {
  const ctx: StyleContext = typeof context === "string" ? { accent: context } : context;
  const accent = ctx.accent;
  let score = 0;
  const notes: { weight: number; text: string }[] = [];
  const note = (weight: number, text: string) => notes.push({ weight, text });

  // Extras (jacket, hat, glasses, accessory) have to earn their place.
  score -= pieces.filter((p) => EXTRA.has(p.slot)).length * 1.5;

  // Vibe fit: pieces that suit the occasion count for it, ones that don't count against.
  if (occasion.vibes.length) {
    const fit = (p: WardrobeItem) => p.vibes.some((v) => occasion.vibes.includes(v));
    const fits = pieces.filter(fit).length;
    score += fits * 1 - (pieces.length - fits) * 0.75;
    if (fits === pieces.length && occasion.fits) note(2, occasion.fits);
  }
  if (occasion.id === "beach" || occasion.id === "tourist") {
    for (const p of pieces) {
      if (p.slot === "outer" || WARM.test(p.name)) score -= 4;
      if (p.vibes.includes("tactical") || p.vibes.includes("smart")) score -= 2;
    }
  }
  if (occasion.id === "night") {
    if (pieces.some((p) => p.vibes.includes("beach"))) score -= 2;
    // Shorts, swimwear and sun hats read as daytime.
    for (const p of pieces) {
      const k = kindOf(p);
      if (k === "shorts" || k === "denimshorts" || k === "swimshorts" || k === "swimbottom" || k === "sunhat" || k === "slides") score -= 4;
    }
  }

  // Colour.
  const hues = pieces.map((p) => p.colour).filter((c) => !NEUTRAL.has(c) && c !== "metallic" && c !== "print");
  const distinct = [...new Set(hues)];
  const prints = pieces.filter((p) => p.colour === "print").length;
  const metals = pieces.filter((p) => p.colour === "metallic").length;

  if (occasion.id === "clash") {
    // Everything the rules usually avoid, on purpose.
    score += distinct.length * 2.5 + prints * 3 + metals;
    const loud = distinct.length + prints + (metals ? 1 : 0);
    if (loud >= 2) note(4, `Loud on purpose: ${loud} colours, prints and shine fighting for attention.`);
    else note(1, "Add more colour or a print to really clash.");
  } else {
  if (prints > 1) {
    score -= 5;
  } else if (prints === 1) {
    if (distinct.length === 0) {
      score += 3;
      note(3, "One printed piece with plain colours around it, so the print does the talking.");
    } else if (distinct.length === 1) {
      score += 0;
    } else score -= 3;
  }

  if (distinct.length === 0 && prints === 0) {
    const dark = pieces.every((p) => DARK.has(p.colour));
    score += occasion.id === "lowkey" ? 4 : occasion.id === "photo" ? -1 : 1;
    note(occasion.id === "lowkey" ? 3 : 1, dark ? "All dark and plain: nothing stands out." : "Clean neutrals that always work.");
  } else if (distinct.length === 1) {
    const c = distinct[0];
    const echoes = hues.length;
    score += 3 + (echoes > 1 ? 2 : 0);
    note(
      3,
      echoes > 1
        ? `${COLOUR_LABEL[c]} repeats across ${echoes} pieces over a neutral base, so it looks planned.`
        : `A neutral base with one pop of ${COLOUR_LABEL[c].toLowerCase()}.`,
    );
  } else if (distinct.length === 2) {
    const rel = hueRelation(distinct[0], distinct[1]);
    if (rel === "opposite") {
      score += 2;
      note(2, `${COLOUR_LABEL[distinct[0]]} and ${COLOUR_LABEL[distinct[1]].toLowerCase()} sit opposite each other, so they pop.`);
    } else if (rel === "next") {
      score += 1;
      note(1, `${COLOUR_LABEL[distinct[0]]} and ${COLOUR_LABEL[distinct[1]].toLowerCase()} sit side by side, an easy pairing.`);
    } else score -= occasion.id === "photo" ? 0 : 3;
  } else if (distinct.length > 2) {
    score -= occasion.id === "photo" ? 1 : 5;
    if (occasion.id === "photo") note(1, "Loud on purpose: it's for the photo.");
  }

  if (metals === 1) {
    score += 1;
    note(1, "One metallic touch adds a bit of shine.");
  } else if (metals > 1) score += occasion.id === "night" || occasion.id === "photo" ? 1 : -2;
  }

  if (occasion.id === "mono") {
    // One colour head to toe (or nearly): the more pieces share it, the better.
    const counts = new Map<Colour, number>();
    pieces.forEach((p) => counts.set(p.colour, (counts.get(p.colour) ?? 0) + 1));
    const [top, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    const ratio = n / pieces.length;
    score += ratio * 10 - 4 - prints * 4;
    if (ratio === 1) note(5, `Head to toe ${COLOUR_LABEL[top].toLowerCase()}.`);
    else if (ratio >= 0.6) note(4, `Mostly ${COLOUR_LABEL[top].toLowerCase()}, with very little to break it up.`);
  }

  if (occasion.id === "tourist") {
    const printTop = pieces.some((p) => (p.slot === "top" || p.slot === "onepiece") && p.colour === "print");
    const shorts = pieces.some((p) => p.slot === "bottom" && /shorts|trunks/i.test(p.name));
    const sandals = pieces.some((p) => p.slot === "shoes" && /sandal|flip|slide/i.test(p.name));
    const hat = pieces.some((p) => p.slot === "hat");
    const shades = pieces.some((p) => p.slot === "glasses");
    const hits = [printTop, shorts, sandals, hat, shades].filter(Boolean).length;
    score += (printTop ? 3 : 0) + (shorts ? 2 : 0) + (sandals ? 2 : 0) + (hat ? 1.5 : 0) + (shades ? 1.5 : 0);
    if (hits >= 3) note(5, "Full holiday mode: all that's missing is a map held upside down.");
  }

  // Pieces that don't belong together (dress codes, sandals with trousers…).
  for (const f of faults(pieces)) score -= f.penalty;

  // Favourites get worn; what was worn last time rests.
  const favs = pieces.filter((p) => p.favourite);
  if (favs.length) {
    score += favs.length * 1.5;
    note(1, `Uses your favourite ${favs[0].name}.`);
  }
  if (ctx.recent) score -= pieces.filter((p) => ctx.recent!.has(p.id) && p.id !== ctx.lock).length * 2;

  if (occasion.id === "lowkey") {
    // Dark core pieces help; extras only need to not stand out.
    for (const p of pieces) score += BRIGHT.has(p.colour) ? -3 : DARK.has(p.colour) && !EXTRA.has(p.slot) ? 1 : 0;
  }
  if (occasion.id === "photo" && (distinct.length > 0 || prints > 0 || metals > 0)) score += 2;

  if (accent) {
    if (pieces.some((p) => p.colour === accent)) {
      score += 4;
      note(4, `The ${COLOUR_LABEL[accent].toLowerCase()} ties both looks together.`);
    } else score -= 2;
  }

  const why = notes
    .sort((a, b) => b.weight - a.weight)
    .map((n) => n.text)
    .filter((t, i, all) => all.indexOf(t) === i)
    .slice(0, 2);
  return { score, why };
}

export interface MissingPieces {
  who: Who;
  need: string[];
}

/** What's missing before outfit ideas are possible. */
export function missingPieces(items: WardrobeItem[], who: Who): MissingPieces | null {
  const mine = items.filter((i) => i.who === who);
  const hasBase = mine.some((i) => i.slot === "onepiece") || (mine.some((i) => i.slot === "top") && mine.some((i) => i.slot === "bottom"));
  if (hasBase) return null;
  const need: string[] = [];
  if (!mine.some((i) => i.slot === "top")) need.push("a top");
  if (!mine.some((i) => i.slot === "bottom")) need.push("some bottoms");
  return { who, need };
}

type Candidate = { pieces: WardrobeItem[]; score: number; look?: Look; penalty: number };

const LOOK_BONUS = 3;
const SHORTLIST = 24;
const totalPenalty = (pieces: WardrobeItem[]) => faults(pieces).reduce((n, f) => n + f.penalty, 0);

/** Add the extras that improve the outfit most, one at a time, up to `max`. */
function addExtras(pieces: WardrobeItem[], pool: WardrobeItem[], max: number, rate: (p: WardrobeItem[]) => number): { pieces: WardrobeItem[]; score: number } {
  let current = pieces;
  let score = rate(current);
  for (let round = 0; round < max; round++) {
    let best: { pieces: WardrobeItem[]; score: number } | null = null;
    let basePenalty: number | undefined;
    for (const extra of pool) {
      if (current.some((p) => p.slot === extra.slot && (p.slot !== "accessory" || p.id === extra.id))) continue;
      if (extra.slot === "accessory" && current.filter((p) => p.slot === "accessory").length >= 2) continue;
      const next = [...current, extra];
      const s = rate(next);
      if (!(s > score + 0.25 && (!best || s > best.score))) continue;
      // An extra never brings in a styling problem (a sun hat on a night out…).
      if (totalPenalty(next) > (basePenalty ??= totalPenalty(current))) continue;
      best = { pieces: next, score: s };
    }
    if (!best) break;
    current = best.pieces;
    score = best.score;
  }
  return { pieces: current, score };
}

/** Every outfit the looks can build from this wardrobe, scored. */
function lookCandidates(mine: WardrobeItem[], occasion: Occasion, ctx: StyleContext, locked?: WardrobeItem): Candidate[] {
  const out: Candidate[] = [];
  const ownsShoes = mine.some((i) => i.slot === "shoes");
  const lockedExtra = locked && EXTRA.has(locked.slot) ? locked : undefined;
  for (const look of looksFor(occasion.id)) {
    if (look.who && look.who !== mine[0]?.who) continue;
    // A look made for this occasion (listed first) edges out ones that merely suit it.
    const bonus = LOOK_BONUS + (look.occasions[0] === occasion.id ? 1.5 : 0);
    const rate = (p: WardrobeItem[]) => scoreOutfit(p, occasion, ctx).score + bonus;
    const pool = mine.filter((i) => {
      const kinds = look.extras[i.slot];
      // The shared accent (matching Jason & Lucia) is always allowed.
      if (look.extraColours && !look.extraColours.includes(i.colour) && i.colour !== ctx.accent) return false;
      return kinds?.includes(kindOf(i)) && i.id !== lockedExtra?.id;
    });
    for (const variant of look.variants) {
      const options = variant
        .map((need) => {
          let list = mine.filter((i) => i.slot === need.slot && need.kinds.includes(kindOf(i)) && (!need.colours || need.colours.includes(i.colour)));
          if (locked && locked.slot === need.slot) list = list.filter((i) => i.id === locked.id);
          return { need, list };
        })
        // No shoes at all in the wardrobe: ideas go without.
        .filter((o) => !(o.need.slot === "shoes" && !ownsShoes));
      if (options.some((o) => o.list.length === 0)) continue;
      let combos: WardrobeItem[][] = [[]];
      for (const o of options) {
        combos = combos.flatMap((c) => o.list.map((i) => [...c, i]));
        if (combos.length > 600) combos = combos.slice(0, 600);
      }
      // The look's signature pieces (listed first) make it more itself:
      // a hoodie and cargos say "streetwear" more than a tee and jeans.
      const signature = (base: WardrobeItem[]) =>
        base.reduce((n, item) => {
          const need = options.find((o) => o.need.slot === item.slot)?.need;
          return n + (need && need.kinds.slice(0, 2).includes(kindOf(item)) ? 0.75 : 0);
        }, 0);
      // Big wardrobes: score the bare outfits first and only dress up the
      // best ones with extras (keeps ideas instant with a full catalogue).
      const shortlist = combos.length > SHORTLIST
        ? combos
            .map((base) => ({ base, s: rate(lockedExtra ? [...base, lockedExtra] : base) + signature(base) }))
            .sort((a, b) => b.s - a.s)
            .slice(0, SHORTLIST)
            .map((x) => x.base)
        : combos;
      for (const base of shortlist) {
        const start = lockedExtra ? [...base, lockedExtra] : base;
        const { pieces, score } = addExtras(start, pool, look.maxExtras - (lockedExtra ? 1 : 0), rate);
        out.push({ pieces, score: score + signature(base), look, penalty: totalPenalty(pieces) });
      }
    }
  }
  return out;
}

/** Fallback when no look fits (an odd wardrobe, or building around an odd piece): best free mix. */
function mixCandidates(mine: WardrobeItem[], occasion: Occasion, ctx: StyleContext, locked?: WardrobeItem): Candidate[] {
  const by = (slot: Slot) => (locked?.slot === slot ? [locked] : mine.filter((i) => i.slot === slot));
  const onepieces = locked && (locked.slot === "top" || locked.slot === "bottom") ? [] : by("onepiece");
  const twoPiece = locked?.slot === "onepiece" ? [] : by("top").flatMap((t) => by("bottom").map((b) => [t, b]));
  const bases: WardrobeItem[][] = [...onepieces.map((o) => [o]), ...twoPiece];
  const shoes = by("shoes");
  const withShoes = (shoes.length ? bases.flatMap((b) => shoes.map((sh) => [...b, sh])) : bases).slice(0, 1500);
  const lockedExtra = locked && EXTRA.has(locked.slot) ? locked : undefined;
  const pool = mine.filter((i) => EXTRA.has(i.slot) && i.id !== lockedExtra?.id);
  const rate = (p: WardrobeItem[]) => scoreOutfit(p, occasion, ctx).score;
  return withShoes.map((base) => {
    const { pieces, score } = addExtras(lockedExtra ? [...base, lockedExtra] : base, pool, lockedExtra ? 1 : 2, rate);
    return { pieces, score, penalty: totalPenalty(pieces) };
  });
}

function differsEnough(a: WardrobeItem[], b: WardrobeItem[]): boolean {
  const ids = new Set(b.map((p) => p.id));
  const shared = a.filter((p) => ids.has(p.id)).length;
  return Math.max(a.length, b.length) - shared >= 2;
}

function toOutfit(who: Who, c: Candidate, occasion: Occasion, ctx: StyleContext): Outfit {
  const { score, why } = scoreOutfit(c.pieces, occasion, ctx);
  const worst = faults(c.pieces).sort((a, b) => b.penalty - a.penalty)[0];
  return {
    who,
    pieces: sortPieces(c.pieces),
    score,
    title: c.look?.name ?? "Easy mix",
    why: [...(c.look ? [c.look.blurb] : []), ...why].slice(0, 2),
    tip: worst && worst.penalty >= 2 ? worst.text : undefined,
  };
}

/**
 * Outfit ideas for one character, best first, built from real outfit formulas
 * (see looks.ts) and checked against styling rules. The first ideas come from
 * different formulas so they feel different; `seed` pages through the rest
 * (Shuffle), so there's no randomness: the same wardrobe gives the same ideas.
 */
export function rankOutfits(items: WardrobeItem[], who: Who, occasion: Occasion, context: StyleContext = {}, limit = 12): Outfit[] {
  const mine = items.filter((i) => i.who === who);
  const locked = context.lock ? mine.find((i) => i.id === context.lock) : undefined;
  let candidates = lookCandidates(mine, occasion, context, locked);
  if (locked) candidates = candidates.filter((c) => c.pieces.some((p) => p.id === locked.id));
  // Ideas a stylist would wince at are dropped while better ones exist.
  const spotless = candidates.filter((c) => c.penalty < 2);
  const clean = candidates.filter((c) => c.penalty < 4);
  candidates = spotless.length >= 3 ? spotless : clean.length ? clean : candidates;
  if (!candidates.length) candidates = mixCandidates(mine, occasion, context, locked);
  if (!candidates.length) return [];
  candidates.sort((a, b) => b.score - a.score);
  const top = candidates[0].score;
  // One idea per look first (variety), then the next-best of any look.
  const firsts = new Map<string, Candidate>();
  for (const c of candidates) if (c.look && !firsts.has(c.look.id)) firsts.set(c.look.id, c);
  const ordered = [...firsts.values(), ...candidates].filter((c) => c.score >= top - 10);
  const chosen: Candidate[] = [];
  for (const c of ordered) {
    if (chosen.length >= limit) break;
    if (chosen.includes(c) || !chosen.every((o) => differsEnough(o.pieces, c.pieces))) continue;
    chosen.push(c);
  }
  return chosen.map((c) => toOutfit(who, c, occasion, context));
}

/** A page of `count` ideas; `seed` (Shuffle) moves to the next page. */
export function suggestOutfits(
  items: WardrobeItem[],
  who: Who,
  occasion: Occasion,
  seed = 1,
  count = 3,
  context: Colour | (StyleContext & { exact?: boolean }) = {},
): Outfit[] {
  const ctx: StyleContext = typeof context === "string" ? { accent: context } : context;
  const ranked = rankOutfits(items, who, occasion, ctx, Math.max(12, count));
  if (!ranked.length) return [];
  const pages = Math.max(1, Math.ceil(ranked.length / count));
  const page = (((seed - 1) % pages) + pages) % pages;
  const slice = ranked.slice(page * count, page * count + count);
  // Short last page: top it up from the start so there are always `count` ideas.
  for (const o of ranked) {
    if (slice.length >= count) break;
    if (!slice.includes(o)) slice.push(o);
  }
  return slice;
}

/** The colour both characters could wear to match: owned by both, most wearable first. */
export function sharedAccent(items: WardrobeItem[]): Colour | null {
  const colours = (who: Who) => new Set(items.filter((i) => i.who === who).map((i) => i.colour));
  const jason = colours("Jason");
  const lucia = colours("Lucia");
  const shared = [...jason].filter((c) => lucia.has(c));
  const ranked = shared.sort((a, b) => Number(NEUTRAL.has(a)) - Number(NEUTRAL.has(b)) || Number(a === "print") - Number(b === "print"));
  return ranked[0] ?? null;
}

/** Merge two wardrobes (backup import): union by id, the newer copy wins on clashes. */
export function mergeWardrobes(local: Wardrobe, incoming: Wardrobe): Wardrobe {
  const items = new Map(local.items.map((i) => [i.id, i]));
  incoming.items.forEach((i) => items.set(i.id, i));
  const looks = new Map(local.looks.map((l) => [l.id, l]));
  incoming.looks.forEach((l) => looks.set(l.id, l));
  return { items: [...items.values()], looks: [...looks.values()] };
}

/** Items worn on the last two "Wore it" outings: ideas give them a rest. */
export function recentlyWorn(items: WardrobeItem[]): Set<string> {
  const times = [...new Set(items.map((i) => i.wornAt).filter((t): t is string => Boolean(t)))].sort().slice(-2);
  return new Set(items.filter((i) => i.wornAt && times.includes(i.wornAt)).map((i) => i.id));
}

/**
 * Other pieces that could take this piece's place, best first (same character
 * and slot). Swap cycles through them.
 */
export function swapOptions(outfit: Outfit, pieceId: string, items: WardrobeItem[], occasion: Occasion, ctx: StyleContext = {}): Outfit[] {
  const piece = outfit.pieces.find((p) => p.id === pieceId);
  if (!piece) return [];
  const rest = outfit.pieces.filter((p) => p.id !== pieceId);
  return items
    .filter((i) => i.who === outfit.who && i.slot === piece.slot && i.id !== piece.id)
    .map((alt) => {
      const pieces = sortPieces([...rest, alt]);
      const { score, why } = scoreOutfit(pieces, occasion, ctx);
      const worst = faults(pieces).sort((a, b) => b.penalty - a.penalty)[0];
      return { who: outfit.who, pieces, score, why, title: outfit.title, tip: worst && worst.penalty >= 2 ? worst.text : undefined };
    })
    .sort((a, b) => b.score - a.score);
}

/** A plain-text outfit for sharing (Messages, Notes…). */
export function outfitText(outfits: Outfit[], occasion: Occasion): string {
  const lines = [`${occasion.label} fit`];
  for (const o of outfits) {
    lines.push("", o.who, ...o.pieces.map((p) => `• ${p.name}`));
  }
  if (outfits[0]?.why[0]) lines.push("", outfits[0].why[0]);
  lines.push("", "Leonida Field Guide · Wardrobe");
  return lines.join("\n");
}

/** Everyday basics (generic, nothing from the game): quick start and shopping ideas. */
export const BASICS: Record<Who, string[]> = {
  Jason: [
    "white tee", "black tee", "grey hoodie", "navy polo", "Hawaiian shirt", "blue jeans", "black jeans", "khaki shorts",
    "black cargo pants", "white sneakers", "black boots", "slides", "black cap", "black sunglasses", "denim jacket",
    "black leather jacket", "silver watch", "black suit",
  ],
  Lucia: [
    "white crop top", "black tank top", "white blouse", "denim shorts", "black jeans", "black skirt", "black dress",
    "floral sundress", "white sneakers", "black heels", "white sandals", "black sunglasses", "gold hoop earrings",
    "denim jacket", "black leather jacket", "white swimsuit", "black boots", "sun hat",
  ],
};

const normalName = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Whether the character already owns something with this name. */
export function owns(items: WardrobeItem[], who: Who, name: string): boolean {
  const key = normalName(name);
  return items.some((i) => i.who === who && normalName(i.name) === key);
}

export interface BuyIdea {
  name: string;
  slot: Slot;
  colour: Colour;
  /** Occasions this would unlock or improve. */
  helps: string[];
  gain: number;
}

const BUY_OCCASIONS: OccasionId[] = ["beach", "night", "street", "lowkey", "sporty"];

/**
 * What to get next: try each everyday basic the character doesn't own and
 * see how much it would improve (or unlock) the best outfit for each occasion.
 */
export function buyNext(items: WardrobeItem[], who: Who, limit = 3): BuyIdea[] {
  const occasions = OCCASIONS.filter((o) => BUY_OCCASIONS.includes(o.id));
  const best = (pool: WardrobeItem[]) =>
    occasions.map((o) => suggestOutfits(pool, who, o, 1, 1, { exact: true })[0]?.score ?? null);
  const before = best(items);
  const ideas: BuyIdea[] = [];
  for (const name of BASICS[who]) {
    if (owns(items, who, name)) continue;
    const guess = guessItem(name);
    // Skip what's effectively owned already (same slot and colour).
    if (items.some((i) => i.who === who && i.slot === guess.slot && i.colour === guess.colour)) continue;
    const after = best([...items, { id: "__buy__", who, name, ...guess }]);
    let gain = 0;
    const helps: string[] = [];
    after.forEach((a, k) => {
      const b = before[k];
      if (a === null) return;
      const delta = b === null ? 10 : a - b;
      if (delta > 1) helps.push(occasions[k].label);
      gain += Math.max(0, delta);
    });
    if (gain > 0.5) ideas.push({ name, slot: guess.slot, colour: guess.colour, helps, gain });
  }
  return ideas.sort((a, b) => b.gain - a.gain).slice(0, limit);
}
