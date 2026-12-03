import { mkdtempSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import type { CatalogueRow } from "@/components/wardrobe/catalogue";
import { ingest, type Adapter, type FetchLike } from "@/content/tooling/images/pipeline";
import { matchImage, similarity } from "@/content/tooling/images/match";
import { dHash, hamming, NEAR_DUPLICATE_BITS, processImage, RejectedImage } from "@/content/tooling/images/process";
import { robotsAllows } from "@/content/tooling/images/robots";
import type { ImageSource, Manifest } from "@/content/tooling/images/types";
import { leonidakitAdapter, SOURCES } from "@/content/tooling/images/sources";

/** A test picture with real detail: a seeded random 12×12 colour grid, scaled up smoothly. */
async function picture(seed: number, size = 400): Promise<Buffer> {
  let x = seed * 2654435761 >>> 0 || 1;
  const next = () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296);
  const grid = Buffer.alloc(12 * 12 * 3);
  for (let i = 0; i < grid.length; i++) grid[i] = Math.floor(next() * 256);
  return sharp(grid, { raw: { width: 12, height: 12, channels: 3 } }).resize(size, size, { kernel: "cubic" }).png().toBuffer();
}

const rows: CatalogueRow[] = [
  { n: "Test Shorts", d: "Black & White", s: "bottom", w: "J" },
  { n: "Test Shorts", d: "Navy", s: "bottom", w: "J" },
  { n: "Test Tee", d: "Red", s: "top", w: "L" },
  { n: "Other Tee", d: "Blue", s: "top", w: "L" },
];

const source = (permission: ImageSource["permission"], download = true): ImageSource => ({
  id: "test",
  name: "Test source",
  homepage: "https://example.test",
  permission,
  allows: { download, hotlink: false },
  attribution: { text: "Test", url: "https://example.test" },
  evidence: "test",
  minIntervalMs: 1000,
});

function fakeWeb(files: Record<string, Buffer | string>, robots = "User-agent: *\nAllow: /") {
  const calls: string[] = [];
  const fetch: FetchLike = async (url) => {
    calls.push(url);
    const body = url.endsWith("/robots.txt") ? robots : files[url];
    const status = body === undefined ? 404 : typeof body === "string" && body.startsWith("STATUS:") ? Number(body.slice(7)) : 200;
    const isImage = Buffer.isBuffer(body);
    return {
      status,
      ok: status === 200,
      headers: { get: (n: string) => (n === "content-type" ? (isImage ? "image/png" : "text/html") : null) },
      text: async () => String(body ?? ""),
      arrayBuffer: async () => {
        const b = body as Buffer;
        return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
      },
    };
  };
  return { fetch, calls };
}

const adapterOf = (src: ImageSource, list: { url: string; name: string; design?: string; who?: "Jason" | "Lucia" }[]): Adapter => ({
  source: src,
  list: async () => list.map((l) => ({ sourceId: src.id, sourceKey: l.name, pageUrl: "https://example.test/clothes", creator: "Some Capturer", ...l })),
});

function dirs() {
  const root = mkdtempSync(join(tmpdir(), "lfg-img-"));
  return { outDir: join(root, "public"), manifestPath: join(root, "manifest.json"), statePath: join(root, "state.json"), publicPrefix: "/wardrobe/items" };
}

