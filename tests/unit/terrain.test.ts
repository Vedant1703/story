import { readFileSync } from "node:fs";
import { route as routeContent } from "#content";
import { describe, expect, it } from "vitest";
import { createSimplex2, fbm } from "@/src/lib/noise";
import { createRoute } from "@/src/lib/route";
import { ROAD_HALF_WIDTH, SKIRT_DEPTH, sampleRoad } from "@/src/lib/roadRibbon";
import {
  CARVE_DEPTH,
  createRoadIndex,
  decodeHeights,
  flattenUnderRoad,
  encodeHeights,
  meshHeightAt,
  meshHeights,
  roadPoints,
  routeHash,
  type Heightfield,
  WORLD_HALF,
} from "@/src/lib/terrain";
import { TIER_SETTINGS } from "@/src/lib/tier";

const meta = JSON.parse(readFileSync("public/terrain/terrain.json", "utf8")) as {
  size: number;
  routeHash: string;
};
const raw = readFileSync("public/terrain/heightmap.bin");
const field: Heightfield = {
  size: meta.size,
  heights: decodeHeights(new Uint16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2)),
};
const points = routeContent.points.map((p) => p.at);
const road = createRoute(points);

describe("noise", () => {
  it("is deterministic per seed and stays in range", () => {
    const a = createSimplex2(1);
    const b = createSimplex2(1);
    const c = createSimplex2(2);
    expect(a(3.3, 7.1)).toBe(b(3.3, 7.1));
    expect(a(3.3, 7.1)).not.toBe(c(3.3, 7.1));
    for (let i = 0; i < 2000; i++) {
      const v = fbm(a, i * 0.37, i * 0.11);
      expect(Math.abs(v)).toBeLessThanOrEqual(1);
    }
  });
});

describe("road index", () => {
  it("finds the distance to and height of the nearest point on the road", () => {
    const idx = createRoadIndex([
      { x: 0, y: 0, z: 0 },
      { x: 100, y: 10, z: 0 },
    ]);
    const hit = idx.nearest(50, 7);
    expect(hit.distance).toBeCloseTo(7, 9);
    expect(hit.y).toBeCloseTo(5, 9);
    expect(idx.nearest(50, 300).distance).toBe(Infinity);
  });
});

describe("the shipped heightmap", () => {
  it("is up to date with content/route.yaml (else run `pnpm gen:terrain`)", () => {
    expect(meta.routeHash).toBe(routeHash(points));
    expect(field.heights.length).toBe(meta.size * meta.size);
  });

  it("stays under NFR-P3's 500 kB per request", () => {
    expect(raw.byteLength).toBeLessThan(500 * 1024);
  });

  it("round-trips through 16-bit quantisation to within 1.2 cm", () => {
    const h = Float32Array.from([-80, 0, 123.456, 699.99]);
    decodeHeights(encodeHeights(h)).forEach((v, i) =>
      expect(Math.abs(v - h[i]!)).toBeLessThan(0.012),
    );
  });

  it("is carved close to the road along its centre line (the mesh flattening does the rest)", () => {
    for (const p of roadPoints(road, 7)) {
      const h = meshHeightAt(field.heights, meta.size - 1, p.x, p.z);
      expect(Math.abs(h - (p.y - CARVE_DEPTH))).toBeLessThan(0.5);
    }
  });
});

describe("flattenUnderRoad", () => {
  it("carves exactly the vertices whose nearest road point is within the band", () => {
    // The fast per-segment stamping must match asking the road index at every vertex.
    const segments = 128;
    const n = segments + 1;
    const cell = (2 * WORLD_HALF) / segments;
    const band = ROAD_HALF_WIDTH + cell * 1.5;
    const depth = CARVE_DEPTH + cell * 0.05;
    const index = createRoadIndex(roadPoints(road, 2));
    const before = meshHeights(field, segments);
    const after = flattenUnderRoad(before.slice(), segments, index, ROAD_HALF_WIDTH);
    let carved = 0;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const hit = index.nearest(-WORLD_HALF + i * cell, -WORLD_HALF + j * cell, band);
        const k = j * n + i;
        const expected = hit.distance <= band ? hit.y - depth : before[k]!;
        if (hit.distance <= band) carved++;
        expect(after[k]).toBeCloseTo(expected, 4);
      }
    }
    expect(carved).toBeGreaterThan(1000);
  });
});

// T2.2 "Done when": the road sits flush on the terrain everywhere, with no z-fighting, at every
// tier's mesh resolution. Across the road the terrain must stay below the road surface (no
// poking through, no z-fighting) but above the bottom of the road's skirts (no visible gap).
describe.each(Object.entries(TIER_SETTINGS))("road on terrain at %s", (_, settings) => {
  const segments = Math.min(settings.terrainSegments, meta.size - 1);
  const mesh = flattenUnderRoad(
    meshHeights(field, segments),
    segments,
    createRoadIndex(roadPoints(road, 2)),
    ROAD_HALF_WIDTH,
  );
  const s = sampleRoad(road, 2);

  it("never pokes through the road surface", () => {
    let worst = -Infinity;
    for (let i = 0; i < s.count; i++) {
      const [x, y, z] = [s.points[i * 3]!, s.points[i * 3 + 1]!, s.points[i * 3 + 2]!];
      for (let u = -ROAD_HALF_WIDTH; u <= ROAD_HALF_WIDTH; u += 0.5) {
        const h = meshHeightAt(
          mesh,
          segments,
          x + s.lefts[i * 3]! * u,
          z + s.lefts[i * 3 + 2]! * u,
        );
        worst = Math.max(worst, h - y);
      }
    }
    expect(worst).toBeLessThan(-0.03);
  });

  it("leaves no gap under the road's edges", () => {
    let worst = Infinity;
    for (let i = 0; i < s.count; i++) {
      const [x, y, z] = [s.points[i * 3]!, s.points[i * 3 + 1]!, s.points[i * 3 + 2]!];
      for (const u of [-ROAD_HALF_WIDTH, ROAD_HALF_WIDTH]) {
        const h = meshHeightAt(
          mesh,
          segments,
          x + s.lefts[i * 3]! * u,
          z + s.lefts[i * 3 + 2]! * u,
        );
        worst = Math.min(worst, h - (y - SKIRT_DEPTH));
      }
    }
    expect(worst).toBeGreaterThan(0);
  });
});
