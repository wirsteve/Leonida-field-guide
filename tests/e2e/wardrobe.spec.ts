import { expect, test } from "@playwright/test";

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
  await expect(main.getByRole("region", { name: "Saved looks" })).toBeVisible();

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
  await expect(main.getByRole("region", { name: "Saved looks" })).toBeVisible();
});
