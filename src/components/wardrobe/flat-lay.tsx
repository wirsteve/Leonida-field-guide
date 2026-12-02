"use client";

import { useId } from "react";
import type { WardrobeColour as Colour, WardrobeItem } from "@/contracts";
import { cx } from "@/components/ui/cx";
import { kindInfo, type Icon } from "./kinds";
import { coloursIn, kindOf } from "./outfits";
import { usePhotos } from "./photos";

/** Garment colours, tuned to read well on the paper-coloured board. */
const FILL: Record<Colour, string> = {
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
  print: "print",
  metallic: "metal",
};

/** Simple garment silhouettes on a 64×64 grid (original drawings). */
const SHAPES: Record<Icon, { d: string; detail?: string; stroke?: boolean }> = {
  tee: { d: "M21 8 L27 6 Q32 11 37 6 L43 8 L58 18 L52 29 L46 25 L46 58 L18 58 L18 25 L12 29 L6 18 Z" },
  polo: {
    d: "M21 8 L27 6 L32 10 L37 6 L43 8 L58 18 L52 29 L46 25 L46 58 L18 58 L18 25 L12 29 L6 18 Z",
    detail: "M27 6 L29 13 L32 10 L35 13 L37 6 M32 10 L32 21",
  },
  tank: { d: "M22 6 L27 6 Q32 15 37 6 L42 6 L42 19 Q47 25 47 32 L47 58 L17 58 L17 32 Q17 25 22 19 Z" },
  shirt: {
    d: "M20 8 L26 5 L32 12 L38 5 L44 8 L58 41 L51 44 L46 27 L46 59 L18 59 L18 27 L13 44 L6 41 Z",
    detail: "M26 5 L32 14 L38 5 M32 14 L32 59",
  },
  hoodie: {
    d: "M22 11 Q32 -1 42 11 L46 12 L58 43 L51 46 L46 28 L46 58 L18 58 L18 28 L13 46 L6 43 L18 12 Z",
    detail: "M24 12 Q32 20 40 12 M24 44 L40 44 L42 52 L22 52 Z",
  },
  longsleeve: { d: "M20 8 L26 6 Q32 11 38 6 L44 8 L58 41 L51 44 L46 27 L46 58 L18 58 L18 27 L13 44 L6 41 Z", detail: "M18 54 L46 54" },
  swimtop: { d: "M13 22 L30 22 L25 38 Q16 39 13 30 Z M34 22 L51 22 L51 30 Q48 39 39 38 Z", detail: "M20 22 L26 8 M44 22 L38 8 M30 24 L34 24" },
  jacket: {
    d: "M20 6 L28 4 L32 20 L36 4 L44 6 L58 43 L51 46 L47 28 L47 60 L34 60 L32 22 L30 60 L17 60 L17 28 L13 46 L6 43 Z",
    detail: "M28 4 L25 16 L32 22 M36 4 L39 16 L32 22",
  },
  puffer: {
    d: "M19 7 L27 5 Q32 9 37 5 L45 7 L58 42 L50 46 L46 30 L46 59 L18 59 L18 30 L14 46 L6 42 Z",
    detail: "M18 22 L46 22 M18 34 L46 34 M18 46 L46 46 M32 7 L32 59",
  },
  trousers: { d: "M17 4 L47 4 L50 60 L36 60 L32 22 L28 60 L14 60 Z", detail: "M17 10 L47 10" },
  shorts: { d: "M14 14 L50 14 L54 44 L36 46 L32 29 L28 46 L10 44 Z", detail: "M14 19 L50 19" },
  skirt: { d: "M21 10 L43 10 L54 52 L10 52 Z", detail: "M21 15 L43 15" },
  swimbottom: { d: "M14 22 L50 22 L40 36 Q32 42 24 36 Z" },
  dress: { d: "M24 4 L28 4 Q32 11 36 4 L40 4 L40 19 L44 26 L55 61 L9 61 L20 26 L24 19 Z", detail: "M21 26 L43 26" },
  suit: {
    d: "M18 2 L26 1 L32 15 L38 1 L46 2 L57 31 L51 33 L46 22 L46 37 L18 37 L18 22 L13 33 L7 31 Z M20 38 L44 38 L46 63 L35 63 L32 46 L29 63 L18 63 Z",
    detail: "M26 1 L24 11 L32 15 M38 1 L40 11 L32 15",
  },
  jumpsuit: { d: "M22 4 L42 4 L44 23 L48 62 L36 62 L32 37 L28 62 L16 62 L20 23 Z", detail: "M20 26 L44 26" },
  swimsuit: { d: "M22 6 L27 6 Q32 16 37 6 L42 6 L45 30 L40 45 Q32 51 24 45 L19 30 Z" },
  sneaker: { d: "M5 40 L6 29 L21 25 L29 32 L44 34 Q59 36 59 45 L59 49 L5 49 Z", detail: "M5 44 L59 44 M22 29 L26 36 M27 28 L30 35" },
  boot: { d: "M15 6 L31 6 L31 33 Q49 35 55 42 L55 53 L15 53 Z", detail: "M15 48 L55 48" },
  heel: { d: "M6 50 Q5 41 14 40 L26 40 Q40 36 50 23 L56 25 L55 37 L55 60 L51 60 L50 41 Q40 46 26 50 Z", detail: "M50 24 Q52 32 51 40" },
  sandal: { d: "M6 45 Q6 37 20 38 Q34 40 46 38 Q58 37 58 45 Q58 52 46 51 Q34 49 20 52 Q6 53 6 45 Z", detail: "M16 39 Q22 28 30 40 M38 39 Q46 30 52 39" },
  loafer: { d: "M5 45 Q5 34 22 34 L36 36 Q57 38 59 46 L59 51 L5 51 Z", detail: "M24 36 Q30 41 37 37" },
  cap: { d: "M11 39 Q11 16 31 16 Q49 16 49 39 Z M43 34 L62 38 L60 43 L43 41 Z", detail: "M30 16 L30 39" },
  beanie: { d: "M14 43 Q14 14 32 14 Q50 14 50 43 Z M12 40 L52 40 L52 51 L12 51 Z", detail: "M32 9 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0" },
  brim: { d: "M21 37 Q21 15 32 15 Q43 15 43 37 Z M3 41 Q32 30 61 41 Q32 50 3 41 Z", detail: "M21 34 L43 34" },
  glasses: { d: "M5 27 L28 27 L26 40 Q16 45 8 38 Z M36 27 L59 27 L56 38 Q48 45 38 40 Z", detail: "M28 30 Q32 25 36 30" },
  chain: { d: "M12 10 Q32 60 52 10", stroke: true, detail: "M32 34 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0" },
  watch: { d: "M26 4 L38 4 L38 60 L26 60 Z M32 32 m-11 0 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0", detail: "M32 25 L32 32 L37 35" },
  earrings: { d: "M20 34 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M44 34 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0", stroke: true },
  bag: { d: "M13 27 L51 27 L55 57 L9 57 Z", detail: "M22 27 Q32 6 42 27" },
  accessory: { d: "M32 10 L52 32 L32 54 L12 32 Z" },
};

