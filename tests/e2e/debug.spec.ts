import { stops } from "#content";
import { expect, test, type Page } from "@playwright/test";

// T1.7 "Done when": the panel is hidden (and not even downloaded) unless ?debug is set. CI runs
// this against the production build.
const PANEL_TITLE = "Switchbacks ?debug";

const levaRequests = (page: Page) => {
  const urls: string[] = [];
  page.on("response", async (res) => {
    if (!res.url().endsWith(".js")) return;
    const body = await res.text().catch(() => "");
    if (body.includes("leva__")) urls.push(res.url());
  });
  return urls;
};

test("without ?debug there is no panel, no leva code and no visible readout", async ({ page }) => {
  const leva = levaRequests(page);
  await page.goto("/drive");
  await expect(page.locator('[data-stop-panel="ignition"]')).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(page.getByText(PANEL_TITLE)).toHaveCount(0);
  await expect(page.getByTestId("drive-readout")).toBeHidden();
  expect(leva).toEqual([]);
});

test("?debug=0 keeps it off", async ({ page }) => {
  await page.goto("/drive?debug=0");
  await page.waitForLoadState("networkidle");
  await expect(page.getByText(PANEL_TITLE)).toHaveCount(0);
});

test("?debug shows live drive values and the readout", async ({ page }) => {
  await page.goto("/drive?debug");
  await expect(page.getByText(PANEL_TITLE)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("drive-readout")).toBeVisible();
  for (const label of ["p", "t", "stop", "velocity", "fps", "tier", "follow (s)", "stop ease"]) {
    await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
  }
  await expect(page.getByText(/^ignition \(1\.00\)$/)).toBeVisible();
});

test("the follow knob changes the drive live: at 0 the car keeps up with the scroll", async ({
  page,
}) => {
  await page.goto("/drive?debug");
  await expect(page.getByText(PANEL_TITLE)).toBeVisible({ timeout: 15_000 });
  // Leva labels its inputs (label for="Feel.followSmoothTime").
  const input = page.getByLabel("follow (s)", { exact: true });
  await input.fill("0");
  await input.press("Enter");
  await expect(input).toHaveValue("0.00");

  // Jump to the summit: with no smoothing the car arrives on the very next frames.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect
    .poll(
      () => page.getByTestId("drive-readout").evaluate((el: HTMLElement) => Number(el.dataset.t)),
      { timeout: 1_000, intervals: [50] },
    )
    .toBe(stops.at(-1)!.t);
});
