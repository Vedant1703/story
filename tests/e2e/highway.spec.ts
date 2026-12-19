import { highway, projects, site } from "#content";
import { expect, test } from "@playwright/test";

// T0.6 "Done when": /highway is readable in under two minutes and prints on two pages.

test("the highway shows the summary, top projects and contact, with no 3D", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/highway");

  await expect(page).toHaveTitle(highway.title);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(highway.name);
  const work = page.locator("#work");
  for (const { slug } of highway.work.projects) {
    const title = projects.find((p) => p.slug === slug)!.title;
    await expect(
      work.getByRole("heading", { level: 3, name: new RegExp(`^${title}`) }),
    ).toBeVisible();
  }
  for (const link of highway.contact.links) {
    await expect(page.getByRole("link", { name: link.label })).toHaveAttribute("href", link.href);
  }
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("readable in under two minutes (at most 450 words at ~240 words a minute)", async ({
  page,
}) => {
  await page.goto("/highway");
  const words = await page
    .locator("main")
    .evaluate((el) => (el as HTMLElement).innerText.split(/\s+/).filter(Boolean).length);
  expect(words).toBeLessThanOrEqual(450);
});

test("'Skip the drive' and the header's Work link land on the highway", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/highway$/);
  await page
    .getByRole("navigation", { name: site.nav.label })
    .getByRole("link", { name: "Work" })
    .click();
  await expect(page).toHaveURL(/\/highway#work$/);
  await expect(page.locator("#work")).toBeInViewport();
});

test("prints on at most two A4 pages, without the header or footer", async ({
  page,
  browserName,
}, info) => {
  test.skip(
    browserName !== "chromium" || info.project.name !== "chromium",
    "PDF printing is Chromium desktop only",
  );
  await page.goto("/highway");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("header")).toBeHidden();
  await expect(page.locator("footer")).toBeHidden();
  const pdf = await page.pdf({ format: "A4", printBackground: true });
  const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g)?.length ?? 0;
  expect(pages).toBeGreaterThanOrEqual(1);
  expect(pages).toBeLessThanOrEqual(2);
});
