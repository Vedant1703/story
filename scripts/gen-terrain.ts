// pnpm gen:terrain: builds the carved terrain heightmap (SRS 4.3, T2.2) from content/route.yaml.
// Writes public/terrain/heightmap.bin (16-bit little-endian heights, row-major, rows along +z)
// and public/terrain/terrain.json (grid size, world extent, height range, route hash). Run it
// whenever route.yaml changes; a unit test fails while the shipped heightmap is out of date.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRoute, type Vec3 } from "../src/lib/route.ts";
import {
  encodeHeights,
  generateHeightfield,
  HEIGHT_RANGE,
  routeHash,
  WORLD_HALF,
} from "../src/lib/terrain.ts";

/** Grid samples per side: 2.7 m spacing; 449² x 2 bytes = 394 kB (under NFR-P3's 500 kB). */
export const TERRAIN_SIZE = 449;
const SEED = 1703;

const root = process.cwd();
const content = JSON.parse(readFileSync(join(root, ".velite/route.json"), "utf8")) as {
  points: { id: string; at: Vec3 }[];
};
const points = content.points.map((p) => p.at);
const started = performance.now();
const field = generateHeightfield({ route: createRoute(points), size: TERRAIN_SIZE, seed: SEED });

let min = Infinity;
let max = -Infinity;
for (const h of field.heights) {
  min = Math.min(min, h);
  max = Math.max(max, h);
}
const out = join(root, "public/terrain");
mkdirSync(out, { recursive: true });
const encoded = encodeHeights(field.heights);
writeFileSync(join(out, "heightmap.bin"), Buffer.from(encoded.buffer));
writeFileSync(
  join(out, "terrain.json"),
  JSON.stringify(
    {
      size: TERRAIN_SIZE,
      worldHalf: WORLD_HALF,
      heightRange: HEIGHT_RANGE,
      seed: SEED,
      routeHash: routeHash(points),
      minY: Number(min.toFixed(2)),
      maxY: Number(max.toFixed(2)),
    },
    null,
    2,
  ) + "\n",
);
console.log(
  `Terrain ${TERRAIN_SIZE}x${TERRAIN_SIZE}, heights ${min.toFixed(1)}..${max.toFixed(1)} m, ` +
    `${(encoded.byteLength / 1024).toFixed(0)} kB, in ${((performance.now() - started) / 1000).toFixed(1)} s`,
);
