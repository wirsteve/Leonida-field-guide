import type { WardrobeItem, WardrobeSlot as Slot } from "@/contracts";

/**
 * What a piece actually is (a hoodie, loafers, a sundress…), worked out from
 * its name and slot. Real outfits follow rules about kinds, not just colours:
 * loafers don't go with joggers, sandals want bare legs, a blazer doesn't go
 * over a hoodie.
 */
export type Kind =
  // hats
  | "cap" | "beanie" | "brimhat" | "sunhat"
  // glasses
  | "sunglasses" | "glasses"
  // tops
  | "tee" | "graphictee" | "tank" | "crop" | "bodysuit" | "polo" | "shirt" | "campshirt" | "blouse" | "hoodie" | "knit" | "sweatshirt" | "jersey" | "sportsbra" | "swimtop"
  // outerwear
  | "denimjacket" | "leatherjacket" | "bomber" | "blazer" | "trackjacket" | "puffer" | "coat" | "overshirt" | "cardigan" | "vest"
  // bottoms
  | "jeans" | "chinos" | "trousers" | "cargo" | "joggers" | "leggings" | "shorts" | "denimshorts" | "swimshorts" | "skirt" | "swimbottom"
  // one-pieces
  | "dress" | "sundress" | "suit" | "jumpsuit" | "tracksuit" | "swimsuit" | "overalls"
  // shoes
  | "sneakers" | "runners" | "boots" | "workboots" | "heels" | "sandals" | "slides" | "loafers" | "dressshoes"
  // accessories
  | "chain" | "watch" | "earrings" | "bracelet" | "ring" | "bag" | "backpack" | "belt" | "scarf" | "gloves" | "mask" | "bandana";

/** 0 sport/swim, 1 casual, 2 smart-casual, 3 dressy. */
export type Formality = 0 | 1 | 2 | 3;
export type Heat = "hot" | "any" | "warm";
export type Icon =
  | "cap" | "beanie" | "brim" | "glasses"
  | "tee" | "polo" | "tank" | "shirt" | "hoodie" | "longsleeve" | "swimtop"
  | "jacket" | "puffer"
  | "trousers" | "shorts" | "skirt" | "swimbottom"
  | "dress" | "suit" | "jumpsuit" | "swimsuit"
  | "sneaker" | "boot" | "heel" | "sandal" | "loafer"
  | "chain" | "watch" | "earrings" | "bag" | "accessory";

interface KindInfo {
  slot: Slot;
  words: string[];
  formality: Formality;
  heat: Heat;
  icon: Icon;
}

