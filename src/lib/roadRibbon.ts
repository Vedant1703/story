// The road as a mesh (SRS 4.2, T2.3): a flat ribbon along the route with Y-up frames, so it never
// twists or flips through hairpins (no Frenet frames), plus skirts down its edges so it reads as
// a solid road, and the parapet blocks on the outside of hairpins. Pure: plain typed arrays that
// the Road component hands to three.js, and that tests can check.
//
// UVs are in metres: u across the road (0 at the centre line, + to the driver's left), v along it
// (arc length). The line shader draws edge lines and the dashed centre line from them, so the
// dashes run continuously through every bend.
import { Vector3 } from "three";
import type { Route } from "./route";

export const ASPHALT_WIDTH = 7; // m (SRS 4.2)
export const SHOULDER_WIDTH = 1.5; // m each side
export const ROAD_HALF_WIDTH = ASPHALT_WIDTH / 2 + SHOULDER_WIDTH; // 5 m
/** How far the edge skirts reach down, so the ribbon looks like a solid road from the side. */
export const SKIRT_DEPTH = 1.5;

export interface RoadSamples {
  count: number;
  /** Centre line points, xyz interleaved. */
  points: Float64Array;
  /** Unit horizontal "left" vectors (y = 0), xyz interleaved. */
  lefts: Float64Array;
  /** Arc length at each sample, m. */
  distances: Float64Array;
  /** Signed curvature, 1/m (positive bends left). */
  curvatures: Float64Array;
}

/** Samples the route every ~`spacing` metres with stable Y-up frames. */
export function sampleRoad(route: Route, spacing = 2): RoadSamples {
  const count = Math.max(2, Math.ceil(route.length / spacing) + 1);
  const points = new Float64Array(count * 3);
  const lefts = new Float64Array(count * 3);
  const distances = new Float64Array(count);
  const curvatures = new Float64Array(count);
  const p = new Vector3();
  const tangent = new Vector3();
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    route.pointAt(t, p);
    route.tangentAt(t, tangent);
    // Horizontal left vector: up × tangent, flattened. The road never runs straight up, so
    // this is always well defined and never flips.
    let lx = tangent.z;
    let lz = -tangent.x;
    const len = Math.hypot(lx, lz) || 1;
    lx /= len;
    lz /= len;
    points.set([p.x, p.y, p.z], i * 3);
    lefts.set([lx, 0, lz], i * 3);
    distances[i] = t * route.length;
  }
  // Curvature from the heading change between neighbours (central differences).
  for (let i = 0; i < count; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(count - 1, i + 1);
    // Left vectors rotate with the heading: sin(turn) = cross(left_a, left_b).y, left positive.
    const turn = lefts[a * 3 + 2]! * lefts[b * 3]! - lefts[a * 3]! * lefts[b * 3 + 2]!;
    const ds = distances[b]! - distances[a]!;
    curvatures[i] = ds > 0 ? Math.asin(Math.max(-1, Math.min(1, turn))) / ds : 0;
  }
  return { count, points, lefts, distances, curvatures };
}

export interface RoadMesh {
  positions: Float32Array;
  normals: Float32Array;
  /** Road UVs in metres: (u across, v along). */
  uvs: Float32Array;
  indices: Uint32Array;
}

/**
 * The ribbon: per sample, the two top edges and the two skirt bottoms (4 vertices for the top
 * strip, 4 more for the skirts so they get their own side-facing normals).
 */
