// Scroll progress p (0..1) -> where the car should be on the road, t (0..1). FR-D1/D2/D3.
//
// The scroll is laid out as  [park 0][drive 0->1][park 1] ... [drive n-2 -> n-1][park n-1]:
// - each stop parks the car for exactly its `dwell` share of the scroll (t is constant there);
// - the rest of the scroll is shared between the drives in proportion to road distance, so the
//   average speed is the same on every stretch;
// - within a drive the car eases out of one stop and into the next (`ease` 0 = constant speed,
//   1 = smoothstep, which arrives and leaves with zero speed).
// Pure and allocation-free per call: safe to run every frame. Scrolling up runs it backwards.

export interface MapStop {
  t: number;
  dwell: number;
}

export interface DriveMapOptions {
  /** 0 = constant speed between stops, 1 = full ease-in/out (default). */
  ease?: number;
  /** Share of scroll over which a stop's weight fades from 1 to 0 outside its park zone. */
  fade?: number;
}

export interface StopHit {
  index: number;
  /** 1 while parked, fading to 0 over `fade` of scroll either side. */
  weight: number;
}

export interface DriveMap {
  /** Share of scroll over which a stop's weight fades (the option, capped so fades never overlap). */
  readonly fade: number;
  /** Target road position for scroll progress p (clamped to 0..1). */
  tAt(p: number): number;
  /** The stop whose zone p is in or near, or null between stops. */
  stopAt(p: number): StopHit | null;
  /** Scroll progress at the middle of stop i's park zone. */
  pForStop(i: number): number;
  /** Park zone of stop i as [start, end] in scroll progress. */
  parkZone(i: number): readonly [number, number];
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function createDriveMap(stops: readonly MapStop[], options: DriveMapOptions = {}): DriveMap {
  const n = stops.length;
  if (n < 2) throw new Error(`the drive needs at least 2 stops, got ${n}`);
  stops.forEach((s, i) => {
    if (!(s.dwell >= 0)) throw new Error(`stop ${i}: dwell must be >= 0, got ${s.dwell}`);
    const prev = stops[i - 1];
    if (prev && !(s.t > prev.t)) throw new Error(`stop ${i}: t must increase along the road`);
  });
  const totalDwell = stops.reduce((sum, s) => sum + s.dwell, 0);
  if (!(totalDwell < 1)) {
    throw new Error(
      `stop dwell shares add up to ${totalDwell}; they must leave scroll for driving (< 1)`,
    );
  }
  const ease = clamp01(options.ease ?? 1);

  // Park zones [a_i, b_i] and drive lengths in p.
  const road = stops[n - 1]!.t - stops[0]!.t;
  const driveShare = 1 - totalDwell;
  const a = new Float64Array(n);
  const b = new Float64Array(n);
  let cursor = 0;
  for (let i = 0; i < n; i++) {
    a[i] = cursor;
    cursor += stops[i]!.dwell;
    b[i] = cursor;
    if (i < n - 1) cursor += (driveShare * (stops[i + 1]!.t - stops[i]!.t)) / road;
  }
  b[n - 1] = 1; // absorb floating-point drift so the last stop parks until the very end

  let minGap = Infinity;
  for (let i = 0; i < n - 1; i++) minGap = Math.min(minGap, a[i + 1]! - b[i]!);
  // Fades of neighbouring stops must not overlap.
  const fade = Math.min(options.fade ?? 0.02, minGap / 2);

  const shape = (u: number) => (1 - ease) * u + ease * u * u * (3 - 2 * u);

  return {
    fade,
    tAt(pIn) {
      const p = clamp01(pIn);
      for (let i = 0; i < n; i++) {
        if (p <= b[i]!) {
          if (p >= a[i]!) return stops[i]!.t; // parked
          // Driving from stop i-1 (i >= 1 here, since a[0] = 0).
          const from = stops[i - 1]!;
          const u = (p - b[i - 1]!) / (a[i]! - b[i - 1]!);
          return from.t + (stops[i]!.t - from.t) * shape(u);
        }
      }
      return stops[n - 1]!.t;
    },
    stopAt(pIn) {
      const p = clamp01(pIn);
      for (let i = 0; i < n; i++) {
        const dist = p < a[i]! ? a[i]! - p : p > b[i]! ? p - b[i]! : 0;
        if (dist === 0) return { index: i, weight: 1 };
        if (fade > 0 && dist < fade) return { index: i, weight: 1 - dist / fade };
      }
      return null;
    },
    pForStop(i) {
      if (!Number.isInteger(i) || i < 0 || i >= n) throw new RangeError(`no stop ${i}`);
      return (a[i]! + b[i]!) / 2;
    },
    parkZone(i) {
      if (!Number.isInteger(i) || i < 0 || i >= n) throw new RangeError(`no stop ${i}`);
      return [a[i]!, b[i]!] as const;
    },
  };
}