export const KINDS: Record<Kind, KindInfo> = {
  cap: { slot: "hat", words: ["cap", "snapback", "trucker", "baseball cap", "visor"], formality: 1, heat: "any", icon: "cap" },
  beanie: { slot: "hat", words: ["beanie", "durag", "headband"], formality: 1, heat: "warm", icon: "beanie" },
  brimhat: { slot: "hat", words: ["fedora", "panama", "trilby", "beret", "cowboy hat", "hat"], formality: 2, heat: "any", icon: "brim" },
  sunhat: { slot: "hat", words: ["sun hat", "straw hat", "bucket hat", "bucket"], formality: 1, heat: "hot", icon: "brim" },

  sunglasses: { slot: "glasses", words: ["sunglasses", "shades", "aviators", "sunnies"], formality: 1, heat: "any", icon: "glasses" },
  glasses: { slot: "glasses", words: ["glasses", "specs", "goggles"], formality: 2, heat: "any", icon: "glasses" },

  tee: { slot: "top", words: ["tee", "t-shirt", "tshirt", "henley", "top", "long sleeve"], formality: 1, heat: "any", icon: "tee" },
  graphictee: { slot: "top", words: ["graphic tee", "band tee", "logo tee", "graphic t-shirt"], formality: 1, heat: "any", icon: "tee" },
  tank: { slot: "top", words: ["tank", "tank top", "vest top", "singlet", "cami", "camisole", "racerback top", "raceback top"], formality: 1, heat: "hot", icon: "tank" },
  crop: { slot: "top", words: ["crop top", "crop", "tube top", "halter", "bandeau", "bra", "bralette", "bra top", "cutout top", "halterneck top", "bustier top", "cropped top"], formality: 1, heat: "hot", icon: "tank" },
  bodysuit: { slot: "top", words: ["bodysuit", "corset", "bustier"], formality: 2, heat: "any", icon: "tank" },
  polo: { slot: "top", words: ["polo"], formality: 2, heat: "any", icon: "polo" },
  shirt: { slot: "top", words: ["shirt", "button-up", "button up", "button-down", "oxford", "dress shirt", "linen shirt"], formality: 2, heat: "any", icon: "shirt" },
  campshirt: { slot: "top", words: ["hawaiian", "hawaiian shirt", "camp shirt", "bowling shirt", "aloha", "floral shirt", "print shirt", "resort shirt"], formality: 1, heat: "hot", icon: "shirt" },
  blouse: { slot: "top", words: ["blouse", "silk top", "satin top"], formality: 2, heat: "any", icon: "shirt" },
  hoodie: { slot: "top", words: ["hoodie", "hoody", "zip-up", "zip up"], formality: 1, heat: "warm", icon: "hoodie" },
  knit: { slot: "top", words: ["sweater", "jumper", "knit", "turtleneck", "pullover"], formality: 2, heat: "warm", icon: "longsleeve" },
  sweatshirt: { slot: "top", words: ["sweatshirt", "crewneck", "crew neck"], formality: 1, heat: "warm", icon: "longsleeve" },
  jersey: { slot: "top", words: ["jersey", "football shirt", "basketball jersey", "sports top", "gym top"], formality: 0, heat: "any", icon: "tank" },
  sportsbra: { slot: "top", words: ["sports bra"], formality: 0, heat: "hot", icon: "swimtop" },
  swimtop: { slot: "top", words: ["bikini top", "bikini", "swim top", "bra top"], formality: 0, heat: "hot", icon: "swimtop" },

  denimjacket: { slot: "outer", words: ["denim jacket", "jean jacket", "trucker jacket"], formality: 1, heat: "any", icon: "jacket" },
  leatherjacket: { slot: "outer", words: ["leather jacket", "biker jacket", "moto jacket"], formality: 2, heat: "any", icon: "jacket" },
  bomber: { slot: "outer", words: ["bomber", "varsity", "letterman", "coach jacket", "jacket"], formality: 1, heat: "any", icon: "jacket" },
  blazer: { slot: "outer", words: ["blazer", "sport coat", "suit jacket", "tuxedo jacket"], formality: 3, heat: "any", icon: "jacket" },
  trackjacket: { slot: "outer", words: ["track jacket", "windbreaker", "anorak", "shell jacket"], formality: 0, heat: "any", icon: "jacket" },
  puffer: { slot: "outer", words: ["puffer", "parka", "down jacket", "fur coat", "fur jacket"], formality: 1, heat: "warm", icon: "puffer" },
  coat: { slot: "outer", words: ["coat", "trench", "overcoat", "peacoat"], formality: 3, heat: "warm", icon: "jacket" },
  overshirt: { slot: "outer", words: ["overshirt", "flannel", "shacket", "work jacket", "chore jacket", "kimono"], formality: 1, heat: "any", icon: "jacket" },
  cardigan: { slot: "outer", words: ["cardigan"], formality: 2, heat: "warm", icon: "jacket" },
  vest: { slot: "outer", words: ["vest", "gilet", "tactical vest", "utility vest", "body armor", "body armour", "armor", "armour"], formality: 1, heat: "any", icon: "jacket" },

  jeans: { slot: "bottom", words: ["jeans", "denim", "jean"], formality: 1, heat: "any", icon: "trousers" },
  chinos: { slot: "bottom", words: ["chinos", "khakis", "linen pants", "linen trousers"], formality: 2, heat: "any", icon: "trousers" },
  trousers: { slot: "bottom", words: ["trousers", "slacks", "dress pants", "pants", "leather pants", "suit pants"], formality: 2, heat: "any", icon: "trousers" },
  cargo: { slot: "bottom", words: ["cargo", "cargos", "cargo pants", "combat pants", "work pants", "utility pants"], formality: 1, heat: "any", icon: "trousers" },
  joggers: { slot: "bottom", words: ["joggers", "sweatpants", "track pants", "trackies", "sweats"], formality: 0, heat: "any", icon: "trousers" },
  leggings: { slot: "bottom", words: ["leggings", "yoga pants", "bike shorts", "cycling shorts"], formality: 0, heat: "any", icon: "trousers" },
  shorts: { slot: "bottom", words: ["shorts", "chino shorts", "cargo shorts", "basketball shorts"], formality: 1, heat: "hot", icon: "shorts" },
  denimshorts: { slot: "bottom", words: ["denim shorts", "jean shorts", "jorts", "cutoffs"], formality: 1, heat: "hot", icon: "shorts" },
  swimshorts: { slot: "bottom", words: ["swim shorts", "swim trunks", "trunks", "board shorts", "boardshorts"], formality: 0, heat: "hot", icon: "shorts" },
  skirt: { slot: "bottom", words: ["skirt", "mini skirt", "midi skirt", "maxi skirt", "sarong"], formality: 2, heat: "any", icon: "skirt" },
  swimbottom: { slot: "bottom", words: ["bikini bottoms", "bikini bottom", "swim bottoms"], formality: 0, heat: "hot", icon: "swimbottom" },

  dress: { slot: "onepiece", words: ["dress", "gown", "slip dress", "cocktail dress", "evening dress", "bodycon", "mini dress"], formality: 3, heat: "any", icon: "dress" },
  sundress: { slot: "onepiece", words: ["sundress", "sun dress", "summer dress", "maxi dress", "floral dress", "beach dress", "romper", "playsuit"], formality: 1, heat: "hot", icon: "dress" },
  suit: { slot: "onepiece", words: ["suit", "tuxedo", "tux", "three-piece"], formality: 3, heat: "any", icon: "suit" },
  jumpsuit: { slot: "onepiece", words: ["jumpsuit", "catsuit", "unitard", "bodysuit", "leotard"], formality: 2, heat: "any", icon: "jumpsuit" },
  tracksuit: { slot: "onepiece", words: ["tracksuit", "track suit", "sweatsuit"], formality: 0, heat: "any", icon: "jumpsuit" },
  swimsuit: { slot: "onepiece", words: ["swimsuit", "one-piece", "bathing suit", "swimming costume", "monokini"], formality: 0, heat: "hot", icon: "swimsuit" },
  overalls: { slot: "onepiece", words: ["overalls", "dungarees", "coveralls", "boiler suit"], formality: 1, heat: "any", icon: "jumpsuit" },

  sneakers: { slot: "shoes", words: ["sneakers", "trainers", "kicks", "high-tops", "high tops", "skate shoes", "shoes", "canvas shoes"], formality: 1, heat: "any", icon: "sneaker" },
  runners: { slot: "shoes", words: ["running shoes", "runners", "gym shoes", "basketball shoes", "athletic shoes"], formality: 0, heat: "any", icon: "sneaker" },
  boots: { slot: "shoes", words: ["boots", "chelsea boots", "ankle boots", "knee boots", "cowboy boots", "heeled boots"], formality: 2, heat: "any", icon: "boot" },
  workboots: { slot: "shoes", words: ["combat boots", "work boots", "hiking boots", "tactical boots", "timberlands"], formality: 1, heat: "any", icon: "boot" },
  heels: { slot: "shoes", words: ["heels", "pumps", "stilettos", "high heels", "wedges", "strappy heels", "mules", "court shoes", "slingbacks", "platforms"], formality: 3, heat: "any", icon: "heel" },
  sandals: { slot: "shoes", words: ["sandals", "espadrilles", "strappy sandals"], formality: 1, heat: "hot", icon: "sandal" },
  slides: { slot: "shoes", words: ["slides", "flip-flops", "flip flops", "thongs", "pool slides", "crocs"], formality: 0, heat: "hot", icon: "sandal" },
  loafers: { slot: "shoes", words: ["loafers", "boat shoes", "moccasins", "driving shoes"], formality: 2, heat: "any", icon: "loafer" },
  dressshoes: { slot: "shoes", words: ["dress shoes", "oxfords", "brogues", "derbies", "derby shoes"], formality: 3, heat: "any", icon: "loafer" },

  chain: { slot: "accessory", words: ["chain", "necklace", "pendant", "choker", "grills"], formality: 2, heat: "any", icon: "chain" },
  watch: { slot: "accessory", words: ["watch", "rolex"], formality: 2, heat: "any", icon: "watch" },
  earrings: { slot: "accessory", words: ["earrings", "hoops", "studs", "hoop earrings"], formality: 2, heat: "any", icon: "earrings" },
  bracelet: { slot: "accessory", words: ["bracelet", "bangle", "anklet"], formality: 2, heat: "any", icon: "accessory" },
  ring: { slot: "accessory", words: ["ring", "rings"], formality: 2, heat: "any", icon: "accessory" },
  bag: { slot: "accessory", words: ["bag", "purse", "clutch", "handbag", "tote", "crossbody"], formality: 2, heat: "any", icon: "bag" },
  backpack: { slot: "accessory", words: ["backpack", "duffel", "fanny pack", "bum bag"], formality: 0, heat: "any", icon: "bag" },
  belt: { slot: "accessory", words: ["belt"], formality: 2, heat: "any", icon: "accessory" },
  scarf: { slot: "accessory", words: ["scarf"], formality: 2, heat: "warm", icon: "accessory" },
  gloves: { slot: "accessory", words: ["gloves"], formality: 1, heat: "warm", icon: "accessory" },
  mask: { slot: "accessory", words: ["mask", "balaclava", "ski mask", "neck gaiter", "gaiter"], formality: 0, heat: "any", icon: "accessory" },
  bandana: { slot: "accessory", words: ["bandana", "tie", "bow tie"], formality: 1, heat: "any", icon: "accessory" },
};

