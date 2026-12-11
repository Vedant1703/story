import { route as routeContent } from "#content";
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { createRoute, type Vec3 } from "@/src/lib/route";
import {
  buildRoadMesh,
  parapetBlocks,
  parapetRuns,
  ROAD_HALF_WIDTH,
  sampleRoad,
} from "@/src/lib/roadRibbon";

const real = createRoute(routeContent.points.map((p) => p.at));
const samples = sampleRoad(real);
const mesh = buildRoadMesh(samples);

const left = (i: number) =>
  new Vector3(samples.lefts[i * 3], samples.lefts[i * 3 + 1], samples.lefts[i * 3 + 2]);
const point = (i: number) =>
  new Vector3(samples.points[i * 3], samples.points[i * 3 + 1], samples.points[i * 3 + 2]);

describe("frames on the real road (T2.3 'Done when': no twisted frames)", () => {
  it("are horizontal, unit length and perpendicular to the direction of travel", () => {
    const tangent = new Vector3();
    for (let i = 0; i < samples.count; i++) {
      const l = left(i);
      expect(l.y).toBe(0);
      expect(l.length()).toBeCloseTo(1, 9);
      real.tangentAt(i / (samples.count - 1), tangent);
      tangent.y = 0;
      expect(Math.abs(l.dot(tangent.normalize()))).toBeLessThan(1e-9);
    }
  });

  it("never flip between neighbouring samples, even through hairpins", () => {
    for (let i = 1; i < samples.count; i++) {
      expect(left(i).dot(left(i - 1))).toBeGreaterThan(0.9);
    }
  });

  it("point to the driver's left (heading +z, left is +x)", () => {
    const s = sampleRoad(
      createRoute([
        [0, 0, 0],
        [0, 0, 50],
        [0, 0, 100],
        [0, 0, 150],
      ]),
    );
    expect(s.lefts[0]).toBeCloseTo(1, 9);
    expect(s.lefts[2]).toBeCloseTo(0, 9);
  });
});

describe("the ribbon mesh", () => {
  it("is exactly the road width at every sample", () => {
    for (let i = 0; i < samples.count; i++) {
      const o = i * 6 * 3;
      const L = new Vector3(...mesh.positions.subarray(o, o + 3));
      const R = new Vector3(...mesh.positions.subarray(o + 3, o + 6));
      expect(L.distanceTo(R)).toBeCloseTo(2 * ROAD_HALF_WIDTH, 3);
    }
  });

  it("does not fold on the inside of any hairpin (both edges always move forward)", () => {
    const tangent = new Vector3();
    for (let i = 0; i < samples.count - 1; i++) {
      tangent.copy(point(i + 1)).sub(point(i));
      for (const k of [0, 1]) {
        const a = new Vector3(...mesh.positions.subarray((i * 6 + k) * 3, (i * 6 + k) * 3 + 3));
        const b = new Vector3(
          ...mesh.positions.subarray(((i + 1) * 6 + k) * 3, ((i + 1) * 6 + k) * 3 + 3),
        );
        expect(b.sub(a).dot(tangent)).toBeGreaterThan(0);
      }
    }
  });

  it("runs v continuously along the road (dashes continue through bends)", () => {
    let prev = -1;
    for (let i = 0; i < samples.count; i++) {
      const v = mesh.uvs[i * 6 * 2 + 1]!;
      expect(v).toBeGreaterThan(prev);
      if (i > 0) expect(v - prev).toBeLessThan(2.5);
      prev = v;
    }
    expect(prev).toBeCloseTo(real.length, 3);
  });

  it("faces up on top and outwards on the skirts", () => {
    expect([...mesh.normals.subarray(0, 3)]).toEqual([0, 1, 0]);
    const l = left(0);
    expect(mesh.normals[2 * 3]).toBeCloseTo(l.x, 6); // left skirt faces left
    expect(mesh.normals[4 * 3]).toBeCloseTo(-l.x, 6); // right skirt faces right
  });

  it("winds every top triangle so it faces up", () => {
    const p = (i: number) => new Vector3(...mesh.positions.subarray(i * 3, i * 3 + 3));
    for (let q = 0; q < samples.count - 1; q++) {
      const base = q * 18; // 3 quads x 6 indices per sample step; the first quad is the top
      for (const tri of [0, 3]) {
        const [a, b, c] = [0, 1, 2].map((k) => p(mesh.indices[base + tri + k]!));
        const normal = new Vector3().crossVectors(b!.clone().sub(a!), c!.clone().sub(a!));
        expect(normal.y).toBeGreaterThan(0);
      }
    }
  });

  it("has valid indices", () => {
    const vertices = mesh.positions.length / 3;
    for (const i of mesh.indices) expect(i).toBeLessThan(vertices);
  });
});

describe("parapets", () => {
  const blocks = parapetBlocks(samples);

  it("line the outside of each hairpin: one run per switchback on the real road", () => {
    const hairpins = routeContent.points.filter((p) => /^hairpin-\d+$/.test(p.id)).length;
    expect(parapetRuns(blocks)).toBe(hairpins);
  });

  it("sit on the outside of the bend, beyond the shoulder", () => {
    // Quarter circle bending left (towards +x when heading +z): the outside is the right (-x side
    // of the centre line relative to the bend centre), i.e. farther from the bend centre.
    const r = 30;
    const pts: Vec3[] = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * (Math.PI / 2);
      pts.push([r - r * Math.cos(a), 0, r * Math.sin(a)]);
    }
    const s = sampleRoad(createRoute(pts));
    const walls = parapetBlocks(s);
    expect(walls.length).toBeGreaterThan(5);
    for (const b of walls) {
      const fromCentre = Math.hypot(b.x - r, b.z);
      expect(fromCentre).toBeGreaterThan(r + ROAD_HALF_WIDTH);
    }
  });

  it("run along the road (block length follows the tangent)", () => {
    for (const b of blocks.slice(0, 20)) {
      const dir = new Vector3(Math.cos(b.yaw), 0, -Math.sin(b.yaw));
      // Nearest sample's left vector must be perpendicular to the block direction.
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < samples.count; i++) {
        const d = point(i).distanceTo(new Vector3(b.x, b.y, b.z));
        if (d < bestD) [best, bestD] = [i, d];
      }
      expect(Math.abs(dir.dot(left(best)))).toBeLessThan(0.05);
    }
  });

  it("leave straights alone", () => {
    const straight = sampleRoad(
      createRoute([
        [0, 0, 0],
        [0, 0, 100],
        [0, 0, 200],
        [0, 0, 300],
      ]),
    );
    expect(parapetBlocks(straight)).toEqual([]);
  });
});
