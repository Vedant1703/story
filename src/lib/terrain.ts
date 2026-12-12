// Terrain (SRS 4.3, T2.2): a heightfield over the 1,200 x 1,200 m world, generated at build time by
// scripts/gen-terrain.ts and carved to the road. Pure, so the carving can be tested.
//
// Shape: the mountainside follows the road (a smooth, Gaussian-weighted average of nearby road
// heights, so the slope between switchback legs is right), falls away into the valley beyond the
// first leg (+z), rises to a peak behind the summit (-z), and gets rougher (fbm + ridges) away
// from the road. Carving: within FLAT of the road the ground sits CARVE_DEPTH below the road
// surface (hidden by the road's skirts: no z-fighting); from FLAT to BLEND it eases back to the
// natural height (embankments).
import { Vector3 } from "three";
import { createSimplex2, fbm, ridge } from "./noise.ts"; // .ts: also run by Node (gen:terrain)
import type { Route } from "./route";

export const WORLD_HALF = 600; // m: the world spans -600..600 in x and z (SRS 4.1)
export const FLAT = 6; // m from the centre line: flattened (SRS 4.3)
export const BLEND = 25; // m: embankments blend back to natural terrain by here
export const CARVE_DEPTH = 0.15; // m below the road surface, inside the 1.5 m road skirts
export const HEIGHT_RANGE = { min: -80, max: 700 } as const; // for 16-bit quantisation

export interface Heightfield {
  /** Samples per side (the grid is size x size, covering -WORLD_HALF..WORLD_HALF). */
  size: number;
  heights: Float32Array;
}

interface RoadPoint {
  x: number;
  y: number;
  z: number;
}

/** Road centre-line points every `spacing` metres. */
export function roadPoints(route: Route, spacing: number): RoadPoint[] {
  const n = Math.max(2, Math.ceil(route.length / spacing) + 1);
  const v = new Vector3();
  return Array.from({ length: n }, (_, i) => {
    route.pointAt(i / (n - 1), v);
    return { x: v.x, y: v.y, z: v.z };
  });
}

/** A spatial hash of road segments for fast "nearest point on the road" queries. */
export function createRoadIndex(points: readonly RoadPoint[], cell = 25) {
  const buckets = new Map<string, number[]>();
  const key = (cx: number, cz: number) => `${cx},${cz}`;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const minX = Math.floor(Math.min(a.x, b.x) / cell);
    const maxX = Math.floor(Math.max(a.x, b.x) / cell);
    const minZ = Math.floor(Math.min(a.z, b.z) / cell);
    const maxZ = Math.floor(Math.max(a.z, b.z) / cell);
    for (let cx = minX; cx <= maxX; cx++) {
      for (let cz = minZ; cz <= maxZ; cz++) {
        const k = key(cx, cz);
        const list = buckets.get(k);
        if (list) list.push(i);
        else buckets.set(k, [i]);
      }
    }
  }
  const result = { distance: Infinity, y: 0 };
  return {
    /** The road polyline the index was built from. */
    points,
    /** Horizontal distance to the road within `radius` (else Infinity), and the road height there. */
    nearest(x: number, z: number, radius = BLEND): { distance: number; y: number } {
      result.distance = Infinity;
      result.y = 0;
      const r = Math.ceil(radius / cell);
      const cx0 = Math.floor(x / cell);
      const cz0 = Math.floor(z / cell);
      const seen = new Set<number>();
      for (let cx = cx0 - r; cx <= cx0 + r; cx++) {
        for (let cz = cz0 - r; cz <= cz0 + r; cz++) {
          for (const i of buckets.get(key(cx, cz)) ?? []) {
            if (seen.has(i)) continue;
            seen.add(i);
            const a = points[i]!;
            const b = points[i + 1]!;
            const dx = b.x - a.x;
            const dz = b.z - a.z;
            const len2 = dx * dx + dz * dz || 1;
            const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len2));
            const px = a.x + dx * u;
            const pz = a.z + dz * u;
            const d = Math.hypot(x - px, z - pz);
            if (d < result.distance) {
              result.distance = d;
              result.y = a.y + (b.y - a.y) * u;
            }
          }
        }
      }
      return result;
    },
  };
}

export interface TerrainOptions {
  route: Route;
  size: number;
  seed?: number;
}

