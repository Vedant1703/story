// The road as a curve (SRS 4.2). Pure maths on three.js curve classes: no React, no DOM.
//
// `t` everywhere in this project means "fraction of the road's length driven" (0 = start,
// 1 = summit). That is arc-length parameterisation, so equal steps of t are equal distances
// (FR-D1/D2): three.js calls this `u` (getPointAt), as opposed to the raw spline parameter.
import { CatmullRomCurve3, Vector3 } from "three";

export type Vec3 = readonly [number, number, number];

export interface Route {
  /** Total road length in metres. */
  readonly length: number;
  /** Position at road fraction t (clamped to 0..1), written into `out`; no allocation. */
  pointAt(t: number, out: Vector3): Vector3;
  /** Unit tangent (driving direction) at road fraction t, written into `out`; no allocation. */
  tangentAt(t: number, out: Vector3): Vector3;
  /** Road fraction t at which the curve passes control point `index`. */
  tAtPoint(index: number): number;
}

/** Arc-length samples per metre of road; 2 (every 0.5 m) keeps tight hairpins accurate. */
const SAMPLES_PER_METRE = 2;

export function createRoute(points: readonly Vec3[]): Route {
  if (points.length < 4)
    throw new Error(`a route needs at least 4 control points, got ${points.length}`);

  const curve = new CatmullRomCurve3(
    points.map(([x, y, z]) => new Vector3(x, y, z)),
    false,
    "centripetal",
  );

  // three.js maps t -> spline parameter by interpolating a table of cumulative lengths.
  // Its default of 200 samples is too coarse for hairpins; size the table by road length,
  // rounded to a multiple of the segment count so every control point is an exact sample.
  const segments = points.length - 1;
  curve.arcLengthDivisions = 200;
  const rough = curve.getLength();
  curve.arcLengthDivisions = Math.max(
    segments,
    Math.ceil((rough * SAMPLES_PER_METRE) / segments) * segments,
  );
  curve.updateArcLengths();
  const lengths = curve.getLengths();
  const length = lengths[lengths.length - 1]!;
  const samplesPerSegment = curve.arcLengthDivisions / segments;

  const clamp = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

  return {
    length,
    pointAt: (t, out) => curve.getPointAt(clamp(t), out),
    tangentAt: (t, out) => curve.getTangentAt(clamp(t), out),
    tAtPoint(index) {
      if (!Number.isInteger(index) || index < 0 || index > segments) {
        throw new RangeError(`control point index ${index} is outside 0..${segments}`);
      }
      return lengths[index * samplesPerSegment]! / length;
    },
  };
}
