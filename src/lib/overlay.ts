// Stop overlays (FR-S9, NFR-A6): where each stop's HTML panel sits in the page, how it fades with
// the stop weight, and when and what the live region announces. Pure, so it is unit-tested.
//
// Layout model: the page scrolls through `totalVh` viewport heights, so the scroll limit is
// `totalVh - 100` vh and scroll progress p sits at `p * limit` vh. Each panel lives in a box that
// starts where its fade-in starts and holds a 100vh sticky child, which stays pinned to the
// viewport for exactly the stop's [zone start - fade, zone end + fade] range. The panels are real,
// in-order page content: screen readers read them all, and focusing one scrolls to its stop.

import type { DriveMap } from "./driveMap";

export interface OverlayBox {
  /** Box top, in vh from the top of the page. */
  top: number;
  /** Box height in vh (always >= 100: the sticky child is one viewport tall). */
  height: number;
}

/** The page box for each stop's panel (see the layout model above). */
export function overlayBoxes(map: DriveMap, stopCount: number, totalVh: number): OverlayBox[] {
  if (!(totalVh > 100)) throw new Error(`the drive must scroll: totalVh ${totalVh} must be > 100`);
  const limit = totalVh - 100;
  return Array.from({ length: stopCount }, (_, i) => {
    const [a, b] = map.parkZone(i);
    const top = Math.max(0, (a - map.fade) * limit);
    const pinnedUntil = Math.min(limit, (b + map.fade) * limit);
    return { top, height: pinnedUntil - top + 100 };
  });
}

/** How far (px) a panel sits below its resting place at weight 0. Text slides, never bounces. */
export const OVERLAY_RISE_PX = 16;

export interface OverlayLook {
  opacity: number;
  /** translateY in px. */
  shift: number;
  /** Clicks reach the panel (only when it is clearly showing). */
  interactive: boolean;
}

/** Panel opacity and slide for a stop weight 0..1. Reduced motion fades without sliding. */
export function overlayLook(weight: number, reducedMotion = false): OverlayLook {
  const w = weight < 0 ? 0 : weight > 1 ? 1 : weight;
  // Smoothstep: the text arrives and leaves gently rather than at the linear weight's edges.
  const eased = w * w * (3 - 2 * w);
  return {
    opacity: eased,
    shift: reducedMotion ? 0 : (1 - eased) * OVERLAY_RISE_PX,
    interactive: w >= 0.5,
  };
}

/** Stop arrivals are announced only after the car stays parked this long (no chatter while scrolling past). */
export const ANNOUNCE_DELAY_MS = 600;

/**
 * Decides when the live region speaks. Feed it every frame with the stop the car is parked at
 * (weight 1) or null; it returns a stop id once that stop has been held for `delayMs`, and never
 * repeats the stop it announced last. The stop the page opens on counts as already announced:
 * its heading is the first thing a screen reader reads anyway.
 */
export function createAnnouncer(initialStop: string | null, delayMs = ANNOUNCE_DELAY_MS) {
  let announced = initialStop;
  let candidate: string | null = null;
  let since = 0;
  return {
    update(parkedStop: string | null, nowMs: number): string | null {
      if (parkedStop !== candidate) {
        candidate = parkedStop;
        since = nowMs;
      }
      if (candidate === null || candidate === announced || nowMs - since < delayMs) return null;
      announced = candidate;
      return candidate;
    },
    /** True while a parked stop is waiting out the delay (worth checking again later). */
    waiting(): boolean {
      return candidate !== null && candidate !== announced;
    },
  };
}

/**
 * Fills `{name}` placeholders in a content template. Unknown or missing names throw, so a typo in
 * content/site.yaml fails loudly in tests instead of being read out to a visitor.
 */
export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`template "${template}" uses unknown {${name}}`);
    return String(value);
  });
}

/** Kickers read "Stop 03 · Checkpoint"; the place is the part after the dot. */
export const KICKER_PATTERN = /^Stop \d{2} · (.+)$/;

export function placeFromKicker(kicker: string): string {
  const match = KICKER_PATTERN.exec(kicker);
  if (!match) throw new Error(`kicker "${kicker}" must look like "Stop 03 · Checkpoint"`);
  return match[1]!;
}
