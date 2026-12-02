import { beforeEach, describe, expect, it } from "vitest";
import { isLowerTier, isTier, TIERS } from "@/src/lib/tier";
import { useUiStore } from "@/src/store/ui";

const ui = () => useUiStore.getState();

beforeEach(() => useUiStore.setState({ tier: null, mapOpen: false, openCard: null }));

describe("tier helpers", () => {
  it("orders tiers lite < low < medium < high", () => {
    expect(TIERS).toEqual(["lite", "low", "medium", "high"]);
    expect(isLowerTier("low", "high")).toBe(true);
    expect(isLowerTier("high", "low")).toBe(false);
    expect(isLowerTier("medium", "medium")).toBe(false);
  });

  it("recognises valid tier strings (for ?tier=)", () => {
    expect(isTier("medium")).toBe(true);
    expect(isTier("ultra")).toBe(false);
    expect(isTier(undefined)).toBe(false);
  });
});

describe("ui store", () => {
  it("starts with no tier detected and nothing open", () => {
    expect(ui()).toMatchObject({ tier: null, mapOpen: false, openCard: null });
  });

  it("setTier sets any tier (detection or ?tier= override)", () => {
    ui().setTier("low");
    ui().setTier("high");
    expect(ui().tier).toBe("high");
  });

  it("downgradeTier only ever lowers the tier (FR-T2)", () => {
    ui().setTier("medium");
    ui().downgradeTier("high");
    expect(ui().tier).toBe("medium");
    ui().downgradeTier("low");
    expect(ui().tier).toBe("low");
    ui().downgradeTier("lite");
    expect(ui().tier).toBe("lite");
  });

  it("opens and closes the map and fact cards", () => {
    ui().toggleMap();
    expect(ui().mapOpen).toBe(true);
    ui().setMapOpen(false);
    expect(ui().mapOpen).toBe(false);
    ui().showCard("tabla");
    expect(ui().openCard).toBe("tabla");
    ui().closeCard();
    expect(ui().openCard).toBeNull();
  });
});
