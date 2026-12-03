import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import type { CatalogueRow } from "@/components/wardrobe/catalogue";
import { matchImage } from "./match";
import { hamming, NEAR_DUPLICATE_BITS, processImage, RejectedImage } from "./process";
import { robotsAllows } from "./robots";
import type { ImageSource, LibraryImage, Manifest, SourceImage } from "./types";

/**
 * Reusable, resumable image ingestion for the Wardrobe library.
 *
 *  1. Permission gate: only sources marked "granted" or "licensed" whose
 *     terms allow downloading are fetched at all.
 *  2. robots.txt is read and obeyed for every host before fetching from it.
 *  3. One request at a time per host, at the source's minimum interval; a
 *     429 or 403 stops the run (state is saved, nothing is retried around it).
 *  4. Each image is matched to a catalogue key, validated, compressed to WebP
 *     and hashed; exact and near-duplicates (same SHA-256 or dHash within
 *     NEAR_DUPLICATE_BITS) reuse the stored file instead of adding another.
 *  5. State and manifest are written after every image, so a run can stop at
 *     any point and pick up where it left off.
 */
export interface Adapter {
  source: ImageSource;
  /** Lists the images the source offers (using the polite fetcher). */
  list(fetchText: (url: string) => Promise<string>): Promise<SourceImage[]>;
}

export class StopRun extends Error {}

export interface FetchLike {
  (url: string, init: { headers: Record<string, string> }): Promise<{ status: number; ok: boolean; text(): Promise<string>; arrayBuffer(): Promise<ArrayBuffer>; headers: { get(name: string): string | null } }>;
}

interface State {
  version: 1;
  done: Record<string, string>;
}

export interface IngestOptions {
  adapter: Adapter;
  rows: CatalogueRow[];
  /** Where WebP files go (e.g. public/wardrobe/items) and the URL prefix the app uses for them. */
  outDir: string;
  publicPrefix: string;
  manifestPath: string;
  statePath: string;
  userAgent: string;
  fetch: FetchLike;
  /** Item names to drop (later story content). */
  banned?: string[];
  limit?: number;
  sleep?: (ms: number) => Promise<void>;
  now?: () => string;
  log?: (line: string) => void;
}

export interface IngestReport {
  listed: number;
  stored: number;
  duplicates: number;
  unmatched: string[];
  rejected: { url: string; reason: string }[];
  skipped: number;
  stopped?: string;
}

const readJson = <T,>(path: string, fallback: T): T => (existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : fallback);

