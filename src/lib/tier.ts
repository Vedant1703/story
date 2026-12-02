// Rendering quality tiers (SRS 3.8, 4.8). Device detection and the runtime monitor arrive in
// T2.1; this file holds the shared type and ordering rule.

export const TIERS = ["lite", "low", "medium", "high"] as const; // lowest to highest
export type Tier = (typeof TIERS)[number];

export const isTier = (value: unknown): value is Tier =>
  typeof value === "string" && (TIERS as readonly string[]).includes(value);

/** True when `next` is a lower quality tier than `current`. */
export const isLowerTier = (next: Tier, current: Tier): boolean =>
  TIERS.indexOf(next) < TIERS.indexOf(current);
