// Design tokens (docs/CONCEPT.md §6) as data, for code that needs them in JavaScript: the 3D world
// (sky, fog, toon ramps by time of day), the /tokens page and the contrast tests. The same values
// are CSS custom properties in src/styles/tokens.css; tests/unit/designTokens.test.ts keeps the two
// in sync, so change both together.

/** UI colours: constant across the drive. CSS: --color-<name>. */
export const UI_COLORS = {
  paper: "#F6EFE3",
  ink: "#1F1A17",
  "ink-soft": "#6B625B",
  milestone: "#F5C518",
  asphalt: "#3A3A3C",
  sign: "#1E5B3A",
  "sign-text": "#FFFFFF",
  /** Form errors (T0.5): 6.1:1 on paper. */
  error: "#B3261E",
} as const;
export type UiColor = keyof typeof UI_COLORS;

export const TIMES_OF_DAY = ["dawn", "noon", "golden", "night"] as const;
export type TimeOfDay = (typeof TIMES_OF_DAY)[number];

export interface ScenePalette {
  /** Shown on the /tokens page. */
  label: string;
  skyTop: string;
  skyHorizon: string;
  /** Two land tones: [near / main, far / secondary]. */
  land: readonly [string, string];
  accent: string;
}

/** Scene palettes, blended by scroll position (FR-D5). CSS: --<time>-<part>. */
export const SCENE_PALETTES: Readonly<Record<TimeOfDay, ScenePalette>> = {
  dawn: {
    label: "Dawn (plains)",
    skyTop: "#2B2D5C",
    skyHorizon: "#F6B9A4",
    land: ["#C98B7B", "#8E6A73"],
    accent: "#F6C9B8",
  },
  noon: {
    label: "Noon (pines)",
    skyTop: "#7FB9E6",
    skyHorizon: "#DDEFF5",
    land: ["#2F5D50", "#9DBF7A"],
    accent: "#D8443A",
  },
  golden: {
    label: "Golden hour (pass)",
    skyTop: "#E9774A",
    skyHorizon: "#F7D08A",
    land: ["#A8553D", "#6B4E45"],
    accent: "#F2A541",
  },
  night: {
    label: "Night (summit)",
    skyTop: "#0E1330",
    skyHorizon: "#2B3A67",
    land: ["#DCE3F0", "#1B2340"],
    accent: "#FF8A3D",
  },
};

/** Type scale: fluid sizes (min at 360 px, max at 1280 px). CSS: --text-<name>. */
export const TYPE_SCALE = [
  {
    name: "display",
    min: 2.5,
    max: 4.5,
    lineHeight: 1.02,
    family: "display",
    sample: "Let's take a drive.",
  },
  {
    name: "h1",
    min: 2,
    max: 3,
    lineHeight: 1.08,
    family: "display",
    sample: "Wish you were here.",
  },
  { name: "h2", min: 1.5, max: 2, lineHeight: 1.15, family: "display", sample: "Sentinel" },
  {
    name: "h3",
    min: 1.25,
    max: 1.5,
    lineHeight: 1.25,
    family: "display",
    sample: "Opensource Compass",
  },
  {
    name: "body",
    min: 1,
    max: 1.125,
    lineHeight: 1.55,
    family: "body",
    sample: "Distributed rate limiter in Go.",
  },
  {
    name: "small",
    min: 0.875,
    max: 0.9375,
    lineHeight: 1.5,
    family: "body",
    sample: "Fails open when Redis is down.",
  },
  {
    name: "kicker",
    min: 0.8125,
    max: 0.875,
    lineHeight: 1.3,
    family: "hud",
    sample: "STOP 03 · CHECKPOINT",
  },
  {
    name: "hud",
    min: 0.75,
    max: 0.8125,
    lineHeight: 1.2,
    family: "hud",
    sample: "48 km/h · 2,340 m",
  },
] as const;
export type TypeStep = (typeof TYPE_SCALE)[number];

/** The CSS clamp() for a type step: linear between 360 px and 1280 px viewports. */
export function fluidSize(min: number, max: number): string {
  const [vwMin, vwMax] = [360 / 16, 1280 / 16]; // in rem
  const slope = (max - min) / (vwMax - vwMin);
  const intercept = min - slope * vwMin;
  const round = (n: number) => Number(n.toFixed(4));
  return `clamp(${min}rem, ${round(intercept)}rem + ${round(slope * 100)}vw, ${max}rem)`;
}