const OUTLINE = "rgba(20,20,24,0.55)";

export function Garment({ item, className }: { item: Pick<WardrobeItem, "id" | "name" | "slot" | "colour">; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const photo = usePhotos()[item.id];
  if (photo) {
    // The player's own photo of the piece, framed like a print on the board.
    return (
      <span className={cx("block aspect-square overflow-hidden rounded-xl bg-white p-1 shadow-md", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a local data URL, not a remote image */}
        <img src={photo} alt={item.name} className="size-full rounded-lg object-cover" />
      </span>
    );
  }
  const icon = kindInfo(kindOf(item)).icon;
  const shape = SHAPES[icon];
  const raw = FILL[item.colour];
  const fill = raw === "print" ? `url(#p${uid})` : raw === "metal" ? `url(#m${uid})` : raw;
  const light = item.colour === "white" || item.colour === "beige" || item.colour === "yellow" || item.colour === "metallic";
  // Two-tone designs ("Red & Navy") draw their trim in the second colour.
  const second = coloursIn(item.name).find((c) => c !== item.colour && FILL[c] !== "print" && FILL[c] !== "metal");
  const detail = second ? FILL[second] : light || item.colour === "print" ? "rgba(20,20,24,0.35)" : "rgba(255,255,255,0.35)";
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={item.name}>
      <defs>
        <pattern id={`p${uid}`} width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" fill="#1f9e98" />
          <circle cx="3" cy="3" r="2.6" fill="#ec7a2d" />
          <circle cx="9" cy="9" r="2.6" fill="#efc63d" />
          <path d="M8 1 Q10 4 7 6" stroke="#fbfaf6" strokeWidth="1.2" fill="none" />
        </pattern>
        <linearGradient id={`m${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={/silver|chrome/i.test(item.name) ? "#f1f1f1" : "#f6dc85"} />
          <stop offset="1" stopColor={/silver|chrome/i.test(item.name) ? "#8d8d92" : "#b8862d"} />
        </linearGradient>
      </defs>
      {shape.stroke ? (
        <path d={shape.d} fill="none" stroke={fill} strokeWidth="3.5" strokeLinecap="round" />
      ) : (
        <path d={shape.d} fill={fill} stroke={OUTLINE} strokeWidth="1.2" strokeLinejoin="round" fillRule="evenodd" />
      )}
      {shape.detail && <path d={shape.detail} fill="none" stroke={shape.stroke ? fill : detail} strokeWidth={second ? 2.6 : 1.3} strokeLinecap="round" />}
    </svg>
  );
}

/**
 * The outfit laid out flat, like a stylist's photo: hat and glasses up top,
 * jacket beside the top, then bottoms and shoes, accessories down the side.
 */
export function FlatLay({ pieces, className }: { pieces: WardrobeItem[]; className?: string }) {
  const at = (slot: WardrobeItem["slot"]) => pieces.filter((p) => p.slot === slot);
  const [hat] = at("hat");
  const [glasses] = at("glasses");
  const [outer] = at("outer");
  const [top] = at("top");
  const [bottom] = at("bottom");
  const [onepiece] = at("onepiece");
  const [shoes] = at("shoes");
  const accessories = at("accessory");
  return (
    <div
      className={cx("relative h-[220px] overflow-hidden rounded-2xl", className)}
      style={{ background: "radial-gradient(120% 90% at 30% 20%, #f4efe4 0%, #e6dfd0 100%)" }}
      aria-hidden
    >
      {hat && <Garment item={hat} className="absolute left-[6%] top-[4%] w-[22%] -rotate-6 drop-shadow-sm" />}
      {glasses && <Garment item={glasses} className="absolute right-[6%] top-[4%] w-[20%] rotate-6 drop-shadow-sm" />}
      {outer && <Garment item={outer} className="absolute left-[3%] top-[30%] w-[30%] -rotate-[10deg] drop-shadow-md" />}
      {onepiece ? (
        <Garment item={onepiece} className="absolute left-1/2 top-[3%] w-[42%] -translate-x-1/2 drop-shadow-md" />
      ) : (
        <>
          {top && <Garment item={top} className="absolute left-1/2 top-[3%] w-[32%] -translate-x-1/2 drop-shadow-md" />}
          {bottom && <Garment item={bottom} className="absolute left-1/2 top-[44%] w-[28%] -translate-x-[45%] rotate-2 drop-shadow-md" />}
        </>
      )}
      {shoes && (
        <>
          <Garment item={shoes} className="absolute bottom-[1%] left-[5%] w-[24%] -rotate-6 drop-shadow-sm" />
          <Garment item={shoes} className="absolute bottom-[9%] left-[12%] w-[24%] rotate-3 drop-shadow-sm" />
        </>
      )}
      {accessories.slice(0, 2).map((a, i) => (
        <Garment key={a.id} item={a} className={cx("absolute right-[7%] w-[17%] drop-shadow-sm", i === 0 ? "top-[36%] rotate-12" : "top-[64%] -rotate-6")} />
      ))}
    </div>
  );
}
