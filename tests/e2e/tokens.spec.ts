import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { SCENE_PALETTES, TIMES_OF_DAY, TYPE_SCALE, UI_COLORS } from "@/src/lib/designTokens";

// T0.3 "Done when": the token page renders all colours and type sizes.
test("the token page shows every colour, palette and type size", async ({ page }) => {
  await page.goto("/tokens");
  await expect(page.getByRole("heading", { level: 1, name: "Design tokens" })).toBeVisible();

  const ui = page.getByTestId("ui-colours");
  for (const [name, value] of Object.entries(UI_COLORS)) {
    await expect(ui.getByText(name, { exact: true })).toBeVisible();
    await expect(ui.getByText(new RegExp(`^${value} ·`))).toBeVisible();
  }
  for (const time of TIMES_OF_DAY) {
    const block = page.getByTestId(`palette-${time}`);
    await expect(block.getByRole("heading", { name: SCENE_PALETTES[time].label })).toBeVisible();
    await expect(block.getByRole("listitem")).toHaveCount(5);
  }

  // Each type step renders at its own size, between its min and max.
  for (const step of TYPE_SCALE) {
    const sample = page.locator(`[data-type-step="${step.name}"] p`).nth(1);
    const px = await sample.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(px, step.name).toBeGreaterThanOrEqual(step.min * 16 - 0.5);
    expect(px, step.name).toBeLessThanOrEqual(step.max * 16 + 0.5);
  }
});

test("the fonts load: display headings use Bricolage Grotesque, body text Figtree", async ({
  page,
}) => {
  await page.goto("/tokens");
  await page.evaluate(() => document.fonts.ready);
  const family = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => getComputedStyle(el).fontFamily);
  expect(await family("h1")).toMatch(/Bricolage Grotesque/);
  expect(await family("main > p")).toMatch(/Figtree/);
  expect(
    await page.evaluate(() =>
      [...document.fonts].some((f) => /Bricolage/.test(f.family) && f.status === "loaded"),
    ),
  ).toBe(true);
});

test("the token page has no serious or critical axe violations", async ({ page }) => {
  await page.goto("/tokens");
  const results = await new AxeBuilder({ page }).analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
});
