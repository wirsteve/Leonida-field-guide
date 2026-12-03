/**
 * Wardrobe image ingestion: shared types.
 *
 * Every image in the Wardrobe library is an authentic in-game image from a
 * source whose reuse terms allow it. Sources are listed in
 * src/content/wardrobe/image-sources.json with their permission status; the
 * pipeline refuses any source that isn't cleared for the action it needs
 * (downloading, or only linking).
 */

export type Permission =
  /** The owner granted permission (keep the evidence: email date, page). */
  | "granted"
  /** A licence that allows reuse (e.g. CC BY / CC BY-SA), with attribution. */
  | "licensed"
  /** Asked, waiting for an answer. Nothing is fetched. */
  | "pending"
  /** Terms forbid it, or the owner said no. Nothing is fetched. */
  | "denied";

export interface ImageSource {
  id: string;
  name: string;
  homepage: string;
  permission: Permission;
  /** What the permission or licence covers. */
  allows: { download: boolean; hotlink: boolean };
  /** Shown wherever the source's images appear. */
  attribution: { text: string; url: string };
  /** Licence identifier when `licensed` (e.g. "CC-BY-SA-4.0"). */
  licence?: string;
  /** Where the permission or licence is recorded (an email date, a policy URL). */
  evidence: string;
  /** Minimum milliseconds between requests to this host. */
  minIntervalMs: number;
  notes?: string;
}

/** One image a source offers for one clothing item (and, when known, one colourway). */
export interface SourceImage {
  sourceId: string;
  /** The source's own key for the item, stable between runs. */
  sourceKey: string;
  url: string;
  pageUrl?: string;
  name: string;
  /** The colourway the image shows, if the source says. */
  design?: string;
  who?: "Jason" | "Lucia";
  /** The person who captured the image, when the source credits one. */
  creator?: string;
}

/** A stored, validated image in the library. */
export interface LibraryImage {
  /** Catalogue key of the item and design ("J|Name|Design"). */
  itemKey: string;
  file: string;
  width: number;
  height: number;
  bytes: number;
  sha256: string;
  /** 64-bit difference hash (hex), for near-duplicate detection. */
  dhash: string;
  sourceId: string;
  sourceUrl: string;
  pageUrl?: string;
  creator?: string;
  /** True when the image shows exactly this design (not another colourway of the item). */
  exactDesign: boolean;
  /** The colourway the image shows, when the source says. */
  pictured?: string;
  fetchedAt: string;
}

export interface Manifest {
  version: 1;
  images: Record<string, LibraryImage>;
}
