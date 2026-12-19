import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// NFR-A7 / T0.8: zero serious or critical axe violations on every page. Add new routes here.
// (The drive is also scanned with its panels faded in tests/e2e/overlays.spec.ts.)
const ROUTES = ["/", "/highway", "/tokens"];

for (const route of ROUTES) {
  test(`${route} has no serious or critical axe violations`, async ({ page }) => {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}
