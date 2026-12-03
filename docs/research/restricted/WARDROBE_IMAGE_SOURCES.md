# Wardrobe: authentic clothing image sources (investigated 2026-12-03)

**Rule:** the Wardrobe only shows real images, meaning the player's own photos or authentic in-game images from a source that permits reuse. No illustrations, AI images, placeholders or generic photos.

**Method:**
- Sources were checked politely: their robots.txt was read first, requests were sequential and a few seconds apart, and no protections were bypassed.
- Only data files that sources publish were read. No site JavaScript was executed.

## Findings

| Source | What the images are | Coverage | Size | Access | Reuse permission |
|---|---|---|---|---|---|
| **Leonidakit** (`leonidakit.com/en/vetements/`) | In-game store-menu captures, one per colourway | **890 items, 2,531 colourways, 2,490 with an image** (192 with a second view). No Jason/Lucia field. | 728×728 WebP, plus a 480 px thumbnail | robots allows; open JSON at `/vetements/donnees-en.json?v=…`; CORS `*`; no hotlink block | **None.** "All rights reserved" for own texts, code and tools. Images are credited to "community records". Ask `contact [at] leonidakit [dot] com`. |
| **NiaDB** (`meowdb.com/gta6/clothes`) | In-game store previews of the character wearing the item | 884 cards; 649 with an image (one per item, colourway named in the alt text) | 495×660 WebP | Crawling only with permission; 1 request every 10 s; named User-Agent; stop on 429/403 | **Permission route documented** (four-line email; credit NiaDB on every page). Request pending. |
| **GTA Town** (`gtatown.com/style/clothes`) | Frames from YouTube creators' videos, credited per creator, "© Rockstar Games" | 1,467 items / 4,258 colourways; **357 items with an image (24%)**, one colourway each; 675 outfit photos | 400×400 cut-outs; outfits about 565×848 | robots allows `/style/`; API has no clothing endpoints | **Not covered.** The data licence lists vehicles, weapons, missions and so on, not clothing or images. The images belong to the YouTube creators and Rockstar. |
| **six.mics.dev** (`/clothes`) | 3D renders of game files extracted from the Xbox version, not in-game captures | 3,290 models (1,646 male / 1,644 female), no colourways; colours partly "our pairing" | 400×400 WebP renders | robots allows; JSON at `/explorer/data/clothes.json` | **None.** The footer says images belong to Rockstar. It also hosts the extracted models. |
| **Vice and Seek** (`viceandseek.com`) | Not evaluated | n/a | n/a | **robots.txt blocks Anthropic agents** (and `/api/` for all) | n/a. The owner can check it by hand. |
| **OpenVI** (GitHub `TheoBIET/OpenVI`) | Asset browser (GPL-3.0). Garments open as 3D models on a mannequin. | Advertises 1,349 garments, but the maintainers' status log marks the clothes path "never seen" on real files | 144 px thumbnails or manual screenshots only; no batch image export | Needs the game's own files, copied off a console | **Not viable.** Getting console files means circumventing console protection. The renders use OpenVI's own lighting and only the first of three tint layers, so they are not authentic in-game images. Publishing them would republish Rockstar assets. |

Also ruled out earlier:
- **game8:** its terms forbid reproduction.
- **gtafits.com:** bot-blocked.
- **luciaswardrobe:** names only.
- **The awesome-gta6-reverse-engineering list:** console dumps.
- **Rockstar's site images:** key art, not clothing items.

**Ranking by real per-colourway images:**
1. Leonidakit (2,490)
2. NiaDB (649, one per item)
3. GTA Town (357, one per item, low quality)

The other sources do not qualify.

## Pipeline (`src/content/tooling/images/`, `scripts/ingest-wardrobe-images.ts`)

- **Registry:** `src/content/wardrobe/image-sources.json` records each source's permission (`granted`, `licensed`, `pending` or `denied`), what it allows (download or hotlink), its attribution, its evidence and its rate limit. The pipeline refuses any source that is not cleared to download, before making a single request.
- **Adapters** (`sources.ts`) list the images a source offers: NiaDB from its clothes page, Leonidakit from the data file its page names. Adding a source means writing one adapter and adding one registry entry.
- **Politeness:**
  - robots.txt is read for every host and obeyed.
  - One request at a time per host, at the source's minimum interval.
  - A named User-Agent.
  - Up to two retries on server errors.
  - **A 429 or 403 stops the run.**
- **Matching:** each image maps to catalogue keys (`J|Name|Design`, `L|…`, `B|…`). It tries an exact colourway first, then the same item in another colourway (flagged, so the app says "Pictured in …"), then a strict word match. Anything below the threshold is reported as unmatched, never guessed. Items naming later story content are skipped.
- **Validation and compression (sharp):**
  - The image must decode.
  - Its smaller side must be at least 160 px, and it must be under 20 MB.
  - Near-flat images (likely placeholders) are rejected.
  - Images are converted to WebP at quality 80 and at most 900 px on the long side.
- **Deduplication:** an exact SHA-256 match, or a 64-bit dHash within 8 bits (re-encodes and resizes), reuses the stored file.
- **Storage:** files go in `public/wardrobe/items/<sha>.webp`. `src/content/wardrobe/images-manifest.json` records, per catalogue key: file, size, hashes, source, source URL, page URL, creator, whether the image shows the exact colourway, the colourway it shows, and the fetch time.
- **Resumable:** `.cache/wardrobe-images/<source>.json` holds per-image state and is written after every image, along with the manifest. A re-run skips what is done.
- **Attribution:** the Wardrobe credits every cleared source (and its creators) wherever its images appear, plus "Game imagery © Rockstar Games".
