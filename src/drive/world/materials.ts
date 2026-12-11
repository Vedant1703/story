// The one place 3D materials are made (CLAUDE.md conventions). Placeholder Lambert materials for
// the M2 world; T2.7 replaces them with toon materials and palette ramps behind the same API,
// so no mesh creates its own material.
import { Color, MeshLambertMaterial, type Material } from "three";
import { SCENE_PALETTES, UI_COLORS } from "@/src/lib/designTokens";
import { ASPHALT_WIDTH } from "@/src/lib/roadRibbon";

export type MaterialKind = "ground" | "road" | "car" | "carTrim" | "wheel" | "exhaust" | "parapet";

const COLORS: Record<MaterialKind, string> = {
  ground: SCENE_PALETTES.noon.land[1],
  road: UI_COLORS.asphalt,
  car: SCENE_PALETTES.noon.accent,
  carTrim: UI_COLORS.ink,
  wheel: UI_COLORS.asphalt,
  exhaust: UI_COLORS.paper,
  parapet: UI_COLORS.paper, // whitewashed stone, as on Himalayan roads
};

/** A new material of the given kind. The caller owns it and disposes it on unmount. */
export function createMaterial(kind: MaterialKind): Material {
  if (kind === "road") return createRoadMaterial();
  return new MeshLambertMaterial({ color: new Color(COLORS[kind]) });
}

/** Road markings (SRS 4.2), in metres. */
export const ROAD_LINES = {
  edgeLine: 0.15, // solid edge lines, just inside the asphalt edge
  centreLine: 0.12,
  dash: 3, // centre line: 3 m paint, 6 m gap
  gap: 6,
} as const;

/**
 * Asphalt with painted lines and gravel shoulders, drawn in the fragment shader from the road
 * UVs (metres: u across from the centre line, v along the road; see src/lib/roadRibbon.ts).
 * Because v is arc length, the dashes run continuously through every hairpin. Lines are
 * anti-aliased with fwidth, so they stay crisp at any distance without a texture.
 */
function createRoadMaterial(): Material {
  const material = new MeshLambertMaterial({ color: new Color(UI_COLORS.asphalt) });
  const half = (ASPHALT_WIDTH / 2).toFixed(3);
  const { edgeLine, centreLine, dash, gap } = ROAD_LINES;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPaint = { value: new Color(UI_COLORS.paper) };
    shader.uniforms.uShoulder = { value: new Color(UI_COLORS["ink-soft"]) };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec2 roadUv;\nvarying vec2 vRoadUv;",
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoadUv = roadUv;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec2 vRoadUv;\nuniform vec3 uPaint;\nuniform vec3 uShoulder;",
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        {
          float u = abs(vRoadUv.x);
          float v = vRoadUv.y;
          float aa = max(fwidth(u), 1e-4) * 1.5;
          float halfAsphalt = ${half};
          // Shoulders beyond the asphalt (and the skirts) are gravel.
          float shoulder = smoothstep(halfAsphalt - aa, halfAsphalt + aa, u);
          diffuseColor.rgb = mix(diffuseColor.rgb, uShoulder, shoulder);
          // Solid edge lines just inside the asphalt edge.
          float edgeIn = halfAsphalt - 0.25 - ${edgeLine.toFixed(3)};
          float edge = smoothstep(edgeIn - aa, edgeIn + aa, u)
                     - smoothstep(halfAsphalt - 0.25 - aa, halfAsphalt - 0.25 + aa, u);
          // Dashed centre line: ${dash} m of paint every ${dash + gap} m along the road.
          float along = fract(v / ${(dash + gap).toFixed(1)});
          float aav = max(fwidth(v / ${(dash + gap).toFixed(1)}), 1e-4) * 1.5;
          float dashOn = smoothstep(0.0, aav, along) - smoothstep(${(dash / (dash + gap)).toFixed(4)} - aav, ${(dash / (dash + gap)).toFixed(4)} + aav, along);
          float centre = (1.0 - smoothstep(${(centreLine / 2).toFixed(3)} - aa, ${(centreLine / 2).toFixed(3)} + aa, u)) * dashOn;
          diffuseColor.rgb = mix(diffuseColor.rgb, uPaint, clamp(edge + centre, 0.0, 1.0));
        }`,
      );
  };
  return material;
}
