import { stops } from "#content";
import { describe, expect, it } from "vitest";
import { hexToLinear, linearToOklab, oklabToLinear, type Rgb } from "@/src/lib/color";
import {
  createTimeOfDay,
  keyframeTimes,
  type Keyframe,
  type LightingKey,
} from "@/src/lib/timeOfDay";
import { LIGHTING_KEYS, timeOfDay } from "@/src/drive/world/lighting";

const key = (overrides: Partial<LightingKey>): LightingKey => ({
  skyTop: "#000000",
  skyHorizon: "#000000",
  fog: "#000000",
  fogDensity: 0,
  sunColor: "#000000",
  sunIntensity: 0,
  sunElevation: 0,
  sunAzimuth: 0,
  hemiSky: "#000000",
  hemiGround: "#000000",
  hemiIntensity: 0,
  stars: 0,
  ...overrides,
});

const close = (a: Rgb, b: Rgb, digits = 4) =>
  a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, digits));

describe("colour maths", () => {
  it("converts sRGB hex to linear light", () => {
    close(hexToLinear("#FFFFFF"), [1, 1, 1]);
    close(hexToLinear("#000000"), [0, 0, 0]);
    expect(hexToLinear("#808080")[0]).toBeCloseTo(0.2158605, 6);
  });

  it("round-trips through OKLab", () => {
    for (const hex of ["#2B2D5C", "#F6B9A4", "#7FB9E6", "#E9774A", "#0E1330", "#FFFFFF"]) {
      const lin = hexToLinear(hex);
      const [L, a, b] = linearToOklab(lin);
      close(oklabToLinear(L, a, b, [0, 0, 0]), lin, 5);
    }
  });
});

describe("createTimeOfDay", () => {
  const frames: Keyframe[] = [
    { t: 0.2, key: key({ skyTop: "#FF0000", sunElevation: 10, stars: 0 }) },
    { t: 0.6, key: key({ skyTop: "#0000FF", sunElevation: 50, stars: 1 }) },
  ];
  const curve = createTimeOfDay(frames);

  it("returns each keyframe exactly at its t and holds it beyond the ends", () => {
    close(curve.sample(0.2).skyTop, hexToLinear("#FF0000"));
    close(curve.sample(0).skyTop, hexToLinear("#FF0000"));
    close(curve.sample(0.6).skyTop, hexToLinear("#0000FF"));
    expect(curve.sample(1).sunElevation).toBe(50);
    expect(curve.sample(-3).sunElevation).toBe(10);
  });

  it("eases between keyframes (smoothstep: halfway is the midpoint)", () => {
    expect(curve.sample(0.4).sunElevation).toBeCloseTo(30, 9);
    expect(curve.sample(0.3).sunElevation).toBeLessThan(20); // eased start
  });

  it("is continuous: no jumps anywhere along the road", () => {
    let prev = curve.sample(0).sunElevation;
    let prevStars = curve.sample(0).stars;
    for (let i = 1; i <= 10_000; i++) {
      const s = curve.sample(i / 10_000);
      expect(Math.abs(s.sunElevation - prev)).toBeLessThan(0.02);
      expect(Math.abs(s.stars - prevStars)).toBeLessThan(0.001);
      prev = s.sunElevation;
      prevStars = s.stars;
    }
  });

  it("reuses one output object (no allocations per frame)", () => {
    expect(curve.sample(0.1)).toBe(curve.sample(0.5));
  });

  it("rejects keyframes out of order", () => {
    expect(() => createTimeOfDay([frames[1]!, frames[0]!])).toThrow(/increase/);
    expect(() => createTimeOfDay([])).toThrow(/at least one/);
  });
});

describe("keyframeTimes", () => {
  it("puts each time of day at the mean t of its stops, in road order", () => {
    expect(
      keyframeTimes([
        { t: 0, timeOfDay: "dawn" },
        { t: 0.2, timeOfDay: "dawn" },
        { t: 0.5, timeOfDay: "noon" },
        { t: 1, timeOfDay: "night" },
      ]),
    ).toEqual([
      { time: "dawn", t: 0.1 },
      { time: "noon", t: 0.5 },
      { time: "night", t: 1 },
    ]);
  });

  it("rejects times out of road order", () => {
    expect(() =>
      keyframeTimes([
        { t: 0.8, timeOfDay: "dawn" },
        { t: 0.2, timeOfDay: "noon" },
      ]),
    ).toThrow(/must come after "dawn"/);
  });
});

describe("the real drive (T2.4 'Done when': smooth dawn to night)", () => {
  it("starts at dawn and ends at night", () => {
    close(timeOfDay.sample(0).skyTop, hexToLinear(LIGHTING_KEYS.dawn.skyTop));
    close(timeOfDay.sample(1).skyTop, hexToLinear(LIGHTING_KEYS.night.skyTop));
    expect(timeOfDay.sample(1).stars).toBe(1);
  });

  it("each stop's lighting matches its own time of day at that time's keyframe", () => {
    const frames = keyframeTimes(stops);
    expect(frames.map((f) => f.time)).toEqual(["dawn", "noon", "golden", "night"]);
    for (const f of frames) {
      close(timeOfDay.sample(f.t).skyHorizon, hexToLinear(LIGHTING_KEYS[f.time].skyHorizon));
    }
  });

  it("changes smoothly: tiny steps in t make tiny changes in colour", () => {
    let prev = [...timeOfDay.sample(0).skyHorizon];
    for (let i = 1; i <= 5000; i++) {
      const now = timeOfDay.sample(i / 5000).skyHorizon;
      const step = Math.max(...now.map((v, k) => Math.abs(v - prev[k]!)));
      expect(step).toBeLessThan(0.01);
      prev = [...now];
    }
  });
});
