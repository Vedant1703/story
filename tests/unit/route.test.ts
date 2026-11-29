import { route as routeContent } from "#content";
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { createRoute, type Route, type Vec3 } from "@/src/lib/route";

// content/route.yaml as validated by Velite (`pnpm test` builds content first).
const realPoints: Vec3[] = routeContent.points.map((p) => p.at);

// Worst case: a 12 m radius U-turn between two long straights.
const tightHairpin: Vec3[] = [
  [0, 0, 0],
  [200, 4, 0],
  [212, 5, -12],
  [200, 6, -24],
  [0, 10, -24],
];

/**
 * Road distance covered by each of `steps` equal steps of t. Each step is measured along the
 * road (sum of `SUB` short chords), not as a straight line: a straight line between two points
 * 30 m apart on a hairpin cuts the corner and under-reports the distance driven.
 */
const SUB = 20;
function stepDistances(route: Route, steps: number): number[] {
  const a = new Vector3();
  const b = new Vector3();
  const out: number[] = [];
  route.pointAt(0, a);
  for (let i = 0; i < steps; i++) {
    let d = 0;
    for (let k = 1; k <= SUB; k++) {
      route.pointAt((i + k / SUB) / steps, b);
      d += a.distanceTo(b);
      a.copy(b);
    }
    out.push(d);
  }
  return out;
}

describe.each([
  ["the real route (content/route.yaml)", realPoints],
  ["a tight 12 m hairpin", tightHairpin],
])("equal scroll gives equal distance on %s", (_name, points) => {
  const route = createRoute(points);

  it.each([200, 1000])("%i equal steps of t are each within 1% of the mean", (steps) => {
    const d = stepDistances(route, steps);
    const mean = route.length / steps;
    const worst = Math.max(...d.map((x) => Math.abs(x - mean) / mean));
    expect(worst).toBeLessThan(0.01);
  });

  it("the steps add up to the road length", () => {
    const total = stepDistances(route, 1000).reduce((s, x) => s + x, 0);
    expect(Math.abs(total - route.length) / route.length).toBeLessThan(0.001);
  });
});

describe("createRoute", () => {
  const route = createRoute(realPoints);

  it("passes through every control point at tAtPoint(i)", () => {
    const p = new Vector3();
    realPoints.forEach((at, i) => {
      route.pointAt(route.tAtPoint(i), p);
      expect(p.distanceTo(new Vector3(...at))).toBeLessThan(0.05);
    });
  });

  it("tAtPoint runs from 0 at the start to 1 at the summit, strictly increasing", () => {
    const ts = realPoints.map((_, i) => route.tAtPoint(i));
    expect(ts[0]).toBe(0);
    expect(ts.at(-1)).toBeCloseTo(1, 12);
    ts.slice(1).forEach((t, i) => expect(t).toBeGreaterThan(ts[i]!));
  });

  it("rejects an out-of-range control point index", () => {
    expect(() => route.tAtPoint(realPoints.length)).toThrow(RangeError);
    expect(() => route.tAtPoint(1.5)).toThrow(RangeError);
  });

  it("clamps t outside 0..1 to the ends of the road", () => {
    const a = new Vector3();
    const b = new Vector3();
    expect(route.pointAt(-0.5, a).equals(route.pointAt(0, b))).toBe(true);
    expect(route.pointAt(1.5, a).equals(route.pointAt(1, b))).toBe(true);
  });

  it("writes into the vector it is given (no per-frame allocation) and returns unit tangents", () => {
    const out = new Vector3();
    expect(route.pointAt(0.3, out)).toBe(out);
    expect(route.tangentAt(0.3, out)).toBe(out);
    expect(out.length()).toBeCloseTo(1, 6);
  });

  it("is long enough to be the drive (sanity: several km, within the 1.2 km world)", () => {
    expect(route.length).toBeGreaterThan(3000);
    const p = new Vector3();
    for (let i = 0; i <= 500; i++) {
      route.pointAt(i / 500, p);
      expect(Math.abs(p.x)).toBeLessThanOrEqual(600);
      expect(Math.abs(p.z)).toBeLessThanOrEqual(600);
    }
  });

  it("needs at least four control points", () => {
    expect(() => createRoute(realPoints.slice(0, 3))).toThrow(/at least 4/);
  });
});
