import { describe, expect, it } from "vitest";
import { site } from "@/content/site";

describe("smoke", () => {
  it("resolves the @/ alias and loads site copy", () => {
    expect(site.title).toBe("Switchbacks — under construction");
    expect(site.description.length).toBeGreaterThan(0);
  });
});
