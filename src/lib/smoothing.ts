// Frame-rate independent smoothing (FR-D1, SRS 4.6, motion rule 1: "the car never teleports").
//
// Both functions use the exact closed-form solution for a frame of length dt instead of a
// numerical (Euler) step, so splitting time into more, shorter frames gives the same result:
// 120 fps, 60 fps, 30 fps and uneven frames all trace one curve. A long frame (e.g. a tab
// coming back after seconds in the background) settles cleanly instead of overshooting.
// No allocations: safe to call every frame inside useFrame / gsap.ticker.

export interface Spring {
  value: number;
  velocity: number;
  /** The target passed on the previous step; set by stepSpring. Leave unset for a new spring. */
  target?: number;
}

/** Below this distance and speed a spring snaps exactly onto its target ("parked"). */
export const SETTLE_EPSILON = 1e-6;

/**
 * Advances a critically damped spring towards `target` by `dt` seconds, updating `s` in place.
 *
 * `smoothTime` (seconds) sets the stiffness, ω = 2 / smoothTime: from rest, the spring covers
 * about 59% of the gap after smoothTime and about 91% after 2 × smoothTime, with no overshoot.
 * `smoothTime <= 0` snaps straight to the target. Non-finite or non-positive dt, or a
 * non-finite target, leave the spring unchanged.
 *
 * Moving targets: the target is assumed to move in a straight line from the previous step's
 * target (`s.target`) to this one over the frame. Without this, a 30 fps frame sees a target
 * up to 33 ms out of date and lags ~1% more than at 120 fps on a fast scroll.
 */
export function stepSpring(s: Spring, target: number, smoothTime: number, dt: number): Spring {
  if (!(dt > 0) || !Number.isFinite(dt) || !Number.isFinite(target)) return s;
  if (!(smoothTime > 0)) {
    s.value = target;
    s.velocity = 0;
    s.target = target;
    return s;
  }

  // During the frame the target moves as c(τ) = c0 + r·τ. The offset y = x − c then obeys
  // y'' + 2ωy' + ω²y = −2ωr, whose particular solution is −2r/ω; the rest, z = y + 2r/ω,
  // decays exactly: z(dt) = (z0 + k·dt)·e^(−ω·dt), z'(dt) = (z0' − ω·k·dt)·e^(−ω·dt),
  // with k = z0' + ω·z0. With r = 0 this is the plain critically damped spring.
  const omega = 2 / smoothTime;
  const from = s.target !== undefined && Number.isFinite(s.target) ? s.target : target;
  const r = (target - from) / dt;
  const lag = (2 * r) / omega;
  const z0 = s.value - from + lag;
  const dz0 = s.velocity - r;
  const k = dz0 + omega * z0;
  const decay = Math.exp(-omega * dt);
  const y = (z0 + k * dt) * decay - lag;
  const v = (dz0 - omega * k * dt) * decay + r;

  s.target = target;
  if (Math.abs(y) < SETTLE_EPSILON && Math.abs(v) < SETTLE_EPSILON) {
    s.value = target;
    s.velocity = 0;
  } else {
    s.value = target + y;
    s.velocity = v;
  }
  return s;
}

/**
 * Exponential ease of `current` towards `target` over `dt` seconds (no velocity, no overshoot).
 * `smoothTime` is the time constant: each smoothTime closes about 63% of the remaining gap.
 * For HUD needles, colour blends and other values that need no inertia.
 */
export function damp(current: number, target: number, smoothTime: number, dt: number): number {
  if (!(dt > 0) || !Number.isFinite(dt) || !Number.isFinite(target)) return current;
  if (!(smoothTime > 0)) return target;
  return target + (current - target) * Math.exp(-dt / smoothTime);
}
