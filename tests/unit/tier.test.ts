import { describe, expect, it } from "vitest";
import {
  detectTier,
  isLowerTier,
  lowerTier,
  TIER_SETTINGS,
  tierFromSearch,
  type DeviceSignals,
} from "@/src/lib/tier";

const desktop: DeviceSignals = {
  webgl2: true,
  renderer: "ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)",
  deviceMemory: 8,
  cores: 8,
  effectiveType: "4g",
};

describe("tierFromSearch (?tier= override)", () => {
  it("accepts the four tiers in any case", () => {
    expect(tierFromSearch("?tier=high")).toBe("high");
    expect(tierFromSearch("?debug&tier=LITE")).toBe("lite");
  });
  it("ignores missing or unknown values", () => {
    expect(tierFromSearch("")).toBeNull();
    expect(tierFromSearch("?tier=ultra")).toBeNull();
    expect(tierFromSearch("?tier=")).toBeNull();
  });
});

describe("detectTier (FR-T1)", () => {
  it("gives a strong desktop High", () => {
    expect(detectTier(desktop)).toBe("high");
  });

  it("falls back to Lite without WebGL 2, with Save-Data, on 2G or on a software renderer", () => {
    expect(detectTier({ ...desktop, webgl2: false })).toBe("lite");
    expect(detectTier({ ...desktop, saveData: true })).toBe("lite");
    expect(detectTier({ ...desktop, effectiveType: "2g" })).toBe("lite");
    expect(detectTier({ ...desktop, effectiveType: "slow-2g" })).toBe("lite");
    for (const r of [
      "Google SwiftShader",
      "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)",
      "llvmpipe (LLVM 15.0.7, 256 bits)",
      "Microsoft Basic Render Driver",
    ]) {
      expect(detectTier({ ...desktop, renderer: r }), r).toBe("lite");
    }
  });

  it("gives Medium to integrated GPUs and mid-range machines", () => {
    expect(detectTier({ ...desktop, renderer: "ANGLE (Intel, Intel(R) UHD Graphics 620)" })).toBe(
      "medium",
    );
    expect(detectTier({ ...desktop, deviceMemory: 4 })).toBe("medium");
    expect(detectTier({ ...desktop, cores: 4 })).toBe("medium");
  });

  it("gives Low to very small devices", () => {
    expect(detectTier({ ...desktop, deviceMemory: 2 })).toBe("low");
    expect(detectTier({ ...desktop, cores: 2 })).toBe("low");
  });

  it("gives phones Low, and strong phones Medium (never High)", () => {
    const phone: DeviceSignals = {
      webgl2: true,
      renderer: "Adreno (TM) 610",
      deviceMemory: 4,
      cores: 8,
      coarsePointer: true,
      effectiveType: "4g",
    };
    expect(detectTier(phone)).toBe("low");
    expect(detectTier({ ...phone, renderer: "Apple GPU", deviceMemory: 8, cores: 6 })).toBe(
      "medium",
    );
    expect(
      detectTier({
        ...phone,
        renderer: "Apple GPU",
        deviceMemory: 8,
        cores: 6,
        effectiveType: "3g",
      }),
    ).toBe("low");
  });

  it("trusts unknown signals (Safari and Firefox share no memory figure)", () => {
    expect(detectTier({ webgl2: true })).toBe("high");
    expect(detectTier({ webgl2: true, coarsePointer: true })).toBe("low");
  });
});

describe("tier order and settings", () => {
  it("steps down one tier at a time and stops at Lite", () => {
    expect(lowerTier("high")).toBe("medium");
    expect(lowerTier("medium")).toBe("low");
    expect(lowerTier("low")).toBe("lite");
    expect(lowerTier("lite")).toBe("lite");
    expect(isLowerTier("low", "high")).toBe(true);
    expect(isLowerTier("high", "low")).toBe(false);
  });

  it("matches the SRS 4.8 table and never draws more on a lower tier", () => {
    expect(TIER_SETTINGS.high).toMatchObject({
      maxDpr: 2,
      terrainSegments: 512,
      pines: 4000,
      shadows: true,
    });
    expect(TIER_SETTINGS.medium).toMatchObject({
      maxDpr: 1.5,
      terrainSegments: 256,
      pines: 2000,
      shadows: false,
    });
    expect(TIER_SETTINGS.low).toMatchObject({
      maxDpr: 1,
      terrainSegments: 128,
      pines: 700,
      post: [],
    });
    const order = [TIER_SETTINGS.low, TIER_SETTINGS.medium, TIER_SETTINGS.high];
    for (let i = 1; i < order.length; i++) {
      expect(order[i]!.pines).toBeGreaterThan(order[i - 1]!.pines);
      expect(order[i]!.terrainSegments).toBeGreaterThan(order[i - 1]!.terrainSegments);
      expect(order[i]!.maxDpr).toBeGreaterThan(order[i - 1]!.maxDpr);
    }
  });
});
