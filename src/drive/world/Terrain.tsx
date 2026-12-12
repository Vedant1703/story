"use client";

// The terrain (T2.2): the build-time heightmap (pnpm gen:terrain -> public/terrain) displaced
// onto a plane with the tier's segment count (SRS 4.8), flattened under the road at that
// resolution so the road sits flush with no z-fighting, and coloured by height and slope.
// Loads after the scene starts (394 kB, under NFR-P3's 500 kB per request); nothing shows until
// it is ready. Disposed on unmount.
import { useEffect, useState } from "react";
import { BufferGeometry, type Material, PlaneGeometry } from "three";
import { ROAD_HALF_WIDTH } from "@/src/lib/roadRibbon";
import {
  createRoadIndex,
  decodeHeights,
  flattenUnderRoad,
  meshHeightAt,
  meshHeights,
  roadPoints,
  WORLD_HALF,
} from "@/src/lib/terrain";
import { TIER_SETTINGS } from "@/src/lib/tier";
import { useTier } from "@/src/store/ui";
import { road } from "./Car";
import { createMaterial } from "./materials";

/** Terrain height at (x, z) as drawn, once loaded (the camera rig keeps clear of it). */
export const terrainHeight: { at: ((x: number, z: number) => number) | null } = { at: null };

interface TerrainMeta {
  size: number;
  worldHalf: number;
}

export function Terrain() {
  const tier = useTier();
  const [mesh, setMesh] = useState<{ geometry: BufferGeometry; material: Material } | null>(null);
  const segmentsWanted = tier && tier !== "lite" ? TIER_SETTINGS[tier].terrainSegments : 128;

  useEffect(() => {
    const controller = new AbortController();
    let built: { geometry: BufferGeometry; material: Material } | null = null;
    void (async () => {
      try {
        const [meta, buffer] = await Promise.all([
          fetch("/terrain/terrain.json", { signal: controller.signal }).then(
            (r) => r.json() as Promise<TerrainMeta>,
          ),
          fetch("/terrain/heightmap.bin", { signal: controller.signal }).then((r) =>
            r.arrayBuffer(),
          ),
        ]);
        if (meta.worldHalf !== WORLD_HALF)
          throw new Error("terrain.json is for another world size");
        const field = { size: meta.size, heights: decodeHeights(new Uint16Array(buffer)) };
        const segments = Math.min(segmentsWanted, meta.size - 1);
        const heights = flattenUnderRoad(
          meshHeights(field, segments),
          segments,
          createRoadIndex(roadPoints(road, 2)),
          ROAD_HALF_WIDTH,
        );
        // PlaneGeometry rows run along +z after rotating flat, matching meshHeights' layout.
        const geometry = new PlaneGeometry(2 * WORLD_HALF, 2 * WORLD_HALF, segments, segments);
        geometry.rotateX(-Math.PI / 2);
        const position = geometry.getAttribute("position");
        for (let k = 0; k < position.count; k++) position.setY(k, heights[k]!);
        geometry.computeVertexNormals();
        geometry.computeBoundingSphere();
        if (controller.signal.aborted) {
          geometry.dispose();
          return;
        }
        built = { geometry, material: createMaterial("terrain") };
        terrainHeight.at = (x, z) => meshHeightAt(heights, segments, x, z);
        setMesh(built);
      } catch (error) {
        if (!controller.signal.aborted) console.warn("Terrain failed to load.", error);
      }
    })();
    return () => {
      controller.abort();
      terrainHeight.at = null;
      built?.geometry.dispose();
      built?.material.dispose();
    };
  }, [segmentsWanted]);

  return mesh ? <mesh geometry={mesh.geometry} material={mesh.material} /> : null;
}
