import { describe, expect, it } from "vitest";
import { formatPeriod } from "@/src/lib/formatPeriod";

describe("formatPeriod", () => {
  it("formats content periods as short month and year", () => {
    expect(formatPeriod("2026-11")).toBe("Nov 2026");
    expect(formatPeriod("2025-01")).toBe("Jan 2025");
    expect(formatPeriod("2025-12")).toBe("Dec 2025");
  });
  it("rejects anything else", () => {
    expect(() => formatPeriod("2026-13")).toThrow(/2026-11/);
    expect(() => formatPeriod("Nov 2026")).toThrow();
  });
});
