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
- **No images are copied.** Items are drawn by the app's own garment shapes in colours parsed from the design name.
- **Coverage:** mostly Lucia's clothing (about 1,065 items). Jason's list is short, so players type the rest.
