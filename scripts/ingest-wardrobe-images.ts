/**
 * Ingests authentic in-game clothing images into the Wardrobe library.
 *
 *   npx tsx --conditions=react-server --tsconfig tsconfig.json scripts/ingest-wardrobe-images.ts --source niadb [--limit 50]
 *
 * Only runs for sources marked "granted" or "licensed" (with downloading
 * allowed) in src/content/wardrobe/image-sources.json. Obeys robots.txt and
 * the source's rate limit, stops on 429/403, and resumes from
 * .cache/wardrobe-images/<source>.json. Images are validated, compressed to
 * WebP, de-duplicated and written to public/wardrobe/items; the manifest
 * (src/content/wardrobe/images-manifest.json) records each image's source and
 * creator for attribution.
 */
import catalogueNames from "@/content/wardrobe/catalogue.json";
import catalogueImages from "@/content/wardrobe/catalogue-images.json";
import { loadGuideDataset, loadSpoilerTitles } from "@/content/guide";
import type { CatalogueRow } from "@/components/wardrobe/catalogue";
import { ingest } from "@/content/tooling/images/pipeline";
import { ADAPTERS, sourceById } from "@/content/tooling/images/sources";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};

async function main() {
  const id = arg("source");
  const source = id ? sourceById(id) : undefined;
  if (!source || !ADAPTERS[source.id]) {
    console.error("Usage: --source <id> (see src/content/wardrobe/image-sources.json)");
    process.exit(2);
  }
  const dataset = loadGuideDataset();
  const banned = [...dataset.records.filter((r) => r.kind === "story-mission").map((r) => r.public.name), ...Object.values(loadSpoilerTitles())];
  const rows = [...(catalogueImages as CatalogueRow[]), ...(catalogueNames as CatalogueRow[])];
  const report = await ingest({
    adapter: ADAPTERS[source.id](source),
    rows,
    outDir: "public/wardrobe/items",
    publicPrefix: "/wardrobe/items",
    manifestPath: "src/content/wardrobe/images-manifest.json",
    statePath: `.cache/wardrobe-images/${source.id}.json`,
    userAgent: `LeonidaFieldGuide-Wardrobe/1.0 (+https://leonida-field-guide-kappa.vercel.app/wardrobe)`,
    fetch: (url, init) => fetch(url, init),
    banned,
    limit: arg("limit") ? Number(arg("limit")) : undefined,
    log: (line) => console.log(line),
  });
  console.log(JSON.stringify({ ...report, unmatched: report.unmatched.length, rejected: report.rejected.length }, null, 1));
  if (report.stopped) {
    console.error(report.stopped);
    process.exit(1);
  }
}

void main();
