import { stops } from "#content";
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import {
  CHASE,
  createCameraRig,
  fovForAspect,
  GROUND_CLEARANCE,
  MAX_LAG,
  MIN_HEIGHT_ABOVE_CAR,
  portraitScale,
  type CarFrame,
} from "@/src/lib/cameraRig";

const car = (overrides: Partial<CarFrame> = {}): CarFrame => ({
  position: new Vector3(10, 50, 20),
  forward: new Vector3(0, 0, 1),
  curvature: 0,
  ...overrides,
});
const WIDE = 16 / 9;

/** Steps the rig long enough for the springs to settle. */
function settle(
  rig: ReturnType<typeof createCameraRig>,
  ...args: Parameters<ReturnType<typeof createCameraRig>["step"]>
) {
  let shot = rig.step(...args);
  for (let i = 0; i < 600; i++)
    shot = rig.step(args[0], args[1], args[2], args[3], 1 / 60, args[5]);
  return shot;
}

describe("chase (SRS 4.6)", () => {
  it("sits 9 m behind and 4 m above, looking at the car + 1.2 m", () => {
    const shot = createCameraRig().step(car(), null, 0, WIDE, 1 / 60);
    expect(shot.position.toArray()).toEqual([10, 54, 11]);
    expect(shot.lookAt.toArray()).toEqual([10, 51.2, 20]);
  });

  it("follows the heading, ignoring the slope", () => {
    const shot = createCameraRig().step(
      car({ forward: new Vector3(1, 0.3, 0).normalize() }),
      null,
      0,
      WIDE,
      1 / 60,
    );
    expect(shot.position.x).toBeCloseTo(1, 9); // 9 m behind along -x
    expect(shot.position.z).toBeCloseTo(20, 9);
  });

  it("swings to the outside of a bend: left bend -> camera to the car's right", () => {
    // Heading +z, the car's right is -x.
    const left = createCameraRig().step(car({ curvature: 0.02 }), null, 0, WIDE, 1 / 60);
    const right = createCameraRig().step(car({ curvature: -0.02 }), null, 0, WIDE, 1 / 60);
    expect(left.position.x).toBeLessThan(10 - 1);
    expect(right.position.x).toBeGreaterThan(10 + 1);
    expect(left.position.x - 10).toBeCloseTo(-(right.position.x - 10), 9);
  });

  it("caps the swing on the tightest hairpins", () => {
    const shot = createCameraRig().step(car({ curvature: 1 }), null, 0, WIDE, 1 / 60);
    expect(10 - shot.position.x).toBeCloseTo(6, 9);
  });
});

describe("stop framing (FR-D4)", () => {
  const framing = { offset: [6, 2, 5] as const, lookAt: [0, 1, 0] as const };

  it("at full weight puts the camera exactly at the content framing, in the car's frame", () => {
    const shot = createCameraRig().step(car(), framing, 1, WIDE, 1 / 60);
    // +x is the car's left: heading +z, left is +x.
    expect(shot.position.toArray()).toEqual([16, 52, 25]);
    expect(shot.lookAt.toArray()).toEqual([10, 51, 20]);
  });

  it("blends from chase to the framing by the stop weight", () => {
    const at = (w: number) => createCameraRig().step(car(), framing, w, WIDE, 1 / 60).position.x;
    expect(at(0)).toBe(10);
    expect(at(0.5)).toBeCloseTo(13, 9); // smoothstep(0.5) = 0.5
    expect(at(0.25)).toBeLessThan(10 + 6 * 0.25); // eased in
  });

  it("settles on the framing within 1.2 s of reaching full weight", () => {
    const rig = createCameraRig();
    rig.step(car(), framing, 0, WIDE, 1 / 60);
    let shot = rig.step(car(), framing, 1, WIDE, 1 / 60);
    for (let i = 0; i < 72; i++) shot = rig.step(car(), framing, 1, WIDE, 1 / 60); // 1.2 s
    expect(shot.position.distanceTo(new Vector3(16, 52, 25))).toBeLessThan(0.1);
  });
});