const FALLBACK: Record<Slot, Kind> = {
  hat: "cap",
  glasses: "sunglasses",
  top: "tee",
  outer: "bomber",
  bottom: "trousers",
  onepiece: "dress",
  shoes: "sneakers",
  accessory: "chain",
};

const norm = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9-]+/g, " ").trim()} `;

/**
 * The kind of a piece. Only kinds for the piece's slot count (so a player's
 * slot fix always wins), and the most specific phrase that ends latest wins:
 * "denim shorts" over "denim", "bikini top" over "top".
 */
export function kindOf(item: Pick<WardrobeItem, "name" | "slot">): Kind {
  const text = norm(item.name);
  let best: Kind | null = null;
  let end = -1;
  let len = 0;
  for (const [kind, info] of Object.entries(KINDS) as [Kind, KindInfo][]) {
    if (info.slot !== item.slot) continue;
    for (const w of info.words) {
      for (const form of [w, `${w}s`]) {
        const i = text.lastIndexOf(` ${form} `);
        if (i < 0) continue;
        const e = i + form.length;
        if (e > end || (e === end && form.length > len)) {
          best = kind;
          end = e;
          len = form.length;
        }
      }
    }
  }
  return best ?? FALLBACK[item.slot];
}

export const kindInfo = (kind: Kind) => KINDS[kind];
