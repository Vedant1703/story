import { describe, expect, it } from "vitest";
import { damp, SETTLE_EPSILON, stepSpring, type Spring } from "@/src/lib/smoothing";

const SMOOTH = 0.35; // seconds; a typical drive-follow value
const DURATION = 3; // seconds simulated
const SAMPLE = 1 / 30; // shared timestamps: every 30 fps frame

/** Deterministic pseudo-random numbers (mulberry32) so jitter tests are repeatable. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Runs a spring through `frames` (list of dt) with a target that may move over time, and
 * returns its value at every shared SAMPLE timestamp. Frame boundaries always include the
 * sample times, so every run is read at exactly the same moments.
 */
function simulate(frameDt: () => number, targetAt: (time: number) => number): number[] {
  const s: Spring = { value: 0, velocity: 0 };
  const samples: number[] = [s.value];
  let time = 0;
  let nextSample = SAMPLE;
  while (nextSample <= DURATION + 1e-12) {
    // Never step past the next sample time, so samples are exact.
    const dt = Math.min(frameDt(), nextSample - time);
    // Like a real frame loop: dt is the time since the last frame and the target (scroll) is
    // read now, at the end of that interval.
    stepSpring(s, targetAt(time + dt), SMOOTH, dt);
    time += dt;
    if (Math.abs(time - nextSample) < 1e-12) {
      time = nextSample; // remove rounding drift
      samples.push(s.value);
      nextSample += SAMPLE;
    }
  }
  return samples;
}

const fixed = (fps: number) => () => 1 / fps;
const maxDiff = (a: number[], b: number[]) => Math.max(...a.map((x, i) => Math.abs(x - b[i]!)));

describe("stepSpring: frame-rate independence (T1.2 'Done when')", () => {
  const step = () => 1; // target jumps from 0 to 1 at time 0

  it("traces the same curve at 30, 60 and 120 fps", () => {
    const at30 = simulate(fixed(30), step);
    const at60 = simulate(fixed(60), step);
    const at120 = simulate(fixed(120), step);
    expect(at30).toHaveLength(Math.round(DURATION / SAMPLE) + 1);
    // Identical to floating-point rounding; after settling, all are within the snap threshold.
    expect(maxDiff(at30, at60)).toBeLessThan(SETTLE_EPSILON);
    expect(maxDiff(at30, at120)).toBeLessThan(SETTLE_EPSILON);
  });

  it("traces the same curve with uneven frames (4-50 ms jitter)", () => {
    const r = rng(42);
    const jittered = simulate(() => 0.004 + r() * 0.046, step);
    expect(maxDiff(jittered, simulate(fixed(60), step))).toBeLessThan(SETTLE_EPSILON);
  });

  it("matches the closed-form solution", () => {
    const omega = 2 / SMOOTH;
    const at60 = simulate(fixed(60), step);
    at60.forEach((value, i) => {
      const time = i * SAMPLE;
      const exact = 1 - (1 + omega * time) * Math.exp(-omega * time);
      expect(Math.abs(value - exact)).toBeLessThan(SETTLE_EPSILON);
    });
  });

  it("follows a moving target almost identically at 30, 60 and 120 fps", () => {
    // Scroll-like target: ease from 0 to 1 over 1.5 s, then hold (an extreme scroll: the whole
    // road in 1.5 s). Each frame only knows the target at its boundaries; the spring assumes it
    // moved in a straight line between them, so fps differ only by that tiny curve error.
    const ramp = (time: number) => Math.min(1, time / 1.5) ** 2 * (3 - 2 * Math.min(1, time / 1.5));
    const at120 = simulate(fixed(120), ramp);
    expect(maxDiff(simulate(fixed(30), ramp), at120)).toBeLessThan(0.001);
    expect(maxDiff(simulate(fixed(60), ramp), at120)).toBeLessThan(0.001);
  });
});

