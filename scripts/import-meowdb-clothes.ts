/**
 * Imports the Wardrobe image catalogue from NiaDB (meowdb.com/gta6/clothes).
 *
 * NiaDB's reuse policy (meowdb.com/reuse) asks tools to get permission before
 * crawling, to send one request every 10 seconds with a name and contact in
 * the User-Agent, to stop on 429 or 403, and to credit NiaDB on every page
 * that shows the data. This script follows all of that and will not run
 * until permission has been granted:
 *
 *   MEOWDB_PERMISSION=granted MEOWDB_CONTACT="you@example.com" \
 *     npx tsx --conditions=react-server --tsconfig tsconfig.json scripts/import-meowdb-clothes.ts
 *
 * It makes exactly one request (the clothes page lists every item), drops
 * store names and anything naming later story content, and writes
 * src/content/wardrobe/catalogue-images.json. Images stay on NiaDB's servers.
 */
import { writeFileSync } from "node:fs";
import { loadGuideDataset, loadSpoilerTitles } from "@/content/guide";
import { MEOWDB_CLOTHES_URL, parseCards, toCatalogueRows } from "@/content/tooling/meowdb-clothes";

const OUT = "src/content/wardrobe/catalogue-images.json";

async function main() {
  if (process.env.MEOWDB_PERMISSION !== "granted") {
    console.error(
      "NiaDB asks for permission before any crawling (meowdb.com/reuse#ask).\n" +
        "Send the four-line permission request, then re-run with MEOWDB_PERMISSION=granted and MEOWDB_CONTACT set.",
    );
    process.exit(2);
  }
  const contact = process.env.MEOWDB_CONTACT;
  if (!contact) {
    console.error("Set MEOWDB_CONTACT (the contact address given in the permission request) for the User-Agent.");
    process.exit(2);
  }
  const userAgent = `LeonidaFieldGuide-Wardrobe/1.0 (${contact}; https://leonida-field-guide-kappa.vercel.app)`;
  const res = await fetch(MEOWDB_CLOTHES_URL, { headers: { "User-Agent": userAgent } });
  if (res.status === 429 || res.status === 403) {
    console.error(`NiaDB answered ${res.status}: stopping, as their rules ask.`);
    process.exit(1);
  }
  if (!res.ok) throw new Error(`Unexpected ${res.status}`);
  const cards = parseCards(await res.text());
  const dataset = loadGuideDataset();
  const banned = [...dataset.records.filter((r) => r.kind === "story-mission").map((r) => r.public.name), ...Object.values(loadSpoilerTitles())];
  const rows = toCatalogueRows(cards, banned);
  writeFileSync(OUT, `${JSON.stringify(rows)}\n`);
  const withImage = rows.filter((r) => r.i).length;
  console.log(`${cards.length} items → ${rows.length} rows (${withImage} with an in-game image) written to ${OUT}`);
}

void main();
