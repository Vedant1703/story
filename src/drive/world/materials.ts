// The one place 3D materials are made (CLAUDE.md conventions). Placeholder Lambert materials for
// the T2.1 world; T2.7 replaces them with toon materials and palette ramps behind the same API,
// so no mesh creates its own material.
import { Color, MeshLambertMaterial, type Material } from "three";
import { SCENE_PALETTES, UI_COLORS } from "@/src/lib/designTokens";

export type MaterialKind = "ground" | "road" | "car" | "carTrim" | "wheel" | "exhaust";

const COLORS: Record<MaterialKind, string> = {
  ground: SCENE_PALETTES.noon.land[1],
  road: UI_COLORS.asphalt,
  car: SCENE_PALETTES.noon.accent,
  carTrim: UI_COLORS.ink,
  wheel: UI_COLORS.asphalt,
  exhaust: UI_COLORS.paper,
};

/** A new material of the given kind. The caller owns it and disposes it on unmount. */
export function createMaterial(kind: MaterialKind): Material {
  return new MeshLambertMaterial({ color: new Color(COLORS[kind]) });
}
