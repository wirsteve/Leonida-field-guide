# Wardrobe shop catalogue: source notes

`src/content/wardrobe/catalogue.json` lists in-game clothing items (name, design, price) for the Wardrobe's Shop catalogue.

- **Source:** the community catalogue at luciaswardrobe.netlify.app (`data/catalog.js`). It states it was generated from game8.co's Lucia clothing pages. The file was fetched and parsed as JSON (never executed).
- **Kept:** item name, design, slot and price, plus a flag for items the shop lists for Jason too.
- **Dropped:**
  - store names (some are places)
  - whole outfits
  - items noted as unlockable or found in the world
  - hair and make-up
  - any item whose name or design contains a story mission title (2 items). `tests/ui/wardrobe-catalogue.test.ts` guards this.
- **No drawn or generated imagery:** every picture is a real one. It's either the player's own photo, or an authentic in-game image from an approved source. Pieces with neither show their name and colour.
- **Coverage:** mostly Lucia's clothing (about 1,065 items). Jason's list is short, so players type the rest.

## Authentic in-game images (NiaDB, by permission)

**Source investigated.** NiaDB (meowdb.com/gta6/clothes) shows the in-game preview image of each item, with Jason or Lucia wearing it in a store.
- The page has 884 item cards.
- 723 name the character the item is for; the rest are unconfirmed and have no image.
- 649 cards have an image: 410 Jason cards and 313 Lucia cards in total.
- The alt text names the design pictured, so each image maps to an exact item and design. Other designs of the same item are labelled "Pictured in …".

**Terms (meowdb.com/reuse).**
- Excerpts and facts may be reused with credit.
- Crawling, using the API, or republishing a whole catalogue needs permission first. The request is a four-line email, sent once the project is live.
- Approved tools send one request every 10 seconds, put a name and contact in the User-Agent, stop on 429 or 403, and credit NiaDB, linked to meowdb.com, on every page that shows the data.
- Game imagery belongs to its rights holders. NiaDB shows it under fair use and doesn't license it.

**Implementation.**
- `scripts/import-meowdb-clothes.ts` refuses to run until `MEOWDB_PERMISSION=granted` and `MEOWDB_CONTACT` are set.
- It makes exactly one request and stops on 429 or 403.
- It drops store names and any item naming later story content.
- It writes `src/content/wardrobe/catalogue-images.json`, which is empty until then. Images stay on NiaDB's servers.
- The Wardrobe shows the NiaDB credit wherever their images appear.

**Other sources checked.**
- **game8.co:** its terms forbid reproduction and public transmission. Not used.
- **gtafits.com:** behind a bot block. Not accessed.
- **gtawardrobe.com:** player outfit posts, not an item catalogue.
- **luciaswardrobe.netlify.app:** names only, no item images.
- **GitHub projects:** the wardrobe and clothing repos found are for GTA V or FiveM, not GTA VI.
- **Rockstar's media page:** official screenshots and key art, not per-item images.
- **Local extraction:** not feasible. The game is console-only, and pulling assets would mean getting around platform protections.
- **Footage frames:** only the player's own captures (the photo feature covers this). Downloading other people's videos breaks those platforms' terms.
