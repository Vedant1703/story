import { describe, expect, it } from "vitest";
import { checkBudgets, firstLoadScripts, routeFromHtmlFile } from "@/src/lib/bundleBudget";

describe("firstLoadScripts", () => {
  it("keeps module scripts under /_next/static, once each, in order", () => {
    const html = `
      <script src="/_next/static/chunks/a.js" async=""></script>
      <script src="/_next/static/chunks/polyfills.js" noModule=""></script>
      <script>self.__next_f.push([1,""])</script>
      <script src="/_next/static/chunks/b.js"></script>
      <script src="/_next/static/chunks/a.js"></script>
      <script src="https://example.com/x.js"></script>
      <script src="/_next/static/media/data.json"></script>`;
    expect(firstLoadScripts(html)).toEqual([
      "/_next/static/chunks/a.js",
      "/_next/static/chunks/b.js",
    ]);
  });

  it("drops nomodule in any case", () => {
    expect(firstLoadScripts('<script nomodule src="/_next/static/x.js"></script>')).toEqual([]);
    expect(firstLoadScripts('<script src="/_next/static/x.js" NOMODULE></script>')).toEqual([]);
  });
});

describe("checkBudgets", () => {
  const budgets = { firstLoadKb: 150, routes: { "/highway": 100 }, maxChunkKb: 120 };

  it("passes pages and chunks within budget", () => {
    expect(
      checkBudgets(
        [{ route: "/", firstLoadBytes: 150 * 1024 }],
        [{ file: "x.js", bytes: 120 * 1024 }],
        budgets,
      ),
    ).toEqual([]);
  });

  it("reports pages over the default or their own budget, and oversized chunks", () => {
    const problems = checkBudgets(
      [
        { route: "/", firstLoadBytes: 151 * 1024 },
        { route: "/highway", firstLoadBytes: 101 * 1024 },
        { route: "/drive", firstLoadBytes: 140 * 1024 },
      ],
      [{ file: "three.js", bytes: 130 * 1024 }],
      budgets,
    );
    expect(problems).toEqual([
      "/: first-load JS 151.0 kB gzip is over its 150 kB budget",
      "/highway: first-load JS 101.0 kB gzip is over its 100 kB budget",
      "three.js: 130.0 kB gzip is over the 120 kB single-chunk budget",
    ]);
  });
});

describe("routeFromHtmlFile", () => {
  it("maps prerendered files to routes", () => {
    expect(routeFromHtmlFile("index.html")).toBe("/");
    expect(routeFromHtmlFile("drive.html")).toBe("/drive");
    expect(routeFromHtmlFile("stops/sentinel.html")).toBe("/stops/sentinel");
  });
});
