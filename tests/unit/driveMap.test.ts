import { stops } from "#content";
import { describe, expect, it } from "vitest";
import { createDriveMap, type MapStop } from "@/src/lib/driveMap";

const map = createDriveMap(stops);
const STEPS = 200_000; // p resolution 5e-6

/** Share of scroll during which the car sits exactly at stop i. */
function parkedShare(i: number, m = map, list: readonly MapStop[] = stops): number {
  let parked = 0;
  for (let k = 0; k <= STEPS; k++) if (m.tAt(k / STEPS) === list[i]!.t) parked++;
  return parked / STEPS;
}

describe("drive map on the real content (T1.4 'Done when')", () => {
  it.each(stops.map((s, i) => [i, s.id] as const))(
    "parks at stop %i (%s) for about 6%% of the scroll",
    (i) => {
      expect(stops[i]!.dwell).toBe(0.06);
      expect(parkedShare(i)).toBeCloseTo(0.06, 3); // within ±0.0005
    },
  );

  it("starts parked at ignition and ends parked at the summit", () => {
    expect(map.tAt(0)).toBe(0);
    expect(map.tAt(1)).toBe(stops.at(-1)!.t);
  });
});

describe("drive map behaviour", () => {
  it("never moves backwards as p increases, and has no jumps (FR-D1)", () => {
    let prev = map.tAt(0);
    let biggestStep = 0;
    for (let k = 1; k <= STEPS; k++) {
      const t = map.tAt(k / STEPS);
      expect(t).toBeGreaterThanOrEqual(prev);
      biggestStep = Math.max(biggestStep, t - prev);
      prev = t;
    }
    // With ease = 1 the steepest point is 1.5x the average drive speed; 5e-6 of scroll moves
    // the car far less than 0.01% of the road.
    expect(biggestStep).toBeLessThan(1e-4);
  });

  it("shares driving scroll in proportion to road distance", () => {
    const list: MapStop[] = [
      { t: 0, dwell: 0.1 },
      { t: 0.25, dwell: 0.1 },
      { t: 1, dwell: 0.1 },
    ];
    const m = createDriveMap(list);
    const drive01 = m.parkZone(1)[0] - m.parkZone(0)[1];
    const drive12 = m.parkZone(2)[0] - m.parkZone(1)[1];
    expect(drive01 / drive12).toBeCloseTo(0.25 / 0.75, 12);
    expect(drive01 + drive12).toBeCloseTo(0.7, 12);
  });

  it("eases into and out of stops: zero speed at both ends of a drive (FR-D2)", () => {
    const [, leave] = map.parkZone(3);
    const [arrive] = map.parkZone(4);
    const h = 1e-6;
    const avgSpeed = (stops[4]!.t - stops[3]!.t) / (arrive - leave);
    const speedAt = (p: number) => (map.tAt(p + h) - map.tAt(p - h)) / (2 * h);
    expect(speedAt(leave + 2 * h) / avgSpeed).toBeLessThan(0.001);
    expect(speedAt(arrive - 2 * h) / avgSpeed).toBeLessThan(0.001);
    expect(speedAt((leave + arrive) / 2) / avgSpeed).toBeCloseTo(1.5, 3); // smoothstep peak
  });

  it("ease = 0 drives at constant speed", () => {
    const m = createDriveMap(stops, { ease: 0 });
    const [, leave] = m.parkZone(0);
    const [arrive] = m.parkZone(1);
    const mid = (leave + arrive) / 2;
    expect(m.tAt(mid)).toBeCloseTo((stops[0]!.t + stops[1]!.t) / 2, 12);
  });

  it("pForStop lands in the middle of the stop's park zone", () => {
    stops.forEach((s, i) => {
      const p = map.pForStop(i);
      const [a, b] = map.parkZone(i);
      expect(p).toBeCloseTo((a + b) / 2, 12);
      expect(map.tAt(p)).toBe(s.t);
      expect(map.stopAt(p)).toEqual({ index: i, weight: 1 });
    });
  });

  it("stopAt fades the weight out over `fade` of scroll and is null between stops", () => {
    const m = createDriveMap(stops, { fade: 0.02 });
    const [, leave] = m.parkZone(2);
    expect(m.stopAt(leave + 0.01)).toEqual({ index: 2, weight: expect.closeTo(0.5, 9) });
    expect(m.stopAt(leave + 0.03)).toBeNull();
    const [arrive] = m.parkZone(3);
    expect(m.stopAt(arrive - 0.005)!.index).toBe(3);
    expect(m.stopAt(arrive - 0.005)!.weight).toBeCloseTo(0.75, 9);
  });

  it("clamps p outside 0..1", () => {
    expect(map.tAt(-0.3)).toBe(map.tAt(0));
    expect(map.tAt(1.7)).toBe(map.tAt(1));
    expect(map.stopAt(-1)).toEqual({ index: 0, weight: 1 });
  });

  it("rejects content that leaves no scroll for driving, or stops out of order", () => {
    const tooLong = Array.from({ length: 4 }, (_, i) => ({ t: i / 3, dwell: 0.25 }));
    expect(() => createDriveMap(tooLong)).toThrow(/add up to 1/);
    expect(() =>
      createDriveMap([
        { t: 0.5, dwell: 0.1 },
        { t: 0.2, dwell: 0.1 },
      ]),
    ).toThrow(/t must increase/);
    expect(() => createDriveMap([{ t: 0, dwell: 0.1 }])).toThrow(/at least 2 stops/);
    expect(() => map.pForStop(9)).toThrow(RangeError);
  });
});
