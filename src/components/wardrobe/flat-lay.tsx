"use client";

import type { WardrobeColour as Colour, WardrobeItem } from "@/contracts";
import { cx } from "@/components/ui/cx";
import { usePhotos } from "./photos";
import imageSources from "@/content/wardrobe/image-sources.json";

/** Solid swatch colours (only for the small colour dot when a piece has no picture). */
const SWATCH: Record<Colour, string> = {
  black: "#1d1d1f",
  white: "#fbfaf6",
  grey: "#9a9a9e",
  navy: "#22305a",
  beige: "#d4bc94",
  brown: "#76492b",
  denim: "#4d6f9c",
  red: "#cf3a36",
  orange: "#e9792f",
  yellow: "#efc63d",
  green: "#3f8a4d",
  teal: "#1f9e98",
  blue: "#2f6fe0",
  purple: "#8b4fc9",
  pink: "#ec6aa8",
  print: "conic-gradient(#ec7a2d 0 25%, #1f9e98 0 50%, #f0c83a 0 75%, #ec6aa8 0)",
  metallic: "linear-gradient(135deg, #f3d77a, #a8a8a8)",
};

type Piece = Pick<WardrobeItem, "id" | "name" | "slot" | "colour" | "image">;

/** The real picture for a piece: the player's own photo first, then the in-game catalogue image. */
export function usePieceImage(piece: Piece): string | undefined {
  const photos = usePhotos();
  return photos[piece.id] ?? piece.image;
}

/**
 * A piece's picture. Only real images are shown (the player's own photo or an
 * authentic in-game image); without one, the tile says so plainly with the
 * name and colour instead of drawing an imitation.
 */
export function PieceImage({ piece, className, label = true }: { piece: Piece; className?: string; label?: boolean }) {
  const src = usePieceImage(piece);
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- real in-game images from an approved host, or a local data URL
      <img src={src} alt={piece.name} loading="lazy" decoding="async" referrerPolicy="no-referrer" className={cx("bg-[#d9d4c7] object-cover", className)} />
    );
  }
  return (
    <span className={cx("flex flex-col items-center justify-center gap-1.5 bg-ivory/5 p-2 text-center", className)} role="img" aria-label={`${piece.name}: no picture yet`}>
      <span aria-hidden className="size-4 shrink-0 rounded-full ring-1 ring-inset ring-ivory/25" style={{ background: SWATCH[piece.colour] }} />
      {label && <span className="line-clamp-3 text-[0.6875rem] leading-tight text-ivory-3">{piece.name}</span>}
    </span>
  );
}

/**
 * An outfit as a board of its real pictures: the main pieces large, extras
 * small. Pieces without a picture show their name instead.
 */
export function FlatLay({ pieces, className }: { pieces: Piece[]; className?: string }) {
  const photos = usePhotos();
  // No real picture of any piece: skip the board (the list below says it all).
  if (!pieces.some((p) => photos[p.id] ?? p.image)) return null;
  const main = pieces.filter((p) => p.slot === "onepiece" || p.slot === "top" || p.slot === "bottom" || p.slot === "outer");
  const rest = pieces.filter((p) => !main.includes(p));
  return (
    <div className={cx("grid h-[220px] grid-cols-[repeat(auto-fit,minmax(0,1fr))] gap-1.5 overflow-hidden rounded-2xl", className)} aria-hidden>
      {main.map((p) => (
        <PieceImage key={p.id} piece={p} className="size-full min-w-0 rounded-xl" />
      ))}
      {rest.length > 0 && (
        <div className="grid min-w-0 grid-rows-[repeat(auto-fit,minmax(0,1fr))] gap-1.5">
          {rest.map((p) => (
            <PieceImage key={p.id} piece={p} className="size-full min-h-0 rounded-xl" />
          ))}
        </div>
      )}
    </div>
  );
}

/** Credits for every cleared image source, wherever their images appear. */
export const isSourcedImage = (url: string | undefined) => Boolean(url && (url.startsWith("/wardrobe/items/") || /^https:\/\/([a-z0-9-]+\.)*meowdb\.com\//.test(url)));
/** Kept for existing callers. */
export const fromNiaDB = isSourcedImage;

export function ImageCredit({ className }: { className?: string }) {
  const cleared = (imageSources as { name: string; permission: string; attribution: { text: string; url: string } }[]).filter(
    (s) => s.permission === "granted" || s.permission === "licensed",
  );
  const credits = cleared.length ? cleared : (imageSources as { attribution: { text: string; url: string } }[]).slice(0, 1);
  return (
    <p className={cx("text-[0.75rem] leading-snug text-ivory-3", className)}>
      In-game item images and item data:{" "}
      {credits.map((s, i) => (
        <span key={s.attribution.url}>
          {i > 0 && ", "}
          <a href={s.attribution.url} target="_blank" rel="noopener" className="underline decoration-ivory/30 underline-offset-2 hover:text-ivory-2">
            {s.attribution.text}
          </a>
        </span>
      ))}
      . Game imagery © Rockstar Games.
    </p>
  );
}
