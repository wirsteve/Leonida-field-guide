/**
 * Login + sync end to end with real WebAuthn: Chromium's virtual authenticator
 * stands in for Face ID, and the server runs an in-memory accounts store.
 */
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

test.skip(!!process.env.E2E_BASE_URL, "Uses the local in-memory accounts store.");

async function withAuthenticator(context: BrowserContext, page: Page) {
  const cdp = await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  const { authenticatorId } = await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });
  return { cdp, authenticatorId };
}

async function onboard(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: /Tell the guide where you are/ }).click();
  await page.getByRole("button", { name: /^Start/ }).click();
  await page.getByRole("button", { name: /Just finished the breakfast stickup/ }).click();
  await page.getByRole("button", { name: /^Continue/ }).click();
  await page.getByRole("main").getByLabel("Cash on hand").fill("5000");
  await page.getByRole("button", { name: "Save and finish" }).click();
  await page.getByRole("button", { name: /Open my guide/ }).click();
}

test("create an account with a passkey, sync, and pick progress up on a second device", async ({ browser }) => {
  test.setTimeout(90_000);
  // Device 1: the phone.
  const phoneCtx = await browser.newContext();
  const phone = await phoneCtx.newPage();
  const { cdp, authenticatorId } = await withAuthenticator(phoneCtx, phone);
  await onboard(phone);
  await phone.goto("/journal");
  const card = phone.getByRole("main").getByRole("region", { name: "Account and sync" });
  await card.getByRole("button", { name: "Create account" }).click();
  await expect(card.getByText(/^Synced/)).toBeVisible();
  // Tick a side mission and let it sync.
  await phone.goto("/missions");
  await phone.getByRole("main").getByRole("button", { name: "Mark Check Out McKittrick Farm complete" }).click();
  await phone.waitForTimeout(2500);
  await phone.goto("/journal");
  await card.getByRole("button", { name: "Sync now" }).click();
  await expect(card.getByText(/^Synced/)).toBeVisible();

  // Device 2: the web. Same passkey (as if synced through the password manager).
  const { credentials } = await cdp.send("WebAuthn.getCredentials", { authenticatorId });
  const webCtx = await browser.newContext();
  const web = await webCtx.newPage();
  const webAuth = await withAuthenticator(webCtx, web);
  for (const credential of credentials) await webAuth.cdp.send("WebAuthn.addCredential", { authenticatorId: webAuth.authenticatorId, credential });
  await web.goto("/journal");
  const webCard = web.getByRole("main").getByRole("region", { name: "Account and sync" });
  await webCard.getByRole("button", { name: "Sign in" }).click();
  await expect(webCard.getByText(/^Synced/)).toBeVisible();
  // The phone's progress is here: onboarding done, the side mission ticked.
  await web.goto("/missions");
  await web.getByRole("main").getByRole("button", { name: "1 side mission done" }).click();
  await expect(web.getByRole("main").getByRole("button", { name: /Check Out McKittrick Farm: done/ })).toBeVisible();

  // Un-tick on the web; the phone follows when it comes back.
  await web.getByRole("main").getByRole("button", { name: /Check Out McKittrick Farm: done/ }).click();
  await web.waitForTimeout(2500);
  await phone.goto("/journal");
  await card.getByRole("button", { name: "Sync now" }).click();
  await expect(card.getByText(/^Synced/)).toBeVisible();
  await phone.goto("/missions");
  await expect(phone.getByRole("main").getByRole("button", { name: "Mark Check Out McKittrick Farm complete" })).toBeVisible();

  // Sign out, then back in.
  await web.goto("/journal");
  await webCard.getByRole("button", { name: "Sign out" }).click();
  await expect(webCard.getByRole("button", { name: "Sign in" })).toBeVisible();
  await webCard.getByRole("button", { name: "Sign in" }).click();
  await expect(webCard.getByText(/^Synced/)).toBeVisible();

  // Deleting the account on the phone signs the web out too (it can't re-upload the data).
  await phone.goto("/journal");
  await card.getByRole("button", { name: "Delete account and synced progress" }).click();
  await card.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(card.getByText(/every device signed out/)).toBeVisible();
  await webCard.getByRole("button", { name: "Sync now" }).click();
  await expect(webCard.getByText(/signed out on this device/)).toBeVisible();
  await expect(webCard.getByRole("button", { name: "Sign in" })).toBeVisible();
  // Local progress stays on both devices.
  await web.goto("/missions");
  await expect(web.getByRole("main").getByRole("button", { name: "Mark Check Out McKittrick Farm complete" })).toBeVisible();
  await phoneCtx.close();
  await webCtx.close();
});