describe("stepSpring: behaviour", () => {
  it("never overshoots when starting from rest (FR-D1) and only ever moves towards the target", () => {
    const s: Spring = { value: 0, velocity: 0 };
    let prev = s.value;
    for (let i = 0; i < 600; i++) {
      stepSpring(s, 1, SMOOTH, 1 / 60);
      expect(s.value).toBeLessThanOrEqual(1);
      expect(s.value).toBeGreaterThanOrEqual(prev);
      prev = s.value;
    }
  });

  it("settles exactly on the target with zero velocity", () => {
    const s: Spring = { value: 0, velocity: 0 };
    for (let i = 0; i < 600; i++) stepSpring(s, 0.625, SMOOTH, 1 / 60);
    expect(s).toMatchObject({ value: 0.625, velocity: 0 });
  });

  it("follows a target moving at constant speed exactly, whatever the frame rate", () => {
    // Target 0.2 * time: 1 frame of 1 s and 120 frames of 1/120 s must land on the same state.
    const one: Spring = { value: 0, velocity: 0, target: 0 };
    stepSpring(one, 0.2, SMOOTH, 1);
    const many: Spring = { value: 0, velocity: 0, target: 0 };
    for (let i = 1; i <= 120; i++) stepSpring(many, (0.2 * i) / 120, SMOOTH, 1 / 120);
    expect(many.value).toBeCloseTo(one.value, 12);
    expect(many.velocity).toBeCloseTo(one.velocity, 12);
  });

  it("handles a huge frame (tab back after 5 s) without overshoot or NaN", () => {
    const s: Spring = { value: 0, velocity: 3 };
    stepSpring(s, 1, SMOOTH, 5);
    expect(s).toMatchObject({ value: 1, velocity: 0 });
  });

  it("ignores dt <= 0 and non-finite inputs", () => {
    const s: Spring = { value: 0.2, velocity: 0.5 };
    for (const dt of [0, -1 / 60, Number.NaN, Number.POSITIVE_INFINITY]) {
      stepSpring(s, 1, SMOOTH, dt);
      expect(s).toEqual({ value: 0.2, velocity: 0.5 });
    }
    stepSpring(s, Number.NaN, SMOOTH, 1 / 60);
    expect(s).toEqual({ value: 0.2, velocity: 0.5 });
  });

  it("snaps straight to the target when smoothTime is 0 (e.g. reduced motion)", () => {
    const s: Spring = { value: 0.2, velocity: 0.5 };
    expect(stepSpring(s, 0.9, 0, 1 / 60)).toMatchObject({ value: 0.9, velocity: 0 });
  });

  it("updates the spring in place and returns it (no per-frame allocation)", () => {
    const s: Spring = { value: 0, velocity: 0 };
    expect(stepSpring(s, 1, SMOOTH, 1 / 60)).toBe(s);
  });
});

describe("damp", () => {
  it("gives the same value at 30, 60 and 120 fps", () => {
    const run = (fps: number) => {
      let x = 0;
      for (let i = 0; i < fps; i++) x = damp(x, 1, 0.2, 1 / fps); // one second
      return x;
    };
    const expected = 1 - Math.exp(-1 / 0.2);
    for (const fps of [30, 60, 120]) expect(run(fps)).toBeCloseTo(expected, 12);
  });

  it("closes about 63% of the gap per smoothTime and never overshoots", () => {
    expect(damp(0, 1, 0.5, 0.5)).toBeCloseTo(1 - Math.exp(-1), 12);
    expect(damp(0, 1, 0.5, 100)).toBeLessThanOrEqual(1);
  });

  it("ignores bad dt and snaps when smoothTime is 0", () => {
    expect(damp(0.3, 1, 0.5, 0)).toBe(0.3);
    expect(damp(0.3, 1, 0.5, Number.NaN)).toBe(0.3);
    expect(damp(0.3, 1, 0, 1 / 60)).toBe(1);
  });
});
