import { describe, expect, it } from "vitest";
import { createCarMotion, MAX_PITCH, MAX_ROLL, WHEEL_RADIUS } from "@/src/lib/carMotion";
import { createRoute, type Vec3 } from "@/src/lib/route";

// Test roads, heading +z from the origin. Seen by the driver, +x is on the LEFT.
const straight = createRoute([
  [0, 0, 0],
  [0, 0, 100],
  [0, 0, 200],
  [0, 0, 300],
]);
/** A circle of radius r, quarter turn, bending toward +x (left) or -x (right). */
function bend(dir: 1 | -1, r = 50): ReturnType<typeof createRoute> {
  const pts: Vec3[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2);
    pts.push([dir * (r - r * Math.cos(a)), 0, r * Math.sin(a)]);
  }
  return createRoute(pts);
}

/** Drives at a constant `speed` m/s for `seconds`, 60 fps, starting at t0. */
function drive(route: ReturnType<typeof createRoute>, speed: number, seconds: number, t0 = 0.3) {
  const car = createCarMotion(route);
  const dt = 1 / 60;
  const velocity = speed / route.length;
  let t = t0;
  for (let i = 0; i < seconds * 60; i++) {
    t += velocity * dt;
    car.step(t, velocity, dt, i * dt);
  }
  return car.pose;
}

describe("createCarMotion", () => {
  it("sits on the road and faces along it", () => {
    const car = createCarMotion(straight);
    const pose = car.step(0.5, 0, 1 / 60, 0);
    expect(pose.position.z).toBeCloseTo(150, 3);
    expect(pose.forward.z).toBeCloseTo(1, 6);
  });

  it("turns the wheels by distance travelled", () => {
    const car = createCarMotion(straight);
    car.step(0.1, 0, 1 / 60, 0);
    car.step(0.1 + 3 / straight.length, 0, 1 / 60, 0); // 3 m on
    expect(car.pose.wheelAngle).toBeCloseTo(3 / WHEEL_RADIUS, 6);
    car.step(0.1 + 1 / straight.length, 0, 1 / 60, 0); // 2 m back
    expect(car.pose.wheelAngle).toBeCloseTo(1 / WHEEL_RADIUS, 6);
  });

  it("does not spin the wheels on a jump (deep link, Home/End)", () => {
    const car = createCarMotion(straight);
    car.step(0, 0, 1 / 60, 0);
    car.step(0.9, 0, 1 / 60, 0);
    expect(car.pose.wheelAngle).toBe(0);
  });

  it("does not roll on a straight road", () => {
    expect(drive(straight, 20, 2).roll).toBeCloseTo(0, 9);
  });

  it("rolls away from the bend: left bend leans right (+), right bend leans left (-)", () => {
    const left = drive(bend(1), 12, 1.5, 0.2).roll;
    const right = drive(bend(-1), 12, 1.5, 0.2).roll;
    expect(left).toBeGreaterThan(0.005);
    expect(right).toBeLessThan(-0.005);
    expect(left).toBeCloseTo(-right, 6);
  });

  it("never rolls past 4° or pitches past 2.5°, at any speed", () => {
    for (const speed of [5, 30, 200, 2000]) {
      const pose = drive(bend(1, 20), speed, 0.3, 0);
      expect(Math.abs(pose.roll)).toBeLessThanOrEqual(MAX_ROLL + 1e-12);
      expect(Math.abs(pose.pitch)).toBeLessThanOrEqual(MAX_PITCH + 1e-12);
      expect(Number.isFinite(pose.roll + pose.pitch + pose.bob + pose.wheelAngle)).toBe(true);
    }
  });

  it("settles back to level when the car stops", () => {
    const route = bend(1);
    const car = createCarMotion(route);
    const dt = 1 / 60;
    let t = 0.2;
    for (let i = 0; i < 60; i++)
      car.step((t += (12 / route.length) * dt), 12 / route.length, dt, 0);
    expect(car.pose.roll).toBeGreaterThan(0.005);
    for (let i = 0; i < 240; i++) car.step(t, 0, dt, 0);
    expect(Math.abs(car.pose.roll)).toBeLessThan(1e-4);
  });

  it("lifts the nose when accelerating and dips it when braking", () => {
    const car = createCarMotion(straight);
    const dt = 1 / 60;
    let t = 0.1;
    let v = 0;
    for (let i = 0; i < 20; i++) {
      v += 4 * dt; // 4 m/s²
      t += (v / straight.length) * dt;
      car.step(t, v / straight.length, dt, 0);
    }
    expect(car.pose.pitch).toBeGreaterThan(0);
    for (let i = 0; i < 20; i++) {
      v -= 8 * dt;
      t += (v / straight.length) * dt;
      car.step(t, v / straight.length, dt, 0);
    }
    expect(car.pose.pitch).toBeLessThan(0);
  });

  it("keeps a small suspension bob even at rest", () => {
    const car = createCarMotion(straight);
    const bobs = Array.from({ length: 120 }, (_, i) => car.step(0.5, 0, 1 / 60, i / 60).bob);
    expect(Math.max(...bobs)).toBeGreaterThan(0.003);
    expect(Math.max(...bobs.map(Math.abs))).toBeLessThan(0.03);
  });

  it("reuses one pose object", () => {
    const car = createCarMotion(straight);
    expect(car.step(0.1, 0, 0.016, 0)).toBe(car.step(0.2, 0, 0.016, 0));
  });
});
