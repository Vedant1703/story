import { expect, test, type Page } from "@playwright/test";

// T2.1 "Done when": the ?tier= override works and a forced WebGL context loss shows Lite.
const world = (page: Page) => page.getByTestId("drive-world");

/** Collects the URLs of JS files that contain three.js (the 3D chunk). */
function threeRequests(page: Page) {
  const urls: string[] = [];
  page.on("response", async (res) => {
    if (!res.url().endsWith(".js")) return;
    const body = await res.text().catch(() => "");
    if (body.includes("WebGLRenderer")) urls.push(res.url());
  });
  return urls;
}

test("?tier=lite draws the Lite backdrop and never downloads three.js", async ({ page }) => {
  const three = threeRequests(page);
  await page.goto("/drive?tier=lite");
  await expect(world(page)).toHaveAttribute("data-tier", "lite");
  await expect(page.getByTestId("lite-backdrop")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(three).toEqual([]);
});

for (const tier of ["high", "medium", "low"] as const) {
  test(`?tier=${tier} mounts the 3D canvas at that tier`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/drive?tier=${tier}`);
    await expect(world(page)).toHaveAttribute("data-tier", tier);
    await expect(page.locator("[data-testid=world-canvas] canvas")).toHaveCount(1, {
      timeout: 20_000,
    });
    // The canvas is decoration: hidden from assistive technology, behind the panels.
    await expect(world(page)).toHaveAttribute("aria-hidden", "true");
    await expect(page.locator('[data-stop-panel="ignition"]')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("a forced WebGL context loss falls back to Lite without a crash (NFR-C2)", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/drive?tier=high");
  const canvas = page.locator("[data-testid=world-canvas] canvas");
  await expect(canvas).toHaveCount(1, { timeout: 20_000 });

  await canvas.evaluate((el: HTMLCanvasElement) => {
    const gl = el.getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  });

  await expect(world(page)).toHaveAttribute("data-tier", "lite");
  await expect(page.getByTestId("lite-backdrop")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  // The drive itself carries on.
  await page.keyboard.press("ArrowDown");
  await expect(page.getByTestId("drive-readout")).toHaveAttribute("data-stop", "learner", {
    timeout: 10_000,
  });
  expect(errors).toEqual([]);
});

test("the tier stays put through a long drive (no false downgrades)", async ({ page }) => {
  await page.goto("/drive?tier=high");
  await expect(page.locator("[data-testid=world-canvas] canvas")).toHaveCount(1, {
    timeout: 20_000,
  });
  for (const key of ["End", "Home", "End"]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(1500);
  }
  await expect(world(page)).toHaveAttribute("data-tier", "high");
  await expect(page.locator("canvas")).toHaveCount(1);
});

test("drives from dawn to night at High with the sky shader, without errors (T2.4)", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/drive?tier=high");
  await expect(page.locator("[data-testid=world-canvas] canvas")).toHaveCount(1, {
    timeout: 20_000,
  });
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(400);
  }
  await expect(page.getByTestId("drive-readout")).toHaveAttribute("data-stop", "summit", {
    timeout: 15_000,
  });
  await expect(world(page)).toHaveAttribute("data-tier", "high");
  expect(errors).toEqual([]);
});
