import { stops } from "#content";
import { expect, test, type Page } from "@playwright/test";
import { createDriveMap } from "@/src/lib/driveMap";

const map = createDriveMap(stops);

const readout = (page: Page) =>
  page.getByTestId("drive-readout").evaluate((el: HTMLElement) => ({
    p: Number(el.dataset.p),
    t: Number(el.dataset.t),
    stop: el.dataset.stop,
    weight: Number(el.dataset.weight),
    visited: Number(el.dataset.visited),
  }));

async function scrollToProgress(page: Page, p: number) {
  await page.evaluate((progress) => {
    const limit = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, progress * limit);
  }, p);
}

/** Waits until the car has settled on stop i: parked there with full weight. */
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

test.describe("drive preview: scroll parks the car at every stop", () => {
  test("drives up through all nine stops and back down without console errors", async ({
    page,
  }) => {
    test.setTimeout(90_000); // the spring settles 12 times, ~2-3 s each
    const errors: string[] = [];
    page.on(
      "console",
      (m) => m.type() === "error" && !m.text().includes("favicon") && errors.push(m.text()),
    );
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/drive");
    await expect(page).toHaveTitle(/drive preview/);
    await expectParkedAt(page, 0);

    // The scroll length comes from the stops: one viewport height each.
    const ratio = await page.evaluate(
      () => document.documentElement.scrollHeight / window.innerHeight,
    );
    expect(ratio).toBeGreaterThanOrEqual(stops.length);

    for (let i = 1; i < stops.length; i++) {
      await scrollToProgress(page, map.pForStop(i));
      await expectParkedAt(page, i);
    }
    expect((await readout(page)).visited).toBe(stops.length);

    // FR-D3: scrolling back drives back down.
    await scrollToProgress(page, map.pForStop(2));
    await expectParkedAt(page, 2);

    // Between stops: no stop is active and, once the spring has caught up (p jumps at once,
    // the car follows), the car settles on the mapped point of the road between them.
    const [, leave] = map.parkZone(4);
    const [arrive] = map.parkZone(5);
    const midway = (leave + arrive) / 2;
    await scrollToProgress(page, midway);
    // First wait for the scroll to land (else the old parked state already "matches")...
    await expect
      .poll(async () => Math.abs((await readout(page)).p - midway), { timeout: 10_000 })
      .toBeLessThan(1e-3);
    // ...then for the car to catch up. Compare with the p the page really has: the browser
    // rounds scroll to whole pixels.
    await expect
      .poll(
        async () => {
          const r = await readout(page);
          return Math.abs(r.t - map.tAt(r.p));
        },
        { timeout: 10_000 },
      )
      .toBeLessThan(1e-5);
    const between = await readout(page);
    expect(between.stop).toBe("");
    expect(between.t).toBeGreaterThan(stops[4]!.t);
    expect(between.t).toBeLessThan(stops[5]!.t);

    expect(errors).toEqual([]);
  });
});

test.describe("drive preview with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the car jumps straight to each stop (no follow animation)", async ({ page }) => {
    await page.goto("/drive");
    await scrollToProgress(page, map.pForStop(6));
    await expectParkedAt(page, 6);
    // With smoothing off there is no in-between motion left to settle.
    expect((await readout(page)).t).toBe(stops[6]!.t);
  });
});
