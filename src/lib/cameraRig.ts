// The camera rig (SRS 4.6, FR-D4, T2.11). Pure: it turns the car's pose, the active stop's
// framing and the screen shape into a camera position, look target and field of view.
// - Chase: look at the car + 1.2 m; sit 9 m behind and 4 m above. On bends the camera swings
//   to the outside, so on hairpins it looks back across the bend at the car and the valley.
// - Stop framing: each stop's camera { offset, lookAt } is in the car's own frame (+z ahead,
//   +y up, +x the car's left), so it stays right however the road is reshaped. The rig blends
//   from chase to the framing by the stop weight (0..1).
// - Portrait screens get a higher, wider framing; FOV 40-50° by aspect.
// - Never below the car + 2 m (no ducking under the road on steep climbs) nor within 1.5 m of the
//   terrain beneath it (no clipping into the hillside), and smoothed with
//   critically damped springs (none under reduced motion: the camera cuts, FR-T4).
// `step` writes into one reused result: safe every frame.
import { Vector3 } from "three";
import { stepSpring, type Spring } from "./smoothing";

export type Vec3 = readonly [number, number, number];

export interface Framing {
  offset: Vec3;
  lookAt: Vec3;
}

export interface CarFrame {
  position: Vector3;
  forward: Vector3;
  /** Signed curvature, 1/m: positive bends left. */
  curvature: number;
}

export const CHASE: Framing = { offset: [0, 4, -9], lookAt: [0, 1.2, 0] };
/** Sideways swing per 1/m of curvature, and its limit (m). A 20 m hairpin gives the full swing. */
const SWING_PER_CURVATURE = 120;
const MAX_SWING = 6;
/** The camera never sits lower than this above the car. */
export const MIN_HEIGHT_ABOVE_CAR = 2;
/** ...nor closer than this to the ground beneath it (no clipping into the terrain). */
export const GROUND_CLEARANCE = 1.5;
/** The smoothed camera and look target never trail their goals by more than this (m), so a
 *  fast glide (a keyboard jump moves the car ~600 m/s) cannot leave the car a dot far away. */
export const MAX_LAG = 4;
/** Smoothing for position and look target (s); the stop blend itself follows the weight. */
const SMOOTH_TIME = 0.25;

/** Field of view by aspect ratio: 50° on portrait phones, easing to 40° on wide screens. */
export function fovForAspect(aspect: number): number {
  const u = Math.min(1, Math.max(0, (aspect - 0.6) / (1.8 - 0.6)));
  return 50 - 10 * u;
}

/** Portrait screens see more: the chase framing pulls back and up by this factor. */
export function portraitScale(aspect: number): number {
  return aspect < 1 ? 1 + (1 - aspect) * 0.6 : 1;
}

/** Pulls springs[i..i+2] to within MAX_LAG of goals[i..i+2] (keeps their direction). */
function leash(springs: Spring[], i: number, goals: number[]) {
  const dx = springs[i]!.value - goals[i]!;
  const dy = springs[i + 1]!.value - goals[i + 1]!;
  const dz = springs[i + 2]!.value - goals[i + 2]!;
  const d = Math.hypot(dx, dy, dz);
  if (d <= MAX_LAG) return;
  const k = MAX_LAG / d;
  springs[i]!.value = goals[i]! + dx * k;
  springs[i + 1]!.value = goals[i + 1]! + dy * k;
  springs[i + 2]!.value = goals[i + 2]! + dz * k;
  // Drop the catch-up speed too, or it carries the camera past its goal (onto the car).
  for (let j = i; j < i + 3; j++) springs[j]!.velocity = 0;
}

const smoothstep = (x: number) => {
  const u = x < 0 ? 0 : x > 1 ? 1 : x;
  return u * u * (3 - 2 * u);
};

export interface CameraShot {
  position: Vector3;
  lookAt: Vector3;
  fov: number;
}

export function createCameraRig() {
  const shot: CameraShot = { position: new Vector3(), lookAt: new Vector3(), fov: 45 };
  const target = new Vector3();
  const look = new Vector3();
  const right = new Vector3();
  const flat = new Vector3();
  const up = new Vector3(0, 1, 0);
  const springs: Spring[] = Array.from({ length: 6 }, () => ({ value: 0, velocity: 0 }));
  let placed = false;

  /** Car frame point: x along the car's left, y up, z ahead (flat heading, ignoring slope). */
  const toWorld = (car: CarFrame, [x, y, z]: Vec3, out: Vector3) =>
    out
      .copy(car.position)
      .addScaledVector(flat, z)
      .addScaledVector(right, -x) // +x is the car's left = -right
      .addScaledVector(up, y);

  return {
    shot,
    /** Forget the smoothing (after a jump the camera cuts instead of flying across the map). */
    reset() {
      placed = false;
    },
    step(
      car: CarFrame,
      framing: Framing | null,
      weight: number,
      aspect: number,
      dt: number,
      reducedMotion = false,
      /** Terrain height at (x, z), when the terrain has loaded. */
      groundAt?: (x: number, z: number) => number,
    ): CameraShot {
      flat.set(car.forward.x, 0, car.forward.z);
      if (flat.lengthSq() < 1e-8) flat.set(0, 0, 1);
      flat.normalize();
      right.crossVectors(flat, up); // forward × up = the car's right

      // Chase, scaled for portrait, swung to the outside of the bend.
      const scale = portraitScale(aspect);
      const swing = Math.max(-MAX_SWING, Math.min(MAX_SWING, car.curvature * SWING_PER_CURVATURE));
      const [cx, cy, cz] = CHASE.offset;
      toWorld(car, [cx - swing, cy * scale, cz * scale], target); // left bend (+) -> swing right
      toWorld(car, CHASE.lookAt, look);

      // Blend toward the stop's framing by its weight.
      const w = framing ? smoothstep(weight) : 0;
      if (framing && w > 0) {
        const tx = target.x,
          ty = target.y,
          tz = target.z;
        const lx = look.x,
          ly = look.y,
          lz = look.z;
        toWorld(car, framing.offset, target);
        toWorld(car, framing.lookAt, look);
        target.set(tx + (target.x - tx) * w, ty + (target.y - ty) * w, tz + (target.z - tz) * w);
        look.set(lx + (look.x - lx) * w, ly + (look.y - ly) * w, lz + (look.z - lz) * w);
      }
      const floor = (x: number, z: number) =>
        Math.max(
          car.position.y + MIN_HEIGHT_ABOVE_CAR,
          groundAt ? groundAt(x, z) + GROUND_CLEARANCE : -Infinity,
        );
      target.y = Math.max(target.y, floor(target.x, target.z));

      const goals = [target.x, target.y, target.z, look.x, look.y, look.z];
      const smooth = reducedMotion ? 0 : SMOOTH_TIME;
      springs.forEach((s, i) => {
        if (!placed) {
          s.value = goals[i]!;
          s.velocity = 0;
          s.target = goals[i]!;
        } else stepSpring(s, goals[i]!, smooth, dt);
      });
      placed = true;
      leash(springs, 0, goals);
      leash(springs, 3, goals);
      shot.position.set(springs[0]!.value, springs[1]!.value, springs[2]!.value);
      // Smoothing can lag below the car on a steep climb: hold the floor after smoothing too.
      shot.position.y = Math.max(shot.position.y, floor(shot.position.x, shot.position.z));
      shot.lookAt.set(springs[3]!.value, springs[4]!.value, springs[5]!.value);
      shot.fov = fovForAspect(aspect);
      return shot;
    },
  };
}
