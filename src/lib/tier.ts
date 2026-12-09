// Rendering quality tiers (SRS 3.8, 4.8): the shared type, device detection (FR-T1), the
// `?tier=` override and what each tier draws. Pure, so it is unit-tested; TierManager gathers the
// browser signals and the scene reads TIER_SETTINGS.

export const TIERS = ["lite", "low", "medium", "high"] as const; // lowest to highest
export type Tier = (typeof TIERS)[number];

export const isTier = (value: unknown): value is Tier =>
  typeof value === "string" && (TIERS as readonly string[]).includes(value);

/** True when `next` is a lower quality tier than `current`. */
export const isLowerTier = (next: Tier, current: Tier): boolean =>
  TIERS.indexOf(next) < TIERS.indexOf(current);

/** One step down (lite stays lite). */
export const lowerTier = (tier: Tier): Tier => TIERS[Math.max(0, TIERS.indexOf(tier) - 1)]!;

/** `?tier=high|medium|low|lite` forces a tier (FR-T1); anything else is ignored. */
export function tierFromSearch(search: string): Tier | null {
  const value = new URLSearchParams(search).get("tier")?.toLowerCase();
  return isTier(value) ? value : null;
}

export interface DeviceSignals {
  /** A WebGL 2 context could be created. */
  webgl2: boolean;
  /** Unmasked GPU renderer string (WEBGL_debug_renderer_info), if the browser shares it. */
  renderer?: string;
  /** navigator.deviceMemory in GB (Chromium only; capped at 8 by the browser). */
  deviceMemory?: number;
  /** navigator.hardwareConcurrency. */
  cores?: number;
  /** navigator.connection.saveData. */
  saveData?: boolean;
  /** navigator.connection.effectiveType: "slow-2g" | "2g" | "3g" | "4g". */
  effectiveType?: string;
  /** Primary pointer is coarse (phones, tablets). */
  coarsePointer?: boolean;
}

/** Software rasterisers: WebGL "works" but far too slowly for the drive. */
const SOFTWARE_GPU = /swiftshader|llvmpipe|softpipe|software|basic render|mesa offscreen/i;
/** Integrated or older mobile GPUs that manage the drive, but not at High. */
const MODEST_GPU =
  /intel\(r\) (hd|uhd)|intel (hd|uhd)|mali-[gt]?[0-7]\d\b|mali-4|adreno \(tm\) [3-6]\d\d|adreno [3-6]\d\d|powervr|videocore/i;

/**
 * Picks the starting tier from device signals (FR-T1). Conservative by design: the runtime
 * monitor can only lower the tier (FR-T2), so a device that starts too high recovers, while one
 * that starts too low never gets better.
 */
export function detectTier(s: DeviceSignals): Tier {
  if (!s.webgl2) return "lite";
  if (s.saveData || s.effectiveType === "slow-2g" || s.effectiveType === "2g") return "lite";
  if (s.renderer && SOFTWARE_GPU.test(s.renderer)) return "lite";

  const memory = s.deviceMemory;
  const cores = s.cores;
  if ((memory !== undefined && memory <= 2) || (cores !== undefined && cores <= 2)) return "low";

  const modestGpu = s.renderer !== undefined && MODEST_GPU.test(s.renderer);
  if (s.coarsePointer) {
    // Phones: Low by default; a strong phone (plenty of memory and cores, good GPU) gets Medium.
    const strong =
      !modestGpu && (memory ?? 0) >= 6 && (cores ?? 0) >= 6 && s.effectiveType !== "3g";
    return strong ? "medium" : "low";
  }
  if (modestGpu || (memory !== undefined && memory <= 4) || (cores !== undefined && cores <= 4)) {
    return "medium";
  }
  return "high";
}

export interface TierSettings {
  /** Device pixel ratio cap. */
  maxDpr: number;
  terrainSegments: number;
  pines: number;
  shadows: boolean;
  post: readonly ("outline" | "grain" | "grade")[];
  headlights: "spotlights" | "emissive";
  antialias: boolean;
}

/** What each 3D tier draws (SRS 4.8). Lite has no WebGL at all. */
export const TIER_SETTINGS: Readonly<Record<Exclude<Tier, "lite">, TierSettings>> = {
  high: {
    maxDpr: 2,
    terrainSegments: 512,
    pines: 4000,
    shadows: true,
    post: ["outline", "grain", "grade"],
    headlights: "spotlights",
    antialias: true,
  },
  medium: {
    maxDpr: 1.5,
    terrainSegments: 256,
    pines: 2000,
    shadows: false,
    post: ["grain", "grade"],
    headlights: "spotlights",
    antialias: true,
  },
  low: {
    maxDpr: 1,
    terrainSegments: 128,
    pines: 700,
    shadows: false,
    post: [],
    headlights: "emissive",
    antialias: false,
  },
};
