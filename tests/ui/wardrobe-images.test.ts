import { describe, expect, it } from "vitest";
import { parseCards, toCatalogueRows } from "@/content/tooling/meowdb-clothes";
import { fromCatalogue, toEntry } from "@/components/wardrobe/catalogue";
import images from "@/content/wardrobe/catalogue-images.json";

// A made-up page in the source's markup (no real data is checked in until permission is granted).
const PAGE = `
<ul class="lk-grid">
<li id="test-shorts" class="lk-card" data-look-card="" data-i="0" data-name="test shorts" data-tag="Shorts" data-who="Jason" data-place="Some Store" data-slot="Bottoms"><div class="lk-pic"><img src="/gta6/media/footage/test-shorts.webp" alt="Jason previews the Test Shorts in Black &amp; White at Some Store." width="495" height="660" data-look-img=""/></div><div class="lk-body"><h3>Test Shorts</h3><p class="lk-prices"><span>Black &amp; White <b>$210</b></span><span>Navy <b>$1,250</b></span></p><p class="lk-loc">Some Store · Shorts</p></div></li>
<li id="test-cap" class="lk-card" data-look-card="" data-i="1" data-name="test cap" data-tag="Caps" data-who="Lucia" data-place="Other Store" data-slot="Accessories"><div class="lk-pic"><img src="/gta6/media/footage/test-cap.webp" alt="Lucia previews Test Cap in Red at Other Store." data-look-img=""/></div><div class="lk-body"><h3>Test Cap</h3><p class="lk-prices"><span>Red <b>$90</b></span></p></div></li>
<li id="test-jacket" class="lk-card" data-look-card="" data-i="2" data-name="test jacket" data-tag="Jackets" data-who="Lucia" data-slot="Tops"><div class="lk-pic"><img src="/gta6/media/footage/test-jacket.webp" alt="Lucia previews Test Bomber Jacket in Olive at Store." data-look-img=""/></div><div class="lk-body"><h3>Test Bomber Jacket</h3><p class="lk-prices"><span>Olive <b>$400</b></span></p></div></li>
<li id="no-image" class="lk-card" data-look-card="" data-i="3" data-name="no image skirt" data-tag="Skirts"><span class="lk-noimg"></span><div class="lk-body"><h3>No Image Skirt</h3><p class="lk-prices"><span>Black <b>$301</b></span></p></div></li>
</ul>`;

describe("in-game image catalogue (NiaDB, with permission)", () => {
  const cards = parseCards(PAGE);

  it("reads each card's item, character, slot, designs, prices and real image", () => {
    expect(cards).toHaveLength(3); // cards with no character are skipped
    const [shorts, cap, jacket] = cards;
    expect(shorts).toMatchObject({ name: "Test Shorts", who: ["J"], slot: "bottom", pictured: "Black & White", image: "https://meowdb.com/gta6/media/footage/test-shorts.webp" });
    expect(shorts.designs).toEqual([
      { design: "Black & White", price: 210 },
      { design: "Navy", price: 1250 },
    ]);
    expect(cap).toMatchObject({ slot: "hat", who: ["L"], pictured: "Red" });
    expect(jacket.slot).toBe("outer");
  });

  it("never keeps store names", () => {
    expect(JSON.stringify(toCatalogueRows(cards))).not.toMatch(/Store/);
  });

  it("maps each design to the image, and says when the image shows another design", () => {
    const rows = toCatalogueRows(cards);
    const navy = rows.find((r) => r.n === "Test Shorts" && r.d === "Navy")!;
    expect(navy).toMatchObject({ w: "J", i: "https://meowdb.com/gta6/media/footage/test-shorts.webp", pd: "Black & White", p: 1250 });
    const bw = rows.find((r) => r.n === "Test Shorts" && r.d === "Black & White")!;
    expect(bw.pd).toBeUndefined();
    const entry = toEntry(navy);
    expect(entry.who).toEqual(["Jason"]);
    expect(entry.pictured).toBe("Black & White");
    expect(fromCatalogue(entry, "Jason").image).toBe(navy.i);
  });

  it("drops rows naming later story content", () => {
    expect(toCatalogueRows(cards, ["Test Shorts"]).some((r) => r.n === "Test Shorts")).toBe(false);
  });

  it("ships only data imported with permission (empty until then), all from NiaDB over https", () => {
    for (const row of images as { i?: string }[]) if (row.i) expect(row.i).toMatch(/^https:\/\/(cdn\.)?meowdb\.com\//);
  });
});
