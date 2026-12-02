import { expect, test, type Page } from "@playwright/test";

async function onboard(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: /Tell the guide where you are/ }).click();
  await page.getByRole("button", { name: /^Start/ }).click();
  await page.getByRole("button", { name: /Just finished the breakfast stickup/ }).click();
  await page.getByRole("button", { name: /^Continue/ }).click();
  await page.getByRole("main").getByLabel("Cash on hand").fill("5000");
  await page.getByRole("button", { name: "Save and finish" }).click();
  await page.getByRole("button", { name: /Open my guide/ }).click();
  // Wait until Home shows the set-up guide (onboarding saved).
  await expect(page.getByRole("main").getByRole("region", { name: "Ask the guide" })).toBeVisible();
}

test("wardrobe: add clothes, get outfit ideas, save a look, and it all persists", async ({ page }) => {
  await page.goto("/explore");
  await page.getByRole("link", { name: /Wardrobe/ }).click();
  await expect(page).toHaveURL(/\/wardrobe$/);
  const main = page.getByRole("main");

  // Nothing yet: it says what's missing.
  await expect(main.getByText(/Add a top and some bottoms for Jason/)).toBeVisible();

  await main.getByLabel("Clothes to add").fill("white tee, black jeans, Hawaiian shirt, khaki shorts, white sneakers, red cap");
  await main.getByRole("button", { name: "Add 6" }).click();
  await expect(main.getByRole("region", { name: "Jason's clothes" }).getByText("Hawaiian shirt")).toBeVisible();

  const ideas = main.getByRole("region", { name: "Outfit ideas" });
  await expect(ideas.getByText("Idea 1")).toBeVisible();
  await ideas.getByRole("button", { name: "Beach day" }).click();
  await expect(ideas.getByText("Idea 1")).toBeVisible();
  await ideas.getByRole("button", { name: "Shuffle" }).click();
  await ideas.getByRole("button", { name: "Save look" }).first().click();
  await expect(main.getByRole("region", { name: "Lookbook" })).toBeVisible();

  // Fix a guess: the cap's colour.
  const clothes = main.getByRole("region", { name: "Jason's clothes" });
  await clothes.getByRole("button", { name: /red cap/ }).click();
  await clothes.getByLabel("Main colour").selectOption("navy");
  await clothes.getByRole("button", { name: "Done" }).click();

  // Lucia has her own wardrobe.
  await main.getByRole("group", { name: "Character" }).getByRole("button", { name: /Lucia/ }).click();
  await expect(main.getByText(/for Lucia/).first()).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  await page.reload();
  await expect(main.getByRole("region", { name: "Jason's clothes" }).getByText("Hawaiian shirt")).toBeVisible();
  await expect(main.getByRole("region", { name: "Lookbook" })).toBeVisible();
});

