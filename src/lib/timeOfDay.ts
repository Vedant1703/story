// Time of day as a function of road position t (FR-D5): four keyframes (dawn, noon, golden hour,
// night) blended smoothly. Each keyframe sits at the middle of the stops that content assigns to
// it (stops.yaml › timeOfDay), so moving a stop or changing its time moves the light with it.
// Colours blend in OKLab and come out as linear RGB for three.js. `sample` writes into a reused
// object: safe to call every frame.
import { hexToLinear, linearToOklab, oklabToLinear, type Rgb } from "./color";
import { TIMES_OF_DAY, type TimeOfDay } from "./designTokens";

/** What one keyframe looks like. Colours are sRGB hex; angles in degrees. */
export interface LightingKey {
  skyTop: string;
  skyHorizon: string;
  fog: string;
  /** Exponential fog density (FogExp2). */
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  /** Sun (or moon) height above the horizon, degrees. */
  sunElevation: number;
  /** Compass bearing of the sun, degrees (0 = -z, 90 = +x). */
  sunAzimuth: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  /** Star field strength 0..1. */
  stars: number;
}

const COLOR_KEYS = ["skyTop", "skyHorizon", "fog", "sunColor", "hemiSky", "hemiGround"] as const;
const NUMBER_KEYS = [
  "fogDensity",
  "sunIntensity",
  "sunElevation",
  "sunAzimuth",
  "hemiIntensity",
  "stars",
] as const;
type ColorKey = (typeof COLOR_KEYS)[number];
type NumberKey = (typeof NUMBER_KEYS)[number];

/** A sampled moment: colours in linear RGB, plus the numbers. Reused between calls. */
export type Lighting = Record<ColorKey, Rgb> & Record<NumberKey, number>;

export interface Keyframe {
  t: number;
  key: LightingKey;
}

/**
 * Keyframe positions from the stops: each time of day sits at the mean t of its stops. Times
 * with no stops are skipped. Throws if the times are out of road order (dawn before noon...).
 */
export function keyframeTimes(
  stops: readonly { t: number; timeOfDay: TimeOfDay }[],
): { time: TimeOfDay; t: number }[] {
  const result: { time: TimeOfDay; t: number }[] = [];
  for (const time of TIMES_OF_DAY) {
    const ts = stops.filter((s) => s.timeOfDay === time).map((s) => s.t);
    if (ts.length === 0) continue;
    const t = ts.reduce((a, b) => a + b, 0) / ts.length;
    const prev = result.at(-1);
    if (prev && !(t > prev.t)) {
      throw new Error(`time of day "${time}" (t ${t.toFixed(3)}) must come after "${prev.time}"`);
    }
    result.push({ time, t });
  }
  return result;
}

const smoothstep = (u: number) => u * u * (3 - 2 * u);

export interface TimeOfDayCurve {
  /** Lighting at road position t (clamped), written into a reused object and returned. */
  sample(t: number): Lighting;
}

export function createTimeOfDay(keyframes: readonly Keyframe[]): TimeOfDayCurve {
  if (keyframes.length === 0) throw new Error("time of day needs at least one keyframe");
  for (let i = 1; i < keyframes.length; i++) {
    if (!(keyframes[i]!.t > keyframes[i - 1]!.t)) throw new Error("keyframe t must increase");
  }
  // Pre-convert colours to OKLab once.
  const labs = keyframes.map((k) =>
    Object.fromEntries(COLOR_KEYS.map((c) => [c, linearToOklab(hexToLinear(k.key[c]))])),
  ) as Record<ColorKey, Rgb>[];

  const out = Object.fromEntries([
    ...COLOR_KEYS.map((c) => [c, [0, 0, 0] as Rgb]),
    ...NUMBER_KEYS.map((n) => [n, 0]),
  ]) as Lighting;

  const write = (i: number, j: number, u: number) => {
    for (const c of COLOR_KEYS) {
      const a = labs[i]![c];
      const b = labs[j]![c];
      oklabToLinear(
        a[0] + (b[0] - a[0]) * u,
        a[1] + (b[1] - a[1]) * u,
        a[2] + (b[2] - a[2]) * u,
        out[c],
      );
    }
    for (const n of NUMBER_KEYS) {
      const a = keyframes[i]!.key[n];
      out[n] = a + (keyframes[j]!.key[n] - a) * u;
    }
    return out;
  };

  return {
    sample(tIn) {
      const t = tIn < 0 ? 0 : tIn > 1 ? 1 : tIn;
      const last = keyframes.length - 1;
      if (t <= keyframes[0]!.t) return write(0, 0, 0);
      if (t >= keyframes[last]!.t) return write(last, last, 0);
      let i = 0;
      while (t > keyframes[i + 1]!.t) i++;
      const u = (t - keyframes[i]!.t) / (keyframes[i + 1]!.t - keyframes[i]!.t);
      return write(i, i + 1, smoothstep(u));
    },
  };
}
