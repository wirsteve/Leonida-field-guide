import type { CatalogueRow } from "@/components/wardrobe/catalogue";
import type { SourceImage } from "./types";

/**
 * Matches a source's image to the Wardrobe's own clothing IDs (catalogue
 * keys). Exact name + design + character first; then the same item in any
 * design (flagged, so the app can say "Pictured in …"); then a strict token
 * match for small naming differences ("T-Shirt" vs "Tee"). Anything below
 * the threshold is reported as unmatched instead of guessed.
 */
export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\bt-?shirt\b/g, "tee")
    .replace(/\bgrey\b/g, "gray")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const tokens = (s: string) => new Set(norm(s).split(" ").filter(Boolean));

/** Jaccard similarity of word sets (0–1). */
export function similarity(a: string, b: string): number {
  const x = tokens(a);
  const y = tokens(b);
  if (!x.size || !y.size) return 0;
  let both = 0;
  x.forEach((t) => y.has(t) && both++);
  return both / (x.size + y.size - both);
}

export const rowKey = (r: CatalogueRow) => `${r.w ?? (r.j ? "B" : "L")}|${r.n}|${r.d}`;

export interface Match {
  rowKeys: string[];
  exactDesign: boolean;
  how: "exact" | "item" | "fuzzy";
  score: number;
}

const whoOf = (r: CatalogueRow): ("Jason" | "Lucia")[] => (r.w === "J" ? ["Jason"] : r.w === "L" ? ["Lucia"] : r.j ? ["Lucia", "Jason"] : ["Lucia"]);

export function matchImage(img: SourceImage, rows: CatalogueRow[], threshold = 0.8): Match | null {
  const forWho = rows.filter((r) => !img.who || whoOf(r).includes(img.who));
  const sameName = forWho.filter((r) => norm(r.n) === norm(img.name));
  if (sameName.length) {
    if (img.design) {
      const exact = sameName.filter((r) => norm(r.d) === norm(img.design!));
      if (exact.length) return { rowKeys: exact.map(rowKey), exactDesign: true, how: "exact", score: 1 };
    }
    // Same item, other colourways: the image still shows the real garment.
    return { rowKeys: sameName.map(rowKey), exactDesign: false, how: "item", score: 1 };
  }
  let best: { row: CatalogueRow; score: number } | null = null;
  for (const r of forWho) {
    const s = similarity(r.n, img.name);
    if (s >= threshold && (!best || s > best.score)) best = { row: r, score: s };
  }
  if (!best) return null;
  const siblings = forWho.filter((r) => r.n === best!.row.n);
  const exact = img.design ? siblings.filter((r) => norm(r.d) === norm(img.design!)) : [];
  return exact.length
    ? { rowKeys: exact.map(rowKey), exactDesign: true, how: "fuzzy", score: best.score }
    : { rowKeys: siblings.map(rowKey), exactDesign: false, how: "fuzzy", score: best.score };
}