function writeJsonAtomic(path: string, value: unknown) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(value, null, 1)}\n`);
  renameSync(tmp, path);
}

export function assertPermitted(source: ImageSource) {
  const cleared = source.permission === "granted" || source.permission === "licensed";
  if (!cleared || !source.allows.download) {
    throw new StopRun(`${source.name}: permission is "${source.permission}"${cleared ? " but downloading isn't covered" : ""}. Nothing fetched. (${source.evidence})`);
  }
}

export async function ingest(o: IngestOptions): Promise<IngestReport> {
  const { adapter } = o;
  const source = adapter.source;
  try {
    assertPermitted(source);
  } catch (e) {
    return { listed: 0, stored: 0, duplicates: 0, unmatched: [], rejected: [], skipped: 0, stopped: (e as Error).message };
  }
  const sleep = o.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const now = o.now ?? (() => new Date().toISOString());
  const log = o.log ?? (() => undefined);
  const headers = { "User-Agent": o.userAgent };

  // Polite fetching: robots.txt per host, one request at a time, a minimum gap, stop on 429/403.
  const lastAt = new Map<string, number>();
  const robots = new Map<string, string>();
  async function politeGet(url: string) {
    const u = new URL(url);
    const wait = (lastAt.get(u.host) ?? 0) + source.minIntervalMs - Date.now();
    if (wait > 0) await sleep(wait);
    for (let attempt = 0; ; attempt++) {
      lastAt.set(u.host, Date.now());
      const res = await o.fetch(url, { headers });
      if (res.status === 429 || res.status === 403) throw new StopRun(`${u.host} answered ${res.status}: stopping, as asked.`);
      if (res.status >= 500 && attempt < 2) {
        await sleep(source.minIntervalMs * (attempt + 2));
        continue;
      }
      return res;
    }
  }
  async function allowed(url: string) {
    const u = new URL(url);
    if (!robots.has(u.host)) {
      const res = await politeGet(`${u.protocol}//${u.host}/robots.txt`);
      robots.set(u.host, res.ok ? await res.text() : "");
    }
    return robotsAllows(robots.get(u.host)!, o.userAgent, u.pathname + u.search);
  }
  const fetchText = async (url: string) => {
    if (!(await allowed(url))) throw new StopRun(`robots.txt disallows ${url}`);
    const res = await politeGet(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    return res.text();
  };

  const state = readJson<State>(o.statePath, { version: 1, done: {} });
  const manifest = readJson<Manifest>(o.manifestPath, { version: 1, images: {} });
  const report: IngestReport = { listed: 0, stored: 0, duplicates: 0, unmatched: [], rejected: [], skipped: 0 };
  const banned = (o.banned ?? []).map((b) => b.toLowerCase()).filter((b) => b.length >= 6);
  const save = () => {
    writeJsonAtomic(o.statePath, state);
    writeJsonAtomic(o.manifestPath, manifest);
  };

  try {
    const images = await adapter.list(fetchText);
    report.listed = images.length;
    let processed = 0;
    for (const img of images) {
      if (o.limit !== undefined && processed >= o.limit) break;
      if (state.done[img.url]) {
        report.skipped++;
        continue;
      }
      processed++;
      const label = `${img.name}${img.design ? ` (${img.design})` : ""}`;
      if (banned.some((b) => label.toLowerCase().includes(b))) {
        state.done[img.url] = "skipped:spoiler";
        save();
        continue;
      }
      const match = matchImage(img, o.rows);
      if (!match) {
        report.unmatched.push(label);
        state.done[img.url] = "unmatched";
        save();
        continue;
      }
      if (!(await allowed(img.url))) {
        report.rejected.push({ url: img.url, reason: "robots.txt disallows" });
        state.done[img.url] = "rejected:robots";
        save();
        continue;
      }
      try {
        const res = await politeGet(img.url);
        if (!res.ok) throw new RejectedImage(`HTTP ${res.status}`);
        const type = res.headers.get("content-type") ?? "";
        if (type && !type.startsWith("image/")) throw new RejectedImage(`not an image (${type})`);
        const p = await processImage(Buffer.from(await res.arrayBuffer()));
        const existing = Object.values(manifest.images).find((m) => m.sha256 === p.sha256 || hamming(m.dhash, p.dhash) <= NEAR_DUPLICATE_BITS);
        let file: string;
        if (existing) {
          file = existing.file;
          report.duplicates++;
        } else {
          mkdirSync(o.outDir, { recursive: true });
          const name = `${p.sha256.slice(0, 20)}.webp`;
          writeFileSync(join(o.outDir, name), p.data);
          file = `${o.publicPrefix}/${name}`;
          report.stored++;
        }
        for (const key of match.rowKeys) {
          const current = manifest.images[key];
          // An image of the exact colourway beats one of another colourway.
          if (current?.exactDesign && !match.exactDesign) continue;
          const entry: LibraryImage = {
            itemKey: key,
            file,
            width: p.width,
            height: p.height,
            bytes: p.data.length,
            sha256: p.sha256,
            dhash: p.dhash,
            sourceId: source.id,
            sourceUrl: img.url,
            ...(img.pageUrl ? { pageUrl: img.pageUrl } : {}),
            ...(img.creator ? { creator: img.creator } : {}),
            exactDesign: match.exactDesign,
            ...(img.design ? { pictured: img.design } : {}),
            fetchedAt: now(),
          };
          manifest.images[key] = entry;
        }
        state.done[img.url] = existing ? "dup" : "ok";
      } catch (e) {
        if (e instanceof StopRun) throw e;
        const reason = e instanceof Error ? e.message : String(e);
        report.rejected.push({ url: img.url, reason });
        state.done[img.url] = `rejected:${reason}`;
      }
      save();
      log(`${processed}${o.limit ? `/${o.limit}` : ""} ${label}: ${state.done[img.url]}`);
    }
  } catch (e) {
    if (!(e instanceof StopRun)) throw e;
    report.stopped = e.message;
  }
  save();
  return report;
}
