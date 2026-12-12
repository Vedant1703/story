import { stops } from "#content";
import { expect, test, type Page } from "@playwright/test";
import { createDriveMap } from "@/src/lib/driveMap";

// T1.6 "Done when": /#stop-05 opens the dhaba; the back button restores the drive position.
// /drive now redirects here: see the redirect test below.
const map = createDriveMap(stops);
const index = (id: string) => stops.findIndex((s) => s.id === id);

const readout = (page: Page) =>
  page.getByTestId("drive-readout").evaluate((el: HTMLElement) => ({
    p: Number(el.dataset.p),
    t: Number(el.dataset.t),
    stop: el.dataset.stop,
    weight: Number(el.dataset.weight),
  }));

async function expectParkedAt(page: Page, i: number) {
  await expect
    .poll(
      async () => {
        const r = await readout(page);
        return r.stop === stops[i]!.id && r.weight === 1 && Math.abs(r.t - stops[i]!.t) < 1e-5;
      },
      { timeout: 10_000 },
    )
    .toBe(true);
}

test.describe("deep links", () => {
  test("/#stop-05 opens at the dhaba", async ({ page }) => {
    await page.goto("/#stop-05");
    await expectParkedAt(page, index("dhaba"));
    await expect(page.locator('[data-stop-panel="dhaba"]')).toBeInViewport();
  });

  test("old /drive links redirect to the homepage, keeping the query and stop", async ({
    page,
  }) => {
    await page.goto("/drive?tier=lite#stop-05");
    await expect(page).toHaveURL(/\/\?tier=lite#stop-05$/);
    await expectParkedAt(page, index("dhaba"));
  });

  test("changing the hash drives to that stop", async ({ page }) => {
    await page.goto("/");
    await expectParkedAt(page, 0);
    await page.evaluate(() => (window.location.hash = "#stop-02"));
    await expectParkedAt(page, 2);
  });

  test("the URL follows the car with replaceState, without adding history entries", async ({
    page,
  }) => {
    await page.goto("/");
    await expectParkedAt(page, 0);
    const before = await page.evaluate(() => history.length);
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
    await expectParkedAt(page, 3);
    await expect(page).toHaveURL(/\/#stop-03$/);
    await page.keyboard.press("Home");
    await expectParkedAt(page, 0);
    await expect(page).toHaveURL(/\/$/);
    expect(await page.evaluate(() => history.length)).toBe(before);
  });
});

test.describe("keyboard stop navigation", () => {
  test("arrows, Page keys, Home and End move stop by stop", async ({ page }) => {
    await page.goto("/");
    await expectParkedAt(page, 0);
    await page.keyboard.press("ArrowDown");
    await expectParkedAt(page, 1);
    await page.keyboard.press("PageDown");
    await expectParkedAt(page, 2);
    await page.keyboard.press("ArrowUp");
    await expectParkedAt(page, 1);
    await page.keyboard.press("End");
    await expectParkedAt(page, stops.length - 1);
    await page.keyboard.press("ArrowDown"); // already at the summit: stays
    await expectParkedAt(page, stops.length - 1);
    await page.keyboard.press("Home");
    await expectParkedAt(page, 0);
  });

  test("quick repeated presses queue up: three presses drive three stops", async ({ page }) => {
    await page.goto("/");
    await expectParkedAt(page, 0);
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
    await expectParkedAt(page, 3);
  });

  test("focus moves with the car, so Tab continues from the new stop", async ({ page }) => {
    await page.goto("/");
    await expectParkedAt(page, 0);
    await page.keyboard.press("End");
    await expectParkedAt(page, stops.length - 1);
    await expect(page.locator("#stop-08")).toBeFocused();
    await page.keyboard.press("Tab");
    const summitLink = stops.at(-1)!.links![0]!.label;
    await expect(page.locator("#stop-08").getByRole("link", { name: summitLink })).toBeFocused();
  });

  test("from between two stops, next and previous go to the neighbours", async ({ page }) => {
    await page.goto("/");
    const [, leave] = map.parkZone(4);
    const [arrive] = map.parkZone(5);
    await page.evaluate(
      (p) => {
        window.scrollTo(0, p * (document.documentElement.scrollHeight - innerHeight));
      },
      (leave + arrive) / 2,
    );
    await expect.poll(async () => (await readout(page)).stop).toBe("");
    await page.keyboard.press("ArrowUp");
    await expectParkedAt(page, 4);
  });
});

test.describe("restoring the drive position", () => {
  test("Back from another page returns to the same stop", async ({ page }) => {
    await page.goto("/");
    await expectParkedAt(page, 0);
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
    await expectParkedAt(page, 3);
    await page.goto("/tokens");
    await page.goBack();
    await expect(page).toHaveURL(/\/#stop-03$/);
    await expectParkedAt(page, 3);
  });

  test("a reload between stops comes back to the same scroll position", async ({ page }) => {
    await page.goto("/");
    const [, leave] = map.parkZone(2);
    const [arrive] = map.parkZone(3);
    const midway = (leave + arrive) / 2;
    await page.evaluate((p) => {
      window.scrollTo(0, p * (document.documentElement.scrollHeight - innerHeight));
    }, midway);
    // Wait for the position to be saved into the history entry.
    await expect
      .poll(() =>
        page.evaluate(() => (history.state as Record<string, number> | null)?.switchbacksDriveP),
      )
      .toBeCloseTo(midway, 2);
    await page.reload();
    await expect.poll(async () => Math.abs((await readout(page)).p - midway)).toBeLessThan(0.005);
  });
});

test.describe("keyboard navigation with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("jumps straight to the next stop", async ({ page }) => {
    await page.goto("/");
    await expectParkedAt(page, 0);
    await page.keyboard.press("ArrowDown");
    await expectParkedAt(page, 1);
    expect((await readout(page)).t).toBe(stops[1]!.t);
  });
});