const smoothstep = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** Generates the carved heightfield. Deterministic for a given route, size and seed. */
export function generateHeightfield({ route, size, seed = 1703 }: TerrainOptions): Heightfield {
  const fine = roadPoints(route, 2);
  const index = createRoadIndex(fine);
  const coarse = roadPoints(route, 10);
  const coarseIndex = new Map<string, RoadPoint[]>();
  const CELL = 60;
  for (const p of coarse) {
    const k = `${Math.floor(p.x / CELL)},${Math.floor(p.z / CELL)}`;
    (coarseIndex.get(k) ?? coarseIndex.set(k, []).get(k)!).push(p);
  }
  const zFirstLeg = Math.max(...coarse.map((p) => p.z));
  const zSummit = Math.min(...coarse.map((p) => p.z));
  const yStart = coarse[0]!.y;
  const ySummit = Math.max(...coarse.map((p) => p.y));
  const noise = createSimplex2(seed);
  const sigma = 45;

  /** The mountainside implied by the road: Gaussian-weighted road heights within 3 sigma. */
  const roadSurface = (x: number, z: number): number | null => {
    let sum = 0;
    let weight = 0;
    const cx0 = Math.floor(x / CELL);
    const cz0 = Math.floor(z / CELL);
    for (let cx = cx0 - 3; cx <= cx0 + 3; cx++) {
      for (let cz = cz0 - 3; cz <= cz0 + 3; cz++) {
        for (const p of coarseIndex.get(`${cx},${cz}`) ?? []) {
          const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
          if (d2 > 9 * sigma * sigma) continue;
          const w = Math.exp(-d2 / (2 * sigma * sigma));
          sum += w * p.y;
          weight += w;
        }
      }
    }
    return weight > 1e-6 ? sum / weight : null;
  };

  /** The broad mountain: rises from the valley (+z) to a peak behind the summit (-z). */
  const mountain = (x: number, z: number): number => {
    const span = zFirstLeg - zSummit;
    // 0 on the first leg, 1 at the summit; held flat beyond them (the valley and peak terms
    // below shape those parts, instead of the face's slope running on for ever).
    const up = Math.min(1, Math.max(0, (zFirstLeg - z) / span));
    let h = yStart + up * (ySummit - yStart);
    if (z > zFirstLeg) h -= smoothstep(0, 120, z - zFirstLeg) * 45; // valley floor
    if (z < zSummit) h += smoothstep(0, 220, zSummit - z) * 150; // the peak behind
    h -= smoothstep(330, 560, Math.abs(x)) * 40; // the face rounds off beyond the hairpins
    return h;
  };

  const heights = new Float32Array(size * size);
  for (let j = 0; j < size; j++) {
    const z = -WORLD_HALF + (2 * WORLD_HALF * j) / (size - 1);
    for (let i = 0; i < size; i++) {
      const x = -WORLD_HALF + (2 * WORLD_HALF * i) / (size - 1);
      const near = index.nearest(x, z, 200);
      const base = mountain(x, z);
      const surface = roadSurface(x, z);
      // Near the road the road decides; far away the broad mountain does.
      const follow = surface === null ? 0 : 1 - smoothstep(60, 180, near.distance);
      let natural = base + (surface === null ? 0 : (surface - base) * follow);
      // Roughness grows away from the road: gentle near it, rocky ridges far off.
      const rough = Math.min(1, near.distance / 220);
      natural += fbm(noise, x / 180, z / 180) * (3 + 22 * rough);
      natural += ridge(noise, x / 260 + 11, z / 260 - 7) * 55 * rough * rough;
      // Carve: flat under the road, easing back to natural by BLEND.
      let h = natural;
      if (near.distance < BLEND) {
        const carved = near.y - CARVE_DEPTH;
        h = carved + (natural - carved) * smoothstep(FLAT, BLEND, near.distance);
      }
      heights[j * size + i] = Math.min(HEIGHT_RANGE.max, Math.max(HEIGHT_RANGE.min, h));
    }
  }
  return { size, heights };
}

/** Height at world (x, z) by bilinear interpolation of the grid (clamped at the edges). */
export function sampleHeight(field: Heightfield, x: number, z: number): number {
  const { size, heights } = field;
  const fx = ((x + WORLD_HALF) / (2 * WORLD_HALF)) * (size - 1);
  const fz = ((z + WORLD_HALF) / (2 * WORLD_HALF)) * (size - 1);
  const i = Math.max(0, Math.min(size - 2, Math.floor(fx)));
  const j = Math.max(0, Math.min(size - 2, Math.floor(fz)));
  const u = Math.max(0, Math.min(1, fx - i));
  const v = Math.max(0, Math.min(1, fz - j));
  const h = (a: number, b: number) => heights[b * size + a]!;
  return (
    h(i, j) * (1 - u) * (1 - v) +
    h(i + 1, j) * u * (1 - v) +
    h(i, j + 1) * (1 - u) * v +
    h(i + 1, j + 1) * u * v
  );
}

/**
 * The heights of a mesh with `segments` x `segments` cells over the world (what a tier draws),
 * resampled from the field. Row-major, (segments + 1)² values, rows along +z.
 */
