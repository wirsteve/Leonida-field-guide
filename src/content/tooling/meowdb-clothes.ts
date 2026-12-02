import type { WardrobeSlot as Slot } from "@/contracts";
import { guessItem } from "@/components/wardrobe/outfits";
import type { CatalogueRow } from "@/components/wardrobe/catalogue";

/**
 * Parser for NiaDB's GTA 6 clothes page (meowdb.com/gta6/clothes), used only
 * with the site's permission (see scripts/import-meowdb-clothes.ts and
 * docs/research/restricted/WARDROBE_CATALOGUE.md).
 *
 * Each item card carries the item's name, who it's for, its wardrobe tab, its
 * designs and prices, and one authentic in-game image (the character
 * previewing the item in a store). Store names are dropped: some are places.
 */
export const MEOWDB_ORIGIN = "https://meowdb.com";
export const MEOWDB_CLOTHES_URL = `${MEOWDB_ORIGIN}/gta6/clothes`;

const decode = (s: string) =>
  s
    .replace(/<!--.*?-->/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

const attr = (tag: string, name: string) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? decode(m[1]) : null;
};

function slotFor(tab: string, name: string, tag: string): Slot {
  const guess = guessItem(`${name} ${tag}`).slot;
  switch (tab) {
    case "Tops":
      return guess === "outer" ? "outer" : "top";
    case "Bottoms":
      return "bottom";
    case "Footwear":
      return "shoes";
    case "Outfits":
      return "onepiece";
    default:
      return guess === "hat" || guess === "glasses" ? guess : "accessory";
  }
}

export interface ParsedCard {
  name: string;
  who: ("J" | "L")[];
  slot: Slot;
  designs: { design: string; price: number | null }[];
  image: string | null;
  pictured: string | null;
}

/** Every item card on the page. */
export function parseCards(html: string): ParsedCard[] {
  const cards: ParsedCard[] = [];
  const re = /<li\b[^>]*\bdata-look-card=""[^>]*>([\s\S]*?)<\/li>/g;
  for (const match of html.matchAll(re)) {
    const open = match[0].slice(0, match[0].indexOf(">") + 1);
    const body = match[1];
    const nameMatch = body.match(/<h3[^>]*>([\s\S]*?)<\/h3>/);
    if (!nameMatch) continue;
    const name = decode(nameMatch[1]);
    const whoAttr = attr(open, "data-who") ?? "";
    const who = [...(/jason/i.test(whoAttr) ? ["J" as const] : []), ...(/lucia/i.test(whoAttr) ? ["L" as const] : [])];
    if (!who.length) continue;
    const tab = attr(open, "data-slot") ?? "";
    const tag = attr(open, "data-tag") ?? "";
    const pricesBlock = body.match(/<p class="lk-prices">([\s\S]*?)<\/p>/)?.[1] ?? "";
    const designs = [...pricesBlock.matchAll(/<span>([\s\S]*?)<\/span>/g)]
      .map((m) => {
        const price = m[1].match(/\$([\d,]+)/);
        const design = decode(m[1].replace(/<b>[\s\S]*?<\/b>/, ""));
        return { design, price: price ? Number(price[1].replace(/,/g, "")) : null };
      })
      .filter((d) => d.design);
    const imgTag = body.match(/<img\b[^>]*>/)?.[0] ?? "";
    const src = attr(imgTag, "src");
    const alt = attr(imgTag, "alt") ?? "";
    const image = src && /\.(webp|png|jpe?g|avif)$/i.test(src) ? (src.startsWith("http") ? src : `${MEOWDB_ORIGIN}${src.startsWith("/") ? "" : "/"}${src}`) : null;
    // "Jason previews the AHOL Shorts in Black & White at <store>." → "Black & White"
    const idx = alt.toLowerCase().indexOf(`${name.toLowerCase()} in `);
    const pictured = idx >= 0 ? alt.slice(idx + name.length + 4).replace(/\s+at\s+[\s\S]*$/, "").replace(/\.$/, "").trim() || null : null;
    cards.push({ name, who, slot: slotFor(tab, name, tag), designs: designs.length ? designs : [{ design: pictured ?? "Standard", price: null }], image, pictured });
  }
  return cards;
}

/**
 * Catalogue rows (one per item, design and character) with the item's real
 * image. `banned` drops anything naming later story content.
 */
export function toCatalogueRows(cards: ParsedCard[], banned: string[] = []): CatalogueRow[] {
  const ban = banned.map((b) => b.toLowerCase()).filter((b) => b.length >= 6);
  const rows: CatalogueRow[] = [];
  const seen = new Set<string>();
  for (const c of cards) {
    for (const w of c.who) {
      for (const d of c.designs) {
        const text = `${c.name} ${d.design}`.toLowerCase();
        if (ban.some((b) => text.includes(b))) continue;
        const key = `${w}|${c.name}|${d.design}`;
        if (seen.has(key)) continue;
        seen.add(key);
        rows.push({
          n: c.name,
          d: d.design,
          s: c.slot,
          w,
          ...(d.price !== null ? { p: d.price } : {}),
          ...(c.image ? { i: c.image } : {}),
          ...(c.image && c.pictured && c.pictured !== d.design ? { pd: c.pictured } : {}),
        });
      }
    }
  }
  return rows.sort((a, b) => a.n.localeCompare(b.n) || a.d.localeCompare(b.d) || (a.w ?? "").localeCompare(b.w ?? ""));
}
