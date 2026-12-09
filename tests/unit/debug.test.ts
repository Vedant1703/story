import { describe, expect, it } from "vitest";
import { createFpsMeter, isDebugEnabled } from "@/src/lib/debug";
import { TUNING_DEFAULTS, useTuningStore } from "@/src/store/tuning";

describe("isDebugEnabled", () => {
  it("is on for ?debug, ?debug=1 and ?debug=true", () => {
    expect(isDebugEnabled("?debug")).toBe(true);
    expect(isDebugEnabled("?debug=1")).toBe(true);
    expect(isDebugEnabled("?debug=TRUE")).toBe(true);
    expect(isDebugEnabled("?tier=low&debug")).toBe(true);
  });

  it("is off without the flag or with debug=0/false", () => {
    expect(isDebugEnabled("")).toBe(false);
    expect(isDebugEnabled("?tier=low")).toBe(false);
    expect(isDebugEnabled("?debug=0")).toBe(false);
    expect(isDebugEnabled("?debug=false")).toBe(false);
    expect(isDebugEnabled("?debugger=1")).toBe(false);
  });
});

describe("createFpsMeter", () => {
  it("reports a steady frame rate", () => {
    const meter = createFpsMeter(1000);
    let fps = 0;
    for (let i = 0; i <= 120; i++) fps = meter.tick(i * (1000 / 60));
    expect(fps).toBeCloseTo(60, 6);
  });

  it("follows a drop within the window", () => {
    const meter = createFpsMeter(500);
    let now = 0;
    for (let i = 0; i < 60; i++) meter.tick((now += 1000 / 60));
    let fps = 0;
    for (let i = 0; i < 30; i++) fps = meter.tick((now += 1000 / 30));
    expect(fps).toBeCloseTo(30, 0);
  });

  it("returns 0 until it has two frames", () => {
    expect(createFpsMeter().tick(5)).toBe(0);
  });
});

describe("tuning store", () => {
  it("starts at the shipped defaults, accepts finite values and resets", () => {
    const store = useTuningStore;
    expect(store.getState().followSmoothTime).toBe(TUNING_DEFAULTS.followSmoothTime);
    store.getState().setTuning({ followSmoothTime: 0.5, ease: Number.NaN });
    expect(store.getState().followSmoothTime).toBe(0.5);
    expect(store.getState().ease).toBe(TUNING_DEFAULTS.ease);
    store.getState().resetTuning();
    expect(store.getState().followSmoothTime).toBe(TUNING_DEFAULTS.followSmoothTime);
  });
});
