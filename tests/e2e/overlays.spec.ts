import AxeBuilder from "@axe-core/playwright";
import { site, stops } from "#content";
import { expect, test, type Page } from "@playwright/test";
import { createDriveMap } from "@/src/lib/driveMap";
import { fillTemplate, placeFromKicker } from "@/src/lib/overlay";

// T1.5 "Done when": all 9 overlays readable by scrolling and by screen reader.
const map = createDriveMap(stops);

const announcement = (i: number) =>
  fillTemplate(site.drive.announceStop, {
    position: i + 1,
    total: stops.length,
    place: placeFromKicker(stops[i]!.kicker),
    title: stops[i]!.title,
  });

const panel = (page: Page, i: number) => page.locator(`[data-stop-panel="${stops[i]!.id}"]`);
const opacity = (page: Page, i: number) =>
  panel(page, i).evaluate((el) => Number(getComputedStyle(el).opacity));

async function scrollToProgress(page: Page, p: number) {
  await page.evaluate((progress) => {
    const limit = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, progress * limit);
  }, p);
}

/** Waits until the fader has run and stop i is the only panel showing. */
async function expectOnlyPanel(page: Page, i: number) {
  await expect
    .poll(
      async () => {
        const all = await Promise.all(stops.map((_, j) => opacity(page, j)));
        return all.every((o, j) => o === (j === i ? 1 : 0));
      },
      { timeout: 10_000 },
    )
    .toBe(true);
}

/** True when the element is fully inside the viewport. */
const inViewport = (page: Page, i: number) =>
  panel(page, i).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
  });

test.describe("stop overlays", () => {
  test("by scrolling: each stop shows its own panel, alone, and announces it", async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on(
      "console",
      (m) => m.type() === "error" && !m.text().includes("favicon") && errors.push(m.text()),
    );
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/drive");
    const announcer = page.getByTestId("stop-announcer");

    for (let i = 0; i < stops.length; i++) {
      await scrollToProgress(page, map.pForStop(i));
      await expect.poll(() => opacity(page, i), { timeout: 10_000 }).toBe(1);
      await expect(panel(page, i)).toContainText(stops[i]!.title);
      await expect(panel(page, i)).toContainText(stops[i]!.body);
      expect(await inViewport(page, i)).toBe(true);
      for (let j = 0; j < stops.length; j++) {
        if (j !== i) expect(await opacity(page, j), `panel ${j} at stop ${i}`).toBe(0);
      }
      // The page opens on ignition, so its heading (not the live region) introduces it.
      if (i > 0) await expect(announcer).toHaveText(announcement(i), { timeout: 5_000 });
    }

    // Between stops no panel shows.
    const [, leave] = map.parkZone(4);
    const [arrive] = map.parkZone(5);
    await scrollToProgress(page, (leave + arrive) / 2);
    await expect.poll(() => opacity(page, 4), { timeout: 10_000 }).toBe(0);
    for (let j = 0; j < stops.length; j++) expect(await opacity(page, j)).toBe(0);

    expect(errors).toEqual([]);
  });

  test("by screen reader: all nine stops are in the accessibility tree, in road order", async ({
    page,
  }) => {
    await page.goto("/drive");
    // Without scrolling: the hidden panels are faded, never removed from the tree.
    const region = page.getByRole("region", { name: site.drive.stopsLabel });
    const headings = region.getByRole("heading");
    await expect(headings).toHaveText(stops.map((s) => s.title));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(stops[0]!.title);

    const articles = region.getByRole("article");
    await expect(articles).toHaveCount(stops.length);
    for (let i = 0; i < stops.length; i++) {
      const article = page.getByRole("article", { name: stops[i]!.title });
      await expect(article).toContainText(stops[i]!.kicker);
      await expect(article).toContainText(stops[i]!.body);
      for (const link of stops[i]!.links ?? []) {
        await expect(article.getByRole("link", { name: link.label })).toHaveAttribute(
          "href",
          link.href,
        );
      }
    }
  });

  test("by keyboard: tabbing to a later stop's link drives there and shows it", async ({
    page,
  }) => {
    await page.goto("/drive");
    await expectOnlyPanel(page, 0);
    const dhaba = stops.findIndex((s) => s.id === "dhaba");
    const link = panel(page, dhaba).getByRole("link").first();
    await link.focus();
    await expect(link).toBeFocused();
    await expectOnlyPanel(page, dhaba);
    await expect(page.getByTestId("drive-readout")).toHaveAttribute("data-stop", "dhaba");
    expect(await inViewport(page, dhaba)).toBe(true);
  });

  test("by keyboard: focusing a half-faded panel's link finishes the drive to its stop", async ({
    page,
  }) => {
    await page.goto("/drive");
    const dhaba = stops.findIndex((s) => s.id === "dhaba");
    // Halfway into the dhaba's fade: its panel is pinned on screen at about half weight, so the
    // browser's own scroll-on-focus does nothing and only the fader's focus handler moves on.
    const [arrive] = map.parkZone(dhaba);
    await scrollToProgress(page, arrive - map.fade / 2);
    await expect
      .poll(async () => {
        const o = await opacity(page, dhaba);
        return o > 0.2 && o < 0.8;
      })
      .toBe(true);
    const link = panel(page, dhaba).getByRole("link").first();
    await link.focus();
    await expectOnlyPanel(page, dhaba);
    await expect(page.getByTestId("drive-readout")).toHaveAttribute("data-weight", "1");
  });

  test("has no serious or critical axe violations (NFR-A7)", async ({ page }) => {
    await page.goto("/drive");
    await expectOnlyPanel(page, 0); // audit the page as visitors see it, with panels faded
    const results = await new AxeBuilder({ page }).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
});

test.describe("stop overlays with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("panels fade without sliding", async ({ page }) => {
    await page.goto("/drive");
    await scrollToProgress(page, map.pForStop(3));
    await expectOnlyPanel(page, 3);
    for (const i of [0, 3, 5]) {
      expect(await panel(page, i).evaluate((el) => el.style.transform)).toBe("");
    }
  });
});
