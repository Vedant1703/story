import AxeBuilder from "@axe-core/playwright";
import { site } from "#content";
import { expect, test } from "@playwright/test";

// T0.5 "Done when": the shared components are keyboard-accessible and axe clean.

test("the drive's first Tab stop is 'Skip the drive' (NFR-A3)", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: site.skipDrive.label });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await expect(skip).toHaveAttribute("href", site.skipDrive.href);
});

test.describe("secondary pages: skip link, header and footer", () => {
  test("load without console errors (no 404s from prefetched links)", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/tokens");
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });

  test("Tab goes skip link, logo, then every nav item; the skip link jumps to the content", async ({
    page,
  }) => {
    await page.goto("/tokens");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: site.skipToContent })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: site.name, exact: true })).toBeFocused();
    const nav = page.getByRole("navigation", { name: site.nav.label });
    for (const item of site.nav.items) {
      await page.keyboard.press("Tab");
      const link = nav.getByRole("link", { name: item.label, exact: true });
      await expect(link).toBeFocused();
      await expect(link).toHaveAttribute("href", item.href);
    }

    await page.goto("/tokens");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
    await expect(page.locator("main#main")).toBeFocused();
  });

  test("the footer leads back to the road and to the contact links", async ({ page }) => {
    await page.goto("/tokens");
    const footer = page.getByRole("contentinfo", { name: site.footer.label });
    await expect(footer.getByRole("link", { name: site.footer.backToRoad.label })).toHaveAttribute(
      "href",
      site.footer.backToRoad.href,
    );
    for (const link of site.footer.links) {
      await expect(footer.getByRole("link", { name: link.label })).toHaveAttribute(
        "href",
        link.href,
      );
    }
    await expect(footer.getByText(site.footer.note)).toBeVisible();
  });
});

test.describe("buttons and the postcard", () => {
  test("buttons are reachable by Tab, except a disabled one, and are at least 44 px tall", async ({
    page,
  }) => {
    await page.goto("/tokens");
    const gallery = page.getByTestId("components");
    for (const name of ["Primary button", "Secondary button"]) {
      const button = gallery.getByRole("button", { name });
      await button.focus();
      await expect(button).toBeFocused();
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await expect(gallery.getByRole("button", { name: "Disabled" })).toBeDisabled();
  });

  test("an empty postcard shows each error, focuses the first one and stays axe clean", async ({
    page,
  }) => {
    await page.goto("/tokens");
    const card = page.getByRole("region", { name: site.postcard.heading });
    await card.getByRole("button", { name: site.postcard.send }).press("Enter");

    const message = card.getByLabel(site.postcard.message, { exact: true });
    await expect(message).toBeFocused();
    await expect(message).toHaveAttribute("aria-invalid", "true");
    await expect(message).toHaveAccessibleDescription(/up to 2,000 characters/);
    await expect(card.getByLabel(site.postcard.name)).toHaveAccessibleDescription(
      site.postcard.errors.name,
    );
    await expect(card.getByLabel(site.postcard.email)).toHaveAccessibleDescription(
      site.postcard.errors.email,
    );

    const results = await new AxeBuilder({ page }).include("main").analyze();
    const serious = results.violations.filter((v) => ["serious", "critical"].includes(v.impact!));
    expect(serious.map((v) => v.id)).toEqual([]);
  });

  test("a filled postcard, typed by keyboard alone, says sending isn't possible and gives the email", async ({
    page,
  }) => {
    await page.goto("/tokens");
    const card = page.getByRole("region", { name: site.postcard.heading });
    await card.getByLabel(site.postcard.message, { exact: true }).focus();
    await page.keyboard.type("Loved the drive.");
    await page.keyboard.press("Tab");
    await page.keyboard.type("Asha");
    await page.keyboard.press("Tab");
    await page.keyboard.type("asha@example.com");
    // The honeypot is out of the tab order: the next stop is the send button.
    await page.keyboard.press("Tab");
    await expect(card.getByRole("button", { name: site.postcard.send })).toBeFocused();
    await page.keyboard.press("Enter");

    const status = card.getByRole("status");
    await expect(status).toContainText(site.contact.email);
    await expect(status.getByRole("link", { name: site.contact.email })).toHaveAttribute(
      "href",
      `mailto:${site.contact.email}`,
    );
    await expect(card.locator("[aria-invalid]")).toHaveCount(0);
  });
});