describe("safety and screens", () => {
  it("never goes below the car + 2 m, even with a framing that asks to", () => {
    const low = { offset: [0, -10, -5] as const, lookAt: [0, 0, 0] as const };
    const shot = createCameraRig().step(car(), low, 1, WIDE, 1 / 60);
    expect(shot.position.y).toBe(50 + MIN_HEIGHT_ABOVE_CAR);
  });

  it("never clips into the terrain: stays above the ground beneath it (T2.11)", () => {
    // A hillside rising to the car's left (+x when heading +z): 1 m up per metre.
    const ground = (x: number) => 50 + (x - 10);
    const framing = { offset: [8, 3, 2] as const, lookAt: [0, 1, 0] as const };
    const rig = createCameraRig();
    let shot = rig.step(car(), framing, 1, WIDE, 1 / 60, false, ground);
    for (let i = 0; i < 120; i++) shot = rig.step(car(), framing, 1, WIDE, 1 / 60, false, ground);
    expect(shot.position.y).toBeGreaterThanOrEqual(
      ground(shot.position.x) + GROUND_CLEARANCE - 1e-9,
    );
    // Without terrain the same framing would sit inside the hill.
    expect(50 + framing.offset[1]).toBeLessThan(ground(10 + framing.offset[0]));
  });

  it("stays above the car while lagging behind on a steep climb", () => {
    const rig = createCameraRig();
    const c = car();
    rig.step(c, null, 0, WIDE, 1 / 60);
    for (let i = 0; i < 30; i++) {
      c.position.y += 2; // climbing 120 m/s: far faster than the springs follow
      const shot = rig.step(c, null, 0, WIDE, 1 / 60);
      expect(shot.position.y).toBeGreaterThanOrEqual(c.position.y + MIN_HEIGHT_ABOVE_CAR);
    }
  });

  it("keeps the car close even during a fast glide (~600 m/s)", () => {
    const rig = createCameraRig();
    const c = car();
    rig.step(c, null, 0, WIDE, 1 / 60);
    for (let i = 0; i < 60; i++) {
      c.position.z += 10;
      const shot = rig.step(c, null, 0, WIDE, 1 / 60);
      const chaseDistance = Math.hypot(4, 9);
      expect(shot.position.distanceTo(c.position)).toBeLessThan(chaseDistance + MAX_LAG + 0.01);
      expect(shot.lookAt.distanceTo(c.position)).toBeLessThan(1.2 + MAX_LAG + 0.01);
      // ...and never crowds the car: no closer than the chase distance minus the leash.
      expect(shot.position.distanceTo(c.position)).toBeGreaterThan(chaseDistance - MAX_LAG);
    }
    // When the glide stops, it settles back on the chase framing without overshooting.
    let shot = rig.step(c, null, 0, WIDE, 1 / 60);
    let closest = Infinity;
    for (let i = 0; i < 120; i++) {
      shot = rig.step(c, null, 0, WIDE, 1 / 60);
      closest = Math.min(closest, shot.position.distanceTo(c.position));
    }
    expect(shot.position.distanceTo(c.position)).toBeCloseTo(Math.hypot(4, 9), 2);
    expect(closest).toBeGreaterThan(Math.hypot(4, 9) - 0.05);
  });

  it("moves smoothly: no jumps between frames while the car drives on", () => {
    const rig = createCameraRig();
    const c = car();
    let prev = rig.step(c, null, 0, WIDE, 1 / 60).position.clone();
    for (let i = 0; i < 300; i++) {
      c.position.z += 0.3; // 18 m/s
      const p = rig.step(c, null, 0, WIDE, 1 / 60).position;
      expect(p.distanceTo(prev)).toBeLessThan(0.6);
      prev = p.clone();
    }
  });

  it("cuts instead of easing under reduced motion (FR-T4)", () => {
    const rig = createCameraRig();
    rig.step(car(), null, 0, WIDE, 1 / 60, true);
    const shot = rig.step(car({ position: new Vector3(100, 50, 20) }), null, 0, WIDE, 1 / 60, true);
    expect(shot.position.x).toBe(100);
  });

  it("uses 40-50° FOV by aspect and a higher, wider framing on portrait", () => {
    expect(fovForAspect(9 / 19.5)).toBe(50);
    expect(fovForAspect(21 / 9)).toBe(40);
    expect(fovForAspect(WIDE)).toBeGreaterThan(40);
    expect(fovForAspect(WIDE)).toBeLessThan(45);
    expect(portraitScale(WIDE)).toBe(1);
    expect(portraitScale(0.46)).toBeGreaterThan(1.3);
    const phone = settle(createCameraRig(), car(), null, 0, 0.46, 1 / 60);
    expect(phone.position.y - 50).toBeGreaterThan(CHASE.offset[1] * 1.3);
  });
});

describe("the real stop framings (T2.11 'Done when': framings match content)", () => {
  it.each(stops.map((s) => [s.id, s.camera] as const))(
    "%s: parked, the camera is exactly at its content framing",
    (_, camera) => {
      const c = car({ forward: new Vector3(1, 0, 0) }); // heading +x: the car's left is -z
      const shot = createCameraRig().step(c, camera, 1, WIDE, 1 / 60);
      const [x, y, z] = camera.offset;
      expect(shot.position.x).toBeCloseTo(10 + z, 9);
      expect(shot.position.y).toBeCloseTo(50 + y, 9); // never lifted by the safety floor
      expect(shot.position.z).toBeCloseTo(20 - x, 9);
      expect(y).toBeGreaterThanOrEqual(MIN_HEIGHT_ABOVE_CAR);
    },
  );
});
