import { createHash } from "node:crypto";
import sharp, { type Metadata } from "sharp";

/**
 * Validation, compression and hashing for library images (sharp, which
 * ships with Next.js). Rejects anything that isn't a real, decodable picture
 * of reasonable size, and anything that looks like a placeholder (nearly a
 * single flat colour).
 */
export const LIMITS = { minSide: 160, maxBytes: 20 * 1024 * 1024, maxSide: 900, quality: 80 };

export interface Processed {
  data: Buffer;
  width: number;
  height: number;
  sha256: string;
  dhash: string;
}

export class RejectedImage extends Error {}

/** 64-bit difference hash: resize to 9×8 greyscale, compare neighbours. Hex string. */
export async function dHash(input: Buffer): Promise<string> {
  const px = await sharp(input).greyscale().resize(9, 8, { fit: "fill" }).raw().toBuffer();
  let hex = "";
  for (let i = 0; i < 64; i += 4) {
    let nibble = 0;
    for (let b = 0; b < 4; b++) {
      const y = Math.floor((i + b) / 8);
      const x = (i + b) % 8;
      nibble = (nibble << 1) | (px[y * 9 + x] > px[y * 9 + x + 1] ? 1 : 0);
    }
    hex += nibble.toString(16);
  }
  return hex;
}

/** Hashes this close are the same picture (re-encoded, resized or recompressed). */
export const NEAR_DUPLICATE_BITS = 8;

const POP = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];

/** Bits that differ between two hashes (0 = identical picture; ≤ NEAR_DUPLICATE_BITS ≈ same picture re-encoded). */
export function hamming(a: string, b: string): number {
  let n = 0;
  for (let i = 0; i < Math.max(a.length, b.length); i++) n += POP[(parseInt(a[i] ?? "0", 16) ^ parseInt(b[i] ?? "0", 16)) & 15];
  return n;
}

export async function processImage(input: Buffer): Promise<Processed> {
  if (input.length > LIMITS.maxBytes) throw new RejectedImage(`too large (${input.length} bytes)`);
  let meta: Metadata;
  try {
    meta = await sharp(input).metadata();
  } catch {
    throw new RejectedImage("not a decodable image");
  }
  if (!meta.width || !meta.height) throw new RejectedImage("no dimensions");
  if (Math.min(meta.width, meta.height) < LIMITS.minSide) throw new RejectedImage(`too small (${meta.width}×${meta.height})`);
  const stats = await sharp(input).stats();
  const spread = stats.channels.slice(0, 3).reduce((n, c) => n + c.stdev, 0) / 3;
  if (spread < 4) throw new RejectedImage("looks like a flat placeholder");
  const data = await sharp(input)
    .rotate()
    .resize({ width: LIMITS.maxSide, height: LIMITS.maxSide, fit: "inside", withoutEnlargement: true })
    .webp({ quality: LIMITS.quality })
    .toBuffer();
  const out = await sharp(data).metadata();
  return {
    data,
    width: out.width ?? 0,
    height: out.height ?? 0,
    sha256: createHash("sha256").update(data).digest("hex"),
    dhash: await dHash(data),
  };
}