test("wardrobe extras: quick start, build around, swap, wore it, themes, what to get next, and Ask", async ({ page }) => {
  await onboard(page);
  await page.goto("/wardrobe");
  const main = page.getByRole("main");

  // Quick start: tick basics and add them in one go.
  const quick = main.getByRole("region", { name: "Quick start" });
  for (const n of ["white tee", "black jeans", "white sneakers", "Hawaiian shirt", "khaki shorts", "black leather jacket", "black cap"]) {
    await quick.getByRole("button", { name: n, exact: true }).click();
  }
  await quick.getByRole("button", { name: "Add 7 items" }).click();
  await expect(main.getByRole("region", { name: "Quick start" })).toHaveCount(0);

  // Build around a piece.
  const clothes = main.getByRole("region", { name: "Jason's clothes" });
  await clothes.getByRole("button", { name: /black leather jacket/ }).click();
  await clothes.getByRole("button", { name: "Build outfits around this" }).click();
  const ideas = main.getByRole("region", { name: "Outfit ideas" });
  await expect(ideas.getByRole("button", { name: "Stop building around black leather jacket" })).toBeVisible();
  const cards = ideas.locator(":scope > ol > li");
  await expect(cards.first()).toBeVisible();
  for (const card of await cards.all()) await expect(card.getByText("black leather jacket").first()).toBeVisible();
  await ideas.getByRole("button", { name: "Stop building around black leather jacket" }).click();

  // Swap a piece, mark worn, try a theme.
  const first = ideas.locator(":scope > ol > li").first();
  await first.getByRole("button", { name: /^Swap / }).first().click();
  await first.getByRole("button", { name: "Wore it" }).click();
  await expect(first.getByRole("button", { name: "Wearing it" })).toBeVisible();
  await ideas.getByRole("toolbar", { name: "Themes" }).getByRole("button", { name: "Tourist" }).click();
  await expect(ideas.getByText("Idea 1")).toBeVisible();

  // What to get next.
  await main.getByRole("button", { name: "What should Jason get next?" }).click();
  await expect(main.getByRole("region", { name: "What to get next" }).getByRole("button", { name: "Got it" }).first()).toBeVisible();

  // Ask the guide uses the wardrobe.
  await page.goto("/");
  const ask = page.getByRole("main").getByRole("region", { name: "Ask the guide" });
  await ask.getByRole("searchbox").fill("what should Jason wear to the beach");
  await ask.getByRole("searchbox").press("Enter");
  await expect(ask.getByText(/^Jason for beach day:/)).toBeVisible();
});

// A tiny valid PNG (2×2), standing in for a console screenshot.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==",
  "base64",
);

test("wardrobe photos: your own picture of a piece and of a saved look", async ({ page }) => {
  await page.goto("/wardrobe");
  const main = page.getByRole("main");
  await main.getByLabel("Clothes to add").fill("white tee, black jeans, white sneakers");
  await main.getByRole("button", { name: "Add 3" }).click();

  const clothes = main.getByRole("region", { name: "Jason's clothes" });
  await clothes.getByRole("button", { name: /white tee/ }).click();
  await clothes.getByLabel("Add photo").setInputFiles({ name: "tee.png", mimeType: "image/png", buffer: PNG });
  await expect(clothes.getByRole("img", { name: "Your photo of white tee" })).toBeVisible();
  await clothes.getByRole("button", { name: "Done" }).click();

  const ideas = main.getByRole("region", { name: "Outfit ideas" });
  await ideas.getByRole("button", { name: "Save look" }).first().click();
  const lookbook = main.getByRole("region", { name: "Lookbook" });
  await lookbook.getByLabel("Add your screenshot").setInputFiles({ name: "look.png", mimeType: "image/png", buffer: PNG });
  await expect(lookbook.getByRole("img", { name: "Your photo of this Jason look" })).toBeVisible();

  // Photos survive a reload.
  await page.reload();
  await expect(main.getByRole("region", { name: "Lookbook" }).getByRole("img", { name: "Your photo of this Jason look" })).toBeVisible();
});

test("wardrobe shop catalogue: search real items and add the ones you own", async ({ page }) => {
  await page.goto("/wardrobe");
  const main = page.getByRole("main");
  await main.getByRole("group", { name: "Character" }).getByRole("button", { name: /Lucia/ }).click();
  await main.getByRole("button", { name: /Shop catalogue/ }).click();
  const sheet = page.getByRole("dialog", { name: "Shop catalogue" });
  await expect(sheet.getByText(/of \d+ items/)).toBeVisible();
  await sheet.getByRole("searchbox").fill("crop top black");
  const first = sheet.getByRole("button", { name: /^Add .*Crop Top/ }).first();
  const label = (await first.getAttribute("aria-label"))!.replace(/^Add /, "");
  await first.click();
  await expect(sheet.getByRole("button", { name: `Remove ${label}` })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(main.getByRole("region", { name: "Lucia's clothes" }).getByText(label)).toBeVisible();
});