describe("image pipeline", () => {
  it("matches images to catalogue keys: exact colourway, same item, fuzzy, or not at all", () => {
    expect(matchImage({ sourceId: "x", sourceKey: "a", url: "u", name: "Test Shorts", design: "Navy", who: "Jason" }, rows)).toMatchObject({ rowKeys: ["J|Test Shorts|Navy"], exactDesign: true, how: "exact" });
    expect(matchImage({ sourceId: "x", sourceKey: "a", url: "u", name: "Test Shorts", design: "Olive", who: "Jason" }, rows)).toMatchObject({ exactDesign: false, how: "item" });
    expect(matchImage({ sourceId: "x", sourceKey: "a", url: "u", name: "Test T-Shirt", design: "Red", who: "Lucia" }, rows)).toMatchObject({ rowKeys: ["L|Test Tee|Red"], how: "exact" });
    expect(matchImage({ sourceId: "x", sourceKey: "a", url: "u", name: "Completely Different Jacket", who: "Lucia" }, rows)).toBeNull();
    expect(matchImage({ sourceId: "x", sourceKey: "a", url: "u", name: "Test Shorts", who: "Lucia" }, rows)).toBeNull();
    expect(similarity("Faded Blue Jeans", "Jeans Faded Blue")).toBe(1);
  });

  it("validates, compresses and hashes; rejects junk and flat placeholders", async () => {
    const p = await processImage(await picture(1, 1600));
    expect(Math.max(p.width, p.height)).toBeLessThanOrEqual(900);
    expect(p.data.subarray(8, 12).toString()).toBe("WEBP");
    await expect(processImage(Buffer.from("not an image"))).rejects.toBeInstanceOf(RejectedImage);
    const flat = await sharp({ create: { width: 400, height: 400, channels: 3, background: "#777777" } }).png().toBuffer();
    await expect(processImage(flat)).rejects.toThrow(/placeholder/);
    const tiny = await picture(2, 64);
    await expect(processImage(tiny)).rejects.toThrow(/too small/);
  });

  it("near-duplicate detection survives re-encoding", async () => {
    const a = await picture(3);
    const b = await sharp(a).jpeg({ quality: 60 }).toBuffer();
    expect(hamming(await dHash(a), await dHash(b))).toBeLessThanOrEqual(NEAR_DUPLICATE_BITS);
    for (const other of [9, 11, 17]) expect(hamming(await dHash(a), await dHash(await picture(other)))).toBeGreaterThan(NEAR_DUPLICATE_BITS);
  });

  it("obeys robots.txt", () => {
    const robots = "User-agent: *\nDisallow: /private\nAllow: /private/ok\n\nUser-agent: LeonidaFieldGuide\nDisallow: /";
    expect(robotsAllows(robots, "SomeBot/1.0", "/clothes")).toBe(true);
    expect(robotsAllows(robots, "SomeBot/1.0", "/private/x")).toBe(false);
    expect(robotsAllows(robots, "SomeBot/1.0", "/private/ok/1")).toBe(true);
    expect(robotsAllows(robots, "LeonidaFieldGuide-Wardrobe/1.0", "/clothes")).toBe(false);
  });

  it("refuses sources without permission, and fetches nothing", async () => {
    for (const s of [source("pending"), source("denied"), source("granted", false)]) {
      const web = fakeWeb({});
      const r = await ingest({ adapter: adapterOf(s, [{ url: "https://example.test/a.png", name: "Test Tee", design: "Red", who: "Lucia" }]), rows, ...dirs(), userAgent: "T", fetch: web.fetch, sleep: async () => undefined });
      expect(r.stopped).toMatch(/permission|downloading/);
      expect(web.calls).toEqual([]);
    }
  });

  it("stores, de-duplicates, attributes, rate-limits and resumes", async () => {
    const d = dirs();
    const img1 = await picture(4);
    const img1again = await sharp(img1).jpeg({ quality: 70 }).toBuffer();
    const img2 = await picture(7);
    const files = { "https://example.test/1.png": img1, "https://example.test/1b.jpg": img1again, "https://example.test/2.png": img2 };
    const list = [
      { url: "https://example.test/1.png", name: "Test Shorts", design: "Black & White", who: "Jason" as const },
      { url: "https://example.test/1b.jpg", name: "Test Shorts", design: "Navy", who: "Jason" as const },
      { url: "https://example.test/2.png", name: "Test Tee", design: "Red", who: "Lucia" as const },
      { url: "https://example.test/3.png", name: "Mystery Item", who: "Lucia" as const },
    ];
    const web = fakeWeb(files);
    const waits: number[] = [];
    const first = await ingest({ adapter: adapterOf(source("granted"), list), rows, ...d, userAgent: "T", fetch: web.fetch, limit: 2, sleep: async (ms) => void waits.push(ms) });
    expect(first).toMatchObject({ stored: 1, duplicates: 1 });
    expect(waits.length).toBeGreaterThan(0); // one request at a time, spaced out
    // Second run resumes: skips the two done, handles the rest.
    const second = await ingest({ adapter: adapterOf(source("granted"), list), rows, ...d, userAgent: "T", fetch: web.fetch, sleep: async () => undefined });
    expect(second).toMatchObject({ skipped: 2, stored: 1, unmatched: ["Mystery Item"] });
    const manifest = JSON.parse(readFileSync(d.manifestPath, "utf8")) as Manifest;
    expect(Object.keys(manifest.images).sort()).toEqual(["J|Test Shorts|Black & White", "J|Test Shorts|Navy", "L|Test Tee|Red"]);
    // The re-encoded copy reused the first file.
    expect(manifest.images["J|Test Shorts|Navy"].file).toBe(manifest.images["J|Test Shorts|Black & White"].file);
    expect(manifest.images["L|Test Tee|Red"]).toMatchObject({ sourceId: "test", creator: "Some Capturer", exactDesign: true, sourceUrl: "https://example.test/2.png" });
    expect(readdirSync(d.outDir)).toHaveLength(2);
    expect(existsSync(d.statePath)).toBe(true);
  });

  it("stops on 429/403 and keeps what it had", async () => {
    const d = dirs();
    const web = fakeWeb({ "https://example.test/1.png": await picture(5), "https://example.test/2.png": "STATUS:429" });
    const r = await ingest({
      adapter: adapterOf(source("licensed"), [
        { url: "https://example.test/1.png", name: "Test Tee", design: "Red", who: "Lucia" },
        { url: "https://example.test/2.png", name: "Other Tee", design: "Blue", who: "Lucia" },
      ]),
      rows,
      ...d,
      userAgent: "T",
      fetch: web.fetch,
      sleep: async () => undefined,
    });
    expect(r.stopped).toMatch(/429/);
    expect(r.stored).toBe(1);
    expect(Object.keys((JSON.parse(readFileSync(d.manifestPath, "utf8")) as Manifest).images)).toEqual(["L|Test Tee|Red"]);
  });

  it("every registered source starts blocked until permission is recorded", () => {
    for (const s of SOURCES) {
      expect(["granted", "licensed", "pending", "denied"]).toContain(s.permission);
      if (s.permission === "pending" || s.permission === "denied") expect(s.allows.download).toBe(false);
      expect(s.attribution.url).toMatch(/^https:\/\//);
      expect(s.minIntervalMs).toBeGreaterThanOrEqual(3000);
    }
  });

  it("Leonidakit adapter: one in-game image per colourway, from the data file the page names", async () => {
    const pages: Record<string, string> = {
      "https://www.leonidakit.com/en/vetements/": '<main data-vt="/vetements/donnees-en.json?v=abc"></main>',
      "https://www.leonidakit.com/vetements/donnees-en.json?v=abc": JSON.stringify({
        a: [
          ["hauts-t-shirts-test-tee", "hauts", "t-shirts", "Test Tee", [["test-tee-red", "Red", 90, 90, [1], 0, 480, 480, 1], ["test-tee-blue", "Blue", 90, 90, [1], 0, 480, 480, 0]]],
        ],
      }),
    };
    const list = await leonidakitAdapter(SOURCES.find((s) => s.id === "leonidakit")!).list(async (url) => pages[url]);
    expect(list).toEqual([
      expect.objectContaining({ name: "Test Tee", design: "Red", url: "https://www.leonidakit.com/img/jeu/vetements/test-tee-red.webp", creator: "Leonidakit community records" }),
    ]);
    expect(matchImage(list[0], rows)).toMatchObject({ rowKeys: ["L|Test Tee|Red"], exactDesign: true });
  });
});
