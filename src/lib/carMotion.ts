// How the car moves on the road (SRS 4.5, T2.9): where it sits, which way it faces, and the
// small motions that make it feel driven. Wheels turn by distance travelled; the body rolls
// outward with lateral acceleration (max 4°) and pitches with acceleration; a light suspension
// bob never stops. Everything is damped, so it stays calm at any scroll speed, and `step`
// writes into one reused pose (no allocations per frame).
import { Vector3 } from "three";
import type { Route } from "./route";
import { damp } from "./smoothing";

export const WHEEL_RADIUS = 0.34; // m
export const MAX_ROLL = (4 * Math.PI) / 180; // SRS 4.5
export const MAX_PITCH = (2.5 * Math.PI) / 180;
/** Roll per m/s² of lateral acceleration (≈ 1.5° at 0.3 g). */
const ROLL_PER_ACCEL = (1.5 * Math.PI) / 180 / 3;
/** Pitch per m/s² of longitudinal acceleration. */
const PITCH_PER_ACCEL = (0.8 * Math.PI) / 180 / 3;
/** Smoothing (s) for roll and pitch: a car body settles, it does not snap. */
const BODY_SMOOTH = 0.3;
/** More than this in one frame is a jump (deep link, Home/End), not driving. */
const MAX_FRAME_DISTANCE = 6; // m
/** Distance either side of the car used to measure the bend. */
const CURVE_PROBE = 2; // m

export interface CarPose {
  /** Point on the road centre line. */
  position: Vector3;
  /** Unit driving direction (includes the slope). */
  forward: Vector3;
  /** Body roll in radians: positive leans to the car's right. */
  roll: number;
  /** Body pitch in radians from acceleration: positive lifts the nose. */
  pitch: number;
  /** Suspension bob in metres. */
  bob: number;
  /** Wheel rotation in radians (grows as the car drives forward). */
  wheelAngle: number;
  /** Speed along the road, m/s (signed: negative when reversing down). */
  speed: number;
  /** Signed road curvature at the car, 1/m: positive bends left. */
  curvature: number;
}

export function createCarMotion(route: Route) {
  const pose: CarPose = {
    position: new Vector3(),
    forward: new Vector3(0, 0, 1),
    roll: 0,
    pitch: 0,
    bob: 0,
    wheelAngle: 0,
    speed: 0,
    curvature: 0,
  };
  const back = new Vector3();
  const ahead = new Vector3();
  let lastDistance: number | null = null;
  let lastSpeed = 0;
  let accel = 0;

  return {
    pose,
    /**
     * Advances the motion to road fraction `t`, moving at `velocity` (t per second, from the
     * drive store), `dt` seconds after the previous step; `time` drives the bob.
     */
    step(t: number, velocity: number, dt: number, time: number): CarPose {
      route.pointAt(t, pose.position);
      route.tangentAt(t, pose.forward);

      const distance = t * route.length;
      const speed = Number.isFinite(velocity) ? velocity * route.length : 0;
      const frame = dt > 0 && Number.isFinite(dt) ? dt : 0;

      // Wheels: by distance travelled, ignoring jumps.
      if (lastDistance !== null) {
        const moved = distance - lastDistance;
        if (Math.abs(moved) <= MAX_FRAME_DISTANCE) pose.wheelAngle += moved / WHEEL_RADIUS;
      }
      lastDistance = distance;

      // Signed curvature from the heading change across ±CURVE_PROBE metres (positive = bending
      // left when seen from above with +y up), then lateral acceleration v²·k.
      const h = CURVE_PROBE / route.length;
      route.tangentAt(Math.max(0, t - h), back);
      route.tangentAt(Math.min(1, t + h), ahead);
      const turn = back.z * ahead.x - back.x * ahead.z; // sin of the yaw change (left positive)
      const curvature = Math.asin(Math.max(-1, Math.min(1, turn))) / (2 * CURVE_PROBE);
      pose.curvature = curvature;
      const lateral = speed * speed * curvature;
      // The body leans away from the bend: a left bend rolls it to the right (positive).
      const rollTarget = clamp(lateral * ROLL_PER_ACCEL, MAX_ROLL);

      // Longitudinal acceleration, smoothed, pitches the nose up (accelerating) or down (braking).
      if (frame > 0) {
        accel = damp(accel, (speed - lastSpeed) / frame, 0.15, frame);
        pose.roll = damp(pose.roll, rollTarget, BODY_SMOOTH, frame);
        pose.pitch = damp(
          pose.pitch,
          clamp(accel * PITCH_PER_ACCEL, MAX_PITCH),
          BODY_SMOOTH,
          frame,
        );
      }
      lastSpeed = speed;
      pose.speed = speed;

      // Suspension: two slow sines (cheap "noise"), a little livelier when moving.
      const liveliness = 0.4 + Math.min(Math.abs(speed) / 15, 1) * 0.6;
      pose.bob =
        (Math.sin(time * 2 * Math.PI * 1.3) * 0.012 + Math.sin(time * 2 * Math.PI * 2.9) * 0.006) *
        liveliness;
      return pose;
    },
  };
}

const clamp = (x: number, limit: number) => (x > limit ? limit : x < -limit ? -limit : x);
