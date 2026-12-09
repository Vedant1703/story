// The four lighting keyframes (FR-D5, SRS 4.7). Sky and ground colours come from the scene
// palettes (docs/CONCEPT.md §6); sun angles, intensities and fog are first guesses FOR VEDANT TO
// JUDGE (CLAUDE.md rule 11): scrub the drive in /drive?debug and adjust here.
import { stops } from "#content";
import { SCENE_PALETTES, type TimeOfDay } from "@/src/lib/designTokens";
import { createTimeOfDay, keyframeTimes, type LightingKey } from "@/src/lib/timeOfDay";

const P = SCENE_PALETTES;

export const LIGHTING_KEYS: Readonly<Record<TimeOfDay, LightingKey>> = {
  dawn: {
    skyTop: P.dawn.skyTop,
    skyHorizon: P.dawn.skyHorizon,
    fog: P.dawn.skyHorizon,
    fogDensity: 0.0009,
    sunColor: P.dawn.accent,
    sunIntensity: 1.4,
    sunElevation: 8,
    sunAzimuth: 100,
    hemiSky: P.dawn.skyTop,
    hemiGround: P.dawn.land[1],
    hemiIntensity: 1.6,
    stars: 0.15,
  },
  noon: {
    skyTop: P.noon.skyTop,
    skyHorizon: P.noon.skyHorizon,
    fog: P.noon.skyHorizon,
    fogDensity: 0.0006,
    sunColor: "#FFF6E5", // near-white midday sun (not a palette colour)
    sunIntensity: 2.4,
    sunElevation: 60,
    sunAzimuth: 160,
    hemiSky: P.noon.skyTop,
    hemiGround: P.noon.land[0],
    hemiIntensity: 1.2,
    stars: 0,
  },
  golden: {
    skyTop: P.golden.skyTop,
    skyHorizon: P.golden.skyHorizon,
    fog: P.golden.skyHorizon,
    fogDensity: 0.0008,
    sunColor: P.golden.accent,
    sunIntensity: 1.8,
    sunElevation: 12,
    sunAzimuth: 250,
    hemiSky: P.golden.skyTop,
    hemiGround: P.golden.land[1],
    hemiIntensity: 1.4,
    stars: 0,
  },
  night: {
    skyTop: P.night.skyTop,
    skyHorizon: P.night.skyHorizon,
    fog: P.night.skyHorizon,
    fogDensity: 0.0011,
    sunColor: P.night.land[0], // moonlight: the snow colour
    sunIntensity: 0.5,
    sunElevation: 35,
    sunAzimuth: 210,
    hemiSky: P.night.skyHorizon,
    hemiGround: P.night.land[1],
    hemiIntensity: 0.9,
    stars: 1,
  },
};

/** Lighting along the road, keyed by the stops' timeOfDay in content. */
export const timeOfDay = createTimeOfDay(
  keyframeTimes(stops).map(({ time, t }) => ({ t, key: LIGHTING_KEYS[time] })),
);