export function buildRoadMesh(s: RoadSamples, halfWidth = ROAD_HALF_WIDTH): RoadMesh {
  const perSample = 6; // top left, top right, skirt L top, skirt L bottom, skirt R top, skirt R bottom
  const positions = new Float32Array(s.count * perSample * 3);
  const normals = new Float32Array(s.count * perSample * 3);
  const uvs = new Float32Array(s.count * perSample * 2);
  for (let i = 0; i < s.count; i++) {
    const [x, y, z] = [s.points[i * 3]!, s.points[i * 3 + 1]!, s.points[i * 3 + 2]!];
    const [lx, lz] = [s.lefts[i * 3]!, s.lefts[i * 3 + 2]!];
    const v = s.distances[i]!;
    const L = [x + lx * halfWidth, y, z + lz * halfWidth];
    const R = [x - lx * halfWidth, y, z - lz * halfWidth];
    const verts = [
      { p: L, n: [0, 1, 0], u: halfWidth },
      { p: R, n: [0, 1, 0], u: -halfWidth },
      { p: L, n: [lx, 0, lz], u: halfWidth },
      { p: [L[0]!, y - SKIRT_DEPTH, L[2]!], n: [lx, 0, lz], u: halfWidth + SKIRT_DEPTH },
      { p: R, n: [-lx, 0, -lz], u: -halfWidth },
      { p: [R[0]!, y - SKIRT_DEPTH, R[2]!], n: [-lx, 0, -lz], u: -halfWidth - SKIRT_DEPTH },
    ];
    verts.forEach((vert, k) => {
      const o = i * perSample + k;
      positions.set(vert.p, o * 3);
      normals.set(vert.n, o * 3);
      uvs.set([vert.u, v], o * 2);
    });
  }
  const quads = (s.count - 1) * 3;
  const indices = new Uint32Array(quads * 6);
  let n = 0;
  const quad = (a: number, b: number, c: number, d: number) => {
    // a-b on this sample, c-d on the next; counter-clockwise seen from the normal side.
    indices.set([a, c, b, b, c, d], n);
    n += 6;
  };
  for (let i = 0; i < s.count - 1; i++) {
    const o = i * perSample;
    const q = o + perSample;
    quad(o + 1, o, q + 1, q); // top: right edge, left edge (faces up)
    quad(o + 2, o + 3, q + 2, q + 3); // left skirt (faces left)
    quad(o + 5, o + 4, q + 5, q + 4); // right skirt (faces right)
  }
  return { positions, normals, uvs, indices };
}

export interface ParapetBlock {
  x: number;
  y: number;
  z: number;
  /** Rotation about +y so the block's length runs along the road. */
  yaw: number;
}

/**
 * Parapet blocks along the outside of every hairpin (where |curvature| > `minCurvature`), one
 * every `spacing` metres, just beyond the shoulder. The outside of the bend is where the road
 * drops away towards the valley.
 */
export function parapetBlocks(
  s: RoadSamples,
  { minCurvature = 1 / 45, spacing = 1.8, inset = ROAD_HALF_WIDTH + 0.4 } = {},
): ParapetBlock[] {
  const blocks: ParapetBlock[] = [];
  let lastV = -Infinity;
  for (let i = 0; i < s.count; i++) {
    const k = s.curvatures[i]!;
    if (Math.abs(k) < minCurvature) continue;
    const v = s.distances[i]!;
    if (v - lastV < spacing) continue;
    lastV = v;
    const side = k > 0 ? -1 : 1; // bending left -> wall on the right (outside), and vice versa
    const lx = s.lefts[i * 3]!;
    const lz = s.lefts[i * 3 + 2]!;
    blocks.push({
      x: s.points[i * 3]! + lx * inset * side,
      y: s.points[i * 3 + 1]!,
      z: s.points[i * 3 + 2]! + lz * inset * side,
      // Box length on its local x; rotating about +y by yaw maps x to (cos, 0, -sin) = tangent.
      yaw: Math.atan2(-lx, -lz),
    });
  }
  return blocks;
}

/** Number of separate parapet runs (consecutive blocks closer than `gap` metres apart). */
export function parapetRuns(blocks: readonly ParapetBlock[], gap = 6): number {
  let runs = 0;
  for (let i = 0; i < blocks.length; i++) {
    const prev = blocks[i - 1];
    const b = blocks[i]!;
    if (!prev || Math.hypot(b.x - prev.x, b.y - prev.y, b.z - prev.z) > gap) runs++;
  }
  return runs;
}
