import sources from "@/content/wardrobe/image-sources.json";
import { MEOWDB_CLOTHES_URL, parseCards } from "@/content/tooling/meowdb-clothes";
import type { Adapter } from "./pipeline";
import type { ImageSource, SourceImage } from "./types";

/** The registry of image sources and their permission status. */
export const SOURCES = sources as ImageSource[];
export const sourceById = (id: string) => SOURCES.find((s) => s.id === id);

/** NiaDB: one page lists every item card with its in-game preview image. */
export function niadbAdapter(source: ImageSource): Adapter {
  return {
    source,
    async list(fetchText) {
      const cards = parseCards(await fetchText(MEOWDB_CLOTHES_URL));
      const out: SourceImage[] = [];
      for (const c of cards) {
        if (!c.image) continue;
        for (const w of c.who) {
          out.push({
            sourceId: source.id,
            sourceKey: `${w}|${c.name}`,
            url: c.image,
            pageUrl: MEOWDB_CLOTHES_URL,
            name: c.name,
            ...(c.pictured ? { design: c.pictured } : {}),
            who: w === "J" ? "Jason" : "Lucia",
          });
        }
      }
      return out;
    },
  };
}

/**
 * Leonidakit: the clothes page names a JSON file (data-vt) listing every item
 * as [id, slot, type, name, patterns[]], each pattern as
 * [slug, name, priceMin, priceMax, stores[], hasOtherView, w, h, hasImage].
 * One in-game capture per colourway at /img/jeu/vetements/<slug>.webp.
 */
export const LEONIDAKIT_PAGE = "https://www.leonidakit.com/en/vetements/";
type LkPattern = [string, string, number, number, number[], number, number, number, number];
type LkItem = [string, string, string, string, LkPattern[]];

export function leonidakitAdapter(source: ImageSource): Adapter {
  return {
    source,
    async list(fetchText) {
      const page = await fetchText(LEONIDAKIT_PAGE);
      const ref = page.match(/data-vt="([^"]+)"/)?.[1];
      if (!ref) throw new Error("Leonidakit: no data file named on the clothes page");
      const data = JSON.parse(await fetchText(new URL(ref.replace(/&amp;/g, "&"), LEONIDAKIT_PAGE).toString())) as { a: LkItem[] };
      const out: SourceImage[] = [];
      for (const [id, , , name, patterns] of data.a) {
        for (const [slug, design, , , , , , , hasImage] of patterns) {
          if (!hasImage || !/^[a-z0-9-]+$/.test(slug)) continue;
          out.push({
            sourceId: source.id,
            sourceKey: `${id}|${slug}`,
            url: `https://www.leonidakit.com/img/jeu/vetements/${slug}.webp`,
            pageUrl: LEONIDAKIT_PAGE,
            name,
            design,
            creator: "Leonidakit community records",
          });
        }
      }
      return out;
    },
  };
}

export const ADAPTERS: Record<string, (s: ImageSource) => Adapter> = { niadb: niadbAdapter, leonidakit: leonidakitAdapter };