export function meshHeights(field: Heightfield, segments: number): Float32Array {
  const n = segments + 1;
  const out = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    const z = -WORLD_HALF + (2 * WORLD_HALF * j) / segments;
    for (let i = 0; i < n; i++) {
      out[j * n + i] = sampleHeight(field, -WORLD_HALF + (2 * WORLD_HALF * i) / segments, z);
    }
  }
  return out;
}

/** Height of a mesh (from meshHeights) at (x, z), interpolated over its triangles as the GPU does. */
export function meshHeightAt(
  heights: Float32Array,
  segments: number,
  x: number,
  z: number,
): number {
  const n = segments + 1;
  const fx = ((x + WORLD_HALF) / (2 * WORLD_HALF)) * segments;
  const fz = ((z + WORLD_HALF) / (2 * WORLD_HALF)) * segments;
  const i = Math.max(0, Math.min(segments - 1, Math.floor(fx)));
  const j = Math.max(0, Math.min(segments - 1, Math.floor(fz)));
  const u = fx - i;
  const v = fz - j;
  const h = (a: number, b: number) => heights[b * n + a]!;
  // Two triangles per cell, split along the (i, j+1)-(i+1, j) diagonal (three's PlaneGeometry).
  if (u + v <= 1) return h(i, j) + (h(i + 1, j) - h(i, j)) * u + (h(i, j + 1) - h(i, j)) * v;
  return (
    h(i + 1, j + 1) +
    (h(i, j + 1) - h(i + 1, j + 1)) * (1 - u) +
    (h(i + 1, j) - h(i + 1, j + 1)) * (1 - v)
  );
}

/** 16-bit quantisation over HEIGHT_RANGE (1.2 cm steps) for the shipped heightmap. */
export function encodeHeights(heights: Float32Array): Uint16Array {
  const { min, max } = HEIGHT_RANGE;
  return Uint16Array.from(heights, (h) => Math.round(((h - min) / (max - min)) * 65535));
}

export function decodeHeights(data: Uint16Array): Float32Array {
  const { min, max } = HEIGHT_RANGE;
  return Float32Array.from(data, (q) => min + (q / 65535) * (max - min));
}

/** FNV-1a hash of the route control points, stored with the heightmap to detect a stale one. */
export function routeHash(points: readonly (readonly number[])[]): string {
  let h = 0x811c9dc5;
  for (const ch of JSON.stringify(points)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/**
 * Flattens a tier's mesh under the road (in place): every vertex within the road's half-width
 * plus 1.5 cells of the centre line sits below the nearest road point. Any triangle touching the
 * road then has all its corners on that band, so the terrain neither pokes through the road nor
 * leaves a gap under its skirts, however coarse the mesh (T2.2). Coarser meshes carve a little
 * deeper (5 cm per metre of cell): around tight hairpins one cell spans road points at different
 * heights. The road's 1.5 m skirts hide the difference.
 */
export function flattenUnderRoad(
  heights: Float32Array,
  segments: number,
  index: ReturnType<typeof createRoadIndex>,
  roadHalfWidth: number,
): Float32Array {
  const n = segments + 1;
  const cell = (2 * WORLD_HALF) / segments;
  const band = roadHalfWidth + cell * 1.5;
  const depth = CARVE_DEPTH + cell * 0.05;
  // Stamp each road segment onto the vertices near it, keeping the nearest segment per vertex.
  // Same result as asking the index for every vertex, but it touches only the band around the
  // road: ~15x faster at 512 segments, which matters because it runs on the page's main thread.
  const { points } = index;
  const best = new Float32Array(n * n).fill(Infinity);
  const roadY = new Float32Array(n * n);
  const toGrid = (v: number) => (v + WORLD_HALF) / cell;
  for (let s = 0; s < points.length - 1; s++) {
    const a = points[s]!;
    const b = points[s + 1]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len2 = dx * dx + dz * dz || 1;
    const i0 = Math.max(0, Math.ceil(toGrid(Math.min(a.x, b.x) - band)));
    const i1 = Math.min(n - 1, Math.floor(toGrid(Math.max(a.x, b.x) + band)));
    const j0 = Math.max(0, Math.ceil(toGrid(Math.min(a.z, b.z) - band)));
    const j1 = Math.min(n - 1, Math.floor(toGrid(Math.max(a.z, b.z) + band)));
    for (let j = j0; j <= j1; j++) {
      const z = -WORLD_HALF + j * cell;
      for (let i = i0; i <= i1; i++) {
        const x = -WORLD_HALF + i * cell;
        const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len2));
        const d = Math.hypot(x - (a.x + dx * u), z - (a.z + dz * u));
        const k = j * n + i;
        if (d <= band && d < best[k]!) {
          best[k] = d;
          roadY[k] = a.y + (b.y - a.y) * u;
        }
      }
    }
  }
  for (let k = 0; k < n * n; k++) if (best[k]! <= band) heights[k] = roadY[k]! - depth;
  return heights;
}
