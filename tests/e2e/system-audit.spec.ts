/**
 * System audit: walks every tab at several points in the story and fails on
 * console errors, uncaught exceptions, failed guide requests, junk text
 * ("undefined", "NaN", "[object Object]"), horizontal overflow, and tap targets
 * under 44px. Also opens the next story mission's sheet at each point.
 */
import { expect, test, type Page } from "@playwright/test";

const ROUTES = ["/", "/missions", "/explore", "/money", "/journal", "/play"];
const main = (page: Page) => page.getByRole("main");

async function onboard(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: /Tell the guide where you are/ }).click();
  await page.getByRole("button", { name: /^Start/ }).click();
  await page.getByRole("button", { name: /Just finished the breakfast stickup/ }).click();
  await page.getByRole("button", { name: /^Continue/ }).click();
  await page.getByRole("main").getByLabel("Cash on hand").fill("9200");
  await page.getByRole("button", { name: "Save and finish" }).click();
  await page.getByRole("button", { name: /Open my guide/ }).click();
  await expect(page).toHaveURL(/\/$/);
}

/** Catch up so that `chapter`'s story mission `index` is next. */
async function upTo(page: Page, chapter: number, index: number) {
  await page.goto("/missions");
  const group = main(page).getByRole("region", { name: new RegExp(`Chapter 0${chapter} story`) });
  const header = group.getByRole("button", { name: new RegExp(`Chapter 0${chapter}`) }).first();
  if ((await header.getAttribute("aria-expanded")) !== "true") await header.click();
  await group.getByRole("button", { name: "Played ahead? Catch up in one tap" }).click();
  await group.getByRole("button", { name: `I'm up to chapter ${chapter} story mission ${index}`, exact: true }).click();
  const more = group.getByRole("button", { name: "Yes, tick them too" });
  await expect(page.getByText(/Marked \d+ missions? it depends on/).first().or(more).first()).toBeVisible();
  if (await more.count()) {
    await more.click();
    await expect(page.getByText(/Marked \d+ earlier missions? done/).first()).toBeVisible();
  }
}

async function audit(page: Page, label: string, problems: string[]) {
  for (const route of ROUTES) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    const text = await main(page).innerText();
    for (const junk of [/\bundefined\b/, /\bNaN\b/, /\[object Object\]/, /\$-\d/]) {
      if (junk.test(text)) problems.push(`${label} ${route}: shows ${junk}`);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 0) problems.push(`${label} ${route}: horizontal overflow ${overflow}px`);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll("main button, main a")]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && style.visibility !== "hidden" && (r.height < 43.5 || r.width < 43.5) && !el.closest("[aria-hidden=true]");
        })
        .map((el) => (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40)),
    );
    if (small.length) problems.push(`${label} ${route}: small tap targets: ${[...new Set(small)].slice(0, 5).join(" | ")}`);
  }
  // The next story mission's sheet opens and renders.
  await page.goto("/missions");
  const guide = main(page).getByRole("button", { name: /^(Mission guide|Details)$/ }).first();
  if (await guide.count()) {
    await guide.click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    const sheetText = await sheet.innerText();
    if (/\bundefined\b|\bNaN\b/.test(sheetText)) problems.push(`${label} sheet: junk text`);
    await sheet.getByRole("button", { name: "Close" }).click();
  }
}

test("system audit across the story", async ({ page }) => {
  test.setTimeout(240_000);
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text().slice(0, 160)}`);
  });
  page.on("pageerror", (e) => problems.push(`exception: ${e.message.slice(0, 160)}`));
  page.on("response", (r) => {
    if (r.url().includes("/api/guide/") && r.status() >= 400) problems.push(`api ${r.status()} ${r.url()}`);
  });

  await page.goto("/");
  await audit(page, "fresh", problems);
  await onboard(page);
  await audit(page, "ch2", problems);
  for (const [chapter, index] of [[3, 1], [3, 15], [4, 1], [4, 14], [5, 1], [5, 8]] as const) {
    await upTo(page, chapter, index);
    await audit(page, `ch${chapter}.${index}`, problems);
  }
  expect(problems).toEqual([]);
});
